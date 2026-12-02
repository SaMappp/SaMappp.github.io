import {Jelly,DT,add,sub,scale,dot,length,clamp} from "./physics.js?v=20261121";
import {Surface,camera} from "./geometry.js?v=20261121";
import {createRenderer} from "./renderer.js?v=20261121";

const $ = id=>document.getElementById(id);
const canvas=$("specimen"), activity=$("muscle"), status=$("engine"), notice=$("notice");
const palette = {
  coral: [[.93,.245,.168],[.29,.041,.074],"#ffac88"],
  plum: [[.63,.29,.63],[.19,.039,.27],"#e1a8e2"],
  mint: [[.31,.82,.61],[.031,.32,.29],"#91e6c3"]
};
const jelly=new Jelly(), mesh=new Surface();
const activityPresets=document.querySelectorAll("[data-activity]");
const baitMarker=$("bait-marker"), baitHelp=$("bait-help");
const views=[[.27,.59],[.88,.72],[.20,1.34],[-.50,.42]];
let selected="coral", view=0, [azimuth,elevation]=views[0];
let cam, grab, pointer, renderer, visible=true, dirty=true;
let paused=matchMedia("(prefers-reduced-motion: reduce)").matches;
let last=0, accumulated=0, measured=0, animation=0;

function restoreView() {
  view=0;
  [azimuth,elevation]=views[view];
  dirty=true;
}
function orbit(dx, dy) {
  azimuth-=dx*.009;
  elevation=clamp(elevation+dy*.008,.19,1.42);
  dirty=true;
}

function choose(name) {
  selected=name;
  for(const button of document.querySelectorAll("[data-palette]")) {
    button.setAttribute("aria-pressed", String(button.dataset.palette===name));
  }
  document.documentElement.style.setProperty("--accent",palette[name][2]);
  dirty=true;
}
for(const button of document.querySelectorAll("[data-palette]")) {
  button.addEventListener("click",()=>choose(button.dataset.palette));
}
function setPause(value) {
  paused=value;
  $("pause").textContent=paused ? "继续" : "暂停";
  $("pause").setAttribute("aria-pressed",String(paused));
}
$("pause").addEventListener("click",()=>setPause(!paused));
setPause(paused);
$("bait").addEventListener("click",()=>{
  jelly.drop();
  baitHelp.textContent="饵珠落下后，细圈会指出正在靠近它的腕尖。";
  setPause(false);
  dirty=true;
});
$("reset").addEventListener("click",()=>{
  grab=null;
  pointer=null;
  jelly.reset();
  restoreView();
  activity.value="64";
  syncActivity();
  baitMarker.hidden=true;
  baitHelp.textContent="看腕尖怎样追向饵珠。";
  dirty=true;
});
function syncActivity(){
  $("activity").textContent=activity.value+"%";
  for(const button of activityPresets){
    button.setAttribute("aria-pressed",String(button.dataset.activity===activity.value));
  }
}
activity.addEventListener("input",syncActivity);
for(const button of activityPresets){
  button.addEventListener("click",()=>{
    activity.value=button.dataset.activity;
    syncActivity();
    setPause(false);
  });
}
$("angle").addEventListener("click",()=>{
  view=(view+1)%views.length;
  [azimuth,elevation]=views[view];
  dirty=true;
});
$("view-home").addEventListener("click",restoreView);
canvas.addEventListener("keydown",event=>{
  if (!renderer) return;
  const offsets={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,20],ArrowDown:[0,-20]};
  if (event.key==="Home") restoreView();
  else if (Object.hasOwn(offsets,event.key)) orbit(...offsets[event.key]);
  else return;
  event.preventDefault();
});

const coords = event => {
  const rect=canvas.getBoundingClientRect();
  return [(event.clientX-rect.left)/rect.width*2-1, 1-(event.clientY-rect.top)/rect.height*2];
};

