import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
import {productChoices} from '../canarias_site/studio/graphicsModel.js';
import {TEMPLATES,metricTemplate} from '../canarias_site/studio/graphicsTemplatesV2.js';
import {chromium} from 'playwright';

const assets=fileURLToPath(new URL('../canarias_site/studio/',import.meta.url));
const output=resolve(process.env.CC_GRAPHICS_V2_QA_OUTPUT||'test-results/graphics-v2-gallery');await mkdir(output,{recursive:true});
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
 await page.goto(origin+'/site/?view=templates');await page.waitForFunction(()=>[...document.querySelectorAll('[data-template-id] img')].length===30&&[...document.querySelectorAll('[data-template-id] img')].every(i=>i.src.startsWith('data:image/png')));
 const images=await page.locator('[data-template-id]').evaluateAll(nodes=>nodes.map(n=>({id:n.dataset.templateId,src:n.querySelector('img').src})));
 for(const a of images)await writeFile(resolve(output,a.id+'.png'),Buffer.from(a.src.split(',')[1],'base64'));
 await page.locator('[data-template-id="universal-watercolor"]').click();await readyToExport();await byLabel('Kategoria').selectOption('food');await byLabel('Warstwa tekstowa').selectOption('kicker');assert.equal(await byLabel('Tekst warstwy').inputValue(),'Gastronomía');assert.equal(await byLabel('Szablon').inputValue(),'universal-watercolor');await pixelExport('category-independent.png',true);
 assert.deepEqual(errors,[]);await writeFile(resolve(output,'results.json'),JSON.stringify({templatePreviews:images.length,categoryIndependent:true,pixelMatches:1,errors,productionWrites:0},null,2));console.log('GALLERY CAPTURE PASS',images.length);
}finally{await browser.close();await new Promise(r=>server.close(r));}
