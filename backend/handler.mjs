// CineForge studio backend (AWS Lambda, Node 22, behind CloudFront at /api/*).
// - Google sign-in through Cognito hosted UI (authorization code + PKCE), done server-side.
// - Session in an HttpOnly, Secure, SameSite=Strict cookie: page scripts (ads included) never
//   see a token or an API key.
// - Provider API keys encrypted with KMS (encryption context = user id) in DynamoDB.
// - Generation runs here with the same provider adapters as the browser build.
import {randomBytes,createHash} from 'node:crypto';
import {DynamoDBClient,GetItemCommand,PutItemCommand,DeleteItemCommand,UpdateItemCommand} from '@aws-sdk/client-dynamodb';
import {KMSClient,EncryptCommand,DecryptCommand} from '@aws-sdk/client-kms';
import {CognitoIdentityProviderClient,AdminDeleteUserCommand} from '@aws-sdk/client-cognito-identity-provider';
import {SSMClient,GetParameterCommand} from '@aws-sdk/client-ssm';
import {generateWithProvider} from '../src/ai-providers.js';
import {validateAIConfig,validateGenerationBody,schemaForKind} from '../src/ai-config.js';
import {assertResponseValue} from '../src/response-schema.js';

const env=process.env;
const TABLE=env.TABLE_NAME,KEY_ID=env.KMS_KEY_ID,POOL=env.USER_POOL_ID;
// Client id, hosted-UI domain and site URL live in SSM (they depend on the CloudFront
// distribution, which itself points at this function).
let CLIENT,AUTH,SITE;
async function loadConfig(){if(SITE)return;const r=await new SSMClient({}).send(new GetParameterCommand({Name:env.CONFIG_PARAMETER}));({clientId:CLIENT,authDomain:AUTH,siteUrl:SITE}=JSON.parse(r.Parameter.Value));if(!SITE.endsWith('/'))SITE+='/';}
const HOURLY_LIMIT=Number(env.HOURLY_LIMIT||60),SESSION_DAYS=30;
const ddb=new DynamoDBClient({}),kms=new KMSClient({}),cognito=new CognitoIdentityProviderClient({});

const json=(status,body,headers={},cookies=[])=>({statusCode:status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers},cookies,body:JSON.stringify(body)});
const redirect=(location,cookies=[])=>({statusCode:302,headers:{location,'cache-control':'no-store'},cookies,body:''});
const cookie=(name,value,maxAge)=>`${name}=${value}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const sessionCookie=(value,maxAge)=>`cf_session=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const b64url=buf=>Buffer.from(buf).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('hex');
function readCookies(event){const out={};for(const c of event.cookies||[]){const i=c.indexOf('=');if(i>0)out[c.slice(0,i).trim()]=c.slice(i+1).trim();}return out;}
function body(event){if(!event.body)return {};const raw=event.isBase64Encoded?Buffer.from(event.body,'base64').toString('utf8'):event.body;if(raw.length>60000)throw Object.assign(new Error('Petición demasiado grande.'),{status:413});try{return JSON.parse(raw);}catch{throw Object.assign(new Error('JSON inválido.'),{status:400});}}

// ---- sessions --------------------------------------------------------------------------------
async function currentUser(event){
 const sid=readCookies(event).cf_session;if(!sid||!/^[A-Za-z0-9_-]{40,}$/.test(sid))return null;
 const r=await ddb.send(new GetItemCommand({TableName:TABLE,Key:{pk:{S:'SESSION#'+hash(sid)}}}));
 const it=r.Item;if(!it||Number(it.exp.N)<Date.now()/1000)return null;
 return {sub:it.sub.S,username:it.username?.S||'',email:it.email?.S||'',sidHash:hash(sid)};
}
async function createSession(sub,username,email){
 const sid=b64url(randomBytes(32)),exp=Math.floor(Date.now()/1000)+SESSION_DAYS*86400;
 await ddb.send(new PutItemCommand({TableName:TABLE,Item:{pk:{S:'SESSION#'+hash(sid)},sub:{S:sub},username:{S:username},email:{S:email},exp:{N:String(exp)},ttl:{N:String(exp)}}}));
 return sid;
}

