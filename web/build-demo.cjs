// Builds the public demo in ../demo from both finished apps (run build.sh first). They drive by themselves there.
const fs=require('fs'),p=require('path'),out=p.join(__dirname,'../demo');fs.rmSync(out,{recursive:true,force:true});
for(const[a,b]of[['www','app'],['www-cars','cars']]){fs.mkdirSync(p.join(out,b),{recursive:true});for(const f of fs.readdirSync(p.join(__dirname,a)))fs.cpSync(p.join(__dirname,a,f),p.join(out,b,f),{recursive:true})}
fs.cpSync(p.join(__dirname,'site/index.html'),out+'/index.html',{recursive:true});fs.cpSync(p.join(__dirname,'../icon.png'),out+'/icon.png',{recursive:true});fs.writeFileSync(out+'/.nojekyll','');
