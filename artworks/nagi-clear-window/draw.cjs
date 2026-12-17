const {sheet}=require('./pen.cjs');
const {d,layer,path,show,alpha,save}=sheet(512,512,'PJ-nagi ｜ ひらいた見取り図')
const sw={ti:0,to:0,grain:.38,m:'flat',shape:'chisel',aspect:.92}
layer('context','現場の断片を受けとる')
path(68,.995,[128,124,.89,.97],[
 [[171,124],[215,123],[243,123,1,1]],
 [[267,123],[282,134],[300,153,1,1]],
 [[365,218,1,1]],
 [[379,232],[389,247],[389,267,1,1]],
 [[389,278],[388,283],[388,292,.96,1]]
],{...sw,color:'#273455'})
layer('decision','同じ視界に立って判断する')
path(68,.995,[127,218,.96,1],[
 [[127,231],[127,243],[127,253,1,1]],
 [[127,272],[137,285],[156,305,1,1]],
 [[214,363,1,1]],
 [[232,380],[248,390],[268,390,1,1]],
 [[305,390],[350,389],[389,389,.9,.97]]
],{...sw,color:'#535ba1'})
save('strokes')
show('media/pj-nagi-clear-window',2)
alpha('media/pj-nagi-clear-window-transparent',2)
show('review/mono-reverse',.75,{flip:true,gray:true})
