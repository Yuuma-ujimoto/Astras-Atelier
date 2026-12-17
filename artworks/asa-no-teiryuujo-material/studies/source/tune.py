from pathlib import Path
p=Path('paint.cjs');s=p.read_text()
i=s.index("for(const [x,seed] of [[-.93,0]")
s=s[:i]+"""for(const [x,c,k] of [[-.78,'8e8e81',.90],[-.29,'979487',.72],[.24,'9b9988',.61],[.83,'868e88',.76]]){
 lp(c,113,[[x-.038,-.002,2.11,.71,k],[x+.012,-.002,2.43,.82,k],[x-.015,-.002,2.89,.80,k*.92],[x-.025,-.002,3.46,.68,k*.81],[x+.05,-.002,4.92,.39,k*.61],[x+.01,-.002,6.62,.15,.25]],{stamp:113,clip:true,medium:'watercolor',grain:.31,mix:.14,opacity:.79,taperOut:13,smooth:.31});
}
"""+s[i:]
s=s.replace("const base=.021+(1-radius)*.026+fract(q*.3742)*.013;","const base=.019+(1-radius)*.024+fract(q*.3742)*.012;").replace("dark=tintHex(col,'565951',.43);","dark=tintHex(col,'62655a',.37);")
s=s.replace("const col=facets[(g*3+k)%facets.length]","const col=tintHex(facets[(g*3+k)%facets.length],'9c9883',(.22+radius*.22))")
s=s.replace("if((g+k)%4!==0)s(top,r*.28","if((g+k)%4!==0)s(top,r*.34")
i=s.index("// Art-directed pockets")
s=s[:i]+"""// Low, irregular bedding facets keep the shadows of individual stones attached to a single ground, not islands.
for(const [x,y,w,c,shape] of [
 [448,854,46,'898b7e','-23,10,.31 -4,-3,.81 12,1,.71 30,-3,.28'],[489,807,32,'a69c86','-16,2,.26 4,-3,.71 27,1,.3'],
 [582,867,34,'909083','-20,4,.22 2,0,.73 25,-4,.61 34,-3,.15'],[650,911,46,'969186','-25,3,.17 -3,-3,.71 20,-2,.57 38,2,.26'],
 [668,841,29,'999283','-21,-2,.21 5,-3,.65 28,4,.32'],[728,864,34,'a89c86','-32,-1,.27 -9,-2,.62 11,-3,.58 29,-6,.2'],
 [792,907,44,'979688','-31,-4,.29 -12,3,.56 9,1,.71 33,6,.18'],[853,847,32,'8f9085','-17,0,.34 0,3,.64 29,-2,.17'],
 [913,872,49,'8b8c80','-29,-1,.32 -8,-4,.66 17,-7,.68 43,-9,.25'],[972,858,27,'a69c87','-27,6,.28 -6,2,.76 21,4,.21'],
 [1064,879,40,'8b8e85','-18,-6,.23 2,-2,.73 21,5,.40 35,5,.18'],[1085,914,47,'949181','-30,-11,.21 -13,1,.69 10,5,.73 36,4,.31'],
 [571,705,15,'9c9687','-15,3,.2 3,0,.7 24,-3,.21'],[727,755,21,'8d8d7f','-29,3,.16 -7,1,.67 18,0,.64 27,-1,.25'],
 [824,748,18,'a39c86','-28,0,.27 -9,2,.73 14,0,.68 31,-5,.31'],[950,709,17,'919182','-16,-3,.43 0,0,.76 17,0,.26']
]){
 const ps=shape.split(' ').map(e=>{const [dx,dy,p]=e.split(',').map(Number);return [x+dx,y+dy,p*.72]});
 s(c,w,ps,{stamp:w,shape:'chisel',angle:13,aspect:.37,medium:'dry',opacity:.59,grain:.74,taperIn:1,taperOut:6,smooth:.19});
}
"""+s[i:]
i=s.index(" if(j<12)for(const x")
s=s[:i]+""" if(prominent&&z<4.4){
  const w=Math.min(4.8,9.3/z),a=.41+(j%2)*.16;
  for(const [q,b,c] of [[.035,-.90,.11],[.054,-.50,.49],[.096,-.20,.84],[.146,-1.07,-.24],[.177,.24,1.03]]){
   lp(tintHex(high,'625a4e',.58),w,[[b,.023,z+q,.12],[b+(c-b)*.29,.024,z+q+.005,.79],[b+(c-b)*.67,.024,z+q-.004,.58],[c,.023,z+q+.004,.21]],{stamp:10,opacity:.87,clip:true,taperIn:2.2,taperOut:8,smooth:.42});
  }
  lp(tintHex(high,'e1c49a',.68),w*.66,[[-a,.026,z+.107,.26],[-.14,.026,z+.110,.84],[.15,.026,z+.113,.68],[.46,.026,z+.106,.19]],{stamp:9,clip:true,opacity:.85,taperIn:2,taperOut:7});
  zp(z,'625d53',[[-end+.075,-.019],[-end+.041,.002],[-end+.014,.01],[-end+.017,-.019]],{angle:90,opacity:.73,thick:10});
 }
"""+s[i:]
i=s.index("phase('material'")
s=s[:i]+s[i:].replace("phase('material','02　木材・目地・反射');","phase('finish','03　素材の接地と朝の反射');").replace("fs.writeFileSync('review/material-candidate.json',JSON.stringify(d)+'\\n');","")
p.write_text(s)
