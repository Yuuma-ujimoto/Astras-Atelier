const B=require('../../atelier/expressiveness/brush.js'), fs=require('fs'), zlib=require('zlib');
function png(file, {width:w,height:h,data}){
 const u=i=>{let b=Buffer.alloc(4); b.writeUInt32BE(i);return b};
 const chunk=(tag,bytes)=>{let s=Buffer.concat([Buffer.from(tag),bytes]);return Buffer.concat([u(bytes.length),s,u(zlib.crc32(s))])}
 const img=Buffer.alloc((w*4+1)*h);
 for(let i=0;i<h;i++)img.set(data.subarray(4*w*i,4*w*(i+1)),(4*w+1)*i+1);
 fs.writeFileSync(file+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u(w),u(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',zlib.deflateSync(img,{level:7})),chunk('IEND',Buffer.alloc(0))]))
}
function sheet(title,w,h,paper){
 let d=B.create(title,w,h);d.layers=[];d.paper={color:paper,tooth:0,seed:0};
 function layer(id,name,role='paint',visible=true){d.layers.push({id,name,role,visible,opacity:1})}
 function stroke(c,w,line,inDist=3,outDist=6){
 const [[x,y,p=.4],...steps]=line;
 let s=B.controls('line-'+(d.strokes.length+1),d.layers.at(-1).id,{medium:'ink',color:c,opacity:1,size:w,taperIn:inDist,taperOut:outDist,grain:0,mix:0},{at:[x,y],p});
 for(const step of steps)step.length<4?s.line(step.slice(0,2),{p:step[2]??1}):s.curve(step.slice(0,2),step.slice(2,4),step.slice(4,6),{p:step[6]??1});
 d.strokes.push(s.result())
 }
 const save=name=>fs.writeFileSync(name+'.json',JSON.stringify(B.validate(d))+'\n');
 const show=(name,scale=.5,gray=false,flip=false)=>png(name,B.raster(d,{scale,gray,flip}));
 return {d,layer,stroke,show,save}
}
module.exports=sheet;
