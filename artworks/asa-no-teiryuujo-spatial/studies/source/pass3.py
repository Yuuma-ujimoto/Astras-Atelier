from pathlib import Path
p=Path('refine.cjs');s=Path('focus.cjs').read_text()
# Quiet the opening at the right edge; keep its structural planes and crossbars.
s=s.replace("const half=t?.50:.65,H=t?2.73:2.59,lo=t?.275:1.0;","""const half=t?.50:.65,H=t?2.73:2.59,lo=t?.275:1.0, near=z<8;
 const pane=c=>near?tintHex(c,'9d9b8a',.20):c;""")
s=s.replace("t?'906444':'52696a'","t?'906444':pane('52696a')").replace("t?'b48362':'6d8c91'","t?'b48362':pane('6d8c91')")
s=s.replace("wall('4e707a',","wall(pane('4e707a'),").replace("ww('4e6665',","ww(pane('4e6665'),").replace("ww('b7b7a1',","ww(near?'a9aa98':'b7b7a1',").replace("ww('aeb2a0',","ww(near?'9ea69a':'aeb2a0',")
s=s.replace("'efcf9a',w*.63","(z<8?'e4c495':'efcf9a'),w*.63")
s=s.replace("'efd0a0',w*.81","(z<8?'e6be91':'efd0a0'),w*.81")
s=s.replace("'d6c6a0',[[x+.045","(z<10?'c7bb9d':'d6c6a0'),[[x+.045")
s=s.replace("const c=['a28e70','887e6d','b09c7d','968970','b29b78']","const c=['a39379','908373','b0a084','988d7a','b2a184']")
s=s.replace("wet('a5c0c1'","wet('a5c0c1'")
# A small warm breath behind the waiting person, still in the scene's existing air layer.
k=s.index("layer('floor',")
s=s[:k]+"""veil('eadfb9',101,'387,376,.14,.05 438,371,.57,.34 493,368,.72,.63 556,378,.53,.46 631,389,.35,.20 706,397,.07,.07',.91);
"""+s[k:]
# A slanted off-axis cloud contained above the canopy. Lower contrast at the farthest horizon.
s=s.replace("veil('9faeb6',79","veil('a8b6ba',74").replace("veil('eecca0',93","veil('eaccaa',90")
i=s.index("layer('track-junction',")
s=s[:i]+"""layer('return-light','反射光の小さな舟形と落ち影');
d.layers.splice(d.layers.findIndex(l=>l.id==='rail'),0,d.layers.pop());
// Train and foreground catch related sun, without evenly outlining each face.
dry('cfc0a0',35,'517,886,.13 565,898,.43 623,893,.66 661,876,.29 697,881,.11;690,710,.14 732,706,.67 772,698,.74 810,699,.16',.53);
dry('76908a',25,'23,638,.18 68,646,.51 101,650,.67 130,657,.12;161,670,.16 194,675,.60 226,681,.36 239,680,.1',.53);
h('ecce9a',4.1,'484,416,.18 489,418,.64 494,418,.83 501,417,.18',.68);
layer('focal-accents','朝日の届くわずかな輪郭');
h('f1d4a0',3.5,'757,352,.12 758,361,.69 758,369,.55 759,374,.21;837,316,.18 838,327,.70 838,335,.46',.63);
h('f0ce9b',2.1,'494,372,.35 498,374,.83 500,376,.72;500,389,.37 502,391,.73 502,395,.20',.93);
"""+s[i:]
# Correct lower-positioned strokes: when the layer sits behind the rails and shadows it remains floor only.
s=s.replace("h('ecce9a',4.1,'484,416,.18 489,418,.64 494,418,.83 501,417,.18',.68);\n","")
i=s.index("phase('focus',")
s=s[:i]+"""phase('balance','03　近景を休ませ、朝の焦点をつくる');
const draftPNG=B.raster(d);
savePNG('studies/balance-thumb.png',B.raster(d,{scale:.35}));
savePNG('studies/balance-gray.png',B.raster(d,{scale:.55,gray:true,flip:true}));
savePNG('studies/balance.png',draftPNG);
"""
p.write_text(s)
