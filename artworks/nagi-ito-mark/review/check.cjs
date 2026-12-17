const assert=require('assert');
const {B,png}=require('../pen.cjs');
const d=B.validate(require('../strokes.json')), p=B.project(d);
p.checkpoint('完成');assert.deepEqual(B.project(d).load(p.save()),d);
const pic=B.raster(d,{scale:.5});
const row=[16,24,32,48,64,128], out={width:768,height:176,data:new Uint8ClampedArray(768*176*4).fill(255)};let x=13;
for(const size of row){
 const px=out.width, top=Math.round((out.height-size)/2), im=new Float32Array(size*size*3), b=new Uint16Array(size*size);
 for(let y=0;y<pic.height;y++)for(let j=0;j<pic.width;j++){
  const i=4*(y*pic.width+j), k=Math.floor(y*size/pic.height)*size+Math.floor(j*size/pic.width);b[k]++;
  for(let c=0;c<3;c++)im[k*3+c]+=pic.data[i+c]
 }
 let hull=0,flag=0,refl=0,paper=0;
 for(let y=0;y<size;y++)for(let j=0;j<size;j++){
  const i=y*size+j,k=((y+top)*px+x+j)*4; 
  for(let c=0;c<3;c++)out.data[k+c]=im[i*3+c]/b[i];
  const [r,g,blue]=out.data.subarray(k,k+3);
  const u=(j+.5)/size,v=(y+.5)/size;
  if(u>.3&&u<.64&&v>.57&&v<.69&&r<100&&g<130)hull++;
  if(u>.68&&u<.81&&v>.3&&v<.48&&r-g>50&&r-blue>62)flag++;
  if(u>.68&&u<.81&&v>.69&&v<.79&&r-g>37&&r-blue>43)refl++;
  if(v<.25&&r>232&&g>219)paper++;
 }
 assert(hull>=1,'the hull holds at '+size);
 assert(flag>=1,'the flag is present at '+size);
 assert(refl>=1,'the flag reflection is present at '+size);
 assert(paper>=.18*size*size,'open water and air at '+size);
 console.log(size,{hull,flag,refl,paper});
 x+=size+24;
}
png('review/size-grid',out);
