import {EDITORIAL_PACK,PHOTOGRAPHY_PACK} from './graphicsVisualV3.js';
// Composition recipes reference original artwork. No replacement SVGs or generated decorations.
export const STYLES={minimal:'Minimal',flat:'Flat',vintage:'Vintage',photo:'Photo',watercolor:'Watercolor',data:'Data','ai-generic':'AI Generic'};
export const FAMILIES={news:'Noticias',events:'Eventos',agenda:'Agenda',plans:'Planes',maps:'Mapas flat','color-maps':'Mapas coloridos',facts:'¿Sabías que? flat','vintage-facts':'¿Sabías que? vintage',weather:'Meteorología',environment:'Calima · sismicidad · mar',observatorio:'Observatorio',food:'Gastronomía',tourism:'Playas · piscinas · rutas · miradores',seasonal:'Fiestas · Carnaval · Navidad',monthly:'Meses',universal:'Universales',discover:'Descubre la isla',symbols:'Siluetas y símbolos',photography:'Photography · Tus fotos'};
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
 ...EDITORIAL_PACK,
 ...PHOTOGRAPHY_PACK,
];
export const metricTemplate=t=>['facts','vintage-facts','weather','environment','observatorio'].includes(t.family)||t.id==='universal-data';
export {visualLayers as templateLayers} from './graphicsVisualV3.js';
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

