// Builds the public demo in ../demo. It is the real app with a made-up drive.
const fs=require('fs'),p=require('path'),es=require('esbuild'),out=p.join(__dirname,'../demo'),www=p.join(__dirname,'www');
(async()=>{fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out+'/app',{recursive:true});for(const f of fs.readdirSync(www))if(f!=='app.js')fs.copyFileSync(p.join(www,f),p.join(out,'app',f));
await es.build({entryPoints:[p.join(__dirname,'src/app.js')],bundle:true,minify:true,outfile:out+'/app/app.js',target:'chrome61',loader:{'.jpg':'dataurl','.png':'dataurl'},legalComments:'none'});
fs.copyFileSync(p.join(__dirname,'site/index.html'),out+'/index.html');fs.copyFileSync(p.join(__dirname,'../icon.png'),out+'/icon.png');fs.writeFileSync(out+'/.nojekyll','');})();
