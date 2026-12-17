'use strict';
const fs=require('node:fs'),A=require('../../atelier/engine.js');
const W=1320,H=756,paper='#f4e8cd',ink='#182829';
const p=A.pen({version:3,title:'糸の先',paper,ink,width:W,height:H});
let seed=3255,total=0;
const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const R=(a,b)=>a+(b-a)*rand(), S=(d)=>R(-d,d), pick=a=>a[Math.floor(R(0,a.length))], rep=(n,f)=>{for(let i=0;i<n;i++)f(i)};
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)), q=n=>Math.round(n*100)/100;
const mix=(a,b,u)=>a+(b-a)*u;
const seg=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
const hue=(a,b,u)=>'#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),clamp(u))).toString(16).padStart(2,'0')).join('');
const offset=(pts,dx,dy)=>pts.map(([x,y])=>[x+dx,y+dy]);
let inBoat=false;
function line(pts,w,c=ink,a=1,f=0){
 if(inBoat){pts=pts.map(([x,y])=>[453+(x-510)*.76,562+(y-553)*.76]);w*=.8}
 if(a<=.001||w<=0||pts.length<2)return;
 const u=pts.map(([x,y])=>[q(clamp(x,0,W)),q(clamp(y,0,H))]);
 if(u.every(z=>z[0]===u[0][0]&&z[1]===u[0][1]))return;
 p.line(u,Math.max(.05,q(w)),Math.round(clamp(a,.002)*1000)/1000,c,f?{brush:'soft',feather:f}:undefined);total+=u.length;
}
function note(s){console.log(s,p.count,total)}
function save(){fs.writeFileSync('strokes.json',JSON.stringify(p.snapshot()))}
function miniPath(pts,w,c,a=1,k=.6){
 let r=pts[0]; for(let i=1;i<pts.length;i++){let b=pts[i],h=1-(i-1)/(pts.length-1);line([r,seg(r,b,.45).map(v=>v+S(k)),b],w*h*R(.75,1.03),c,a);r=b}
}
function at(pts,x){
 let i=1;while(i<pts.length-1&&pts[i][0]<x)i++;
 let [a,b]=[pts[i-1],pts[i]];
 return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])));
}
function broken(pts,rough=1,span=4){
 let res=[pts[0]];
 function divide(a,b){
 if(b[0]-a[0]<span){res.push(b);return}
 let m=seg(a,b,R(.34,.66));m[1]+=S(rough*Math.pow(b[0]-a[0],.58));divide(a,m);divide(m,b)}
 for(let i=1;i<pts.length;i++)divide(pts[i-1],pts[i]);return res;
}
// Flat brush, horizontal drag through still damp gampi.
for(let y=0;y<280;y+=12)line([[0,y],[398,y+S(9)],[855,y+S(7)],[W,y-5]],58,'#859796',.23*(1-y/265),1);
for(let y=545;y<791;y+=10)line([[0,y],[411,y+S(6)],[971,y+S(7)],[W,y-3]],54,'#43717a',.34*(y-540)/230,.98);
for(let i=0;i<40;i++){let x=R(0,W),y=R(65,714);line([[x-135,y],[x,y+S(5)],[x+200,y-4]],R(6,40),pick(['#f4c979','#fff3dc','#a9a993']),R(.016,.12),.96)}
{
let saveSeed=seed;
seed=41124;
for(let i=0;i<58;i++){
 let y=R(4,208),x=R(-45,651),s=R(17,171);
 let pts=[];rep(20,j=>pts.push([x-s+2*s*j/19,y+S(1.5)+Math.sin(j*.42+x)*1.8-j*R(.09,.21)]))
 line(pts,R(.5,9),pick([paper,'#f8f5d8','#dcc892','#919890']),R(.025,.123));
}
for(let i=0;i<13;i++){
 let x=R(-120,640),y=R(-32,689);
 line([[x-26,y+S(5)],[x,y],[x+78,y+S(4)]],R(22,48),'#eab243',R(.05,.18),1)
}
seed=saveSeed;
}
function ridge(arr,depth,top,base,rough,shade,reflection=true){
 const b=broken(arr,rough,5.5),x0=arr[0][0],x1=arr.at(-1)[0],h=Math.max(...b.map(s=>depth-s[1]));
 const step=3.86;
 for(let i=0;i<h;i+=step){
 let pts=[],f=i/h,tint=hue(top,base, Math.sin(f*1.55));
 for(let j=0;j<b.length;j++){
 const [x,y]=b[j],v=mix(y,at(arr,x),.65*Math.min(1,i/42))+i+S(1.32);
 if (v>depth||j===b.length-1){
 if(pts.length>1)line(pts,step+R(3.6,6),tint,R(.84,1)*(1-.42*f*f));
 pts=[];
 }else if(i<12||j%2===0||j===b.length-2)pts.push([x,v]);
 }}
 const sign=x0===0?1:-1;
 rep(12,()=>{
 let x=R(x0,x1),y=at(b,x)+4,v=depth-y;
 if(v<16)return;
 let z=S(40)+sign*16;
 line([[x,y],[x+z*.2,y+v*.35],[x+z,y+v*.81]],R(30,52),pick([paper,top]),R(.05,.18),1)
 });
 rep(shade*2,()=>{let x=R(x0,x1), y=at(b,x)+S(4),j=R(0,.45)*(depth-y);y+=j;
 let d=Math.min(R(3,28),depth-y),dx=d*(S(.55)+.63*sign);if(d<4)return;
 line([[x,y],[x+dx*.25+S(2),y+d*.14],[x+dx*.41+S(5),y+d*.57],[x+dx,y+d]],R(.22,1.65),pick([paper,ink,top]),R(.03,.085))});
 if(reflection)for(let i=0;i<55;i++){
 let t=R(0,.9),k=R(x0,x1),a=R(9,147),y=depth+(depth-at(b,k))*t*.62;
 line([[k-a,y],[k,y+S(1.5)],[k+a*.4,y]],R(.4,6),top,.16*(1-t))}
 return b
}
ridge([[0,164],[56,159],[100,168],[169,129],[208,117],[230,123],[250,134],[285,133],[301,161],[355,191],[398,182],[412,160],[428,169],[447,183],[472,182],[557,208],[626,243],[686,254],[773,211],[836,164],[915,184],[994,174],[1130,213],[1320,170]],336,'#bbc2b0','#eee5cb',.83,85,false);
note('remote')
ridge([[0,168],[32,164],[62,166],[119,201],[166,214],[198,244],[230,246],[290,266],[322,253],[362,244],[464,278],[551,297],[666,334],[730,355]],362,'#90a7a1','#e4e1c7',.79,100,false);
ridge([[431,379],[543,347],[619,323],[663,296],[702,298],[770,253],[815,249],[872,214],[921,188],[999,172],[1159,180],[1320,178]],385,'#a5afa3','#dbdac5',.9,70,false);
function mist(cx,cy,n,range){rep(n,()=>{
 let x=cx+S(range),y=cy+S(20);line([[x-R(70,225),y],[x,y+S(3)],[x+R(90,285),y+S(3)]],R(18,56),'#faf1da',R(.14,.38),1)})}
