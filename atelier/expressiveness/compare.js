'use strict';
(() => {
  const $=id=>document.getElementById(id), works=window.ATELIER_EXAMPLES;
  if(!Array.isArray(works)||!works.length){$('status').value='習作ファイルを生成してください。';return}
  const menu=$('examples');
  for(const x of works)menu.add(new Option(x.title,x.id));
  function render(){
    const x=works.find(o=>o.id===menu.value)??works[0], gray=$('gray').checked, flip=$('flip').checked;
    const c=$('before');c.width=x.before.width;c.height=x.before.height;
    const g=c.getContext('2d',{willReadFrequently:gray});
    if(flip){g.translate(c.width,0);g.scale(-1,1)}
    PenAtelier.render(g,x.before);
    if(gray){
      const im=g.getImageData(0,0,c.width,c.height);for(let i=0;i<im.data.length;i+=4)im.data[i]=im.data[i+1]=im.data[i+2]=.2126*im.data[i]+.7152*im.data[i+1]+.0722*im.data[i+2];g.putImageData(im,0,0);
    }
    AtelierBrush.paint($('after'),x.after,{gray,flip});
    $('title').textContent=x.title;$('note').textContent=x.comment;
    $('beforeData').href='./examples/'+x.id+'-v3.json';$('afterData').href='./examples/'+x.id+'-v4.json';
    $('pairImage').href='./review/'+x.id+'-pair.png';
    $('status').value='筆跡 '+x.after.strokes.length+' 本';
    document.documentElement.dataset.rendered=x.id;
  }
  for(const id of ['examples','gray','flip'])$(id).onchange=render;
  render();
})();

