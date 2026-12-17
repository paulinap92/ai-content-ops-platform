import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
import {productChoices} from '../canarias_site/studio/graphicsModel.js';
import {TEMPLATES,metricTemplate} from '../canarias_site/studio/graphicsTemplatesV2.js';
import {chromium} from 'playwright';

const assets=fileURLToPath(new URL('../canarias_site/studio/',import.meta.url));
const output=resolve(process.env.CC_GRAPHICS_VISUAL_QA_OUTPUT||'test-results/graphics-v2-visual');await mkdir(output,{recursive:true});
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
 await page.goto(origin+'/site/?view=templates');await page.locator('[data-template-id="news-editorial"]').click();await readyToExport();
 const clean=async()=>{await byLabel('Treść').selectOption('events');await byLabel('Treść').selectOption('news');};
 const textPreview=async(id,title,detail)=>{await clean();await byLabel('Szablon').selectOption(id);await chooseLayer('title',title);await chooseLayer('detail',detail);await pixelExport('preview-'+id+'.png',true);};
 await textPreview('news-editorial','Paisajes y cultura de Canarias','Historias y lugares para descubrir las ocho islas.');
 await textPreview('event-island','Cultura entre islas','Selecciona un evento de la agenda para completar fecha y lugar.');
 await textPreview('gastronomy','Sabores de Canarias','Papas, mojos y productos de las islas.');
 await textPreview('universal-vintage','Descubre nuestras islas','Miradores, senderos y pueblos entre el Atlántico y los volcanes.');
 await textPreview('universal-watercolor','Ocho islas, un océano','Paisajes, cultura y caminos para descubrir.');
 // Recheck the changed watercolor decoration in all formats; text remains clear of the flowers.
 for(const f of ['ig','fb','wa','story']){await byLabel('Format').selectOption(f);await pixelExport('preview-watercolor-'+f+'.png',true);}
 await byLabel('Format').selectOption('ig');
 for(const [id,t]of [['weather-card','weather'],['observatorio-chart','observatorio']]){await clean();await byLabel('Szablon').selectOption(id);await byLabel('Treść').selectOption(t);await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).click();await status().filter({hasText:'Wczytano'}).waitFor();await page.getByRole('button',{name:'Uzupełnij warstwy',exact:true}).click();await pixelExport('preview-'+id+'-recorded.png',true);}
 await clean();await byLabel('Szablon').selectOption('month-editorial');await byLabel('Miesiąc treści i ilustracji').fill('2026-12');await chooseLayer('title','Diciembre en Canarias');await chooseLayer('detail','Tradiciones, costa y paisajes de invierno.');await pixelExport('preview-month-editorial.png',true);
 await clean();await byLabel('Szablon').selectOption('universal-watercolor');await chooseLayer('title','Ocho islas, un océano');await chooseLayer('detail','Paisajes, cultura y caminos para descubrir.');await page.locator('.graphics-editor').screenshot({path:resolve(output,'editor-desktop.png')});
 await page.setViewportSize({width:390,height:844});await page.locator('.graphics-editor').screenshot({path:resolve(output,'editor-mobile.png')});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await pixelExport('preview-mobile.png',true);
 assert.deepEqual(errors,[]);assert.equal(writes.length,0);await writeFile(resolve(output,'results.json'),JSON.stringify({visualExports:results.previewExportPixelMatches,pixelMatches:results.previewExportPixelMatches,errors,productionWrites:0,paidAI:0},null,2));console.log('VISUAL REVIEW PASS',results.previewExportPixelMatches);
}catch(e){console.log('DEBUG',errors,await page.locator('body').innerText());await page.screenshot({path:resolve(output,'failure.png'),fullPage:true});throw e;}finally{await browser.close();await new Promise(r=>server.close(r));}
