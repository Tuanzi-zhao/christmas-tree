(function(){
  var MAXSIDE=window.matchMedia('(max-width:700px)').matches?1600:2048;
  var cache=[], curN=0, manual=false;
  function key(n){ return String(n||'').replace(/\.[^.]+$/,'').toLowerCase(); }
  function open(){ return new Promise(function(res,rej){ var r=indexedDB.open('xmas-photos-v1',1);
    r.onupgradeneeded=function(){ if(!r.result.objectStoreNames.contains('photos')) r.result.createObjectStore('photos',{keyPath:'i'}); };
    r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(r.error); }; }); }
  function getAll(){ return open().then(function(db){ return new Promise(function(res,rej){
    var tx=db.transaction('photos','readonly'), q=tx.objectStore('photos').getAll();
    q.onsuccess=function(){ res(q.result||[]); }; q.onerror=function(){ rej(q.error); }; }); }); }
  function load(){ return getAll().then(function(rows){
    rows.sort(function(a,b){ return a.i-b.i; });
    var seen={}, list=[];
    rows.forEach(function(r){ var k=key(r.name); if(seen[k]) return; seen[k]=1; list.push({name:r.name, type:r.type||'image/jpeg', blob:r.blob}); });
    cache=list; if(list.length) curN=list.length;
  }).catch(function(){}); }
  function shrink(file){ return new Promise(function(res){
    var img=new Image(), u=URL.createObjectURL(file);
    img.onload=function(){
      try{
        var w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
        if(!w||!h){ URL.revokeObjectURL(u); res(file); return; }
        var sc=Math.min(1,MAXSIDE/Math.max(w,h)), cw=Math.max(1,Math.round(w*sc)), ch=Math.max(1,Math.round(h*sc));
        var c=document.createElement('canvas'); c.width=cw; c.height=ch; c.getContext('2d').drawImage(img,0,0,cw,ch);
        c.toBlob(function(b){ URL.revokeObjectURL(u); res(b? new File([b],(file.name||'photo').replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'}) : file); },'image/jpeg',0.9);
      }catch(e){ URL.revokeObjectURL(u); res(file); }
    };
    img.onerror=function(){ URL.revokeObjectURL(u); res(file); };
    img.src=u;
  }); }
  function tip(m){
    var d=document.createElement('div');
    d.style.cssText='position:fixed;left:50%;top:112px;transform:translateX(-50%);z-index:76;max-width:84vw;padding:9px 13px;border-radius:11px;background:rgba(18,18,18,.95);border:1px solid rgba(255,255,255,.14);color:#e8dcc2;font-size:11.5px;line-height:1.55;box-shadow:0 8px 22px rgba(0,0,0,.5);text-align:center';
    d.textContent=m; document.body.appendChild(d);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); },4200);
  }
  window.addEventListener('change',function(e){
    var inp=e.target;
    if(!inp||inp.id!=='photos') return;
    var files=[].slice.call(inp.files||[]);
    if(!files.length) return;
    var seen={}, merged=[];
    cache.forEach(function(it){ var k=key(it.name); if(seen[k]) return; seen[k]=1; merged.push(it); });
    var before=merged.length, added=[];
    files.forEach(function(f){ var k=key(f.name); if(seen[k]) return; seen[k]=1; merged.push({name:f.name, type:f.type||'image/jpeg', blob:f}); added.push(f); });
    var over=0;
    if(merged.length>21){ over=merged.length-21; merged=merged.slice(0,21); }
    if(merged.length!==files.length){
      var dt=new DataTransfer();
      merged.forEach(function(it){ try{ dt.items.add(new File([it.blob], it.name, {type:it.type||'image/jpeg'})); }catch(err){} });
      if(dt.files.length){ try{ inp.files=dt.files; }catch(err){} }
    }
    curN=merged.length;
    if(added.length){
      Promise.all(added.map(shrink)).then(function(shrunk){
        var by={}; added.forEach(function(f,i){ by[key(f.name)]=shrunk[i]; });
        cache=merged.map(function(it){ var s=by[key(it.name)]; return s? {name:s.name, type:s.type, blob:s} : it; });
      }).catch(function(){});
    }else{ cache=merged.slice(); }
    var msg='';
    if(before>0&&added.length) msg='已加入 '+(merged.length-before)+' 张，合计 '+merged.length+' 张';
    if(over) msg+=(msg?'；':'')+'最多放 21 张，多出的 '+over+' 张没有导入';
    if(msg) tip(msg);
  },true);
  var appliedN=-1, retryTimer=null;
  function applyCount(n){
    if(!n||manual) return;
    var s=document.getElementById('fx-photo-count'); if(!s) return;
    if(s.max!=='200') s.max='200';
    if(!s.__wm){
      s.__wm=1;
      ['pointerdown','touchstart','keydown'].forEach(function(ev){ s.addEventListener(ev,function(){ manual=true; },{passive:true}); });
    }
    if(appliedN===n) return;
    appliedN=n;
    if(s.value===String(n)) return;
    s.value=String(n);
    s.dispatchEvent(new Event('input',{bubbles:true}));
    s.dispatchEvent(new Event('change',{bubbles:true}));
    clearTimeout(retryTimer);
    retryTimer=setTimeout(function(){
      var t=document.getElementById('fx-photo-count');
      if(t&&!manual&&t.value!==String(n)){
        t.value=String(n);
        t.dispatchEvent(new Event('input',{bubbles:true}));
        t.dispatchEvent(new Event('change',{bubbles:true}));
      }
    },1500);
  }
  setInterval(function(){ applyCount(curN||cache.length); },400);
  load();
  document.addEventListener('DOMContentLoaded',load);
})();
