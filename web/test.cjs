const assert=require('assert'),fs=require('fs'),{chromium}=require('playwright-core');
(async()=>{
 const png=fs.readFileSync('/tmp/mycar.png').toString('base64');
 const run=async(args,name,init,act)=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args});const p=await b.newPage({viewport:{width:1280,height:720}});const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text()));await p.addInitScript(init);await p.route('**/api.open-meteo.com/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:'{"current":{"temperature_2m":18.4,"weather_code":2}}'}));await p.goto('file://'+__dirname+'/www/index.html?theme=city');await p.waitForTimeout(2500);const r=await act(p);await p.screenshot({path:'shots/'+name+'.png'});await b.close();return[r,er]};
 const gl=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];
 // stand-in for the Android side
 const app=`window.calls=[];window.App=new Proxy({},{get:(t,f)=>(...a)=>{calls.push([f,...a]);return f==='prefs'?'{"theme":"city"}':f==='trips'||f==='apps'?(f==='apps'?'[{"n":"Maps","p":"a/b"}]':'[]'):f==='guess'?(a[0]==='map'?'a/b':''):f==='launch'?true:f==='songs'?JSON.stringify({songs:Array.from({length:3000},(_,i)=>['/x/'+i+'.mp3','Song '+i+(i?'':' <b>x</b>'),'',i%3?'panel':'usb'])}):''}});`;
 const g=(v,b=90,x='')=>`HR.gps({v:${v}/3.6,b:${b},lat:24.86,lon:67.01,age:60,rec:true,km:3.2,min:9,avg:21,top:58${x}})`;
 let[r,er]=await run(gl,'photo',app,async p=>{
  const o={};o.start=await p.textContent('#speed');o.real=await p.evaluate(`__w.real&&Object.values(__w.shots).every(s=>s.u.col.value.ok&&s.u.msk.value.ok)`);await p.click('[data-d=car]');await p.waitForTimeout(300);const s1=await p.evaluate('__w.shot');await p.click('#c');o.turned=s1+'>'+await p.evaluate('__w.shot');await p.click('[data-d=car]');await p.evaluate(g(50));await p.waitForTimeout(400);
  for(let i=0;i<3;i++){await p.evaluate(g(50));await p.waitForTimeout(900)}o.fifty=await p.textContent('#speed');
  await p.click('[data-d=set]');o.locked=await p.isHidden('#sheet');
  await p.evaluate(g(75));await p.waitForTimeout(1200);o.over=await p.evaluate(`document.body.classList.contains('over')`);
  await p.waitForTimeout(6500);o.lost=await p.textContent('#speed');o.wx=await p.textContent('#sub');o.lostText=await p.textContent('#gtx');
  await p.evaluate(g(0));await p.waitForTimeout(1500);o.zero=await p.textContent('#speed');
  await p.click('[data-d=map]');o.map=await p.evaluate(`calls.some(c=>c[0]==='launch'&&c[1]==='a/b')`);
  await p.click('[data-d=radio]');o.pick=await p.textContent('#sh');await p.click('.app');o.saved=await p.evaluate(`calls.filter(c=>c[0]==='savePrefs').pop()[1].includes('"radio":"a/b"')`);
  await p.click('#trip');await p.click('[data-a=share]');o.share=await p.evaluate(`JSON.stringify(calls.filter(c=>c[0]==='share').pop())`);
  await p.click('[data-a=mark]');o.mark=await p.evaluate(`calls.some(c=>c[0]==='log'&&c[1]==='MARK')`);
  o.evil=await p.evaluate(`HR.media({title:'<img src=x onerror=alert(1)>',artist:'a',playing:true}),document.querySelector('#mt img')===null`);
  await p.click('[data-m=list]');o.rows=await p.evaluate(`document.querySelectorAll('.s').length`);await p.click('[data-tab=usb]');o.usb=await p.textContent('[data-tab=usb]');o.safe=await p.evaluate(`document.querySelector('.s b b')===null`);await p.click('.s[data-i="1"]');o.play=await p.evaluate(`JSON.stringify(calls.filter(c=>c[0]==='playSong').pop())`);await p.evaluate(`document.getElementById('list').scrollTop=1e6`);await p.waitForTimeout(200);o.rows2=await p.evaluate(`document.querySelectorAll('.s').length`);await p.click('[data-s=close]');
  await p.evaluate(`HR.photo('${png}')`);await p.waitForTimeout(500);await p.evaluate(g(40));await p.waitForTimeout(900);o.gpu=await p.evaluate(`calls.find(c=>c[1]==='gpu')[2].slice(0,90)`);o.fps=await p.evaluate(`calls.filter(c=>c[1]==='fps').length`);return o});
 console.log(r,er);assert.deepStrictEqual([r.start,r.fifty,r.locked,r.over,r.lost,r.zero,r.map,r.saved,r.mark,r.evil],['--','50',true,true,'--','0',true,true,true,true]);assert.strictEqual(r.share,'["share",false]');assert.strictEqual(er.length,0);assert(r.real);assert.strictEqual(r.rows,80);assert.strictEqual(r.rows2,160);assert.strictEqual(r.usb,'USB 1000');assert(r.safe);assert.strictEqual(r.play,'["playSong","/x/3.mp3","usb"]');assert.strictEqual(r.turned,'front34>rear34');
 [r,er]=await run([...gl,'--disable-es3-gl-context'],'gl1',app,async p=>{await p.evaluate(g(45));await p.waitForTimeout(1500);return p.evaluate(`[calls.find(c=>c[1]==='gpu')[2],!!__w]`)});console.log('older WebGL',r,er.slice(0,3));
 [r,er]=await run(['--disable-gpu','--disable-3d-apis'],'nogl',app,async p=>{await p.evaluate(g(45));await p.waitForTimeout(1500);return[await p.textContent('#speed'),await p.evaluate(`calls.find(c=>c[1]==='gpu')[2]`)]});console.log('no 3D',r,er.slice(0,2));
})().catch(e=>{console.error('FAILED',e.message);process.exit(1)})
