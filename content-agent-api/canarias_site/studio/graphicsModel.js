// Pure adapters. No fetching, imputation, unit conversion or cross-point averaging.
export const FORMATS = {ig:[1080,1350],fb:[1200,630],wa:[1080,1080],story:[1080,1920]};
export const ISLANDS = ['tenerife','gran-canaria','lanzarote','fuerteventura','la-palma','la-gomera','el-hierro','la-graciosa'];
export const TOPICS = {news:'Noticias',events:'Eventos',places:'Lugares',routes:'Rutas',agenda:'Agenda semanal',weather:'Meteorología',calima:'Calima',seismic:'Actividad sísmica',observatorio:'Observatorio de Datos'};
export const STATISTICS = {population:'Población',energy_mix:'Energía · mix',energy_demand:'Demanda eléctrica',fire_total:'Incendios',fire_islands:'Incendios por isla',water_capture:'Captación de agua',water_cycle:'Ciclo del agua',recent_energy:'Generación eléctrica reciente',reservoirs:'Embalses'};
export const plain = v => typeof v==='string' ? v.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim() : '';
export const numericTopic = topic => ['weather','calima','seismic','observatorio'].includes(topic);
export function sourceSpec(topic, month) {
    if(topic==='news')return {kind:'news',resource:'news'};
    if(['events','agenda'].includes(topic))return {kind:'calendar',resource:month};
    if(['places','routes'].includes(topic))return {kind:'explore',resource:topic==='routes'?'routes':'places'};
    return null;
}
export function contentLayers(record) {
    const p=record.draft||record.published||{},id=record.identity||{};
    return {title:plain(p.title||p.name),detail:plain(p.summary||p.short_description||p.description||p.detailed_description).slice(0,600),
        date:plain(p.start_date||p.event_date||p.published_at),place:plain(p.location_name||p.municipality||p.location||id.island),
        photo:plain(p.image_url||p.photo_url),map:recordMap(p),source:plain(p.source_name||p.source||p.image_credit),link:plain(p.url||p.source_url||p.website),identity:id};
}
export function recordMap(p){
 const lat=p.latitude??p.lat,lon=p.longitude??p.lon??p.lng;if(typeof lat==='number'&&typeof lon==='number'&&Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180)return {type:'FeatureCollection',features:[{type:'Feature',properties:{name:plain(p.name||p.title)},geometry:{type:'Point',coordinates:[lon,lat]}}]};return null;
}
export function agendaLayers(records,start) {
    const end=new Date(start+'T00:00:00Z');end.setUTCDate(end.getUTCDate()+6);
    const through=end.toISOString().slice(0,10),seen=new Set();
    const events=records.filter(r=>{
        const p=r.draft||r.published||{},a=String(p.start_date||p.start_at||'').slice(0,10),b=String(p.end_date||p.end_at||a).slice(0,10),key=r.identity?.record_key||p.id||[p.title,a].join('|');
        if(!a||a>through||b<start||seen.has(key))return false;seen.add(key);return true;
    }).sort((a,b)=>String((a.draft||a.published).start_date||'').localeCompare(String((b.draft||b.published).start_date||'')));
    const lines=events.map(r=>{const p=contentLayers(r);return [p.date,p.title,p.place].filter(Boolean).join(' · ');});
    return {title:'Agenda semanal',detail:lines.slice(0,7).join('\n'),date:start+' – '+through,place:'',
        source:[...new Set(events.map(r=>contentLayers(r).source).filter(Boolean))].join(' · '),count:events.length};
}
const finite = n => typeof n==='number' && Number.isFinite(n);
export function dimensionDescription(d) {
    const labels={SEXO:{F:'Mujeres',M:'Hombres'},TERRITORIO:{ES70:'Canarias',ES709:'Tenerife',ES705:'Gran Canaria',ES708:'Lanzarote',ES704:'Fuerteventura',ES707:'La Palma',ES706:'La Gomera',ES703:'El Hierro'}};
    return Object.entries(d).filter(([k,v])=>v!=='_T'&&!['TERRITORIO','MEDIDAS','LUGAR_RESIDENCIA'].includes(k)).map(([k,v])=>{
        if(labels[k]?.[v])return labels[k][v];
        if(k==='EDAD'){const m=/^Y(\d+)T(\d+)$/.exec(v);if(m)return m[1]+'–'+m[2]+' años';const older=/^Y_GE(\d+)$/.exec(v);if(older)return older[1]+' años o más';}
        return k.toLowerCase().replaceAll('_',' ')+': '+v;
    }).join(' · ');
}
export function productChoices(envelope,topic) {
    const d=envelope.data||{},rows=d.items||d.rows||[],out=[];
    const metrics=topic==='weather'?[['temperature','Temperatura','°C'],['humidity','Humedad','%'],['wind_speed','Viento','km/h'],['precipitation','Precipitación','mm']]:topic==='calima'?[['pm10','PM10','µg/m³'],['pm25','PM2.5','µg/m³'],['dust','Polvo','µg/m³']]:topic==='seismic'?[['magnitude','Magnitud',''],['depth_km','Profundidad','km']]:[['value',plain(d.dataset||d.key)||'Valor','']];
    for (const [i,row] of rows.entries())for(const [field,label,unit] of metrics){
        const value=row[field];if(!finite(value))continue;
        const place=plain(row.name||row.location||row.island||row.geo||row.territory||row.territory_code||(topic==='observatorio'?'':envelope.scope?.island)),date=plain(row.observed_at||row.occurred_at||row.period||d.updated_at),source=plain(row.source||d.source||d.source_url),kind=plain(row.source_type||row.canonical_data_kind||row.data_kind),quality=plain(row.quality_note)|| (d.quality_notes||d.warnings||[]).filter(v=>typeof v==='string').join(' · ');
        // A metric is individually selected with its exact point/time/definition.
        const definition=plain(row.label||row.measure||row.indicator||row.series_name)||label;
        const dimensions=dimensionDescription(row.dimensions||{}); 
        const secondary=metrics.filter(([f])=>f!==field&&finite(row[f])).slice(0,2);const extra={};secondary.forEach(([f,label,u],j)=>Object.assign(extra,{['label'+(j+2)]:label,['value'+(j+2)]:String(row[f]),['unit'+(j+2)]:u}));if(topic==='observatorio')Object.assign(extra,{label2:'Periodo',value2:date,unit2:'',label3:'Territorio',value3:place,unit3:''});
        if(topic==='weather'&&field==='temperature'){const f=row.forecast_context||{};extra.chart=[{label:'Actual',value},...(finite(f.temperature_min)?[{label:'Mín. modelo',value:f.temperature_min}]:[]),...(finite(f.temperature_max)?[{label:'Máx. modelo',value:f.temperature_max}]:[])];}
        out.push({...extra,id:i+':'+field,title:definition,value:String(value),unit:plain(row.unit)||unit,date,place,source,
            detail:[kind.startsWith('model')?'Modelo meteorológico':kind==='official_statistic'?'Estadística oficial':kind==='observation'?'Observación':kind,dimensions].filter(Boolean).join(' · '),field,
            label:[place,definition,String(value)+(row.unit||unit?' '+(row.unit||unit):''),date,dimensions].filter(Boolean).join(' · '),
            map:recordMap(row),provenance:{product_id:row.product_id||d.product_id,release_id:row.release_id,identity:row.identity,point_id:row.point_id,source_type:kind,quality_notes:quality}});
    }
    return out;
}
export function makeLayers(fields={}) {
    return [
        {id:'title',label:'Título',text:fields.title||'',x:.065,y:.15,w:.87,size:66,color:'#103e56',weight:700},
        {id:'detail',label:'Resumen / agenda',text:fields.detail||'',x:.065,y:.32,w:.87,size:30,color:'#244d62',weight:400},
        {id:'value',label:'Valor',text:fields.value||'',x:.065,y:.45,w:.60,size:106,color:'#103e56',weight:700},
        {id:'unit',label:'Unidad',text:fields.unit||'',x:.69,y:.49,w:.24,size:35,color:'#103e56',weight:600},
        {id:'date',label:'Fecha / periodo',text:fields.date||'',x:.065,y:.81,w:.87,size:25,color:'#244d62',weight:600},
        {id:'place',label:'Lugar / punto',text:fields.place||'',x:.065,y:.855,w:.87,size:25,color:'#244d62',weight:600},
        {id:'source',label:'Fuente',text:fields.source||'',x:.065,y:.90,w:.87,size:19,color:'#244d62',weight:400},
    ].map(l=>({...l,visible:true}));
}
export function exportReady(layers,topic) {
    const text=id=>{const l=layers.find(l=>l.id===id);return l?.visible?l.text.trim():'';};
    if(!text('title'))return 'Escribe un título.';
    if(numericTopic(topic)&&(!text('value')||!text('date')||!text('source')))return 'Completa valor, fecha y fuente con datos reales antes de exportar.';
    return '';
}
