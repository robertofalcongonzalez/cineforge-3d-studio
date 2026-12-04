(() => {
 document.querySelector('[data-privacy-settings]')?.addEventListener('click',()=>{
  if(typeof window.googlefc?.showRevocationMessage==='function')window.googlefc.showRevocationMessage();
  else document.querySelector('[data-privacy-status]').textContent='Anúncios desativados nesta versão. Nenhum código de publicidade foi carregado.';
 });
 // Never run third-party code until the old BYOK value has been removed.
 if(window.cineforgeStorageClean!==true)return;
 // Enable only after the Google CMP message has been published and verified.
 if(document.documentElement.dataset.adsenseReady!=='true')return;
 // Restrict future activation to the homepage, even after accidental inclusion.
 if(!['/','/index.html'].includes(window.location.pathname))return;
 const slot=document.querySelector('.adsbygoogle');
 if(slot)document.querySelector('.advertisement').hidden=false;
 const script=document.createElement('script');
 script.async=true;
 script.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4434840104092492';
 script.crossOrigin='anonymous';
 script.onload=()=>{if(slot)(window.adsbygoogle=window.adsbygoogle||[]).push({});};
 document.head.append(script);
 if(slot){
  const observer=new MutationObserver(()=>{
   if(slot.dataset.adStatus==='unfilled')document.querySelector('.advertisement').hidden=true;
  });
  observer.observe(slot,{attributes:true,attributeFilter:['data-ad-status']});
 }
})();