canvas.addEventListener("pointerdown",event=>{
  if(!cam || pointer || event.button!==0) return;
  const direction=cam.ray(...coords(event));
  let best=null, depth=Infinity;
  for(const hit of mesh.hit) {
    const delta=sub(hit.p,cam.eye), along=dot(delta,direction);
    if(along<0 || along>=depth || length(sub(delta,scale(direction,along)))>hit.r*1.20) continue;
    best=hit;
    depth=along;
  }
  canvas.setPointerCapture(event.pointerId);
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
  if(best) {
    const p=jelly.point(best.id), nodes=[];
    const radius=.31+best.r*.70;
    for(let id=0;id<jelly.p.length;id+=3) {
      const offset=sub(jelly.point(id),p), d=length(offset);
      if(d<radius) nodes.push({id,offset,weight:.71*(1-d/radius)**1.6});
    }
    const depth=dot(sub(p,cam.eye),cam.front);
    const pointerOnPlane=add(cam.eye,scale(direction,depth/dot(direction,cam.front)));
    grab={target:p,nodes,origin:p,depth,offset:sub(p,pointerOnPlane)};
    setPause(false);
  }
});
canvas.addEventListener("pointermove",event=>{
  if(pointer?.id!==event.pointerId) return;
  if(grab) {
    const ray=cam.ray(...coords(event));
    const target=add(add(cam.eye,scale(ray,grab.depth/dot(ray,cam.front))),grab.offset);
    const delta=sub(target,grab.origin);
    grab.target=add(grab.origin,scale(delta,Math.min(1,2.65/(length(delta)||1))));
    grab.target[1]=Math.max(.12,grab.target[1]);
  } else {
    orbit(event.clientX-pointer.x,event.clientY-pointer.y);
  }
  pointer.x=event.clientX;
  pointer.y=event.clientY;
  dirty=true;
});
for(const name of ["pointerup","pointercancel","lostpointercapture"]) {
  canvas.addEventListener(name,event=>{
    if(pointer?.id!==event.pointerId) return;
    grab=null;
    pointer=null;
  });
}

function readouts() {
  const metrics=jelly.metrics();
  for(const [id,n] of Object.entries(metrics)) $(id).textContent=n.toFixed(id==="mass" || id==="volume" ? 2 : 1);
}

const observer=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  last=0;
  dirty=true;
});
observer.observe(canvas);
new ResizeObserver(()=>{ dirty=true; }).observe(canvas);
document.addEventListener("visibilitychange",()=>{
  last=0;
  dirty=true;
});

function markBaitResponse(){
  const bead=jelly.beads.at(-1);
  let tip, closest=Infinity;
  if(bead && bead.age<4.6){
    for(const arm of jelly.arms){
      if(arm.baitTarget!==bead) continue;
      const point=jelly.point(arm.rings.at(-1)[0]);
      const gap=length(sub(point,bead.p));
      if(gap<closest){ tip=point; closest=gap; }
    }
  }
  baitMarker.hidden=!tip;
  if(!tip) return;
  const [x,y,z]=tip, m=cam.matrix;
  const w=x*m[3]+y*m[7]+z*m[11]+m[15];
  baitMarker.style.left=(50+50*(x*m[0]+y*m[4]+z*m[8]+m[12])/w)+"%";
  baitMarker.style.top=(50-50*(x*m[1]+y*m[5]+z*m[9]+m[13])/w)+"%";
}

function frame(now) {
  animation=requestAnimationFrame(frame);
  const delta=last ? Math.min(.04,(now-last)/1000) : 0;
  last=now;
  if(document.hidden || !visible) return;
  if(!paused) {
    accumulated=Math.min(DT*2,accumulated+delta);
    while(accumulated>=DT) {
      jelly.step(+activity.value/100,grab);
      accumulated-=DT;
      dirty=true;
    }
  }
  if(!dirty) return;
  dirty=false;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width || !rect.height) return;
  const ratio=Math.min(renderer.name==="WebGPU" ? 1.65 : 1.1,devicePixelRatio,1080/rect.height);
  const w=Math.round(rect.width*ratio), h=Math.round(rect.height*ratio);
  if(canvas.width!==w) canvas.width=w;
  if(canvas.height!==h) canvas.height=h;
  cam=camera(azimuth,elevation,w/h);
  mesh.build(jelly);
  renderer.draw(cam,palette[selected]);
  markBaitResponse();
  if(now-measured>110) {
    measured=now;
    readouts();
  }
}

function blocked() {
  cancelAnimationFrame(animation);
  status.removeAttribute("data-ready");
  status.textContent="图形渲染不可用";
  notice.hidden=false;
  notice.textContent="请使用支持 WebGPU 或 WebGL 2 的浏览器，并开启图形加速。";
}
try {
  renderer=await createRenderer(canvas,mesh,blocked);
  if(renderer) {
    status.textContent=renderer.name+" · XPBD";
    status.dataset.ready="";
    readouts();
    animation=requestAnimationFrame(frame);
  } else {
    blocked();
  }
} catch(error) {
  console.error(error);
  blocked();
}
