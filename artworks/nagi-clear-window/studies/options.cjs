const {sheet}=require('../pen.cjs');
const {at,layer,path,s,show,save}=sheet(1024,1024,'PJ-nagi ｜ 窓の検討')
const indigo='#273455', gold='#9d6a30', violet='#6b6895'
const corner={ti:0,to:0,grain:.13,color:indigo,m:'flat',shape:'chisel',aspect:.8,rotate:0};
delete corner.rotate;
const slab=(a,b,w,c,angle=0)=>s(w,1,[a,b],{...corner,color:c,angle,sm:0})
layer('first','灯りの入口');at(0,0)
path(68,1,[193,115,1],[
 [[229,114],[279,114],[318,114,1]],[[357,114,.9]],[[358,384,1]],[[151,384,.95]],[[151,200,.92]]
],{...corner,angle:0})
slab([206,124],[122,200],45,indigo,44)
slab([219,251],[289,251],46,gold,0)
s(52,1,[[216,249],[237,250]],{...corner,color:gold,angle:40})

layer('second','根拠が収まる窓');at(512,0)
path(83,1,[201,123,1],[
 [[125,123,1]],[[125,370,1]],[[239,370,.85]]
],{...corner,angle:0})
path(83,1,[274,123,.85],[
 [[386,123,1]],[[386,370,1]],[[311,370,1]]
],{...corner,angle:0,color:violet})
slab([202,309],[322,184],46,indigo,0)

layer('third','開いた判断の余地');at(0,512)
path(78,1,[307,128,1],[
 [[205,128,1]],[[131,199,1]],[[131,333,1]],[[209,394,1]],[[309,394,.97]],[[364,339,.84]],
],corner)
path(56,1,[320,157,.82],[
 [[388,220,1]],[[388,263,.92]],
],{...corner,color:gold,angle:0})
path(61,1,[234,258,1],[
 [[290,258,1]]
],{...corner,color:violet,angle:0})

layer('fourth','交差しない道');at(512,512)
path(95,1,[143,152,.9],[
 [[255,152,1]],[[354,240,1]],[[354,339,.92]]
],{...corner,angle:0})
path(95,1,[359,362,.85],[
 [[248,362,1]],[[145,271,1]],[[145,172,.84]]
],{...corner,angle:0,color:violet})
show('studies/options',.73);save('studies/options')
