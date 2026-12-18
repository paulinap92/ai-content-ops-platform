// Six opt-in compositions. The shared renderer and original templates are unchanged.
export const EDITORIAL_PACK = [
 {id:'cc-editorial-cover',label:'Editorial · Portada atlántica',family:'news',composition:'editorial',style:'photo',art:'v2-art-teide-editorial'},
 {id:'cc-travel-guide',label:'Travel · Escapada insular',family:'tourism',composition:'travel',style:'flat',art:'v2-art-mirador'},
 {id:'cc-retro-postcard',label:'Vintage · Postal de Canarias',family:'universal',composition:'vintage',style:'vintage',art:'v2-art-vintage-paisaje'},
 {id:'cc-minimal-botanical',label:'Minimal · Naturaleza esencial',family:'discover',composition:'minimal',style:'minimal',art:'v2-art-minimal-drago'},
 {id:'cc-watercolor-weekend',label:'Watercolor · Plan tranquilo',family:'plans',composition:'watercolor',style:'watercolor',art:'v2-art-acuarela-costa'},
 {id:'cc-data-bulletin',label:'Data · Boletín meteorológico',family:'weather',composition:'weather',style:'data',art:'v2-art-costa-teide'},
].map(t=>({...t,metaPanel:false,thumbnail:'editorial-pack/'+t.id+'.webp'}));

