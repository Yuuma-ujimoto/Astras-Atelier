'use strict';
(() => {
  const marks = [
    {points:[[89,230],[143,228],[193,229],[248,225],[306,227],[358,225],[400,227],[491,224],[550,225]],width:54,color:'#dfa773',opacity:.55},
    {points:[[70,252],[185,250],[269,252],[397,250],[580,249]],width:1.3,color:'#ad8e81',opacity:.72},
    {points:[[118,265],[167,263],[234,264]],width:1.2,color:'#876c74',opacity:.65},
    {points:[[279,271],[325,270],[355,271]],width:1.1,color:'#a48783',opacity:.55},
    {points:[[416,260],[463,259],[521,260]],width:1.2,color:'#b98e82',opacity:.62},
    {points:[[151,283],[202,281],[241,282]],width:1,color:'#876c74',opacity:.53},
    {points:[[335,290],[362,290],[399,287]],width:1.1,color:'#896d77',opacity:.63},
    {points:[[465,282],[508,281],[550,283]],width:1,color:'#876c74',opacity:.55},
    {points:[[120,250],[126,242],[137,239],[145,249]],width:2,color:'#262d41'},
    {points:[[129,247],[139,239],[152,249]],width:2,color:'#262d41'},
    {points:[[330,259],[345,258],[361,259]],width:1.4,color:'#dfb49c',opacity:.55}
  ];
  const make = (soft) => ({
    version:3,title:soft?'夕暮れの一筆・やわらかい筆':'夕暮れの一筆・硬い筆',
    width:640,height:400,paper:'#383a52',ink:'#ad8e81',
    strokes:marks.map((mark,index)=>({
      ...mark,points:mark.points.map(point=>[...point]),
      ...(soft && index===0 ? {brush:'soft',feather:.88} : {})
    }))
  });
  window.PEN_BRUSH_PREVIEW = {hard:make(false),soft:make(true)};
  try {
    for (const [id,page] of Object.entries(window.PEN_BRUSH_PREVIEW)) {
      window.PenAtelier.render(document.getElementById(id).getContext('2d'),page);
    }
    document.getElementById('download-soft').onclick = () => {
      const a = document.createElement('a');
      const url = URL.createObjectURL(new Blob([PenAtelier.serialize(window.PEN_BRUSH_PREVIEW.soft)],
        { type:'application/json' }));
      a.href = url;
      a.download = 'soft-brush-sample.json';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 20000);
    };
  } catch (error) {
    document.getElementById('status').textContent='筆の見本を表示できませんでした。'+error.message;
  }
})();
