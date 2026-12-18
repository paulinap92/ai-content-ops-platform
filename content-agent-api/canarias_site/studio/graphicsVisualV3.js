import {applyEditorialLayout} from './graphicsEditorialPack.js';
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
 return applyEditorialLayout(layers,t,format);
}

