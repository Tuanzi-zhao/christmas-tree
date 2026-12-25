(function(){
  try{
    if('serviceWorker' in navigator){
      navigator.serviceWorker.register('https://tuanzi-zhao.github.io/sw.js',{scope:'/'}).catch(function(){});
    }
  }catch(e){}
  var qs=new URLSearchParams(location.search);
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function ssGet(k){ try{ return sessionStorage.getItem(k); }catch(e){ return null; } }
  function ssSet(k,v){ try{ sessionStorage.setItem(k,v); }catch(e){} }
  // 捏合灵敏度：原版默认 0.28 偏严（手指稍远/捏不紧就捏不动），默认放宽到 0.36，保留用户自定义
  var PINCH_DEF=0.36;
  function tuneThreshold(){
    try{
      var el=document.getElementById('threshold');
      if(!el) return;
      if(el.__pinchBound!==1){
        el.__pinchBound=1;
        el.addEventListener('input',function(){ lsSet('xmas-pinch',el.value); });
        el.addEventListener('change',function(){ lsSet('xmas-pinch',el.value); });
      }
      var saved=lsGet('xmas-pinch');
      var want=(saved!==null&&saved!=='')?parseFloat(saved):PINCH_DEF;
      if(!isFinite(want)) want=PINCH_DEF;
      if(want<0.15) want=0.15;
      if(want>0.5) want=0.5;
      if(Math.abs(parseFloat(el.value)-want)>0.0001){
        el.value=String(want);
        el.setAttribute('value',String(want));
        var out=document.getElementById('threshold-value');
        if(out) out.textContent=want.toFixed(2);
        el.dispatchEvent(new Event('input',{bubbles:true}));
      }
      var hint=document.getElementById('hint');
      if(hint&&hint.textContent.indexOf('灵敏度调大')<0) hint.textContent='双手均可入画 · 捏不住就把灵敏度调大一点';
    }catch(e){}
  }
  tuneThreshold();
  var THEME=qs.get('theme')||lsGet('xmas-theme')||'ice';
  if(qs.get('theme')) lsSet('xmas-theme',THEME);
  var CFG={theme:THEME,defaultShape:'tree',lighting:{photoCount:7},photos:[]};
  var CFGURL='custom-config.json';
  var of=window.fetch;
  window.fetch=function(u,o){
    var s=(typeof u==='string')?u:(u&&u.url)||'';
    if(s.indexOf(CFGURL)>-1){
      return Promise.resolve(new Response(JSON.stringify(CFG),{status:200,headers:{'Content-Type':'application/json'}}));
    }
    return of.apply(this,arguments);
  };

  var CRASHED=ssGet('xmas-gesture-on')==='1';

  try{
    var md=navigator.mediaDevices;
    if(md&&md.getUserMedia){
      var og=md.getUserMedia.bind(md);
      md.getUserMedia=function(c){
        try{
          if(c&&c.video){
            var v=(c.video===true)?{}:Object.assign({},c.video);
            v.width={ideal:640}; v.height={ideal:480}; v.frameRate={ideal:24,max:30};
            c=Object.assign({},c,{video:v});
          }
        }catch(e){}
        return og(c);
      };
    }
  }catch(e){}

  function injectUpload(){
    var drawer=document.getElementById('settings-drawer');
    var panel=document.getElementById('photo-order-settings');
    var input=document.getElementById('photos');
    if(!drawer||!panel||!input) return;
    if(panel.querySelector('.upload-in-drawer')) return;
    var list=panel.querySelector('#photo-order-list');
    var lab=document.createElement('label');
    lab.className='upload-in-drawer';
    lab.setAttribute('for','photos');
    lab.textContent='＋ 放入我的照片';
    var actions=document.createElement('div'); actions.className='xmas-photo-actions';
    if(list){ panel.insertBefore(lab,list); panel.insertBefore(actions,list); }
    else{ panel.appendChild(lab); panel.appendChild(actions); }
  }
  var THEMES=[['classic','经典松绿'],['ice','冰雪星蓝'],['rose','樱花粉金'],['champagne','鎏金星夜']];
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
      btn.addEventListener('click',function(e){
        e.preventDefault(); e.stopPropagation();
        applyTheme(it[0]);
      });
      row.appendChild(btn);
    });
    box.appendChild(ttl); box.appendChild(row);
    var anchor=drawer.querySelector('#photo-order-settings');
    if(anchor&&anchor.nextSibling) drawer.insertBefore(box,anchor.nextSibling); else drawer.appendChild(box);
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
  function injectClearBtn(){
    var drawer=document.getElementById('settings-drawer');
    var panel=document.getElementById('photo-order-settings');
    var actions=panel&&panel.querySelector('.xmas-photo-actions');
    if(!drawer||!panel||!actions) return;
    if(panel.querySelector('.xmas-clear-photos')) return;
    var b=document.createElement('button');
    b.type='button';
    b.className='xmas-clear-photos';
    b.style.cssText='flex:1;margin:0;padding:8px 10px;font-size:11.5px;border-radius:8px;border:1px solid rgba(233,225,205,.28);background:transparent;color:rgba(233,225,205,.85);cursor:pointer';
    b.textContent='清空照片';
    var armed=false, timer=null;
    function disarm(){
      armed=false; b.textContent='清空照片';
      b.style.borderColor='rgba(233,225,205,.28)'; b.style.color='rgba(233,225,205,.85)';
    }
    b.addEventListener('click',function(e){
      e.preventDefault(); e.stopPropagation();
      if(!armed){
        armed=true; b.textContent='再点一次清空（不可恢复）';
        b.style.borderColor='rgba(226,120,120,.75)'; b.style.color='#f0a8a8';
        clearTimeout(timer); timer=setTimeout(disarm,4000);
        return;
      }
      clearTimeout(timer);
      b.textContent='正在清空…';
      try{ ssSet('xmas-clear-done','1'); }catch(err){}
      function reset(){
        try{ var inp=document.getElementById('photos'); if(inp) inp.value=''; }catch(err){}
        location.reload();
      }
      try{
        var r=indexedDB.open('xmas-photos-v1',1);
        r.onupgradeneeded=function(){ if(!r.result.objectStoreNames.contains('photos')) r.result.createObjectStore('photos',{keyPath:'i'}); };
        r.onsuccess=function(){
          try{
            var db=r.result;
            var tx=db.transaction('photos','readwrite');
            tx.objectStore('photos').clear();
            tx.oncomplete=reset; tx.onerror=reset;
          }catch(err){ reset(); }
        };
        r.onerror=reset;
      }catch(err){ reset(); }
    });
    actions.appendChild(b);
  }
  function afterClear(){
    if(ssGet('xmas-clear-done')!=='1') return;
    ssSet('xmas-clear-done','');
    var s=document.getElementById('fx-photo-count');
    if(s){
      s.value='1';
      s.dispatchEvent(new Event('input',{bubbles:true}));
      s.dispatchEvent(new Event('change',{bubbles:true}));
    }
    toast('照片已清空，树上金色框是示例卡位，放入新照片即替换');
  }

  // 照片顺序列表：勾选 + 批量删除（查看大图弹窗不提供删除）
  var selNames={}, selTimer=null, selArmed=false, cachedReal={}, realBound=false;
  function realNameSet(){
    return idbGetAll().then(function(rows){
      var m={}; rows.forEach(function(r){ m[r.name||'']=1; });
      cachedReal=m; return m;
    }).catch(function(){ return cachedReal; });
  }
  function refreshSelectedBtn(btn){
    if(!btn) return;
    var n=Object.keys(selNames).length;
    if(!selArmed) btn.textContent=n?('删除所选（'+n+' 张）'):'删除所选';
    btn.style.opacity=n?'1':'.45';
  }
  function ensureSelectedBtn(){
    var panel=document.getElementById('photo-order-settings');
    var actions=panel&&panel.querySelector('.xmas-photo-actions');
    if(!panel||!actions) return null;
    var b=actions.querySelector('.xmas-delete-selected');
    if(b) return b;
    b=document.createElement('button');
    b.type='button'; b.className='xmas-delete-selected';
    b.style.cssText='flex:1;margin:0;padding:8px 10px;font-size:11.5px;border-radius:8px;border:1px solid rgba(233,225,205,.28);background:transparent;color:rgba(233,225,205,.85);cursor:pointer';
    actions.appendChild(b);
    b.addEventListener('click',function(e){
      e.preventDefault(); e.stopPropagation();
      var n=Object.keys(selNames).length;
      if(!n){ toast('先勾选要删除的照片'); return; }
      if(!selArmed){
        selArmed=true;
        b.textContent='再点一次删除 '+n+' 张（不可恢复）';
        b.style.borderColor='rgba(226,120,120,.75)'; b.style.color='#f0a8a8';
        clearTimeout(selTimer); selTimer=setTimeout(disarmSel,4000);
        return;
      }
      clearTimeout(selTimer); doDeleteSelected();
    });
    refreshSelectedBtn(b);
    return b;
  }
  function disarmSel(){
    selArmed=false;
    var b=document.querySelector('.xmas-delete-selected');
    if(b){ b.style.borderColor='rgba(233,225,205,.28)'; b.style.color='rgba(233,225,205,.85)'; }
    refreshSelectedBtn(b);
  }
  function ensureBatchDelete(){
    var ol=document.getElementById('photo-order-list');
    var btn=ensureSelectedBtn();
    if(!ol){ refreshSelectedBtn(btn); return; }
    realNameSet().then(function(real){
      real=real||{};
      var lis=[].slice.call(ol.children);
      lis.forEach(function(li){
        var sp=li.querySelector('span');
        var name=sp?sp.textContent.trim():'';
        var img=li.querySelector('img');
        var src=img?img.src:'';
        var isPlaceholder=src.indexOf('data:image/png')===0; // 示例卡位为内置 PNG 占位图
        var cb=li.querySelector('.xmas-photo-check');
        if(isPlaceholder){ // 示例卡位不加勾选框，已误加的移除
          if(cb) cb.parentNode.removeChild(cb);
          return;
        }
        li.style.gridTemplateColumns='auto 34px minmax(0,1fr) auto';
        if(!cb){
          cb=document.createElement('input');
          cb.type='checkbox'; cb.className='xmas-photo-check';
          cb.style.cssText='width:16px;height:16px;accent-color:#c9aa70;cursor:pointer;margin:0';
          cb.addEventListener('change',function(){
            if(cb.checked) selNames[name]=1; else delete selNames[name];
            refreshSelectedBtn(btn);
          });
          li.insertBefore(cb,li.firstChild);
        }
        cb.dataset.name=name;
        cb.checked=!!selNames[name];
      });
      refreshSelectedBtn(btn);
    }).catch(function(){});
    if(!realBound){
      realBound=true;
      new MutationObserver(function(){ ensureBatchDelete(); }).observe(ol,{childList:true,subtree:true});
    }
  }
  function getAllRowsRetry(retry){
    return idbGetAll().then(function(rows){
      if(rows.length || retry<=0) return rows;
      return new Promise(function(res){ setTimeout(function(){ getAllRowsRetry(retry-1).then(res); },300); });
    });
  }
  function doDeleteSelected(){
    var names=Object.keys(selNames);
    if(!names.length) return;
    var set={}; names.forEach(function(n){ set[n]=1; });
    getAllRowsRetry(3).then(function(rows){
      if(!rows.length){ toast('照片读取中，请稍后再试'); return; } // 防 IDB 竞争空读导致误清空
      var rest=[], removed=0;
      rows.forEach(function(r){
        if(set[r.name||'']){ removed++; return; }
        rest.push({i:rest.length, name:r.name, type:r.type, blob:r.blob});
      });
      return idbPutAll(rest).then(function(){
        try{ ssSet('xmas-deleted-count',String(removed)); }catch(err){}
        try{ var inp=document.getElementById('photos'); if(inp) inp.value=''; }catch(err){}
        location.reload();
      });
    }).catch(function(){});
  }
  function afterDelete(){
    var n=parseInt(ssGet('xmas-deleted-count')||'0',10);
    if(!n) return;
    ssSet('xmas-deleted-count','');
    idbGetAll().then(function(rows){
      if(!rows.length){
        var s=document.getElementById('fx-photo-count');
        if(s){ s.value='1'; s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true})); }
        try{ manualBall=true; targetN=1; }catch(e){}
        toast('照片已全部清空，树上金色框是示例卡位');
      }else{
        toast('已删除 '+n+' 张，剩余 '+rows.length+' 张');
      }
    }).catch(function(){ toast('已删除 '+n+' 张'); });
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
          if(tip.parentNode) tip.parentNode.removeChild(tip);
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
    w.style.cssText='position:fixed;left:40px;bottom:12px;z-index:70;width:166px;max-width:calc(100vw - 108px);background:rgba(18,18,18,.94);border:1px solid rgba(255,255,255,.14);border-radius:9px;padding:5px 8px;font-size:9.5px;line-height:1.35;color:#e8dcc2;box-shadow:0 6px 18px rgba(0,0,0,.5);display:none';
    w.innerHTML='<div id="xmas-dl-txt" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">手势模型 0%</div><div style="margin-top:4px;height:3px;border-radius:2px;background:rgba(255,255,255,.14);overflow:hidden"><div id="xmas-dl-bar" style="height:100%;width:0;background:#f0d9a8;transition:width .2s"></div></div>';
    document.body.appendChild(w);
    return w;
  }
  function barSet(frac,txt){
    var w=ensureBar(); w.style.display='block';
    document.getElementById('xmas-dl-txt').textContent=txt;
    document.getElementById('xmas-dl-bar').style.width=Math.min(100,Math.round(frac*100))+'%';
  }
  function barHide(){ var w=document.getElementById('xmas-dl'); if(w) w.style.display='none'; }
  function mb(b){ return Math.round(b/1048576*10)/10; }
  function prefetch(){
    if(prefetching||doneBytes) return;
    prefetching=true;
    var total={v:PRE.reduce(function(a,b){return a+b[1];},0)}, got={v:0};
    barSet(0,'手势模型下载 0%');
    function tick(){
      var f=total.v?Math.min(1,got.v/total.v):0;
      barSet(f,'手势模型 '+Math.round(f*100)+'%  '+mb(got.v)+'/'+mb(total.v)+'MB');
    }
    function finish(){
      doneBytes=1; barSet(1,'手势模型已就绪'); setTimeout(barHide,900);
    }
    function fail(){
      barSet(0,'下载失败，点此重试');
      var t=document.getElementById('xmas-dl-txt');
      t.style.textDecoration='underline';
      t.addEventListener('click',function(){ prefetching=false; barHide(); prefetch(); });
    }
    var idx=0;
    function step(){
      if(idx>=PRE.length){ finish(); return; }
      var it=PRE[idx++];
      var u=it[0], fsize=it[1];
      var settled=false, stall=null;
      function ok(){ if(settled) return; settled=true; clearTimeout(stall); step(); }
      function bad(){ if(settled) return; settled=true; clearTimeout(stall); fail(); }
      function arm(){ clearTimeout(stall); stall=setTimeout(ok,10000); }
      arm();
      fetch(u,{cache:'default'}).then(function(r){
        if(!r.ok) throw new Error('bad');
        if(!r.body||!r.body.getReader){ return r.arrayBuffer().then(function(bf){ got.v+=Math.min(fsize,bf.byteLength); tick(); ok(); }); }
        var rd=r.body.getReader();
        function pump(){
          return rd.read().then(function(res){
            if(res.done){ tick(); ok(); return; }
            got.v+=res.value.byteLength; tick(); arm(); return pump();
          });
        }
        return pump();
      }).then(function(){},bad);
    }
    step();
  }
  document.addEventListener('click',function(e){
    var b=e.target&&e.target.closest?e.target.closest('#start'):null;
    if(b) prefetch();
  },true);

  function applyTheme(key){
    var name='';
    for(var i=0;i<THEMES.length;i++){ if(THEMES[i][0]===key) name=THEMES[i][1]; }
    lsSet('xmas-theme',key);
    ssSet('xmas-theme-toast',name||key);
    var u=new URL(location.href);
    u.searchParams.set('theme',key);
    location.replace(u.toString());
  }
  document.addEventListener('click',function(e){
    if(!e.target||!e.target.closest) return;
    var a=e.target.closest('a.brand, header.topbar a');
    if(!a) return;
    e.preventDefault(); e.stopPropagation();
    var keys=THEMES.map(function(t){return t[0];});
    var i=keys.indexOf(THEME);
    applyTheme(keys[(i+1)%keys.length]);
  },true);

  var PDB='xmas-photos-v1', restoring=false;
  function idbOpen(){
    return new Promise(function(res,rej){
      var r=indexedDB.open(PDB,1);
      r.onupgradeneeded=function(){ if(!r.result.objectStoreNames.contains('photos')) r.result.createObjectStore('photos',{keyPath:'i'}); };
      r.onsuccess=function(){ res(r.result); };
      r.onerror=function(){ rej(r.error); };
    });
  }
  function idbPutAll(items){
    return idbOpen().then(function(db){
      return new Promise(function(res,rej){
        var tx=db.transaction('photos','readwrite'), st=tx.objectStore('photos');
        st.clear();
        items.forEach(function(it){ st.put(it); });
        tx.oncomplete=function(){ res(); };
        tx.onerror=function(){ rej(tx.error); };
      });
    });
  }
  function idbGetAll(){
    return idbOpen().then(function(db){
      return new Promise(function(res,rej){
        var tx=db.transaction('photos','readonly'), st=tx.objectStore('photos');
        var q=st.getAll();
        q.onsuccess=function(){ res(q.result||[]); };
        q.onerror=function(){ rej(q.error); };
      });
    });
  }
  function shrink(file,maxSide){
    return new Promise(function(res){
      var img=new Image(), url=URL.createObjectURL(file);
      img.onload=function(){
        try{
          var w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
          if(!w||!h){ URL.revokeObjectURL(url); res(file); return; }
          var sc=Math.min(1,maxSide/Math.max(w,h));
          var cw=Math.max(1,Math.round(w*sc)), ch=Math.max(1,Math.round(h*sc));
          var c=document.createElement('canvas'); c.width=cw; c.height=ch;
          c.getContext('2d').drawImage(img,0,0,cw,ch);
          c.toBlob(function(b){
            URL.revokeObjectURL(url);
            res(b? new File([b],(file.name||'photo').replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'}) : file);
          },'image/jpeg',0.9);
        }catch(e){ URL.revokeObjectURL(url); res(file); }
      };
      img.onerror=function(){ URL.revokeObjectURL(url); res(file); };
      img.src=url;
    });
  }
  document.addEventListener('change',function(e){
    if(!e.target||e.target.id!=='photos') return;
    if(restoring) return;
    var files=[].slice.call(e.target.files||[]);
    if(!files.length) return;
    var maxSide=isMobile()?1600:2048;
    Promise.all(files.map(function(f){ return shrink(f,maxSide); })).then(function(list){
      return idbPutAll(list.map(function(f,i){ return {i:i, name:f.name, type:f.type, blob:f}; }));
    }).catch(function(){});
  },true);
  var restoreTried=0;
  function restorePhotos(){
    if(restoring) return;
    var inp=document.getElementById('photos');
    if(!inp) return;
    if(restoreTried>12) return;
    restoreTried++;
    idbGetAll().then(function(rows){
      if(!rows.length) return;
      if(inp.files&&inp.files.length) return;
      rows.sort(function(a,b){ return a.i-b.i; });
      var dt=new DataTransfer();
      rows.forEach(function(r){
        try{ dt.items.add(new File([r.blob], r.name||('photo'+(r.i+1)+'.jpg'), {type:r.type||'image/jpeg'})); }catch(e){}
      });
      if(!dt.files.length) return;
      restoring=true;
      try{ inp.files=dt.files; }catch(e){ restoring=false; return; }
      inp.dispatchEvent(new Event('change',{bubbles:true}));
      setTimeout(function(){ restoring=false; showAllPhotos(); },1200);
      setTimeout(showAllPhotos, 2600);
    }).catch(function(){});
  }

  var selfQ=false;
  function setQuality(v){
    var q=document.getElementById('quality');
    if(q&&q.value!==v){
      q.value=v;
      selfQ=true;
      q.dispatchEvent(new Event('change',{bubbles:true}));
      selfQ=false;
      return true;
    }
    return false;
  }
  function toast(msg){
    var d=document.createElement('div');
    d.style.cssText='position:fixed;left:50%;top:112px;transform:translateX(-50%);z-index:75;max-width:84vw;padding:9px 13px;border-radius:11px;background:rgba(18,18,18,.95);border:1px solid rgba(255,255,255,.14);color:#e8dcc2;font-size:11.5px;line-height:1.55;box-shadow:0 8px 22px rgba(0,0,0,.5);text-align:center';
    d.textContent=msg;
    document.body.appendChild(d);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); },4200);
  }

  document.addEventListener('change',function(e){
    if(e.target&&e.target.id==='quality'&&!selfQ) savedQuality=null;
  },true);

  var camSeen=false, savedQuality=null;
  function watchCamera(){
    var v=document.getElementById('video');
    var on=!!(v&&v.srcObject);
    if(on&&!camSeen){
      camSeen=true;
      ssSet('xmas-gesture-on','1');
      var q=document.getElementById('quality');
      if(q&&q.value!=='low'){
        savedQuality=q.value;
        setTimeout(function(){
          if(setQuality('low')) toast('手势模式已切「流畅画质」省内存，可手动改回精细；关摄像头后自动恢复');
        },600);
      }
    }else if(!on&&camSeen){
      camSeen=false;
      ssSet('xmas-gesture-on','0');
      var cq=document.getElementById('quality');
      if(savedQuality&&cq&&cq.value==='low') setQuality(savedQuality);
      savedQuality=null;
    }
  }

  var tries=0, themeToastDone=false;
  var t=setInterval(function(){
    tuneThreshold();
    injectClearBtn(); afterClear(); ensureBatchDelete(); afterDelete();
    ensureStyle(); injectUpload(); injectThemePicker(); ensureHint(); showAllPhotos(); hideShortcuts(); if(tries>20) slowHint();
    watchCamera();
    if(tries>6) restorePhotos();
    if(!themeToastDone){
      var tn=ssGet('xmas-theme-toast');
      if(tn){ themeToastDone=true; ssSet('xmas-theme-toast',''); if(tries>8) toast('配色已换：'+tn); }
    }
    if(CRASHED&&!camSeen&&setQuality('low')){
      CRASHED=false;
      toast('上次手势模式内存不足退出了，已先切到流畅画质');
    }
    if(++tries>1500) clearInterval(t);
  },300);
  try{
    var mo=new MutationObserver(function(){ hideShortcuts(); });
    document.addEventListener('DOMContentLoaded',function(){
      mo.observe(document.body,{childList:true,subtree:true});
      ensureStyle(); injectUpload(); injectThemePicker(); ensureHint(); hideShortcuts();
    });
  }catch(e){
    document.addEventListener('DOMContentLoaded',function(){ensureStyle();injectUpload();injectThemePicker();ensureHint();hideShortcuts();});
  }
})();
