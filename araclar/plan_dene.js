// Hangi taktik planı işe yarıyor: node araclar/plan_dene.js 0 g (güçlü takım), 0 z (zayıf takım), 1 g (denk takımlar)
const fs=require('fs'),K_=__dirname+'/../oyun/';global.window=global;const LY={};global.LIGYIL=(k,d)=>LY[k]=d;const M=require(K_+'motor.js');
for(const f of ['TR-2005'])(0,eval)(fs.readFileSync(K_+'sezon/'+f+'.js','utf8'));
const tk=(u,x={})=>{const L=LY['TR-2005'][u].map(a=>M.oyuncu(a.slice(0,8))),o=M.otoDiz(L);return{ad:u,oyuncular:L,diz:o.diz,ilk:o.ilk,anlayis:0,pas:1,pres:1,sert:1,...x}};
const U=Object.keys(LY['TR-2005']).map(u=>{const t=tk(u);return[u,M.guc(t.oyuncular,t.ilk,t.diz)]}).sort((a,b)=>b[1]-a[1]);
const [g,z]=[[U[1][0],U[U.length-3][0]],[U[8][0],U[9][0]]][+process.argv[2]||0];const N=900;
const dene=(a,b,x,et)=>{let p=0,w=0,gf=0,ga=0;for(let i=0;i<N;i++){const m=M.hizli(tk(a,x),tk(b));const A=m.tk[0].gol,B=m.tk[1].gol;p+=A>B?3:A===B;w+=A>B;gf+=A;ga+=B}console.log(et.padEnd(26),(p/N).toFixed(2),'%'+Math.round(w/N*100),(gf/N).toFixed(2)+'-'+(ga/N).toFixed(2))};
const V=[['dengeli',{}],['çok savunma',{anlayis:-2}],['savunma',{anlayis:-1}],['hücum',{anlayis:1}],['çok hücum',{anlayis:2}],['kısa',{pas:0}],['uzun',{pas:2}],['geride bekle',{pres:0}],['yüksek pres',{pres:2}],['sav+uzun+geri',{anlayis:-1,pas:2,pres:0}]];
const yon=process.argv[3];const [a,b]=yon==='z'?[z,g]:[g,z];console.log(a,'-',b,U.find(x=>x[0]===a)[1].toFixed(1),U.find(x=>x[0]===b)[1].toFixed(1));for(const [et,x] of V)dene(a,b,x,et);
