// Original idle artwork. It is drawn once and does not use any frames from the file.
(() => {
  const canvas=document.getElementById('landscape');
  const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  if (!c) return;
  const W=1200,H=652,R=1.5,L=436,X=875,Y=166;
  canvas.width=W*R;canvas.height=H*R;
  c.scale(R,R);
  let seed=798071;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function fill(y1,y2,...colors){
    const g=c.createLinearGradient(0,y1,0,y2);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
  }
  function light(x,y,r1,r2,color,soft=0){
    c.save();c.translate(x,y);c.scale(r1,r2);
    const g=c.createRadialGradient(0,0,soft,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    box(-1,-1,2,2,g);c.restore();
  }
  function shape(pts,color){
    c.fillStyle=color;c.beginPath();c.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
    c.closePath();c.fill();
  }
  box(0,0,W,H,fill(0,L,'#09152a','#10304a','#176077','#63b9b4','#ffe3b2'));
  light(X,302,496,382,'#61e0d05c');
  light(X,Y,374,300,'#8eece850');
  light(X,341,342,105,'#ffeaabaa');
  // High cloud bands and a sparse star field.
  for(let i=0;i<78;i++){
    const x=405+rnd()*800,y=162+rnd()*178;
    light(x,y,22+110*rnd(),.9+3*rnd(),'#97edea12');
  }
  for(let i=0;i<880;i++){
    const x=rnd()*W,y=rnd()*324,r=.21+Math.pow(rnd(),8)*.91;
    c.globalAlpha=(1-y/330)*(.25+.75*rnd());
    if(r>.89)light(x,y,5,5,'#c1fff997');
    box(x,y,r,r,'#edffff');
  }
  c.globalAlpha=1;
  light(X,Y,190,190,'#a8f6e75e',.17);
  light(X,Y,104,104,'#efffdb5c',.35);
  c.beginPath();c.arc(X,Y,55,0,Math.PI*2);c.fillStyle=fill(Y-55,Y+55,'#ffffe9','#edfbdc','#caf3dd');c.fill();
  for(let i=0;i<8;i++){
    const x=780+rnd()*235,y=194+rnd()*58;
    light(x,y,50+rnd()*110,.5+2*rnd(),'#e0ffd837');
  }
  function ridge(points,rough){
    const out=[points[0]];
    function divide(a,b,z){
      if(b[0]-a[0]<1.25){out.push(b);return;}
      const m=[(a[0]+b[0])/2,(a[1]+b[1])/2+(rnd()-.5)*z];
      divide(a,m,z*.60);divide(m,b,z*.60);
    }
    for(let i=1;i<points.length;i++)divide(points[i-1],points[i],rough*Math.sqrt((points[i][0]-points[i-1][0])/80));
    return out;
  }
  function peak(points,rough,col,base=L+1){
    const path=ridge(points,rough);
    shape([...path,[points.at(-1)[0],base],[points[0][0],base]],col);
    return path;
  }
  peak([[0,207],[466,232],[578,281],[641,216],[714,303],[767,277],[826,315],[839,311],[907,348],[935,331],[948,334],[1001,283],[1022,294],[1120,174],[1200,251]],22,fill(233,412,'#236579','#6db2b4','#cae0bf'));
  peak([[0,250],[480,157],[537,217],[558,207],[648,296],[681,274],[720,316],[772,329],[831,367],[882,351],[906,365],[977,308],[996,307],[1039,245],[1106,286],[1150,243],[1200,300]],23,fill(207,420,'#103951','#2b7988','#8bc3bd'));
  light(865,388,325,70,'#a8e5ce87');
  peak([[0,202],[500,210],[553,262],[606,264],[680,322],[709,327],[745,355],[822,382],[842,399],[903,410],[970,378],[990,346],[1019,341],[1045,313],[1076,315],[1133,236],[1154,251],[1200,193]],18,fill(239,L,'#0a2a42','#145169','#53a0a1'));
  light(815,410,328,57,'#8dc5bd80');
  function pine(x,y,h,col){
    const w=h*(.10+rnd()*.095),lean=(rnd()-.5)*w*.44;
    const a=[[x+lean,y-h]],b=[[x+lean,y-h]];
    for(let j=0;j<15;j++){
      const t=.08+j*.06, cx=x+(1-t)*lean,cy=y-h+t*h,v=w*(.12+t*.93);
      for(const side of [1,-1]){
        const line=side===1?a:b;
        line.push([cx+side*v*(.18+rnd()*.3),cy]);
        line.push([cx+side*v*(.56+rnd()*.45),cy+h*(.012+rnd()*.06)]);
        line.push([cx+side*v*(.42+rnd()*.2),cy+h*.045]);
      }
    }
    shape([...a,...b.reverse()],col);box(x-w*.047,y-h*.19,w*.094,h*.2,col);
  }
  function hillside(points,rough,col,min,max,step){
    const path=peak(points,rough,col);
    for(let i=0;i<path.length;i+=step){
      const [x,y]=path[i]; if(x<280)continue;
      const h=min+rnd()*(max-min);
      pine(x,y+h*.11,h,col);
    }
  }
  hillside([[0,235],[456,242],[568,290],[602,334],[655,349],[696,377],[765,401],[815,429],[875,435]],12,'#154458',3,12,2);
  hillside([[886,435],[968,401],[985,388],[1010,386],[1123,324],[1200,262]],10,'#114558',4,13,2);
  light(863,434,310,29,'#90c8b680');
  hillside([[0,291],[425,299],[486,343],[545,345],[590,365],[623,364],[685,401],[713,405],[753,430],[799,436]],9,'#0a2c3d',6,34,2);
  hillside([[938,436],[1001,417],[1036,414],[1070,397],[1150,333],[1200,312]],10,'#0c3140',7,30,2);
  light(X,433,420,13,'#d6efd58c');
  box(0,L,W,H-L,fill(L,H,'#3e8893','#0e4455','#081a2b'));
  const shore=document.createElement('canvas');shore.width=canvas.width;shore.height=L*R;
  shore.getContext('2d').drawImage(canvas,0,0);
  for(let i=0;i<(H-L)*R;i++){
    const dist=i/((H-L)*R), offset=Math.floor((rnd()-.5)*(2+dist*26));
    c.globalAlpha=.69-.53*dist;
    const sy=Math.floor(Math.max(0,L*R-i*1.6-(rnd()-.5)*(2+dist*18)-2));
    c.drawImage(shore,0,sy,shore.width,1,offset,L+i/R,W,1/R);
  }
  c.globalAlpha=1;
  light(X,463,144,126,'#caffe647');
  for(let i=0;i<3200;i++){
    const y=L+rnd()*(H-L),dist=(y-L)/(H-L),x=369+rnd()*860;
    box(x,y,(1+dist*3)*(2+rnd()*11),.2+rnd()*.88,rnd()<.5?'#7fced91e':'#031b2f32');
  }
  for(let i=0;i<300;i++){
    const z=rnd(),spread=(rnd()+rnd()-1)*(34+z*66),w=(rnd()+.25)*(8+z*34);
    c.globalAlpha=(1-z)*rnd()*.94;
    box(X+spread-w/2,L+z*174,w,.4+rnd()*.99,'#faffce');
  }
  c.globalAlpha=1;
  let edge=peak([[0,420],[393,412],[493,464],[610,499],[717,592],[801,630],[823,652]],14,'#081927',H);
  edge.forEach(([x,y],i)=>{if(i%7===0)pine(x,y+3,13+(826-x)*rnd()*.48,'#081927');});
  edge=peak([[930,652],[980,597],[1015,532],[1080,476],[1160,435],[1200,423]],13,'#071b29',H);
  edge.forEach(([x,y],i)=>{if(i%5===0)pine(x,y+4,17+(x-926)*rnd()*.57,'#071b29');});
  for(const [x,y,h] of [[1049,531,156],[1096,521,211],[1150,512,302],[1192,486,337],[1034,598,101],[1125,581,212],[712,630,152],[742,653,93],[651,628,202]])pine(x,y,h,'#061724');
  const near=peak([[0,451],[550,526],[635,585],[723,621],[831,643],[901,652],[1000,614],[1097,549],[1200,482]],10,'#051420',H);
  near.forEach(([x,y],i)=>{if(i%4===0 && (x<797||x>933)) pine(x,y+4,6+rnd()*49,'#051420');});
  const grain=c.getImageData(0,0,canvas.width,canvas.height);
  const data=grain.data;
  for(let i=0;i<data.length;i+=4){
    const variation=(rnd()+rnd()-1)*7;
    data[i]+=variation;data[i+1]+=variation;data[i+2]+=variation;
  }
  c.putImageData(grain,0,0);
})();