mist(345,352,17,280);mist(890,369,14,230);
note('ranges')
let near=ridge([[0,223],[81,242],[116,252],[167,286],[205,302],[247,316],[308,322],[349,353],[392,363],[429,363],[506,398],[561,408]],408,'#587877','#b9c6b5',.59,76);
let rt=ridge([[648,412],[710,399],[792,378],[839,375],[885,365],[945,333],[999,305],[1166,241],[1320,188]],412,'#617c76','#a1b2a3',.76,60);
mist(361,399,15,240);mist(860,411,13,188);
function trees(pts,n,inkColor,h){
 rep(n,()=>{
 let x=R(pts[0][0],pts.at(-1)[0]),y=at(pts,x),d=h*R(.25,1),r=R(.12,.26)*d;
 let b=[];rep(8,k=>{let yy=y-d*.62+k*d*.15;b.push([x+(k%2?1:-1)*r*R(.55,1)*(k+.4)/8,yy-S(1.5)],[x,yy+S(1.7)])});
 line(b,R(.5,1.7),inkColor,R(.13,.34));
 })}
trees(near,125,'#4a6d69',12);trees(rt,121,'#587669',12);
note('trees')
// Water, a low tongue of cedars, and the reflection left under it.
seed=488821;
rep(28,()=>{let x=R(0,W),y=R(420,700),s=Math.abs(x-542)/720;line([[x-160,y],[x,y+S(3)],[x+170,y+S(4)]],R(25,59),'#558486',.078*s,1)});
rep(284,()=>{
 let x=R(-25,W),y=R(405,755),d=R(2,71),s=Math.abs(x-542)/750;
 let c=pick(['#faf3d8','#f4d997','#4b7b7e','#fef9dc','#31585e']);
 line([[x-d*.64,y+S(.48)],[x,y],[x+d*.33,y+S(.39)],[x+d,y+S(.5)]],R(.28,1.55),c,R(.02,.28)*(.53+s))
});
for(let i=0; i<26; i++){
 let y=R(412,733),x=R(388,688);
 line([[x-68,y],[x,y+S(.71)],[x+88,y+S(.63)]],R(2,17),'#fff0c8',R(.05,.27),.94)
}
function island(outline,y,color,scale){
 let a=broken(outline,.47,5);
 let top=Math.min(...a.map(v=>v[1])),left=a[0][0],right=a.at(-1)[0];
 for(let d=0;d<y-top;d+=2.65){
 let pts=a.map(([x,h])=>[x,Math.min(y,h+d+S(.68))]);
 line(pts,3.8,hue(color,'#203d40',d/(y-top)*.63),.85)}
 rep(157,()=>{let x=R(left,right),h=(y-at(a,x)+R(4,18))*scale;
 let b=h*R(.12,.28),v=y-h*.86;
 let m=[[x,v-1.7]];
 for(let i=1;i<19;i++)m.push([x+S(1.7)+b*R(.2,1.16)*Math.pow(i/16,.77)*(i%2===0?1:-1),v+h*i/20+S(3.5)]);
 line(m,R(1.6,3.31),pick(['#223e3d','#53726c',color,ink]),R(.44,.72));
 if(h>8)line([[x,y],[x+S(.68),v+2]],R(.49,.89),ink,.36);
 });
 for(let d=0;d<y-top+8;d+=2.45){
 let pts=a.map(([x,h])=>[x+S(1.7),y+Math.max(2,(y-h-d+S(.65))*.85)]);
 line(pts,5.9,color,.3)}
 rep(96,()=>{let x=R(left,right),h=y-at(a,x),b=R(2,53),v=R(y-4,y+h*1.58+8);
 line([[x-b,v],[x,v+S(.6)],[x+b*.32,v]],R(.36,2.12),pick([ink,color,paper,paper]),R(.05,.42))});
 line([[left,y+1],[right*.62,y+1.3],[right+6,y-.5]],1,ink,.73)
}
island([[0,369],[45,370],[89,383],[111,380],[146,390],[178,409],[216,412],[253,421],[281,429],[326,431]],434,'#395b5c',1.08)
note('island')
seed=20918;
// A punt's thin gunwale, one old woven canopy and a mooring mark.
seed=17465;
rep(197,()=>{
 let x=R(0,299);let y=at([[0,364],[47,371],[84,383],[106,379],[147,393],[192,410],[235,417],[299,432]],x)+R(-5.5,3);
 let h=R(5,20)*(.28+(300-x)/400),r=h*R(.31,.76),pts=[];
 rep(8,i=>pts.push([x+S(.9),y+i*h/9],[x+S(r)*Math.sqrt(.01+i/9),y+i*h/9+S(1.4)]));
 line(pts,R(1,2.9),pick([ink,'#2a4546','#395657','#57716a']),R(.47,.78))
});
seed=52261;
rep(114,i=>{
 let y=R(432,559),x=R(-25,331);
 if(i<42)y=R(428,444);
 let d=R(4,72);
 line([[x-d,y],[x,y+S(.84)],[x+d,y+S(.9)]],R(.53,1.95),pick([paper,'#f6e9be','#305457',ink]),R(.043,.33));
});
rep(81,()=>{
 let x=R(-24,1200),y=R(600,756),d=R(18,106);
 line([[x-d,y],[x,y+S(1)],[x+d,y+S(1.3)]],R(.43,1.84),pick([paper,'#c7be86','#455e60',ink]),R(.07,.19));
});
seed=20918;
function punt(){
 const hull=[[384,532],[394,535],[417,541],[452,544],[501,545],[540,543],[583,540],[610,535],[626,529]];
 const keel=[[384,532],[398,543],[426,558],[465,561],[501,561],[537,561],[571,556],[600,546],[626,529]];
 function plane(a,b,n,w,c1,c2,alpha){
 for(let i=0;i<=n;i++){
 let k=i/n;line(a.map((pt,j)=>seg(pt,b[j],k).map(v=>v+S(.48))),w,hue(c1,c2,k),alpha)}}
 const rev=b=>b.map(([x,y])=>[x,1121-y]);
 for(let i=0;i<16;i++){
 const y=561+i*1.4, d=R(-7,7);
 let a=rev(hull).map(([x,v],k)=>[x+d+(k===8?-S(5):0),Math.min(v+S(.88),y)]);
 line(a,1.46,'#304346',.32);
 }
 rep(63,()=>{let x=R(403,613),y=R(562,589),d=R(2,38);line([[x-d,y],[x,y+S(.51)],[x+d*.5,y]],R(.31,1.5),pick([ink,paper]),R(.21,.7))});
 plane(hull,keel,10,2.36,'#ab8251','#1a282d',1);
 line(hull,3.5,ink);line(keel,2.1,ink);
 line(offset(hull,0,-2),1,'#c89554');line(offset(hull,0,-3.4),1,ink);
 rep(9,()=>{let x=R(418,573),y=at(hull,x);line([[x,y+3],[x+.4,y+10]],1.35,ink,.9)});
 const hood=[[456,541],[461,524],[466,517],[470,514],[478,514],[486,517],[492,525],[497,544]];
 const roof=offset(hood,55,-2.5);
 for(let i=0;i<27;i++){let f=i/26;line(hood.map((p,j)=>seg(p,roof[j],f)),3.1,hue('#a98555','#6d513b',f),1)}
 rep(40,()=>{let x=R(0,55);line(offset(hood,x,-x*.045+S(1)),R(.45,1.7),pick([ink,'#ebc787','#382f28']),R(.2,.8))});
 for(let i=1;i<=12;i++)line(hood.map(([x,y])=>[x,544-(544-y)*i/12]),3,ink,.97);
 [0,15,33,53].forEach(dx=>line(offset(hood,dx,-dx*.045),1.3,ink));
 line(offset(hood,1,0),1.6,'#e1b66f',.84);
 line([[453,542],[459,523],[467,514],[474,511],[527,509],[535,510]],1.37,ink);
 line([[438,539],[441,542],[451,543],[456,544],[493,545],[542,543],[563,542]],2.2,ink);
 line([[422,539],[410,518],[408,518]],2.8,ink);
 line([[412,519],[391,523],[378,524]],1.23,ink);
 line([[588,540],[596,499],[600,473],[601,465]],2.23,ink);
 line([[590,539],[602,467]],.73,'#be924e',.74);
 line([[598,476],[609,477],[617,476]],1.44,ink);
 const banner=[[607,477],[606.4,489],[607.5,501],[605.9,514],[606.5,521]];
 for(let dx=0;dx<8;dx+=1.2)line(offset(banner,dx,S(1.8)),1.98,hue('#862e1c','#ca4426',dx/6));
 line([[610,478],[610,484],[609,496],[610,511]],1.3,'#fa8651');
 line([[613,520],[612,525]],.7,'#983414');
 line([[599,479],[594,500],[570,540]],.58,ink,.83);
 line([[595,578],[600,618],[601,649]],1,ink,.49);
 line([[608,603],[608,618],[607,626],[609,645]],5,'#a4432b',.44);
 rep(29,()=>{let x=R(465,549);line([[x,578],[x+S(3),R(598,610)]],R(1.5,6.5),pick([ink,'#976644']),R(.18,.37))});
 rep(46,()=>{let x=R(450,628),y=R(575,659),d=R(6,31);line([[x-d,y],[x,y+S(.5)],[x+d,y]],R(.32,2.6),pick([paper,'#fff1c8']),R(.55,.89))});
 miniPath([[382,532],[402,537],[420,539],[455,544],[535,544],[578,540],[611,534],[633,526]],1.9,ink)
}
inBoat=true;punt();inBoat=false;
note('boat')

