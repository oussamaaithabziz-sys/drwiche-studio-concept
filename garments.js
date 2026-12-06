import * as THREE from './vendor/three.module.min.js';

// Photo-informed display geometry, not a scan or a sewing-pattern reconstruction.
// Source photographs are unchanged. Their silhouettes define an enclosed, gently
// inflated cloth surface; a rigid hook and shoulder support carry that surface.
const surfaceCache=new Map();
let fabricNormal;
function weave(){
 if(fabricNormal)return fabricNormal;
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),im=g.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4;im.data[i]=128+Math.sin(x*Math.PI/2)*15;im.data[i+1]=128+Math.cos(y*Math.PI/2)*12;im.data[i+2]=254;im.data[i+3]=255}
 g.putImageData(im,0,0);fabricNormal=new THREE.CanvasTexture(c);fabricNormal.wrapS=fabricNormal.wrapT=THREE.RepeatWrapping;fabricNormal.repeat.set(38,38);return fabricNormal;
}
function readSilhouette(tex,crop,backdropLevel){
 const key=tex.uuid+':'+crop+':'+backdropLevel;if(surfaceCache.has(key))return surfaceCache.get(key);
 const size=192,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d',{willReadFrequently:true}),im=tex.image;
 g.drawImage(im,0,0,im.width*crop,im.height,0,0,size,size);
 const rgb=g.getImageData(0,0,size,size).data,background=new Uint8Array(size*size),queue=new Int32Array(size*size);let head=0,tail=0;
 function isBackdrop(i){const k=i*4,r=rgb[k],g=rgb[k+1],b=rgb[k+2];return rgb[k+3]<50||(Math.min(r,g,b)>backdropLevel&&Math.max(r,g,b)-Math.min(r,g,b)<(backdropLevel<200?75:48))}
 function seed(i){if(!background[i]&&isBackdrop(i)){background[i]=1;queue[tail++]=i}}
 for(let i=0;i<size;i++){seed(i);seed((size-1)*size+i);seed(i*size);seed(i*size+size-1)}
 while(head<tail){const i=queue[head++],x=i%size,y=(i/size)|0;if(x)seed(i-1);if(x<size-1)seed(i+1);if(y)seed(i-size);if(y<size-1)seed(i+size)}
 // Keep the largest connected foreground so source labels/neighboring garments
 // do not become floating pieces of fabric.
 const seen=new Uint8Array(size*size);let largest=[];
 for(let start=0;start<seen.length;start++){if(seen[start]||background[start])continue;head=0;tail=0;queue[tail++]=start;seen[start]=1;const component=[];
 while(head<tail){const i=queue[head++],x=i%size,y=(i/size)|0;component.push(i);for(const n of[x?i-1:-1,x<size-1?i+1:-1,y?i-size:-1,y<size-1?i+size:-1])if(n>=0&&!seen[n]&&!background[n]){seen[n]=1;queue[tail++]=n}}
 if(component.length>largest.length)largest=component;
 }
 const mask=new Uint8Array(size*size);let minX=size,minY=size,maxX=0,maxY=0;const colors=[[],[],[]];
 for(const i of largest){mask[i]=1;const x=i%size,y=(i/size)|0;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);if(i%7===0)for(let k=0;k<3;k++)colors[k].push(rgb[i*4+k])}
 for(const a of colors)a.sort((a,b)=>a-b);const color=new THREE.Color(...colors.map(a=>(a[Math.floor(a.length*.45)]||80)/255)).convertSRGBToLinear();
 const pixels=new Uint8Array(size*size*4);for(let i=0;i<mask.length;i++){const v=mask[i]?255:0;pixels.set([v,v,v,255],i*4)}const alpha=new THREE.DataTexture(pixels,size,size);alpha.flipY=true;alpha.minFilter=alpha.magFilter=THREE.LinearFilter;alpha.repeat.x=1/crop;alpha.needsUpdate=true;
 const data={mask,size,minX,maxX,minY,maxY,color,alpha,aspect:(maxY-minY+1)/(maxX-minX+1)*im.height/(im.width*crop)};surfaceCache.set(key,data);return data;
}
function buildCloth(tex,width,maxHeight,crop,denim,backdropLevel){
 const s=readSilhouette(tex,crop,backdropLevel),nx=128,ny=152,W=nx+1,H=ny+1,count=W*H;
 const height=Math.min(maxHeight,width*s.aspect),top=denim?-.34:-.29;
 const filled=new Uint8Array(nx*ny),distance=new Float32Array(count);distance.fill(100);
 const inside=(u,v)=>{const x=Math.round(s.minX+u*(s.maxX-s.minX)),y=Math.round(s.minY+v*(s.maxY-s.minY));return s.mask[y*s.size+x]===1};
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)filled[y*nx+x]=inside((x+.5)/nx,(y+.5)/ny)?1:0;
 const cell=(x,y)=>x>=0&&x<nx&&y>=0&&y<ny?filled[y*nx+x]:0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!cell(x,y)||!cell(x-1,y)||!cell(x,y-1)||!cell(x-1,y-1))distance[y*W+x]=0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(x)distance[i]=Math.min(distance[i],distance[i-1]+1);if(y)distance[i]=Math.min(distance[i],distance[i-W]+1)}
 for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;if(x<W-1)distance[i]=Math.min(distance[i],distance[i+1]+1);if(y<H-1)distance[i]=Math.min(distance[i],distance[i+W]+1)}
 for(let pass=0;pass<5;pass++){const old=distance.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(old[i]>0)distance[i]=(old[i]*4+old[i-1]+old[i+1]+old[i-W]+old[i+W])/8}}
 const positions=new Float32Array(count*3),backPositions=new Float32Array(count*3),uv=new Float32Array(count*2),frontIndices=[],backIndices=[],edgePositions=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const i=y*W+x,u=x/nx,v=y/ny,px=(u-.5)*width,py=top-v*height;
 const edge=Math.min(1,distance[i]/9),volume=(denim?.07:.09)*Math.sin(Math.min(1,distance[i]/22)*Math.PI*.5);
 const shoulder=Math.max(0,(v-.15)/.85),fold=edge*(Math.sin(u*33+v*2.3)*.007+Math.sin(u*17-v*1.4)*.009)*shoulder;
 const drape=-.035*Math.sin(v*Math.PI)+.02*Math.cos(u*9)*shoulder;
 positions.set([px,py,volume+fold+drape],i*3);backPositions.set([px,py,-volume*.65+fold*.5+drape],i*3);
 uv.set([(s.minX+u*(s.maxX-s.minX))/s.size*crop,1-(s.minY+v*(s.maxY-s.minY))/s.size],i*2);
 }
 function edge(a,b){const af=Array.from(positions.slice(a*3,a*3+3)),bf=Array.from(positions.slice(b*3,b*3+3)),ab=Array.from(backPositions.slice(a*3,a*3+3)),bb=Array.from(backPositions.slice(b*3,b*3+3));edgePositions.push(...af,...ab,...bf,...bf,...ab,...bb)}
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){if(!cell(x,y))continue;const a=y*W+x,b=a+1,c=a+W,d=c+1;frontIndices.push(a,c,b,b,c,d);backIndices.push(a,b,c,b,d,c);if(!cell(x,y-1))edge(a,b);if(!cell(x,y+1))edge(d,c);if(!cell(x-1,y))edge(c,a);if(!cell(x+1,y))edge(b,d)}
 function geometry(pos,indices){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv.slice(),2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g}
 const edges=new THREE.BufferGeometry();edges.setAttribute('position',new THREE.Float32BufferAttribute(edgePositions,3));edges.computeVertexNormals();
 return{front:geometry(positions,frontIndices),back:geometry(backPositions,backIndices),edges,height,top,color:s.color,alpha:s.alpha};
}
function tube(points,radius,material,parent){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,28,radius,8,false),material);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh}
function cube(size,at,material,parent){const m=new THREE.Mesh(new THREE.BoxGeometry(...size),material);m.position.set(...at);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
export function createHangingGarment({texture,width,height,crop=1,denim=false,hooded=false,phase=0,backdropLevel=205}){
 const group=new THREE.Group(),swing=new THREE.Group();group.add(swing);swing.position.y=-.12;
 const chrome=new THREE.MeshStandardMaterial({color:'#b8b7a5',metalness:.92,roughness:.25}),wood=new THREE.MeshStandardMaterial({color:'#816344',roughness:.65}),black=new THREE.MeshStandardMaterial({color:'#24251f',roughness:.68});
 // Hook wraps around the rail at local (0,0,0); the stem carries the hanger.
 tube([[0,-.34,.025],[0,-.12,.025],[0,-.035,-.085],[0,.075,-.065],[0,.095,.025],[0,.035,.095],[0,-.015,.075]],.014,chrome,group);
 if(denim){cube([width*.82,.055,.055],[0,-.14,0],wood,swing);for(const x of[-width*.28,width*.28]){cube([.105,.17,.08],[x,-.25,.01],chrome,swing);cube([.09,.04,.10],[x,-.325,.015],black,swing)}}else{
 const arm=width*.3,drop=hooded?-.83:-.52,mid=hooded?-.58:-.39;
 tube([[-arm,drop,-.04],[-arm*.65,mid,-.055],[0,-.22,-.065],[arm*.65,mid,-.055],[arm,drop,-.04]],.035,wood,swing);
 tube([[-arm,drop,-.04],[0,drop-.03,-.04],[arm,drop,-.04]],.015,chrome,swing);
 }
 const cloth=buildCloth(texture,width,height,crop,denim,backdropLevel),time={value:0},strength={value:0},phaseUniform={value:phase};
 const frontMaterial=new THREE.MeshPhysicalMaterial({map:texture,alphaMap:cloth.alpha,alphaTest:.5,roughness:1,metalness:0,specularIntensity:.08,sheen:.08,sheenRoughness:1,sheenColor:new THREE.Color('#777777'),normalMap:weave(),normalScale:new THREE.Vector2(.025,.025),side:THREE.FrontSide});
 const backMaterial=new THREE.MeshPhysicalMaterial({color:cloth.color,roughness:1,specularIntensity:.08,sheen:.05,normalMap:weave(),normalScale:new THREE.Vector2(.03,.03)});
 function flutter(material){material.onBeforeCompile=shader=>{shader.uniforms.clothTime=time;shader.uniforms.clothMotion=strength;shader.uniforms.clothPhase=phaseUniform;shader.vertexShader='uniform float clothTime; uniform float clothMotion; uniform float clothPhase;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float freeHem = smoothstep(0.48, 2.3, -position.y);
 transformed.z += sin(position.x * 11.0 + clothTime * 1.5 + clothPhase) * 0.012 * freeHem * clothMotion;
 transformed.x += sin(clothTime * 1.2 + position.y * 2.0 + clothPhase) * 0.006 * freeHem * clothMotion;`)};material.customProgramCacheKey=()=> 'hanging-cloth-v2'}
 flutter(frontMaterial);flutter(backMaterial);
 const front=new THREE.Mesh(cloth.front,frontMaterial),back=new THREE.Mesh(cloth.back,backMaterial),seam=new THREE.Mesh(cloth.edges,backMaterial);for(const m of[front,back,seam]){m.position.y=.12;m.castShadow=true;m.receiveShadow=false;swing.add(m)}
 // Shadow depth uses the same hem deformation as the visible cloth.
 for(const m of[front,back]){const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});flutter(depth);m.customDepthMaterial=depth}
 let angle=0,velocity=0,lastTime=null,impulse=0,focused=false;
 return{group,front,back,swing,anchor:new THREE.Vector3(0,0,0),height:cloth.height,
  setHover(value){if(value&&!focused)impulse+=.2;focused=value},
  nudge(v=.12){impulse+=v},
  update(seconds,disabled=false){const dt=lastTime===null?1/60:Math.min(.035,Math.max(0,seconds-lastTime));lastTime=seconds;if(disabled){angle=velocity=impulse=0;swing.rotation.set(0,0,0);strength.value=0;return}const target=Math.sin(seconds*.75+phase)*.004+(focused?.025:0);velocity+=(-10*(angle-target)-3.2*velocity)*dt+impulse;impulse=0;angle+=velocity*dt;angle=THREE.MathUtils.clamp(angle,-.11,.11);swing.rotation.z=angle;swing.rotation.x=Math.sin(seconds*.58+phase)*.006;time.value=seconds;strength.value=1},
  dispose(){const gs=new Set(),ms=new Set();group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);if(o.customDepthMaterial)ms.add(o.customDepthMaterial)});for(const g of gs)g.dispose();for(const m of ms)m.dispose()}
 };
}
