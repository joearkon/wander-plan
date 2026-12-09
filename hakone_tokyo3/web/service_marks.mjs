import * as T from 'three';

// One transparent atlas for the cast iron, gutter grilles and paired tyre scuffs.
export function serviceMarks(scene, ground, collectors, factories) {
  const size=256, canvas=document.createElement('canvas');
  canvas.width=size*9;canvas.height=size;
  const c=canvas.getContext('2d');
  c.translate(128,128);
  for(const [r,color] of [[105,'#444644'],[95,'#81807a'],[91,'#353936'],[86,'#636762']]){
    c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fillStyle=color;c.fill();
  }
  c.save();c.beginPath();c.arc(0,0,81,0,2*Math.PI);c.clip();
  c.rotate(.65);c.strokeStyle='#454945';c.lineWidth=4;
  for(let i=-120;i<121;i+=16){c.beginPath();c.moveTo(i,-115);c.lineTo(i,115);c.moveTo(-115,i);c.lineTo(115,i);c.stroke();}
  c.restore();
  for(const x of [-65,65]){c.fillStyle='#292d2b';c.fillRect(x-3,-10,6,20);}
  c.setTransform(1,0,0,1,256,0);
  c.fillStyle='#777974';c.fillRect(16,16,224,224);
  c.fillStyle='#373d3e';c.fillRect(30,22,196,212);
  c.fillStyle='#777a72';for(let y=24;y<234;y+=11)c.fillRect(33,y,190,4);
  c.fillRect(124,22,6,212);
  c.setTransform(1,0,0,1,512,0);
  let seed=231;
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  for(const x of [54,170])for(let j=0;j<44;j++){
    const shift=(rand()-.5)*19, start=rand()*60, end=200+rand()*54;
    const gradient=c.createLinearGradient(0,start,0,end);
    gradient.addColorStop(0,'rgba(36,33,31,0)');gradient.addColorStop(.33,'rgba(36,33,31,.075)');
    gradient.addColorStop(.72,'rgba(44,39,35,.09)');gradient.addColorStop(1,'rgba(36,33,31,0)');
    c.strokeStyle=gradient;c.lineWidth=1+rand()*3;c.beginPath();c.moveTo(x+shift,start);
    c.bezierCurveTo(x+shift+2,90,x+shift+5,155,x+shift+32,end);c.stroke();
  }
  for(let i=0;i<6;i++){
    c.setTransform(1,0,0,1,(3+i)*size,0);
    c.fillStyle='#c5bc9f';c.font='bold 74px monospace';c.textAlign='center';
    c.fillText('SC-0'+(i+1),128,154);
    c.fillRect(21,170,214,4);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const pos=[],uv=[];
  function stamp(tile,x,z,width,length,angle,height,datum){
    const cs=Math.cos(angle),sn=Math.sin(angle),steps=Math.ceil(length/3);
    for(let i=0;i<steps;i++)for(const [u,k] of [[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){
      const v=(i+k)/steps,a=(u-.5)*width,b=(v-.5)*length;
      const px=x+a*cs+b*sn,pz=z-a*sn+b*cs;
      pos.push(px,(datum??ground(px,pz))+height,pz);
      uv.push((tile+.005+.99*u)/9,.005+.99*v);
    }
  }
  collectors.forEach(({receiver:[x,,z]},i)=>{
    const a=.23+i*1.91,cs=Math.cos(a),sn=Math.sin(a);
    const y=ground(x,z);
    stamp(3+i,x+7+i%2*2,z+47,10,10,0,.16,y);
    stamp(0,x+cs*43,z+sn*43,2.7,2.7,a,.13,y);
    stamp(1,x+cs*46,z+sn*46,1.2,9+i%3*2,-a,.14,y);
    stamp(2,x+cs*50,z+sn*50,4.8,22+i%3*3,-a,.15,y);
  });
  factories.forEach(([x,z,w,d],i)=>{
    const side=i%2?1:-1, lane=z+d*.56+7;
    stamp(0,x+side*w*.36,lane+2.5,2.45,2.45,i*.49,.62);
    stamp(1,x-side*w*.22,lane+3.8,.95,7+i%3*2,Math.PI/2,.60);
    stamp(2,x+side*w*.09,lane-1,4.1,13+i%3*.9,side*.19,.59);
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const material=new T.MeshStandardMaterial({map,roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const marks=new T.Mesh(g,material);marks.name='Collector service covers, drains and tyre marks';marks.receiveShadow=true;scene.add(marks);
}
