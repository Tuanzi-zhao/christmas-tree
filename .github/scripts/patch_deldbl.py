import sys, io

PATH = '.xmas/mobile-fix.js'

ANCHOR_AFTER = "    toast('照片已清空，树上金色框是示例卡位，放入新照片即替换');\n  }"
ANCHOR_TICK = 'injectClearBtn(); afterClear();'

BLOCK = r'''
  // 双击某张照片删除：顺序列表缩略图 / 查看大图弹窗均可
  function bindDoubleDelete(){
    var ol=document.getElementById('photo-order-list');
    if(ol&&!ol.__ddBound){
      ol.__ddBound=1;
      ol.addEventListener('dblclick',function(e){
        if(e.target.closest&&e.target.closest('select,button')) return;
        var li=e.target.closest?e.target.closest('li'):null;
        if(!li) return;
        var sp=li.querySelector('span');
        var name=sp?sp.textContent.trim():'';
        if(name) deletePhotoOne(name);
      });
    }
    var dg=document.getElementById('photo-dialog');
    if(dg&&!dg.__ddBound){
      dg.__ddBound=1;
      dg.addEventListener('dblclick',function(e){
        if(e.target.closest&&e.target.closest('button')) return;
        var t=document.getElementById('photo-title');
        var name=t?t.textContent.trim():'';
        if(name) deletePhotoOne(name);
      });
    }
  }
  function deletePhotoOne(name){
    if(!name) return;
    idbGetAll().then(function(rows){
      var hit=rows.some(function(r){ return (r.name||'')===name; });
      if(!hit){ toast('未找到这张照片，未删除'); return; }
      var rest=[];
      rows.forEach(function(r){ if((r.name||'')!==name) rest.push({i:rest.length, name:r.name, type:r.type, blob:r.blob}); });
      return idbPutAll(rest).then(function(){
        try{ ssSet('xmas-deleted-name',name); }catch(err){}
        try{ var inp=document.getElementById('photos'); if(inp) inp.value=''; }catch(err){}
        location.reload();
      });
    }).catch(function(){});
  }
  function afterDelete(){
    var name=ssGet('xmas-deleted-name');
    if(!name) return;
    ssSet('xmas-deleted-name','');
    idbGetAll().then(function(rows){
      if(!rows.length){
        var s=document.getElementById('fx-photo-count');
        if(s){ s.value='1'; s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true})); }
        try{ manualBall=true; targetN=1; }catch(e){}
        toast('照片已全部清空，树上金色框是示例卡位');
      }else{
        toast('已删除 '+name);
      }
    }).catch(function(){ toast('已删除 '+name); });
  }
'''


def main():
    s = io.open(PATH, encoding='utf-8').read()
    if 'bindDoubleDelete' in s:
        print('already patched')
        return 0
    if ANCHOR_AFTER not in s:
        print('anchor afterClear missing'); return 1
    s = s.replace(ANCHOR_AFTER, ANCHOR_AFTER + BLOCK, 1)
    if ANCHOR_TICK not in s:
        print('anchor tick missing'); return 1
    s = s.replace(ANCHOR_TICK, ANCHOR_TICK + ' bindDoubleDelete(); afterDelete();', 1)
    io.open(PATH, 'w', encoding='utf-8').write(s)
    print('patched ok, size', len(s))
    return 0

if __name__ == '__main__':
    sys.exit(main())
