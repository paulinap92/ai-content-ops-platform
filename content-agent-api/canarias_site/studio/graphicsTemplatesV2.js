// Composition recipes reference original artwork. No replacement SVGs or generated decorations.
export const STYLES={minimal:'Minimal',flat:'Flat',vintage:'Vintage',photo:'Photo',watercolor:'Watercolor',data:'Data','ai-generic':'AI Generic'};
export const FAMILIES={news:'Noticias',events:'Eventos',agenda:'Agenda',plans:'Planes',maps:'Mapas flat','color-maps':'Mapas coloridos',facts:'¿Sabías que? flat','vintage-facts':'¿Sabías que? vintage',weather:'Meteorología',environment:'Calima · sismicidad · mar',observatorio:'Observatorio',food:'Gastronomía',tourism:'Playas · piscinas · rutas · miradores',seasonal:'Fiestas · Carnaval · Navidad',monthly:'Meses',universal:'Universales',discover:'Descubre la isla',symbols:'Siluetas y símbolos'};
const t=(id,label,family,composition,style,art,extra={})=>({id,label,family,composition,style,art,...extra});
export const TEMPLATES=[
 t('news-editorial','Noticias · paisaje editorial','news','editorial','photo','v2-art-teide-editorial'),
 t('news-photo','Noticias · foto y titular','news','photo','photo','v2-art-costa-teide'),
 t('event-island','Evento · cartel insular','events','poster','flat','v2-art-romeria'),
 t('event-minimal','Evento · invitación minimal','events','invitation','minimal','v2-simbolos-palmera'),
 t('agenda-week','Agenda · siete días','agenda','agenda','flat','v2-art-romeria'),
 t('weekend-plans','Planes · tres propuestas','plans','triptych','flat','v2-art-mirador'),
 t('map-flat','Mapa · guía de puntos','maps','map','minimal','v2-art-mirador'),
 t('map-color','Mapa · atlas de la isla','color-maps','atlas','flat','v2-art-playa-dorada'),
 t('fact-flat','¿Sabías que? · cifra insular','facts','fact','flat','v2-simbolos-teide'),
 t('fact-vintage','¿Sabías que? · postal vintage','vintage-facts','vintage','vintage','v2-art-vintage-paisaje'),
 t('weather-card','Meteorología · punto y hora','weather','weather','data','v2-art-costa-teide'),
 t('weather-landscape','Meteorología · paisaje y dato','weather','metric','flat','v2-art-playa-volcanica'),
 t('calima-card','Calima · calidad del aire','environment','metric','minimal','v2-simbolos-teide'),
 t('seismic-card','Sismicidad · mapa y magnitud','environment','map-metric','data','v2-art-teide-editorial'),
 t('marine-card','Estado del mar · costa','environment','coast','flat','v2-art-oleaje'),
 t('observatorio-chart','Observatorio · gráfico y fuente','observatorio','chart','data','v2-simbolos-drago'),
 t('observatorio-number','Observatorio · cifra destacada','observatorio','fact','data','v2-simbolos-laurisilva'),
 t('gastronomy','Gastronomía · sabores de las islas','food','food','flat','v2-art-papas-mojo',{decoration:'v2-art-mojos'}),
 t('tourism-guide','Guía · paisaje y recorrido','tourism','travel','flat','v2-art-senderismo'),
 t('seasonal-festival','Fiestas · cartel de temporada','seasonal','festival','flat','v2-art-carnaval-mascara'),
 t('month-editorial','Mes · ilustración del calendario','monthly','calendar','watercolor','v2-meses-01-enero'),
 t('universal-minimal','Universal · Minimal','universal','minimal','minimal','v2-art-minimal-drago'),
 t('universal-flat','Universal · Flat','universal','poster','flat','v2-art-costa-teide'),
 t('universal-vintage','Universal · Vintage','universal','vintage','vintage','v2-art-vintage-paisaje',{decoration:'v2-art-vintage-balcon'}),
 t('universal-photo','Universal · Photo','universal','photo','photo','v2-art-costa-teide'),
 t('universal-watercolor','Universal · Watercolor','universal','watercolor','watercolor','v2-art-acuarela-costa',{decoration:'v2-art-acuarela-flores'}),
 t('universal-data','Universal · Data','universal','chart','data','v2-simbolos-drago'),
 t('universal-ai-generic','Universal · AI Generic (ilustración existente)','universal','split','ai-generic','v2-art-playa-dorada'),
 t('discover-island','Descubre la isla · ficha editorial','discover','discover','flat','v2-art-mirador'),
 t('island-symbol','Isla y símbolo · colección original','symbols','island','minimal','v2-simbolos-teide'),
];
export const metricTemplate=t=>['facts','vintage-facts','weather','environment','observatorio'].includes(t.family)||t.id==='universal-data';
const B=(x,y,w,h,size=30)=>({x,y,w,h,size});
const recipes={
 editorial:{title:B(.065,.13,.87,.16,68),detail:B(.065,.31,.87,.12),art:B(0,.46,1,.35),island:B(.74,.02,.17,.10),date:B(.065,.83,.44,.035,24)},
 photo:{photo:B(0,0,1,.61),art:B(0,0,1,.61),kicker:B(.07,.65,.85,.035,23),title:B(.07,.70,.85,.12,59),detail:B(.07,.835,.85,.06,26),island:B(.78,.02,.15,.13)},
 poster:{kicker:B(.07,.13,.65,.04,24),title:B(.07,.195,.64,.17,65),island:B(.72,.15,.22,.20),date:B(.07,.39,.39,.055,28),place:B(.52,.39,.41,.055,28),detail:B(.07,.48,.86,.12),art:B(0,.64,1,.23)},
 invitation:{title:B(.12,.22,.76,.17,64),date:B(.12,.43,.76,.05,30),place:B(.12,.51,.76,.05,28),detail:B(.12,.59,.60,.14),art:B(.72,.67,.23,.17),island:B(.77,.03,.13,.12)},
 agenda:{title:B(.065,.135,.65,.09,57),detail:B(.17,.28,.75,.49,29),art:B(.68,.77,.30,.15),island:B(.73,.12,.19,.14),date:B(.065,.23,.65,.04,24)},
 triptych:{title:B(.065,.13,.65,.13,60),detail:B(.065,.31,.55,.42,32),art:B(.65,.32,.30,.43),decoration:B(.62,.70,.29,.16),island:B(.77,.13,.17,.15)},
 map:{title:B(.065,.13,.87,.12,62),map:B(.065,.29,.56,.47),art:B(.065,.29,.56,.47),detail:B(.66,.32,.28,.35,27),island:B(.70,.65,.24,.17),place:B(.065,.79,.87,.045,27)},
 atlas:{title:B(.065,.13,.87,.10,60),map:B(.065,.27,.87,.41),art:B(.065,.27,.87,.41),detail:B(.065,.73,.60,.10,27),island:B(.72,.72,.23,.16)},
 fact:{title:B(.065,.13,.87,.12,58),island:B(.31,.27,.38,.22),value:B(.065,.52,.67,.11,108),unit:B(.73,.55,.21,.07,36),detail:B(.10,.67,.80,.10),art:B(0,.80,1,.09)},
 vintage:{title:B(.25,.17,.66,.15,65),detail:B(.23,.36,.60,.13,30),value:B(.25,.51,.62,.10,80),unit:B(.25,.62,.62,.035,28),island:B(.73,.02,.16,.12),art:B(0,.71,1,.18),decoration:B(0,.12,.20,.63)},
 weather:{title:B(.065,.13,.63,.11,57),island:B(.73,.12,.22,.19),value:B(.065,.32,.57,.13,104),unit:B(.63,.35,.30,.07,48),detail:B(.065,.49,.87,.10,30),chart:B(.065,.63,.87,.18),art:B(0,.81,1,.08)},
 metric:{title:B(.065,.13,.87,.13,60),value:B(.065,.30,.60,.12,102),unit:B(.70,.34,.23,.07,38),detail:B(.065,.46,.87,.11),art:B(.065,.61,.62,.25),island:B(.72,.64,.22,.19)},
 'map-metric':{title:B(.065,.13,.87,.11,58),map:B(.065,.29,.53,.42),art:B(.065,.29,.53,.42),value:B(.64,.31,.30,.12,84),unit:B(.64,.46,.30,.05,29),detail:B(.64,.56,.30,.18,25),island:B(.065,.75,.27,.13)},
 coast:{title:B(.065,.13,.87,.12,60),art:B(0,.28,1,.30),value:B(.065,.63,.60,.12,100),unit:B(.68,.67,.25,.06,38),detail:B(.065,.77,.87,.07,26),island:B(.75,.02,.17,.10)},
 chart:{title:B(.065,.13,.87,.11,58),value:B(.065,.27,.67,.10,86),unit:B(.74,.30,.19,.045,31),chart:B(.08,.42,.84,.30),detail:B(.065,.75,.68,.09,27),island:B(.78,.76,.16,.10),art:B(.79,.76,.14,.10)},
 food:{title:B(.065,.14,.78,.13,66),art:B(.03,.31,.75,.35),detail:B(.065,.70,.64,.13,29),decoration:B(.73,.65,.23,.18),island:B(.78,.05,.16,.12)},
 travel:{title:B(.065,.13,.70,.13,62),art:B(0,.29,1,.33),map:B(.065,.66,.31,.19),detail:B(.42,.66,.51,.18,29),island:B(.79,.13,.15,.13)},
 festival:{art:B(0,.09,1,.52),title:B(.07,.65,.86,.11,62),detail:B(.07,.79,.86,.06,27),island:B(.78,.02,.16,.12)},
 calendar:{title:B(.065,.13,.87,.11,62),art:B(.065,.28,.87,.43),detail:B(.065,.75,.87,.09,29),island:B(.78,.02,.16,.10)},
 minimal:{title:B(.36,.29,.57,.19,65),detail:B(.36,.51,.57,.12,29),art:B(.03,.23,.28,.53),island:B(.78,.03,.15,.12)},
 watercolor:{kicker:B(.25,.09,.55,.035,23),title:B(.16,.25,.70,.13,66),detail:B(.16,.40,.68,.12,30),art:B(0,.57,1,.32),decoration:B(0,.09,.14,.12),island:B(.78,.03,.16,.12)},
 split:{art:B(.48,.12,.52,.70),title:B(.065,.24,.37,.22,57),detail:B(.065,.53,.37,.18,29),island:B(.065,.73,.24,.13)},
 discover:{title:B(.065,.13,.65,.11,59),island:B(.065,.28,.38,.30),value:B(.51,.28,.43,.10,79),unit:B(.51,.40,.43,.045,29),detail:B(.51,.50,.43,.15,27),art:B(0,.69,1,.19)},
 island:{title:B(.065,.14,.87,.12,60),island:B(.065,.31,.50,.43),art:B(.64,.41,.28,.23),detail:B(.065,.78,.87,.07,28)},
};
export function templateLayers(template,fields={},format='ig',style=template.style){
 const r=recipes[template.composition];if(!r)throw Error('Unknown composition');const wide=format==='fb';
 const base={kicker:B(.065,.09,.75,.035,23),title:B(.065,.13,.87,.12,60),detail:B(.065,.40,.87,.13),value:B(.065,.52,.65,.10,90),unit:B(.72,.55,.22,.05,32),date:B(.065,.855,.42,.03,22),place:B(.51,.855,.43,.03,22),source:B(.065,.90,.87,.025,17),link:B(.065,.94,.87,.025,16),...r};
 const labels={kicker:'Rótulo',title:'Título',detail:'Resumen / agenda',value:'Valor',unit:'Unidad',date:'Fecha / periodo',place:'Lugar / punto',source:'Fuente',link:'Enlace',art:'Ilustración',photo:'Fotografía',island:'Silueta original',decoration:'Decoración',map:'Mapa editable',chart:'Gráfico editable'};
 const font=['vintage','watercolor'].includes(style)?'Georgia':'Arial';
 const texts=['kicker','title','detail','value','unit','date','place','source','link'].map(id=>({id,type:'text',label:labels[id],text:String(fields[id]??''),...base[id],size:base[id].size*(wide?.68:1),color:'#103e56',weight:['title','value','kicker'].includes(id)?700:400,font,visible:!['value','unit'].includes(id)||Boolean(r[id])||metricTemplate(template)}));
 if(wide){for(const l of texts){if(['title','detail','value','unit','kicker'].includes(l.id)){l.x=.055;l.w=l.id==='unit'?.15:.43;}l.y=({kicker:.13,title:.20,detail:.43,value:.62,unit:.66,date:.79,place:.84,source:.90,link:.95})[l.id];l.h=({title:.19,detail:.16,value:.14,kicker:.035,unit:.07})[l.id]||.035;if(l.id==='unit'){l.x=.35;l.w=.14;}if(['source','link'].includes(l.id)){l.w=.85;l.size=Math.min(l.size,14);}}
  base.art=B(.54,.18,.41,.61);base.photo=base.art;base.island=B(.81,.02,.13,.14);base.decoration=B(.80,.68,.16,.16);
  if(['map','map-metric','atlas','chart','travel','weather','discover'].includes(template.composition)){base.map=B(.54,.20,.41,.57);base.chart=B(.54,.22,.40,.52);}}
 const images=['art','photo','island','decoration','map','chart'].map(id=>({id,type:['map','chart'].includes(id)?id:'image',label:labels[id],...(base[id]||B(.65,.65,.26,.18)),size:30,color:'#197a99',text:'',visible:id==='art'||id==='island'||Boolean(r[id]),fit:id==='art'&&!['food','minimal','island','chart','fact','metric'].includes(template.composition)?'cover':'contain',opacity:1,rotation:0}));
 return [...texts,...images];
}
export function validateChart(text){
 let rows;try{rows=JSON.parse(text);}catch{throw Error('Gráfico: introduce un array JSON de {label, value}.');}
 if(!Array.isArray(rows)||rows.length>32||rows.some(r=>!r||typeof r.label!=='string'||r.label.length>120||typeof r.value!=='number'||!Number.isFinite(r.value)))throw Error('Gráfico: máximo 32 valores numéricos finitos con etiqueta.');return rows;
}
export function validateMap(text){
 let g;try{g=JSON.parse(text);}catch{throw Error('Mapa: introduce GeoJSON.');}
 if(g?.type!=='FeatureCollection'||!Array.isArray(g.features)||g.features.length>64)throw Error('Mapa: FeatureCollection, máximo 64 elementos.');let n=0;
 function position(p){if(!Array.isArray(p)||p.length<2||p.length>3||p.some(v=>typeof v!=='number'||!Number.isFinite(v))||Math.abs(p[0])>180||Math.abs(p[1])>90)throw Error('Mapa: coordenadas inválidas.');if(++n>2048)throw Error('Mapa: máximo 2048 coordenadas.');}
 for(const f of g.features){const m=f.geometry;if(!m||!['Point','LineString','Polygon'].includes(m.type))throw Error('Mapa: Point, LineString o Polygon.');if(m.type==='Point')position(m.coordinates);else if(m.type==='LineString'){if(!Array.isArray(m.coordinates)||m.coordinates.length<2)throw Error('Ruta incompleta.');m.coordinates.forEach(position);}else{if(!Array.isArray(m.coordinates)||!m.coordinates.length)throw Error('Polígono vacío.');for(const ring of m.coordinates){if(!Array.isArray(ring)||ring.length<4||JSON.stringify(ring[0])!==JSON.stringify(ring.at(-1)))throw Error('Anillo abierto.');ring.forEach(position);}}}return g;
}
