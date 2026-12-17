from pathlib import Path
p=Path('edit.cjs');s=p.read_text()
s=s.replace("beam2(Xb-.24,Xb+.32,.727,.787,4.64,7.42,['947353','a27b56','bd9c71']);","""// The bench seat is an oblique, thin slab, not a horizontal band across the leg opening.
b3(X(Xb+.32,4.64,7.42,.727,.787),'987757',{angle:-13.2,thick:7.4,opacity:1});
b3(Z(4.64,Xb-.24,Xb+.32,.727,.787),'ae855f',{angle:0,thick:6.8,opacity:1});
b3([[Xb-.24,.787,4.64],[Xb+.32,.787,4.64],[Xb+.32,.787,7.42],[Xb-.24,.787,7.42]],'bd9f74',{angle:-12.7,thick:10.5,opacity:1});
lp('785d46',2.3,[[Xb+.324,.727,4.661,.83],[Xb+.324,.728,5.78,.85],[Xb+.323,.729,7.39,.59]],{smooth:0,stamp:9.4,opacity:.94});
lp('d5b284',2.75,[[Xb+.321,.785,4.659,.86],[Xb+.32,.785,5.78,.9],[Xb+.32,.786,7.39,.53]],{smooth:0,stamp:10.2,opacity:.99});""")
s=s.replace("if(z>=18||openings.some(([zz,t])=>Math.abs(z-zz)<(t?.618:.758)&&y+.25>(t?.19:.9)&&y<(t?2.81:2.67)))continue;","if(z>=18||openings.some(([zz,t])=>{const apar=t?.618:.758;return z<zz+apar&&z+.455>zz-apar&&y+.25>(t?.19:.9)&&y<(t?2.81:2.67)}))continue;")
s=s.replace("phase('pass2','04　第二精修・接合と反射');","""layer('track-junction','鉄の頭を木目の手前に');
for(const x of [-.76,.76]){
 edge('708085',13.3,x,.082,1.51,46,.98);
 edge('b7bca7',8.4,x-.013,.099,1.54,47,.98);
 edge('dbd1ad',3.8,x-.024,.104,1.56,41,.92);
}
phase('pass3','04　完成・絵具のみの精修');""")
p.write_text(s)
