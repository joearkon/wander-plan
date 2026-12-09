import * as T from 'three';

// Rasterise the actual water footprint, then retain only the interior of the main lake.
// The north inlet and its wharf have a clear approach.
export function addLakeMist(water, scene, state, sky) {
  const p = water.geometry.attributes.position, index = water.geometry.index;
  const points = Array.from({length:p.count}, (_, i) =>
    new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(water.matrixWorld));
  const bounds = new T.Box3().setFromPoints(points).expandByScalar(240);
  const width = bounds.max.x - bounds.min.x, depth = bounds.max.z - bounds.min.z;
  const size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.beginPath();
  for (let i = 0; i < (index?.count ?? p.count); i += 3) {
    for (let j = 0; j < 3; j++) {
      const v = points[index ? index.getX(i+j) : i+j];
      const x = size*(v.x-bounds.min.x)/width, y = size*(v.z-bounds.min.z)/depth;
      if (j === 0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.closePath();
  }
  ctx.fill();
  const soft = canvas.cloneNode(false), brush = soft.getContext('2d');
  brush.filter = 'blur(' + Math.max(2,150*size/Math.max(width,depth)) + 'px)';
  brush.drawImage(canvas,0,0);
  const mask = new T.CanvasTexture(soft);
  mask.flipY = false;
  const density = {dawn:1, rimDawn:.94, violetRim:.85, day:.28, sunset:.58, blue:.65, night:.35, midnight:.22};
  const uniforms = {mask:{value:mask},time:{value:0},strength:{value:1}, tint:{value:new T.Color()}};
  const material = new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 w;
      varying vec2 st;
      varying float level;
      attribute float fogLevel;
      void main(){
        w=position; st=uv; level=fogLevel;
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
        #include <logdepthbuf_vertex>
      }`,fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      varying vec3 w; varying vec2 st; varying float level;
      uniform sampler2D mask; uniform vec3 tint; uniform float strength,time;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        #include <logdepthbuf_fragment>
        vec2 q=(w.xz-vec2(time*1.8,time*.55))*.0028;
        float bank=texture2D(mask,st).a;
        float n=.65*noise(q)+.25*noise(q*2.4+level*.24)+.10*noise(q*5.);
        float mainLake=smoothstep(3430.,4000.,w.z);
        float approach=smoothstep(2110.,2700.,w.z);
        vec2 drift=w.xz-vec2(time*1.1,time*.38);
        vec2 wind=vec2(drift.x+.42*drift.y,drift.y-.42*drift.x);
        float ribbon=noise(wind*vec2(.0018,.009)+vec2(7.,n*.72));
        float lowBank=approach*smoothstep(.35,.77,ribbon+.14*(n-.5))
                    *(1.-smoothstep(.07,.42,level));
        float mass=mainLake*smoothstep(.82,.995,bank)*(1.-smoothstep(.12,.49+n*.52,level))
                  +1.85*lowBank*smoothstep(.68,.96,bank);
        float slope=abs(normalize(cameraPosition-w).y);
        float alpha=1.-exp(-.065*strength*mass*(.22+n)/max(.20,slope));
        if(alpha<.002)discard;
        gl_FragColor=vec4(tint,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  // Gently undulating sheets avoid a hard horizontal line in shore-level views.
  const geometry = new T.BufferGeometry(), vertices=[], uvs=[], levels=[], indices=[];
  const cells=32, layers=14;
  for(let k=0;k<layers;k++){
    const h=(k+.5)/layers, base=vertices.length/3;
    for(let j=0;j<=cells;j++)for(let i=0;i<=cells;i++){
      const u=i/cells,v=j/cells,x=bounds.min.x+u*width,z=bounds.min.z+v*depth;
      const wave=Math.sin(x*.006+z*.003)*.13+Math.cos(z*.007)*.11;
      vertices.push(x,points[0].y+3+h*118*(1+wave),z);
      uvs.push(u,v);levels.push(h);
      if(i<cells&&j<cells){const a=base+j*(cells+1)+i,b=a+cells+1;indices.push(a,b,a+1,a+1,b,b+1);}
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('fogLevel',new T.Float32BufferAttribute(levels,1));
  const mist=new T.Mesh(geometry,material);mist.name='Lake Ashi open-water mist';
  material.forceSinglePass=true;
  mist.onBeforeRender=()=>{
    const [a,b,f]=sky.blend || [state.tod,state.tod,0];
    uniforms.time.value=performance.now()*.001;
    uniforms.strength.value=T.MathUtils.lerp(density[a]??.4,density[b]??.4,f);
    uniforms.tint.value.copy(scene.fog.color).lerp(new T.Color(0xcddbd8),.23);
  };
  scene.add(mist);
}
