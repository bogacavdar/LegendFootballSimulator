// Gerçek lig sezonlarını ekransız oynatır: maç başına gol, gol kralı, mevki payı
const fs=require('fs'),K_=__dirname+'/../oyun/';global.window=global;const LY={};global.LIGYIL=(k,d)=>LY[k]=d;
const S=require(K_+'sezon.js');const R=[];const pay={};let G=0,N=0;
for(const k of process.argv.slice(2)){(0,eval)(fs.readFileSync(K_+`sezon/${k}.js`,'utf8'));const V=LY[k];const T=Object.keys(V).filter(u=>V[u].length>=14).map(u=>S.takim({ad:u,L:V[u].map(o=>[...o.slice(0,6),'',0,'',null,o[8],o[7]])}));
const L=S.ligKur(k,T,S.tekrar(T.length));while(!L.bitti)S.turBitir(L);let g=0,n=0;L.tur.forEach(t=>t.m.forEach(m=>{g+=m[2][0]+m[2][1];n++}));G+=g;N+=n;
const st=S.istatistik(L);L.takimlar.forEach(t=>t.L.forEach((o,i)=>pay[o[2][0]]=(pay[o[2][0]]||0)+t.d[i].g));const tb=S.tablo(T.map((_,i)=>i),L.tur.flatMap(t=>t.m));
console.log(k,'takım',T.length,'gol/maç',(g/n).toFixed(2),'krallar',st.gol.slice(0,5).map(p=>p.ad+' '+p.g+'/'+p.o).join(', '),'| asist',st.asist[0].a,'| puan',tb[0].p,tb[tb.length-1].p)}
const t=Object.values(pay).reduce((a,b)=>a+b);console.log('ort',(G/N).toFixed(2),JSON.stringify(Object.fromEntries(Object.entries(pay).map(([a,b])=>[a,+(b/t*100).toFixed(1)]))));
