import {T,box,flat,gold,black,white,ball} from './rig.js'
import {exhibit} from './motion.js'
// One linear render target, sampled with a depth texture by the full-screen pass.
const shader=`
uniform sampler2D frame,depthMap;
uniform vec2 pixel;
uniform float strength,clock,progress,variant,nearClip,farClip;
uniform int kind;
varying vec2 coord;
vec3 readAt(vec2 p){return texture2D(frame,p).rgb;}
float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float depthOf(vec2 p){
 float z=texture2D(depthMap,p).r;
 return nearClip*farClip/(farClip-z*(farClip-nearClip));
}
void main(){
 vec2 uv=coord,c=uv-.5,scaled=c*vec2(pixel.y/pixel.x,1.);
 float r=length(scaled),a=strength;
 vec3 base=readAt(uv),rgb=base;
 if(kind==0){
   // Sample the image pyramid with overlapping neighborhoods for a soft halo.
   vec3 sum=vec3(0.);
   for(int i=0;i<4;i++){
    float level=2.6+float(i)+.23*variant;
    vec2 r=pixel*exp2(level)*.5;
    vec3 s=textureLod(frame,uv,level).rgb*.4;
    s+=.15*(textureLod(frame,uv+r,level).rgb+textureLod(frame,uv-r,level).rgb+
       textureLod(frame,uv+vec2(r.x,-r.y),level).rgb+textureLod(frame,uv+vec2(-r.x,r.y),level).rgb);
    sum+=s*smoothstep(.058,.56,max(s.r,max(s.g,s.b)));
   }
   rgb+=a*sum*.52;
 }else if(kind==1)rgb=mix(base,variant>.9?base.gbr:base.brg,a);
 else if(kind==2){
   vec2 delta=c*(.04+.09*length(c))*a;
   rgb=vec3(readAt(uv+delta).r,base.g,readAt(uv-delta).b);
 }else if(kind==3){
   vec3 gray=vec3(dot(base,vec3(.213,.715,.072)));
   rgb=mix(base,(mix(gray,base,.38)-.16)*1.42+.16,a);
 }else if(kind==4)rgb=mix(base,pow(base,vec3(.84,1.08,1.35))*vec3(1.19,.91,.78)+vec3(.02,.012,.044),a);
 else if(kind==5){
   float blur=clamp(abs(depthOf(uv)-depthOf(vec2(.5,.48)))*.47,0.,1.)*a;
   vec3 total=base;
   for(int i=1;i<=24;i++){
    float x=float(i)*2.4;
    total+=textureLod(frame,uv+vec2(cos(x),sin(x))*sqrt(float(i))*pixel*blur*3.5,blur*2.4).rgb;
   }
   rgb=total/25.;
 }else if(kind==6)rgb=base*exp2(a*2.4);
 else if(kind==7)rgb=base+vec3(noise(floor(uv/pixel)+floor(clock*21.))-.5)*a*.13;
 else if(kind==8)rgb=mix(base,base.gbr*vec3(1.4,.71,.86)*(1.-smoothstep(.15,1.,r)),a);
 else if(kind==9)rgb=readAt(.5+c*(1.-.69*a*dot(c,c)));
 else if(kind==10){
   vec3 sum=vec3(0.);
   for(int j=0;j<20;j++)sum+=readAt(uv-vec2(float(j)*a*.004,0.));
   rgb=sum*.05;
 }else if(kind==11){
   float d=a*1.6;
   float angle=atan(c.x*2.6);
   float stretch=(1.+d)/(d+cos(angle));
   vec2 projection=vec2(sin(angle)/2.6,c.y)*stretch;
   rgb=readAt(.5+mix(c,projection,a));
 }else if(kind==12){
   float strip=1.-smoothstep(.09,.19,abs(uv.x-progress));
   rgb=mix(base,vec3(dot(base,vec3(.3,.59,.11)))*vec3(2.45,1.65,.76),a*strip);
 }else if(kind==13)rgb=base*(1.-a*smoothstep(.08,.63,r));
 else if(kind==14)rgb=base*mix(vec3(1.),vec3(1.75,.86,.27),a);
 gl_FragColor=vec4(max(rgb,vec3(0.)),1.);
 #include <colorspace_fragment>
}`
const filters=[
 [80,82,'Bloom','Spread highlights around bright edges.'],
 [83,84,'Channel mix','Cross-mix the RGB channels.'],
 [85,87,'Separation','Offset red and blue samples away from the center.'],
 [88,89,'Contrast','Raise contrast and reduce saturation.'],
 [90,90,'Grade','Apply warm highlights and violet shadows.'],
 [91,93,'Aperture','Keep the center in focus and blur other depths.'],
 [94,94,'Exposure','Lift the image in linear light.'],
 [95,96,'Grain','Add animated luminance noise.'],
 [97,98,'Volume blend','Blend a color and vignette profile in and out.'],
 [99,101,'Distortion','Bend the edges with radial lens distortion.'],
 [102,103,'Shutter','Sample along the moving subject’s horizontal path.'],
 [104,105,'Projection','Compress the sides with a cylindrical projection.'],
 [106,106,'Filter gain','Sweep a champagne grading band across the image.'],
 [107,109,'Falloff','Darken the corners around the subject.'],
 [110,111,'Warmth','Shift the white point toward amber.']
]
export function makePass(id){
 const kind=filters.findIndex(([start,end])=>id>=start&&id<=end),variant=id-filters[kind][0]
 const uniforms={}
 for(const [k,v] of Object.entries({kind,variant,pixel:new T.Vector2(),frame:null,depthMap:null,clock:0,strength:0,progress:0,nearClip:.08,farClip:220}))uniforms[k]={value:v}
 const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms,depthTest:false,depthWrite:false,fragmentShader:shader,
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
 }))
 quad.frustumCulled=false;stage.add(quad)
 return {stage,camera,uniforms,update({time,u,env,m,power,active,reduce}){
   const x=kind===12?Number(active)*power:kind===8||kind===10?env:m
   uniforms.strength.value=x*(variant===2?.88:variant===1?1.06:1)
   uniforms.progress.value=u;uniforms.clock.value=reduce?0:time
   return x
 },dispose(){quad.geometry.dispose();quad.material.dispose()}}
}
function post(kind,variant){
 return ({root,say,view})=>{
   const {base,g}=exhibit(root)
   if(!root.userData.studio)for(const sign of [-1,1]){
     box(base,.37,2.4,.37,black,sign*1.82,1.2,-.7)
     for(let j=0;j<4;j++)box(base,.26,.092,.134,flat(sign===1?gold:0xffecd0),sign*1.82,.66+j*.43,-.53)
     ball(base,.21,flat(white),sign*1.82,2.4,-.7)
   }
   const mips=kind===0||kind===5
   const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),generateMipmaps:mips,
     minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter})
   const size=new T.Vector2()
   const pass=makePass(filters[kind][0]+variant),{stage,camera,uniforms}=pass
   uniforms.frame.value=target.texture;uniforms.depthMap.value=target.depthTexture
   function render(renderer,scene,cam){
     if(target.width===1&&renderer.extensions.has('EXT_color_buffer_float'))target.texture.type=T.HalfFloatType
     renderer.getDrawingBufferSize(size)
     target.setSize(size.x,size.y);uniforms.pixel.value.set(1/size.x,1/size.y)
     uniforms.nearClip.value=cam.near;uniforms.farClip.value=cam.far
     renderer.setRenderTarget(target);renderer.render(scene,cam)
     renderer.setRenderTarget(null);renderer.render(stage,camera)
   }
   return {draw({fx,m,time,u,env,power,active,reduce}){
    const x=pass.update({time,u,env,m,power,active,reduce})
    if(kind===10&&!reduce)g.position.x=-1.28+u*2.56
    if(fx.passes)fx.passes.push({stage,camera,uniforms})
    else fx.post=render
    say((view.renderer.isSoftwareRenderer?'Canvas':'WebGL')+' · '+Math.round(100*x)+'%')
   },dispose(){pass.dispose();target.dispose()}}
 }

}
export function registerPost(d){
 filters.forEach(([start,end,label,desc],kind)=>{
  for(let id=start;id<=end;id++)d(id,desc,post(kind,id-start),[label,80],2000,'Effect preview')
 })
}
