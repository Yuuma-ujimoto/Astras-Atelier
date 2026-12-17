from pathlib import Path
p=Path('paint.cjs')
s=p.read_text().replace("朝の停留所｜朝霧と反射光","朝の停留所｜質感の習作")
i=s.index("layer('rail'"); j=s.index("layer('vehicle'",i)
s=s[:i]+Path('rail.insert').read_text()+s[j:]
i=s.index("dry('8e8b75'"); j=s.index("layer('light'",i)
s=s[:i]+s[j:]
i=s.index("dry('c8b08b'");j=s.index("layer('woodland'",i)
s=s[:i]+s[j:]
i=s.index("dry('a18767'"); j=s.index("h('c2b696'",i)
s=s[:i]+s[j:]
i=s.index("layer('track-junction'")
s=s[:i]+"""layer('track-junction','摩耗した頭頂と、側面の赤錆');
for(const x of [-.76,.76]){
 const side=Math.sign(x),polish=x-.013;
 edge('758382',13.6,x,.082,railNear,51,.98);
 edge('b3b8a7',8.6,polish,.102,railNear,47,.99);
 edge(side<0?'ddd3b3':'c3c2a9',3.5,x-.024,.104,railNear,41,.88);
 lp(side<0?'f4dcb0':'e4d0a9',4.7,[[polish,.105,2.13,.34],[polish,.105,2.29,.84],[polish,.105,2.64,.57],[polish,.105,3.14,.16]],{opacity:.86,clip:true,taperIn:4,taperOut:16,smooth:0});
 lp('aa8265',4.2,[[x-side*.017,.063,2.19,.14],[x-side*.017,.063,2.44,.62],[x-side*.017,.063,2.58,.86],[x-side*.017,.063,3.02,.22]],{opacity:.78,clip:true,taperIn:4,taperOut:12,smooth:0});
}
phase('track','01　軌道の材質');
fs.writeFileSync('review/track-checkpoint.json',JSON.stringify(d)+'\\n');
const pic=B.raster(d);
savePNG('studies/track-full.png',pic);
savePNG('studies/track-thumb.png',B.raster(d,{scale:.36}));
function crop22(x,y,w,h,img,name){
 const data=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++){
  const i=((j+y)*img.width+x)*4;data.set(img.data.subarray(i,i+w*4),j*w*4);
 }
 savePNG('studies/'+name+'.png',{width:w,height:h,data});
}
crop22(438,658,702,271,pic,'track-crop');
"""
p.write_text(s)
