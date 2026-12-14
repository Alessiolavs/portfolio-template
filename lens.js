/*! Portfolio template by Alessio Lavigna (https://alessiolavigna.com) — MIT */
// Project each card directly onto the shared cylindrical ribbon;
// typography, photos and reveal masks are sampled directly at display resolution.
const galleryLens = (() => {
  const scene = document.querySelector('#scene');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  scene.append(canvas);
  const fallback = {draw(){}};
  const gl = canvas.getContext('webgl2',{antialias:true,alpha:false,depth:false,stencil:false});
  if(!gl) return fallback;
  const program = gl.createProgram();
  function attach(type,source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`#version 300 es
    in vec2 uv;
    uniform vec2 viewport;
    uniform vec4 face; // distance along ribbon at both edges, half-height, unused
    uniform vec2 camera; // ribbon radius and camera distance
    uniform bool vertical;
    uniform float focal, motion;
    out vec2 texcoord;
    void main(){
      vec2 imageUV=vertical?uv.yx:uv;
      float t=uv.x;
      // All cards sample one continuous cylindrical sheet in world space.
      float radius=camera.x, distanceToCamera=camera.y;
      float horizon=acos(radius/(radius+distanceToCamera));
      float angle=clamp(mix(face.x,face.y,t)/radius,-horizon,horizon);
      float depth=radius*(cos(angle)-1.);
      float clipW=1.-depth/distanceToCamera;
      float axis=radius*sin(angle)/clipW;
      float crossAxis=(uv.y*2.-1.)*face.z/clipW;
      float edge=clamp(axis/focal,-1.,1.);
      crossAxis+=motion*edge*edge*(.065*edge*crossAxis-.017*focal);
      vec2 point=vertical?vec2(crossAxis,axis):vec2(axis,crossAxis);
      gl_Position=vec4(point*vec2(2.,-2.)/viewport*clipW, -depth/(4.*radius)*clipW,clipW);
      texcoord=imageUV;
    }`);
  attach(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec2 texcoord;
    uniform sampler2D cover,poster;
    uniform vec2 coverCrop,pan,paper,cardSize;
    uniform float reveal;
    out vec4 color;
    void main(){
      vec2 center=texcoord-.5;
      color=texture(cover,(center-pan)*coverCrop/1.18+.5);
      if(reveal>0.){
        color.rgb*=1.-.58*min(reveal*2.,1.);
        vec2 pixel=center*cardSize;
        vec2 paperUV=pixel/(paper*mix(1.1,1.,reveal))+.5;
        vec2 aperture=paper*.5*reveal;
        vec2 edge=min(aperture-abs(pixel),min(paperUV,1.-paperUV)*paper);
        vec2 coverage=clamp(edge/max(fwidth(pixel),vec2(.001))+.5,0.,1.);
        color=mix(color,texture(poster,paperUV),coverage.x*coverage.y);
      }
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return fallback;
  gl.useProgram(program);
  const uniforms = Object.fromEntries('viewport camera face vertical focal motion cover poster coverCrop pan paper cardSize reveal'.split(' ').map(n=>[n,gl.getUniformLocation(program,n)]));
  const steps=16, vertices=[], indices=[];
  for(let y=0;y<=1;y++) for(let x=0;x<=steps;x++){
    vertices.push(x/steps,y);
    if(x<steps && y<1){
      const a=y*(steps+1)+x,b=a+steps+1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  function buffer(type,data){
    gl.bindBuffer(type,gl.createBuffer());
    gl.bufferData(type,data,gl.STATIC_DRAW);
  }
  buffer(gl.ARRAY_BUFFER,new Float32Array(vertices));
  const attribute=gl.getAttribLocation(program,'uv');
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
  buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
  gl.uniform1i(uniforms.cover,0); gl.uniform1i(uniforms.poster,1);
  const textures=new WeakMap(), levels=new WeakMap();
  function texture(image){
    if(!textures.has(image)){
      const item=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,item);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      textures.set(image,item);
    }
    return textures.get(image);
  }
  let ribbonRadius=1,cameraDistance=1,currentBend=0,width=0,height=0,focal=1,vertical=false,enabled=false,previous='',lastTime=0,animating=false;
  let drawnFaces = [], drawnHalfSize = 0;
  const resize=()=>{
    width=scene.clientWidth;
    height=scene.clientHeight;
  };
  resize();
  new ResizeObserver(resize).observe(scene);
  function draw(faces,isVertical,size,active,reduced,now,position,bend){
    if(gl.isContextLost())return;
    const density=Math.min(devicePixelRatio,1.5,Math.sqrt(1650000/Math.max(1,width*height)));
    const key=[width,height,density,position,bend,isVertical,size,active?.href,faces[0]?.ribbonStart,faces.at(-1)?.ribbonEnd].join('/');
    const dt=Math.min(now-lastTime,80); lastTime=now;
    if(enabled && !animating && key===previous)return;
    if(!faces.every(({card})=>card.media.every(img=>img.complete && img.naturalWidth)))return;
    previous=key;animating=false;
    vertical=isVertical;
    focal=Math.max(vertical?height:width,1)*.63;
    const w=Math.round(width*density),h=Math.round(height*density);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniforms.viewport,width,height);gl.uniform1f(uniforms.focal,focal);gl.uniform1i(uniforms.vertical,vertical);
    ribbonRadius=size*(vertical?2.5:2.65);
    cameraDistance=size*(vertical?3.15:3.0);
    gl.uniform2f(uniforms.camera,ribbonRadius,cameraDistance);
    currentBend=bend;
    gl.uniform1f(uniforms.motion,bend);
    const stepped=new Set();
    for(const face of faces){
      const {card}=face, [mock,poster]=card.media;
      const cw=parseFloat(card.style.width),ch=parseFloat(card.style.height);
      const ratio=mock.naturalWidth/mock.naturalHeight;
      let progress=levels.get(card)||0;
      const goal=card===active?1:0;
      // A card drawn twice (few cards) advances its hover animation once per frame.
      if(!stepped.has(card)){
        stepped.add(card);
        progress+=Math.sign(goal-progress)*Math.min(Math.abs(goal-progress),reduced?1:dt/(1600/3));
        levels.set(card,progress);
      }
      animating ||= progress!==goal;
      const reveal=progress*progress*(3-2*progress);
      const fit=Math.min(.8*cw/poster.naturalWidth,.7*ch/poster.naturalHeight);
      const shift=reduced?0:Math.tanh(face.angle*.95)*.07;
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture(mock));
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,reveal?texture(poster):textures.get(mock));
      // Metà larghezza trasversale della scheda (in verticale è la larghezza reale della card).
      gl.uniform4f(uniforms.face,face.ribbonStart,face.ribbonEnd,(vertical?cw:ch)/2,0);
      gl.uniform2f(uniforms.coverCrop,Math.min(1,cw/ch/ratio),Math.min(1,ratio*ch/cw));
      gl.uniform2f(uniforms.pan,vertical?0:shift,vertical?shift:0);
      gl.uniform2f(uniforms.cardSize,cw,ch);
      gl.uniform2f(uniforms.paper,fit*poster.naturalWidth,fit*poster.naturalHeight);
      gl.uniform1f(uniforms.reveal,reveal);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    }
    drawnFaces = faces.slice();
    drawnHalfSize = (vertical ? parseFloat(faces[0]?.card.style.width) || size : size) / 2;
    if(!enabled){enabled=true;scene.classList.add('gpu');}
  }
  // Upload one decoded texture per idle callback to avoid first-use stalls on a flick.
  const pending=[];
  function nextUpload(){
    const upload=()=>{
      if(window.galleryInteracting?.()){
        setTimeout(nextUpload,180);
        return;
      }
      const image=pending.shift();
      if(!gl.isContextLost() && image.naturalWidth)texture(image);
      if(pending.length)requestAnimationFrame(nextUpload);
    };
    if(window.requestIdleCallback) requestIdleCallback(upload);
    else setTimeout(upload,32);
  }
  function warm(image){
    pending.push(image);
    if(pending.length===1)nextUpload();
  }
  canvas.addEventListener('webglcontextlost',()=>{enabled=false;scene.classList.remove('gpu');});
  function hitTest(point){
    if(!enabled) return undefined;
    const axis=vertical?point.y:point.x;
    const edge=Math.max(-1,Math.min(1,axis/focal));
    const strength=currentBend*edge*edge;
    const cross=((vertical?point.x:point.y)+strength*.017*focal)/(1+strength*.065*edge);
    const r=ribbonRadius,d=cameraDistance;
    const radial=axis*(r+d)/(r*Math.hypot(d,axis));
    if(Math.abs(radial)>1) return null;
    const angle=Math.asin(radial)-Math.atan(axis/d);
    const along=r*angle, across=cross*(1+r*(1-Math.cos(angle))/d);
    if(Math.abs(across)>drawnHalfSize) return null;
    return drawnFaces.findLast(face=>along>=face.ribbonStart && along<=face.ribbonEnd)?.card ?? null;
  }
  // Rettangolo a schermo del poster di una card, proiettato sul nastro come nello shader.
  function posterRect(card){
    if(!enabled) return undefined;
    const face=drawnFaces.filter(f=>f.card===card).sort((a,b)=>Math.abs(a.ribbonStart+a.ribbonEnd)-Math.abs(b.ribbonStart+b.ribbonEnd))[0];
    if(!face) return null;
    const poster=card.media[1];
    const cw=parseFloat(card.style.width),ch=parseFloat(card.style.height);
    const fit=Math.min(.8*cw/poster.naturalWidth,.7*ch/poster.naturalHeight);
    const pw=fit*poster.naturalWidth,ph=fit*poster.naturalHeight;
    const along=vertical?ph:pw, across=vertical?pw:ph;
    const r=ribbonRadius,d=cameraDistance,horizon=Math.acos(r/(r+d));
    const mid=(face.ribbonStart+face.ribbonEnd)/2;
    const box=scene.getBoundingClientRect();
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const s of [mid-along/2,mid+along/2]) for(const c of [-across/2,across/2]){
      const angle=Math.max(-horizon,Math.min(horizon,s/r));
      const clipW=1-r*(Math.cos(angle)-1)/d;
      const a=r*Math.sin(angle)/clipW, b=c/clipW;
      const x=box.left+box.width/2+(vertical?b:a), y=box.top+box.height/2+(vertical?a:b);
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    return new DOMRect(x0,y0,x1-x0,y1-y0);
  }
  return {draw,hitTest,warm,posterRect};
})();
