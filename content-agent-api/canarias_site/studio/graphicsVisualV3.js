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

// Positions follow the approved original boards; all editorial values remain independent layers.
export const VISUAL_PALETTES={minimal:{paper:'#fff8eb',ink:'#092c43',accent:'#e5b343',card:'#edf4ef'},flat:{paper:'#fff7e7',ink:'#062f47',accent:'#ffbd22',card:'#d6eeeb'},vintage:{paper:'#f4dfbb',ink:'#572b2c',accent:'#b76439',card:'#ead1ae'},photo:{paper:'#f8f4eb',ink:'#082f49',accent:'#edb445',card:'#fffaf0'},watercolor:{paper:'#fffcf3',ink:'#164455',accent:'#efb840',card:'#ffffff'},data:{paper:'#fff9ef',ink:'#092f4c',accent:'#0e9fa8',card:'#dff1ed'},'ai-generic':{paper:'#e6f4f4',ink:'#063b57',accent:'#fac13d',card:'#ffffff'}};
const B=(x,y,w,h,size=36)=>({x,y,w,h,size});
const layouts={
 editorial:{title:B(.065,.14,.82,.22,95),detail:B(.07,.38,.76,.10,36),frame:B(0,.22,1,.78),island:B(.77,.03,.17,.14),source:B(.07,.91,.85,.035,22)},
 photo:{title:B(.10,.77,.80,.12,80),detail:B(.12,.89,.76,.055,28),art:B(.05,.13,.90,.63),photo:B(.05,.13,.9,.63),island:B(.76,.035,.16,.13),kicker:B(.10,.70,.70,.045,29)},
 poster:{kicker:B(.085,.15,.34,.055,33),title:B(.075,.225,.52,.19,80),island:B(.58,.14,.36,.28),date:B(.20,.46,.32,.055,29),place:B(.59,.46,.32,.055,29),detail:B(.22,.60,.66,.14,34),link:B(.28,.82,.55,.045,27)},
 invitation:{kicker:B(.10,.16,.44,.05,30),title:B(.10,.25,.78,.18,88),date:B(.17,.48,.66,.055,32),place:B(.17,.56,.66,.05,32),detail:B(.25,.65,.60,.13,32),island:B(.76,.05,.16,.13)},
 agenda:{title:B(.09,.15,.52,.13,75),detail:B(.18,.34,.70,.45,35),date:B(.09,.29,.80,.035,25),island:B(.64,.13,.27,.20)},
 triptych:{title:B(.08,.15,.60,.15,74),detail:B(.34,.36,.57,.40,36),art:B(.07,.36,.24,.42),island:B(.72,.12,.21,.17)},
 map:{title:B(.29,.145,.64,.12,90),island:B(.05,.12,.23,.22),map:B(.06,.34,.47,.40),detail:B(.59,.42,.33,.23,34),value:B(.13,.74,.50,.08,70),unit:B(.65,.77,.22,.035,28)},
 atlas:{title:B(.31,.14,.61,.12,92),map:B(.47,.32,.47,.42),island:B(.06,.15,.26,.23),detail:B(.08,.39,.34,.22,31),value:B(.14,.77,.48,.10,84),unit:B(.65,.80,.23,.04,30)},
 fact:{kicker:B(.10,.13,.80,.09,76),title:B(.15,.73,.70,.065,50),island:B(.27,.26,.46,.32),value:B(.12,.59,.76,.12,152),unit:B(.35,.85,.45,.04,28),detail:B(.16,.81,.68,.06,28)},
 vintage:{kicker:B(.12,.12,.72,.055,37),title:B(.22,.25,.64,.15,73),detail:B(.24,.43,.58,.13,35),value:B(.25,.60,.60,.11,102),unit:B(.25,.72,.60,.035,28),island:B(.77,.025,.13,.12)},
 weather:{kicker:B(.20,.115,.62,.06,58),title:B(.44,.20,.47,.065,41),island:B(.06,.23,.32,.32),value:B(.53,.29,.29,.11,119),unit:B(.80,.32,.15,.055,41),label2:B(.72,.43,.22,.035,24),value2:B(.73,.48,.19,.05,40),unit2:B(.74,.535,.18,.025,23),label3:B(.43,.43,.24,.035,24),value3:B(.44,.48,.20,.05,40),unit3:B(.44,.535,.20,.025,23),detail:B(.08,.585,.84,.05,27),chart:B(.10,.65,.80,.17),date:B(.10,.865,.43,.03,23),place:B(.55,.865,.38,.03,23),source:B(.10,.91,.82,.03,21)},
 metric:{title:B(.10,.18,.78,.11,77),value:B(.22,.33,.60,.13,127),unit:B(.68,.46,.24,.05,38),detail:B(.14,.53,.73,.09,33),island:B(.64,.65,.28,.22),label2:B(.13,.67,.40,.035,27),value2:B(.14,.72,.38,.055,43),unit2:B(.14,.78,.38,.03,25),label3:B(.13,.825,.43,.035,26),value3:B(.14,.86,.40,.04,34)},
 'map-metric':{kicker:B(.38,.095,.56,.055,37),title:B(.28,.18,.63,.12,86),island:B(.055,.15,.19,.18),map:B(.07,.36,.52,.35),value:B(.72,.36,.20,.085,86),unit:B(.72,.46,.19,.035,27),label2:B(.69,.53,.26,.04,25),value2:B(.72,.59,.21,.07,54),unit2:B(.72,.66,.21,.03,25),detail:B(.68,.75,.26,.10,26)},
 coast:{kicker:B(.42,.10,.53,.055,38),title:B(.28,.19,.65,.10,77),island:B(.06,.17,.17,.18),value:B(.12,.40,.22,.09,78),unit:B(.14,.50,.19,.04,29),label2:B(.40,.32,.27,.055,31),value2:B(.43,.41,.23,.075,58),unit2:B(.47,.50,.19,.035,29),label3:B(.72,.32,.22,.05,31),value3:B(.72,.41,.22,.075,58),unit3:B(.74,.50,.19,.035,29),map:B(.07,.61,.51,.24),detail:B(.11,.56,.63,.035,27)},
 chart:{title:B(.09,.15,.78,.11,72),value:B(.10,.35,.36,.11,110),unit:B(.11,.48,.32,.035,26),icon:B(.10,.27,.10,.08),chart:B(.53,.32,.40,.32),detail:B(.09,.80,.83,.06,28),island:B(.75,.72,.17,.14),label2:B(.11,.58,.32,.035,25),value2:B(.11,.63,.32,.045,30),label3:B(.53,.67,.37,.035,25),value3:B(.54,.72,.30,.045,30)},
 food:{title:B(.10,.14,.78,.11,87),detail:B(.12,.285,.72,.085,36),art:B(.04,.40,.92,.46),island:B(.80,.045,.13,.12)},
 travel:{title:B(.09,.15,.70,.14,84),detail:B(.12,.38,.48,.15,35),art:B(.05,.53,.66,.32),map:B(.74,.54,.21,.28),island:B(.77,.10,.17,.17)},
 festival:{title:B(.07,.25,.52,.18,86),detail:B(.08,.46,.40,.16,35),date:B(.10,.67,.44,.045,30),place:B(.10,.73,.44,.045,28),island:B(.76,.035,.16,.14)},
 calendar:{title:B(.09,.15,.80,.11,83),art:B(.03,.31,.94,.52),detail:B(.10,.85,.80,.055,33),island:B(.80,.035,.14,.13)},
 minimal:{title:B(.37,.28,.55,.20,85),detail:B(.39,.52,.50,.12,36),island:B(.77,.035,.16,.14)},
 watercolor:{title:B(.20,.24,.64,.16,99),detail:B(.25,.445,.55,.115,37),kicker:B(.31,.175,.44,.035,25),island:B(.77,.08,.13,.12)},
 split:{title:B(.09,.20,.61,.18,83),detail:B(.10,.41,.48,.13,37),island:B(.71,.035,.20,.19)},
 discover:{title:B(.24,.14,.64,.11,85),island:B(.07,.28,.40,.37),value:B(.55,.31,.37,.10,91),unit:B(.58,.43,.33,.035,28),detail:B(.54,.50,.37,.15,31)},
 island:{title:B(.12,.15,.76,.11,81),island:B(.08,.32,.48,.43),art:B(.65,.40,.28,.27),detail:B(.13,.80,.74,.09,34)},
};
export function visualLayers(t,fields={},format='ig',style=t.style){
 const overrides=t.id==='universal-flat'?{kicker:B(.53,.235,.40,.05,30),title:B(.51,.32,.43,.18,81),detail:B(.53,.53,.39,.11,35),island:B(.04,.17,.43,.48)}:{};const r={...layouts[t.composition],...overrides},p=VISUAL_PALETTES[style]||VISUAL_PALETTES.flat;
 const base={kicker:B(.08,.11,.73,.04,30),title:B(.09,.19,.80,.17,82),detail:B(.10,.43,.75,.13,36),value:B(.11,.56,.60,.10,112),unit:B(.73,.61,.20,.04,34),date:B(.10,.885,.38,.03,24),place:B(.52,.885,.39,.03,24),source:B(.10,.93,.80,.025,21),link:B(.10,.967,.80,.025,18),label2:B(.11,.68,.35,.035,26),value2:B(.12,.72,.34,.06,42),unit2:B(.12,.78,.34,.025,23),label3:B(.55,.68,.34,.035,26),value3:B(.56,.72,.33,.06,42),unit3:B(.56,.78,.33,.025,23),...r};
 const names={kicker:'Rótulo',title:'Título',detail:'Resumen / agenda',value:'Valor',unit:'Unidad',date:'Fecha / periodo',place:'Lugar / punto',source:'Fuente',link:'Enlace',label2:'Etiqueta · tarjeta 2',value2:'Valor · tarjeta 2',unit2:'Unidad · tarjeta 2',label3:'Etiqueta · tarjeta 3',value3:'Valor · tarjeta 3',unit3:'Unidad · tarjeta 3',art:'Ilustración',photo:'Fotografía',island:'Silueta original',decoration:'Decoración',map:'Mapa editable',chart:'Gráfico editable',frame:'Marco original',icon:'Icono original',icon2:'Icono · tarjeta 2',icon3:'Icono · tarjeta 3'};
 const textIds=['kicker','title','detail','value','unit','date','place','source','link','label2','value2','unit2','label3','value3','unit3'];
 const font=['vintage','data'].includes(style)?'Georgia':['photo','watercolor'].includes(style)?'CC Satisfy':'CC Archivo';
 const metric=['fact','weather','metric','map-metric','coast','chart','discover'].includes(t.composition)||t.id==='fact-vintage';
 const layers=textIds.map(id=>({id,type:'text',label:names[id],...base[id],text:String(fields[id]??''),font:['title','kicker','value','value2','value3'].includes(id)?font:'Arial',fontStyle:['vintage','data'].includes(style)&&['title','kicker'].includes(id)?'italic':'normal',weight:['title','kicker','value','value2','value3'].includes(id)?700:400,color:p.ink,align:t.composition==='fact'||['watercolor','invitation'].includes(t.composition)&&['title','detail'].includes(id)?'center':'left',visible:!['value','unit'].includes(id)||metric}));
 for(const l of layers){if(l.id.match(/^(label|value|unit)[23]$/))l.visible=['weather','metric','map-metric','coast','chart'].includes(t.composition);if(['source','link','date','place'].includes(l.id))l.font='Arial';}
 const imgDefaults={art:B(.08,.34,.84,.46),photo:B(.08,.34,.84,.46),island:B(.73,.04,.20,.17),decoration:B(0,.10,.20,.22),map:B(.08,.40,.50,.35),chart:B(.09,.52,.82,.30),frame:B(0,0,1,1),icon:B(.40,.30,.10,.10),icon2:B(.85,.435,.06,.055),icon3:B(.55,.435,.06,.055),...r};
 for(const id of ['art','photo','island','decoration','map','chart','frame','icon','icon2','icon3'])layers.push({id,type:id==='frame'?'frame':['map','chart'].includes(id)?id:'image',label:names[id],...imgDefaults[id],text:'',color:p.accent,font:'Arial',weight:400,visible:id==='frame'||id==='island'||id==='art'&&['food','calendar','photo','triptych','island'].includes(t.composition)||id==='map'&&['map','atlas','map-metric','coast','travel'].includes(t.composition)||id==='chart'&&['weather','chart'].includes(t.composition)||id.startsWith('icon')&&['weather','metric','map-metric','coast','chart'].includes(t.composition),fit:id==='frame'?'cover':'contain',opacity:1,rotation:0,chartType:'bar',data:fields[id]||null});
 if(t.id==='universal-ai-generic')for(const l of layers)if(['title','detail'].includes(l.id))l.panel='paper';
 if(t.id==='universal-flat')for(const l of layers){l.panel=null;if(l.id==='title')l.panel='paper';}
 if(t.composition==='poster'&&t.id!=='universal-flat'){layers.find(l=>l.id==='kicker').panel='gold';for(const id of ['date','place','detail'])layers.find(l=>l.id===id).panel='mint';}
 if(t.composition==='fact'){layers.find(l=>l.id==='title').panel='gold';layers.find(l=>l.id==='value').align='center';}
 if(['weather','metric','map-metric','coast','chart'].includes(t.composition)){for(const id of ['value','value2','value3']){const l=layers.find(l=>l.id===id);l.panel='mint';}for(const id of ['map','chart'])layers.find(l=>l.id===id).panel='paper';}
 // The landscape format is an explicit two-column reflow, keeping the complete art on the right.
 if(format==='fb'){for(const l of layers.filter(l=>l.type==='text')){l.size*=.68;l.x=.055;l.w=.42;l.y=({kicker:.16,title:.24,detail:.46,value:.64,unit:.70,date:.84,place:.89,source:.94,link:.975})[l.id]??.70;l.h=({kicker:.045,title:.19,detail:.16,value:.14,unit:.06})[l.id]??.035;if(l.id==='unit'){l.x=.35;l.w=.14;}if(l.id==='source'||l.id==='link'){l.w=.86;l.size=14;}if(l.id==='link'){l.y=.97;l.h=.025;}if(l.id.match(/[23]$/))l.visible=false;}
  for(const l of layers.filter(l=>l.type!=='text'))Object.assign(l,{x:.52,y:.10,w:.44,h:.78});Object.assign(layers.find(l=>l.id==='frame'),{x:.49,y:0,w:.51,h:1});Object.assign(layers.find(l=>l.id==='island'),{x:.73,y:.16,w:.20,h:.24});}
 for(const l of layers.filter(l=>l.id==='icon2'||l.id==='icon3'))if(['chart','map-metric'].includes(t.composition))l.visible=false;
 return applyPhotographyLayout(applyEditorialLayout(layers,t,format),t,format);
}


