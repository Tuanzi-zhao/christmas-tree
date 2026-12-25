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
        var realKnown=Object.keys(real).length>0;
        if(isPlaceholder || (realKnown && !real[name])){ // 示例卡位不加勾选框，已误加的移除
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

def main():
    s = io.open(PATH, encoding='utf-8').read()
    if 'data:image/png' in s:
        print('already patched'); return 0
    pat = r"  function ensureBatchDelete\(\)\{.*?\n  \}"
    s2, n = re.subn(pat, NEW_FN, s, flags=re.S)
    if n != 1:
        print('fn replace count =', n); return 1
    if 'data:image/png' not in s2:
        print('verify marker missing'); return 1
    io.open(PATH, 'w', encoding='utf-8').write(s2)
    print('patched ok, size', len(s2)); return 0

if __name__ == '__main__':
    sys.exit(main())
