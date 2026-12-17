const B=require('../../atelier/expressiveness/brush.js'), fs=require('fs'), zlib=require('zlib'), assert=require("assert");
function png(file, {width:w,height:h,data}){
 const u=i=>{let b=Buffer.alloc(4); b.writeUInt32BE(i);return b};
 const chunk=(tag,bytes)=>{let s=Buffer.concat([Buffer.from(tag),bytes]);return Buffer.concat([u(bytes.length),s,u(zlib.crc32(s))])}
 const img=Buffer.alloc((w*4+1)*h);
 for(let i=0;i<h;i++)img.set(data.subarray(4*w*i,4*w*(i+1)),(4*w+1)*i+1);
 fs.writeFileSync(file+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u(w),u(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',zlib.deflateSync(img,{level:7})),chunk('IEND',Buffer.alloc(0))]))
}
function sheet(w,h){
 let d=B.create('同じ速さで',w,h);d.layers=[];d.paper={color:'#072438',tooth:.84,seed:7793};
 let trans=(x,y)=>[x,y];
 const transform=t=>{trans=t||((x,y)=>[x,y])};
 const layer=(id,name,role='paint',visible=true)=>d.layers.push({id,name,role,visible,opacity:1});
 function s(size,opacity,line,opts={}){
 let {m='ink',ti=0,to=0,smooth=.9,...tip}=opts;
 const keys=line.map(([x,y,p=1,a=1])=>({at:trans(x,y).map(k=>Math.round(k*100)/100),p:+p.toFixed(3),a:+a.toFixed(3)}));
 let stroke={id:'w-'+(d.strokes.length+1),layer:d.layers.at(-1).id,style:{medium:m,color:'#ffffff',size,opacity:+opacity.toFixed(3),taperIn:ti,taperOut:to,mix:0,...tip},keys:B.sculpt(keys,smooth)};
 for(const key of stroke.keys){for(const prop of ['in','out'])if(key[prop])key[prop]=key[prop].map(x=>+x.toFixed(2))}
 if(keys.some(k=>k.at[0]<0||k.at[0]>w||k.at[1]<0||k.at[1]>h))throw Error('bounds '+JSON.stringify(keys));
 d.strokes.push(stroke)
 }
 function save(name){assert(d.strokes.every(x=>x.style.color==='#ffffff'&&!x.keys.some(k=>k.color)&&!x.omit));fs.writeFileSync(name+'.json',JSON.stringify(B.validate(d))+'\n')}
 const show=(name,scale=.5,gray=false,flip=false,showHidden=false)=>png(name,B.raster(d,{scale,gray,flip,showHidden}));
 return {d,layer,s,show,save,transform}
}
module.exports=sheet;
