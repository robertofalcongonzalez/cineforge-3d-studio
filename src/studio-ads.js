// Side ad rails for the hosted studio. Loaded only in the cloud build, where no API key or
// session token is readable by page scripts (keys live on the server, the session is an
// HttpOnly cookie). Rails appear only on wide screens so they never cover the editor.
export const ADSENSE_CLIENT='ca-pub-4434840104092492';
export const AD_SLOTS={left:'',right:''}; // fill with AdSense ad unit ids once created
const WIDE='(min-width: 1500px)';
export function setupAds(win=globalThis.window,doc=globalThis.document){
 if(!win||!doc||!win.matchMedia?.(WIDE).matches)return false;
 const rails=[...doc.querySelectorAll('.ad-rail')];
 const ready=rails.filter(r=>{const side=r.classList.contains('ad-left')?'left':'right';const slot=AD_SLOTS[side];if(!slot)return false;const ins=r.querySelector('.adsbygoogle');ins.dataset.adClient=ADSENSE_CLIENT;ins.dataset.adSlot=slot;return true;});
 if(!ready.length)return false;
 doc.documentElement.classList.add('ads-on');for(const r of ready)r.hidden=false;
 const s=doc.createElement('script');s.async=true;s.crossOrigin='anonymous';
 s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+ADSENSE_CLIENT;
 s.onload=()=>{for(const _ of ready)(win.adsbygoogle=win.adsbygoogle||[]).push({});};
 s.onerror=()=>{doc.documentElement.classList.remove('ads-on');for(const r of ready)r.hidden=true;};
 doc.head.append(s);return true;
}
