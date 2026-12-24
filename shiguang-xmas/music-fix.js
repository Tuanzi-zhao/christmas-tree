/* 背景音乐：内置曲目 + 本地自定义音频 */
(function(){
  var LSID='xmas-music-id', LSVOL='xmas-music-vol', LSREV='xmas-music-rev';
  function ls(k,d){ try{ var v=localStorage.getItem(k); return v===null?d:v; }catch(e){ return d; } }
  function ss(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  var MEL={
    jingle:{name:'铃儿响叮当 · 铃声版',bpm:150,notes:(
      'E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 G5/1 C5/1.5 D5/0.5 E5/4 '+
      'F5/1 F5/1 F5/1.5 F5/0.5 F5/1 E5/1 E5/1 E5/0.5 E5/0.5 '+
      'E5/1 D5/1 D5/1 E5/1 D5/2 G5/2 '+
      'E5/1 E5/1 E5/2 E5/1 E5/1 E5/2 E5/1 G5/1 C5/1.5 D5/0.5 E5/4 '+
      'F5/1 F5/1 F5/1.5 F5/0.5 F5/1 E5/1 E5/1 E5/0.5 E5/0.5 '+
      'G5/1 G5/1 F5/1 D5/1 C5/4')},
    wish:{name:'我们祝你圣诞快乐 · 铃声版',bpm:140,notes:(
      'C5/1 F5/1 F5/1 G5/1 F5/1 E5/1 D5/2 '+
      'C5/1 F5/1 F5/1 G5/1 F5/1 E5/1 D5/2 '+
      'C5/1 F5/1 F5/1 G5/1 F5/1 E5/1 D5/2 '+
      'D5/1 D5/1 E5/1 D5/1 C5/1 D5/1 C5/4')},
    silent:{name:'平安夜 · 铃声版',bpm:80,notes:(
      'G4/2 A4/1 G4/3 E4/2 G4/1 A4/1 G4/4 '+
      'D5/2 D5/1 B4/3 C5/2 C5/1 G4/4 '+
      'A4/2 A4/1 C5/2 B4/1 A4/1 G4/1 A4/1 G4/2 E4/4 '+
      'A4/2 A4/1 C5/2 B4/1 A4/1 G4/1 A4/1 G4/2 E4/4')},
    tree:{name:'圣诞树 · 铃声版',bpm:120,notes:(
      'C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2 '+
      'G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 '+
      'C4/1 C4/1 G4/1 G4/1 A4/1 A4/1 G4/2 F4/1 F4/1 E4/1 E4/1 D4/1 D4/1 C4/2 '+
      'G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2 G4/1 G4/1 F4/1 F4/1 E4/1 E4/1 D4/2')}
  };
  var BASE={'C4':261.63,'D4':293.66,'E4':329.63,'F4':349.23,'G4':392.00,'A4':440.00,'B4':493.88,
            'C5':523.25,'D5':587.33,'E5':659.25,'F5':698.46,'G5':783.99,'A5':880.00,'B5':987.77};

  var AC=null, master=null, synthTimer=null, audioEl=null, playing=false, curId='off';
  var vol=parseFloat(ls(LSVOL,'0.5')); if(!isFinite(vol)) vol=0.5;
  var db=null;

  function ctx(){
    if(!AC){ AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=vol; master.connect(AC.destination); }
    if(AC.state==='suspended') AC.resume().catch(function(){});
    return AC;
  }
  function openDB(){ return new Promise(function(res,rej){
    var r=indexedDB.open('xmas-music-v1',1);
    r.onupgradeneeded=function(){ if(!r.result.objectStoreNames.contains('tracks')) r.result.createObjectStore('tracks',{keyPath:'id'}); };
    r.onsuccess=function(){ db=r.result; res(db); }; r.onerror=function(){ rej(r.error); }; }); }
  function dbAll(){ return openDB().then(function(d){ return new Promise(function(res,rej){
    var q=d.transaction('tracks','readonly').objectStore('tracks').getAll();
    q.onsuccess=function(){ res(q.result||[]); }; q.onerror=function(){ rej(q.error); }; }); }); }
  function dbPut(it){ return openDB().then(function(d){ return new Promise(function(res,rej){
    var tx=d.transaction('tracks','readwrite'); tx.objectStore('tracks').put(it);
    tx.oncomplete=function(){ res(); }; tx.onerror=function(){ rej(tx.error); }; }); }); }
  function dbDel(id){ return openDB().then(function(d){ return new Promise(function(res,rej){
    var tx=d.transaction('tracks','readwrite'); tx.objectStore('tracks').delete(id);
    tx.oncomplete=function(){ res(); }; tx.onerror=function(){ rej(tx.error); }; }); }); }

  function stopAll(){
    playing=false;
    if(synthTimer){ clearTimeout(synthTimer); synthTimer=null; }
    if(audioEl){ try{ audioEl.pause(); }catch(e){} }
    if(master){ try{ master.gain.cancelScheduledValues(AC.currentTime); master.gain.value=vol; }catch(e){} }
    syncBtn();
  }
  function bell(at,dur,f,g){
    var c=ctx();
    var o1=c.createOscillator(), o2=c.createOscillator(), g1=c.createGain(), g2=c.createGain();
    o1.type='sine'; o1.frequency.value=f;
    o2.type='triangle'; o2.frequency.value=f*2.01;
    g1.gain.setValueAtTime(0.0001,at);
    g1.gain.exponentialRampToValueAtTime(0.32,at+0.012);
    g1.gain.exponentialRampToValueAtTime(0.0001,at+Math.max(0.25,dur*1.5));
    g2.gain.setValueAtTime(0.0001,at);
    g2.gain.exponentialRampToValueAtTime(0.09,at+0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001,at+Math.max(0.18,dur));
    o1.connect(g1); o2.connect(g2); g1.connect(master); g2.connect(master);
    o1.start(at); o1.stop(at+Math.max(0.3,dur*1.6));
    o2.start(at); o2.stop(at+Math.max(0.25,dur*1.3));
  }
  function playMelody(id){
    var m=MEL[id]; if(!m) return;
    var beat=60/m.bpm, seq=m.notes.trim().split(/\s+/), total=0, items=[];
    seq.forEach(function(tk){
      var p=tk.split('/'), n=p[0], b=parseFloat(p[1]||'1');
      var d=beat*b; items.push({n:n,d:d,at:total}); total+=d;
    });
    playing=true; syncBtn();
    function schedule(){
      var c=ctx(), t0=c.currentTime+0.12;
      items.forEach(function(it){
        var f=BASE[it.n];
        if(f) bell(t0+it.at, it.d*0.95, f);
      });
      synthTimer=setTimeout(function(){ if(playing) schedule(); }, Math.max(500,(total-0.2)*1000));
    }
    stopAll(); playing=true; schedule(); syncBtn();
  }
  function playFile(src){
    if(!audioEl){ audioEl=new Audio(); audioEl.loop=true; audioEl.preload='auto'; }
    audioEl.volume=vol;
    audioEl.src=src;
    var p=audioEl.play();
    playing=true; syncBtn();
    if(p&&p.catch) p.catch(function(){ playing=false; syncBtn(); toast('浏览器拦住了自动播放，点一下页面再点播放'); });
  }
  function play(id){
    curId=id; ss(LSID,id);
    stopAll();
    if(!id||id==='off'){ syncBtn(); renderSel(); return; }
    if(MEL[id]){ playMelody(id); }
    else if(id==='aurora'){ playFile('./music/xmas-aurora.mp3'); }
    else {
      dbAll().then(function(rows){
        var t=rows.filter(function(r){ return r.id===id; })[0];
        if(!t){ toast('这首本地音频找不到了'); playing=false; syncBtn(); return; }
        playFile(URL.createObjectURL(t.blob));
      }).catch(function(){});
    }
    renderSel();
  }
  function setVol(v){
    vol=Math.max(0,Math.min(1,v)); ss(LSVOL,String(vol));
    if(master) master.gain.value=vol;
    if(audioEl) audioEl.volume=vol;
    var s=document.getElementById('xm-vol'); if(s&&parseFloat(s.value)!==vol) s.value=String(Math.round(vol*100));
  }
  function toast(m){
    var d=document.createElement('div');
    d.style.cssText='position:fixed;left:50%;top:112px;transform:translateX(-50%);z-index:80;max-width:84vw;padding:9px 13px;border-radius:11px;background:rgba(18,18,18,.95);border:1px solid rgba(255,255,255,.14);color:#e8dcc2;font-size:11.5px;line-height:1.55;box-shadow:0 8px 22px rgba(0,0,0,.5);text-align:center';
    d.textContent=m; document.body.appendChild(d);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); },3600);
  }

  var custom=[];
  function label(id){
    if(!id||id==='off') return '关闭音乐';
    if(id==='aurora') return '极光圣诞夜（你上传的）';
    if(MEL[id]) return MEL[id].name;
    var c=custom.filter(function(t){ return t.id===id; })[0];
    return c? c.name : id;
  }
  function renderSel(){
    var sel=document.getElementById('xm-track'); if(!sel) return;
    var ids=['off','aurora'].concat(Object.keys(MEL)).concat(custom.map(function(t){ return t.id; }));
    var html=ids.map(function(id){ return '<option value="'+id+'"'+(id===curId?' selected':'')+'>'+label(id)+'</option>'; }).join('');
    sel.innerHTML=html;
    var b=document.getElementById('xm-play');
    if(b) b.textContent=playing? '暂停' : '播放';
    var list=document.getElementById('xm-custom-list');
    if(list){
      list.innerHTML=custom.length? custom.map(function(t){
        return '<span class="xm-tag">'+t.name+'<i data-del="'+t.id+'">×</i></span>'; }).join('') : '';
      [].forEach.call(list.querySelectorAll('i[data-del]'),function(el){
        el.addEventListener('click',function(ev){
          ev.stopPropagation();
          var id=el.getAttribute('data-del');
          dbDel(id).then(function(){ custom=custom.filter(function(t){ return t.id!==id; });
            if(curId===id){ stopAll(); curId='off'; ss(LSID,'off'); }
            renderSel(); });
        });
      });
    }
  }
  function syncBtn(){
    var b=document.getElementById('xm-fab');
    if(b){ b.classList.toggle('on',playing); b.textContent=playing?'♪':'♪'; b.setAttribute('aria-label',playing?'暂停背景音乐':'播放背景音乐'); }
    var p=document.getElementById('xm-play'); if(p) p.textContent=playing?'暂停':'播放';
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
      var sel=box.querySelector('#xm-track');
      sel.addEventListener('change',function(){ play(sel.value); });
      box.querySelector('#xm-play').addEventListener('click',function(e){
        e.preventDefault(); e.stopPropagation();
        if(playing){ stopAll(); } else { play(curId&&curId!=='off'?curId:'aurora'); }
      });
      var vs=box.querySelector('#xm-vol');
      vs.value=String(Math.round(vol*100));
      vs.addEventListener('input',function(){ setVol(parseFloat(vs.value)/100); });
      box.querySelector('#xm-file').addEventListener('change',function(e){
        var fs=[].slice.call(e.target.files||[]);
        if(!fs.length) return;
        Promise.all(fs.map(function(f){
          return dbPut({id:'u_'+Date.now()+'_'+Math.random().toString(36).slice(2,6), name:(f.name||'本地音频').replace(/\.[^.]+$/,''), blob:f})
            .then(function(){ return true; }).catch(function(){ return false; });
        })).then(function(){ return dbAll(); }).then(function(rows){
          custom=rows.map(function(r){ return {id:r.id, name:r.name}; });
          renderSel(); toast('已加入 '+fs.length+' 首本地音频，选一首播放');
        }).catch(function(){});
      });
    }
    if(!document.getElementById('xm-fab')){
      var fab=document.createElement('button');
      fab.id='xm-fab'; fab.type='button'; fab.textContent='♪';
      fab.style.cssText='position:fixed;right:12px;bottom:150px;z-index:72;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(18,18,18,.86);color:#f0d9a8;font-size:16px;line-height:1;box-shadow:0 6px 18px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;cursor:pointer';
      fab.addEventListener('click',function(e){
        e.stopPropagation();
        if(playing){ stopAll(); } else { play(curId&&curId!=='off'?curId:'aurora'); }
      });
      document.body.appendChild(fab);
    }
    var st=document.getElementById('xmas-music-style');
    if(!st){
      st=document.createElement('style'); st.id='xmas-music-style';
      st.textContent='.xmas-music{margin:10px 0 12px}#xm-track{width:100%;padding:8px 10px;border-radius:9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18);color:#e9e1cd;font-size:12.5px}'+
        '.xm-row{display:flex;gap:8px;align-items:center;margin-top:8px}.xm-row button,#xm-play{padding:7px 12px;border-radius:9px;border:1px solid rgba(240,217,168,.55);background:rgba(240,217,168,.14);color:#f0d9a8;font-size:12px}'+
        '#xm-vol{flex:1;min-width:60px}.xm-add{padding:7px 10px;border-radius:9px;border:1px dashed rgba(240,217,168,.5);color:#f0d9a8;font-size:11.5px}'+
        '.xm-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.xm-tag{display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border-radius:8px;background:rgba(255,255,255,.07);color:#d8cfbb;font-size:11px}.xm-tag i{cursor:pointer;font-style:normal;color:#e0a98a}'+
        '#xm-fab.on{background:rgba(240,217,168,.92);color:#1b1a16}';
      document.head.appendChild(st);
    }
    renderSel();
  }
  var armed=false;
  function armAutoplay(){
    if(armed) return; armed=true;
    document.addEventListener('click',function once(){
      document.removeEventListener('click',once,true);
      if(curId&&curId!=='off'&&!playing) play(curId);
    },true);
    document.addEventListener('touchstart',function once2(){
      document.removeEventListener('touchstart',once2,true);
      if(curId&&curId!=='off'&&!playing) play(curId);
    },true);
  }
  dbAll().then(function(rows){
    custom=rows.map(function(r){ return {id:r.id, name:r.name}; });
    curId=ls(LSID,'off');
    if(curId!=='off') armAutoplay();
    buildUI();
  }).catch(function(){ curId=ls(LSID,'off'); buildUI(); if(curId!=='off') armAutoplay(); });

  var t=setInterval(function(){
    buildUI();
    if(++window.__xmTries > 2000) clearInterval(t);
  },400);
  window.__xmTries=0;
})();
