import sys

PATH = '.xmas/mobile-fix.js'

BLOCK = r'''  function injectClearBtn(){
    var drawer=document.getElementById('settings-drawer');
    var anchor=document.querySelector('.upload-in-drawer');
    if(!drawer||!anchor) return;
    if(drawer.querySelector('.xmas-clear-photos')) return;
    var b=document.createElement('button');
    b.type='button';
    b.className='xmas-clear-photos';
    b.style.cssText='margin:6px 0 4px;padding:6px 10px;font-size:11.5px;border-radius:8px;border:1px solid rgba(233,225,205,.28);background:transparent;color:rgba(233,225,205,.85);cursor:pointer';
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
    if(anchor.parentNode) anchor.parentNode.insertBefore(b, anchor.nextSibling);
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

'''

TICK_OLD = "    ensureStyle(); injectUpload(); injectThemePicker(); ensureHint(); showAllPhotos(); hideShortcuts(); if(tries>20) slowHint();"


def main():
    try:
        s = open(PATH, encoding='utf-8').read()
    except OSError as e:
        print('read fail', e)
        return 1
    if 'injectClearBtn' in s:
        print('already patched')
        return 0
    anchor = '  var lastN=0;'
    if anchor not in s:
        print('anchor missing')
        return 1
    s = s.replace(anchor, BLOCK + anchor, 1)
    if TICK_OLD not in s:
        print('tick line missing')
        return 1
    s = s.replace(TICK_OLD, '    injectClearBtn(); afterClear();\n' + TICK_OLD, 1)
    open(PATH, 'w', encoding='utf-8').write(s)
    print('patched ok, size', len(s))
    return 0


sys.exit(main())
