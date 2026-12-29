// Builds the public demo in ../demo. It uses the 3D car only: the photos of the real car stay private.
const fs=require('fs'),p=require('path'),es=require('esbuild'),out=p.join(__dirname,'../demo'),www=p.join(__dirname,'www');
(async()=>{fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out+'/app',{recursive:true});for(const f of fs.readdirSync(www))if(f!=='app.js'&&!f.startsWith('still-'))fs.copyFileSync(p.join(www,f),p.join(out,'app',f));
const nophoto={name:'nophoto',setup(b){b.onLoad({filter:/34-(col|mask)\.(jpg|png)$/},()=>({contents:'export default "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"',loader:'js'}))}};
await es.build({entryPoints:[p.join(__dirname,'src/app.js')],bundle:true,minify:true,outfile:out+'/app/app.js',target:'chrome61',define:{PUBLIC_DEMO:'true'},plugins:[nophoto],legalComments:'none'});
fs.copyFileSync(p.join(__dirname,'site/index.html'),out+'/index.html');fs.copyFileSync(p.join(__dirname,'../icon.png'),out+'/icon.png');fs.writeFileSync(out+'/.nojekyll','');
for(const t of['city','studio','dusk','clear','liquid','carbon','pearl'])if(fs.existsSync(p.join(__dirname,'site/still-'+t+'.jpg')))fs.copyFileSync(p.join(__dirname,'site/still-'+t+'.jpg'),out+'/app/still-'+t+'.jpg')})();
