import sys, io, re

PATH = '.xmas/mobile-fix.js'

OLD_HEAD = """  var selNames={}, selTimer=null, selArmed=false;
  function realNameSet(){
    return idbGetAll().then(function(rows){
      var m={}; rows.forEach(function(r){ m[r.name||'']=1; }); return m;
    });
  }"""

NEW_HEAD = """  var selNames={}, selTimer=null, selArmed=false, cachedReal={}, realBound=false;
  function realNameSet(){
    return idbGetAll().then(function(rows){
      var m={}; rows.forEach(function(r){ m[r.name||'']=1; });
      cachedReal=m; return m;
    }).catch(function(){ return cachedReal; });
  }"""

NEW_FN = """  function ensureBatchDelete(){
    var ol=document.getElementById('photo-order-list');
    var btn=ensureSelectedBtn();
    if(!ol){ refreshSelectedBtn(btn); return; }
    var lis=[].slice.call(ol.children);
    lis.forEach(function(li){
      var sp=li.querySelector('span');
      var name=sp?sp.textContent.trim():'';
      var hasImg=!!li.querySelector('img');
      if(!hasImg) return; // 示例卡位（无缩略图）不加勾选框
      li.style.gridTemplateColumns='auto 34px minmax(0,1fr) auto';
      var cb=li.querySelector('.xmas-photo-check');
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
    if(!realBound){
      realBound=true;
      new MutationObserver(function(){ ensureBatchDelete(); }).observe(ol,{childList:true,subtree:true});
    }
    realNameSet(); // 后台刷新真实名缓存，失败回退缓存，不影响本轮注入
  }"""

def main():
    s = io.open(PATH, encoding='utf-8').read()
    if 'realBound' in s:
        print('already patched'); return 0
    if OLD_HEAD not in s:
        print('head anchor missing'); return 1
    s = s.replace(OLD_HEAD, NEW_HEAD, 1)
    pat = r"  function ensureBatchDelete\(\)\{.*?\n  \}"
    s2, n = re.subn(pat, NEW_FN, s, flags=re.S)
    if n != 1:
        print('fn replace count =', n); return 1
    if 'realBound' not in s2 or 'MutationObserver' not in s2:
        print('verify markers missing'); return 1
    io.open(PATH, 'w', encoding='utf-8').write(s2)
    print('patched ok, size', len(s2)); return 0

if __name__ == '__main__':
    sys.exit(main())
