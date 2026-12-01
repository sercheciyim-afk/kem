import * as THREE from './three.module.js';
import {SILHOUETTE_GLSL,silhouetteRadius,orbitPoint} from './kem-shape.js?v=4';

export class Kem {
 constructor(canvas){
  this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  this.renderer.setClearColor(0,0);this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  this.scene=new THREE.Scene();this.camera=new THREE.OrthographicCamera(0,624,0,408,-1000,1000);this.camera.position.z=500;
  this.root=new THREE.Group();this.scene.add(this.root);
  this.uniforms={time:{value:0},pixelRatio:{value:1}};
  this.basePointRatio=1;
  // Soft silver interior masks the scene and the far orbit without a black core.
  const bodyMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,
   uniforms:this.uniforms,
   vertexShader:`varying vec2 surface;void main(){surface=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float time;varying vec2 surface;${SILHOUETTE_GLSL}
   void main(){vec2 p=surface/vec2(1.02,.98);float d=length(p)/kemRadius(atan(p.y,p.x),time);if(d>=1.02)discard;
    float rim=pow(clamp(d,0.,1.),4.);float light=exp(-length(p-vec2(-.55,-.65))*3.);
    float angle=atan(p.y,p.x);float wisp=pow(max(0.,.5+.5*sin(43.*d+2.5*sin(angle*3.)+1.4*sin(angle*7.+time*.12))),10.)*smoothstep(.5,1.,d);
    float cloud=.5+.25*sin(p.x*3.+sin(p.y*4.)+time*.09)+.25*cos(p.y*3.-p.x*2.-time*.07);
    vec3 silver=vec3(.245,.255,.29)+vec3(.055,.055,.065)*cloud+vec3(.09,.085,.12)*rim+vec3(.08,.075,.1)*light+vec3(.11,.105,.15)*wisp;
    gl_FragColor=vec4(silver,.995*(1.-smoothstep(.94,1.02,d)));}`});
  this.body=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),bodyMaterial);this.body.renderOrder=-5;this.body.frustumCulled=false;this.root.add(this.body);
  const auraMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:this.uniforms,
   vertexShader:`varying vec2 surface;void main(){surface=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float time;varying vec2 surface;${SILHOUETTE_GLSL}
   void main(){vec2 p=surface/vec2(1.02,.98);float d=length(p)/kemRadius(atan(p.y,p.x),time);float glow=.18*exp(-pow((d-1.)*7.,2.))+.12*exp(-pow((d-1.)*24.,2.));gl_FragColor=vec4(.79,.75,1.,glow*(1.-smoothstep(1.3,1.65,d)));}`});
  this.aura=new THREE.Mesh(new THREE.PlaneGeometry(3.6,3.6),auraMaterial);this.aura.renderOrder=-9;this.aura.frustumCulled=false;this.root.add(this.aura);
  const count=matchMedia('(max-width:700px)').matches?4300:7200;
  const positions=new Float32Array(count*3),seeds=new Float32Array(count),sizes=new Float32Array(count);
  for(let i=0;i<count;i++){
   const a=Math.random()*Math.PI*2,z=Math.random()*2-1,r=Math.random()<.88?.94+Math.random()*.065:Math.cbrt(Math.random())*.92;
   const ring=Math.sqrt(1-z*z)*r;positions.set([Math.cos(a)*ring,z*r,Math.sin(a)*ring],i*3);
   seeds[i]=Math.random()*20;sizes[i]=Math.random()<.009?1.4:.22+Math.random()*.5;
  }
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(positions,3));pg.setAttribute('seed',new THREE.BufferAttribute(seeds,1));pg.setAttribute('size',new THREE.BufferAttribute(sizes,1));
  const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:this.uniforms,
   vertexShader:`attribute float seed;attribute float size;uniform float time;uniform float pixelRatio;varying float light;${SILHOUETTE_GLSL}
   void main(){float a=time*.045;vec3 p=position;p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;p*=1.+.009*sin(seed+time*.6);float rim=pow(1.-abs(normalize(p).z),1.1);light=(.18+.82*rim)*(.55+.45*pow(.5+.5*sin(seed*2.+time*.7),3.));p=shapeKem(p,time);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=size*pixelRatio;}`,
   fragmentShader:`varying float light;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.5);gl_FragColor=vec4(.89,.86,1.,a*light*1.25);}`});
  this.root.add(new THREE.Points(pg,pm));
  // Long, softly tangled surface streams, bright at the rim and quiet at centre.
  this.threads=new THREE.Group();this.root.add(this.threads);
  for(let j=0;j<96;j++){
   const positions=[],progress=[];const offset=j*.618,tilt=j*.371;
   for(let i=0;i<=160;i++){
    const u=i/160,a=u*Math.PI*(1.25+(j%5)*.13)+offset;
    const latitude=.38*Math.sin(a*1.17+offset)+.23*Math.sin(a*.43+tilt);
    const radius=.958+.026*Math.sin(a*3.+offset);
    const p=new THREE.Vector3(Math.cos(a)*Math.cos(latitude)*radius,Math.sin(latitude)*radius,Math.sin(a)*Math.cos(latitude)*radius);
    p.applyAxisAngle(new THREE.Vector3(1,0,0),tilt);p.applyAxisAngle(new THREE.Vector3(0,1,0),offset);
    positions.push(p.x,p.y,p.z);progress.push(u);
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('progress',new THREE.Float32BufferAttribute(progress,1));
   const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:this.uniforms.time,phase:{value:j*.43}},
    vertexShader:`uniform float time;uniform float phase;attribute float progress;varying float alpha;${SILHOUETTE_GLSL}
    void main(){vec3 p=position;float a=time*.025; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;float rim=pow(1.-abs(normalize(p).z),1.5);alpha=(.04+.4*rim)*pow(max(0.,sin(progress*3.14159)),.35)*(.78+.22*sin(phase+time*.4));p=shapeKem(p,time);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.86,.82,1.,alpha);}`});
   this.threads.add(new THREE.Line(g,m));
  }
  const starCanvas=document.createElement('canvas');starCanvas.width=64;starCanvas.height=64;
  const c=starCanvas.getContext('2d'),gr=c.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.08,'rgba(255,250,255,.95)');gr.addColorStop(.28,'rgba(225,214,255,.35)');gr.addColorStop(1,'rgba(210,195,255,0)');c.fillStyle=gr;c.fillRect(0,0,64,64);
  this.starTexture=new THREE.CanvasTexture(starCanvas);this.stars=[];
  for(let i=0;i<13;i++){
   const a=i*2.399,z=1-2*(i+.5)/13,r=Math.sqrt(1-z*z);
   const star=new THREE.Sprite(new THREE.SpriteMaterial({map:this.starTexture,color:0xeee7ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9}));
   star.scale.setScalar(i%5===0?.23:.09);star.userData.base=new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,z);this.root.add(star);this.stars.push(star);
  }
  // Two depth layers of ONE orbit. The body covers the far arc, just as in the reference.
  const makeOrbit=(start,end,front)=>{
   const points=[];for(let i=0;i<=120;i++){const p=orbitPoint(start+(end-start)*i/120);points.push(new THREE.Vector3(p.x,p.y,p.z));}
   const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),120,.0052,5,false),new THREE.MeshBasicMaterial({color:0xf8f0ff,transparent:true,opacity:front?.95:.8,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false}));
   mesh.renderOrder=front?12:-8;this.root.add(mesh);return mesh;
  };
  this.orbitFront=makeOrbit(0,Math.PI,true);this.orbitRear=makeOrbit(Math.PI,Math.PI*2,false);
  this.mouthPositions=new Float32Array(25*2*3);const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(this.mouthPositions,3));
  const indices=[];for(let i=0;i<24;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}mg.setIndex(indices);
  this.mouth=new THREE.Mesh(mg,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));this.mouth.renderOrder=20;this.mouth.frustumCulled=false;this.root.add(this.mouth);
  this.trailItems=[];this.trailPositions=new Float32Array(120*3);this.trailAlpha=new Float32Array(120);
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(this.trailPositions,3));tg.setAttribute('life',new THREE.BufferAttribute(this.trailAlpha,1));
  this.trailMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ratio:{value:1}},vertexShader:`attribute float life;varying float alpha;uniform float ratio;void main(){alpha=life;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(.8+life)*ratio;}`,fragmentShader:`varying float alpha;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.85,.82,1.,alpha*max(0.,1.-d));}`});
  this.trail=new THREE.Points(tg,this.trailMaterial);this.scene.add(this.trail);this.lastTrail=0;
 }
 resize(width,height,sw,sh){
  this.camera.right=width;this.camera.bottom=height;this.camera.updateProjectionMatrix();this.renderer.setSize(sw,sh,false);
  const ratio=Math.min(devicePixelRatio,2)*sw/width;this.basePointRatio=Math.min(ratio,4);this.trailMaterial.uniforms.ratio.value=ratio;
 }
 draw(t,pose,speaking=0,moving=false,reduced=false){
  this.root.visible=pose.visible;const motion=reduced?.3:1,time=t*motion;this.uniforms.time.value=time;
  this.uniforms.pixelRatio.value=this.basePointRatio*Math.min(2.2,Math.max(1,pose.r/24));
  this.root.position.set(pose.x+Math.sin(t*.8)*1.2*motion,pose.y+Math.sin(t*1.15)*2.2*motion,0);this.root.scale.setScalar(pose.r*(1+.008*Math.sin(t*1.4)));
  for(const star of this.stars){const p=star.userData.base,a=time*.025,x=p.x*Math.cos(a)-p.z*Math.sin(a),z=p.x*Math.sin(a)+p.z*Math.cos(a);const r=silhouetteRadius(Math.atan2(p.y,x),time);star.position.set(x*r*1.02,p.y*r*.98,z);star.material.opacity=.5+.4*Math.pow(1-Math.abs(z),.6);}
  for(const orbit of[this.orbitFront,this.orbitRear]){orbit.rotation.z=-.34+Math.sin(t*.25)*.035*motion;orbit.rotation.x=Math.sin(t*.2)*.07*motion;}
  for(let i=0;i<25;i++){const a=i/24,x=(a-.5)*.29,y=.55+Math.sin(a*Math.PI)*(.014+speaking*.05),thickness=.01*Math.sin(a*Math.PI);this.mouthPositions.set([x,y-thickness,1.1,x,y+thickness,1.1],i*6);}
  this.mouth.geometry.attributes.position.needsUpdate=true;
  if(moving&&pose.visible&&!reduced&&t-this.lastTrail>.022){this.lastTrail=t;for(let i=0;i<3;i++)this.trailItems.push({x:pose.x+(Math.random()-.5)*12,y:pose.y+(Math.random()-.5)*12,born:t});}
  this.trailItems=this.trailItems.filter(p=>t-p.born<.9).slice(-120);
  for(let i=0;i<120;i++){const p=this.trailItems[i];this.trailAlpha[i]=p?(1-(t-p.born)/.9)*.7:0;if(p)this.trailPositions.set([p.x,p.y+(t-p.born)*6,0],i*3);}
  this.trail.geometry.attributes.position.needsUpdate=true;this.trail.geometry.attributes.life.needsUpdate=true;this.renderer.render(this.scene,this.camera);
 }
 dispose(){this.scene.traverse(n=>{n.geometry?.dispose();n.material?.dispose();});this.starTexture.dispose();this.renderer.dispose();}
}

