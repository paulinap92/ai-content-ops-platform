import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=fileURLToPath(new URL('../',import.meta.url));
const EDITOR='https://canarias-content-editor.onrender.com',SITE='https://www.canariascerca.es';
let source={id:'source',name:'Existing official source',url:'https://example.com/feed',island:'tenerife',active:true,version:0},record=null,publicNews=[],job=null;
const errors=[],writes=[];
const settings={id:'settings',identity:{kind:'settings',island:'global',resource:'site',record_key:'site'},version:1,status:'published',draft:{global:{sections:{},features:{},copy:{}},islands:{}},published:null,base_fingerprint:'0'.repeat(64)};
const browser=await chromium.launch(process.env.CC_TEST_CHROMIUM?{executablePath:process.env.CC_TEST_CHROMIUM}:{}),page=await browser.newPage({viewport:{width:1280,height:900}});page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
await page.route('**/*',async route=>{
 const req=route.request(),u=new URL(req.url()),path=u.pathname,json=value=>route.fulfill({contentType:'application/json',body:JSON.stringify(value)});
 if(u.origin===SITE)return route.fulfill({contentType:'text/html',body:'<!doctype html><p>Production preview fixture</p>'});
 if(u.origin!==EDITOR)return route.abort();
 if(path==='/'||path==='/site/')return route.fulfill({contentType:'text/html',body:await readFile(resolve(root,path==='/site/'?'canarias_site/studio/index.html':'static/index.html'))});
 if(path.startsWith('/static/')||path.startsWith('/site/assets/')){
  const file=path.startsWith('/static/')?'static/'+path.slice('/static/'.length):'canarias_site/studio/'+path.slice('/site/assets/'.length);
  return route.fulfill({contentType:({'.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf'})[extname(file)]||'application/octet-stream',body:await readFile(resolve(root,file))});
 }
 if(path==='/health')return json({photo_source:'drive',ai_configured:true,canarias_publish_enabled:true,content_languages:['es']});
 if(path==='/health/ready')return json({status:'ok'});
 if(req.method()!=='GET'){
  const body=req.postDataJSON();writes.push({path,body});
  if(path==='/site/api/noticias/sources'){source={...source,...body,version:source.version+1};return json(source);}
  if(path==='/site/api/noticias/discover')return json({items:[{title:'Una noticia <img src=x onerror=alert(1)>',source_url:'https://example.com/story',excerpt:'Source material for a new article.'}]});
  if(path==='/site/api/noticias/extract')return json({title:'Imported title',source_url:body.url,material:'Additional source material. This is not a published article.'});
  if(path==='/site/api/noticias/draft'){record={id:'news-document',identity:{kind:'news',island:body.island,resource:'news',record_key:'new:noticias-one'},draft:{title:body.title,description:body.description,summary:body.summary,category:body.category,topics:[body.category],source_url:body.source_url,url:'',hidden:false,show_links:true},published:null,status:'draft',version:1,base_fingerprint:'0'.repeat(64)};return json({record,existing:false});}
  if(path==='/site/api/draft'){record={...record,draft:body.payload,version:record.version+1};return json(record);}
  if(path==='/site/api/documents/news-document/publish'){record={...record,identity:{...record.identity,record_key:'manual:one'},published:{...record.draft,id:'manual:one',editorial_override:true},status:'published',version:record.version+1};publicNews=[record.published];return json(record);}
  if(path==='/api/v1/content/job-news/publish-to-canarias'){record={...record,draft:{...record.draft,title:'Wiadomość przygotowana z AI',description:'Tekst gotowy do sprawdzenia.'},version:record.version+1};return json({backend_response:record});}
  if(path==='/api/v1/content'){job={...body,thread_id:'job-news',status:'ready',revision_count:0,outline:'Propozycja do sprawdzenia',site_target:body.site_target};return json({thread_id:'job-news',status:'researching'});}
  throw Error('Unexpected mutation '+path);
 }
 if(path==='/site/api/noticias/options')return json({islands:{canarias:'Całe Kanary',tenerife:'Tenerife'},categories:{other:'Inne',science:'Nauka'},ai_enabled:true,search_enabled:true});
 if(path==='/site/api/noticias/sources')return json({items:[source]});
 if(path==='/site/api/noticias/queue')return json({items:record?[record]:[],count:record?1:0});
 if(path==='/api/v1/content')return json([]);
 if(path==='/api/v1/content/job-news')return json(job);
 if(path==='/site/api/options')return json({islands:['tenerife'],sections:{explore:'Explore',guide:'Guía',calendar:'Calendario',news:'Noticias'},features:{explore:['places'],guide:['history']},copy_defaults:{},media_upload_enabled:true});
 if(path==='/site/api/records')return json({items:u.searchParams.get('kind')==='settings'?[settings]:record?[record]:[],count:1});
 if(path==='/site/api/site-manifest')return json({generated_from:'js/core/routes.js',routes:[]});
 if(path.startsWith('/api/v1/photos'))return json([]);
 return route.fulfill({status:404,contentType:'application/json',body:'{}'});
});
try{
 await page.goto(EDITOR+'/?view=noticias');await page.getByText('Wybierz materiał albo napisz własną wiadomość.',{exact:true}).waitFor();
 await page.locator('#noticias-island').selectOption('tenerife');
 await page.locator('#noticias-topic').selectOption('food');await page.locator('#noticias-days').selectOption('7');
 await page.locator('#noticias-source-scope').selectOption('media');await page.locator('#noticias-search').click();
 await page.getByRole('button',{name:'Przygotuj wiadomość na podstawie materiału'}).waitFor();
 assert.deepEqual(writes.find(w=>w.path==='/site/api/noticias/discover').body,{query:'',island:'tenerife',limit:20,topic:'food',days:7,source_scope:'media'});
 await page.locator('#noticias-discover').click();
 await page.getByRole('button',{name:'Przygotuj wiadomość na podstawie materiału'}).waitFor();
 assert.equal(await page.locator('#noticias-results img').count(),0,'source titles enter the DOM as text');
 await page.getByRole('button',{name:'Przygotuj wiadomość na podstawie materiału'}).click();
 assert.equal(await page.locator('#noticias-body').inputValue(),'','discovery never copies source text to the public article');
 await page.locator('#noticias-title').fill('Una noticia propia');await page.locator('#noticias-category').selectOption('science');
 await page.locator('#noticias-extract').click();await page.locator('#noticias-material').filter({visible:true}).waitFor();
 await page.waitForFunction(()=>document.querySelector('#noticias-material').value.includes('Additional source'));
 await page.locator('#noticias-summary').fill('Resumen propio.');await page.locator('#noticias-body').fill('## Información\n\nEl texto completo de la noticia, redactado por nosotros.');
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const layout=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,overflow:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>({tag:e.tagName,id:e.id,class:e.className,width:e.getBoundingClientRect().width}))}));assert.ok(layout.width<=layout.viewport+1,'Noticias desk fits a phone: '+JSON.stringify(layout));
 await mkdir('test-results/site-editor',{recursive:true});await page.screenshot({path:'test-results/site-editor/noticias-phone.png',fullPage:true});
 await page.locator('#noticias-save').click();await page.locator('[data-key=description]').waitFor();
 assert.deepEqual(await page.evaluate(async()=>Promise.all(['CC Archivo','CC Satisfy'].map(async family=>{
  const faces=await document.fonts.load(`36px "${family}"`);
  return faces.map(face=>face.status);
 }))),[['loaded'],['loaded']],'Noticias serves both actual Studio fonts from their nested CSS paths');
 assert.equal(record.identity.kind,'news');assert.equal(record.identity.island,'tenerife');assert.equal(record.draft.category,'science');
 assert.equal(publicNews.length,0,'staging leaves the public site untouched');
 assert.equal(writes.filter(w=>w.path.includes('/publish')).length,0);
 await page.locator('#publish').click();await page.waitForFunction(()=>document.querySelector('#record-status').textContent.includes('wersja 2'));
 assert.equal(publicNews.length,1);
 assert.match(publicNews[0].description,/El texto completo de la noticia/);assert.deepEqual(publicNews[0].topics,['science']);
 await page.goto(EDITOR+'/?view=noticias');await page.locator('#noticias-queue-list').getByRole('button',{name:/Una noticia propia/}).waitFor();
 await page.locator('#noticias-new').click();await page.locator('#noticias-title').fill('Una noticia con AI');await page.locator('#noticias-body').fill('Material para preparar y revisar.');
 await page.locator('#noticias-ai').click();await page.getByRole('heading',{name:'Wiadomość przygotowana z AI',exact:true}).waitFor();
 assert.equal(job.content_type_hint,'news');assert.equal(job.site_target.identity.kind,'news');assert.equal(job.site_target.identity.resource,'news');
 assert.equal(job.review_outline,false);assert.equal(writes.filter(w=>w.path==='/site/api/documents/news-document/publish').length,1,'AI preparation never publishes');assert.equal(record.published,null);assert.equal(publicNews[0].title,'Una noticia propia');
 assert.deepEqual(errors,[]);console.log('NOTICIAS DESK UI PASS: discovery, source material, original text, category, phone layout, private draft, publication, published article payload and AI news target');
}catch(e){await mkdir('test-results/site-editor',{recursive:true});await page.screenshot({path:'test-results/site-editor/noticias-failed.png',fullPage:true});console.error({errors,body:(await page.locator('body').innerText()).slice(0,1500)});throw e;}finally{await browser.close();}
