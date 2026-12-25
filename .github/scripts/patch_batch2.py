import sys, io, re

PATH = '.xmas/mobile-fix.js'

NEW_FN = """  function ensureBatchDelete(){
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
  }"""

NEW_DEL = """  function getAllRowsRetry(retry){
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
  }"""

def main():
    s = io.open(PATH, encoding='utf-8').read()
    if 'getAllRowsRetry' in s and 'isPlaceholder' in s:
        print('already patched'); return 0
    if 'isPlaceholder' not in s:
        s, n1 = re.subn(r"  function ensureBatchDelete\(\)\{.*?\n  \}", NEW_FN, s, flags=re.S)
        if n1 != 1:
            print('fn replace count =', n1); return 1
    if 'getAllRowsRetry' not in s:
        s, n2 = re.subn(r"  function doDeleteSelected\(\)\{.*?\n  \}", NEW_DEL, s, flags=re.S)
        if n2 != 1:
            print('del replace count =', n2); return 1
    io.open(PATH, 'w', encoding='utf-8').write(s)
    print('patched ok, size', len(s)); return 0

if __name__ == '__main__':
    sys.exit(main())
