import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
import {productChoices} from '../canarias_site/studio/graphicsModel.js';
import {TEMPLATES,metricTemplate} from '../canarias_site/studio/graphicsTemplatesV2.js';
import {chromium} from 'playwright';

const assets=fileURLToPath(new URL('../canarias_site/studio/',import.meta.url));
const output=resolve(process.env.CC_GRAPHICS_V2_QA_OUTPUT||'test-results/graphics-v2');await mkdir(output,{recursive:true});
const catalog=JSON.parse(await readFile(resolve(assets,'graphics/catalog.json'))),recorded=JSON.parse(await readFile(new URL('./fixtures/graphics-recorded.json',import.meta.url)));
const requests=[],writes=[],errors=[];let failProduct=false,slow=false;
const identity={kind:'explore',island:'tenerife',resource:'places',record_key:'known-place'};
const content={identity,draft:{name:'Teide',title:'Teide',short_description:'Paisaje volcánico de Tenerife.',start_date:'2026-12-03',latitude:28.27,longitude:-16.64,source_name:'CanariasCerca'},status:'published'};
const settings={id:'settings',identity:{kind:'settings',island:'global',resource:'site',record_key:'site'},draft:{global:{sections:{},features:{},copy:{}},islands:{}},version:1};
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost'),p=u.pathname;requests.push(p);const json=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
 if(p==='/site/'||p.startsWith('/site/assets/')){const name=p==='/site/'?'index.html':decodeURIComponent(p.slice(13));const path=resolve(assets,name);if(!path.startsWith(assets))return json({},404);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'})[extname(name)]||'application/octet-stream');res.end(await readFile(path));return;}
 if(p==='/site/api/graphics/catalog')return json(catalog);
 if(p==='/site/api/graphics/product'){if(slow)await new Promise(r=>setTimeout(r,150));if(failProduct)return json({detail:'Producto canónico no disponible'},503);return json(recorded[u.searchParams.get('resource')]);}
 if(p==='/site/api/options')return json({islands:['tenerife'],sections:{explore:'Explore',guide:'Guía',live:'Live',calendar:'Calendario',news:'Noticias',datos:'Datos'},features:{explore:['places','routes'],guide:['history'],live:['weather'],datos:['climate']},copy_defaults:{'home.title':'Home','home.description':'Description'},media_upload_enabled:true});
 if(p==='/site/api/records')return json(u.searchParams.get('kind')==='settings'?{items:[settings],count:1}:{items:[content],count:1});
 if(p==='/site/api/site-manifest')return json({origin:'https://www.canariascerca.es',generated_from:'js/core/routes.js',routes:[{path:'/',island:null,section:null,resource:null,title:'Inicio',mode:'presentation'}]});
 if(p==='/site/api/coverage')return json({guide:{},islands:['tenerife'],explore:{},calendar:[],live:[],climate:[],statistics:[],notes:'Offline QA'});
 if(req.method!=='GET'){let raw='';for await(const chunk of req)raw+=chunk;writes.push({path:p,body:JSON.parse(raw)});if(p==='/site/api/media')return json({url:'https://example.test/qa.png'});if(p==='/api/studio/social/drafts')return json({id:'draft-qa',status:'draft'},201);}
 if(p==='/health/ready')return json({status:'ok'});if(p==='/site/api/media')return json({items:[],upload_enabled:true});
 return json({});
 }catch(e){res.writeHead(500);res.end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({...(process.env.CC_TEST_CHROMIUM?{executablePath:process.env.CC_TEST_CHROMIUM}:{}),args:['--no-sandbox']}),page=await browser.newPage({viewport:{width:1500,height:1000}});page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
await page.route('https://**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Offline site preview</title>'}));
const byLabel=name=>page.getByLabel(name,{exact:true});
const status=()=>page.locator('.graphics-status');
const chooseLayer=async(id,value)=>{await byLabel('Warstwa tekstowa').selectOption(id);await byLabel('Tekst warstwy').fill(value);};
const exportPNG=async name=>{const wait=page.waitForEvent('download');await page.getByRole('button',{name:'Pobierz PNG',exact:true}).click();const d=await wait;await d.saveAs(resolve(output,name));};
const button=()=>page.getByRole('button',{name:'Pobierz PNG',exact:true});
const readyToExport=()=>page.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Pobierz PNG').disabled);
const hashCanvas=()=>page.locator('.graphics-preview canvas').evaluate(async c=>{const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',p))).map(n=>n.toString(16).padStart(2,'0')).join('');});
const results={templates:[],originals:0,assets:catalog.assets.length,formats:4,previewExportPixelMatches:0,styles:7,errors,network:'loopback fixtures only',productionWrites:0,paidAI:0};
async function pixelExport(name,save=false){await readyToExport();const before=await hashCanvas();const wait=page.waitForEvent('download');await button().click();const d=await wait,buffer=await readFile(await d.path());const actual=await page.evaluate(async src=>{const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(n=>n.toString(16).padStart(2,'0')).join('');},'data:image/png;base64,'+buffer.toString('base64'));assert.equal(actual,before,name);results.previewExportPixelMatches++;if(save)await writeFile(resolve(output,name),buffer);}
try{
 await page.goto(origin+'/site/?view=templates');await page.locator('[data-graphic-id]').first().waitFor();assert.equal(await page.locator('[data-template-id]').count(),42);assert.equal(await page.locator('[data-graphic-id]').count(),114);await page.waitForFunction(()=>[...document.querySelectorAll('[data-template-id] img')].every(i=>i.src.includes('.webp')));await page.screenshot({path:resolve(output,'library-desktop.png'),fullPage:true});
 for(const row of catalog.originals){const dim=await page.evaluate(async src=>{const im=new Image();im.src=src;await im.decode();return [im.naturalWidth,im.naturalHeight];},origin+'/site/assets/graphics/'+row.file);assert.deepEqual(dim,[row.width,row.height]);results.originals++;}
 await page.locator('[data-template-id="news-editorial"]').click();await readyToExport();
 const stat=productChoices(recorded.observatorio,'observatorio')[0];
 for(const t of TEMPLATES.filter(t=>!t.photoSlots)){await byLabel('Szablon').selectOption(t.id);await chooseLayer('value',stat.value);await chooseLayer('unit',stat.unit);await chooseLayer('date',stat.date);await chooseLayer('source',stat.source);await readyToExport();await chooseLayer('title',t.label);await chooseLayer('detail','Las ocho islas, más cerca.');for(const f of ['ig','fb','wa','story']){await byLabel('Format').selectOption(f);await pixelExport(t.id+'-'+f+'.png',f==='wa'||t.id==='universal-watercolor');}results.templates.push(t.id);}

 // Photography opens with empty upload slots; verify independent replacement and reflow/export.
 await byLabel('Treść').selectOption('news');
 const ownPhoto=resolve(assets,'graphics/tourism/tenerife.png'),ownPhoto2=resolve(assets,'graphics/tourism/lanzarote.png'),ownPhoto3=resolve(assets,'graphics/tourism/playas.png');
 for(const t of TEMPLATES.filter(t=>t.photoSlots)){
  await byLabel('Szablon').selectOption(t.id);
  await page.getByRole('button',{name:'Usuń zdjęcie 1',exact:true}).click();
  assert.equal(await button().isDisabled(),true);
  await byLabel('Własne zdjęcie').setInputFiles(ownPhoto);
  await status().filter({hasText:'Obraz dodany'}).waitFor();
  if(t.photoSlots===3){
   assert.equal(await button().isDisabled(),true);
   await byLabel('Własne zdjęcie 2').setInputFiles(ownPhoto2);
   await status().filter({hasText:'Obraz dodany'}).waitFor();
   await byLabel('Własne zdjęcie 3').setInputFiles(ownPhoto3);
   await readyToExport();
   await byLabel('Warstwa tekstowa').selectOption('photo2');
   const prior=await hashCanvas();await byLabel('Kadr poziomo %').press('Home');assert.notEqual(await hashCanvas(),prior);
   await byLabel('Format').selectOption('ig');
   assert.equal(await byLabel('Kadr poziomo %').inputValue(),'0');
   await page.getByRole('button',{name:'Usuń zdjęcie 3',exact:true}).click();assert.equal(await button().isDisabled(),true);
   await byLabel('Własne zdjęcie 3').setInputFiles(ownPhoto3);
  }
  await chooseLayer('title','Canarias en imágenes');await chooseLayer('detail','Un paisaje para descubrir.');
  for(const f of ['ig','fb','wa','story']){await byLabel('Format').selectOption(f);await pixelExport(t.id+'-'+f+'.png',f==='wa');}
  results.templates.push(t.id);
 }
 await page.getByRole('button',{name:'Usuń zdjęcie 1',exact:true}).click();
 await byLabel('Treść').selectOption('events');await byLabel('Treść').selectOption('news');await byLabel('Szablon').selectOption('universal-watercolor');await readyToExport();
 for(const style of ['minimal','flat','vintage','photo','watercolor','data','ai-generic']){await byLabel('Kompozycja').selectOption(style);await pixelExport('style-'+style+'.png');}
 await byLabel('Kompozycja').selectOption('vintage');await byLabel('Ilustracja').selectOption('v2-art-barraquito');await readyToExport();await byLabel('Dekoracja').selectOption('v2-art-mojos');await byLabel('Kategoria').selectOption('food');assert.equal(await byLabel('Szablon').inputValue(),'universal-watercolor');assert.equal(await byLabel('Kompozycja').inputValue(),'vintage');
 for(const i of ['tenerife','gran-canaria','lanzarote','fuerteventura','la-palma','la-gomera','el-hierro','la-graciosa']){await byLabel('Wyspa').selectOption(i);assert.equal(await byLabel('Szablon').inputValue(),'universal-watercolor');}await byLabel('Wyspa').selectOption('tenerife');
 for(const id of ['kicker','title','detail','value','unit','date','place','source','link','art','photo','island','decoration','map','chart','frame','icon','icon2','icon3','label2','value2','unit2','label3','value3','unit3']){await byLabel('Warstwa tekstowa').selectOption(id);await byLabel('X %').fill('7');await byLabel('Szerokość %').fill('50');await byLabel('Wysokość %').fill('10');await byLabel('Widoczna warstwa').uncheck();await byLabel('Widoczna warstwa').check();}
 await byLabel('Warstwa tekstowa').selectOption('decoration');await byLabel('Krycie %').fill('55');await byLabel('Obrót').fill('20');assert.equal(await byLabel('Krycie %').inputValue(),'55');
 // Numeric templates cannot export even if their independent source selector is Noticias.
 await byLabel('Szablon').selectOption('weather-card');assert.equal(await button().isDisabled(),true);
 await byLabel('Szablon').selectOption('universal-watercolor');await readyToExport();await byLabel('Warstwa tekstowa').selectOption('chart');await byLabel('Widoczna warstwa').check();await byLabel('Dane wykresu JSON').fill('[{"label":"Medición revisada","value":0}]');await pixelExport('chart-edited-zero.png',true);await byLabel('Dane wykresu JSON').fill('[{"label":"incorrecto","value":null}]');assert.equal(await button().isDisabled(),true);assert.match(await status().innerText(),/Gráfico/);
 await byLabel('Szablon').selectOption('map-flat');await readyToExport();await byLabel('Warstwa tekstowa').selectOption('map');await byLabel('Mapa GeoJSON').fill('{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"name":"Teide"},"geometry":{"type":"Point","coordinates":[-16.64,28.27]}}]}');await pixelExport('map-edited-geojson.png',true);
 const fixture=resolve(assets,'graphics/tourism/tenerife.png');await byLabel('Własne zdjęcie').setInputFiles(fixture);await status().filter({hasText:'Obraz dodany'}).waitFor();await pixelExport('photo-edited.png',true);await byLabel('Mapa z pliku').setInputFiles(fixture);await status().filter({hasText:'Obraz dodany'}).waitFor();await byLabel('Format').selectOption('ig');await pixelExport('map-uploaded.png',true);assert.equal(writes.length,0);
 for(const t of ['news','events','places','routes']){await byLabel('Treść').selectOption(t);await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).click();await status().filter({hasText:'Wczytano'}).waitFor();await page.getByRole('button',{name:'Uzupełnij warstwy',exact:true}).click();await byLabel('Warstwa tekstowa').selectOption('title');assert.equal(await byLabel('Tekst warstwy').inputValue(),'Teide');}
 for(const t of ['weather','calima','seismic','observatorio']){await byLabel('Treść').selectOption(t);assert.equal(await button().isDisabled(),true);await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).click();await status().filter({hasText:'Wczytano'}).waitFor();await page.getByRole('button',{name:'Uzupełnij warstwy',exact:true}).click();await pixelExport('recorded-'+t+'.png',true);}
 failProduct=true;await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).click();await status().filter({hasText:'Producto canónico'}).waitFor();assert.equal(await button().isDisabled(),true);failProduct=false;
 // Month switching selects the matching collection and leaves the template independent.
 await byLabel('Treść').selectOption('news');await byLabel('Szablon').selectOption('month-editorial');await readyToExport();await byLabel('Miesiąc treści i ilustracji').fill('2026-02');assert.equal(await byLabel('Ilustracja').inputValue(),'v2-meses-02-febrero');
 await byLabel('Szablon').selectOption('universal-watercolor');await readyToExport();await chooseLayer('title','Canarias, más cerca');await chooseLayer('detail','Paisajes, cultura y sabores de las ocho islas.');await byLabel('Format').selectOption('ig');await page.screenshot({path:resolve(output,'editor-desktop.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:resolve(output,'editor-mobile.png'),fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await pixelExport('mobile-preview.png',true);await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.screenshot({path:resolve(output,'library-mobile.png'),fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);assert.equal(writes.length,0);await writeFile(resolve(output,'results.json'),JSON.stringify(results,null,2));console.log('GRAPHICS V2 PASS',JSON.stringify({templates:results.templates.length,originals:results.originals,pixelMatches:results.previewExportPixelMatches,errors}));
}catch(e){console.log('DEBUG',errors,await page.locator('body').innerText());await page.screenshot({path:resolve(output,'failure.png'),fullPage:true});throw e;}finally{await browser.close();await new Promise(r=>server.close(r));}

