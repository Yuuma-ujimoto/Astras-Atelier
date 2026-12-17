const B=require('../../atelier/expressiveness/brush.js'), fs=require('fs'), zlib=require('zlib'), assert=require('assert');
function png(file, {width:w,height:h,data}){
 const u=i=>{let b=Buffer.alloc(4); b.writeUInt32BE(i);return b};
 const chunk=(tag,bytes)=>{let s=Buffer.concat([Buffer.from(tag),bytes]);return Buffer.concat([u(bytes.length),s,u(zlib.crc32(s))])}
 const img=Buffer.alloc((w*4+1)*h);
 for(let i=0;i<h;i++)img.set(data.subarray(4*w*i,4*w*(i+1)),(4*w+1)*i+1);
 fs.writeFileSync(file+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u(w),u(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',zlib.deflateSync(img,{level:8})),chunk('IEND',Buffer.alloc(0))]))
}
const palette={color:'#e9edf3',tooth:.38,seed:36329}
function sheet(w,h,title='凪の標'){
 const d=B.create(title,w,h); d.layers=[]; d.paper={...palette}; let offx=0,offy=0;
 function layer(id,name,role='paint',visible=true){d.layers.push({id,name,role,visible,opacity:1})}
 function at(x,y){offx=x;offy=y}
 function s(w,a,line,opts={}){
 const {m='ink',ti=3,to=6,sm=.9,color='#273455',...tip}=opts;
 const keys=line.map(([x,y,p=1,a=1])=>({at:[x+offx,y+offy],p,a}));
 const p={id:'stroke-'+(d.strokes.length+1),layer:d.layers.at(-1).id,style:{medium:m,color,size:w,opacity:a,taperIn:ti,taperOut:to,mix:0,...tip},keys:B.sculpt(keys,sm)}
 d.strokes.push(p)
 }
 function path(w,a,start,seq,opts={}){
 const {m='ink',ti=3,to=6,color='#273455',...tip}=opts;
 const add=([x,y])=>[x+offx,y+offy];
 const p=B.controls('stroke-'+(d.strokes.length+1),d.layers.at(-1).id,{medium:m,color,size:w,opacity:a,taperIn:ti,taperOut:to,mix:0,...tip},{at:add(start),p:start[2]??1,a:start[3]??1})
 for(let k of seq) {
  let [x,y,pres=1,alpha=1]=k.at(-1), key={p:pres,a:alpha};
  if(k.length==1)p.line(add([x,y]),key); else p.curve(add(k[0]),add(k[1]),add([x,y]),key)
 }
 d.strokes.push(p.result())
 }
 function save(path){fs.writeFileSync(path+'.json',JSON.stringify(B.validate(d))+'\n')}
 function show(file,scale=1,opts={}){png(file,B.raster(d,{scale,...opts}))}
 function alpha(file, scale=1) {
 const dark=B.raster({...d,paper:{...d.paper,color:'#202020'}},{scale}),
 white=B.raster({...d,paper:{...d.paper,color:'#dfdfdf'}},{scale});
 for(let i=0;i<dark.data.length;i+=4){
 const a=Math.max(0,1-(white.data[i+1]-dark.data[i+1])/191), t=1-a;
 if(a<.012){dark.data[i]=dark.data[i+1]=dark.data[i+2]=dark.data[i+3]=0;continue;}
 for(let k=0;k<3;k++)dark.data[i+k]=Math.max(0,Math.min(255,((dark.data[i+k]+white.data[i+k])*.5-127.5*t)/a));
 dark.data[i+3]=Math.round(a*255);
 }
 const paint=dark;
 png(file,paint)
 }
 return {d,layer,at,s,path,show,alpha,save}
}
module.exports={B,sheet,png,palette};