const b=(x,y,w,h,size,extra={})=>({x,y,w,h,...(size?{size}:{}),...extra});
const center={align:'center'},serif={font:'Georgia',fontStyle:'normal',weight:700},sans={font:'Arial',fontStyle:'normal',weight:700},display={font:'CC Archivo',fontStyle:'normal',weight:400};
const italic={font:'Georgia',fontStyle:'italic',weight:400};
const common={date:b(.07,.90,.43,.031,25),place:b(.55,.90,.38,.031,25,{align:'right'}),source:b(.07,.935,.86,.028,22),link:b(.07,.966,.86,.025,22)};
const portrait={
 'cc-editorial-cover':{
  kicker:b(.07,.135,.86,.036,29,{...sans,color:'#9B572C'}),title:b(.065,.19,.88,.17,100,display),
  art:b(.065,.38,.87,.43),detail:b(.07,.82,.86,.058,35,{font:'Georgia',weight:400}),...common,
 },
 'cc-travel-guide':{
  kicker:b(.08,.14,.72,.035,28,{...sans,color:'#087C77'}),art:b(.08,.20,.84,.43),
  title:b(.08,.65,.84,.14,82,display),detail:b(.08,.79,.84,.075,36,{font:'Arial',weight:400}),...common,
 },
 'cc-retro-postcard':{
  kicker:b(.12,.145,.76,.045,34,{...sans,...center,color:'#9B452E'}),title:b(.09,.22,.82,.22,115,{...serif,...center}),
  detail:b(.15,.475,.70,.09,39,{...italic,...center}),art:b(.05,.59,.90,.25),
  date:b(.12,.855,.76,.028,23,center),place:b(.12,.895,.76,.035,28,center),source:b(.10,.935,.80,.025,20,center),link:b(.10,.965,.80,.026,22,center),
 },
 'cc-minimal-botanical':{
  kicker:b(.47,.19,.46,.042,26,{...sans,color:'#55734E'}),art:b(.07,.17,.34,.65),
  title:b(.46,.31,.47,.19,92,{...serif}),detail:b(.47,.51,.45,.19,40,{font:'Arial',weight:400}),
  date:b(.47,.79,.45,.03,22),place:b(.47,.83,.45,.04,26),source:b(.08,.905,.84,.026,20),link:b(.08,.94,.84,.03,23),
 },
 'cc-watercolor-weekend':{
  kicker:b(.18,.15,.64,.04,27,{...sans,...center,color:'#347F88'}),
  title:b(.10,.23,.80,.21,116,{font:'CC Satisfy',fontStyle:'normal',weight:400,...center}),
  detail:b(.17,.48,.66,.095,36,{...italic,...center}),art:b(.035,.60,.93,.31),
  date:b(.10,.925,.39,.03,24),place:b(.54,.925,.36,.03,24,{align:'right'}),source:b(.10,.955,.80,.02,19,center),link:b(.10,.975,.80,.024,20,center),
 },
 'cc-data-bulletin':{
  kicker:b(.08,.125,.84,.038,27,{...sans,color:'#137D85'}),title:b(.08,.176,.84,.085,68,display),
  island:b(.08,.275,.26,.23),value:b(.38,.275,.29,.14,148,{...display,panel:null}),unit:b(.65,.315,.18,.06,51,sans),
  detail:b(.39,.425,.52,.06,26),label2:b(.08,.53,.42,.035,24,sans),value2:b(.08,.57,.22,.066,67,{...sans,panel:'mint'}),unit2:b(.32,.588,.18,.04,30),
  label3:b(.57,.53,.35,.035,24,sans),value3:b(.57,.57,.22,.066,67,{...sans,panel:'mint'}),unit3:b(.81,.588,.11,.04,30),
  chart:b(.08,.675,.84,.18,0,{panel:'paper',color:'#118A90'}),...common,
 },
};
const landscape={
 'cc-editorial-cover':{kicker:b(.06,.17,.43,.06,24,sans),title:b(.06,.26,.44,.33,66,display),detail:b(.06,.65,.42,.15,26),art:b(.54,.18,.41,.62)},
 'cc-travel-guide':{art:b(.06,.18,.44,.64),kicker:b(.55,.18,.39,.06,24,sans),title:b(.55,.28,.39,.32,64,display),detail:b(.55,.66,.39,.14,26)},
 'cc-retro-postcard':{kicker:b(.06,.17,.40,.06,22,sans),title:b(.06,.26,.40,.30,65,serif),detail:b(.06,.61,.41,.16,25,italic),art:b(.50,.26,.45,.43)},
 'cc-minimal-botanical':{art:b(.09,.16,.29,.67),kicker:b(.45,.17,.48,.06,23,sans),title:b(.45,.28,.48,.29,63,serif),detail:b(.45,.62,.48,.17,27)},
 'cc-watercolor-weekend':{kicker:b(.06,.17,.39,.06,22,sans),title:b(.06,.27,.39,.32,72,{font:'CC Satisfy',weight:400}),detail:b(.06,.65,.39,.15,25,italic),art:b(.48,.22,.48,.55)},
 'cc-data-bulletin':{kicker:b(.06,.16,.42,.045,20,sans),title:b(.06,.22,.45,.10,40,display),value:b(.06,.34,.31,.20,88,{...display,panel:null}),unit:b(.37,.40,.10,.075,27,sans),detail:b(.06,.55,.44,.06,19),
 label2:b(.06,.63,.18,.04,18,sans),value2:b(.06,.69,.15,.08,34,{...sans,panel:'mint'}),unit2:b(.22,.71,.12,.05,18),label3:b(.33,.63,.14,.04,18,sans),value3:b(.33,.69,.12,.08,34,{...sans,panel:'mint'}),unit3:b(.46,.71,.07,.05,18),chart:b(.56,.25,.38,.53,0,{panel:'paper',color:'#118A90'})},
};
export function applyEditorialLayout(layers,t,format){
 const p=portrait[t.id]; if(!p)return layers;
 const wide=format==='fb', square=format==='wa', story=format==='story';
 const spec=wide?{date:b(.10,.895,.37,.036,18),place:b(.51,.895,.39,.036,18),source:b(.10,.935,.80,.028,16),link:b(.10,.965,.80,.025,14),...landscape[t.id]}:p;
 for(const l of layers){
  const pos=spec[l.id];
  l.visible=Boolean(pos);l.panel=null;
  if(pos)Object.assign(l,pos);
  if(l.type==='text'&&square&&pos)l.size=Math.round(l.size*.83);
  if(story&&pos){l.y=.10+l.y*.80;l.h*=.80;}
 }
 // Keep optional photo at the same editable bounds as the artwork.
 const a=layers.find(l=>l.id==='art'),photo=layers.find(l=>l.id==='photo');
 if(a.visible)Object.assign(photo,{x:a.x,y:a.y,w:a.w,h:a.h,fit:'cover',visible:false});
 return layers;
}
