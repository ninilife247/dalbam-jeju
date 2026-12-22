// Orthographic turntable, drawing polygon faces in depth order.
function model(c,id,angle=0,paint=0){
 const g=c.getContext('2d'),faces=[],a=angle*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),wood=['#b78354','#754736','#b2a692'][paint],iv=['#fff4df','#a5ac8b','#ddafb0'][paint],gold='#d89e52',ink='#302922'
 function pt(x,y,z){let u=x*ca-z*sa,v=z*ca+x*sa;return [u,-.935*y+.355*v,.355*y+.935*v]}
 function poly(v,col,k=1){let b=parseInt(col.slice(1),16);faces.push([v,v.reduce((n,p)=>n+p[2],0)/v.length,'rgb('+[16,8,0].map(j=>Math.round((b>>j&255)*k)).join(',')+')'])}
 function box(x,y,z,w,h,d,m){
 let v=Array.from({length:8},(_,i)=>pt(x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,z+(i&4?.5:-.5)*d));
 [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[2,3,7,6],[0,1,5,4]].forEach((f,i)=>poly(f.map(n=>v[n]),m,[.76,.93,.84,.71,1.11,.62][i]))
 }
 function round(x,y,z,r,t,h,m){
 let ring=(rr,yy)=>Array.from({length:32},(_,i)=>pt(x+rr*Math.cos(i*Math.PI/16),yy,z+rr*Math.sin(i*Math.PI/16))),lo=ring(r,y),hi=ring(t,y+h);
 for(let i=0;i<32;i++){let j=(i+1)%32;poly([lo[i],lo[j],hi[j],hi[i]],m,.87+.21*Math.sin(i*Math.PI/16+a-.65))}
 poly(hi,m,1.05)
 }
 function dome(y,r,col){for(let j=0;j<10;j++)round(0,y+j*r/10,0,r*Math.sqrt(1-(j/10)**2),r*Math.sqrt(1-((j+1)/10)**2),r/10,col)}
 function legs(w,d,h){for(let x of [-w,w])for(let z of [-d,d])box(x,h/2,z,.085,h,.085,wood)}
 switch(id){
 case 0:round(0,0,0,.30,.35,.05,iv);round(0,.05,0,.35,.35,.12,iv);round(0,.17,0,.35,.21,.59,iv);dome(.76,.78,iv);break
 case 1:round(0,0,0,.4,.4,.08,gold);round(0,0,0,.026,.026,2,gold);round(0,1.9,0,.63,.29,.65,iv);break
 case 2:round(0,1,0,.014,.014,1,ink);dome(.62,.62,iv);for(let j=0;j<8;j++)round(0,j*.0775,0,.62*Math.sqrt(1-((8-j)/8)**2),.62*Math.sqrt(1-((7-j)/8)**2),.0775,iv);break
 case 3:case 23:for(let i=0;i<60;i++)box(.55*Math.sin(i*.105),.58+.55*Math.cos(i*.105),0,.09,.09,.16,id==3?gold:wood);box(0,.58,0,.94,.94,.14,id==3?gold:iv);if(id==23){box(0,.72,.1,.03,.32,.04,ink);box(.17,.58,.1,.35,.03,.04,ink)}break
 case 4:legs(.69,.89,.19);box(0,.24,0,1.58,.14,2,wood);box(0,.63,-.95,1.56,.8,.13,'#ba9d85');box(0,.4,.07,1.49,.26,1.8,iv);break
 case 5:case 6:case 7:case 8:case 9:case 11:
 let d=[1.9,.65,1.8,1.9,.8,2][id-5]||2,h=id==11?.025:id==7?.09:.26;
 box(0,h/2,0,1.5,h,d,iv);if(id==6||id==9)box(0,h,0,1.49,.1,d*.68,iv);if(id==8)box(0,h,.65,1.5,.09,.44,iv);break
 case 10:for(let j=0;j<19;j++)round((j-9)*.086,0,j%2*.06,.075,.062,2,iv);break
 case 12:legs(.49,.34,.55);box(0,.49,0,1.11,.4,.81,wood);box(0,.5,.42,.95,.29,.04,wood);box(0,.54,.46,.32,.035,.05,ink);break
 case 13:legs(.51,.38,.69);box(0,.39,0,1,.21,.92,wood);box(0,.81,-.4,1,.73,.18,wood);for(let x of [-.51,.51])box(x,.72,0,.12,.09,1,wood);break
 case 14:legs(.53,.18,2);for(let j=0;j<5;j++)box(0,.1+j*.46,0,1.16,.05,.44,wood);break
 case 15:legs(.72,.28,.85);box(0,.86,0,1.6,.2,.67,wood);box(0,1.4,-.22,.86,.86,.07,'#bbc3c4');break
 case 16:case 17:case 18:case 19:
 round(0,0,0,.36,.36,id===19?.08:id===17?1:.58,id===19?iv:'#92512a');
 if(id===16||id===19)for(let j=0;j<(id==16?6:1);j++)round((j-2)*.05,.08,0,.012,.01,1.38+.12*Math.cos(j),ink)
 if(id==17){round(0,1,0,.15,.15,.25,ink);box(0,1.27,0,.13,.15,.16,ink)}
 if(id==18)round(0,.58,0,.065,0,.24,'#ffca55');break
 case 20:box(0,.37,0,1.5,.74,.62,wood);box(0,.37,.32,1.36,.6,.02,iv);break
 case 21:round(0,0,0,.52,.52,.62,iv);round(0,.62,0,.37,.37,.01,'#b3a28e');break
 case 22:box(0,.13,0,1.5,.23,1.23,wood);round(-.12,.25,0,.55,.55,.045,ink);round(-.12,.3,0,.14,.14,.02,iv);box(.55,.34,0,.04,.05,.91,gold)
 }
 let pts=faces.flatMap(f=>f[0]),range=i=>[Math.min(...pts.map(p=>p[i])),Math.max(...pts.map(p=>p[i]))], [x,X]=range(0),[y,Y]=range(1),k=490/Math.max(X-x,Y-y);
 g.clearRect(0,0,640,640);g.save();g.translate(320,320);g.scale(k,k);g.translate(-(x+X)/2,-(y+Y)/2);g.lineWidth=.66/k;
 faces.sort((a,b)=>a[1]-b[1]).forEach(([v,z,col])=>{g.beginPath();v.forEach(p=>g.lineTo(p[0],p[1]));g.closePath();g.fillStyle=g.strokeStyle=col;g.fill();g.stroke()});g.restore()
}
