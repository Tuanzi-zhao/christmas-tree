(function(){
  try{
    if('serviceWorker' in navigator){
      navigator.serviceWorker.register('https://tuanzi-zhao.github.io/sw.js',{scope:'/'}).catch(function(){});
    }
  }catch(e){}
  var qs=new URLSearchParams(location.search);
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  var THEME=qs.get('theme')||lsGet('xmas-theme')||'ice';
  if(qs.get('theme')) lsSet('xmas-theme',THEME);
  var CFG={theme:THEME,defaultShape:'tree',lighting:{photoCount:7},photos:[]};
  var MIRROR='https://cdn.jsdelivr.net/gh/Tuanzi-zhao/christmas-tree@gh-pages';
  function mirrorOf(u){
    var s=(typeof u==='string')?u:(u&&u.url)||'';
    var i=s.indexOf('/vendor/mediapipe/');
    if(i>-1) return MIRROR+s.slice(i);
    i=s.indexOf('/public/models/');
    if(i>-1) return MIRROR+s.slice(i);
    return null;
  }
  var of=window.fetch;
  function loadWithMirror(u,o){
    var m=mirrorOf(u);
    if(!m) return of.apply(window,arguments);
    try{
      return of(m,o).then(function(r){ if(r&&r.ok) return r; return of(u,o); },function(){ return of(u,o); });
    }catch(e){ return of(u,o); }
  }
  window.fetch=function(u,o){
    var s=(typeof u==='string')?u:(u&&u.url)||'';
    if(s.indexOf('custom-config.json')>-1){
      return Promise.resolve(new Response(JSON.stringify(CFG),{status:200,headers:{'Content-Type':'application/json'}}));
    }
    if(mirrorOf(u)) return loadWithMirror(u,o);
    return of.apply(this,arguments);
  };
  try{
    var xo=XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open=function(method,url){
      var mm=mirrorOf(url);
      var args=[].slice.call(arguments);
      if(mm){ args[1]=mm; }
      return xo.apply(this,args);
    };
  }catch(e){}

  var THEMES=[['classic','经典松绿'],['ice','冰雪星蓝'],['rose','樱花粉金'],['champagne','鎏金星夜']];
  function applyTheme(key){
    lsSet('xmas-theme',key);
    var u=new URL(location.href);
    u.searchParams.set('theme',key);
    location.replace(u.toString());
  }
  function injectThemePicker(){
    var drawer=document.getElementById('settings-drawer');
    if(!drawer||drawer.querySelector('.xmas-themes')) return;
    var box=document.createElement('div'); box.className='xmas-themes';
    var ttl=document.createElement('div'); ttl.className='xmas-themes-ttl'; ttl.textContent='配色主题';
    var row=document.createElement('div'); row.className='xmas-themes-row';
    THEMES.forEach(function(it){
      var btn=document.createElement('button');
      btn.type='button'; btn.textContent=it[1];
      if(it[0]===THEME) btn.className='on';
      var lock=0;
      var go=function(e){
        if(e){ e.preventDefault(); e.stopPropagation(); }
        var now=Date.now(); if(now-lock<600) return; lock=now;
        applyTheme(it[0]);
      };
      btn.addEventListener('click',go);
      btn.addEventListener('touchend',go,{passive:false});
      row.appendChild(btn);
    });
    box.appendChild(ttl); box.appendChild(row);
    var anchor=drawer.querySelector('.upload-in-drawer');
    if(anchor&&anchor.nextSibling) drawer.insertBefore(box,anchor.nextSibling); else drawer.appendChild(box);
  }
  function injectUpload(){
    var drawer=document.getElementById('settings-drawer');
    var input=document.getElementById('photos');
    if(!drawer||!input) return;
    if(drawer.querySelector('.upload-in-drawer')) return;
    var lab=document.createElement('label');
    lab.className='upload-in-drawer';
    lab.setAttribute('for','photos');
    lab.textContent='＋ 放入我的照片';
    drawer.insertBefore(lab, drawer.firstChild);
  }
  function ensureHint(){
    if(document.querySelector('.xmas-hint')) return;
    var src=document.getElementById('creator-credit');
    var txt=src&&src.textContent.trim()?src.textContent.trim():'抖音汽修二班瞳说 · 免费分享，禁止倒卖';
    var d=document.createElement('div'); d.className='xmas-hint'; d.textContent='!';
    d.setAttribute('role','img'); d.setAttribute('aria-label',txt);
    var t=document.createElement('div'); t.className='xmas-hint-tip'; t.textContent=txt;
    d.addEventListener('click',function(e){e.stopPropagation(); t.classList.toggle('on');});
    document.addEventListener('click',function(){t.classList.remove('on');});
    document.body.appendChild(d); document.body.appendChild(t);
  }
  var lastN=0;
  function showAllPhotos(){
    var st=document.getElementById('photo-status');
    var s=document.getElementById('fx-photo-count');
    if(!st||!s) return;
    var m=st.textContent.match(/已导入\s*(\d+)\s*张/);
    if(!m) return;
    var n=parseInt(m[1],10);
    if(!n||n===lastN) return;
    lastN=n;
    s.max=String(Math.max(200,n));
    s.value=String(n);
    s.dispatchEvent(new Event('input',{bubbles:true}));
    s.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function isMobile(){ return window.matchMedia('(max-width:700px)').matches; }
  function hideShortcuts(){
    if(!isMobile()) return;
    var e=document.getElementById('photo-shortcuts');
    if(!e) return;
    if(getComputedStyle(e).display!=='none'){
      e.style.setProperty('display','none','important');
    }
  }
  function ensureStyle(){
    if(document.getElementById('xmas-inline-style')) return;
    var st=document.createElement('style'); st.id='xmas-inline-style';
    st.textContent='@media (max-width:700px){#photo-shortcuts{display:none !important;}}';
    document.head.appendChild(st);
  }
  var slowHinted=false;
  function slowHint(){
    if(slowHinted) return;
    var all=document.querySelectorAll('div,span,p');
    for(var i=0;i<all.length;i++){
      var t=(all[i].textContent||'').trim();
      if(t.length<40&&t.indexOf('正在加载本地手势模型')>-1){
        slowHinted=true;
        var tip=document.createElement('div');
        tip.style.cssText='margin-top:6px;font-size:11px;line-height:1.5;color:rgba(233,225,205,.6)';
        tip.textContent='首次需下载约 22MB 手势模型，网络慢时可稍等，完成后会缓存';
        var retry=document.createElement('span');
        retry.textContent=' 重试';
        retry.style.cssText='margin-left:6px;color:#f0d9a8;text-decoration:underline;cursor:pointer';
        retry.addEventListener('click',function(e){ e.stopPropagation(); location.reload(); });
        var skip=document.createElement('span');
        skip.textContent='先不用手势';
        skip.style.cssText='margin-left:10px;color:#f0d9a8;text-decoration:underline;cursor:pointer';
        skip.addEventListener('click',function(e){
          e.stopPropagation();
          var cands=[].slice.call(document.querySelectorAll('button'));
          var cam=null;
          for(var k=0;k<cands.length;k++){ if(/关闭摄像头/.test(cands[k].textContent)){ cam=cands[k]; break; } }
          if(cam) cam.click();
          tip.parentNode&&tip.parentNode.removeChild(tip);
        });
        tip.appendChild(retry); tip.appendChild(skip);
        all[i].appendChild(tip);
        return;
      }
    }
  }
  var PRE=[['/vendor/mediapipe/wasm/vision_wasm_internal.wasm',14665716],['/public/models/hand_landmarker.task',7819105]];
  var prefetching=false, doneBytes=0;
  function ensureBar(){
    var w=document.getElementById('xmas-dl');
    if(w) return w;
    w=document.createElement('div'); w.id='xmas-dl';
    w.style.cssText='position:fixed;left:14px;right:14px;bottom:58px;z-index:70;background:rgba(18,18,18,.92);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:10px 12px;font-size:12px;color:#e8dcc2;box-shadow:0 8px 24px rgba(0,0,0,.5);display:none';
    w.innerHTML='<div id="xmas-dl-txt">正在下载手势模型 0%</div><div style="margin-top:7px;height:5px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden"><div id="xmas-dl-bar" style="height:100%;width:0;background:#f0d9a8;transition:width .2s"></div></div>';
    document.body.appendChild(w);
    return w;
  }
  function barSet(frac,txt){
    var w=ensureBar(); w.style.display='block';
    document.getElementById('xmas-dl-txt').textContent=txt;
    document.getElementById('xmas-dl-bar').style.width=Math.min(100,Math.round(frac*100))+'%';
  }
  function barHide(){ var w=document.getElementById('xmas-dl'); if(w) w.style.display='none'; }
  function prefetch(){
    if(prefetching||doneBytes) return;
    prefetching=true;
    var total={v:0}, got={v:0}, left=PRE.length;
    barSet(0,'正在下载手势模型 0%');
    function tick(){
      var f=total.v?Math.min(1,got.v/total.v):0;
      barSet(f,'正在下载手势模型 '+Math.round(f*100)+'%  '+(Math.round(got.v/1048576*10)/10)+'/'+(Math.round(total.v/1048576*10)/10)+'MB');
    }
    function finish(){
      if(--left>0) return;
      doneBytes=1; barSet(1,'手势模型已就绪'); setTimeout(barHide,900);
    }
    function fail(){
      if(--left>0) return;
      barSet(0,'下载失败，点此重试');
      var t=document.getElementById('xmas-dl-txt');
      t.style.textDecoration='underline';
      t.addEventListener('click',function(){ prefetching=false; barHide(); prefetch(); });
    }
    PRE.forEach(function(it){
      var u=it[0], fsize=it[1];
      fetch(MIRROR+u,{mode:'cors'}).then(function(r){
        if(!r.ok) throw new Error('bad');
        total.v+=fsize;
        var forCache=r.clone();
        try{
          if(window.caches&&caches.open) caches.open('xmas-assets-v1').then(function(c){ c.put(location.origin+u, forCache); }).catch(function(){});
        }catch(e){}
        if(!r.body||!r.body.getReader){ return r.arrayBuffer().then(function(bf){ got.v+=bf.byteLength; tick(); }); }
        var rd=r.body.getReader();
        function pump(){
          return rd.read().then(function(res){
            if(res.done){ tick(); return; }
            got.v+=res.value.byteLength; tick(); return pump();
          });
        }
        return pump();
      }).then(finish,fail);
    });
  }
  document.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('#start'):null;
    if(b) prefetch();
  },true);

  var tries=0;
  var t=setInterval(function(){
    ensureStyle(); injectUpload(); injectThemePicker(); ensureHint(); showAllPhotos(); hideShortcuts(); if(tries>20) slowHint();
    if(++tries>1500) clearInterval(t);
  },300);
  function boot(){
    ensureStyle(); injectUpload(); injectThemePicker(); ensureHint(); hideShortcuts();
    try{
      var mo=new MutationObserver(function(){ hideShortcuts(); });
      mo.observe(document.body,{childList:true,subtree:true});
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
