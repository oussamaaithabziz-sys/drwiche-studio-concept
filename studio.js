import * as THREE from './vendor/three.module.min.js';
import {createHangingGarment} from './garments.js';
import {createShoeDisplay} from './shoes.js';

// Original architecture with photo-informed volumetric cloth displays suspended
// from physical hangers. These are display approximations, not scanned SKU meshes.
export async function createStudio({container,products,categories,onSelect}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;container.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#242a22');scene.fog=new THREE.Fog('#333a2c',27,65);
 const camera=new THREE.PerspectiveCamera(43,1,.1,90),target=new THREE.Vector3(0,2.5,0);
 const outside={p:new THREE.Vector3(10.5,5.3,19.5),t:new THREE.Vector3(.5,2.9,.2)};
 const inside={p:new THREE.Vector3(7.5,4.4,11.8),t:new THREE.Vector3(0,2.35,-1.6)};
 camera.position.copy(outside.p);target.copy(outside.t);camera.lookAt(target);
 let seed=31;const rand=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
 function texture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
 function concrete(base){return texture(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<22000;i++){const v=rand()>.5?255:0;g.fillStyle=`rgba(${v},${v},${v},${rand()*.07})`;const s=rand()*6+1;g.fillRect(rand()*w,rand()*h,s,s)}for(let i=0;i<25;i++){g.strokeStyle='rgba(0,0,0,.025)';g.lineWidth=rand()*18;g.beginPath();g.moveTo(rand()*w,0);g.lineTo(rand()*w,h);g.stroke()}})}
 const wallTex=concrete('#dad7cb'),floorTex=concrete('#bab9ac'),frontTex=concrete('#4c5345');
 for(const t of [wallTex,floorTex]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,3)}
 const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...opts});
 const plaster=mat('#f0ece1',{map:wallTex}),floorMat=mat('#d7d4c6',{map:floorTex,roughness:.62}),dark=mat('#222a23',{metalness:.55,roughness:.35}),steel=mat('#747d6c',{metalness:.8,roughness:.32}),lime=mat('#d4f34a'),charcoal=mat('#252d23');
 function box(w,h,d,x,y,z,m,parent=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
 function plane(w,h,x,y,z,m,parent=scene){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);parent.add(o);return o}
 function rod(a,b,r=.035,m=steel,parent=scene){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),dir=vb.clone().sub(va);const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,dir.length(),10),m);o.position.copy(va.add(vb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());o.castShadow=true;parent.add(o);return o}
 function sign(text,w,h,x,y,z,{bg='#1c241d',color='#d4f34a',size=135,rot=0,parent=scene}={}){const tex=texture(1024,256,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=color;g.font=`900 ${size}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,W/2,H/2,970)});const o=plane(w,h,x,y,z,new THREE.MeshBasicMaterial({map:tex}),parent);o.rotation.y=rot;return o}
 // Room shell and structural framing.
 box(17,.25,15,0,-.18,-.4,floorMat);box(17,7,.3,0,3.5,-6.1,plaster);box(.3,7,12,-8.3,3.5,-.2,plaster);box(.3,7,12,8.3,3.5,-.2,plaster);
 box(17,.3,12,0,7,-.2,charcoal);for(const x of[-7.5,0,7.5])box(.18,.25,12,x,6.72,-.2,dark);
 for(let x=-8;x<=8;x+=2)box(.015,.012,14,x,-.047,-.4,mat('#898c7c'));for(let z=-7;z<7;z+=2)box(16,.014,.016,0,-.045,z,mat('#969680'));
 // Facade behind the typography. A rolling metal shutter opens into the studio.
 const facade=mat('#69705c',{map:frontTex});box(2.2,8,1,-8.6,4,5,facade);box(2.2,8,1,8.6,4,5,facade);box(19.5,1.25,1,0,7.5,5,facade);
 box(.18,7.1,.25,-7.4,3.55,5.2,steel);box(.18,7.1,.25,7.4,3.55,5.2,steel);box(15.2,.5,.8,0,7,5.1,dark);
 const shutter=new THREE.Group();scene.add(shutter);
 const shutterTex=texture(1536,1024,(g,w,h)=>{g.fillStyle='#78836b';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=23){g.fillStyle='#47513f';g.fillRect(0,y,w,3);g.fillStyle='#a5ad8b';g.fillRect(0,y+4,w,2)}for(let i=0;i<17000;i++){g.fillStyle=rand()>.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.05)';g.fillRect(rand()*w,rand()*h,rand()*4,rand()*8)}g.save();g.translate(w*.51,h*.48);g.rotate(-.06);g.fillStyle='#ced2bb';g.fillRect(-490,-152,980,310);g.fillStyle='#1a2318';g.textAlign='center';g.font='900 185px Arial';g.fillText('DRWICHE',0,35);g.font='bold 31px monospace';g.fillText('FROM DRWICHE TO DRWICHE.',0,105);g.restore();g.strokeStyle='#cddf88';g.lineWidth=9;g.beginPath();g.moveTo(1040,690);g.bezierCurveTo(1300,570,1410,800,1220,820);g.stroke();g.font='900 125px Arial';g.fillStyle='#1a2318';g.fillText('03',1280,960)});
 const shutterMat=mat('#ffffff',{map:shutterTex,metalness:.38,roughness:.58});plane(14.7,6.8,0,3.43,5.25,shutterMat,shutter);box(14.7,.12,.12,0,.09,5.27,dark,shutter);
 for(const x of[-6.8,6.8]){box(.1,6.8,.08,x,3.43,5.33,steel,shutter);box(.03,7,.03,x,3.5,5.5,mat('#d4f34a',{emissive:'#a1ad40',emissiveIntensity:.8}))}
 const ground=box(70,.2,40,0,-.37,12,mat('#303b2e',{roughness:.3,map:frontTex}));ground.receiveShadow=true;
 sign('DRWICHE — STUDIO 003',8.5,.56,0,7.53,5.53,{size:66,color:'#e5ead4',bg:'#333e2c'});
 // Rear identity and a glowing lime panel.
 sign('drwiche',6.5,1.25,.3,5.4,-5.87,{bg:'#242d22',color:'#d4f34a',size:185});
 sign('FROM DRWICHE TO DRWICHE.',6.5,.3,.3,4.6,-5.87,{bg:'#242d22',color:'#e3e7d8',size:33});
 box(2.3,4.7,.08,6.8,2.4,-5.89,lime);sign('D.',1.8,1.3,6.8,3.5,-5.83,{bg:'#d4f34a',color:'#232d21',size:230});sign('WEAR YOUR OWN RULES',1.8,.4,6.8,1.6,-5.82,{bg:'#d4f34a',color:'#232d21',size:29});
 // Steel rails, hangers, shoe shelving, original display furniture.
 for(const x of[-5.5,4.6]){rod([x,.1,-3.7],[x,3.9,-3.7],.055);rod([x-.4,.12,-3.7],[x+.4,.12,-3.7],.055)}rod([-5.5,3.9,-3.7],[4.6,3.9,-3.7],.055);
 for(const z of[-3.5,2.3])rod([6,.1,z],[6,3.9,z],.045);rod([6,3.9,-3.5],[6,3.9,2.3],.055);
 for(const y of[.7,2.0,3.3]){box(2.7,.1,1.3,-6.5,y,-.4,mat('#686c5b',{roughness:.95}));box(2.7,.035,.08,-6.5,y+.09,.22,mat('#8d9278',{roughness:.7}));}for(const x of[-7.8,-5.2])rod([x,0,-.75],[x,4.2,-.75],.035);
 // Display table, sculptural cube and bench.
 box(4,.22,1.5,-.6,.95,.5,mat('#3d4635'));for(const x of[-2.2,1])for(const z of[0,1])box(.08,.9,.08,x,.45,z,dark);
 for(let i=0;i<4;i++)box(1.15,.09,.85,-1.3,1.12+i*.09,.5,mat(['#525b3a','#afb099','#292d28','#6d7650'][i]));
 box(1.5,1.2,1.5,3.4,.6,1.6,mat('#d4f34a'));sign('d.',1.0,.8,3.4,.68,2.36,{bg:'#d4f34a',color:'#242e1e',size:205});
 box(3,.35,1.0,-4.2,.55,2.7,mat('#564d38',{roughness:.6}));for(const x of[-5.3,-3.1])box(.1,.4,.8,x,.2,2.7,dark);
 const rug=plane(5,3,0,.005,1,new THREE.MeshStandardMaterial({color:'#777e50',roughness:1}));rug.rotation.x=-Math.PI/2;
 // Rack-end mirror, poster, small shop details.
 const mirror=box(1.6,3.6,.08,7.95,2,-1.1,mat('#697767',{metalness:.95,roughness:.18}));mirror.rotation.y=-Math.PI/2;
 sign('NO RULES. JUST YOU.',2.1,1.4,-6.5,5.3,-5.9,{bg:'#2a3325',color:'#d4f34a',size:66});
 box(.9,.9,.2,-7.5,.46,3.5,dark);box(.9,.9,.2,7.5,.46,3.5,dark);
 // Warm daylight with real cast shadows and luminous ceiling strips.
 scene.add(new THREE.HemisphereLight('#fff8e9','#50584a',2.1));const sun=new THREE.DirectionalLight('#fff3da',2.5);sun.position.set(-3,10,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:35});sun.shadow.bias=-.0008;sun.shadow.normalBias=.035;scene.add(sun);
 const fill=new THREE.PointLight('#e6efc4',42,22,2);fill.position.set(4,5,-3);scene.add(fill);const warm=new THREE.PointLight('#ffd291',32,15,2);warm.position.set(-4,4,-3);scene.add(warm);
 for(const x of[-4,3]){rod([x,7,-2],[x,6.15,-2],.015,dark);box(3,.08,.24,x,6.1,-2,mat('#fff3b9',{emissive:'#fff1ae',emissiveIntensity:3}));}
 const items=[],loader=new THREE.TextureLoader(),cache=new Map();let active=false,hover=null,anim=null,drag=null,zoneName='all',raf,visible=true,focusReturn=null;
 const lookGoals={all:inside,jackets:{p:new THREE.Vector3(1.9,3.1,5.3),t:new THREE.Vector3(-.7,2.6,-3.7)},hoodies:{p:new THREE.Vector3(-1.2,3.2,5.8),t:new THREE.Vector3(-2,2.5,-3.7)},denim:{p:new THREE.Vector3(2,3.3,5.5),t:new THREE.Vector3(5.8,2.3,-.4)},sneakers:{p:new THREE.Vector3(-1.2,3,6),t:new THREE.Vector3(-6.2,2.4,-.1)}};
 const getTexture=src=>{if(!cache.has(src))cache.set(src,new Promise((resolve,reject)=>loader.load(src,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;resolve(t)},undefined,reject)));return cache.get(src)};
 function displayMaterial(tex){const m=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true,alphaTest:.18,depthWrite:true});m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float sourceWhite = min(sampledDiffuseColor.r, min(sampledDiffuseColor.g, sampledDiffuseColor.b));
 diffuseColor.a *= 1.0 - smoothstep(0.76, 0.94, sourceWhite);
 `)};m.customProgramCacheKey=()=> 'catalog-display-v1';return m}
 async function addProduct(p,x,y,z,w,h,rot=0,type='clothing',src=null,crop=1){
  if(!p)return;const tex=await getTexture(src||p.images[0]);let group,mesh;
  if(type==='clothing'){
   const denim=p.categories.includes('gilets-copy');
   const rig=createHangingGarment({texture:tex,width:w,height:h,crop,denim,hooded:/hood|capuche|chinese jacket/i.test(p.name),backdropLevel:/sakura/i.test(p.name)?180:205,phase:(x+8)*.73});group=rig.group;mesh=rig.front;group.position.set(denim?6:x,3.9,denim?z:-3.7);group.userData.rig=rig;group.userData.mainRack=!denim;group.userData.railAnchor=group.position.clone();
  }else{const material=src?new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true,alphaTest:.1}):displayMaterial(tex);const display=createShoeDisplay({texture:tex,material,width:w,height:h,alphaCutout:!!src});group=display.group;mesh=display.front;group.position.set(x,y,z);group.userData.shoe=display;}
  group.rotation.y=rot;scene.add(group);mesh.userData.product=p;mesh.userData.group=group;mesh.userData.type=type;items.push(mesh);group.userData.baseY=group.position.y;group.userData.baseRot=rot;group.userData.product=p;return group;
 }
 const named=s=>products.find(p=>p.name.toLowerCase().includes(s.toLowerCase()));
 const rack=[named('Quarter-zip'),named('Sakura'),named('Jacket gattifa'),named('Chinese jacket 220'),named('Sweat Ralph Lauren'),named('Puffer a capuche Masque')].filter(Boolean);
 const tasks=rack.map((p,i)=>addProduct(p,-4.75+i*1.65,2.72,-3.65,1.65,1.9,(i%2?.03:-.05)));
 const denim=[named('Jean baggy grey'),named('Jean baggy bleu'),named('Jean baggy black N-vero')];denim.forEach((p,i)=>tasks.push(addProduct(p,5.8,2.3,-2.7+i*1.9,1.25,2.55,-.63)));
 [named('LANVIN'),named('Adizero'),named('Sabo Birkenstock')].forEach((p,i)=>tasks.push(addProduct(p,-6.5,1.35+i*1.3,-.1,2.25,i<2?1.6:1.05,.35,'shoe',i===0?'assets/studio/lanvin-cutout.png':i===1?'assets/studio/adizero-cutout.png':null)));
 await Promise.all(tasks);await document.fonts.ready;
 let rackRequest=0;
 async function setRack(name){const request=++rackRequest;const picks=name==='hoodies'?[named('Hoodie Life of the party'),named('Hoodie Van Gogh'),named('Hooddie dreams')]:name==='jackets'?[named('Sakura'),named('Jacket gattifa'),named('Chinese jacket 220'),named('Puffer a capuche Masque')]:rack;const prepared=await Promise.all(picks.filter(Boolean).map(async p=>({p,tex:await getTexture(p.images[0])})));if(request!==rackRequest)return;for(let i=items.length-1;i>=0;i--){const item=items[i];if(item.userData.group.userData.mainRack){scene.remove(item.userData.group);item.userData.group.userData.rig?.dispose();items.splice(i,1)}}for(let i=0;i<prepared.length;i++){if(request!==rackRequest)return;const{p}=prepared[i],width=prepared.length<=4?2:1.65,x=(i-(prepared.length-1)/2)*(prepared.length<=4?2.1:1.65)-.6;await addProduct(p,x,2.72,-3.65,width,2.25,.06*(i%2?1:-1),'clothing',null,name==='hoodies'?.5:1)}}
 function resize(){const w=container.clientWidth,h=container.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<600?59:43;camera.updateProjectionMatrix();if(w<600){outside.p.set(7,4.7,21);outside.t.set(.4,3,.5);inside.p.set(6.3,4.8,15);inside.t.set(0,2.45,-1.4)}else{outside.p.set(10.5,5.3,19.5);outside.t.set(.5,2.9,.2);inside.p.set(7.5,4.4,11.8);inside.t.set(0,2.35,-1.6)}if(!anim){const s=active?lookGoals[zoneName]:outside;camera.position.copy(s.p);target.copy(s.t)}render()}
 const ease=t=>1-Math.pow(1-t,3);
 function move(dest,duration=1300,door){if(anim){anim.resolve?.();anim=null}return new Promise(resolve=>{anim={start:performance.now(),duration:reduced.matches?0:duration,p:camera.position.clone(),t:target.clone(),dest,door:door??shutter.position.y,doorStart:shutter.position.y,resolve};if(reduced.matches){camera.position.copy(dest.p);target.copy(dest.t);shutter.position.y=anim.door;anim=null;render();resolve()}})}
 function render(){camera.lookAt(target);renderer.render(scene,camera)}
 function tick(now){raf=requestAnimationFrame(tick);if(!visible&&!anim)return;if(anim){const t=Math.min(1,(now-anim.start)/Math.max(anim.duration,1)),v=ease(t);camera.position.lerpVectors(anim.p,anim.dest.p,v);target.lerpVectors(anim.t,anim.dest.t,v);shutter.position.y=THREE.MathUtils.lerp(anim.doorStart,anim.door,v);if(t===1){const fn=anim.resolve;anim=null;fn?.()}}for(const item of items){const g=item.userData.group,rig=g.userData.rig;if(g.userData.shoe){g.userData.shoe.setHover(active&&item===hover);g.userData.shoe.update(now/1000,!active||reduced.matches)}if(rig){rig.setHover(active&&item===hover);rig.update(now/1000,!active||reduced.matches);if(g.userData.returnToAnchor){g.position.lerp(g.userData.railAnchor,reduced.matches?1:.13);if(g.position.distanceToSquared(g.userData.railAnchor)<.000001){g.position.copy(g.userData.railAnchor);g.userData.returnToAnchor=false}}}}render()}
 const obs=new IntersectionObserver(([e])=>{visible=e.isIntersecting});obs.observe(container);new ResizeObserver(resize).observe(container);resize();raf=requestAnimationFrame(tick);
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),label=document.querySelector('#object-label');
 function hit(e){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);return ray.intersectObjects(items)[0]?.object}
 container.addEventListener('pointermove',e=>{if(!active)return;if(drag&&e.buttons===1){const dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(drag.moved){label.hidden=true;if(drag.item){const g=drag.item.userData.group,axis=g.userData.mainRack?'x':'z';g.position[axis]=g.userData.railAnchor[axis]+THREE.MathUtils.clamp(dx*.003,-.25,.25);g.userData.rig.nudge(THREE.MathUtils.clamp((dx-drag.lastDx)*.002,-.025,.025));drag.lastDx=dx}else{anim=null;camera.position.x=Math.max(-3,Math.min(10,drag.camX-dx*.014));target.x=Math.max(-3,Math.min(3,drag.targetX-dx*.006))}}return}hover=hit(e);renderer.domElement.style.cursor=hover?'pointer':'grab';label.hidden=!hover;if(hover){label.textContent=hover.userData.product.name+' ↗';const r=container.getBoundingClientRect();label.style.left=Math.max(8,Math.min(e.clientX-r.left+15,r.width-225))+'px';label.style.top=Math.max(90,e.clientY-r.top-35)+'px'}});
 container.addEventListener('pointerdown',e=>{if(!active||e.button!==0)return;const candidate=hit(e),item=candidate?.userData.group.userData.rig?candidate:null;if(item)item.userData.group.userData.returnToAnchor=false;drag={x:e.clientX,y:e.clientY,camX:camera.position.x,targetX:target.x,moved:false,lastDx:0,item};renderer.domElement.setPointerCapture?.(e.pointerId)});
 function releaseDrag(){if(drag?.item)drag.item.userData.group.userData.returnToAnchor=true;drag=null}
 container.addEventListener('pointerup',e=>{if(!active)return;if(drag&&!drag.moved&&Math.abs(e.clientY-drag.y)<12){const item=hit(e);if(item)onSelect(item.userData.product.id)}releaseDrag()});container.addEventListener('pointercancel',releaseDrag);container.addEventListener('pointerleave',()=>{label.hidden=true;hover=null});
 const api={enter(){active=true;zoneName='all';setRack('all');return move(inside,1850,7.5)},leave(){active=false;zoneName='all';label.hidden=true;return move(outside,1400,0)},zone(name){zoneName=lookGoals[name]?name:'all';hover=null;label.hidden=true;focusReturn=null;if(zoneName==='all'||zoneName==='hoodies'||zoneName==='jackets')setRack(zoneName).catch(e=>console.warn('Rack:',e.message));if(zoneName==='denim'&&!reduced.matches)items.filter(i=>i.userData.group.userData.rig&&!i.userData.group.userData.mainRack).forEach((item,i)=>item.userData.group.userData.rig.nudge(.07+i*.025));return move(lookGoals[zoneName],1100,7.5)},highlight(id){label.hidden=true;const it=items.find(o=>o.userData.product.id===id);if(it&&active&&window.scrollY<container.clientHeight*.5){focusReturn={p:camera.position.clone(),t:target.clone()};const v=it.geometry.boundingSphere.center.clone().applyMatrix4(it.matrixWorld);const shift=container.clientWidth>600?1.1:0;move({p:v.clone().add(new THREE.Vector3(shift+.2,.35,4.5)),t:v.clone().add(new THREE.Vector3(shift,0,0))},900,7.5)}},unhighlight(){if(focusReturn){move(focusReturn,850,7.5);focusReturn=null}},capture(t){anim=null;const v=ease(Math.max(0,Math.min(1,t)));camera.position.lerpVectors(outside.p,inside.p,v);target.lerpVectors(outside.t,inside.t,v);shutter.position.y=v*7.5;render()},get products(){return items.map(i=>i.userData.product.id)},get renderer(){return renderer},get camera(){return camera},projectProduct(id){const item=items.find(o=>o.userData.product.id===id);if(!item)return null;const v=item.geometry.boundingSphere.center.clone().applyMatrix4(item.matrixWorld).project(camera),r=container.getBoundingClientRect();return{x:(v.x+1)*r.width/2+r.left,y:(1-v.y)*r.height/2+r.top}}};
 api.shoeState=()=>items.filter(i=>i.userData.group.userData.shoe).map(i=>({id:i.userData.product.id,...i.userData.group.userData.shoe.state()}));
 api.hangingState=()=>items.filter(i=>i.userData.group.userData.rig).map(i=>{const g=i.userData.group;return{id:i.userData.product.id,anchor:g.userData.railAnchor.toArray(),position:g.position.toArray(),swing:g.userData.rig.swing.rotation.z,vertices:i.geometry.attributes.position.count,depth:i.geometry.boundingBox.max.z-i.geometry.boundingBox.min.z,castsShadow:i.castShadow}});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);document.body.classList.add('scene-failed');document.querySelector('.fallback').hidden=false});
 return api;
}
