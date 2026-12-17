from pathlib import Path
p=Path('paint.cjs')
s=p.read_text()
a=s.index('  // Light is inside'); b=s.index('  for(const h of [lo+',a)
s=s[:a]+Path('glass.insert').read_text()+s[b:]
k=s.index(' if(j<8&&k<10&&(j+k)%3===0){')
s=s[:k]+Path('brick.insert').read_text()+s[k:]
a=s.index('const G=(c,w,pts)');b=s.index("h('765541',1.9,",a)
s=s[:a]+Path('wood.insert').read_text()+s[b:]
s=s.replace("phase('track','01　軌道の材質');","phase('material','02　木材・目地・反射');").replace("fs.writeFileSync('review/track-checkpoint.json',JSON.stringify(d)+'\\n');","fs.writeFileSync('review/material-candidate.json',JSON.stringify(d)+'\\n');")
s=s.replace("'studies/track-full.png'","'studies/material-full.png'").replace("'studies/track-thumb.png'","'studies/material-thumb.png'").replace("pic,'track-crop');","pic,'material-tracks');\ncrop22(1067,232,330,247,pic,'material-window');\ncrop22(77,373,362,216,pic,'material-bench');")
p.write_text(s)
