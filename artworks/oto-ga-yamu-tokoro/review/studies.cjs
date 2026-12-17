'use strict';
const fs=require('fs'),A=require('../../../atelier/engine.js');
const sin=Math.sin,cos=Math.cos,PI=Math.PI;
const W=390,H=285,S=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
let p,r=14;const figs=[];
const mix=(a,b,t)=>a+(b-a)*t;
const R=(a,b)=>mix(a,b,((r=(Math.imul(1664525,r)+1013904223)>>>0)/4294967296));
function open(title,paper){p=A.pen({version:2,title,width:W,height:H,paper,ink:'#111111'})}
function l(c,w,xy,o=1){p.line(xy.map(([x,y])=>[Math.max(0,Math.min(W,x)),Math.max(0,Math.min(H,y))]),w,o,c)}
function L(c,w,a,b,o=1){l(c,w,[a,b],o)}
function O(c,w,x,y,rx,ry,a,b,o){l(c,w,S(27,t=>[x+rx*cos(mix(a,b,t)),y+ry*sin(mix(a,b,t))]),o)}
function B(c,w,P,o=1){l(c,w,S(20,t=>[0,1].map(k=>P[0][k]*(1-t)**3+3*P[1][k]*(1-t)**2*t+3*P[2][k]*(1-t)*t*t+P[3][k]*t**3)),o)}
function close(title){const s=A.svg(p.snapshot());figs.push('<figure>'+s.slice(s.indexOf('<svg'))+'<figcaption>'+title+'</figcaption></figure>')}
open('風の休憩所','#182328');
for(let j=0;j<8;j++){
 const x=j*48;
 B('#52625d',2.1,[[x-80,285],[x-40,120],[x+12,53],[x+66,-10]],.54);
 B('#243738',5.1,[[x-78,285],[x-40,120],[x+12,53],[x+69,-10]],.78);
}
for(let i=0;i<46;i++){const x=R(-15,385),y=R(0,285);L('#2e4141',R(.4,2.7),[x,y],[x+R(9,98),y-R(1,25)],.66)}
for(let j=0;j<87;j++){
 const t=(j+.5)/87,x=mix(96,302,t),y=45+9*sin(t*PI)+14*t;
 const ex=x+11*sin(t*4.8),ey=222-40*t+10*cos(t*5.2);
 const c=['#bfaf91','#d8c6a6','#e5d3b0','#78695a','#8b7b61'][j%5];
 B(c,R(.65,2.5),[[x,y],[x-25+11*sin(t*9),mix(y,ey,.34)],[ex+17*sin(t*9),mix(y,ey,.72)],[ex,ey]],R(.56,.94));
}
B('#e6c99e',1.18,[[96,45],[154,60],[264,64],[302,59]],.82);
for(let j=0;j<49;j++){
 const u=R(.18,.98),v=R(.11,.49),x=96+u*203,y=69+v*177;a(x,y);
 function a(x,y){L('#96735e',R(.5,1.8),[x,y],[x+R(-31,24),y+R(5,22)],.56)}
}
B('#c66850',1.8,[[212,51],[211,86],[218,186],[215,229]],.99);
B('#ce795e',1,[[215,229],[215,243],[220,249],[224,249]],.96);
for(let i=0;i<31;i++){const x=R(85,331),y=R(245,285);L('#877458',R(.33,2.2),[x,y],[x+R(10,113),y+R(-2,2)],.39)}
B('#948775',4.9,[[236,243],[235,252],[236,258],[240,264]],.96);
O('#b4a187',2,236,239,2.4,2.9,0,6.28,.9);
close('I　風の休憩所');
open('途切れた二重奏','#241d1d');
for(let j=0;j<60;j++){
 const x=mix(-84,390,j/59),v=R(0,.4),t=Math.sin(j/59*3.14);
 if(j===39)continue;
 L(j%4===0?'#d39c72':j%2?'#9a604e':'#b27753',R(.42,2.2),[x,-7],[x*.45+139,285],.44+.48*t);
 if(j%2===0)L('#3b2826',1.8,[x+3,-9],[x*.45+142,285],.8);
}
for(let z=0;z<26;z++){
 const y=z*2.2-7; B('#b98052',2,[[0,y+84],[106,y+33],[304,y+23],[390,y-4]],.88);
}
for(let j=0;j<35;j++){
 const x=8+j*11,y=70-x*.16;
 L('#372a26',3.8,[x,y],[x-2,y+18],.93);
 O('#f0bc83',.92,x-1,y+7,1.85,3.6,-2,1.8,.92);
}
for(let i=0;i<83;i++){
 let y=R(218,303),x=R(-5,392);L('#634134',R(.3,2.1),[x,y],[x+R(6,44),y-R(3,13)],.47)
}
B('#f3c68a',1.7,[[224,31],[222,85],[228,124],[269,142]],.97);
B('#c88f66',1.35,[[269,142],[298,156],[307,200],[267,193]],.86);
B('#eed0a3',1.58,[[267,193],[213,180],[196,181],[191,207]],.93);
O('#f8d5a0',1.15,191,207,3.8,2.65,.5,4.7,.96);
B('#161b20',10,[[295,186],[315,189],[353,217],[388,260]],.86);
close('II　途切れた二重奏');
open('空の針','#eee0c6');
for(let i=0;i<85;i++){
 const x=R(-20,371),y=R(-1,123),l=R(8,130);
 L(i%4===0?'#a8a5aa':i%3===0?'#cbbdaf':'#d5bfb1',R(.52,2.64),[x,y],[x+l,y+.76*sin(i)],R(.18,.67));
}
for(let j=0;j<17;j++){
 const y=113+j*.91;B(j%2?'#8b8191':'#a39aab',R(.65,2.9),[[0,y+5],[82,y-43],[216,y+9],[390,y-13]],R(.32,.72));
}
for(let i=0;i<174;i++){
 const y=R(132,286),x=R(-10,386),d=(y-130)/156,w=R(1.1,4.2)*(1-d)+R(2,20)*d;
 L(i%3===0?'#a28e86':i%5===0?'#a0848e':'#d4c0ae',R(.4,1.27),[x,y],[x+w,y+R(-.9,1.25)*d],R(.32,.74));
}
for(let j=0;j<49;j++){
 let y=R(176,284),x=R(-11,388),m=R(2,15)*(y-131)/153;
 l('#9b7e77',R(.4,1),[[x,y],[x+m,y-m*.18],[x+1.5*m,y+m*.13]],.52);
}
L('#61556d',1.65,[259,193],[259,57],.92);L('#b48971',.9,[260,191],[260,58],.86);
for(let j=0;j<13;j++){
 const x=261+(j+.5)/13*20;
 B(j%3===0?'#774a63':j%2?'#8d5f73':'#b0757c',R(1,2.3),[[x,72+(j/13)*3],[x-2,81],[x-3,103-cos(j/15)*14],[x-7,113-(j/13)*8]],.94)
}
B('#977e7b',.8,[[259,193],[274,195],[299,194],[312,196]],.72);
for(const [x,y,w] of [[37,174,31],[106,176,11],[220,180,19],[263,120,0.68],[326,165,4]]){
 if(w<1)continue;
 L('#8d8797',w*.13,[x-w/2,y],[x+w/2,y],.48)
}
close('III　空の針');
fs.writeFileSync('studies.html','<!doctype html><meta charset=utf-8><style>body{margin:0;padding:15px;background:#181819;display:flex;gap:14px;color:#e8e0d4;font:15px sans-serif}figure{margin:0}figcaption{padding:8px 3px}svg{display:block}</style>'+figs.join(''));
