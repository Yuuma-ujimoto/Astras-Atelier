from pathlib import Path
p=Path('edit.cjs')
s=p.read_text()
s=s.replace("朝の停留所｜絵具仕上げ","朝の停留所｜絵具・精修")
a=s.index('for(const [x,n] of [[1.52,1.58]')
b=s.index("phase('01-masses'",a)
s=s[:a]+"""// Keep the two projected faces of each coping distinct; cover the chunky base in one continuous pass.
for(const [x,n] of [[1.52,1.58],[-1.52,-1.58]]){
 const side=Math.sign(x);
 edge(side>0?'ae9477':'9c9981',69,x,.132,1.47,43,.99);
 edge(side>0?'c9ad85':'b5b091',55,x,.190,1.51,43,.99);
 edge(side>0?'e3c79b':'d0c7a3',20,n,.254,1.51,43,.98);
 edge(side>0?'edcf9e':'ddd3ad',5.5,side*1.565,.262,1.51,43,.95);
 edge(side>0?'827d68':'6d7f76',9.4,x,.031,1.52,43,.95);
}
""" +s[b:]
s=s.replace("phase('03-forms','03　木庇・柱・待つ人');","")
s=s.replace("layer('structural-shadows','方向の揃った落ち影と接地');","layer('structural-shadows','接地影・前景の後ろへ');\nd.layers.splice(d.layers.findIndex(l=>l.id==='bench'),0,d.layers.pop());")
s=s.replace("lp(shadowCol,Math.max(3.4,128/z),[o0,[...mix(o0,u0,.32),.8],[...mix(o0,u0,.72),.63],[...u0,.24]],{clip:true,opacity:.66,taperIn:0,taperOut:17,smooth:0});","lp(shadowCol,Math.max(3.4,122/z),[o0,[...mix(o0,u0,.32),.9],[...mix(o0,u0,.72),.66],[...u0,.13]],{clip:true,opacity:.59,taperIn:0,taperOut:18,smooth:0});")
s=s.replace("h('667a74',4.2,'478,462,.1 489,463,.96 513,464,.58 537,465,.44;275,655,.22 302,659,.9 326,656,.83 351,644,.29;92,577,.08 125,578,.89 159,571,.63 187,560,.19',.86);","h('667a74',4.2,'478,462,.1 489,463,.96 513,464,.58 537,465,.44;272,659,.14 297,660,.72 323,659,.64 344,648,.31;105,577,.08 125,578,.84 159,571,.61 179,563,.19',.79);")
s=s.replace("layer('stone-course','煉瓦の色差と日の縁');","phase('03-forms','03　面と重なりの修正');\nlayer('stone-course','煉瓦の色差と日の縁');")
s=s.replace("h('c1c9b2',2.8,'1210,295,.23 1220,284,.82 1246,278,.48;1216,327,.24 1234,301,.86 1244,290,.44;1243,405,.22 1257,375,.84 1266,351,.24;1256,405,.19 1267,383,.87 1276,366,.27',.97);\nh('a8b9b5',2,'1208,306 1221,296 1233,281;1201,325 1216,314 1229,304;1247,416 1258,395 1265,386;1251,418 1264,396 1276,390',.84);","// Remove the etched-looking window diagonals. Reflected light is repainted as broader isolated colour inside the panes.")
s=s.replace("h('684e3e',2.1,'119,464 154,460 203,452;118,466 148,462 181,457;109,489 161,484 206,474;204,476 229,470 249,465;112,503 131,504 163,499',.91);","h('765541',1.9,'119,464,.22 154,460,.79 199,453,.25;112,502,.24 131,500,.87 161,493,.35;166,488,.16 192,483,.81 222,476,.42',.89);")
s=s.replace("h('e6bd86',2.8,'107,417 159,411 205,409;181,410 215,405 266,402;111,438 145,434 186,428;188,430 227,425 261,421;106,460 158,453 205,446;163,493 201,485 248,473;159,493 167,491 178,490',.89);","h('d9af78',2.35,'107,416,.23 148,411,.86 183,408,.19;191,407,.16 220,403,.88 259,400,.24;111,438,.26 144,433,.83 183,427,.21;190,426,.19 226,421,.85 260,416,.25;108,458,.24 155,451,.91 201,445,.24;155,491,.16 181,485,.77 203,481,.24',.89);")
# Replace solid caps sitting across the sonorous fascia with its original projected edge.
start=s.index("layer('finish-glints'")
end=s.index("h('978b75'",start)
s=s[:start]+"""layer('finish-glints','軒先の反射と鉄・石の仕上げ');
// Roof lighting must sit behind every hanging sign and support.
const edgeGlint=d.layers.pop();
d.layers.splice(d.layers.findIndex(l=>l.id==='canopy')+1,0,edgeGlint);
canopyEdge('c6b791',5.6,3.639,-1.757,2.66);
""" +s[end:]
# Ground details are deliberately contained in each of the projected platform strips.
s=s.replace("h('e0c69a',2.7,'72,684 185,633 243,611;31,788 194,722 250,700;1171,796 1280,832 1407,868;1100,765 1167,786 1249,822;1011,641 1090,664 1187,702',.86);","h('deca9d',2.3,'72,684,.21 185,633,.74 243,611,.30;31,788,.16 194,722,.76 250,700,.23;1234,782,.16 1321,801,.70 1399,820,.21;1141,709,.17 1219,727,.72 1287,745,.24',.77);")
# Avoid both drawing so-called clean highlights over signage and sending side-by-side full duplicates.
i=s.index("phase('05-paint'")
s=s[:i]+"""phase('pass1','04　第一精修・重なりと継ぎ目');
"""
p.write_text(s)