// Photography recipes: the source pixels are supplied by the editor, never baked into the template.
export const PHOTOGRAPHY_PACK = [
 {id:'cc-photo-full',label:'Full Photo · Horizonte',style:'photo',composition:'photo',art:'v2-art-costa-teide',photoSlots:1,photoBackground:'#102a32',photoOverlay:true},
 {id:'cc-photo-magazine',label:'Travel Magazine · Reportaje',style:'minimal',composition:'editorial',art:'v2-art-teide-editorial',photoSlots:1,photoBackground:'#f7f1e7'},
 {id:'cc-photo-postcard',label:'Vintage Postcard · Recuerdos',style:'vintage',composition:'vintage',art:'v2-art-vintage-paisaje',photoSlots:1,photoBackground:'#f0dfc0'},
 {id:'cc-photo-collage',label:'Photo Collage · Tres miradas',style:'flat',composition:'travel',art:'v2-art-mirador',photoSlots:3,photoBackground:'#fffdf8'},
 {id:'cc-photo-nature',label:'Nature Focus · Vida insular',style:'minimal',composition:'minimal',art:'v2-art-minimal-drago',photoSlots:1,photoBackground:'#e9eee2'},
 {id:'cc-photo-place',label:'Descubre este lugar · Guía',style:'data',composition:'travel',art:'v2-art-costa-teide',photoSlots:1,photoBackground:'#edf5f2'},
].map(t=>({...t,family:'photography',metaPanel:false,thumbnail:'photography/'+t.id+'.webp'}));

