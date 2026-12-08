import * as T from 'three';

export function passengerWindow(){
 const cabin=new T.Group();
 function finish(color){
  return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.42,roughness:.63});
 }
 const lining=finish(0xabb2ad),metal=finish(0x879a9f),seal=finish(0x424c4c),seat=finish(0x617e80);
 function box(x,y,z,w,h,d,mat){
  const obj=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
  obj.position.set(x,y,z);cabin.add(obj);
 }
 function rounded(path,w,h,r){
  const x=w/2,y=h/2;
  path.moveTo(-x+r,-y);path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r);
  path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y);path.lineTo(-x+r,y);
  path.quadraticCurveTo(-x,y,-x,y-r);path.lineTo(-x,-y+r);path.quadraticCurveTo(-x,-y,-x+r,-y);
 }
 function surround(w,h,r,iw,ih,ir,z,depth,mat){
  const outline=new T.Shape(),hole=new T.Path();rounded(outline,w,h,r);rounded(hole,iw,ih,ir);
  outline.holes.push(hole);
  const mesh=new T.Mesh(new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:10}),mat);
  mesh.position.set(0,2.62,z);cabin.add(mesh);
 }
 surround(4.13,2.86,.04,3.61,1.98,.17,1.39,.10,lining);
 surround(3.63,2.0,.18,3.54,1.90,.14,1.36,.065,metal);
 surround(3.55,1.91,.145,3.50,1.86,.12,1.38,.05,seal);
 for(const side of [-1,1]){
  box(side*3.3,2.62,1.46,2.49,2.85,.14,lining);
 }
 box(0,1.60,1.33,3.63,.045,.22,metal);
 box(0,1.41,1.21,3.48,.31,.15,seat);
 box(0,3.85,1.25,9,.18,.7,lining);
 const rod=new T.Mesh(new T.CylinderGeometry(.022,.022,8,12),metal);
 rod.rotation.z=Math.PI/2;rod.position.set(0,3.55,.96);cabin.add(rod);
 for(const x of [-1.8,1.54,2.35]){
  box(x,3.45,.96,.031,.18,.027,seal);
  const ring=new T.Mesh(new T.TorusGeometry(.095,.014,8,32),finish(0xd4cbbb));
  ring.position.set(x,3.28,.96);cabin.add(ring);
 }

 // Paint the opposite side of the carriage as seen in the glass. Project the
 // reflected sightline into this virtual plane so the highlights track the eye.
 const c=document.createElement('canvas');c.width=1024;c.height=512;
 const g=c.getContext('2d');
 for(const x of [30,365,700]){
  g.shadowBlur=7;g.shadowColor='#f4deb9';g.fillStyle='#edd9af';g.fillRect(x,82,245,3);
 }
 g.shadowBlur=0;g.strokeStyle='#bdbdb0';g.lineWidth=2;
 for(let x=45;x<1024;x+=110){
  g.beginPath();g.moveTo(x,92);g.lineTo(x,114);g.stroke();g.beginPath();g.ellipse(x,122,6,8,0,0,Math.PI*2);g.stroke();
 }
 g.strokeStyle='#849397';g.lineWidth=3;
 for(let x=0;x<1024;x+=254){g.beginPath();g.roundRect(x+8,142,234,180,12);g.stroke();}
 const texture=new T.CanvasTexture(c);texture.wrapS=T.RepeatWrapping;
 const glass=new T.Mesh(new T.PlaneGeometry(3.52,1.89),new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{reflection:{value:texture}},
  vertexShader:`varying vec3 localEye;varying vec3 pane;
  void main(){pane=position;localEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D reflection;varying vec3 localEye;varying vec3 pane;
  void main(){vec3 ray=normalize(pane-localEye);vec2 hit=pane.xy+ray.xy*1.8/max(abs(ray.z),.25);
  vec4 r=texture2D(reflection,vec2(.5+hit.x/8.,.5+hit.y/3.8));
  float highlight=.20*r.a;gl_FragColor=vec4(mix(vec3(.12,.21,.24),r.rgb,r.a),.025+highlight);
  #include <colorspace_fragment>
  }`
 }));
 glass.position.set(0,2.62,1.434);cabin.add(glass);
 cabin.visible=false;return cabin;
}
