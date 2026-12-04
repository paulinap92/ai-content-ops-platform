import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';

const assets=fileURLToPath(new URL('../canarias_site/studio/',import.meta.url));
const output=resolve(process.env.CC_GRAPHICS_QA_OUTPUT||'test-results/graphics');await mkdir(output,{recursive:true});
const catalog=JSON.parse(await readFile(resolve(assets,'graphics/catalog.json'))),recorded=JSON.parse(await readFile(new URL('./fixtures/graphics-recorded.json',import.meta.url)));
const requests=[],writes=[],errors=[];let failProduct=false,slow=false;
const identity={kind:'explore',island:'tenerife',resource:'places',record_key:'known-place'};
const content={identity,draft:{name:'Teide',short_description:'Paisaje volcánico de Tenerife.',source_name:'CanariasCerca'},status:'published'};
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
try{
 await page.goto(origin+'/site/?view=templates');await page.locator('.graphics-card').first().waitFor();
 assert.equal(await page.locator('[data-graphic-id]').count(),catalog.assets.length);assert.equal(writes.length,0);assert.ok(!requests.includes('/site/api/graphics/product'));
 await page.screenshot({path:resolve(output,'studio-library-desktop.png'),fullPage:true});
 for(const [category,count]of Object.keys(catalog.categories).map(k=>[k,catalog.assets.filter(a=>a.category===k).length])){await page.locator('[data-category="'+category+'"]').click();assert.equal(await page.locator('[data-graphic-id]').count(),count);}
 await page.locator('[data-category="information"]').click();await page.locator('[data-graphic-id="noticias-1"]').click();await page.getByRole('button',{name:'Pobierz PNG',exact:true}).waitFor();await page.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Pobierz PNG').disabled);
 await chooseLayer('title','Noticias de Canarias');await chooseLayer('detail','Actualidad y paisajes del archipiélago');
 for(const [format,w,h]of [['ig',1080,1350],['fb',1200,630],['wa',1080,1080],['story',1080,1920]]){await byLabel('Format').selectOption(format);assert.deepEqual(await page.locator('.graphics-preview canvas').evaluate(c=>[c.width,c.height]),[w,h]);await exportPNG('export-noticias-'+format+'.png');}
 await byLabel('Format').selectOption('ig');await page.screenshot({path:resolve(output,'studio-editor-desktop.png'),fullPage:true});
 // All 51 cards open the real editor, including decorative assets and every month.
 for(const asset of catalog.assets){await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.locator('[data-category="all"]').click();await page.locator('[data-graphic-id="'+asset.id+'"]').click();await status().filter({hasText:asset.label+' · gotowe do edycji'}).waitFor();assert.ok(await page.locator('.graphics-preview canvas').evaluate(c=>c.toDataURL('image/png').startsWith('data:image/png;base64,')));}
 await byLabel('Treść').selectOption('weather');assert.equal(await page.getByRole('button',{name:'Pobierz PNG',exact:true}).isDisabled(),true);
 await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).click();await status().filter({hasText:'Wczytano'}).waitFor();await page.getByRole('button',{name:'Uzupełnij warstwy',exact:true}).click();await byLabel('Warstwa tekstowa').selectOption('value');assert.equal(await byLabel('Tekst warstwy').inputValue(),String(recorded.weather.data.items[0].temperature));
 await exportPNG('export-weather-recorded-20261126.png');
 await page.screenshot({path:resolve(output,'studio-weather-recorded.png'),fullPage:true});
 // Failure and changed scope clear the old numeric value, so a stale graphic cannot be exported.
 failProduct=true;await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).click();await status().filter({hasText:'Producto canónico'}).waitFor();assert.equal(await page.getByRole('button',{name:'Pobierz PNG',exact:true}).isDisabled(),true);failProduct=false;
 for(const t of ['calima','seismic','observatorio']){await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.locator('[data-category="all"]').click();const assetId={calima:'calima',seismic:'sismos',observatorio:'observatorio-2'}[t];await page.locator('[data-graphic-id="'+assetId+'"]').click();await status().filter({hasText:'gotowe do edycji'}).waitFor();await byLabel('Treść').selectOption(t);await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).click();await status().filter({hasText:'Wczytano'}).waitFor();await page.getByRole('button',{name:'Uzupełnij warstwy',exact:true}).click();await exportPNG('export-'+t+'-recorded.png');}
 slow=true;await byLabel('Treść').selectOption('weather');await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).click();await byLabel('Treść').selectOption('news');assert.equal(await page.getByRole('button',{name:'Wczytaj treści / dane',exact:true}).isEnabled(),true);slow=false;
 await byLabel('Treść').selectOption('news');await chooseLayer('title','Noticias de Canarias');await chooseLayer('detail','Las ocho islas, más cerca.');
 const canvas=page.locator('.graphics-preview canvas');await canvas.focus();await canvas.press('ArrowRight');assert.ok(Number(await byLabel('X %').inputValue())>6);
 await page.getByRole('button',{name:'Zapisz szkic Social Media',exact:true}).click();await status().filter({hasText:'Szkic zapisany'}).waitFor();assert.deepEqual(writes.map(r=>r.path),['/site/api/media','/api/studio/social/drafts']);assert.equal(writes[1].body.platforms[0],'instagram');
 await page.getByRole('button',{name:'Zapisz szkic Social Media',exact:true}).click();assert.equal(writes.length,2);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:resolve(output,'studio-editor-mobile.png'),fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.screenshot({path:resolve(output,'studio-library-mobile.png'),fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);await writeFile(resolve(output,'results.json'),JSON.stringify({cards:catalog.assets.length,categories:Object.keys(catalog.categories).length,formats:4,recordedData:['weather','calima','seismic','observatorio'],errors,writes:writes.map(r=>r.path),neonRequests:0},null,2));console.log('GRAPHICS BROWSER PASS: all catalog editors, 4 formats, recorded products, failure guards, social draft, desktop/mobile.');
}catch(e){console.log('DEBUG',errors,await page.locator('body').innerText());await page.screenshot({path:resolve(output,'failure.png'),fullPage:true});throw e;}finally{await browser.close();await new Promise(r=>server.close(r));}
