# CineForge en AWS

Un solo dominio de CloudFront sirve el estudio (S3 privado) y la API (`/api/*`, una función
Lambda firmada por CloudFront). Ya no hay página de inicio ni página de traslado: la raíz es el
estudio.

```
navegador ──► CloudFront ──► S3 (estudio estático, anuncios laterales)
                  └── /api/* ──► Lambda ──► DynamoDB (sesiones, claves cifradas, límites)
                                   ├──► KMS (cifra cada clave con el id del usuario)
                                   ├──► Cognito (inicio de sesión con Google)
                                   └──► OpenAI / Gemini / Claude con la clave del usuario
```

## Seguridad

- La clave del proveedor se envía una vez y se guarda cifrada con KMS (contexto = id de usuario).
  Nunca vuelve al navegador; `/api/me` solo dice proveedor y modelo.
- La sesión es una cookie `HttpOnly; Secure; SameSite=Strict`. Ni el código de la página ni los
  scripts de anuncios pueden leerla. Las peticiones que cambian algo exigen la cabecera
  `x-cineforge`, que un sitio ajeno no puede enviar sin preflight.
- El inicio de sesión usa el código de autorización con PKCE, hecho en el servidor.
- Límite de generaciones por usuario y hora (`HourlyLimit`, 60 por defecto).
- El usuario puede borrar su clave o su cuenta desde «API Key».
- GitHub Actions despliega con OIDC desde `main`; no hay claves de AWS guardadas.

## Puesta en marcha (una vez)

1. **Cliente OAuth de Google** (Google Cloud Console → APIs y servicios → Credenciales →
   Crear ID de cliente OAuth → Aplicación web). URI de redirección autorizada:
   `https://cineforge-studio-rfg.auth.us-east-1.amazoncognito.com/oauth2/idpresponse`
   (cambia el prefijo si usas otro `AuthDomainPrefix`).
2. **Guardar el secreto en AWS** (lo haces tú, en la consola: Secrets Manager → Store a new
   secret → Other type of secret), nombre `cineforge/google-oauth`, con dos claves:
   `client_id` y `client_secret`. Nunca lo pegues en un chat, un archivo ni en GitHub.
3. **Crear la pila** `cineforge-studio` en `us-east-1` con `infra/aws-studio.yml`
   (capacidad `CAPABILITY_IAM`). Si la cuenta ya tiene el proveedor OIDC de GitHub,
   `CreateOidcProvider=false`.
4. **Variables del repositorio** (Settings → Secrets and variables → Actions → Variables), con
   las salidas de la pila: `AWS_REGION=us-east-1`, `AWS_DEPLOY_ROLE_ARN`, `AWS_SITE_BUCKET`,
   `AWS_DISTRIBUTION_ID`, `AWS_API_FUNCTION`. Son identificadores, no secretos.
5. Un push a `main` (o ejecutar el workflow) publica el estudio y la API.

## Anuncios

`src/studio-ads.js` muestra dos bloques verticales de 160×600 solo en pantallas de 1500 px o
más, y solo si `AD_SLOTS` tiene ids de bloque. AdSense pide verificar el sitio, y un dominio
`*.cloudfront.net` no se puede añadir como sitio: para servir anuncios hace falta un dominio
propio apuntando a la distribución, con `ads.txt` en la raíz (ya se publica). En el EEE y el
Reino Unido, activa el mensaje de consentimiento de Google (Privacidad y mensajes) antes.

## Costes

Con poco tráfico entra casi todo en la capa gratuita: CloudFront, S3, Lambda, DynamoDB bajo
demanda y Cognito (hasta 10 000 usuarios activos al mes con proveedores sociales). La clave KMS
cuesta 1 USD/mes y el secreto de Secrets Manager 0,40 USD/mes. Las generaciones se cobran en la
cuenta del proveedor de cada usuario, no en AWS.

## Límite de tiempo

CloudFront espera hasta 60 s a la API. Una generación que tarde más se corta; si pasa a menudo,
pide a AWS subir la cuota «Response timeout per origin» (hasta 180 s) y sube `OriginReadTimeout`,
el `Timeout` de la función y `PROVIDER_TIMEOUT_MS`.
