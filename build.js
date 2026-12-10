// Inlines src/engine.js into src/page.html -> chopaat.html (the published artifact)
const fs=require('fs');
const e=fs.readFileSync(__dirname+'/src/engine.js','utf8').replace(/if\(typeof module[\s\S]*$/,'');
fs.writeFileSync(__dirname+'/chopaat.html',fs.readFileSync(__dirname+'/src/page.html','utf8').replace('/*ENGINE*/',()=>e));
console.log('built chopaat.html');
