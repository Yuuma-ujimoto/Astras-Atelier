(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AtelierBrush = api;
})(globalThis, function () {
  'use strict';
  const VERSION = 4, MEDIUMS = ['pencil','ink','dry','watercolor','flat'];
  const SHAPES = ['round','oval','chisel'];
  const ROLES = ['paint','sketch','guide'];
  const LIMITS = Object.freeze({strokes:10000, layers:24, keys:256, totalKeys:32768, data:32_000_000, pixelWork:130_000_000});
  const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
  const lerp = (a,b,t) => a+(b-a)*t, smooth = t=>t*t*(3-2*t);
  const near = (a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
  const distance = (a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const check=(ok,m)=>{if(!ok)throw new TypeError(m)};
  const n=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
  const text=(x,l=80)=>typeof x==='string'&&x.trim()&&x.length<=l&&!/[\0-\x1f\x7f]/.test(x);
  const id=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x)&&x.length<=60;
  const rgb = color => [1,3,5].map(a=>parseInt(color.slice(a,a+2),16));
  const color=x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x);
  const clone = x=>JSON.parse(JSON.stringify(x));
  const pt=(a,w,h,control=false)=>Array.isArray(a)&&a.length===2&&
    n(a[0],control?-w:0,control?2*w:w)&&n(a[1],control?-h:0,control?2*h:h);
  function object(x,keys,label){
    check(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k)),label+' に未対応の項目があります');
  }
  function metric(stroke) {
    let length=0;
    for(let i=1;i<stroke.keys.length;i++){
      const a=stroke.keys[i-1], b=stroke.keys[i], u=a.out??a.at, v=b.in??b.at;
      length+=distance(a.at,u)+distance(u,v)+distance(v,b.at);
    }
    const {size,shape='round',aspect=.57}=stroke.style;
    return {length, cost:length*(size*.7+4)+size*size*Math.max(1,shape==='round'?1:aspect), dabs:Math.ceil(length/spacing(size))+1};
  }
  const spacing=size=>Math.max(.27,Math.min(2.7,size*.092));
  function validate(doc) {
    object(doc,['version','title','width','height','paper','layers','strokes'],'作品');
    check(doc.version===VERSION,'未対応のアトリエ形式です');
    check(text(doc.title,120),'作品名を確認してください');
    check(Number.isInteger(doc.width)&&Number.isInteger(doc.height)&&n(doc.width,1,4096)&&n(doc.height,1,4096)&&doc.width*doc.height<=5_000_000,'紙の大きさは1〜4096px、合計500万画素以下です');
    object(doc.paper,['color','tooth','seed'],'紙');
    check(color(doc.paper.color)&&n(doc.paper.tooth,0,1)&&Number.isInteger(doc.paper.seed)&&n(doc.paper.seed,0,0xffffffff),'紙の色、紙目またはシードが不正です');
    check(Array.isArray(doc.layers)&&n(doc.layers.length,1,LIMITS.layers),'レイヤーは1〜24枚です');
    const layers=new Set();
    for(const o of doc.layers) {
      object(o,['id','name','role','visible','opacity'],'レイヤー');
      check(id(o.id)&&!layers.has(o.id)&&text(o.name)&&ROLES.includes(o.role)&&typeof o.visible==='boolean'&&n(o.opacity,0,1),'レイヤーの内容が不正です');
      layers.add(o.id);
    }
    check(Array.isArray(doc.strokes)&&doc.strokes.length<=LIMITS.strokes,'筆数は'+LIMITS.strokes+'以下です');
    const strokeIds=new Set(); let points=0,total=0, dabs=0;
    for(const s of doc.strokes) {
      object(s,['id','layer','style','keys','omit','seed'],'ストローク');
      const q=s.style;
      check(id(s.id)&&!strokeIds.has(s.id)&&layers.has(s.layer),'筆またはレイヤーのIDが不正です');
      strokeIds.add(s.id);
      object(q,['medium','size','color','opacity','shape','angle','aspect','follow','taperIn','taperOut','mix','grain'],'筆');
      check(MEDIUMS.includes(q.medium)&&n(q.size,.25,192)&&color(q.color)&&n(q.opacity,0,1),'筆の種類・径・色・不透明度を確認してください');
      check((q.shape===undefined||SHAPES.includes(q.shape))&&n(q.angle??0,-720,720)&&n(q.aspect??.57,.12,1)&&typeof(q.follow??false)==='boolean','筆先の形・角度を確認してください');
      for(const k of ['taperIn','taperOut'])check(n(q[k]??0,0,800),'入り抜きの長さを確認してください');
      for(const k of ['mix','grain'])check(n(q[k]??0,0,1),'混色・紙目の強さを確認してください');
      check(s.seed===undefined||Number.isInteger(s.seed)&&n(s.seed,0,0xffffffff),'筆のシードを確認してください');
      check(Array.isArray(s.keys)&&n(s.keys.length,2,LIMITS.keys)&&(points+=s.keys.length)<=LIMITS.totalKeys,'制御点数が上限を超えています');
      for(const k of s.keys){
        object(k,['at','in','out','p','a','color','angle'],'制御点');
        check(pt(k.at,doc.width,doc.height)&&(k.in===undefined||pt(k.in,doc.width,doc.height,true))&&(k.out===undefined||pt(k.out,doc.width,doc.height,true)),'制御点の座標を確認してください');
        check(n(k.p??1,0,1)&&n(k.a??1,0,1)&&(k.color===undefined||color(k.color))&&n(k.angle??0,-720,720),'制御点の筆圧・濃さ・色・角度を確認してください');
      }
      if(s.omit!==undefined){
        check(Array.isArray(s.omit)&&s.omit.length<=s.keys.length-1,'消した区間が不正です');
        let last=-1;
        for(const j of s.omit){check(Number.isInteger(j)&&n(j,0,s.keys.length-2)&&j>last,'消した区間が不正です');last=j}
      }
      const m=metric(s);
      check(m.length>0&&m.dabs<=18000&&(dabs+=m.dabs)<=160000&&(total+=m.cost)<=LIMITS.data,'曲線・筆数・径の組み合わせが描画上限を超えています');
    }
    return doc;
  }
  function project(doc, name='制作'){
    validate(doc);
    check(text(name),'チェックポイント名を確認してください');
    let current=clone(doc), points=[];
    function snapshot(){return clone(current)}
    function replace(next){validate(next);current=clone(next);return snapshot()}
    return Object.freeze({
      snapshot, replace,
      checkpoint(label=name){
        check(text(label),'チェックポイント名を確認してください');
        check(points.length<12,'チェックポイントは12個までです');
        check(!points.some(p=>p.label===label),'同じ名前のチェックポイントがあります');
        points.push({label,document:snapshot()});return label;
      },
      restore(label){const x=points.find(p=>p.label===label);check(x,'チェックポイントがありません');return replace(x.document)},
      discard(label){points=points.filter(p=>p.label!==label)},
      labels(){return points.map(x=>x.label)},
      save(){return {format:'atelier-project',version:1,document:snapshot(),checkpoints:clone(points)}},
      load(raw){
        object(raw,['format','version','document','checkpoints'],'プロジェクト');
        check(raw.format==='atelier-project'&&raw.version===1&&Array.isArray(raw.checkpoints)&&raw.checkpoints.length<=12,'プロジェクト形式が不正です');
        const names=new Set();
        for(const x of raw.checkpoints){object(x,['label','document'],'チェックポイント');check(text(x.label)&&!names.has(x.label),'チェックポイント名を確認してください');names.add(x.label);validate(x.document)}
        validate(raw.document);points=clone(raw.checkpoints);return replace(raw.document);
      }
    });
  }

  function controls(id,layer,style,start,seed) {
    const out={id,layer,style:clone(style),keys:[clone(start)],...(seed===undefined?{}:{seed})};
    const acc={
      line(at,key={}){out.keys.push({at:[...at],...clone(key)});return acc},
      curve(fromHandle,toHandle,at,key={}){
        out.keys.at(-1).out=[...fromHandle];
        out.keys.push({at:[...at],in:[...toHandle],...clone(key)});return acc;
      },
      result(){return clone(out)}
    };
    return acc;
  }
  function sculpt(keys, smoothness=.74){
    check(Array.isArray(keys)&&n(keys.length,2,LIMITS.keys)&&n(smoothness,0,1),'制御点の数か滑らかさを確認してください');
    return keys.map((key,i)=>{
      const a=keys[Math.max(0,i-1)].at,b=key.at,c=keys[Math.min(keys.length-1,i+1)].at;
      const d=distance(a,b),e=distance(b,c);
      // The tangent is length weighted so a near-duplicate pointer sample cannot make a large loop.
      const t=(d+e)?[ (c[0]-a[0])/(d+e), (c[1]-a[1])/(d+e) ]:[0,0],f=smoothness/3;
      return {...clone(key), ...(i?{in:[b[0]-t[0]*d*f,b[1]-t[1]*d*f]}:{}),
        ...(i<keys.length-1?{out:[b[0]+t[0]*e*f,b[1]+t[1]*e*f]}:{})};
    });
  }
  function cubic(a,b,c,d,t){
    const e=near(a,b,t), f=near(b,c,t), g=near(c,d,t);
    return near(near(e,f,t),near(f,g,t),t);
  }
  const angle=(a,b,t)=>a+((((b-a)%360)+540)%360-180)*t;
  function trajectory(stroke){
    const keys=stroke.keys, nodes=[], sections=[];
    let L=0;
    for(let i=1;i<keys.length;i++){
      const a=keys[i-1], b=keys[i], u=a.out??a.at, v=b.in??b.at;
      const len=distance(a.at,u)+distance(u,v)+distance(v,b.at), chord=distance(a.at,b.at);
      const samples = Math.max(1,Math.ceil(len/(len-chord<.05?9:3.8)));
      let prev=a.at;
      const arc=[{length:L,t:0,at:a.at}];
      for(let j=1;j<=samples;j++){
        const t=j/samples, at=(!a.out&&!b.in)?near(a.at,b.at,t):cubic(a.at,u,v,b.at,t);
        L+=distance(prev,at);prev=at;arc.push({length:L,t,at});
      }
      sections.push({a,b,u,v,arc,from:arc[0].length,to:L});
    }
    let prior={p:1,a:1,color:stroke.style.color,angle:stroke.style.angle??0};
    for(const k of keys) {prior={...prior,...Object.fromEntries(['p','a','color','angle'].filter(f=>k[f]!==undefined).map(f=>[f,k[f]]))};nodes.push({...prior,color:rgb(prior.color)})}
    const omit=new Set(stroke.omit??[]);
    function at(length) {
      const x=clamp(length,0,L);let a=0,b=sections.length-1;
      while(a<b){const i=(a+b)>>1;if(x>sections[i].to)a=i+1;else b=i}
      const index=a, seg=sections[index], arc=seg.arc,k=nodes[index],q=nodes[index+1];
      a=0;b=arc.length-1;while(a+1<b){const i=(a+b)>>1;if(x>arc[i].length)a=i;else b=i}
      const A=arc[a],B=arc[b],t=lerp(A.t,B.t,(x-A.length)/(B.length-A.length||1)), s=smooth(t);
      const at=near(A.at,B.at,(x-A.length)/(B.length-A.length||1)), dir=Math.atan2(B.at[1]-A.at[1],B.at[0]-A.at[0])*180/Math.PI;
      return {at,p:lerp(k.p,q.p,s),a:lerp(k.a,q.a,s),angle:angle(k.angle,q.angle,s),dir,
        color:k.color.map((v,i)=>lerp(v,q.color[i],s)),omit:omit.has(index),segment:index};
    }
    return {length:L,at};
  }
  function envelope(distance,total,m) {
    return (m.taperIn?smooth(clamp(distance/m.taperIn)):1)*(m.taperOut?smooth(clamp((total-distance)/m.taperOut)):1);
  }
  const salt=(seed,x,y)=>{
    let h=(seed|0)^Math.imul(x|0,0x9E3779B1)^Math.imul(y|0,0x85EBCA77);
    h=Math.imul(h^(h>>>16),0x7FEB352D);h=Math.imul(h^(h>>>15),0x846CA68B);
    return ((h^(h>>>16))>>>0)/4294967295;
  };
  const hash=text=>{let h=0;for(let i=0;i<text.length;i++)h=Math.imul(31,h)+text.charCodeAt(i)|0;return h>>>0};
  const elapsedStyle={
    pencil:{edge:.18,deposition:.85,grain:.91,mix:0,shape:'oval',aspect:.65},
    ink:{edge:.14,deposition:1,grain:.15,mix:.07,shape:'round',aspect:1},
    dry:{edge:.31,deposition:.9,grain:.88,mix:.03,shape:'chisel',aspect:.46},
    watercolor:{edge:.48,deposition:.69,grain:.32,mix:.44,shape:'round',aspect:1},
    flat:{edge:.09,deposition:1,grain:.06,mix:0,shape:'chisel',aspect:.45}
  };
  function style(q) {
    const d=elapsedStyle[q.medium];
    return {edge:d.edge,deposition:d.deposition,grain:d.grain,mix:d.mix,shape:d.shape,aspect:d.aspect,...q};
  }
  function timing(doc){
    validate(doc);
    let duration=0;
    const marks=doc.strokes.map(s=>{
      const length=trajectory(s).length,start=duration,end=start+Math.max(160,length*5.3);
      duration=end+80;return {start,end,length};
    });
    const total=marks.at(-1)?.end??0;
    return {marks,duration:total,
      cursor(ms){
        check(Number.isFinite(ms),'時刻が不正です');
        const count=marks.findIndex(m=>m.end>ms);
        if(count===-1)return {count:marks.length,fraction:0};
        const m=marks[count];return {count,fraction:clamp((ms-m.start)/(m.end-m.start))};
      }
    };
  }
  function penWidth(stroke,t){
    const l=trajectory(stroke),d=clamp(t)*l.length,n=l.at(d);
    return stroke.style.size*n.p*envelope(d,l.length,stroke.style);
  }
  function raster(doc, options={}){
    validate(doc);
    const scale=options.scale??1;
    check(n(scale,.1,4),'表示倍率が不正です');
    const width=Math.max(1,Math.round(doc.width*scale)),height=Math.max(1,Math.round(doc.height*scale));
    check(width*height<=6_000_000,'表示画素数が上限を超えています');
    const count=options.count??doc.strokes.length, fraction=options.fraction??0;
    check(Number.isInteger(count)&&n(count,0,doc.strokes.length)&&n(fraction,0,1),'再生位置が不正です');
    const sx=width/doc.width,sy=height/doc.height, area=width*height, data=new Uint8ClampedArray(area*4);
    const paper=rgb(doc.paper.color);
    for(let i=0;i<area;i++){
      const px=(i%width+.5)/sx,py=(Math.floor(i/width)+.5)/sy,x=i*4;
      const subtle=doc.paper.tooth*(salt(doc.paper.seed,Math.floor(px*1.9),Math.floor(py*1.9))-.5)*7.1;
      data[x]=paper[0]+subtle;data[x+1]=paper[1]+subtle;data[x+2]=paper[2]+subtle;data[x+3]=255;
    }
    let work=0;
    const compiled=doc.strokes.map((s,i)=>i<count||i===count&&fraction>0?{s,t:trajectory(s),f:i<count?1:fraction}:null);
    for(const layer of doc.layers){
      if((!options.showHidden&&!layer.visible)||(options.clean&&layer.role!=='paint')||layer.opacity===0)continue;
      const strokes=compiled.filter(s=>s?.s.layer===layer.id);
      if(!strokes.length)continue;
      const canvas=layer.opacity===1?data:data.slice();
      for(const {s,t,f} of strokes) {
        const tip=style(s.style), seed=(s.seed??hash(s.id))^doc.paper.seed;
        const end=t.length*f, stride=spacing(tip.size), max=Math.floor((end+1e-9)/stride);
        // Allocate a single deposition buffer for the bounded mark, then composite once.
        let minx=width,miny=height,maxx=-1,maxy=-1, samples=[];
        function sample(d){
          const r=t.at(d);
          // Diameter pressure and opacity keys are independent. The distance envelope only controls width.
          const radius=tip.size*r.p*envelope(d,t.length,tip)/2;
          if(r.omit||radius<.035||r.a===0||tip.opacity===0)return;
          const X=r.at[0],Y=r.at[1],extend=radius*(tip.shape==='chisel'?1.22:1)+1.4;
          const left=Math.max(0,Math.floor((X-extend)*sx)),right=Math.min(width-1,Math.ceil((X+extend)*sx));
          const top=Math.max(0,Math.floor((Y-extend)*sy)),bottom=Math.min(height-1,Math.ceil((Y+extend)*sy));
          if(right<left||bottom<top)return;
          work+=(right-left+1)*(bottom-top+1);
          check(work<=LIMITS.pixelWork,'プレビューの描画負荷上限です。倍率か筆径を下げてください');
          minx=Math.min(minx,left);miny=Math.min(miny,top);maxx=Math.max(maxx,right);maxy=Math.max(maxy,bottom);
          const theta=(r.angle+(tip.follow?r.dir:0))*Math.PI/180;
          samples.push({left,right,top,bottom,X,Y,rad:radius,cs:Math.cos(theta),sn:Math.sin(theta), r,d});
        }
        for(let i=0;i<=max;i++)sample(i*stride);
        if(f>=1&&max*stride<t.length-1e-7)sample(t.length);
        if(!samples.length)continue;
        const w=maxx-minx+1,h=maxy-miny+1,mask=new Float32Array(w*h),deposit=new Uint32Array(w*h);
        for(let j=0;j<samples.length;j++){
          const g=samples[j], {rad,r,top,bottom,left,right,X,Y,cs,sn}=g;
          const yr=rad*(tip.shape==='round'?1:tip.aspect),coat=tip.opacity*r.a*tip.deposition;
          for(let y=top;y<=bottom;y++){
            const py=(y+.5)/sy,dy=py-Y, gy=Math.floor(py*1.77);
            for(let x=left;x<=right;x++){
              const px=(x+.5)/sx,dx=px-X,gx=Math.floor(px*1.77),u=(dx*cs+dy*sn)/rad,v=(-dx*sn+dy*cs)/yr;
              const disk=tip.shape==='chisel'?Math.pow(Math.pow(Math.abs(u),4)+Math.pow(Math.abs(v),4),.25):Math.hypot(u,v);
              const smoothEdge=tip.edge+(Math.max(1/sx,1/sy)*.60)/(Math.max(.36,rad));
              if(disk>1+smoothEdge*.12)continue;
              let opacity=smooth(clamp((1+smoothEdge*.12-disk)/(smoothEdge+.001)))*coat;
              if(opacity===0)continue;
              if(tip.grain){
                const tooth=doc.paper.tooth*tip.grain, fiber=salt(seed,gx,gy);
                if(tip.medium==='dry'){
                  const bristles=salt(seed,Math.floor(px*.42),Math.floor(py*1.64));
                  opacity*=smooth(clamp((fiber-tooth*.64)*2.1))*lerp(.49,1,bristles);
                }else if(tip.medium==='pencil'){
                  opacity*=lerp(1,.33+fiber*.67,tooth);
                  if(fiber<tooth*.20)opacity*=.12;
                }else if(tip.medium==='watercolor'){
                  opacity*=lerp(1,.73+fiber*.31,tooth);
                  opacity*=.72+.24*smooth(clamp((disk-.48)/.4));
                }else opacity*=lerp(1,.81+fiber*.19,tooth);
              }
              const at=(y-miny)*w+x-minx;
              if(opacity>mask[at]){mask[at]=opacity;deposit[at]=j;}
            }
          }
        }
        for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){
          const at=(y-miny)*w+x-minx,alpha=mask[at];
          if(alpha<=.00001)continue;
          const s=samples[deposit[at]], a=(y*width+x)*4;
          for(let k=0;k<3;k++){
            const under=canvas[a+k], ink=s.r.color[k];
            // An optical pigment approximation: a transparent wash absorbs substrate light.
            // Ink/flat still use locally specified paper-independent paint opacity.
            const absorb=under*(.48+.52*ink/255), mixed=lerp(ink,absorb,tip.mix);
            canvas[a+k]=lerp(under,mixed,alpha);
          }
        }
      }
      if(canvas!==data)for(let i=0;i<data.length;i++)data[i]=lerp(data[i],canvas[i],layer.opacity);
    }
    if(options.gray)for(let i=0;i<data.length;i+=4){
      const y=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];data[i]=data[i+1]=data[i+2]=y;
    }
    if(options.flip)for(let y=0;y<height;y++)for(let x=0;x<Math.floor(width/2);x++)for(let k=0;k<4;k++){
      const a=(y*width+x)*4+k,b=(y*width+width-1-x)*4+k;
      const v=data[a];data[a]=data[b];data[b]=v;
    }
    return {width,height,data};
  }
  function paint(canvas,doc,options){
    const pic=raster(doc,options);
    if(canvas.width!==pic.width)canvas.width=pic.width;
    if(canvas.height!==pic.height)canvas.height=pic.height;
    const ctx=canvas.getContext('2d');
    const im=ctx.createImageData(pic.width,pic.height);im.data.set(pic.data);ctx.putImageData(im,0,0);
    return pic;
  }
  function replaceKey(doc,strokeId,index,patch){
    const next=clone(validate(doc)),s=next.strokes.find(s=>s.id===strokeId);
    check(s&&Number.isInteger(index)&&n(index,0,s.keys.length-1),'筆または制御点がありません');
    s.keys[index]={...s.keys[index],...clone(patch)};return validate(next);
  }
  function cut(doc,strokeId,start,end,restore=false) {
    const next=clone(validate(doc)),s=next.strokes.find(s=>s.id===strokeId);
    check(s&&Number.isInteger(start)&&Number.isInteger(end)&&n(start,0,s.keys.length-2)&&n(end,start,s.keys.length-2),'筆または区間がありません');
    const omit=new Set(s.omit??[]);
    for(let i=start;i<=end;i++){if(restore)omit.delete(i);else omit.add(i)}
    s.omit=[...omit].sort((a,b)=>a-b);return validate(next);
  }
  function create(title='習作', width=960,height=720){
    return validate({version:4,title,width,height,paper:{color:'#f4ebd7',seed:34061,tooth:.42},
    layers:[{id:'paint',name:'描画',role:'paint',visible:true,opacity:1}],strokes:[]});
  }
  return Object.freeze({VERSION,MEDIUMS,SHAPES,ROLES,LIMITS,create,validate,controls,sculpt,trajectory,timing,penWidth,raster,paint,project,replaceKey,cut});
});

