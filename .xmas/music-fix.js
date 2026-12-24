/* 背景音乐：你上传的曲目 + 本地自定义音频 */
(function(){
  var LSID='xmas-music-id', LSVOL='xmas-music-vol';
  function ls(k,d){ try{ var v=localStorage.getItem(k); return v===null?d:v; }catch(e){ return d; } }
  function ss(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  var vol=parseFloat(ls(LSVOL,'0.5')); if(!isFinite(vol)) vol=0.5;
  var curId=ls(LSID,'aurora'); if(!curId) curId='aurora';
  var playing=false, audioEl=null, custom=[], sig='';
  var AURORA='./music/xmas-aurora.mp3', DECK='./music/xmas-deck.mp3';

  function label(id){
    if(id==='off') return '关闭音乐';
    if(id==='aurora') return '极光圣诞夜（你上传的）';
    if(id==='deck') return '装饰大厅（Deck the Halls）';
    var c=custom.filter(function(t){ return t.id===id; })[0];
    return c? c.name : id;
  }
  function openDB(){ return new Promise(function(res,rej){
    var r=indexedDB.open('xmas-music-v1',1);
    r.onupgradeneeded=function(){ if(!r.result.objectStoreNames.contains('tracks')) r.result.createObjectStore('tracks',{keyPath:'id'}); };
    r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(r.error); }; }); }
  function dbAll(){ return openDB().then(function(d){ return new Promise(function(res,rej){
    var q=d.transaction('tracks','readonly').objectStore('tracks').getAll();
    q.onsuccess=function(){ res(q.result||[]); }; q.onerror=function(){ rej(q.error); }; }); }); }
  function dbPut(it){ return openDB().then(function(d){ return new Promise(function(res,rej){
    var tx=d.transaction('tracks','readwrite'); tx.objectStore('tracks').put(it);
    tx.oncomplete=function(){ res(); }; tx.onerror=function(){ rej(tx.error); }; }); }); }
  function dbDel(id){ return openDB().then(function(d){ return new Promise(function(res,rej){
    var tx=d.transaction('tracks','readwrite'); tx.objectStore('tracks').delete(id);
    tx.oncomplete=function(){ res(); }; tx.onerror=function(){ rej(tx.error); }; }); }); }

  function stop(){
    playing=false; hint(false);
    if(audioEl){ try{ audioEl.pause(); }catch(e){} }
    paint();
  }
  function hint(on){
    var h=document.getElementById('xm-hint');
    if(!on){ if(h&&h.parentNode) h.parentNode.removeChild(h); return; }
    if(h) return;
    h=document.createElement('div'); h.id='xm-hint';
    h.style.cssText='position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:78;padding:8px 14px;border-radius:999px;background:rgba(18,18,18,.92);border:1px solid rgba(240,217,168,.42);color:#f0d9a8;font-size:11.5px;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.45)';
    h.textContent='轻触屏幕 开启圣诞音乐';
    document.body.appendChild(h);
    setTimeout(function(){ if(h.parentNode&&!playing) h.style.opacity='.5'; },6000);
  }
  function credit(on){
    var c=document.getElementById('xm-credit');
    if(!on){ if(c&&c.parentNode) c.parentNode.removeChild(c); return; }
    if(c) return;
    var box=document.querySelector('.xmas-music'); if(!box) return;
    c=document.createElement('div'); c.id='xm-credit'; c.className='xm-credit';
    c.textContent='音乐：Kevin MacLeod（incompetech.com）· CC BY 4.0';
    box.appendChild(c);
  }
  function paint(){
    credit(curId==='deck');
    if(playing) hint(false);
    var b=document.getElementById('xm-toggle');
    if(b){ var t=playing?'♪ 音乐开':'♪ 音乐关'; if(b.textContent!==t) b.textContent=t; b.classList.toggle('on',playing); b.setAttribute('aria-pressed',playing?'true':'false'); }
    var p=document.getElementById('xm-play'); if(p) p.textContent=playing?'暂停':'播放';
    var fab=document.getElementById('xm-fab'); if(fab) fab.style.display='none';
  }
  function start(id, silent){
    stop();
    if(!id||id==='off'){ return; }
    curId=id; ss(LSID,id);
     if(!audioEl){
      audioEl=document.createElement('audio'); audioEl.loop=true; audioEl.preload='auto';
      audioEl.style.display='none'; audioEl.setAttribute('playsinline','');
      if(document.body) document.body.appendChild(audioEl);
    }
    audioEl.volume=vol;
    if(id==='aurora'){ audioEl.src=AURORA; }
    else if(id==='deck'){ audioEl.src=DECK; }
    else{
      dbAll().then(function(rows){
        var t=rows.filter(function(r){ return r.id===id; })[0];
        if(!t){ if(!silent) toast('这首本地音频找不到了'); return; }
        audioEl.src=URL.createObjectURL(t.blob);
        go();
      }).catch(function(){});
      return;
    }
    go();
    function go(){
      var pr=audioEl.play();
      playing=true; paint();
      if(pr&&pr.catch) pr.catch(function(){
        playing=false; paint();
        armGesture();
        hint(true);
        if(!silent) toast('点一下页面就能播放音乐');
      });
    }
  }
  var armed=false, EVS=['pointerdown','touchstart','touchend','click','keydown'];
  function armGesture(){
    if(armed) return; armed=true;
    function off(){ EVS.forEach(function(ev){ document.removeEventListener(ev,kick,true); }); armed=false; }
    function kick(){
      off();
      if(!playing&&curId&&curId!=='off') start(curId,true);
    }
    EVS.forEach(function(ev){ document.addEventListener(ev,kick,true); });
  }
  function setVol(v){
    vol=Math.max(0,Math.min(1,v)); ss(LSVOL,String(vol));
    if(audioEl) audioEl.volume=vol;
    var s=document.getElementById('xm-vol');
    if(s&&parseFloat(s.value)!==Math.round(vol*100)) s.value=String(Math.round(vol*100));
  }
  function toast(m){
    var d=document.createElement('div');
    d.style.cssText='position:fixed;left:50%;top:112px;transform:translateX(-50%);z-index:80;max-width:84vw;padding:9px 13px;border-radius:11px;background:rgba(18,18,18,.95);border:1px solid rgba(255,255,255,.14);color:#e8dcc2;font-size:11.5px;line-height:1.55;box-shadow:0 8px 22px rgba(0,0,0,.5);text-align:center';
    d.textContent=m; document.body.appendChild(d);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); },3600);
  }

  function renderSel(force){
    var sel=document.getElementById('xm-track'); if(!sel) return;
    var ids=['off','aurora','deck'].concat(custom.map(function(t){ return t.id; }));
    var s=ids.map(function(id){ return id+'\u0001'+label(id); }).join('\u0002');
    if(!force&&s===sig){ if(sel.value!==curId) sel.value=curId; return; }
    sig=s;
    sel.innerHTML=ids.map(function(id){ return '<option value="'+id+'"'+(id===curId?' selected':'')+'>'+label(id)+'</option>'; }).join('');
    sel.value=curId;
    var list=document.getElementById('xm-custom-list');
    if(list){
      list.innerHTML=custom.length? custom.map(function(t){
        return '<span class="xm-tag">'+t.name+'<i data-del="'+t.id+'">×</i></span>'; }).join('') : '';
      [].forEach.call(list.querySelectorAll('i[data-del]'),function(el){
        el.addEventListener('click',function(ev){
          ev.stopPropagation();
          var id=el.getAttribute('data-del');
          dbDel(id).then(function(){
            custom=custom.filter(function(t){ return t.id!==id; });
            if(curId===id){ stop(); curId='off'; ss(LSID,'off'); }
            renderSel(true);
          });
        });
      });
    }
  }
  function buildUI(){
    var drawer=document.getElementById('settings-drawer');
    if(drawer&&!drawer.querySelector('.xmas-music')){
      var box=document.createElement('div'); box.className='xmas-music';
      box.innerHTML='<div class="xmas-themes-ttl">背景音乐</div>'+
        '<select id="xm-track" aria-label="背景音乐曲目"></select>'+
        '<div class="xm-row"><button type="button" id="xm-play">播放</button>'+
        '<input id="xm-vol" type="range" min="0" max="100" step="1" aria-label="音量">'+
        '<label class="xm-add" for="xm-file">＋ 加本地音频</label>'+
        '<input id="xm-file" type="file" accept="audio/*" multiple hidden></div>'+
        '<div id="xm-custom-list" class="xm-tags"></div>';
      var anchor=drawer.querySelector('.xmas-themes');
      if(anchor&&anchor.nextSibling) drawer.insertBefore(box,anchor.nextSibling); else drawer.insertBefore(box,drawer.firstChild);
      box.querySelector('#xm-track').addEventListener('change',function(){ start(this.value); });
      box.querySelector('#xm-play').addEventListener('click',function(e){
        e.preventDefault(); e.stopPropagation();
        if(playing){ stop(); } else { start(curId&&curId!=='off'?curId:'aurora'); }
      });
      var vs=box.querySelector('#xm-vol');
      vs.value=String(Math.round(vol*100));
      vs.addEventListener('input',function(){ setVol(parseFloat(vs.value)/100); });
      box.querySelector('#xm-file').addEventListener('change',function(e){
        var fs=[].slice.call(e.target.files||[]);
        if(!fs.length) return;
        Promise.all(fs.map(function(f){
          var id='u_'+Date.now()+'_'+Math.random().toString(36).slice(2,6);
          return dbPut({id:id, name:(f.name||'本地音频').replace(/\.[^.]+$/,''), blob:f}).then(function(){ return true; }).catch(function(){ return false; });
        })).then(function(){ return dbAll(); }).then(function(rows){
          custom=rows.map(function(r){ return {id:r.id, name:r.name}; });
          renderSel(true); toast('已加入 '+fs.length+' 首本地音频');
        }).catch(function(){});
      });
    }
    var footer=document.querySelector('footer');
    var motion=document.getElementById('motion');
    if(!document.getElementById('xm-toggle')){
      var btn=document.createElement('button');
      btn.id='xm-toggle'; btn.type='button'; btn.className='quiet'; btn.textContent='♪ 音乐关';
      if(footer&&motion&&motion.parentNode===footer) footer.insertBefore(btn, motion);
      else if(footer) footer.appendChild(btn);
      else if(motion&&motion.parentNode) motion.parentNode.insertBefore(btn, motion);
      btn.addEventListener('click',function(e){
        e.stopPropagation();
        if(playing){ stop(); } else { start(curId&&curId!=='off'?curId:'aurora'); }
      });
    }
    var st=document.getElementById('xmas-music-style');
    if(!st){
      st=document.createElement('style'); st.id='xmas-music-style';
      st.textContent='.xmas-music{margin:10px 0 12px}#xm-track{width:100%;padding:8px 10px;border-radius:9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18);color:#e9e1cd;font-size:12.5px}'+
        '.xm-row{display:flex;gap:8px;align-items:center;margin-top:8px}.xm-row button,#xm-play{padding:7px 12px;border-radius:9px;border:1px solid rgba(240,217,168,.55);background:rgba(240,217,168,.14);color:#f0d9a8;font-size:12px}'+
        '#xm-vol{flex:1;min-width:60px}.xm-add{padding:7px 10px;border-radius:9px;border:1px dashed rgba(240,217,168,.5);color:#f0d9a8;font-size:11.5px}'+
        '.xm-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.xm-tag{display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border-radius:8px;background:rgba(255,255,255,.07);color:#d8cfbb;font-size:11px}.xm-tag i{cursor:pointer;font-style:normal;color:#e0a98a}'+
        '#xm-toggle.on{color:#f0d9a8;border-color:rgba(240,217,168,.55)}'+
        '.xm-credit{margin-top:6px;font-size:9.5px;line-height:1.5;color:rgba(216,207,187,.5)}';
      document.head.appendChild(st);
    }
    renderSel(false);
    paint();
  }
  var tries=0;
  var timer=setInterval(function(){
    buildUI();
    if(++tries>12){ clearInterval(timer); }
  },400);
  dbAll().then(function(rows){
    custom=rows.map(function(r){ return {id:r.id, name:r.name}; });
    if(curId!=='off'&&curId!=='aurora'&&curId!=='deck'&&!custom.some(function(t){ return t.id===curId; })){ curId='aurora'; ss(LSID,'aurora'); }
    buildUI();
    if(curId!=='off') start(curId,true);
  }).catch(function(){ buildUI(); if(curId!=='off') start(curId,true); });
})();
