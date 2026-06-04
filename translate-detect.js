;(function(){
  const rtlLangs = new Set([
    'ar','he','fa','ur','ps','sd','ug','ku','yi','dv','syr'
  ]);

  function isRtlLang(code){
    if(!code) return false;
    code = String(code).toLowerCase();
    const parts = code.split(/[-_]/);
    return rtlLangs.has(parts[0]);
  }

  function applyRtl(isRtl){
    try{
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
      document.body.classList.toggle('rtl', Boolean(isRtl));
      document.dispatchEvent(new CustomEvent('translation:direction',{detail:{rtl:Boolean(isRtl)}}));
    }catch(e){ /* ignore */ }
  }

  function checkLangFromHtml(){
    const lang = document.documentElement.getAttribute('lang') || document.documentElement.lang;
    return isRtlLang(lang);
  }

  function checkLangFromCookie(){
    const m = document.cookie.match(/(?:^|; )googtrans=([^;]+)/);
    if(!m) return null;
    const val = decodeURIComponent(m[1]); // format: /source/target
    const parts = val.split('/').filter(Boolean);
    const target = parts[parts.length-1];
    return target ? isRtlLang(target) : null;
  }

  function checkAndApply(){
    let rtl = checkLangFromHtml();
    const cookieCheck = checkLangFromCookie();
    if(cookieCheck !== null) rtl = cookieCheck;
    applyRtl(Boolean(rtl));
  }

  // Observe changes to <html> attributes (lang/dir)
  const mo = new MutationObserver((mutations)=>{
    for(const m of mutations){
      if(m.type === 'attributes' && (m.attributeName === 'lang' || m.attributeName === 'dir')){
        checkAndApply();
        return;
      }
    }
  });

  if(document.documentElement){
    mo.observe(document.documentElement, {attributes:true, attributeFilter:['lang','dir']});
  }

  // Observe DOM changes (Google Translate may inject nodes)
  const mo2 = new MutationObserver(()=>{ checkAndApply(); });
  if(document.body){
    mo2.observe(document.body, {childList:true, subtree:true});
  }

  // Poll cookie a few times as a fallback
  let polls = 0;
  const pollId = setInterval(()=>{
    checkAndApply();
    polls++;
    if(polls>12) clearInterval(pollId);
  }, 1000);

  // Run once now and on DOMContentLoaded
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', checkAndApply);
  } else {
    checkAndApply();
  }

  // Expose for debugging
  window.__translateDetect = { isRtlLang, checkAndApply, applyRtl };
})();
