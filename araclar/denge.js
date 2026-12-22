// Seçim ve uyum dengesi: farklı seçim huylarıyla kurulan kadrolar ligde ve kupada ne yapıyor? node araclar/denge.js [takım] [sezon sayısı]
const fs=require('fs'),vm=require('vm'),K=__dirname+'/../oyun/',c={console,Math,setTimeout};c.window=c;c.document={querySelector:()=>null};vm.createContext(c);
const y=(f,s='')=>vm.runInContext(fs.readFileSync(K+f,'utf8')+s,c);y('motor.js',';var MOTOR=window.MOTOR;const M=MOTOR;const FORMA={};');y('sezon.js',';var SEZON=window.SEZON');y('havuz/dizin.js');y('secme.js');
c.oku=q=>fs.readFileSync(K+`havuz/${q}.js`,'utf8');c.AD=process.argv[2]||'Galatasaray';c.N=+(process.argv[3]||6);
console.log(JSON.stringify(vm.runInContext(`(()=>{const t0=TAKIM.k.find(t=>t[1]===AD),lig=TAKIM.k.filter(t=>t[3]===t0[3]).slice(0,18),S=SEZON,sonuc={};for(const t of new Set([t0,...lig]))(0,eval)(oku(t[0]));
const cev=(o,ins)=>S.takim({ad:o.t[1],L:o.k.map(({no,a})=>[a.r[0],no,a.r[1],a.y-a.r[2],a.ov,a.oz,'',0,a.y,a.yl]),insan:ins?'x':null,...(ins?{diz:o.diz,ilk:[0,1,2,3,4,5,6,7,8,9,10]}:{})});
const HUY={'hep en güçlü':(a,o)=>a.ov,'rastgele':()=>Math.random(),'güç + uyum':(a,o)=>a.ov+9*Math.min(1,o.k.reduce((s,x)=>s+(M.bag(x.a,a)>.5),0)/3)};
for(const h in HUY){const f=HUY[h],P=[],G=[],U=[];for(let n=0;n<N;n++){const alinan=new Set(),o={t:t0,k:[],diz:'4-4-2'};for(let k=0;k<16;k++){const C=adaylar(o,mv(o,k),alinan,kadroYl(o)),u=C.sort((x,y)=>f(y,o,k)-f(x,o,k));al(o,k,u[0],alinan)}
const T=[cev(o,1)];for(const t of lig.filter(t=>t!==t0).slice(0,17)){const r={t,k:[],diz:rs(Object.keys(M.DIZ))};for(let k=0;k<16;k++)yzAl(r,k,alinan);T.push(cev(r))}
const L=S.ligKur('',T,false);while(!L.bitti){S.insanMac(L).forEach(m=>S.simule(L,m));S.turBitir(L)}P.push(S.derece(L,0));G.push(T[0].guc);U.push(M.kimya(o.k.map(x=>x.a),[0,1,2,3,4,5,6,7,8,9,10],'4-4-2').ort)}
const or=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);sonuc[h]={guc:or(G),uyum:or(U),ortSira:or(P),sampiyon:P.filter(p=>p===1).length+'/'+N}}return sonuc})()`,c),null,1));
