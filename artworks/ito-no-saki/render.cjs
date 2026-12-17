const fs=require("fs"),os=require("os"),path=require("path");
const p=require("./strokes.json"),api=require("../../atelier/engine.js");
api.validate(p);
const sc=+process.argv[2]||1, file=path.resolve(process.argv[3]||'media/ito-no-saki.png');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ito-no-saki-'));
try{
const w=p.width*sc,h=p.height*sc;
fs.writeFileSync(path.join(tmp,'page.html'),'<body style="margin:0"><canvas width="'+w+'" height="'+h+'"></canvas><script>'+fs.readFileSync('../../atelier/engine.js','utf8')+';let c=document.querySelector("canvas").getContext("2d"); c.scale('+sc+','+sc+');PenAtelier.render(c,'+JSON.stringify(p)+');document.body.innerHTML=c.canvas.toDataURL("image/png")</script>');
const r=require('child_process').spawnSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--disable-gpu','--disable-background-networking','--disable-sync','--no-first-run','--no-default-browser-check','--user-data-dir='+path.join(tmp,"profile"),'--dump-dom','file://'+path.join(tmp,'page.html')],{maxBuffer:32*1024*1024,encoding:'utf8'});
const png=r.stdout?.match(/data:image\/png;base64,([a-z0-9+/=]+)/i)?.[1];
if(!png)throw Error(String(r.stderr).slice(-850)+' '+r.status+' '+r.error)
fs.writeFileSync(file, Buffer.from(png,'base64')); console.log(w,h,file,fs.statSync(file).size)
}finally{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5})}
