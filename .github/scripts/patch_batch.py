import sys, io, re

PATH = '.xmas/mobile-fix.js'

NEW = r'''
  // 照片顺序列表：勾选 + 批量删除（查看大图弹窗不提供删除）
  var selNames={}, selTimer=null, selArmed=false;
  function realNameSet(){
    return idbGetAll().then(function(rows){
      var m={}; rows.forEach(function(r){ m[r.name||'']=1; }); return m;
    });
  }
  function refreshSelectedBtn(btn){
    if(!btn) return;
    var n=Object.keys(selNames).length;
    if(!selArmed) btn.textContent=n?('删除所选（'+n+' 张）'):'删除所选';
    btn.style.opacity=n?'1':'.45';
  }
  function ensureSelectedBtn(){
    var drawer=document.getElementById('settings-drawer');
    if(!drawer) return null;
    var b=drawer.querySelector('.xmas-delete-selected');
    if(b) return b;
    b=document.createElement('button');
    b.type='button'; b.className='xmas-delete-selected';
    b.style.cssText='margin:6px 0 4px;padding:6px 10px;font-size:11.5px;border-radius:8px;border:1px solid rgba(233,225,205,.28);background:transparent;color:rgba(233,225,205,.85);cursor:pointer';
    var clear=drawer.querySelector('.xmas-clear-photos');
    if(clear&&clear.nextSibling) drawer.insertBefore(b,clear.nextSibling); else drawer.appendChild(b);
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
      var lis=[].slice.call(ol.children);
      lis.forEach(function(li){
        var sp=li.querySelector('span');
        var name=sp?sp.textContent.trim():'';
        if(!real[name]) return; // 示例卡位不加勾选框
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
    }).catch(function(){});
  }
  function doDeleteSelected(){
    var names=Object.keys(selNames);
    if(!names.length) return;
    var set={}; names.forEach(function(n){ set[n]=1; });
    idbGetAll().then(function(rows){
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
'''

def main():
    s = io.open(PATH, encoding='utf-8').read()
    if 'ensureBatchDelete' in s:
        print('already patched'); return 0
    pat = r"  // 双击某张照片删除：顺序列表缩略图 / 查看大图弹窗均可\n  function bindDoubleDelete\(\)\{.*?\n  function afterDelete\(\)\{.*?\n  \}\n"
    s2, n = re.subn(pat, NEW, s, flags=re.S)
    if n != 1:
        print('old block replace count =', n); return 1
    if 'bindDoubleDelete(); afterDelete();' not in s2:
        print('tick anchor missing'); return 1
    s2 = s2.replace('bindDoubleDelete(); afterDelete();', 'ensureBatchDelete(); afterDelete();')
    io.open(PATH, 'w', encoding='utf-8').write(s2)
    print('patched ok, size', len(s2)); return 0

if __name__ == '__main__':
    sys.exit(main())
