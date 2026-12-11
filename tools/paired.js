// Paired comparison of two arena runs on the same seeds: node tools/paired.js a.txt b.txt
const fs=require('fs'),[A,B]=process.argv.slice(2).map(f=>fs.readFileSync(f,'utf8').trim());const n=Math.min(A.length,B.length);
let a=0,b=0,ab=0,ba=0;for(let i=0;i<n;i++){const x=+A[i],y=+B[i];a+=x;b+=y;if(x&&!y)ab++;if(y&&!x)ba++}
const d=(b-a)/n,se=Math.sqrt(ab+ba)/n;
console.log(`${n} games: A ${(a/n*100).toFixed(1)}%  B ${(b/n*100).toFixed(1)}%  B-A ${(d*100).toFixed(1)}% ± ${(se*100).toFixed(1)} (only A won ${ab}, only B won ${ba})`);