// Broken rock among small reeds. Shaded planes are laid in a succession of narrow strokes.
seed=34210;
function rock(top,foot,light,shade){
 let a=broken(top,.9,12),left=a[0][0],right=a.at(-1)[0],lo=foot[0][0],hi=foot.at(-1)[0];
 let steps=Math.floor(Math.max(15,...foot.map(t=>t[1]-at(top,t[0])))/2.4)+5;
 for(let i=0;i<=steps;i++){
 let t=i/steps;
 let pts=a.map(([x,y])=>{let u=(x-left)/(right-left),xx=mix(lo,hi,u);return [mix(x,xx,t),mix(y,at(foot,xx),t)+S(1.3)]});
 line(pts,5.1,hue(light,shade,Math.min(1,Math.pow(t,.68)+S(.12))),R(.84,1))}
 rep(50,()=>{
 let x=R(left,right),xx=mix(lo,hi,(x-left)/(right-left)),y=at(a,x),h=at(foot,xx)-y,d=R(.09,.84),u=R(0,.37);
 if(h<4)return;
 let dx=xx-x;
 line([[x+dx*u,y+h*u],[x+dx*d*.55+S(4),y+h*d*.6],[x+dx*d+S(4),y+h*d]],R(.6,3.7),pick([ink,shade,light,paper]),R(.11,.42))
 });
 line(a,1.8,ink,.74)
}
rock([[809,756],[842,739],[898,732],[935,712],[982,691],[1050,689],[1108,662],[1160,615],[1214,631],[1251,584],[1320,571]],[[836,756],[1320,756]],'#b29560','#202f31')
rock([[1018,728],[1051,690],[1098,683],[1133,652],[1196,639],[1240,655],[1297,615],[1320,619]],[[992,756],[1320,756]],'#55615a','#172c2f')
rock([[884,755],[921,728],[954,721],[990,704],[1014,696],[1082,716],[1101,742]],[[873,756],[1079,756]],'#8c9075','#273437')
note('rock')
// Bands within the same brush, splitting, reconverging and ending at a dry tip.
const sumi='#182c2b',deep='#152224',brown='#433c30',umber='#746044',lume='#d7b474';
function wood(pts,w,grain=3,turn=2){
 let b=pts.map((v,i)=>[...v,w[i]]),path=[b[0]];
 for(let j=1;j<b.length-1;j++){
 let r=R(.12,.41);path.push(seg(b[j-1],b[j],1-r),seg(b[j],seg(b[j-1],b[j+1],.5),r*.33),seg(b[j],b[j+1],r))}
 path.push(b.at(-1));
 w=path.map(v=>v[2]);pts=path.map(([x,y])=>[x,y]);
 let a=[];
 for(let i=0;i<pts.length;i++){
 let [x,y]=pts[i],v=pts[Math.max(i-1,0)],u=pts[Math.min(i+1,pts.length-1)],ang=Math.atan2(u[1]-v[1],u[0]-v[0]);
 let r=w[i]/2;
 a.push([x,y,r*Math.sin(ang),-r*Math.cos(ang)])}
 function edge(k,s=0){return a.map(([x,y,a,b])=>[x+a*k+S(s),y+b*k+S(s)])}
 let n=Math.ceil(Math.max(...w)/2.2)+2;
 for(let i=0;i<n;i++){
 let k=i/(n-1)*2-1;
 let c=hue(deep,brown,Math.pow(1-Math.abs(k),2));
 if(k<-.51)c=hue(c,umber,Math.abs(k)*.94);
 line(edge(k,turn*.53),3.46,c,.97)}
 if(grain){
 rep(grain,()=>{
 let k=S(.97),r=edge(k,turn*.83),j=Math.floor(R(0,pts.length-1)),v=Math.min(j+1+Math.floor(R(0,2)),r.length-1),pt=[r[j]];
 for(let i=j;i<v;i++){
 let b=seg(r[i],r[i+1],R(.25,.56));
 pt.push([b[0]+S(turn),b[1]+S(turn)],seg(r[i],r[i+1],R(.74,.91)),r[i+1])}
 line(pt,R(.41,turn*1.5),pick([deep,ink,lume,umber,deep,'#9d8e67']),R(.27,.7))});
 }
 if(grain>8){
 rep(grain,()=>{
 let i=Math.floor(R(0,a.length-1)),t=rand(),[x,y,xx,yy]=seg(a[i],a[i+1],t);
 let k=S(1),d=R(-.62,.6);x+=xx*k;y+=yy*k;
 line([[x,y],[x+yy*d*.5+S(2),y-xx*d*.5+S(1.8)],[x+yy*d+S(1.1),y-xx*d+S(2)]],R(.56,turn*1.7),pick([deep,deep,umber,'#a5814b']),R(.31,.79))
 })}
 line(edge(-1,turn*.63),1.8,deep,.77)
 line(edge(1,turn*.63),1.5,deep,.72)
}
wood([[1317,614],[1254,643],[1201,638],[1155,599],[1129,542],[1065,497],[1038,466],[1044,424],[1007,376],[966,351],[951,321],[966,282],[952,239],[908,209],[859,203],[828,161],[799,151]],[24,52,72,74,69,54,50,45,40,34,32,28,21,14,12,6,2],185,3.3);
wood([[1190,637],[1150,649],[1104,650],[1080,673],[1054,677],[1023,695]],[39,31,21,16,8,1],23)
wood([[1214,641],[1201,669],[1170,687],[1153,702],[1121,708]],[32,22,17,6,1],24)
wood([[1252,641],[1262,665],[1291,682],[1319,682]],[28,20,6,2],19)
wood([[1048,468],[1000,481],[938,444],[885,444],[844,424],[797,426],[746,391],[722,394],[694,385]],[26,20,19,13,11,8,5,3,1],34)
wood([[948,446],[905,420],[873,412],[838,378],[798,376]],[11,9,6,4,1],13)
wood([[1061,502],[1084,477],[1123,463],[1153,419],[1191,395],[1199,356],[1230,321],[1283,307],[1320,273]],[30,21,18,15,14,11,8,5,1],34)
wood([[1157,416],[1159,390],[1135,362],[1136,325]],[9,7,4,1],7);
wood([[952,318],[926,291],[865,294],[836,278],[739,288],[712,263],[655,263],[626,246]],[20,16,13,10,9,6,5,1],31)
wood([[850,289],[801,263],[775,223],[722,210],[709,197]],[8,7,4,3,1],12)
wood([[958,283],[983,255],[1036,249],[1062,215],[1072,179],[1129,167],[1154,131]],[19,14,13,9,7,4,1],14)
wood([[924,220],[940,198],[926,160],[969,138],[985,104],[1040,82]],[11,9,6,4,3,1],9)
wood([[843,181],[842,130],[891,100],[895,81],[889,68]],[10,7,5,3,1],10)
wood([[960,333],[939,339],[917,363],[901,364],[879,350],[871,358]],[10,8,6,3,2,1],8)
miniPath([[911,361],[893,341],[891,331],[874,329],[868,313]],2.5,ink);
miniPath([[1108,535],[1133,526],[1165,535],[1190,516],[1197,519],[1207,513]],6,deep)
miniPath([[1183,521],[1192,507],[1192,493],[1199,492]],3,deep)
note('wood')
seed=869551;
const forest=['#142b2a','#183331','#24413a','#345348','#455842','#5a6346'];
function pad(x,y,dx,dy,w,h,n){
 let main=[x,y],tip=[dx,dy],bases=[], forks=[];
 for(let k=0;k<4;k++){
 let u=(k-1.5)/1.8,b=[dx+u*w*.72+S(5),dy+h*.18+S(6)];
 let m=seg(main,b,R(.21,.65));m[1]+=S(11);m[0]+=S(11);
 let m2=seg(m,b,R(.45,.92));m2[1]+=S(3.2);m2[0]+=S(3.8);
 line([main,m,m2,b],R(2.3,4.3),deep,.96);forks.push({m,m2,b})
 }
 rep(n,i=>{
 let u=R(-.97,.97),v=R(-.1,1.45);
 let tx=dx+u*w,ty=dy+v*h*.7-Math.sqrt(1-u*u)*h*.71+S(3)+u*R(-6,3);
 let {m,m2,b:t}=forks[clamp(Math.floor(2+u*2),0,3)],j=pick([m,m2,t,t]);
 let b=[tx,ty];bases.push({b,u,v});
 line([j,seg(j,b,.51).map(z=>z+S(6)),[tx+S(6),ty+S(5)],b],R(.85,2.36),pick([ink,brown,deep]),.97)
 });
 bases.sort((a,b)=>b.b[1]-a.b[1]);
 for(let {b:[x,y],u,v} of bases){
 let scale=R(.64,1.36)*Math.min(1,h/32),size=R(19,37)*scale;
 let fan=R(1.04,1.71),tilt=u*.5+S(.34);
 function ray(a,r){return [x+Math.sin(a)*r*1.24,y-Math.cos(a)*r*.73]}
 let knot=[], contour=[];
 for(let i=0;i<=17;i++){
 let a=mix(-fan,fan,i/17)+tilt;
 let r=R(.54,1.03)*size;
 let b=ray(a,r);
 knot.push(b,ray(a,R(0,.34)*size));contour.push(b)
 }
 let c=v>.65?pick(forest.slice(0,3)):pick(forest.slice(0,5));
 line(knot,R(2.16,3.92)*scale,c,R(.84,1));
 line([[x-3,y],[x+1,y-3],ray(tilt,.52*size)],R(2.9,6.5),forest[0],.85)
 rep(7,i=>{
 let a=tilt+mix(-fan,fan,i/6)+S(.21),r=R(.86,1.63)*size;
 let b1=ray(a,r),b2=ray(a+S(.19),r*R(.76,1.24));
 line([b1,ray(a+S(.16),r*.55),[x+S(2),y+S(1.6)],ray(a+S(.25),r*.41),b2],R(.35,.91),pick([ink,deep,deep,brown,forest[2],forest[4]]),R(.58,.96))
 });
 if(v<.69)rep(2,i=>{
 let a=tilt+S(1.12),r=R(.83,1.31)*size;
 line([ray(a,r),ray(a-.1,r*.41),ray(a+.16,r*.83),ray(a+.22,r*.61),ray(a+.29,r*.96)],R(.46,1.15),pick(['#ac9053','#d9bc77','#a19758','#b1a562']),R(.5,.92))
 });
 }
}
pad(712,262,643,225,86,35,18)
pad(789,280,739,250,50,23,10)
pad(774,220,704,186,90,41,20)
pad(874,290,874,264,46,27,10)
pad(827,166,771,131,78,29,15)
pad(888,95,908,78,113,46,23)
pad(916,182,855,155,62,29,10)
pad(971,138,1027,102,84,34,17)
pad(1070,181,1151,143,95,41,21)
pad(1037,248,1071,221,68,26,12)
pad(1232,320,1303,283,106,49,21)
pad(1152,390,1127,343,60,35,13)
pad(1162,408,1268,390,80,37,15)
pad(798,426,693,402,90,31,17)
pad(844,387,793,349,66,29,12)
pad(884,444,849,420,51,24,10)
pad(1043,461,1000,411,52,31,10)
note('pine')
// Bronze grasses below the roots. A few of last year's seed-heads.
seed=89321;
function reeds(x,y,h,n){
 rep(n,i=>{
 let t=R(.22,1.07),a=R(-.76,.76),v=h*t,u=v*a*.96;
 let c=pick([deep,'#877039','#927a46','#bab069',ink,'#ad9556']);
 let b=[x+S(h*.24),y+S(5)],bend=R(.16,.67),tip=[b[0]+u,b[1]-v*(1-Math.abs(a)*.59)];
 let r=seg(b,tip,.5);
 r[0]-=u*bend*.51;r[1]-=Math.abs(u)*.14;
 let j=seg(r,tip,.6);j[0]-=u*.06;j[1]-=Math.abs(u)*.17;
 line([b,r,j,tip],R(.6,1.56),c,.95);
 if(i%3)line([b,r,seg(r,j,.28)],R(1.31,2.5),c,.9);
 if(!(i%6)){let d=seg(tip,j,-.47); d[1]-=2;
 line([tip,offset([d],1,-1)[0]],1.2,brown);let pts=[];
 rep(10,k=>{let z=seg(tip,d,k/10);pts.push(z,[z[0]+S(3)-2,z[1]-R(1,4)])});
 line(pts,.84,pick([lume,'#d8b882',umber]))}
 })
}
reeds(981,716,63,23);reeds(1109,673,42,20);reeds(1255,717,50,29);
reeds(1317,651,84,26);reeds(854,754,46,19);
rep(117,()=>{
 let x=R(900,1320),y=R(748-.21*(x-900),761),d=R(3,20),r=R(-.76,.34);
 line([[x,y],[x+d*.4,y+d*r*.4+S(1.7)],[x+d,y+d*r]],R(.4,2.94),pick([lume,'#ae9051',ink,ink,deep,'#575d4b']),R(.23,.79))
});
note('sedge')
seed=6217;
// Dry-brush lichen wrapping the lit side of the bark.
for(let [x,y,n,d] of [[1181,627,18,27],[1144,605,14,17],[1083,516,21,19],[1030,453,16,14],[986,360,14,13],[955,314,12,12],[937,234,13,8],[1158,401,10,9],[1039,469,16,8],[922,434,10,8],[762,409,10,8]]){
 rep(n,()=>{
 let a=S(d),b=S(d*.52),c=pick(['#ad9057','#bbb581','#b59651','#43534a',ink]),w=R(.3,2);
 let pts=[];rep(7,i=>pts.push([x+a+S(2.34)+i*.5,y+b+a*.61+S(2.3)+i*.27]));
 line(pts,w,c,R(.21,.64))})}
seed=51824;
rep(211,()=>{
 let x=R(13,W-15),y=R(5,H-5),d=R(2,12),dy=S(3);
 let pts=[[x-d,y-dy],[x-d*.7,y-dy*.7+S(.83)],[x,y],[x+d*.8,y+dy+S(.88)],[x+d,y+dy]];
 line(pts,R(.25,.94),pick([paper,ink,'#fff6d4','#b99152']),R(.04,.15))
});
note('light')
save()
