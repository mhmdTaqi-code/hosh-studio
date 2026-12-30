// Contact falloff for raised furniture, placed at the actual feet and ceramic bases.
// Each local pass is a single instanced quad draw and is only included on the public terraces.
import * as T from 'three'
export function grounding(group){
 if(group.userData.contact)return
 const matrices=[],tints=[]
 const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3()
 const xy=new T.Vector3(),axis=new T.Vector3(0,0,1)
 function stamp(x,y,z,w,d,strength,rotation=0){
  xy.set(x,y,z).applyMatrix4(m)
  const r=new T.Quaternion().setFromAxisAngle(axis,rotation).premultiply(q)
  matrices.push(new T.Matrix4().compose(xy,r,new T.Vector3(w,d,1)))
  tints.push(strength)
 }
 const seen=new Set()
 for(const o of group.children){
  if(!/^Terrace \/ /.test(o.name)||seen.has(o.name))continue
  seen.add(o.name)
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   if(o.isInstancedMesh)o.getMatrixAt(i,m)
   else{o.updateMatrix();m.copy(o.matrix)}
   m.decompose(p,q,s)
   if(/Date weave/.test(o.name)){
    stamp(0,0,.012,1.05,.973,.446)
    stamp(0,-.34,.012,1.281,1.339,.197)
    for(const x of [-.216,.216])for(const y of [-.207,.207]){
     stamp(x,y,.009,.184,.166,.476)
    }
    if(p.x<0&&p.y>-28.5){
     stamp(0,-.845,.011,1.101,1.213,.239)
     for(let x of [-.28,.28])stamp(x,-.386,.011,.18,.22,.509)
    }
   }
   else if(/Istikan|Water glass|Fresh mint/.test(o.name)){
    const w=/Istikan/.test(o.name)?.219:.177
    stamp(0,0,.0017,w,w,.742)
    stamp(-.021,.018,.0017,w*1.461,w*1.257,.196)
   }
  }
 }
 if(!matrices.length)return
 const geom=new T.PlaneGeometry(1,1)
 geom.setAttribute('weight',new T.InstancedBufferAttribute(new Float32Array(tints),1))
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`
  varying vec2 coord;
  varying float amount;
  attribute float weight;
  void main(){
   coord=uv*2.-1.;
   vec4 p=modelViewMatrix * instanceMatrix * vec4(position,1.);
   amount=weight*(1.-smoothstep(12.,50.,-p.z));
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`
  varying vec2 coord;
  varying float amount;
  void main(){
   float d=max(1.-dot(coord,coord),0.);
   gl_FragColor=vec4(.021,.009,.004,d*d*amount);
   #include <colorspace_fragment>
  }`})
 const a=new T.InstancedMesh(geom,material,matrices.length)
 matrices.forEach((one,i)=>a.setMatrixAt(i,one))
 a.name='Terrace contacts';a.userData.role='grounding'
 a.renderOrder=1;a.frustumCulled=false;a.raycast=()=>{}
 group.userData.contact=a;group.add(a)
}