// ---- Google sign-in through Cognito (PKCE, server side) ------------------------------------
function login(){
 const verifier=b64url(randomBytes(32)),state=b64url(randomBytes(16));
 const challenge=b64url(createHash('sha256').update(verifier).digest());
 const q=new URLSearchParams({response_type:'code',client_id:CLIENT,redirect_uri:SITE+'api/auth/callback',scope:'openid email',state,code_challenge:challenge,code_challenge_method:'S256',identity_provider:'Google'});
 return redirect(`https://${AUTH}/oauth2/authorize?${q}`,[cookie('cf_pkce',`${verifier}.${state}`,600)]);
}
async function callback(event){
 const q=event.queryStringParameters||{},[verifier,state]=(readCookies(event).cf_pkce||'').split('.');
 const clear=cookie('cf_pkce','',0);
 if(!q.code||!verifier||!state||q.state!==state)return redirect(SITE+'?login=error',[clear]);
 const r=await fetch(`https://${AUTH}/oauth2/token`,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',client_id:CLIENT,code:q.code,redirect_uri:SITE+'api/auth/callback',code_verifier:verifier})});
 if(!r.ok)return redirect(SITE+'?login=error',[clear]);
 const tokens=await r.json();
 // The ID token comes straight from Cognito's token endpoint over TLS for this client, so its
 // claims are trusted here; we still check issuer, audience and expiry.
 const claims=JSON.parse(Buffer.from(String(tokens.id_token).split('.')[1]||'','base64url').toString('utf8'));
 const issuer=`https://cognito-idp.${env.AWS_REGION}.amazonaws.com/${POOL}`;
 if(claims.iss!==issuer||claims.aud!==CLIENT||claims.exp<Date.now()/1000||!claims.sub)return redirect(SITE+'?login=error',[clear]);
 const sid=await createSession(claims.sub,claims['cognito:username']||claims.sub,claims.email||'');
 return redirect(SITE+'?login=ok',[clear,sessionCookie(sid,SESSION_DAYS*86400)]);
}

// ---- API keys (encrypted) ------------------------------------------------------------------
const keyItem=sub=>({pk:{S:'KEY#'+sub}});
async function getKeyRecord(sub){const r=await ddb.send(new GetItemCommand({TableName:TABLE,Key:keyItem(sub)}));return r.Item||null;}
const statusOf=it=>it?{configured:true,provider:it.provider.S,model:it.model.S,maxOutputTokens:Number(it.maxOutputTokens.N)}:{configured:false};
async function putKey(user,input){
 const prev=await getKeyRecord(user.sub);
 let cipher=prev?.cipher?.B;
 if(input.apiKey?.trim()){
  const r=await kms.send(new EncryptCommand({KeyId:KEY_ID,Plaintext:Buffer.from(input.apiKey.trim()),EncryptionContext:{user:user.sub}}));cipher=r.CiphertextBlob;
 }else if(!prev||prev.provider.S!==input.provider)throw Object.assign(new Error('Escribe la clave de este proveedor.'),{status:400});
 const c=validateAIConfig({...input,apiKey:'x'});
 await ddb.send(new PutItemCommand({TableName:TABLE,Item:{...keyItem(user.sub),provider:{S:c.provider},model:{S:c.model},maxOutputTokens:{N:String(c.maxOutputTokens)},cipher:{B:cipher},updatedAt:{S:new Date().toISOString()}}}));
 return statusOf(await getKeyRecord(user.sub));
}
async function decryptKey(user,it){
 const r=await kms.send(new DecryptCommand({CiphertextBlob:it.cipher.B,EncryptionContext:{user:user.sub}}));
 return Buffer.from(r.Plaintext).toString('utf8');
}

// ---- rate limit (per user, per hour) ------------------------------------------------------
async function spend(user){
 const hour=Math.floor(Date.now()/3600000);
 try{
  await ddb.send(new UpdateItemCommand({TableName:TABLE,Key:{pk:{S:`USAGE#${user.sub}#${hour}`}},UpdateExpression:'ADD calls :one SET #t=:ttl',ConditionExpression:'attribute_not_exists(calls) OR calls < :max',ExpressionAttributeNames:{'#t':'ttl'},ExpressionAttributeValues:{':one':{N:'1'},':max':{N:String(HOURLY_LIMIT)},':ttl':{N:String((hour+2)*3600)}}}));
 }catch(e){if(e.name==='ConditionalCheckFailedException')throw Object.assign(new Error(`Límite de ${HOURLY_LIMIT} generaciones por hora alcanzado. Inténtalo más tarde.`),{status:429});throw e;}
}

// ---- router --------------------------------------------------------------------------------
export async function handler(event){
 const method=event.requestContext?.http?.method||'GET',path=event.rawPath||'/';
 try{
  await loadConfig();
  if(method==='GET'&&path==='/api/auth/login')return login();
  if(method==='GET'&&path==='/api/auth/callback')return await callback(event);
  // Mutations need a custom header: it forces a CORS preflight cross-site (CSRF guard).
  if(method!=='GET'&&event.headers?.['x-cineforge']!=='1')return json(403,{error:'Petición no permitida.'});
  const user=await currentUser(event);
  if(method==='GET'&&path==='/api/me'){
   if(!user)return json(200,{signedIn:false});
   return json(200,{signedIn:true,email:user.email,key:statusOf(await getKeyRecord(user.sub))});
  }
  if(!user)return json(401,{error:'Inicia sesión con Google para usar tu clave.'});
  if(method==='POST'&&path==='/api/auth/logout'){await ddb.send(new DeleteItemCommand({TableName:TABLE,Key:{pk:{S:'SESSION#'+user.sidHash}}}));return json(200,{ok:true},{},[sessionCookie('',0)]);}
  if(method==='PUT'&&path==='/api/key')return json(200,await putKey(user,body(event)));
  if(method==='DELETE'&&path==='/api/key'){await ddb.send(new DeleteItemCommand({TableName:TABLE,Key:keyItem(user.sub)}));return json(200,{configured:false});}
  if(method==='DELETE'&&path==='/api/account'){
   await ddb.send(new DeleteItemCommand({TableName:TABLE,Key:keyItem(user.sub)}));
   await ddb.send(new DeleteItemCommand({TableName:TABLE,Key:{pk:{S:'SESSION#'+user.sidHash}}}));
   await cognito.send(new AdminDeleteUserCommand({UserPoolId:POOL,Username:user.username||user.sub})).catch(()=>{});
   return json(200,{ok:true},{},[sessionCookie('',0)]);
  }
  if(method==='POST'&&path==='/api/generate'){
   const req=validateGenerationBody(body(event));
   const it=await getKeyRecord(user.sub);if(!it)return json(400,{error:'Guarda primero tu clave API.'});
   await spend(user);
   const config={provider:it.provider.S,model:it.model.S,maxOutputTokens:Number(it.maxOutputTokens.N),apiKey:await decryptKey(user,it)};
   const schema=schemaForKind(req.kind);
   let out;
   try{out=await generateWithProvider({...req,...config,schema,signal:AbortSignal.timeout(Number(env.PROVIDER_TIMEOUT_MS||55000))});assertResponseValue(schema,out.result);}
   catch(e){throw Object.assign(new Error(e.message||'El proveedor no respondió.'),{status:502,providerStatus:e.providerStatus??null,retryAfterSeconds:e.retryAfterSeconds??null});}
   if(req.kind==='test'&&out.result.ok!==true)return json(502,{error:'El proveedor no confirmó la conexión.'});
   return json(200,out);
  }
  return json(404,{error:'Ruta no encontrada.'});
 }catch(e){
  const status=e.status||(e.providerStatus?502:500);
  if(status>=500&&!e.providerStatus)console.error(e);
  return json(status,{error:status===500?'Error interno.':e.message,providerStatus:e.providerStatus??null,retryAfterSeconds:e.retryAfterSeconds??null});
 }
}
