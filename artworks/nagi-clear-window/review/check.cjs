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
 const marks=new Set();
 for(let y=0;y<size;y++)for(let j=0;j<size;j++){
  const i=y*size+j,k=((y+top)*px+x+j)*4; 
  for(let c=0;c<3;c++)out.data[k+c]=im[i*3+c]/b[i];
  if(out.data[k+1]<149)marks.add(i);
 }
 assert(out.data[((top+(size>>1))*px+x+(size>>1))*4]>226,'open clear center');
 const comps=[];
 while(marks.size){
  const z=marks.values().next().value, q=[z];marks.delete(z);let area=0;
  while(q.length) {
    const i=q.pop(),X=i%size,Y=Math.floor(i/size);area++;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const xx=X+a,yy=Y+b,k=yy*size+xx;
      if(xx>=0&&xx<size&&yy>=0&&yy<size&&marks.delete(k))q.push(k);
    }
  }
  comps.push(area);
 }
 assert(comps.length===2&&comps.every(x=>x>8),'two open brackets remain separate at '+size);
 console.log(size,comps);
 x+=size+24;
}
png('review/size-grid',out);
