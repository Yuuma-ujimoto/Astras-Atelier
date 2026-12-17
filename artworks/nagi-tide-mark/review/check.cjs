const assert=require('assert');
const {B,png}=require('../pen.cjs');
const d=B.validate(require('../strokes.json'));
const black=B.raster({...d,paper:{...d.paper,color:'#202020'}},{scale:.5});
const white=B.raster({...d,paper:{...d.paper,color:'#dfdfdf'}},{scale:.5});
const picture=B.raster(d,{scale:.5});
const checkpoints=B.project(d); checkpoints.checkpoint('完成');
assert.deepEqual(B.project(d).load(checkpoints.save()),d);
// Direct rendering on two backgrounds should leave all but three bounded marks at zero opacity.
let n=0;for(let i=0;i<black.data.length;i+=4)if(white.data[i]-black.data[i]<185)n++;
assert(n>3000&&n<16000); 
const row=[16,24,32,48,64,128], out={width:768,height:176,data:new Uint8ClampedArray(768*176*4).fill(255)};
let x=13;
for(const size of row){
 const px=out.width, top=Math.round((out.height-size)/2);
 let exact=new Set();
 const im=new Float32Array(size*size*3), buckets=new Uint16Array(size*size);
 for(let y=0;y<picture.height;y++)for(let j=0;j<picture.width;j++){
  const i=4*(y*picture.width+j), k=Math.floor(y*size/picture.height)*size+Math.floor(j*size/picture.width);buckets[k]++;
  for(let c=0;c<3;c++)im[k*3+c]+=picture.data[i+c]
 }
 for(let y=0;y<size;y++)for(let j=0;j<size;j++){
  const i=y*size+j,k=((y+top)*px+x+j)*4; 
  for(let c=0;c<3;c++)out.data[k+c]=im[i*3+c]/buckets[i];
  if(out.data[k]<150&&out.data[k+1]<170&&out.data[k+1]>out.data[k])exact.add(i);
 }
 let comps=[];
 while(exact.size) {
  const first=exact.values().next().value;let frontier=[first],total=0;exact.delete(first);
  while(frontier.length){
   const i=frontier.pop();total++;
   for(const j of [i%size?i-1:-1,i%size<size-1?i+1:-1,(i%size?i-1-size:-1),(i%size<size-1?i+1-size:-1),(i%size?i-1+size:-1),(i%size<size-1?i+1+size:-1),i-size,i+size])if(exact.delete(j))frontier.push(j);
  }
  comps.push(total);
 }
 // Adjust dense mark threshold for its warm color.
 let red=0;for(let y=0;y<size;y++)for(let j=0;j<size;j++){
  let k=((y+top)*px+x+j)*4, a=out.data[k], g=out.data[k+1],b=out.data[k+2];
  if(a>g+35&&g>b+13)red++;
 }
 console.log({size,comps,red});
 assert(comps.filter(x=>x>=1).length===2,'two green contours no contact at '+size);
 assert(red>=1,'accent visible at '+size); console.log(size+'px:',comps,red);
 x+=size+24;
}
png('review/size-grid',out)
