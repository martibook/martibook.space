// Makes the films and pictures of the walk to the table (moments/the-beginning/room/).
//   node bake.cjs stills <wide|tall> <out folder> <seconds,seconds,...> [passes]   plain pictures, to look at
//   node bake.cjs frames <wide|tall> <out folder> <from> <to>                      frames of the film, 60 a second
//   node bake.cjs table  <wide|tall> <out folder>                                  the last view without the sheet, developed
//   node bake.cjs door   <wide|tall> <out folder>                                  what the street shows of the room through its door (the same for both)
//   node bake.cjs start  <wide|tall> <out folder>                                  the first view, wide enough to look around in
// It needs playwright and Chrome. film.sh puts everything together.
const fs=require('fs'),path=require('path');
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'../..'),[job,shape,out,a,b]=process.argv.slice(2),tall=shape=='tall';
const SIZE=job=='door'?[512,640]:job=='start'?(tall?[1536,960]:[1728,784]):tall?[720,960]:[1728,784];
const small=job=='stills'&&process.env.SMALL?+process.env.SMALL:1,size=SIZE.map(v=>Math.round(v/small));
(async()=>{
  const {patch}=await import('./patch.js');fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page=await browser.newPage();page.setDefaultTimeout(900000);
  page.on('pageerror',e=>console.log('page error',e.message));page.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,1500)));
  await page.route('**/*',r=>{const p=new URL(r.request().url()).pathname,f=path.join(root,p=='/'?'index.html':p);
    if(!fs.existsSync(f))return r.fulfill({status:404});
    const type={'.js':'text/javascript','.html':'text/html'}[path.extname(f)];
    return r.fulfill(type?{contentType:type,body:patch(p,fs.readFileSync(f,'utf8'),job=='table')}:{body:fs.readFileSync(f)})});
  await page.addInitScript(([size,plain])=>{self.SIZE=size;self.PLAIN=plain;self.requestAnimationFrame=()=>0},[size,job=='stills'||job=='table']);
  await page.goto('http://film.test/');
  await page.evaluate(async tall=>{self.walk=(await import('/moments/the-beginning/walk.js')).createWalk(tall)},tall);
  const shoot=async(name,t,passes,pan,png,more={})=>{
    const d=await page.evaluate(([t,passes,pan,png,more])=>{Object.assign(film.view,walk.at(t),pan===null?{}:{pan},more);shoot(passes);return document.getElementById('c').toDataURL(png?'image/png':'image/jpeg',.97)},[t,passes,pan,png,more]);
    fs.writeFileSync(path.join(out,name),Buffer.from(d.split(',')[1],'base64'))};
  if(job=='stills')for(const t of a.split(',')){const s=Date.now();await shoot(`s${t}.jpg`,+t,+(b||1),null);console.log(t,Date.now()-s,'ms')}
  if(job=='frames')for(let i=+a;i<+b;i++)await shoot(String(i).padStart(5,'0')+'.jpg',i/60,2,null);
  if(job=='start')await shoot('start.png',0,8,0,true);
  if(job=='door'){const{DOORWAY:[x,y,high]}=await import('../../moments/the-beginning/room-shaders.js'),f=2/high;await shoot('door.png',0,8,x*f,true,{f,tilt:-y*f,ap:0})}
  if(job=='table')await shoot('table.png',99,6,null,true);
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
