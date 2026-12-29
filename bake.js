// runs in the page: reads the library's clips and works out how OUR soldier's parts must turn (figure space, facing +z)
window.bakeClips=async(names,fps=15)=>{const L=n=>new Promise((ok,no)=>new THREE.GLTFLoader().load('m2m/'+n+'.glb',ok,undefined,no));
const Q=()=>new THREE.Quaternion(),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),B=['pelvis','spine_02','spine_03','head','upperarm_r','lowerarm_r','hand_r','upperarm_l','lowerarm_l','hand_l','thigh_r','calf_r','foot_r','thigh_l','calf_l','foot_l','ball_l','ball_r'];
const read=g=>{g.scene.updateMatrixWorld(true);const o={};for(const b of B){const n=g.scene.getObjectByName(b);o[b]={p:n.getWorldPosition(V()),q:n.getWorldQuaternion(Q())}}return o};
const at=(g,t)=>{g.mx=g.mx||(()=>{const m=new THREE.AnimationMixer(g.scene);m.clipAction(g.animations[0]).play();return m})();g.mx.setTime(t);return read(g)};
const rg=await L('rest-pose'),rest=at(rg,0),out={info:{},clips:{}};const hipH=rest.pelvis.p.y,down=V(0,-1,0);
const inv={};for(const b of B)inv[b]=rest[b].q.clone().invert();
const seg=(a,b)=>rest[b].p.clone().sub(rest[a].p).normalize();const align=(a,b)=>Q().setFromUnitVectors(down,seg(a,b));
const AL={upperarm_r:align('upperarm_r','lowerarm_r'),lowerarm_r:align('lowerarm_r','hand_r'),upperarm_l:align('upperarm_l','lowerarm_l'),lowerarm_l:align('lowerarm_l','hand_l'),thigh_r:align('thigh_r','calf_r'),calf_r:align('calf_r','foot_r'),thigh_l:align('thigh_l','calf_l'),calf_l:align('calf_l','foot_l')};
out.info={hip:hipH,head:rest.head.p.y,toes:rest.ball_l.p.clone().sub(rest.foot_l.p).toArray(),leftX:rest.thigh_l.p.x,armdir:seg('upperarm_l','lowerarm_l').toArray()};
const parts=['pelvis','spine_03','head','upperarm_r','lowerarm_r','upperarm_l','lowerarm_l','thigh_r','calf_r','foot_r','thigh_l','calf_l','foot_l'];
// how the rifle sits in the right hand: in the firing pose the barrel points straight ahead
const f=at(await L('rifle-fire'),0),line=f.hand_l.p.clone().sub(f.hand_r.p);out.info.fireHands=[f.hand_r.p.toArray(),f.hand_l.p.toArray()];const hold=f.hand_r.q.clone().invert();
for(const n of names){const g=await L(n),d=g.animations[0].duration,N=Math.max(2,Math.round(d*fps)+1),F=[];for(let i=0;i<N;i++){const s=at(g,Math.min(d*.9999,i*d/(N-1))),row=[];
 row.push(s.pelvis.p.x*.84/hipH,s.pelvis.p.y*.84/hipH,s.pelvis.p.z*.84/hipH,Math.max(0,Math.min(s.foot_l.p.y,s.foot_r.p.y)-rest.foot_l.p.y)*.84/hipH,);F.z=F.z||[];F.z.push([s.foot_l.p.z,s.foot_l.p.y,s.foot_r.p.z,s.foot_r.p.y].map(v=>v*.84/hipH));
 for(const b of parts){const q=s[b].q.clone().multiply(inv[b]);if(AL[b])q.multiply(AL[b]);row.push(q.x,q.y,q.z,q.w)}const r=s.hand_r.q.clone().multiply(hold);row.push(r.x,r.y,r.z,r.w);
 const hl=s.hand_l.p.clone().sub(s.hand_r.p);row.push(hl.x,hl.y,hl.z);F.push(row.map(v=>+v.toFixed(4)))}out.clips[n]={d:+d.toFixed(3),f:F,z:F.z}}return out};