const phText=(x,y,w,h,size,font='Arial',color='#17333a',weight=400,align='left')=>b(x,y,w,h,size,{font,fontStyle:'normal',weight,color,align});
const phImg=(x,y,w,h)=>b(x,y,w,h,36,{fit:'cover',cropX:.5,cropY:.5});
const phFooter={date:phText(.065,.914,.36,.027,23),place:phText(.52,.914,.415,.027,23,'Arial','#17333a',400,'right'),source:phText(.065,.947,.60,.023,19),link:phText(.64,.947,.295,.023,19,'Arial','#17333a',400,'right')};
const phPortrait={
 'cc-photo-full':{photo:phImg(0,0,1,1),kicker:phText(.065,.62,.87,.038,30,'Arial','#fff4d8',700),title:phText(.065,.675,.87,.155,104,'CC Archivo','#ffffff',400),detail:phText(.07,.84,.86,.065,35,'Arial','#ffffff'),place:phText(.07,.93,.48,.03,24,'Arial','#ffffff'),date:phText(.55,.93,.38,.03,24,'Arial','#fff4d8',400,'right'),source:phText(.07,.965,.52,.025,19,'Arial','#ffffff'),link:phText(.60,.965,.33,.025,19,'Arial','#ffffff',400,'right')},
 'cc-photo-magazine':{kicker:phText(.065,.13,.87,.035,26,'Arial','#a05237',700),title:phText(.06,.18,.88,.17,100,'Georgia','#17333a',700),photo:phImg(.065,.375,.87,.40),detail:phText(.065,.795,.87,.10,35,'Georgia'),...phFooter},
 'cc-photo-postcard':{kicker:phText(.10,.145,.80,.04,26,'Arial','#9a4f38',700,'center'),photo:phImg(.085,.205,.83,.43),title:phText(.09,.66,.82,.13,90,'CC Satisfy','#7e392c',400,'center'),detail:phText(.13,.80,.74,.075,33,'Georgia','#7e392c',400,'center'),...phFooter},
 'cc-photo-collage':{kicker:phText(.065,.13,.87,.035,27,'Arial','#087c77',700),title:phText(.065,.18,.87,.12,78,'CC Archivo'),photo:phImg(.065,.32,.52,.45),photo2:phImg(.60,.32,.335,.217),photo3:phImg(.60,.552,.335,.218),detail:phText(.065,.79,.87,.10,34,'Arial'),...phFooter},
 'cc-photo-nature':{photo:phImg(.065,.17,.48,.68),kicker:phText(.575,.21,.36,.05,25,'Arial','#55734e',700),title:phText(.575,.30,.36,.19,80,'Georgia','#254635',700),detail:phText(.575,.53,.36,.25,34,'Arial','#254635'),...phFooter},
 'cc-photo-place':{kicker:phText(.065,.13,.87,.034,26,'Arial','#087c77',700),photo:phImg(.065,.18,.87,.39),title:phText(.065,.595,.87,.10,68,'CC Archivo','#133c46'),detail:phText(.065,.71,.87,.13,33,'Arial','#133c46'),...phFooter},
};
const phWide={
 'cc-photo-full':{photo:phImg(0,0,1,1),kicker:phText(.065,.35,.60,.055,24,'Arial','#fff4d8',700),title:phText(.065,.43,.70,.29,75,'CC Archivo','#ffffff'),detail:phText(.065,.74,.72,.10,26,'Arial','#ffffff'),place:phText(.065,.90,.38,.045,20,'Arial','#ffffff'),date:phText(.52,.90,.415,.045,20,'Arial','#ffffff',400,'right'),source:phText(.065,.955,.55,.033,15,'Arial','#ffffff'),link:phText(.64,.955,.295,.033,15,'Arial','#ffffff',400,'right')},
 'cc-photo-magazine':{kicker:phText(.065,.19,.40,.05,23,'Arial','#a05237',700),title:phText(.065,.28,.40,.33,68,'Georgia','#17333a',700),detail:phText(.065,.64,.40,.17,26,'Georgia'),photo:phImg(.49,.16,.445,.69)},
 'cc-photo-postcard':{photo:phImg(.065,.20,.49,.63),kicker:phText(.59,.22,.345,.06,22,'Arial','#9a4f38',700),title:phText(.59,.31,.345,.28,60,'CC Satisfy','#7e392c'),detail:phText(.59,.63,.345,.17,25,'Georgia','#7e392c')},
 'cc-photo-collage':{kicker:phText(.065,.18,.35,.05,22,'Arial','#087c77',700),title:phText(.065,.27,.35,.30,58,'CC Archivo'),detail:phText(.065,.60,.35,.20,25,'Arial'),photo:phImg(.44,.16,.30,.69),photo2:phImg(.755,.16,.18,.335),photo3:phImg(.755,.515,.18,.335)},
 'cc-photo-nature':{photo:phImg(.065,.18,.42,.67),kicker:phText(.52,.20,.415,.06,24,'Arial','#55734e',700),title:phText(.52,.29,.415,.28,70,'Georgia','#254635',700),detail:phText(.52,.60,.415,.20,26,'Arial','#254635')},
 'cc-photo-place':{photo:phImg(.065,.18,.49,.67),kicker:phText(.59,.19,.345,.05,22,'Arial','#087c77',700),title:phText(.59,.27,.345,.25,52,'CC Archivo','#133c46'),detail:phText(.59,.56,.345,.24,25,'Arial','#133c46')},
};
export function applyPhotographyLayout(layers,t,format){
 if(!t.photoSlots)return layers;
 const wide=format==='fb',square=format==='wa',story=format==='story';
 const spec=wide?{date:phText(.065,.89,.38,.038,18),place:phText(.52,.89,.415,.038,18,'Arial','#17333a',400,'right'),source:phText(.065,.945,.55,.035,15),link:phText(.64,.945,.295,.035,15,'Arial','#17333a',400,'right'),...phWide[t.id]}:phPortrait[t.id];
 const photo=layers.find(l=>l.id==='photo');
 for(let i=2;i<=t.photoSlots;i++)layers.push({...photo,id:'photo'+i,label:'Fotografía '+i});
 for(const l of layers){
  const pos=spec[l.id];l.visible=Boolean(pos);l.panel=null;
  if(pos)Object.assign(l,pos);
  if(square&&pos&&l.type==='text')l.size=Math.round(l.size*.82);
  if(story&&pos&&!(t.photoOverlay&&l.id==='photo')){l.y=.07+l.y*.88;l.h*=.88;}
 }
 return layers;
}
