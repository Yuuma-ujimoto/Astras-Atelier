'use strict';
(() => {
  const $=id=>document.getElementById(id), B=window.AtelierBrush, canvas=$('view');
  const number=id=>$(id).valueAsNumber, copy=v=>structuredClone(v), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const history=[], bookmarks=B.project(B.create('新しい習作',840,590));
  let doc=bookmarks.snapshot(), active='paint', counter=0, playing=0, started=0, lastFrame=0, anim=0, frame={count:0,fraction:0};
  let mode=null, draft=null, timeline=B.timing(doc), readToken=0;
  const mediumNames={pencil:'鉛筆',ink:'墨筆',dry:'ドライブラシ',watercolor:'水彩',flat:'平筆'};
  const say=s=>{$('status').textContent=s};
  const good=(callback)=>{try{callback();return true}catch(e){say(e.message);return false}};
  const change=ids=>f=>ids.forEach(id=>$(id).addEventListener('change',f));
  function option(label,value){return new Option(label,value)}
  function identity(prefix,list){
    let value;do{value=prefix+'-'+(++counter)}while(list.some(v=>v.id===value));return value;
  }
  function paintCanvas(temp=doc,current=frame){
    const opt={...current,scale:numberFromSelect('zoom'),gray:$('gray').checked,flip:$('flip').checked,clean:$('clean').checked};
    B.paint(canvas,temp,opt);
  }
  function numberFromSelect(id){return Number($(id).value)}
  function render(){good(()=>paintCanvas())}
  function updateCurrent(next){
    frame=next;$('seek').value=frame.count+frame.fraction;
    $('step').value=frame.fraction>0?frame.count+'筆 + '+Math.round(frame.fraction*100)+'%':frame.count+' / '+doc.strokes.length+'筆';
  }
  function controls(){
    $('title').value=doc.title;$('paper').value=doc.paper.color;$('tooth').value=doc.paper.tooth;
    if(!doc.layers.some(l=>l.id===active))active=doc.layers[0].id;
    $('layers').replaceChildren(...[...doc.layers].reverse().map(l=>option(l.name+(l.visible?'':'（非表示）'),l.id)));$('layers').value=active;
    const i=doc.layers.findIndex(l=>l.id===active), layer=doc.layers[i];
    $('layerName').value=layer.name;$('layerRole').value=layer.role;
    $('layerOpacity').value=layer.opacity;$('layerVisible').checked=layer.visible;
    $('raise').disabled=i===doc.layers.length-1;$('lower').disabled=i<=0;
    $('deleteLayer').disabled=doc.layers.length<=1||doc.strokes.some(s=>s.layer===layer.id);
    const pick=$('strokes').value;
    $('strokes').replaceChildren(...doc.strokes.map((s,n)=>option((n+1)+'筆目 · '+mediumNames[s.style.medium]+' · '+doc.layers.find(l=>l.id===s.layer).name,s.id)));
    if(doc.strokes.some(s=>s.id===pick))$('strokes').value=pick;
    updateStrokeInspector();
    $('seek').max=doc.strokes.length;$('undo').disabled=!history.length;
    $('play').disabled=!doc.strokes.length;
    const label=$('checkpoints').value,labels=bookmarks.labels();
    $('checkpoints').replaceChildren(...labels.map(x=>option(x,x)));
    if(labels.includes(label))$('checkpoints').value=label;
    $('restore').disabled=!labels.length;
  }
  function updateStrokeInspector(){
    const s=selectedStroke(), k=Number($('keys').value||0);
    $('keys').replaceChildren(...(s?.keys??[]).map((_,i)=>option((i+1)+'点目'+(s.omit?.includes(i)?'（次の区間は非表示）':''),i)));
    if(s)$('keys').value=Math.min(k,s.keys.length-1);
    updateKeyInspector();
  }
  function selectedStroke(){return doc.strokes.find(s=>s.id===$('strokes').value)}
  function updateKeyInspector(){
    const s=selectedStroke(), i=Number($('keys').value), k=s?.keys[i];
    const has=!!k,cut=!!s?.omit?.includes(i);
    for(const key of ['keyX','keyY','keyP','keyA','keyColor','applyKey','deleteStroke'])$(key).disabled=!has;
    $('cut').disabled=!has||i===s.keys.length-1||cut;
    $('restoreCut').disabled=!has||!cut;
    if(!k)return;
    const before=name=>{
      for(let j=i;j>=0;j--)if(s.keys[j][name]!==undefined)return s.keys[j][name];
      return name==='color'?s.style.color:1;
    };
    $('keyX').value=k.at[0];$('keyY').value=k.at[1];
    $('keyP').value=before('p');$('keyA').value=before('a');$('keyColor').value=before('color');
  }
  function stop(){
    cancelAnimationFrame(playing);playing=0;$('play').textContent='再生';
  }
  function after(next, end=true) {
    doc=next;timeline=B.timing(doc);
    controls();
    if(end)updateCurrent({count:doc.strokes.length,fraction:0});
    render();
  }
  function transaction(next,msg) {
    B.validate(next);stop();
    history.push(doc);if(history.length>24)history.shift();
    after(bookmarks.replace(next));if(msg)say(msg);
  }
  function update(label, cb){
    good(()=>{const d=copy(doc);cb(d);transaction(d,label)});
  }
  function updateLayer(cb){update('',d=>cb(d.layers.find(l=>l.id===active)))}
  $('title').onchange=e=>update('作品名を変更',d=>d.title=e.target.value.trim());
  $('paper').onchange=e=>update('',d=>d.paper.color=e.target.value);
  $('tooth').onchange=e=>update('',d=>d.paper.tooth=e.target.valueAsNumber);
  $('layers').onchange=e=>{active=e.target.value;controls()};
  $('layerName').onchange=e=>updateLayer(l=>l.name=e.target.value.trim());
  $('layerRole').onchange=e=>updateLayer(l=>l.role=e.target.value);
  $('layerOpacity').onchange=e=>updateLayer(l=>l.opacity=e.target.valueAsNumber);
  $('layerVisible').onchange=e=>updateLayer(l=>l.visible=e.target.checked);
  const addLayer=()=>update('レイヤーを追加',d=>{
    const id=identity('layer',d.layers);d.layers.push({id,name:'レイヤー '+d.layers.length,role:'paint',visible:true,opacity:1});active=id;
  });
  $('addLayer').onclick=addLayer;
  function moveLayer(dx){update('',d=>{const i=d.layers.findIndex(l=>l.id===active),n=i+dx;if(n>=0&&n<d.layers.length)[d.layers[i],d.layers[n]]=[d.layers[n],d.layers[i]]})}
  $('raise').onclick=()=>moveLayer(1);$('lower').onclick=()=>moveLayer(-1);
  $('deleteLayer').onclick=()=>update('空のレイヤーを削除',d=>{if(d.layers.length>1&&!d.strokes.some(s=>s.layer===active))d.layers=d.layers.filter(l=>l.id!==active)});
  $('strokes').onchange=()=>updateStrokeInspector();$('keys').onchange=()=>updateKeyInspector();
  $('applyKey').onclick=()=>good(()=>{
    const s=selectedStroke(),i=Number($('keys').value),k=s.keys[i];
    const at=[number('keyX'),number('keyY')];
    const translated=p=>[p[0]+at[0]-k.at[0],p[1]+at[1]-k.at[1]];
    transaction(B.replaceKey(doc,s.id,i,{at,p:number('keyP'),a:number('keyA'),color:$('keyColor').value,
      ...(k.in?{in:translated(k.in)}:{}),...(k.out?{out:translated(k.out)}:{})}),'制御点を修正');
  });
  function cut(restore){good(()=>{const i=Number($('keys').value);transaction(B.cut(doc,selectedStroke().id,i,i,restore),restore?'区間を復元':'選んだ区間を隠しました');})}
  $('cut').onclick=()=>cut(false);$('restoreCut').onclick=()=>cut(true);
  $('deleteStroke').onclick=()=>update('一筆を削除',d=>d.strokes=d.strokes.filter(s=>s.id!==$('strokes').value));
  $('undo').onclick=()=>{if(history.length){stop();after(bookmarks.replace(history.pop()));say('直前の変更を戻しました')}};
  $('checkpoint').onclick=()=>good(()=>{
    const name=$('checkpointName').value.trim()||'工程 '+(bookmarks.labels().length+1);
    bookmarks.checkpoint(name);controls();$('checkpoints').value=name;$('checkpointName').value='';say('「'+name+'」を記録');
  });
  $('restore').onclick=()=>good(()=>{
    const old=doc, name=$('checkpoints').value;stop();const next=bookmarks.restore(name);
    history.push(old);if(history.length>24)history.shift();after(next);say('「'+name+'」に戻しました');
  });
  change(['zoom','gray','flip','clean'])(()=>render());
  function jump(count,f=0){stop();updateCurrent({count,fraction:f});render();}
  $('seek').oninput=()=>{const x=number('seek');jump(Math.floor(x),x%1)};
  $('start').onclick=()=>jump(0);$('end').onclick=()=>jump(doc.strokes.length);
  function tick(ms){
    if(!playing)return;
    if(!started)started=ms-(pausedAt??0);
    if(ms-lastFrame>=32||ms-started>=timeline.duration){
      const elapsed=ms-started;lastFrame=ms;updateCurrent(timeline.cursor(elapsed));render();
      if(elapsed>=timeline.duration){stop();return;}
    }
    playing=requestAnimationFrame(tick);
  }
  let pausedAt=0;
  $('play').onclick=()=>{
    if(playing){stop();return}
    if(!timeline.duration)return;
    const s=timeline.marks[frame.count];pausedAt=s?s.start+(s.end-s.start)*frame.fraction:0;
    started=0;lastFrame=0;$('play').textContent='一時停止';playing=requestAnimationFrame(tick);
  };
  canvas.addEventListener('keydown',e=>{
    if(e.key===' '){e.preventDefault();$('play').click();}
    else if(e.key==='Home'){e.preventDefault();jump(0);}
    else if(e.key==='End'){e.preventDefault();jump(doc.strokes.length);}
  });
  function style(){
    return {medium:$('medium').value, color:$('color').value,size:number('size'),opacity:number('opacity'),
       taperIn:number('taperIn'),taperOut:number('taperOut'),angle:number('angle'),follow:$('follow').checked,
       ...($('shape').value?{shape:$('shape').value}:{}),...($('mix').value!==''?{mix:number('mix')}:{} )};
  }
  function pointer(e){
    const b=canvas.getBoundingClientRect();let x=clamp((e.clientX-b.left)/b.width,0,1),y=clamp((e.clientY-b.top)/b.height,0,1);
    if($('flip').checked)x=1-x;
    const p=e.pointerType==='pen'&&e.pressure>0?e.pressure:number('pressure');
    return {at:[Number((x*doc.width).toFixed(2)),Number((y*doc.height).toFixed(2))],p:clamp(p,.025,1),a:1};
  }
  function pendingDoc(){
    if(!draft||draft.keys.length<2)return null;
    const next=copy(doc);
    next.strokes.push({...draft.stroke,keys:B.sculpt(draft.keys)});
    return next;
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||mode!==null)return;
    if(doc.strokes.length>=B.LIMITS.strokes){say(B.LIMITS.strokes+'筆に達しました。');return}
    const l=doc.layers.find(x=>x.id===active);
    if(!l.visible||l.opacity===0||($('clean').checked&&l.role!=='paint')){say('このレイヤーは非表示です。表示してから描いてください。');return}
    e.preventDefault();stop();mode=e.pointerId;canvas.setPointerCapture(mode);
    draft={stroke:{id:identity('stroke',doc.strokes),layer:active,style:style()},keys:[pointer(e)]};
  };
  canvas.onpointermove=e=>{
    if(mode!==e.pointerId)return;
    for(const sample of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){
      const k=pointer(sample), prev=draft.keys.at(-1);
      if(Math.hypot(k.at[0]-prev.at[0],k.at[1]-prev.at[1])<1.1&&Math.abs(k.p-prev.p)<.08)continue;
      if(draft.keys.length>=B.LIMITS.keys)draft.keys=draft.keys.filter((_,i)=>i===0||i%2===0);
      draft.keys.push(k);
    }
    if(!anim)anim=requestAnimationFrame(()=>{anim=0;good(()=>{const d=pendingDoc();if(d)paintCanvas(d,{count:d.strokes.length,fraction:0})})});
  };
  function finishPointer(e,apply){
    if(mode!==e.pointerId)return;
    cancelAnimationFrame(anim);anim=0;mode=null;
    let did=false;
    if(apply){
      if(draft.keys.length>=B.LIMITS.keys)draft.keys=draft.keys.filter((_,i)=>i%2===0);
      const k=pointer(e), prev=draft.keys.at(-1);
      if(Math.hypot(k.at[0]-prev.at[0],k.at[1]-prev.at[1])>.12)draft.keys.push(k);
      if(draft.keys.length===1){const first=draft.keys[0];draft.keys.push({...first,at:[clamp(first.at[0]+(first.at[0]<doc.width-.2?.2:-.2),0,doc.width),first.at[1]]});}
      const next=pendingDoc(), name=draft.stroke.id;
      if(next)did=good(()=>{transaction(next,'');$('strokes').value=name;updateStrokeInspector();});
    }
    draft=null;if(!did)render();
  }
  canvas.onpointerup=e=>finishPointer(e,true);canvas.onpointercancel=e=>finishPointer(e,false);
  function saveBlob(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.download=name.replace(/[\\/:?*"<>&|]/g,'_');a.href=url;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function jsonFile(x,label){
    saveBlob(new Blob([JSON.stringify(x,null,2)+'\n'],{type:'application/json'}),doc.title+label+'.json');
  }
  $('saveDoc').onclick=()=>jsonFile(doc,'');
  $('saveProject').onclick=()=>jsonFile(bookmarks.save(),'-工程');
  $('savePng').onclick=()=>good(()=>{
    const c=document.createElement('canvas'), include=$('reviewPng').checked,scale=Math.min(1,Math.sqrt(5_000_000/(doc.width*doc.height)));
    B.paint(c,doc,{...frame,scale,clean:$('clean').checked,gray:include&&$('gray').checked,flip:include&&$('flip').checked});
    const name=doc.title+'-'+frame.count+'-'+Math.round(frame.fraction*100)+'.png';
    c.toBlob(b=>{if(b)saveBlob(b,name);else say('PNGを書き出せませんでした');},'image/png');
  });
  $('read').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const f=e.target.files[0], token=++readToken;e.target.value='';
    if(!f)return;
    if(f.size>32*1024*1024){say('32 MiB以下のファイルを開いてください');return}
    try{
      const raw=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
      if(token!==readToken)return;
      if(raw.format!=='atelier-project'&&raw.version!==4)throw Error('v1–3の作品は「作品棚へ」から開いてください。');
      const next=raw.format==='atelier-project'?bookmarks.load(raw):bookmarks.load({format:'atelier-project',version:1,document:raw,checkpoints:[]});
      stop();history.length=0;after(next);say('「'+next.title+'」を開きました');
    }catch(e){if(token===readToken)say(e.message||'読み込みに失敗しました')}
  };
  after(doc);
})();