export class KemFallback{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');}
 resize(w,h,sw,sh){this.canvas.width=sw*devicePixelRatio;this.canvas.height=sh*devicePixelRatio;this.s=sw*devicePixelRatio/w;}
 draw(t,p,amp=0){
  const c=this.ctx;c.clearRect(0,0,this.canvas.width,this.canvas.height);if(!p.visible)return;
  c.save();c.scale(this.s,this.s);c.translate(p.x,p.y+Math.sin(t)*2);c.scale(p.r,p.r);
  const orbit=(a,b)=>{c.beginPath();for(let i=0;i<=100;i++){const q=orbitPoint(a+(b-a)*i/100),x=q.x*Math.cos(-.34)-q.y*Math.sin(-.34),y=q.x*Math.sin(-.34)+q.y*Math.cos(-.34);if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.stroke();};
  c.strokeStyle='#e7dcff';c.lineWidth=.008;orbit(Math.PI,Math.PI*2);
  c.beginPath();for(let i=0;i<=160;i++){const a=i/160*Math.PI*2,r=silhouetteRadius(a,t);const x=Math.cos(a)*r*1.02,y=Math.sin(a)*r*.98;if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();const silver=c.createRadialGradient(-.3,-.35,.05,0,0,1.1);silver.addColorStop(0,'#656775');silver.addColorStop(.65,'#484c59');silver.addColorStop(1,'#747385');c.fillStyle=silver;c.shadowColor='#c3afea';c.shadowBlur=10;c.fill();c.strokeStyle='#cab9ed';c.lineWidth=.009;c.stroke();c.shadowBlur=0;
  for(let i=0;i<450;i++){const a=i*2.4+t*.025,r=Math.sqrt((i%101)/101)*silhouetteRadius(a,t);c.globalAlpha=.15+.55*Math.pow(r,4);c.fillStyle='#e4dcf6';c.fillRect(Math.cos(a)*r,Math.sin(a)*r,.01,.01);}
  c.globalAlpha=1;c.strokeStyle='#f5eeff';c.lineWidth=.008;orbit(0,Math.PI);c.beginPath();c.moveTo(-.145,.55);c.quadraticCurveTo(0,.58+amp*.05,.145,.55);c.stroke();c.restore();
 }
}
