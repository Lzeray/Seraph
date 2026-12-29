import {build} from 'esbuild';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {chapters} from './src/chapters.js';
import {filmTime} from './src/weather.js';

const read=p=>fs.readFileSync(p,'utf8');
const data=(mime,path)=>'data:'+mime+';base64,'+fs.readFileSync(path).toString('base64');
const {outputFiles}=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',write:false,minify:true,target:'es2020',legalComments:'none'});
const scores=['rise','quiet','wind','brook','leaves'].map(n=>'assets/'+n+'.mp3');
const licenses=['three','@fontsource/manrope','@fontsource/cinzel'].map(n=>read('node_modules/'+n+'/LICENSE')).join('\n');
const css=read('src/style.css').replaceAll(/FONT\((.*?)\)/g,(_,n)=>data('font/woff2','node_modules/@fontsource/'+n+'/files/'+n+'-latin-400-normal.woff2'));
function page(offlineId){
 const online=Boolean(offlineId);
 const music=online?scores:scores.map(path=>data('audio/mpeg',path));
 const js='const ASSETS='+JSON.stringify({music})+';\n'+outputFiles[0].text;
 let html=read('src/index.html').replace('/**/',()=>css).replace('/*bundle*/',()=>js.replaceAll('</script','<\\/script'));
 if(online){
  html=html.replace('<!--social-->',`<meta property="og:title" content="Seraph · Bloom">
<meta property="og:type" content="website">
<meta property="og:description" content="A two-minute flight through six chapters. Take control anywhere and explore a city above the clouds.">
<meta property="og:image" content="https://lzeray.github.io/Seraph/cover.jpg">
<meta name="twitter:card" content="summary_large_image">
<style>body.no-webgl{--cover:url('./cover.jpg')}</style>`)
   .replace('<!--film-->',`<a href="./film/" id="film"><svg aria-hidden="true"><use href="#playIcon"/></svg>Daylight film · MP4</a>`)
   .replace('<!--offline-->',`<a id="offline" download="Seraph-${offlineId}.html" href="./Seraph.html?v=${offlineId}">Download offline HTML ↓</a>`)
   .replace('<!--fallback-->','<a href="./film/">Watch the film instead →</a>');
 }
 return html+'\n<!--\n'+licenses.replaceAll('--','- -')+'-->\n';
}
const offline=page();
fs.writeFileSync('index.html',offline);
if(process.argv.includes('--pages')){
 fs.mkdirSync('_site/assets',{recursive:true});
 fs.mkdirSync('_site/film',{recursive:true});
 fs.writeFileSync('_site/.nojekyll','');
 for(const path of scores)fs.copyFileSync(path,'_site/'+path);
 fs.copyFileSync('docs/wings.jpg','_site/cover.jpg');
 fs.copyFileSync('index.html','_site/Seraph.html');
 const offlineId=createHash('sha256').update(offline).digest('hex').slice(0,10);
 fs.writeFileSync('_site/index.html',page(offlineId));
 const times=chapters.map(([name,t])=>[filmTime(t),name]);
 const player=read('tools/player.html')
  .replace('data:image/jpeg;base64,POSTER','../cover.jpg')
  .replace('src="data:video/mp4;base64,MOVIE"','')
  .replace('CHAPTERS',JSON.stringify(times))
  .replace('Seraph-Bloom-light.mp4','Seraph.mp4')
  .replace('<!--back-->','<a class="back" href="../" aria-label="Return to the 3D flight">←</a>')
  .replace('<small>02:00</small>',`<select id="quality" aria-label="Film quality">
    <option value="Seraph-1080p.mp4">1080p</option>
    <option value="Seraph.mp4">720p</option>
   </select>`);
 fs.writeFileSync('_site/film/index.html',player);
}
