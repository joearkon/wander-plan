import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {kit} from './city_life.mjs?v=043';
import {crossingAirbus} from './crossing_airbus.mjs';

// Thin wingtip vortices. The near end stays attached to the sharklet,
 // then the core widens, curls down and disperses in the wake.
function wingVortices(jet){
 const time={value:0};
 const material=new T.ShaderMaterial({uniforms:{time},transparent:true,depthWrite:false,
  vertexShader:`#include <common>
   #include <logdepthbuf_pars_vertex>
   uniform float time; varying float along,edge;
   void main(){
    along=uv.x;float side=sign(position.x);
    vec3 p=position;
    p.y+=along*(.45*sin(11.*along-time*2.)-.9*along);
    p.x+=side*along*.35*sin(15.*along-time*1.6);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    edge=max(0.,dot(normalize(normalMatrix*normal),normalize(-eye.xyz)));
    gl_Position=projectionMatrix*eye;
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`#include <logdepthbuf_pars_fragment>
   varying float along,edge;
   void main(){
     #include <logdepthbuf_fragment>
    float opacity=.48*edge*smoothstep(0.,.055,along)*(1.-smoothstep(.20,1.,along));
    gl_FragColor=vec4(.91,.96,1.,opacity);
    #include <colorspace_fragment>
   }`});
 for(const side of [-1,1]){
  const path=new T.CatmullRomCurve3([new T.Vector3(side*17.7,.3,-5.6),new T.Vector3(side*18.1,.16,-12),
   new T.Vector3(side*18.6,-.18,-24),new T.Vector3(side*19.2,-.8,-41)]);
  const g=new T.TubeGeometry(path,32,1,12,false),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
   const u=g.attributes.uv.getX(i),center=path.getPointAt(u);
   const p=new T.Vector3().fromBufferAttribute(pos,i).sub(center).multiplyScalar(.085+.68*u).add(center);
   pos.setXYZ(i,p.x,p.y,p.z);
  }
  jet.add(new T.Mesh(g,material));
 }
 return time;
}

export async function morningCrossing(scene){
 const root=new T.Group();
 root.position.set(-100,650,-80);root.rotation.y=31.3*Math.PI/180;
 const set=new T.Group();set.position.set(152,0,406);root.add(set);scene.add(root);
 const k=kit(),box=k.box, metal=0x565e62, lampCase=0x41484b;
 const rod=(a,b,r,color)=>{
  const v=new T.Vector3(...a),delta=new T.Vector3(...b).sub(v);
  const rotation=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize()));
  v.addScaledVector(delta,.5);box(v.x,v.y,v.z,r,delta.length(),r,color,rotation.x,rotation.y,rotation.z);
 };
 for(const z of [-48,-24,0,24]){
  box(10.4,5.4,z,.29,10.8,.29,metal);box(10.4,9.7,z,3.6,.18,.23,metal);
  for(const dx of [-1.45,-.48,.48,1.45]){
   for(let j=0;j<3;j++)box(10.4+dx,9.9+j*.13,z,.19-j*.022,.09,.19,0x9caaa6);
   if(z<24)for(let j=0;j<8;j++){
    const point=t=>[10.4+dx,10.27-1.8*t*(1-t),z+24*t];
    rod(point(j/8),point((j+1)/8),.043,0x373d43);
   }
  }
 }
 for(let j=0;j<16;j++)box(-7.5+j,.43,1.6,.46,.035,3.2,0xe4e3d8);
 box(5.8,6.15,0,9.2,.21,.21,metal);rod([7.5,6.2,0],[10.4,7.5,0],.14,metal);
 box(2.1,6,0,2.18,.83,.46,lampCase);
 function lens(x,color){
  const rim=new T.Mesh(new T.CylinderGeometry(.295,.295,.27,24).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:metal}));
  rim.position.set(x,6,.25);set.add(rim);
  const pane=new T.Mesh(new T.CircleGeometry(.245,24),new T.MeshBasicMaterial({color}));
  pane.position.set(x,6,.395);set.add(pane);return pane.material;
 }
 lens(1.43,0x213c38);lens(2.1,0x5c5031);const red=lens(2.77,0xff5646);
 box(8.35,5.17,.05,1.78,.14,.16,metal);
 box(7.65,4.91,.05,.66,1.07,.42,lampCase);
 const canvas=document.createElement('canvas');canvas.width=48;canvas.height=60;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#182427';ctx.fillRect(0,0,48,60);ctx.strokeStyle=ctx.fillStyle='#72eed4';ctx.lineWidth=4;
 ctx.beginPath();ctx.arc(25,13,4,0,2*Math.PI);ctx.fill();
 for(const line of [[[24,19],[21,32],[13,46]],[[21,32],[28,37],[33,47]],[[24,20],[31,29],[36,29]],[[23,20],[16,27],[12,27]]]){
  ctx.beginPath();line.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const walk=new T.Mesh(new T.PlaneGeometry(.56,.81),new T.MeshBasicMaterial({map}));walk.position.set(7.65,4.92,.27);set.add(walk);
 const sign=document.createElement('canvas');sign.width=384;sign.height=112;
 const ink=sign.getContext('2d');ink.fillStyle='#a4462f';ink.fillRect(0,0,384,112);
 ink.strokeStyle='#eadfc9';ink.lineWidth=3;ink.strokeRect(6,6,372,100);
 ink.fillStyle='#f6ead8';ink.font='bold 34px sans-serif';ink.fillText('第3新東京市',20,50);
 ink.font='29px sans-serif';ink.fillText('NERV   西4-75',20,89);
 const signMap=new T.CanvasTexture(sign);signMap.colorSpace=T.SRGBColorSpace;
 const plate=new T.Mesh(new T.PlaneGeometry(2.1,.62),new T.MeshStandardMaterial({map:signMap,roughness:.8}));
 plate.position.set(9.55,4.3,.24);set.add(plate);
 const fittings=await new GLTFLoader().loadAsync('/models/crossing-fittings.glb');
 set.add(fittings.scene);
 const streetGlow=new T.MeshStandardMaterial({color:0xffdf9c,emissive:0xffbb68,roughness:.32});
 const diffuser=new T.BoxGeometry(.75,.05,.26);
 for(const z of [-24,0,24]){
  const lamp=new T.Mesh(diffuser,streetGlow);lamp.position.set(7.72,8.817,z);set.add(lamp);
 }
 k.mesh(set);const jet=crossingAirbus();set.add(jet);
 const wakeTime=wingVortices(jet),probe=new T.Vector3();
 root.visible=false;root.updateMatrixWorld(true);
 return {hide(){root.visible=false;},projectExhaust(camera,segments){
  camera.updateMatrixWorld();jet.updateWorldMatrix(true,false);
  for(let i=0;i<2;i++){
   const x=i===0?-5.95:5.95,segment=segments[i];
   probe.set(x,-2.85,-.35).applyMatrix4(jet.matrixWorld).project(camera);
   segment.x=.5+.5*probe.x;segment.y=.5+.5*probe.y;
   probe.set(x,-4.7,-7.5).applyMatrix4(jet.matrixWorld).project(camera);
   segment.z=.5+.5*probe.x;segment.w=.5+.5*probe.y;
  }
 },flyby(p,target,seconds,departing){
  root.visible=jet.visible=true;wakeTime.value=seconds;
  // One flight path across both edits, measured in the crossing's local axes.
  const travel=23*seconds;
  // Follow the open boulevard, climbing past its lower rooftops.
  jet.position.set(3+.7*seconds,85+.36*travel,travel-84);
  jet.rotation.order='YXZ';
  jet.rotation.set(-Math.atan2(.36*23,Math.hypot(.7,23)),Math.atan2(.7,23),0);
  if(departing){
   p.set(2,40,-82);
   target.copy(jet.position);target.y-=17;
  }else{
   p.set(5.4,2.1,4.7);
   target.copy(jet.position);target.x+=5;target.y-=6;
  }
  set.localToWorld(p);set.localToWorld(target);
 },frame(p,target,flight,t){
  root.visible=true;jet.visible=flight;
  const seconds=flight?5+t*8.17:t*5;
  const pulse=.5+.5*Math.cos(seconds*Math.PI);
  red.color.setRGB(.52+.48*pulse,.014+.07*pulse,.009+.035*pulse);
  streetGlow.emissiveIntensity=.22+.78*pulse;
  if(flight){
   p.set(5.4,2.1,4.7);target.set(4.7,7.0,-.4);
      // Approach through the right-hand sky above the signal, then pass overhead.
   const forward=224-280*t,side=.30*forward+4;
   const length=Math.hypot(.7,5.1),fx=-.7/length,fz=-5.1/length;
   jet.position.set(p.x+fx*forward-fz*side,68,p.z+fz*forward+fx*side);
   jet.rotation.y=Math.atan2(-fx+.30*fz,-fz-.30*fx);
  }else{p.set(1.8,2.6,15-t*2);target.set(4.5,3.55,0);}
  set.localToWorld(p);set.localToWorld(target);
 }};
}

