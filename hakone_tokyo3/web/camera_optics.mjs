import * as T from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

// Read the existing logarithmic scene depth before bloom and tone mapping.
export function optics(composer,camera,controls,renderer,onDolly){
 const query=new URLSearchParams(location.search);
 const depths=['all','near','far','pick'],defaultFocus='all',defaultBlur=50;
 const ui=document.createElement('section');
 ui.id='optics';ui.setAttribute('aria-labelledby','lens-title');ui.innerHTML=`
 <div class="lens-heading"><button type="button" id="lens-toggle" aria-controls="lens-fields" aria-expanded="false"><span id="lens-title" data-zh="摄影镜头" data-en="Lens & focus">摄影镜头</span></button><output for="mm" id="lensValue"></output></div>
 <div class="optic-row">${['机位','广角','标准','长焦'].map((v,i)=>'<button data-mm="'+[0,24,50,105][i]+'" data-zh="'+v+'" data-en="'+['Auto','Wide','50','Tele'][i]+'">'+v+'</button>').join('')}</div>
 <input id="mm" aria-label="焦距 Focal length" type="range" min="24" max="200" step="1">
 <div class="lens-fields" id="lens-fields" hidden><div class="optic-row"><button data-dolly=".65" data-zh="近景 · 推近" data-en="Move closer">近景 · 推近</button><button data-dolly="1.54" data-zh="远景 · 拉远" data-en="Move away">远景 · 拉远</button></div>
 <div class="optic-row">${['全清','近焦','远焦','点选'].map((v,i)=>'<button data-focal="'+depths[i]+'" data-zh="'+v+'" data-en="'+['All','Near','Far','Pick'][i]+'">'+v+'</button>').join('')}</div>
 <label><span data-zh="虚化" data-en="Blur">虚化</span><input aria-label="虚化 Blur" id="iris" type="range" min="0" max="100" value="${defaultBlur}" style="min-width:0"><output for="iris" id="irisValue"></output></label>
 <small hidden data-zh="点击景物对焦，拖动仍可转向" data-en="Tap to focus. Drag to orbit.">点击景物对焦，拖动仍可转向</small></div>`;
 document.querySelector('#lens-slot').replaceWith(ui);
 const $=sel=>ui.querySelector(sel);
 function showFocus(open){
   $('#lens-fields').hidden=!open;
   $('#lens-toggle').setAttribute('aria-expanded',String(open));
 }
 $('#lens-toggle').onclick=()=>showFocus($('#lens-fields').hidden);
 const pass=new ShaderPass({
   uniforms:{tDiffuse:{value:null},depthMap:{value:null},focusPt:{value:new T.Vector2(.5,.5)},
     background:{value:1},distanceM:{value:20},blur:{value:1},farLog:{value:Math.log2(camera.far+1)},px:{value:new T.Vector2()}},
   vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
    varying vec2 uv0;uniform sampler2D tDiffuse,depthMap;uniform vec2 focusPt,px;
    uniform float background,distanceM,blur,farLog;
    float depth(vec2 p){return max(1.,exp2(farLog*texture2D(depthMap,p).r)-1.);}
    void main(){
      float z=depth(uv0),f=distanceM<0.?depth(focusPt):distanceM;
      float r=blur*(z>f?background:1.)*clamp(abs(1.-f/z)-.13,0.,1.);
      vec4 c=texture2D(tDiffuse,uv0);
      if(r>.54){
        float sum=1.;
        for(int i=0;i<28;i++){
          float a=float(i)*2.399963;
          vec2 p=clamp(uv0+px*r*sqrt((float(i)+.5)/28.)*vec2(cos(a),sin(a)),px,1.-px);
          // Prevent sharply focused foreground silhouettes bleeding into a blurred skyline.
          float w=z>f?smoothstep(.84,1.16,depth(p)/f):1.;
          c+=texture2D(tDiffuse,p)*w;sum+=w;
        }
        c/=sum;
      }
      gl_FragColor=c;
    }`
 });
 pass.enabled=false;pass.material.depthTest=pass.material.depthWrite=false;
 const render=pass.render.bind(pass),u=pass.uniforms;
 let filmDepth=null,filmBackground=.08,distance=0,mode='all',native=0,lastReadout='';
 pass.render=(renderer,write,read,...args)=>{
   u.depthMap.value=read.depthTexture;
   u.px.value.set(1/read.width,1/read.height);
   u.blur.value=read.height*.013*Number($('#iris').value)/100*T.MathUtils.clamp(Math.sqrt((distance||native)/65),.61,1.4);
   const scale=camera.position.distanceTo(controls.target);
   u.background.value=filmDepth!==null?filmBackground:mode==='far'?.08:1;u.distanceM.value=filmDepth??(mode==='pick'?-1:mode==='far'?scale*3.3:scale*.72);
   render(renderer,write,read,...args);
 };
 composer.insertPass(pass,1);
 function update(mm,setting){
   filmDepth=null;distance=mm>0?T.MathUtils.clamp(mm,24,200):0;
   mode=depths.includes(setting)?setting:defaultFocus;
   $('#irisValue').textContent=(mode==='all'?0:$('#iris').value)+'%';
   for(const b of ui.querySelectorAll('[data-mm],[data-focal]'))b.setAttribute('aria-pressed',b.dataset.focal?b.dataset.focal===mode:Number(b.dataset.mm)===distance);
   $('small').hidden=mode!=='pick';$('#iris').disabled=mode==='all';
   pass.enabled=mode!=='all'&&+$('#iris').value>0;
   if(pass.enabled)for(const target of [composer.renderTarget1,composer.renderTarget2]){
     if(target.depthTexture)continue;
     target.dispose();
     target.depthTexture=new T.DepthTexture(target.width,target.height,T.UnsignedIntType);
   }
   lastReadout='';
 }
 $('#mm').oninput=e=>update(+e.target.value,mode);
 $('#iris').oninput=()=>update(distance,mode);
 ui.onclick=e=>{
   if(e.target.dataset.dolly)onDolly(Number(e.target.dataset.dolly));
   if(e.target.dataset.mm!==undefined)update(+e.target.dataset.mm,mode);
   if(e.target.dataset.focal)update(distance,e.target.dataset.focal);
 };
 const canvas=renderer.domElement;
 let down;
 canvas.addEventListener('pointerdown',e=>{down=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null;});
 canvas.addEventListener('pointerup',e=>{
   if(mode!=='pick'||!down||Math.hypot(down[0]-e.clientX,down[1]-e.clientY)>5)return;
   const rect=canvas.getBoundingClientRect();
   u.focusPt.value.set((e.clientX-rect.left)/rect.width,1-(e.clientY-rect.top)/rect.height);
   const mark=document.createElement('div');mark.className='focus-ring';
   mark.style.left=e.clientX+'px';mark.style.top=e.clientY+'px';document.body.append(mark);
   setTimeout(()=>mark.remove(),750);
 });
 update(Number(query.get('mm')),query.get('focus'));
 showFocus(distance!==0||query.has('focus')||query.has('lens'));
 return {
   focusFilm(depth,background=.08,aperture=90){
     if(filmDepth===null){$('#iris').value=aperture;update(0,'far');}
     filmDepth=depth;filmBackground=background;
   },
   get depthEnabled(){return pass.enabled;},
   reset(){$('#iris').value=defaultBlur;u.focusPt.value.set(.5,.5);update(0,defaultFocus)},
   frame(baseZoom){
     // Match Tokyo-III shot presets, which use a 24 mm vertical film gate.
     native=12*baseZoom/Math.tan(T.MathUtils.degToRad(camera.fov*.5));
     const mm=distance||native,zoom=baseZoom*mm/native;
     if(Math.abs(zoom-camera.zoom)>1e-7){camera.zoom=zoom;camera.updateProjectionMatrix();}
     const value=Math.round(mm)+' mm';
     if(value!==lastReadout){$('#lensValue').textContent=value;$('#mm').value=Math.round(mm);lastReadout=value;}
   }
 };
}
