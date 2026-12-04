// This must run before any third-party code on every advertising-origin page.
window.cineforgeStorageClean=false;
try{
 localStorage.removeItem('cineforge.byok.v1');
 window.cineforgeStorageClean=localStorage.getItem('cineforge.byok.v1')===null;
}catch{
 // Fail closed: the ad loader must not run when old keys cannot be removed.
}
