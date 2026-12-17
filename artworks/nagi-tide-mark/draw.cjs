const {sheet,png}=require('./pen.cjs')
const {d,at,layer,path,s,show,alpha,save}=sheet(512,512,'PJ-nagi ｜ 道の先の一点');
const pine='#143a32', terra='#9e4929';
at(1,14)
const core={ti:10,to:12,grain:.52,shape:'oval',angle:18,aspect:.96,color:pine}
layer('first-course','揺れのある最初の線')
path(43,.99,[91,165,.67,.84],[
 [[131,146],[158,139],[184,144,.93,.98]],
 [[221,147],[232,167],[243,195,1,1]],
 [[252,219],[251,235],[271,242,1,.98]],
 [[294,250],[331,242],[352,242,.77,1]]
],core)
at(1,25)
layer('second-course','視界をひらく二本目の線')
path(43,.99,[91,275,.66,.86],[
 [[131,242],[171,238],[201,267,.90,1]],
 [[225,290],[234,321],[267,329,1,.98]],
 [[296,337],[369,332],[417,332,.74,.94]]
],core)
at(1,14)
layer('point','最後は人の手で')
path(44,1,[404,242,1,1],[
 [[404.6,241.3],[405.4,240.4],[406,240,.86,1]]
],{color:terra,grain:.49,shape:'oval',aspect:.97,angle:8,ti:0,to:0})
save('strokes');
show('media/pj-nagi-icon',2);
alpha('media/pj-nagi-icon-transparent',2);
show('review/mono-reverse',.69,{flip:true,gray:true})
