// Eşleşmeye özel taktik öğütleri işe yarıyor mu: node araclar/ogut_dene.js hava|hiz|pas|frikik [maç]
const fs=require('fs'),K_=__dirname+'/../oyun/';global.window=global;const LY={};global.LIGYIL=(k,d)=>LY[k]=d;const M=require(K_+'motor.js');
const F=['TR-1999','TR-2005','EN-2004','ES-2011'];for(const f of F)(0,eval)(fs.readFileSync(K_+'sezon/'+f+'.js','utf8'));
const T=[];for(const k in LY)for(const u in LY[k]){const L=LY[k][u].map(a=>M.oyuncu(a.slice(0,8))),o=M.otoDiz(L);T.push({u,L,o,g:M.guc(L,o.ilk,o.diz),s:M.DIZ[o.diz].map((s,i)=>({m:s.m,o:L[o.ilk[i]]}))})}
const mk=(t,x={})=>({ad:t.u,oyuncular:t.L,diz:t.o.diz,ilk:t.o.ilk,anlayis:0,pas:1,pres:1,sert:1,...x});
const av=(t,ms,f)=>{const q=t.s.filter(q=>ms.includes(q.m)).map(q=>f(q.o));return q.reduce((a,b)=>a+b,0)/(q.length||1)},mx=(t,ms,f)=>Math.max(...t.s.filter(q=>ms.includes(q.m)).map(q=>f(q.o)));
const O={hava:(a,b)=>mx(a,['SF'],o=>o.yt.k)-av(b,['STP'],o=>o.yt.k), hiz:(a,b)=>mx(b,['SF','KNT'],o=>o.oz[0])-av(a,['STP'],o=>o.oz[0]), pas:(a,b)=>-av(b,['STP','BEK','DOS','OS'],o=>(o.oz[2]+o.oz[3])/2)+a.g, frikik:(a,b)=>mx(b,['SF','KNT','OOS','OS','DOS','BEK','STP'],o=>o.yt.f)};
const V={hava:[{},{pas:2},{pas:0}],hiz:[{},{pres:0},{pres:2}],pas:[{},{pres:2},{pres:0}],frikik:[{},{sert:0},{sert:2}]}[process.argv[2]],f=O[process.argv[2]];
const P=[];for(const a of T)for(const b of T)if(a!==b&&Math.abs(a.g-b.g)<3)P.push([a,b,f(a,b)]);P.sort((x,y)=>y[2]-x[2]);const N=+process.argv[3]||1500;
for(const [ad,L] of [['yüksek fark',P.slice(0,60)],['düşük fark',P.slice(-60)]])for(const x of V){let p=0,g=0,y=0;for(let i=0;i<N;i++){const [a,b]=L[i%60],m=M.hizli(mk(a,x),mk(b)),A=m.tk[0].gol,B=m.tk[1].gol;p+=A>B?3:A===B;g+=A;y+=B}console.log(process.argv[2],ad,(L.reduce((s,q)=>s+q[2],0)/60).toFixed(0),JSON.stringify(x),'puan',(p/N).toFixed(2),(g/N).toFixed(2)+'-'+(y/N).toFixed(2))}
