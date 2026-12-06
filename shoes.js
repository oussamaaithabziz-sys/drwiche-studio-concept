import * as THREE from './vendor/three.module.min.js';

// Original photos remain unchanged. Measure the visible sole, rather than the
// image rectangle, to place each shoe directly on its existing shelf.
export function createShoeDisplay({texture,material,width,height,alphaCutout=false}){
 const group=new THREE.Group(),floorY=-.6;
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(texture.image,0,0,256,256);const pixels=ctx.getImageData(0,0,256,256).data;
 let bottom=0,minX=256,maxX=0;
 for(let y=0;y<256;y++){let count=0;for(let x=0;x<256;x++){const i=(y*256+x)*4;if(pixels[i+3]>100&&(alphaCutout||Math.min(pixels[i],pixels[i+1],pixels[i+2])<225)){count++;minX=Math.min(minX,x);maxX=Math.max(maxX,x)}}if(count>3)bottom=y+1}
 if(!bottom){bottom=256;minX=0;maxX=255}
 const soleY=(.5-bottom/256)*height,offset=floorY-soleY;
 const geometry=new THREE.PlaneGeometry(width,height);geometry.translate(0,offset,0);geometry.computeBoundingSphere();
 const mesh=new THREE.Mesh(geometry,material);group.add(mesh);
 // A tight contact shadow joins the sole to the shelf. A broader, faint shadow
 // adds depth without a glowing stand or suspended product animation.
 const shade=document.createElement('canvas');shade.width=shade.height=128;const g=shade.getContext('2d'),gradient=g.createRadialGradient(64,64,5,64,64,64);gradient.addColorStop(0,'rgba(0,0,0,.9)');gradient.addColorStop(.55,'rgba(0,0,0,.4)');gradient.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gradient;g.fillRect(0,0,128,128);const map=new THREE.CanvasTexture(shade);
 const visibleWidth=width*(maxX-minX+1)/256,centerX=((minX+maxX)/512-.5)*width;
 for(const [depth,opacity,rise] of[[.42,.48,.003],[.14,.85,.005]]){const shadow=new THREE.Mesh(new THREE.PlaneGeometry(visibleWidth*1.05,depth),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity}));shadow.rotation.x=-Math.PI/2;shadow.position.set(centerX,floorY+rise,0);group.add(shadow)}
 let focused=false,amount=0;
 return{group,front:mesh,
  setHover(value){focused=value},
  update(seconds,disabled){amount=disabled?0:THREE.MathUtils.lerp(amount,focused?1:0,.1);material.color.setScalar(.96+amount*.04)},
  state(){return{soleY:soleY+offset,shelfY:floorY,contactGap:soleY+offset-floorY,position:mesh.position.toArray(),rotation:mesh.rotation.toArray().slice(0,3),scale:mesh.scale.x,hover:amount}}
 };
}
