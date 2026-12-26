import{BufferGeometry as zc,Float32BufferAttribute as Br}from"three";import{Vector3 as Kt,Line3 as Dc,Plane as Oc,Triangle as Nc}from"three";var vn=0,Uc=1,Bc=new Kt,Nr=new Dc,qs=new Oc,Ur=new Kt,gn=new Nc,xn=class{constructor(){this.tolerance=-1,this.faces=[],this.newFaces=[],this.assigned=new yn,this.unassigned=new yn,this.vertices=[]}setFromPoints(e){if(e.length>=4){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.vertices.push(new Zs(e[t]));this.compute()}return this}setFromObject(e){let t=[];return e.updateMatrixWorld(!0),e.traverse(function(i){let n=i.geometry;if(n!==void 0){let s=n.attributes.position;if(s!==void 0)for(let o=0,r=s.count;o<r;o++){let a=new Kt;a.fromBufferAttribute(s,o).applyMatrix4(i.matrixWorld),t.push(a)}}}),this.setFromPoints(t)}containsPoint(e){let t=this.faces;for(let i=0,n=t.length;i<n;i++)if(t[i].distanceToPoint(e)>this.tolerance)return!1;return!0}intersectRay(e,t){let i=this.faces,n=-1/0,s=1/0;for(let o=0,r=i.length;o<r;o++){let a=i[o],h=a.distanceToPoint(e.origin),u=a.normal.dot(e.direction);if(h>0&&u>=0)return null;let c=u!==0?-h/u:0;if(!(c<=0)&&(u>0?s=Math.min(c,s):n=Math.max(c,n),n>s))return null}return n!==-1/0?e.at(n,t):e.at(s,t),t}intersectsRay(e){return this.intersectRay(e,Bc)!==null}makeEmpty(){return this.faces=[],this.vertices=[],this}addVertexToFace(e,t){return e.face=t,t.outside===null?this.assigned.append(e):this.assigned.insertBefore(t.outside,e),t.outside=e,this}removeVertexFromFace(e,t){return e===t.outside&&(e.next!==null&&e.next.face===t?t.outside=e.next:t.outside=null),this.assigned.remove(e),this}removeAllVerticesFromFace(e){if(e.outside!==null){let t=e.outside,i=e.outside;for(;i.next!==null&&i.next.face===e;)i=i.next;return this.assigned.removeSubList(t,i),t.prev=i.next=null,e.outside=null,t}}deleteFaceVertices(e,t){let i=this.removeAllVerticesFromFace(e);if(i!==void 0)if(t===void 0)this.unassigned.appendChain(i);else{let n=i;do{let s=n.next;t.distanceToPoint(n.point)>this.tolerance?this.addVertexToFace(n,t):this.unassigned.append(n),n=s}while(n!==null)}return this}resolveUnassignedPoints(e){if(this.unassigned.isEmpty()===!1){let t=this.unassigned.first();do{let i=t.next,n=this.tolerance,s=null;for(let o=0;o<e.length;o++){let r=e[o];if(r.mark===vn){let a=r.distanceToPoint(t.point);if(a>n&&(n=a,s=r),n>1e3*this.tolerance)break}}s!==null&&this.addVertexToFace(t,s),t=i}while(t!==null)}return this}computeExtremes(){let e=new Kt,t=new Kt,i=[],n=[];for(let s=0;s<3;s++)i[s]=n[s]=this.vertices[0];e.copy(this.vertices[0].point),t.copy(this.vertices[0].point);for(let s=0,o=this.vertices.length;s<o;s++){let r=this.vertices[s],a=r.point;for(let h=0;h<3;h++)a.getComponent(h)<e.getComponent(h)&&(e.setComponent(h,a.getComponent(h)),i[h]=r);for(let h=0;h<3;h++)a.getComponent(h)>t.getComponent(h)&&(t.setComponent(h,a.getComponent(h)),n[h]=r)}return this.tolerance=3*Number.EPSILON*(Math.max(Math.abs(e.x),Math.abs(t.x))+Math.max(Math.abs(e.y),Math.abs(t.y))+Math.max(Math.abs(e.z),Math.abs(t.z))),{min:i,max:n}}computeInitialHull(){let e=this.vertices,t=this.computeExtremes(),i=t.min,n=t.max,s=0,o=0;for(let f=0;f<3;f++){let m=n[f].point.getComponent(f)-i[f].point.getComponent(f);m>s&&(s=m,o=f)}let r=i[o],a=n[o],h,u;s=0,Nr.set(r.point,a.point);for(let f=0,m=this.vertices.length;f<m;f++){let y=e[f];if(y!==r&&y!==a){Nr.closestPointToPoint(y.point,!0,Ur);let p=Ur.distanceToSquared(y.point);p>s&&(s=p,h=y)}}s=-1,qs.setFromCoplanarPoints(r.point,a.point,h.point);for(let f=0,m=this.vertices.length;f<m;f++){let y=e[f];if(y!==r&&y!==a&&y!==h){let p=Math.abs(qs.distanceToPoint(y.point));p>s&&(s=p,u=y)}}let c=[];if(qs.distanceToPoint(u.point)<0){c.push(Rt.create(r,a,h),Rt.create(u,a,r),Rt.create(u,h,a),Rt.create(u,r,h));for(let f=0;f<3;f++){let m=(f+1)%3;c[f+1].getEdge(2).setTwin(c[0].getEdge(m)),c[f+1].getEdge(1).setTwin(c[m+1].getEdge(0))}}else{c.push(Rt.create(r,h,a),Rt.create(u,r,a),Rt.create(u,a,h),Rt.create(u,h,r));for(let f=0;f<3;f++){let m=(f+1)%3;c[f+1].getEdge(2).setTwin(c[0].getEdge((3-f)%3)),c[f+1].getEdge(0).setTwin(c[m+1].getEdge(1))}}for(let f=0;f<4;f++)this.faces.push(c[f]);for(let f=0,m=e.length;f<m;f++){let y=e[f];if(y!==r&&y!==a&&y!==h&&y!==u){s=this.tolerance;let p=null;for(let d=0;d<4;d++){let A=this.faces[d].distanceToPoint(y.point);A>s&&(s=A,p=this.faces[d])}p!==null&&this.addVertexToFace(y,p)}}return this}reindexFaces(){let e=[];for(let t=0;t<this.faces.length;t++){let i=this.faces[t];i.mark===vn&&e.push(i)}return this.faces=e,this}nextVertexToAdd(){if(this.assigned.isEmpty()===!1){let e,t=0,i=this.assigned.first().face,n=i.outside;do{let s=i.distanceToPoint(n.point);s>t&&(t=s,e=n),n=n.next}while(n!==null&&n.face===i);return e}}computeHorizon(e,t,i,n){this.deleteFaceVertices(i),i.mark=Uc;let s;t===null?s=t=i.getEdge(0):s=t.next;do{let o=s.twin,r=o.face;r.mark===vn&&(r.distanceToPoint(e)>this.tolerance?this.computeHorizon(e,o,r,n):n.push(s)),s=s.next}while(s!==t);return this}addAdjoiningFace(e,t){let i=Rt.create(e,t.tail(),t.head());return this.faces.push(i),i.getEdge(-1).setTwin(t.twin),i.getEdge(0)}addNewFaces(e,t){this.newFaces=[];let i=null,n=null;for(let s=0;s<t.length;s++){let o=t[s],r=this.addAdjoiningFace(e,o);i===null?i=r:r.next.setTwin(n),this.newFaces.push(r.face),n=r}return i.next.setTwin(n),this}addVertexToHull(e){let t=[];return this.unassigned.clear(),this.removeVertexFromFace(e,e.face),this.computeHorizon(e.point,null,e.face,t),this.addNewFaces(e,t),this.resolveUnassignedPoints(this.newFaces),this}cleanup(){return this.assigned.clear(),this.unassigned.clear(),this.newFaces=[],this}compute(){let e;for(this.computeInitialHull();(e=this.nextVertexToAdd())!==void 0;)this.addVertexToHull(e);return this.reindexFaces(),this.cleanup(),this}},Rt=(()=>{class l{constructor(){this.normal=new Kt,this.midpoint=new Kt,this.area=0,this.constant=0,this.outside=null,this.mark=vn,this.edge=null}static create(t,i,n){let s=new l,o=new Ni(t,s),r=new Ni(i,s),a=new Ni(n,s);return o.next=a.prev=r,r.next=o.prev=a,a.next=r.prev=o,s.edge=o,s.compute()}getEdge(t){let i=this.edge;for(;t>0;)i=i.next,t--;for(;t<0;)i=i.prev,t++;return i}compute(){let t=this.edge.tail(),i=this.edge.head(),n=this.edge.next.head();return gn.set(t.point,i.point,n.point),gn.getNormal(this.normal),gn.getMidpoint(this.midpoint),this.area=gn.getArea(),this.constant=this.normal.dot(this.midpoint),this}distanceToPoint(t){return this.normal.dot(t)-this.constant}}return l})(),Ni=class{constructor(e,t){this.vertex=e,this.prev=null,this.next=null,this.twin=null,this.face=t}head(){return this.vertex}tail(){return this.prev?this.prev.vertex:null}length(){let e=this.head(),t=this.tail();return t!==null?t.point.distanceTo(e.point):-1}lengthSquared(){let e=this.head(),t=this.tail();return t!==null?t.point.distanceToSquared(e.point):-1}setTwin(e){return this.twin=e,e.twin=this,this}},Zs=class{constructor(e){this.point=e,this.prev=null,this.next=null,this.face=null}},yn=class{constructor(){this.head=null,this.tail=null}first(){return this.head}last(){return this.tail}clear(){return this.head=this.tail=null,this}insertBefore(e,t){return t.prev=e.prev,t.next=e,t.prev===null?this.head=t:t.prev.next=t,e.prev=t,this}insertAfter(e,t){return t.prev=e,t.next=e.next,t.next===null?this.tail=t:t.next.prev=t,e.next=t,this}append(e){return this.head===null?this.head=e:this.tail.next=e,e.prev=this.tail,e.next=null,this.tail=e,this}appendChain(e){for(this.head===null?this.head=e:this.tail.next=e,e.prev=this.tail;e.next!==null;)e=e.next;return this.tail=e,this}remove(e){return e.prev===null?this.head=e.next:e.prev.next=e.next,e.next===null?this.tail=e.prev:e.next.prev=e.prev,this}removeSubList(e,t){return e.prev===null?this.head=t.next:e.prev.next=t.next,t.next===null?this.tail=e.prev:t.next.prev=e.prev,this}isEmpty(){return this.head===null}};var An=class extends zc{constructor(e=[]){super();let t=[],i=[],s=new xn().setFromPoints(e).faces;for(let o=0;o<s.length;o++){let r=s[o],a=r.edge;do{let h=a.head().point;t.push(h.x,h.y,h.z),i.push(r.normal.x,r.normal.y,r.normal.z),a=a.next}while(a!==r.edge)}this.setAttribute("position",new Br(t,3)),this.setAttribute("normal",new Br(i,3))}};import{Scene as kc,Camera as Xc,Mesh as Hc,PlaneGeometry as Vc,ShaderMaterial as jc,WebGLRenderTarget as Gc,RGBAFormat as zr,DataTexture as Yc,FloatType as kr,NoToneMapping as Wc,NearestFilter as wn,ClampToEdgeWrapping as Xr}from"three";var bn=class{constructor(e,t,i){this.variables=[],this.currentTextureIndex=0;let n=kr,s=new kc,o=new Xc;o.position.z=1;let r={passThruTexture:{value:null}},a=c(m(),r),h=new Hc(new Vc(2,2),a);s.add(h),this.setDataType=function(y){return n=y,this},this.addVariable=function(y,p,d){let A=this.createShaderMaterial(p),x={name:y,initialValueTexture:d,material:A,dependencies:null,renderTargets:[],wrapS:null,wrapT:null,minFilter:wn,magFilter:wn};return this.variables.push(x),x},this.setVariableDependencies=function(y,p){y.dependencies=p},this.init=function(){if(i.capabilities.isWebGL2===!1&&i.extensions.has("OES_texture_float")===!1)return"No OES_texture_float support for float textures.";if(i.capabilities.maxVertexTextures===0)return"No support for vertex shader textures.";for(let y=0;y<this.variables.length;y++){let p=this.variables[y];p.renderTargets[0]=this.createRenderTarget(e,t,p.wrapS,p.wrapT,p.minFilter,p.magFilter),p.renderTargets[1]=this.createRenderTarget(e,t,p.wrapS,p.wrapT,p.minFilter,p.magFilter),this.renderTexture(p.initialValueTexture,p.renderTargets[0]),this.renderTexture(p.initialValueTexture,p.renderTargets[1]);let d=p.material,A=d.uniforms;if(p.dependencies!==null)for(let x=0;x<p.dependencies.length;x++){let v=p.dependencies[x];if(v.name!==p.name){let g=!1;for(let T=0;T<this.variables.length;T++)if(v.name===this.variables[T].name){g=!0;break}if(!g)return"Variable dependency not found. Variable="+p.name+", dependency="+v.name}A[v.name]={value:null},d.fragmentShader=`
uniform sampler2D `+v.name+`;
`+d.fragmentShader}}return this.currentTextureIndex=0,null},this.compute=function(){let y=this.currentTextureIndex,p=this.currentTextureIndex===0?1:0;for(let d=0,A=this.variables.length;d<A;d++){let x=this.variables[d];if(x.dependencies!==null){let v=x.material.uniforms;for(let g=0,T=x.dependencies.length;g<T;g++){let S=x.dependencies[g];v[S.name].value=S.renderTargets[y].texture}}this.doRenderTarget(x.material,x.renderTargets[p])}this.currentTextureIndex=p},this.getCurrentRenderTarget=function(y){return y.renderTargets[this.currentTextureIndex]},this.getAlternateRenderTarget=function(y){return y.renderTargets[this.currentTextureIndex===0?1:0]},this.dispose=function(){h.geometry.dispose(),h.material.dispose();let y=this.variables;for(let p=0;p<y.length;p++){let d=y[p];d.initialValueTexture&&d.initialValueTexture.dispose();let A=d.renderTargets;for(let x=0;x<A.length;x++)A[x].dispose()}};function u(y){y.defines.resolution="vec2( "+e.toFixed(1)+", "+t.toFixed(1)+" )"}this.addResolutionDefine=u;function c(y,p){p=p||{};let d=new jc({uniforms:p,vertexShader:f(),fragmentShader:y});return u(d),d}this.createShaderMaterial=c,this.createRenderTarget=function(y,p,d,A,x,v){return y=y||e,p=p||t,d=d||Xr,A=A||Xr,x=x||wn,v=v||wn,new Gc(y,p,{wrapS:d,wrapT:A,minFilter:x,magFilter:v,format:zr,type:n,depthBuffer:!1})},this.createTexture=function(){let y=new Float32Array(e*t*4),p=new Yc(y,e,t,zr,kr);return p.needsUpdate=!0,p},this.renderTexture=function(y,p){r.passThruTexture.value=y,this.doRenderTarget(a,p),r.passThruTexture.value=null},this.doRenderTarget=function(y,p){let d=i.getRenderTarget(),A=i.xr.enabled,x=i.shadowMap.autoUpdate,v=i.outputColorSpace,g=i.toneMapping;i.xr.enabled=!1,i.shadowMap.autoUpdate=!1,"outputColorSpace"in i?i.outputColorSpace="srgb-linear":i.encoding=3e3,i.toneMapping=Wc,h.material=y,i.setRenderTarget(p),i.render(s,o),h.material=a,i.xr.enabled=A,i.shadowMap.autoUpdate=x,i.outputColorSpace=v,i.toneMapping=g,i.setRenderTarget(d)};function f(){return`void main()	{

	gl_Position = vec4( position, 1.0 );

}
`}function m(){return`uniform sampler2D passThruTexture;

void main() {

	vec2 uv = gl_FragCoord.xy / resolution.xy;

	gl_FragColor = texture2D( passThruTexture, uv );

}
`}}};import{Object3D as Qc,Vector3 as Sn,Quaternion as Gr}from"three";var Kc=new Sn,Hr=new Gr,qc=new Sn,Vr=new Sn,Zc=new Gr,jr=new Sn,Tn=class extends Qc{constructor(){super()}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.parent!==null?(this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix),this.matrixWorld.decompose(Vr,Zc,jr),this.matrix.decompose(Kc,Hr,qc),this.matrixWorld.compose(Vr,Hr,jr)):this.matrixWorld.copy(this.matrix),this.matrixWorldNeedsUpdate=!1,e=!0);for(let t=0,i=this.children.length;t<i;t++)this.children[t].updateMatrixWorld(e)}};import{REVISION as Jc}from"three";var Ke=parseInt(Jc.replace(/\D+/g,""));var Ui=Ke>=125?"uv1":"uv2";import{Object3D as $c,Vector2 as eh,Vector3 as Js,Matrix4 as qr}from"three";var En=class extends $c{constructor(e=document.createElement("div")){super(),this.isCSS2DObject=!0,this.element=e,this.element.style.position="absolute",this.element.style.userSelect="none",this.element.setAttribute("draggable",!1),this.center=new eh(.5,.5),this.addEventListener("removed",function(){this.traverse(function(t){t.element instanceof Element&&t.element.parentNode!==null&&t.element.parentNode.removeChild(t.element)})})}copy(e,t){return super.copy(e,t),this.element=e.element.cloneNode(!0),this.center=e.center,this}},gi=new Js,Yr=new qr,Wr=new qr,Qr=new Js,Kr=new Js,Mn=class{constructor(e={}){let t=this,i,n,s,o,r={objects:new WeakMap},a=e.element!==void 0?e.element:document.createElement("div");a.style.overflow="hidden",this.domElement=a,this.getSize=function(){return{width:i,height:n}},this.render=function(m,y){m.matrixWorldAutoUpdate===!0&&m.updateMatrixWorld(),y.parent===null&&y.matrixWorldAutoUpdate===!0&&y.updateMatrixWorld(),Yr.copy(y.matrixWorldInverse),Wr.multiplyMatrices(y.projectionMatrix,Yr),h(m,m,y),f(m)},this.setSize=function(m,y){i=m,n=y,s=i/2,o=n/2,a.style.width=m+"px",a.style.height=y+"px"};function h(m,y,p){if(m.isCSS2DObject){gi.setFromMatrixPosition(m.matrixWorld),gi.applyMatrix4(Wr);let d=m.visible===!0&&gi.z>=-1&&gi.z<=1&&m.layers.test(p.layers)===!0;if(m.element.style.display=d===!0?"":"none",d===!0){m.onBeforeRender(t,y,p);let x=m.element;x.style.transform="translate("+-100*m.center.x+"%,"+-100*m.center.y+"%)translate("+(gi.x*s+s)+"px,"+(-gi.y*o+o)+"px)",x.parentNode!==a&&a.appendChild(x),m.onAfterRender(t,y,p)}let A={distanceToCameraSquared:u(p,m)};r.objects.set(m,A)}for(let d=0,A=m.children.length;d<A;d++)h(m.children[d],y,p)}function u(m,y){return Qr.setFromMatrixPosition(m.matrixWorld),Kr.setFromMatrixPosition(y.matrixWorld),Qr.distanceToSquared(Kr)}function c(m){let y=[];return m.traverse(function(p){p.isCSS2DObject&&y.push(p)}),y}function f(m){let y=c(m).sort(function(d,A){if(d.renderOrder!==A.renderOrder)return A.renderOrder-d.renderOrder;let x=r.objects.get(d).distanceToCameraSquared,v=r.objects.get(A).distanceToCameraSquared;return x-v}),p=y.length;for(let d=0,A=y.length;d<A;d++)y[d].element.style.zIndex=p-d}}};import{Object3D as th,Vector3 as $r,Quaternion as ih,Matrix4 as ea}from"three";var Zr=new $r,nh=new ih,Jr=new $r,Pn=class extends th{constructor(e=document.createElement("div")){super(),this.isCSS3DObject=!0,this.element=e,this.element.style.position="absolute",this.element.style.pointerEvents="auto",this.element.style.userSelect="none",this.element.setAttribute("draggable",!1),this.addEventListener("removed",function(){this.traverse(function(t){t.element instanceof Element&&t.element.parentNode!==null&&t.element.parentNode.removeChild(t.element)})})}copy(e,t){return super.copy(e,t),this.element=e.element.cloneNode(!0),this}};var xt=new ea,sh=new ea,Fn=class{constructor(e={}){let t=this,i,n,s,o,r={camera:{style:""},objects:new WeakMap},a=e.element!==void 0?e.element:document.createElement("div");a.style.overflow="hidden",this.domElement=a;let h=document.createElement("div");h.style.transformOrigin="0 0",h.style.pointerEvents="none",a.appendChild(h);let u=document.createElement("div");u.style.transformStyle="preserve-3d",h.appendChild(u),this.getSize=function(){return{width:i,height:n}},this.render=function(p,d){let A=d.projectionMatrix.elements[5]*o;d.view&&d.view.enabled?(h.style.transform=`translate( ${-d.view.offsetX*(i/d.view.width)}px, ${-d.view.offsetY*(n/d.view.height)}px )`,h.style.transform+=`scale( ${d.view.fullWidth/d.view.width}, ${d.view.fullHeight/d.view.height} )`):h.style.transform="",p.matrixWorldAutoUpdate===!0&&p.updateMatrixWorld(),d.parent===null&&d.matrixWorldAutoUpdate===!0&&d.updateMatrixWorld();let x,v;d.isOrthographicCamera&&(x=-(d.right+d.left)/2,v=(d.top+d.bottom)/2);let g=d.view&&d.view.enabled?d.view.height/d.view.fullHeight:1,T=d.isOrthographicCamera?`scale( ${g} )scale(`+A+")translate("+c(x)+"px,"+c(v)+"px)"+f(d.matrixWorldInverse):`scale( ${g} )translateZ(`+A+"px)"+f(d.matrixWorldInverse),F=(d.isPerspectiveCamera?"perspective("+A+"px) ":"")+T+"translate("+s+"px,"+o+"px)";r.camera.style!==F&&(u.style.transform=F,r.camera.style=F),y(p,p,d)},this.setSize=function(p,d){i=p,n=d,s=i/2,o=n/2,a.style.width=p+"px",a.style.height=d+"px",h.style.width=p+"px",h.style.height=d+"px",u.style.width=p+"px",u.style.height=d+"px"};function c(p){return Math.abs(p)<1e-10?0:p}function f(p){let d=p.elements;return"matrix3d("+c(d[0])+","+c(-d[1])+","+c(d[2])+","+c(d[3])+","+c(d[4])+","+c(-d[5])+","+c(d[6])+","+c(d[7])+","+c(d[8])+","+c(-d[9])+","+c(d[10])+","+c(d[11])+","+c(d[12])+","+c(-d[13])+","+c(d[14])+","+c(d[15])+")"}function m(p){let d=p.elements;return"translate(-50%,-50%)"+("matrix3d("+c(d[0])+","+c(d[1])+","+c(d[2])+","+c(d[3])+","+c(-d[4])+","+c(-d[5])+","+c(-d[6])+","+c(-d[7])+","+c(d[8])+","+c(d[9])+","+c(d[10])+","+c(d[11])+","+c(d[12])+","+c(d[13])+","+c(d[14])+","+c(d[15])+")")}function y(p,d,A,x){if(p.isCSS3DObject){let v=p.visible===!0&&p.layers.test(A.layers)===!0;if(p.element.style.display=v===!0?"":"none",v===!0){p.onBeforeRender(t,d,A);let g;p.isCSS3DSprite?(xt.copy(A.matrixWorldInverse),xt.transpose(),p.rotation2D!==0&&xt.multiply(sh.makeRotationZ(p.rotation2D)),p.matrixWorld.decompose(Zr,nh,Jr),xt.setPosition(Zr),xt.scale(Jr),xt.elements[3]=0,xt.elements[7]=0,xt.elements[11]=0,xt.elements[15]=1,g=m(xt)):g=m(p.matrixWorld);let T=p.element,S=r.objects.get(p);if(S===void 0||S.style!==g){T.style.transform=g;let F={style:g};r.objects.set(p,F)}T.parentNode!==u&&u.appendChild(T),p.onAfterRender(t,d,A)}}for(let v=0,g=p.children.length;v<g;v++)y(p.children[v],d,A)}}};import{BufferGeometry as oh,BufferAttribute as Ln,InterleavedBuffer as A1,InterleavedBufferAttribute as w1,TrianglesDrawMode as rh,TriangleFanDrawMode as ta,TriangleStripDrawMode as ah,Vector3 as Ot,Float32BufferAttribute as b1}from"three";var ia=(l,e)=>{let t=l[0].index!==null,i=new Set(Object.keys(l[0].attributes)),n=new Set(Object.keys(l[0].morphAttributes)),s={},o={},r=l[0].morphTargetsRelative,a=new oh,h=0;if(l.forEach((u,c)=>{let f=0;if(t!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeBufferGeometries() failed with geometry at index "+c+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let m in u.attributes){if(!i.has(m))return console.error("THREE.BufferGeometryUtils: .mergeBufferGeometries() failed with geometry at index "+c+'. All geometries must have compatible attributes; make sure "'+m+'" attribute exists among all geometries, or in none of them.'),null;s[m]===void 0&&(s[m]=[]),s[m].push(u.attributes[m]),f++}if(f!==i.size)return console.error("THREE.BufferGeometryUtils: .mergeBufferGeometries() failed with geometry at index "+c+". Make sure all geometries have the same number of attributes."),null;if(r!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeBufferGeometries() failed with geometry at index "+c+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let m in u.morphAttributes){if(!n.has(m))return console.error("THREE.BufferGeometryUtils: .mergeBufferGeometries() failed with geometry at index "+c+".  .morphAttributes must be consistent throughout all geometries."),null;o[m]===void 0&&(o[m]=[]),o[m].push(u.morphAttributes[m])}if(a.userData.mergedUserData=a.userData.mergedUserData||[],a.userData.mergedUserData.push(u.userData),e){let m;if(u.index)m=u.index.count;else if(u.attributes.position!==void 0)m=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeBufferGeometries() failed with geometry at index "+c+". The geometry must have either an index or a position attribute"),null;a.addGroup(h,m,c),h+=m}}),t){let u=0,c=[];l.forEach(f=>{let m=f.index;for(let y=0;y<m.count;++y)c.push(m.getX(y)+u);u+=f.attributes.position.count}),a.setIndex(c)}for(let u in s){let c=_n(s[u]);if(!c)return console.error("THREE.BufferGeometryUtils: .mergeBufferGeometries() failed while trying to merge the "+u+" attribute."),null;a.setAttribute(u,c)}for(let u in o){let c=o[u][0].length;if(c===0)break;a.morphAttributes=a.morphAttributes||{},a.morphAttributes[u]=[];for(let f=0;f<c;++f){let m=[];for(let p=0;p<o[u].length;++p)m.push(o[u][p][f]);let y=_n(m);if(!y)return console.error("THREE.BufferGeometryUtils: .mergeBufferGeometries() failed while trying to merge the "+u+" morphAttribute."),null;a.morphAttributes[u].push(y)}}return a},_n=l=>{let e,t,i,n=0;if(l.forEach(s=>{if(e===void 0&&(e=s.array.constructor),e!==s.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeBufferAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=s.itemSize),t!==s.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeBufferAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(i===void 0&&(i=s.normalized),i!==s.normalized)return console.error("THREE.BufferGeometryUtils: .mergeBufferAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;n+=s.array.length}),e&&t){let s=new e(n),o=0;return l.forEach(r=>{s.set(r.array,o),o+=r.array.length}),new Ln(s,t,i)}};function na(l,e=1e-4){e=Math.max(e,Number.EPSILON);let t={},i=l.getIndex(),n=l.getAttribute("position"),s=i?i.count:n.count,o=0,r=Object.keys(l.attributes),a={},h={},u=[],c=["getX","getY","getZ","getW"];for(let p=0,d=r.length;p<d;p++){let A=r[p];a[A]=[];let x=l.morphAttributes[A];x&&(h[A]=new Array(x.length).fill(0).map(()=>[]))}let f=Math.log10(1/e),m=Math.pow(10,f);for(let p=0;p<s;p++){let d=i?i.getX(p):p,A="";for(let x=0,v=r.length;x<v;x++){let g=r[x],T=l.getAttribute(g),S=T.itemSize;for(let F=0;F<S;F++)A+=`${~~(T[c[F]](d)*m)},`}if(A in t)u.push(t[A]);else{for(let x=0,v=r.length;x<v;x++){let g=r[x],T=l.getAttribute(g),S=l.morphAttributes[g],F=T.itemSize,w=a[g],P=h[g];for(let E=0;E<F;E++){let R=c[E];if(w.push(T[R](d)),S)for(let O=0,C=S.length;O<C;O++)P[O].push(S[O][R](d))}}t[A]=o,u.push(o),o++}}let y=l.clone();for(let p=0,d=r.length;p<d;p++){let A=r[p],x=l.getAttribute(A),v=new x.array.constructor(a[A]),g=new Ln(v,x.itemSize,x.normalized);if(y.setAttribute(A,g),A in h)for(let T=0;T<h[A].length;T++){let S=l.morphAttributes[A][T],F=new S.array.constructor(h[A][T]),w=new Ln(F,S.itemSize,S.normalized);y.morphAttributes[A][T]=w}}return y.setIndex(u),y}function Rn(l,e){if(e===rh)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),l;if(e===ta||e===ah){let t=l.getIndex();if(t===null){let o=[],r=l.getAttribute("position");if(r!==void 0){for(let a=0;a<r.count;a++)o.push(a);l.setIndex(o),t=l.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),l}let i=t.count-2,n=[];if(t)if(e===ta)for(let o=1;o<=i;o++)n.push(t.getX(0)),n.push(t.getX(o)),n.push(t.getX(o+1));else for(let o=0;o<i;o++)o%2===0?(n.push(t.getX(o)),n.push(t.getX(o+1)),n.push(t.getX(o+2))):(n.push(t.getX(o+2)),n.push(t.getX(o+1)),n.push(t.getX(o)));n.length/3!==i&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");let s=l.clone();return s.setIndex(n),s.clearGroups(),s}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),l}function sa(l,e=Math.PI/3){let t=Math.cos(e),i=(1+1e-10)*100,n=[new Ot,new Ot,new Ot],s=new Ot,o=new Ot,r=new Ot,a=new Ot;function h(p){let d=~~(p.x*i),A=~~(p.y*i),x=~~(p.z*i);return`${d},${A},${x}`}let u=l.index?l.toNonIndexed():l,c=u.attributes.position,f={};for(let p=0,d=c.count/3;p<d;p++){let A=3*p,x=n[0].fromBufferAttribute(c,A+0),v=n[1].fromBufferAttribute(c,A+1),g=n[2].fromBufferAttribute(c,A+2);s.subVectors(g,v),o.subVectors(x,v);let T=new Ot().crossVectors(s,o).normalize();for(let S=0;S<3;S++){let F=n[S],w=h(F);w in f||(f[w]=[]),f[w].push(T)}}let m=new Float32Array(c.count*3),y=new Ln(m,3,!1);for(let p=0,d=c.count/3;p<d;p++){let A=3*p,x=n[0].fromBufferAttribute(c,A+0),v=n[1].fromBufferAttribute(c,A+1),g=n[2].fromBufferAttribute(c,A+2);s.subVectors(g,v),o.subVectors(x,v),r.crossVectors(s,o).normalize();for(let T=0;T<3;T++){let S=n[T],F=h(S),w=f[F];a.set(0,0,0);for(let P=0,E=w.length;P<E;P++){let R=w[P];r.dot(R)>t&&a.add(R)}a.normalize(),y.setXYZ(A+T,a.x,a.y,a.z)}}return u.setAttribute("normal",y),u}var it=Uint8Array,Nt=Uint16Array,to=Uint32Array,oa=new it([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),ra=new it([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),lh=new it([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),aa=function(l,e){for(var t=new Nt(31),i=0;i<31;++i)t[i]=e+=1<<l[i-1];for(var n=new to(t[30]),i=1;i<30;++i)for(var s=t[i];s<t[i+1];++s)n[s]=s-t[i]<<5|i;return[t,n]},la=aa(oa,2),ca=la[0],ch=la[1];ca[28]=258,ch[258]=28;var ha=aa(ra,0),hh=ha[0],S1=ha[1],io=new Nt(32768);for(Ae=0;Ae<32768;++Ae)Ct=(Ae&43690)>>>1|(Ae&21845)<<1,Ct=(Ct&52428)>>>2|(Ct&13107)<<2,Ct=(Ct&61680)>>>4|(Ct&3855)<<4,io[Ae]=((Ct&65280)>>>8|(Ct&255)<<8)>>>1;var Ct,Ae,Bi=(function(l,e,t){for(var i=l.length,n=0,s=new Nt(e);n<i;++n)++s[l[n]-1];var o=new Nt(e);for(n=0;n<e;++n)o[n]=o[n-1]+s[n-1]<<1;var r;if(t){r=new Nt(1<<e);var a=15-e;for(n=0;n<i;++n)if(l[n])for(var h=n<<4|l[n],u=e-l[n],c=o[l[n]-1]++<<u,f=c|(1<<u)-1;c<=f;++c)r[io[c]>>>a]=h}else for(r=new Nt(i),n=0;n<i;++n)l[n]&&(r[n]=io[o[l[n]-1]++]>>>15-l[n]);return r}),zi=new it(288);for(Ae=0;Ae<144;++Ae)zi[Ae]=8;var Ae;for(Ae=144;Ae<256;++Ae)zi[Ae]=9;var Ae;for(Ae=256;Ae<280;++Ae)zi[Ae]=7;var Ae;for(Ae=280;Ae<288;++Ae)zi[Ae]=8;var Ae,ua=new it(32);for(Ae=0;Ae<32;++Ae)ua[Ae]=5;var Ae;var uh=Bi(zi,9,1);var fh=Bi(ua,5,1),$s=function(l){for(var e=l[0],t=1;t<l.length;++t)l[t]>e&&(e=l[t]);return e},ht=function(l,e,t){var i=e/8|0;return(l[i]|l[i+1]<<8)>>(e&7)&t},eo=function(l,e){var t=e/8|0;return(l[t]|l[t+1]<<8|l[t+2]<<16)>>(e&7)},dh=function(l){return(l/8|0)+(l&7&&1)},ph=function(l,e,t){(e==null||e<0)&&(e=0),(t==null||t>l.length)&&(t=l.length);var i=new(l instanceof Nt?Nt:l instanceof to?to:it)(t-e);return i.set(l.subarray(e,t)),i},mh=function(l,e,t){var i=l.length;if(!i||t&&!t.l&&i<5)return e||new it(0);var n=!e||t,s=!t||t.i;t||(t={}),e||(e=new it(i*3));var o=function(_){var M=e.length;if(_>M){var b=new it(Math.max(M*2,_));b.set(e),e=b}},r=t.f||0,a=t.p||0,h=t.b||0,u=t.l,c=t.d,f=t.m,m=t.n,y=i*8;do{if(!u){t.f=r=ht(l,a,1);var p=ht(l,a+1,3);if(a+=3,p)if(p==1)u=uh,c=fh,f=9,m=5;else if(p==2){var v=ht(l,a,31)+257,g=ht(l,a+10,15)+4,T=v+ht(l,a+5,31)+1;a+=14;for(var S=new it(T),F=new it(19),w=0;w<g;++w)F[lh[w]]=ht(l,a+w*3,7);a+=g*3;for(var P=$s(F),E=(1<<P)-1,R=Bi(F,P,1),w=0;w<T;){var O=R[ht(l,a,E)];a+=O&15;var d=O>>>4;if(d<16)S[w++]=d;else{var C=0,z=0;for(d==16?(z=3+ht(l,a,3),a+=2,C=S[w-1]):d==17?(z=3+ht(l,a,7),a+=3):d==18&&(z=11+ht(l,a,127),a+=7);z--;)S[w++]=C}}var V=S.subarray(0,v),j=S.subarray(v);f=$s(V),m=$s(j),u=Bi(V,f,1),c=Bi(j,m,1)}else throw"invalid block type";else{var d=dh(a)+4,A=l[d-4]|l[d-3]<<8,x=d+A;if(x>i){if(s)throw"unexpected EOF";break}n&&o(h+A),e.set(l.subarray(d,x),h),t.b=h+=A,t.p=a=x*8;continue}if(a>y){if(s)throw"unexpected EOF";break}}n&&o(h+131072);for(var ee=(1<<f)-1,q=(1<<m)-1,X=a;;X=a){var C=u[eo(l,a)&ee],Q=C>>>4;if(a+=C&15,a>y){if(s)throw"unexpected EOF";break}if(!C)throw"invalid length/literal";if(Q<256)e[h++]=Q;else if(Q==256){X=a,u=null;break}else{var Z=Q-254;if(Q>264){var w=Q-257,te=oa[w];Z=ht(l,a,(1<<te)-1)+ca[w],a+=te}var ie=c[eo(l,a)&q],D=ie>>>4;if(!ie)throw"invalid distance";a+=ie&15;var j=hh[D];if(D>3){var te=ra[D];j+=eo(l,a)&(1<<te)-1,a+=te}if(a>y){if(s)throw"unexpected EOF";break}n&&o(h+131072);for(var N=h+Z;h<N;h+=4)e[h]=e[h-j],e[h+1]=e[h+1-j],e[h+2]=e[h+2-j],e[h+3]=e[h+3-j];h=N}}t.l=u,t.p=X,t.b=h,u&&(r=1,t.m=f,t.d=c,t.n=m)}while(!r);return h==e.length?e:ph(e,0,h)};var gh=new it(0);var vh=function(l){if((l[0]&15)!=8||l[0]>>>4>7||(l[0]<<8|l[1])%31)throw"invalid zlib data";if(l[1]&32)throw"invalid zlib data: preset dictionaries not supported"};function fa(l,e){return mh((vh(l),l.subarray(2,-4)),e)}var xh=typeof TextDecoder<"u"&&new TextDecoder,yh=0;try{xh.decode(gh,{stream:!0}),yh=1}catch{}import*as Ee from"three";function da(){let l=new Ee.Scene,e=new Ee.BoxGeometry;e.deleteAttribute("uv");let t=new Ee.MeshStandardMaterial({side:Ee.BackSide}),i=new Ee.MeshStandardMaterial,n=new Ee.PointLight(16777215,5,28,2);n.position.set(.418,16.199,.3),l.add(n);let s=new Ee.Mesh(e,t);s.position.set(-.757,13.219,.717),s.scale.set(31.713,28.305,28.591),l.add(s);let o=new Ee.Mesh(e,i);o.position.set(-10.906,2.009,1.846),o.rotation.set(0,-.195,0),o.scale.set(2.328,7.905,4.651),l.add(o);let r=new Ee.Mesh(e,i);r.position.set(-5.607,-.754,-.758),r.rotation.set(0,.994,0),r.scale.set(1.97,1.534,3.955),l.add(r);let a=new Ee.Mesh(e,i);a.position.set(6.167,.857,7.803),a.rotation.set(0,.561,0),a.scale.set(3.927,6.285,3.687),l.add(a);let h=new Ee.Mesh(e,i);h.position.set(-2.017,.018,6.124),h.rotation.set(0,.333,0),h.scale.set(2.002,4.566,2.064),l.add(h);let u=new Ee.Mesh(e,i);u.position.set(2.291,-.756,-2.621),u.rotation.set(0,-.286,0),u.scale.set(1.546,1.552,1.496),l.add(u);let c=new Ee.Mesh(e,i);c.position.set(-2.193,-.369,-5.547),c.rotation.set(0,.516,0),c.scale.set(3.875,3.487,2.986),l.add(c);let f=new Ee.Mesh(e,x(50));f.position.set(-16.116,14.37,8.208),f.scale.set(.1,2.428,2.739),l.add(f);let m=new Ee.Mesh(e,x(50));m.position.set(-16.109,18.021,-8.207),m.scale.set(.1,2.425,2.751),l.add(m);let y=new Ee.Mesh(e,x(17));y.position.set(14.904,12.198,-1.832),y.scale.set(.15,4.265,6.331),l.add(y);let p=new Ee.Mesh(e,x(43));p.position.set(-.462,8.89,14.52),p.scale.set(4.38,5.441,.088),l.add(p);let d=new Ee.Mesh(e,x(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),l.add(d);let A=new Ee.Mesh(e,x(100));A.position.set(0,20,0),A.scale.set(1,.1,1),l.add(A);function x(v){let g=new Ee.MeshBasicMaterial;return g.color.setScalar(v),g}return l}import{Mesh as Th,PerspectiveCamera as Sh,Color as pa,Plane as Eh,Vector3 as vi,Matrix4 as ma,Vector4 as ga,WebGLRenderTarget as Mh,HalfFloatType as Ph,ShaderMaterial as Fh,UniformsUtils as Lh,NoToneMapping as _h}from"three";var Ah=Object.defineProperty,wh=(l,e,t)=>e in l?Ah(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,bh=(l,e,t)=>(wh(l,typeof e!="symbol"?e+"":e,t),t),va=(()=>{let l=class extends Th{constructor(t,i={}){super(t),this.isReflector=!0,this.type="Reflector",this.camera=new Sh;let n=this,s=i.color!==void 0?new pa(i.color):new pa(8355711),o=i.textureWidth||512,r=i.textureHeight||512,a=i.clipBias||0,h=i.shader||l.ReflectorShader,u=i.multisample!==void 0?i.multisample:4,c=new Eh,f=new vi,m=new vi,y=new vi,p=new ma,d=new vi(0,0,-1),A=new ga,x=new vi,v=new vi,g=new ga,T=new ma,S=this.camera,F=new Mh(o,r,{samples:u,type:Ph}),w=new Fh({uniforms:Lh.clone(h.uniforms),fragmentShader:h.fragmentShader,vertexShader:h.vertexShader});w.uniforms.tDiffuse.value=F.texture,w.uniforms.color.value=s,w.uniforms.textureMatrix.value=T,this.material=w,this.onBeforeRender=function(P,E,R){if(m.setFromMatrixPosition(n.matrixWorld),y.setFromMatrixPosition(R.matrixWorld),p.extractRotation(n.matrixWorld),f.set(0,0,1),f.applyMatrix4(p),x.subVectors(m,y),x.dot(f)>0)return;x.reflect(f).negate(),x.add(m),p.extractRotation(R.matrixWorld),d.set(0,0,-1),d.applyMatrix4(p),d.add(y),v.subVectors(m,d),v.reflect(f).negate(),v.add(m),S.position.copy(x),S.up.set(0,1,0),S.up.applyMatrix4(p),S.up.reflect(f),S.lookAt(v),S.far=R.far,S.updateMatrixWorld(),S.projectionMatrix.copy(R.projectionMatrix),T.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),T.multiply(S.projectionMatrix),T.multiply(S.matrixWorldInverse),T.multiply(n.matrixWorld),c.setFromNormalAndCoplanarPoint(f,m),c.applyMatrix4(S.matrixWorldInverse),A.set(c.normal.x,c.normal.y,c.normal.z,c.constant);let O=S.projectionMatrix;g.x=(Math.sign(A.x)+O.elements[8])/O.elements[0],g.y=(Math.sign(A.y)+O.elements[9])/O.elements[5],g.z=-1,g.w=(1+O.elements[10])/O.elements[14],A.multiplyScalar(2/A.dot(g)),O.elements[2]=A.x,O.elements[6]=A.y,O.elements[10]=A.z+1-a,O.elements[14]=A.w,n.visible=!1;let C=P.getRenderTarget(),z=P.xr.enabled,V=P.shadowMap.autoUpdate,j=P.toneMapping,ee=!1;"outputColorSpace"in P?ee=P.outputColorSpace==="srgb":ee=P.outputEncoding===3001,P.xr.enabled=!1,P.shadowMap.autoUpdate=!1,"outputColorSpace"in P?P.outputColorSpace="srgb-linear":P.outputEncoding=3e3,P.toneMapping=_h,P.setRenderTarget(F),P.state.buffers.depth.setMask(!0),P.autoClear===!1&&P.clear(),P.render(E,S),P.xr.enabled=z,P.shadowMap.autoUpdate=V,P.toneMapping=j,"outputColorSpace"in P?P.outputColorSpace=ee?"srgb":"srgb-linear":P.outputEncoding=ee?3001:3e3,P.setRenderTarget(C);let q=R.viewport;q!==void 0&&P.state.viewport(q),n.visible=!0},this.getRenderTarget=function(){return F},this.dispose=function(){F.dispose(),n.material.dispose()}}},e=l;return bh(e,"ReflectorShader",{uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,fragmentShader:`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <${Ke>=154?"colorspace_fragment":"encodings_fragment"}>

		}`}),e})();import{Mesh as Dh,PerspectiveCamera as Oh,Color as xa,Plane as ya,Matrix4 as Aa,WebGLRenderTarget as Nh,HalfFloatType as Uh,ShaderMaterial as Bh,UniformsUtils as zh,Vector3 as qt,Quaternion as kh,Vector4 as wa,NoToneMapping as Xh}from"three";var Rh=Object.defineProperty,Ch=(l,e,t)=>e in l?Rh(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Ih=(l,e,t)=>(Ch(l,typeof e!="symbol"?e+"":e,t),t),ba=(()=>{let l=class extends Dh{constructor(t,i={}){super(t),this.isRefractor=!0,this.type="Refractor",this.camera=new Oh;let n=this,s=i.color!==void 0?new xa(i.color):new xa(8355711),o=i.textureWidth||512,r=i.textureHeight||512,a=i.clipBias||0,h=i.shader||l.RefractorShader,u=i.multisample!==void 0?i.multisample:4,c=this.camera;c.matrixAutoUpdate=!1,c.userData.refractor=!0;let f=new ya,m=new Aa,y=new Nh(o,r,{samples:u,type:Uh});this.material=new Bh({uniforms:zh.clone(h.uniforms),vertexShader:h.vertexShader,fragmentShader:h.fragmentShader,transparent:!0}),this.material.uniforms.color.value=s,this.material.uniforms.tDiffuse.value=y.texture,this.material.uniforms.textureMatrix.value=m;let p=(function(){let g=new qt,T=new qt,S=new Aa,F=new qt,w=new qt;return function(E){return g.setFromMatrixPosition(n.matrixWorld),T.setFromMatrixPosition(E.matrixWorld),F.subVectors(g,T),S.extractRotation(n.matrixWorld),w.set(0,0,1),w.applyMatrix4(S),F.dot(w)<0}})(),d=(function(){let g=new qt,T=new qt,S=new kh,F=new qt;return function(){n.matrixWorld.decompose(T,S,F),g.set(0,0,1).applyQuaternion(S).normalize(),g.negate(),f.setFromNormalAndCoplanarPoint(g,T)}})(),A=(function(){let g=new ya,T=new wa,S=new wa;return function(w){c.matrixWorld.copy(w.matrixWorld),c.matrixWorldInverse.copy(c.matrixWorld).invert(),c.projectionMatrix.copy(w.projectionMatrix),c.far=w.far,g.copy(f),g.applyMatrix4(c.matrixWorldInverse),T.set(g.normal.x,g.normal.y,g.normal.z,g.constant);let P=c.projectionMatrix;S.x=(Math.sign(T.x)+P.elements[8])/P.elements[0],S.y=(Math.sign(T.y)+P.elements[9])/P.elements[5],S.z=-1,S.w=(1+P.elements[10])/P.elements[14],T.multiplyScalar(2/T.dot(S)),P.elements[2]=T.x,P.elements[6]=T.y,P.elements[10]=T.z+1-a,P.elements[14]=T.w}})();function x(g){m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),m.multiply(g.projectionMatrix),m.multiply(g.matrixWorldInverse),m.multiply(n.matrixWorld)}function v(g,T,S){n.visible=!1;let F=g.getRenderTarget(),w=g.xr.enabled,P=g.shadowMap.autoUpdate,E=g.toneMapping,R=!1;"outputColorSpace"in g?R=g.outputColorSpace==="srgb":R=g.outputEncoding===3001,g.xr.enabled=!1,g.shadowMap.autoUpdate=!1,"outputColorSpace"in g?g.outputColorSpace="srgb-linear":g.outputEncoding=3e3,g.toneMapping=Xh,g.setRenderTarget(y),g.autoClear===!1&&g.clear(),g.render(T,c),g.xr.enabled=w,g.shadowMap.autoUpdate=P,g.toneMapping=E,g.setRenderTarget(F),"outputColorSpace"in g?g.outputColorSpace=R?"srgb":"srgb-linear":g.outputEncoding=R?3001:3e3;let O=S.viewport;O!==void 0&&g.state.viewport(O),n.visible=!0}this.onBeforeRender=function(g,T,S){S.userData.refractor!==!0&&p(S)&&(d(),x(S),A(S),v(g,T,S))},this.getRenderTarget=function(){return y},this.dispose=function(){y.dispose(),n.material.dispose()}}},e=l;return Ih(e,"RefractorShader",{uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`

		uniform mat4 textureMatrix;

		varying vec4 vUv;

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform vec3 color;
		uniform sampler2D tDiffuse;

		varying vec4 vUv;

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <${Ke>=154?"colorspace_fragment":"encodings_fragment"}>

		}`}),e})();import{BufferGeometry as Hh,InterleavedBuffer as Vh,InterleavedBufferAttribute as Ta,Mesh as no,MeshBasicMaterial as jh,Vector3 as so,Texture as Sa,NearestFilter as Cn,RawShaderMaterial as oo,Color as Ea,Vector2 as ro,AdditiveBlending as Gh,Box2 as Yh,Vector4 as Wh}from"three";var Ma=(()=>{class l extends no{constructor(){super(l.Geometry,new jh({opacity:0,transparent:!0})),this.isLensflare=!0,this.type="Lensflare",this.frustumCulled=!1,this.renderOrder=1/0;let n=new so,s=new so,o=new Sa({width:16,height:16});o.isFramebufferTexture=!0,o.magFilter=Cn,o.minFilter=Cn,o.generateMipmaps=!1,o.needsUpdate=!0;let r=new Sa({width:16,height:16});r.isFramebufferTexture=!0,r.magFilter=Cn,r.minFilter=Cn,r.generateMipmaps=!1,r.needsUpdate=!0;let a=l.Geometry,h=new oo({uniforms:{scale:{value:null},screenPosition:{value:null}},vertexShader:`

				precision highp float;

				uniform vec3 screenPosition;
				uniform vec2 scale;

				attribute vec3 position;

				void main() {

					gl_Position = vec4( position.xy * scale + screenPosition.xy, screenPosition.z, 1.0 );

				}`,fragmentShader:`

				precision highp float;

				void main() {

					gl_FragColor = vec4( 1.0, 0.0, 1.0, 1.0 );

				}`,depthTest:!0,depthWrite:!1,transparent:!1}),u=new oo({uniforms:{map:{value:o},scale:{value:null},screenPosition:{value:null}},vertexShader:`

				precision highp float;

				uniform vec3 screenPosition;
				uniform vec2 scale;

				attribute vec3 position;
				attribute vec2 uv;

				varying vec2 vUV;

				void main() {

					vUV = uv;

					gl_Position = vec4( position.xy * scale + screenPosition.xy, screenPosition.z, 1.0 );

				}`,fragmentShader:`

				precision highp float;

				uniform sampler2D map;

				varying vec2 vUV;

				void main() {

					gl_FragColor = texture2D( map, vUV );

				}`,depthTest:!1,depthWrite:!1,transparent:!1}),c=new no(a,h),f=[],m=ao.Shader,y=new oo({uniforms:{map:{value:null},occlusionMap:{value:r},color:{value:new Ea(16777215)},scale:{value:new ro},screenPosition:{value:new so}},vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,blending:Gh,transparent:!0,depthWrite:!1}),p=new no(a,y);this.addElement=function(g){f.push(g)};let d=new ro,A=new ro,x=new Yh,v=new Wh;this.onBeforeRender=function(g,T,S){g.getCurrentViewport(v);let F=v.w/v.z,w=v.z/2,P=v.w/2,E=16/v.w;if(d.set(E*F,E),x.min.set(v.x,v.y),x.max.set(v.x+(v.z-16),v.y+(v.w-16)),s.setFromMatrixPosition(this.matrixWorld),s.applyMatrix4(S.matrixWorldInverse),!(s.z>0)&&(n.copy(s).applyMatrix4(S.projectionMatrix),A.x=v.x+n.x*w+w-8,A.y=v.y+n.y*P+P-8,x.containsPoint(A))){g.copyFramebufferToTexture(A,o);let R=h.uniforms;R.scale.value=d,R.screenPosition.value=n,g.renderBufferDirect(S,null,a,h,c,null),g.copyFramebufferToTexture(A,r),R=u.uniforms,R.scale.value=d,R.screenPosition.value=n,g.renderBufferDirect(S,null,a,u,c,null);let O=-n.x*2,C=-n.y*2;for(let z=0,V=f.length;z<V;z++){let j=f[z],ee=y.uniforms;ee.color.value.copy(j.color),ee.map.value=j.texture,ee.screenPosition.value.x=n.x+O*j.distance,ee.screenPosition.value.y=n.y+C*j.distance,E=j.size/v.w;let q=v.w/v.z;ee.scale.value.set(E*q,E),y.uniformsNeedUpdate=!0,g.renderBufferDirect(S,null,a,y,p,null)}}},this.dispose=function(){h.dispose(),u.dispose(),y.dispose(),o.dispose(),r.dispose();for(let g=0,T=f.length;g<T;g++)f[g].texture.dispose()}}}let e=new Hh,t=new Vh(new Float32Array([-1,-1,0,0,0,1,-1,0,1,0,1,1,0,1,1,-1,1,0,0,1]),5);return e.setIndex([0,1,2,0,2,3]),e.setAttribute("position",new Ta(t,3,0,!1)),e.setAttribute("uv",new Ta(t,2,3,!1)),l.Geometry=e,l})(),ao=(()=>{class l{constructor(t,i=1,n=0,s=new Ea(16777215)){this.texture=t,this.size=i,this.distance=n,this.color=s}}return l.Shader={uniforms:{map:{value:null},occlusionMap:{value:null},color:{value:null},scale:{value:null},screenPosition:{value:null}},vertexShader:`

      precision highp float;

      uniform vec3 screenPosition;
      uniform vec2 scale;

      uniform sampler2D occlusionMap;

      attribute vec3 position;
      attribute vec2 uv;

      varying vec2 vUV;
      varying float vVisibility;

      void main() {

        vUV = uv;

        vec2 pos = position.xy;

        vec4 visibility = texture2D( occlusionMap, vec2( 0.1, 0.1 ) );
        visibility += texture2D( occlusionMap, vec2( 0.5, 0.1 ) );
        visibility += texture2D( occlusionMap, vec2( 0.9, 0.1 ) );
        visibility += texture2D( occlusionMap, vec2( 0.9, 0.5 ) );
        visibility += texture2D( occlusionMap, vec2( 0.9, 0.9 ) );
        visibility += texture2D( occlusionMap, vec2( 0.5, 0.9 ) );
        visibility += texture2D( occlusionMap, vec2( 0.1, 0.9 ) );
        visibility += texture2D( occlusionMap, vec2( 0.1, 0.5 ) );
        visibility += texture2D( occlusionMap, vec2( 0.5, 0.5 ) );

        vVisibility =        visibility.r / 9.0;
        vVisibility *= 1.0 - visibility.g / 9.0;
        vVisibility *=       visibility.b / 9.0;

        gl_Position = vec4( ( pos * scale + screenPosition.xy ).xy, screenPosition.z, 1.0 );

      }
    `,fragmentShader:`

      precision highp float;

      uniform sampler2D map;
      uniform vec3 color;

      varying vec2 vUV;
      varying float vVisibility;

      void main() {

        vec4 texture = texture2D( map, vUV );
        texture.a *= vVisibility;
        gl_FragColor = texture;
        gl_FragColor.rgb *= color;

      }
    `},l})();import{Mesh as Qh,Vector3 as yt,Color as In,FrontSide as Kh,Plane as qh,Matrix4 as lo,Vector4 as Pa,PerspectiveCamera as Zh,WebGLRenderTarget as Jh,UniformsUtils as Fa,UniformsLib as La,ShaderMaterial as $h}from"three";var Dn=class extends Qh{constructor(e,t={}){super(e),this.isWater=!0;let i=this,n=t.textureWidth!==void 0?t.textureWidth:512,s=t.textureHeight!==void 0?t.textureHeight:512,o=t.clipBias!==void 0?t.clipBias:0,r=t.alpha!==void 0?t.alpha:1,a=t.time!==void 0?t.time:0,h=t.waterNormals!==void 0?t.waterNormals:null,u=t.sunDirection!==void 0?t.sunDirection:new yt(.70707,.70707,0),c=new In(t.sunColor!==void 0?t.sunColor:16777215),f=new In(t.waterColor!==void 0?t.waterColor:8355711),m=t.eye!==void 0?t.eye:new yt(0,0,0),y=t.distortionScale!==void 0?t.distortionScale:20,p=t.side!==void 0?t.side:Kh,d=t.fog!==void 0?t.fog:!1,A=new qh,x=new yt,v=new yt,g=new yt,T=new lo,S=new yt(0,0,-1),F=new Pa,w=new yt,P=new yt,E=new Pa,R=new lo,O=new Zh,C=new Jh(n,s),z={uniforms:Fa.merge([La.fog,La.lights,{normalSampler:{value:null},mirrorSampler:{value:null},alpha:{value:1},time:{value:0},size:{value:1},distortionScale:{value:20},textureMatrix:{value:new lo},sunColor:{value:new In(8355711)},sunDirection:{value:new yt(.70707,.70707,0)},eye:{value:new yt},waterColor:{value:new In(5592405)}}]),vertexShader:`
				uniform mat4 textureMatrix;
				uniform float time;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				#include <common>
				#include <fog_pars_vertex>
				#include <shadowmap_pars_vertex>
				#include <logdepthbuf_pars_vertex>

				void main() {
					mirrorCoord = modelMatrix * vec4( position, 1.0 );
					worldPosition = mirrorCoord.xyzw;
					mirrorCoord = textureMatrix * mirrorCoord;
					vec4 mvPosition =  modelViewMatrix * vec4( position, 1.0 );
					gl_Position = projectionMatrix * mvPosition;

				#include <beginnormal_vertex>
				#include <defaultnormal_vertex>
				#include <logdepthbuf_vertex>
				#include <fog_vertex>
				#include <shadowmap_vertex>
			}`,fragmentShader:`
				uniform sampler2D mirrorSampler;
				uniform float alpha;
				uniform float time;
				uniform float size;
				uniform float distortionScale;
				uniform sampler2D normalSampler;
				uniform vec3 sunColor;
				uniform vec3 sunDirection;
				uniform vec3 eye;
				uniform vec3 waterColor;

				varying vec4 mirrorCoord;
				varying vec4 worldPosition;

				vec4 getNoise( vec2 uv ) {
					vec2 uv0 = ( uv / 103.0 ) + vec2(time / 17.0, time / 29.0);
					vec2 uv1 = uv / 107.0-vec2( time / -19.0, time / 31.0 );
					vec2 uv2 = uv / vec2( 8907.0, 9803.0 ) + vec2( time / 101.0, time / 97.0 );
					vec2 uv3 = uv / vec2( 1091.0, 1027.0 ) - vec2( time / 109.0, time / -113.0 );
					vec4 noise = texture2D( normalSampler, uv0 ) +
						texture2D( normalSampler, uv1 ) +
						texture2D( normalSampler, uv2 ) +
						texture2D( normalSampler, uv3 );
					return noise * 0.5 - 1.0;
				}

				void sunLight( const vec3 surfaceNormal, const vec3 eyeDirection, float shiny, float spec, float diffuse, inout vec3 diffuseColor, inout vec3 specularColor ) {
					vec3 reflection = normalize( reflect( -sunDirection, surfaceNormal ) );
					float direction = max( 0.0, dot( eyeDirection, reflection ) );
					specularColor += pow( direction, shiny ) * sunColor * spec;
					diffuseColor += max( dot( sunDirection, surfaceNormal ), 0.0 ) * sunColor * diffuse;
				}

				#include <common>
				#include <packing>
				#include <bsdfs>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <lights_pars_begin>
				#include <shadowmap_pars_fragment>
				#include <shadowmask_pars_fragment>

				void main() {

					#include <logdepthbuf_fragment>
					vec4 noise = getNoise( worldPosition.xz * size );
					vec3 surfaceNormal = normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) );

					vec3 diffuseLight = vec3(0.0);
					vec3 specularLight = vec3(0.0);

					vec3 worldToEye = eye-worldPosition.xyz;
					vec3 eyeDirection = normalize( worldToEye );
					sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );

					float distance = length(worldToEye);

					vec2 distortion = surfaceNormal.xz * ( 0.001 + 1.0 / distance ) * distortionScale;
					vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );

					float theta = max( dot( eyeDirection, surfaceNormal ), 0.0 );
					float rf0 = 0.3;
					float reflectance = rf0 + ( 1.0 - rf0 ) * pow( ( 1.0 - theta ), 5.0 );
					vec3 scatter = max( 0.0, dot( surfaceNormal, eyeDirection ) ) * waterColor;
					vec3 albedo = mix( ( sunColor * diffuseLight * 0.3 + scatter ) * getShadowMask(), ( vec3( 0.1 ) + reflectionSample * 0.9 + reflectionSample * specularLight ), reflectance);
					vec3 outgoingLight = albedo;
					gl_FragColor = vec4( outgoingLight, alpha );

					#include <tonemapping_fragment>
					#include <${Ke>=154?"colorspace_fragment":"encodings_fragment"}>
					#include <fog_fragment>	
				}`},V=new $h({fragmentShader:z.fragmentShader,vertexShader:z.vertexShader,uniforms:Fa.clone(z.uniforms),lights:!0,side:p,fog:d});V.uniforms.mirrorSampler.value=C.texture,V.uniforms.textureMatrix.value=R,V.uniforms.alpha.value=r,V.uniforms.time.value=a,V.uniforms.normalSampler.value=h,V.uniforms.sunColor.value=c,V.uniforms.waterColor.value=f,V.uniforms.sunDirection.value=u,V.uniforms.distortionScale.value=y,V.uniforms.eye.value=m,i.material=V,i.onBeforeRender=function(j,ee,q){if(v.setFromMatrixPosition(i.matrixWorld),g.setFromMatrixPosition(q.matrixWorld),T.extractRotation(i.matrixWorld),x.set(0,0,1),x.applyMatrix4(T),w.subVectors(v,g),w.dot(x)>0)return;w.reflect(x).negate(),w.add(v),T.extractRotation(q.matrixWorld),S.set(0,0,-1),S.applyMatrix4(T),S.add(g),P.subVectors(v,S),P.reflect(x).negate(),P.add(v),O.position.copy(w),O.up.set(0,1,0),O.up.applyMatrix4(T),O.up.reflect(x),O.lookAt(P),O.far=q.far,O.updateMatrixWorld(),O.projectionMatrix.copy(q.projectionMatrix),R.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),R.multiply(O.projectionMatrix),R.multiply(O.matrixWorldInverse),A.setFromNormalAndCoplanarPoint(x,v),A.applyMatrix4(O.matrixWorldInverse),F.set(A.normal.x,A.normal.y,A.normal.z,A.constant);let X=O.projectionMatrix;E.x=(Math.sign(F.x)+X.elements[8])/X.elements[0],E.y=(Math.sign(F.y)+X.elements[9])/X.elements[5],E.z=-1,E.w=(1+X.elements[10])/X.elements[14],F.multiplyScalar(2/F.dot(E)),X.elements[2]=F.x,X.elements[6]=F.y,X.elements[10]=F.z+1-o,X.elements[14]=F.w,m.setFromMatrixPosition(q.matrixWorld);let Q=j.getRenderTarget(),Z=j.xr.enabled,te=j.shadowMap.autoUpdate;i.visible=!1,j.xr.enabled=!1,j.shadowMap.autoUpdate=!1,j.setRenderTarget(C),j.state.buffers.depth.setMask(!0),j.autoClear===!1&&j.clear(),j.render(ee,O),i.visible=!0,j.xr.enabled=Z,j.shadowMap.autoUpdate=te,j.setRenderTarget(Q);let ie=q.viewport;ie!==void 0&&j.state.viewport(ie)}}};import{Mesh as eu,BufferGeometry as tu,BufferAttribute as On,DynamicDrawUsage as Nn,Sphere as iu,Vector3 as nu,Color as ki}from"three";var Un=class extends eu{constructor(e,t,i=!1,n=!1,s=1e4){let o=new tu;super(o,t),this.isMarchingCubes=!0;let r=this,a=new Float32Array(36),h=new Float32Array(36),u=new Float32Array(36);this.enableUvs=i,this.enableColors=n,this.init=function(x){this.resolution=x,this.isolation=80,this.size=x,this.size2=this.size*this.size,this.size3=this.size2*this.size,this.halfsize=this.size/2,this.delta=2/this.size,this.yd=this.size,this.zd=this.size2,this.field=new Float32Array(this.size3),this.normal_cache=new Float32Array(this.size3*3),this.palette=new Float32Array(this.size3*3),this.count=0;let v=s*3;this.positionArray=new Float32Array(v*3);let g=new On(this.positionArray,3);g.setUsage(Nn),o.setAttribute("position",g),this.normalArray=new Float32Array(v*3);let T=new On(this.normalArray,3);if(T.setUsage(Nn),o.setAttribute("normal",T),this.enableUvs){this.uvArray=new Float32Array(v*2);let S=new On(this.uvArray,2);S.setUsage(Nn),o.setAttribute("uv",S)}if(this.enableColors){this.colorArray=new Float32Array(v*3);let S=new On(this.colorArray,3);S.setUsage(Nn),o.setAttribute("color",S)}o.boundingSphere=new iu(new nu,1)};function c(x,v,g){return x+(v-x)*g}function f(x,v,g,T,S,F,w,P,E,R){let O=(g-w)/(P-w),C=r.normal_cache;a[v+0]=T+O*r.delta,a[v+1]=S,a[v+2]=F,h[v+0]=c(C[x+0],C[x+3],O),h[v+1]=c(C[x+1],C[x+4],O),h[v+2]=c(C[x+2],C[x+5],O),u[v+0]=c(r.palette[E*3+0],r.palette[R*3+0],O),u[v+1]=c(r.palette[E*3+1],r.palette[R*3+1],O),u[v+2]=c(r.palette[E*3+2],r.palette[R*3+2],O)}function m(x,v,g,T,S,F,w,P,E,R){let O=(g-w)/(P-w),C=r.normal_cache;a[v+0]=T,a[v+1]=S+O*r.delta,a[v+2]=F;let z=x+r.yd*3;h[v+0]=c(C[x+0],C[z+0],O),h[v+1]=c(C[x+1],C[z+1],O),h[v+2]=c(C[x+2],C[z+2],O),u[v+0]=c(r.palette[E*3+0],r.palette[R*3+0],O),u[v+1]=c(r.palette[E*3+1],r.palette[R*3+1],O),u[v+2]=c(r.palette[E*3+2],r.palette[R*3+2],O)}function y(x,v,g,T,S,F,w,P,E,R){let O=(g-w)/(P-w),C=r.normal_cache;a[v+0]=T,a[v+1]=S,a[v+2]=F+O*r.delta;let z=x+r.zd*3;h[v+0]=c(C[x+0],C[z+0],O),h[v+1]=c(C[x+1],C[z+1],O),h[v+2]=c(C[x+2],C[z+2],O),u[v+0]=c(r.palette[E*3+0],r.palette[R*3+0],O),u[v+1]=c(r.palette[E*3+1],r.palette[R*3+1],O),u[v+2]=c(r.palette[E*3+2],r.palette[R*3+2],O)}function p(x){let v=x*3;r.normal_cache[v]===0&&(r.normal_cache[v+0]=r.field[x-1]-r.field[x+1],r.normal_cache[v+1]=r.field[x-r.yd]-r.field[x+r.yd],r.normal_cache[v+2]=r.field[x-r.zd]-r.field[x+r.zd])}function d(x,v,g,T,S){let F=T+1,w=T+r.yd,P=T+r.zd,E=F+r.yd,R=F+r.zd,O=T+r.yd+r.zd,C=F+r.yd+r.zd,z=0,V=r.field[T],j=r.field[F],ee=r.field[w],q=r.field[E],X=r.field[P],Q=r.field[R],Z=r.field[O],te=r.field[C];V<S&&(z|=1),j<S&&(z|=2),ee<S&&(z|=8),q<S&&(z|=4),X<S&&(z|=16),Q<S&&(z|=32),Z<S&&(z|=128),te<S&&(z|=64);let ie=_a[z];if(ie===0)return 0;let D=r.delta,N=x+D,_=v+D,M=g+D;ie&1&&(p(T),p(F),f(T*3,0,S,x,v,g,V,j,T,F)),ie&2&&(p(F),p(E),m(F*3,3,S,N,v,g,j,q,F,E)),ie&4&&(p(w),p(E),f(w*3,6,S,x,_,g,ee,q,w,E)),ie&8&&(p(T),p(w),m(T*3,9,S,x,v,g,V,ee,T,w)),ie&16&&(p(P),p(R),f(P*3,12,S,x,v,M,X,Q,P,R)),ie&32&&(p(R),p(C),m(R*3,15,S,N,v,M,Q,te,R,C)),ie&64&&(p(O),p(C),f(O*3,18,S,x,_,M,Z,te,O,C)),ie&128&&(p(P),p(O),m(P*3,21,S,x,v,M,X,Z,P,O)),ie&256&&(p(T),p(P),y(T*3,24,S,x,v,g,V,X,T,P)),ie&512&&(p(F),p(R),y(F*3,27,S,N,v,g,j,Q,F,R)),ie&1024&&(p(E),p(C),y(E*3,30,S,N,_,g,q,te,E,C)),ie&2048&&(p(w),p(O),y(w*3,33,S,x,_,g,ee,Z,w,O)),z<<=4;let b,H,Y,B=0,W=0;for(;Xi[z+W]!=-1;)b=z+W,H=b+1,Y=b+2,A(a,h,u,3*Xi[b],3*Xi[H],3*Xi[Y]),W+=3,B++;return B}function A(x,v,g,T,S,F){let w=r.count*3;if(r.positionArray[w+0]=x[T],r.positionArray[w+1]=x[T+1],r.positionArray[w+2]=x[T+2],r.positionArray[w+3]=x[S],r.positionArray[w+4]=x[S+1],r.positionArray[w+5]=x[S+2],r.positionArray[w+6]=x[F],r.positionArray[w+7]=x[F+1],r.positionArray[w+8]=x[F+2],r.material.flatShading===!0){let P=(v[T+0]+v[S+0]+v[F+0])/3,E=(v[T+1]+v[S+1]+v[F+1])/3,R=(v[T+2]+v[S+2]+v[F+2])/3;r.normalArray[w+0]=P,r.normalArray[w+1]=E,r.normalArray[w+2]=R,r.normalArray[w+3]=P,r.normalArray[w+4]=E,r.normalArray[w+5]=R,r.normalArray[w+6]=P,r.normalArray[w+7]=E,r.normalArray[w+8]=R}else r.normalArray[w+0]=v[T+0],r.normalArray[w+1]=v[T+1],r.normalArray[w+2]=v[T+2],r.normalArray[w+3]=v[S+0],r.normalArray[w+4]=v[S+1],r.normalArray[w+5]=v[S+2],r.normalArray[w+6]=v[F+0],r.normalArray[w+7]=v[F+1],r.normalArray[w+8]=v[F+2];if(r.enableUvs){let P=r.count*2;r.uvArray[P+0]=x[T+0],r.uvArray[P+1]=x[T+2],r.uvArray[P+2]=x[S+0],r.uvArray[P+3]=x[S+2],r.uvArray[P+4]=x[F+0],r.uvArray[P+5]=x[F+2]}r.enableColors&&(r.colorArray[w+0]=g[T+0],r.colorArray[w+1]=g[T+1],r.colorArray[w+2]=g[T+2],r.colorArray[w+3]=g[S+0],r.colorArray[w+4]=g[S+1],r.colorArray[w+5]=g[S+2],r.colorArray[w+6]=g[F+0],r.colorArray[w+7]=g[F+1],r.colorArray[w+8]=g[F+2]),r.count+=3}this.addBall=function(x,v,g,T,S,F){let w=Math.sign(T);T=Math.abs(T);let P=F!=null,E=new ki(x,v,g);if(P)try{E=F instanceof ki?F:Array.isArray(F)?new ki(Math.min(Math.abs(F[0]),1),Math.min(Math.abs(F[1]),1),Math.min(Math.abs(F[2]),1)):new ki(F)}catch{E=new ki(x,v,g)}let R=this.size*Math.sqrt(T/S),O=g*this.size,C=v*this.size,z=x*this.size,V=Math.floor(O-R);V<1&&(V=1);let j=Math.floor(O+R);j>this.size-1&&(j=this.size-1);let ee=Math.floor(C-R);ee<1&&(ee=1);let q=Math.floor(C+R);q>this.size-1&&(q=this.size-1);let X=Math.floor(z-R);X<1&&(X=1);let Q=Math.floor(z+R);Q>this.size-1&&(Q=this.size-1);let Z,te,ie,D,N,_,M,b,H,Y,B;for(ie=V;ie<j;ie++)for(N=this.size2*ie,b=ie/this.size-g,H=b*b,te=ee;te<q;te++)for(D=N+this.size*te,M=te/this.size-v,Y=M*M,Z=X;Z<Q;Z++)if(_=Z/this.size-x,B=T/(1e-6+_*_+Y+H)-S,B>0){this.field[D+Z]+=B*w;let W=Math.sqrt((Z-z)*(Z-z)+(te-C)*(te-C)+(ie-O)*(ie-O))/R,ne=1-W*W*W*(W*(W*6-15)+10);this.palette[(D+Z)*3+0]+=E.r*ne,this.palette[(D+Z)*3+1]+=E.g*ne,this.palette[(D+Z)*3+2]+=E.b*ne}},this.addPlaneX=function(x,v){let g=this.size,T=this.yd,S=this.zd,F=this.field,w,P,E,R,O,C,z,V=g*Math.sqrt(x/v);for(V>g&&(V=g),w=0;w<V;w++)if(C=w/g,R=C*C,O=x/(1e-4+R)-v,O>0)for(P=0;P<g;P++)for(z=w+P*T,E=0;E<g;E++)F[S*E+z]+=O},this.addPlaneY=function(x,v){let g=this.size,T=this.yd,S=this.zd,F=this.field,w,P,E,R,O,C,z,V,j=g*Math.sqrt(x/v);for(j>g&&(j=g),P=0;P<j;P++)if(C=P/g,R=C*C,O=x/(1e-4+R)-v,O>0)for(z=P*T,w=0;w<g;w++)for(V=z+w,E=0;E<g;E++)F[S*E+V]+=O},this.addPlaneZ=function(x,v){let g=this.size,T=this.yd,S=this.zd,F=this.field,w,P,E,R,O,C,z,V,j=g*Math.sqrt(x/v);for(j>g&&(j=g),E=0;E<j;E++)if(C=E/g,R=C*C,O=x/(1e-4+R)-v,O>0)for(z=S*E,P=0;P<g;P++)for(V=z+P*T,w=0;w<g;w++)F[V+w]+=O},this.setCell=function(x,v,g,T){let S=this.size2*g+this.size*v+x;this.field[S]=T},this.getCell=function(x,v,g){let T=this.size2*g+this.size*v+x;return this.field[T]},this.blur=function(x=1){let v=this.field,g=v.slice(),T=this.size,S=this.size2;for(let F=0;F<T;F++)for(let w=0;w<T;w++)for(let P=0;P<T;P++){let E=S*P+T*w+F,R=g[E],O=1;for(let C=-1;C<=1;C+=2){let z=C+F;if(!(z<0||z>=T))for(let V=-1;V<=1;V+=2){let j=V+w;if(!(j<0||j>=T))for(let ee=-1;ee<=1;ee+=2){let q=ee+P;if(q<0||q>=T)continue;let X=S*q+T*j+z,Q=g[X];O++,R+=x*(Q-R)/O}}}v[E]=R}},this.reset=function(){for(let x=0;x<this.size3;x++)this.normal_cache[x*3]=0,this.field[x]=0,this.palette[x*3]=this.palette[x*3+1]=this.palette[x*3+2]=0},this.update=function(){this.count=0;let x=this.size-2;for(let v=1;v<x;v++){let g=this.size2*v,T=(v-this.halfsize)/this.halfsize;for(let S=1;S<x;S++){let F=g+this.size*S,w=(S-this.halfsize)/this.halfsize;for(let P=1;P<x;P++){let E=(P-this.halfsize)/this.halfsize,R=F+P;d(E,w,T,R,this.isolation)}}}this.geometry.setDrawRange(0,this.count),o.getAttribute("position").needsUpdate=!0,o.getAttribute("normal").needsUpdate=!0,this.enableUvs&&(o.getAttribute("uv").needsUpdate=!0),this.enableColors&&(o.getAttribute("color").needsUpdate=!0),this.count/3>s&&console.warn("THREE.MarchingCubes: Geometry buffers too small for rendering. Please create an instance with a higher poly count.")},this.init(e)}},_a=new Int32Array([0,265,515,778,1030,1295,1541,1804,2060,2309,2575,2822,3082,3331,3593,3840,400,153,915,666,1430,1183,1941,1692,2460,2197,2975,2710,3482,3219,3993,3728,560,825,51,314,1590,1855,1077,1340,2620,2869,2111,2358,3642,3891,3129,3376,928,681,419,170,1958,1711,1445,1196,2988,2725,2479,2214,4010,3747,3497,3232,1120,1385,1635,1898,102,367,613,876,3180,3429,3695,3942,2154,2403,2665,2912,1520,1273,2035,1786,502,255,1013,764,3580,3317,4095,3830,2554,2291,3065,2800,1616,1881,1107,1370,598,863,85,348,3676,3925,3167,3414,2650,2899,2137,2384,1984,1737,1475,1226,966,719,453,204,4044,3781,3535,3270,3018,2755,2505,2240,2240,2505,2755,3018,3270,3535,3781,4044,204,453,719,966,1226,1475,1737,1984,2384,2137,2899,2650,3414,3167,3925,3676,348,85,863,598,1370,1107,1881,1616,2800,3065,2291,2554,3830,4095,3317,3580,764,1013,255,502,1786,2035,1273,1520,2912,2665,2403,2154,3942,3695,3429,3180,876,613,367,102,1898,1635,1385,1120,3232,3497,3747,4010,2214,2479,2725,2988,1196,1445,1711,1958,170,419,681,928,3376,3129,3891,3642,2358,2111,2869,2620,1340,1077,1855,1590,314,51,825,560,3728,3993,3219,3482,2710,2975,2197,2460,1692,1941,1183,1430,666,915,153,400,3840,3593,3331,3082,2822,2575,2309,2060,1804,1541,1295,1030,778,515,265,0]),Xi=new Int32Array([-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,8,3,9,8,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,1,2,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,2,10,0,2,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,8,3,2,10,8,10,9,8,-1,-1,-1,-1,-1,-1,-1,3,11,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,11,2,8,11,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,9,0,2,3,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,11,2,1,9,11,9,8,11,-1,-1,-1,-1,-1,-1,-1,3,10,1,11,10,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,10,1,0,8,10,8,11,10,-1,-1,-1,-1,-1,-1,-1,3,9,0,3,11,9,11,10,9,-1,-1,-1,-1,-1,-1,-1,9,8,10,10,8,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,7,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,3,0,7,3,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,8,4,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,1,9,4,7,1,7,3,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,8,4,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,4,7,3,0,4,1,2,10,-1,-1,-1,-1,-1,-1,-1,9,2,10,9,0,2,8,4,7,-1,-1,-1,-1,-1,-1,-1,2,10,9,2,9,7,2,7,3,7,9,4,-1,-1,-1,-1,8,4,7,3,11,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,4,7,11,2,4,2,0,4,-1,-1,-1,-1,-1,-1,-1,9,0,1,8,4,7,2,3,11,-1,-1,-1,-1,-1,-1,-1,4,7,11,9,4,11,9,11,2,9,2,1,-1,-1,-1,-1,3,10,1,3,11,10,7,8,4,-1,-1,-1,-1,-1,-1,-1,1,11,10,1,4,11,1,0,4,7,11,4,-1,-1,-1,-1,4,7,8,9,0,11,9,11,10,11,0,3,-1,-1,-1,-1,4,7,11,4,11,9,9,11,10,-1,-1,-1,-1,-1,-1,-1,9,5,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,5,4,0,8,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,5,4,1,5,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,5,4,8,3,5,3,1,5,-1,-1,-1,-1,-1,-1,-1,1,2,10,9,5,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,8,1,2,10,4,9,5,-1,-1,-1,-1,-1,-1,-1,5,2,10,5,4,2,4,0,2,-1,-1,-1,-1,-1,-1,-1,2,10,5,3,2,5,3,5,4,3,4,8,-1,-1,-1,-1,9,5,4,2,3,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,11,2,0,8,11,4,9,5,-1,-1,-1,-1,-1,-1,-1,0,5,4,0,1,5,2,3,11,-1,-1,-1,-1,-1,-1,-1,2,1,5,2,5,8,2,8,11,4,8,5,-1,-1,-1,-1,10,3,11,10,1,3,9,5,4,-1,-1,-1,-1,-1,-1,-1,4,9,5,0,8,1,8,10,1,8,11,10,-1,-1,-1,-1,5,4,0,5,0,11,5,11,10,11,0,3,-1,-1,-1,-1,5,4,8,5,8,10,10,8,11,-1,-1,-1,-1,-1,-1,-1,9,7,8,5,7,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,3,0,9,5,3,5,7,3,-1,-1,-1,-1,-1,-1,-1,0,7,8,0,1,7,1,5,7,-1,-1,-1,-1,-1,-1,-1,1,5,3,3,5,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,7,8,9,5,7,10,1,2,-1,-1,-1,-1,-1,-1,-1,10,1,2,9,5,0,5,3,0,5,7,3,-1,-1,-1,-1,8,0,2,8,2,5,8,5,7,10,5,2,-1,-1,-1,-1,2,10,5,2,5,3,3,5,7,-1,-1,-1,-1,-1,-1,-1,7,9,5,7,8,9,3,11,2,-1,-1,-1,-1,-1,-1,-1,9,5,7,9,7,2,9,2,0,2,7,11,-1,-1,-1,-1,2,3,11,0,1,8,1,7,8,1,5,7,-1,-1,-1,-1,11,2,1,11,1,7,7,1,5,-1,-1,-1,-1,-1,-1,-1,9,5,8,8,5,7,10,1,3,10,3,11,-1,-1,-1,-1,5,7,0,5,0,9,7,11,0,1,0,10,11,10,0,-1,11,10,0,11,0,3,10,5,0,8,0,7,5,7,0,-1,11,10,5,7,11,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,10,6,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,5,10,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,0,1,5,10,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,8,3,1,9,8,5,10,6,-1,-1,-1,-1,-1,-1,-1,1,6,5,2,6,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,6,5,1,2,6,3,0,8,-1,-1,-1,-1,-1,-1,-1,9,6,5,9,0,6,0,2,6,-1,-1,-1,-1,-1,-1,-1,5,9,8,5,8,2,5,2,6,3,2,8,-1,-1,-1,-1,2,3,11,10,6,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,0,8,11,2,0,10,6,5,-1,-1,-1,-1,-1,-1,-1,0,1,9,2,3,11,5,10,6,-1,-1,-1,-1,-1,-1,-1,5,10,6,1,9,2,9,11,2,9,8,11,-1,-1,-1,-1,6,3,11,6,5,3,5,1,3,-1,-1,-1,-1,-1,-1,-1,0,8,11,0,11,5,0,5,1,5,11,6,-1,-1,-1,-1,3,11,6,0,3,6,0,6,5,0,5,9,-1,-1,-1,-1,6,5,9,6,9,11,11,9,8,-1,-1,-1,-1,-1,-1,-1,5,10,6,4,7,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,3,0,4,7,3,6,5,10,-1,-1,-1,-1,-1,-1,-1,1,9,0,5,10,6,8,4,7,-1,-1,-1,-1,-1,-1,-1,10,6,5,1,9,7,1,7,3,7,9,4,-1,-1,-1,-1,6,1,2,6,5,1,4,7,8,-1,-1,-1,-1,-1,-1,-1,1,2,5,5,2,6,3,0,4,3,4,7,-1,-1,-1,-1,8,4,7,9,0,5,0,6,5,0,2,6,-1,-1,-1,-1,7,3,9,7,9,4,3,2,9,5,9,6,2,6,9,-1,3,11,2,7,8,4,10,6,5,-1,-1,-1,-1,-1,-1,-1,5,10,6,4,7,2,4,2,0,2,7,11,-1,-1,-1,-1,0,1,9,4,7,8,2,3,11,5,10,6,-1,-1,-1,-1,9,2,1,9,11,2,9,4,11,7,11,4,5,10,6,-1,8,4,7,3,11,5,3,5,1,5,11,6,-1,-1,-1,-1,5,1,11,5,11,6,1,0,11,7,11,4,0,4,11,-1,0,5,9,0,6,5,0,3,6,11,6,3,8,4,7,-1,6,5,9,6,9,11,4,7,9,7,11,9,-1,-1,-1,-1,10,4,9,6,4,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,10,6,4,9,10,0,8,3,-1,-1,-1,-1,-1,-1,-1,10,0,1,10,6,0,6,4,0,-1,-1,-1,-1,-1,-1,-1,8,3,1,8,1,6,8,6,4,6,1,10,-1,-1,-1,-1,1,4,9,1,2,4,2,6,4,-1,-1,-1,-1,-1,-1,-1,3,0,8,1,2,9,2,4,9,2,6,4,-1,-1,-1,-1,0,2,4,4,2,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,3,2,8,2,4,4,2,6,-1,-1,-1,-1,-1,-1,-1,10,4,9,10,6,4,11,2,3,-1,-1,-1,-1,-1,-1,-1,0,8,2,2,8,11,4,9,10,4,10,6,-1,-1,-1,-1,3,11,2,0,1,6,0,6,4,6,1,10,-1,-1,-1,-1,6,4,1,6,1,10,4,8,1,2,1,11,8,11,1,-1,9,6,4,9,3,6,9,1,3,11,6,3,-1,-1,-1,-1,8,11,1,8,1,0,11,6,1,9,1,4,6,4,1,-1,3,11,6,3,6,0,0,6,4,-1,-1,-1,-1,-1,-1,-1,6,4,8,11,6,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,10,6,7,8,10,8,9,10,-1,-1,-1,-1,-1,-1,-1,0,7,3,0,10,7,0,9,10,6,7,10,-1,-1,-1,-1,10,6,7,1,10,7,1,7,8,1,8,0,-1,-1,-1,-1,10,6,7,10,7,1,1,7,3,-1,-1,-1,-1,-1,-1,-1,1,2,6,1,6,8,1,8,9,8,6,7,-1,-1,-1,-1,2,6,9,2,9,1,6,7,9,0,9,3,7,3,9,-1,7,8,0,7,0,6,6,0,2,-1,-1,-1,-1,-1,-1,-1,7,3,2,6,7,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,11,10,6,8,10,8,9,8,6,7,-1,-1,-1,-1,2,0,7,2,7,11,0,9,7,6,7,10,9,10,7,-1,1,8,0,1,7,8,1,10,7,6,7,10,2,3,11,-1,11,2,1,11,1,7,10,6,1,6,7,1,-1,-1,-1,-1,8,9,6,8,6,7,9,1,6,11,6,3,1,3,6,-1,0,9,1,11,6,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,8,0,7,0,6,3,11,0,11,6,0,-1,-1,-1,-1,7,11,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,6,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,8,11,7,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,11,7,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,1,9,8,3,1,11,7,6,-1,-1,-1,-1,-1,-1,-1,10,1,2,6,11,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,10,3,0,8,6,11,7,-1,-1,-1,-1,-1,-1,-1,2,9,0,2,10,9,6,11,7,-1,-1,-1,-1,-1,-1,-1,6,11,7,2,10,3,10,8,3,10,9,8,-1,-1,-1,-1,7,2,3,6,2,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,0,8,7,6,0,6,2,0,-1,-1,-1,-1,-1,-1,-1,2,7,6,2,3,7,0,1,9,-1,-1,-1,-1,-1,-1,-1,1,6,2,1,8,6,1,9,8,8,7,6,-1,-1,-1,-1,10,7,6,10,1,7,1,3,7,-1,-1,-1,-1,-1,-1,-1,10,7,6,1,7,10,1,8,7,1,0,8,-1,-1,-1,-1,0,3,7,0,7,10,0,10,9,6,10,7,-1,-1,-1,-1,7,6,10,7,10,8,8,10,9,-1,-1,-1,-1,-1,-1,-1,6,8,4,11,8,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,6,11,3,0,6,0,4,6,-1,-1,-1,-1,-1,-1,-1,8,6,11,8,4,6,9,0,1,-1,-1,-1,-1,-1,-1,-1,9,4,6,9,6,3,9,3,1,11,3,6,-1,-1,-1,-1,6,8,4,6,11,8,2,10,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,3,0,11,0,6,11,0,4,6,-1,-1,-1,-1,4,11,8,4,6,11,0,2,9,2,10,9,-1,-1,-1,-1,10,9,3,10,3,2,9,4,3,11,3,6,4,6,3,-1,8,2,3,8,4,2,4,6,2,-1,-1,-1,-1,-1,-1,-1,0,4,2,4,6,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,9,0,2,3,4,2,4,6,4,3,8,-1,-1,-1,-1,1,9,4,1,4,2,2,4,6,-1,-1,-1,-1,-1,-1,-1,8,1,3,8,6,1,8,4,6,6,10,1,-1,-1,-1,-1,10,1,0,10,0,6,6,0,4,-1,-1,-1,-1,-1,-1,-1,4,6,3,4,3,8,6,10,3,0,3,9,10,9,3,-1,10,9,4,6,10,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,9,5,7,6,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,4,9,5,11,7,6,-1,-1,-1,-1,-1,-1,-1,5,0,1,5,4,0,7,6,11,-1,-1,-1,-1,-1,-1,-1,11,7,6,8,3,4,3,5,4,3,1,5,-1,-1,-1,-1,9,5,4,10,1,2,7,6,11,-1,-1,-1,-1,-1,-1,-1,6,11,7,1,2,10,0,8,3,4,9,5,-1,-1,-1,-1,7,6,11,5,4,10,4,2,10,4,0,2,-1,-1,-1,-1,3,4,8,3,5,4,3,2,5,10,5,2,11,7,6,-1,7,2,3,7,6,2,5,4,9,-1,-1,-1,-1,-1,-1,-1,9,5,4,0,8,6,0,6,2,6,8,7,-1,-1,-1,-1,3,6,2,3,7,6,1,5,0,5,4,0,-1,-1,-1,-1,6,2,8,6,8,7,2,1,8,4,8,5,1,5,8,-1,9,5,4,10,1,6,1,7,6,1,3,7,-1,-1,-1,-1,1,6,10,1,7,6,1,0,7,8,7,0,9,5,4,-1,4,0,10,4,10,5,0,3,10,6,10,7,3,7,10,-1,7,6,10,7,10,8,5,4,10,4,8,10,-1,-1,-1,-1,6,9,5,6,11,9,11,8,9,-1,-1,-1,-1,-1,-1,-1,3,6,11,0,6,3,0,5,6,0,9,5,-1,-1,-1,-1,0,11,8,0,5,11,0,1,5,5,6,11,-1,-1,-1,-1,6,11,3,6,3,5,5,3,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,9,5,11,9,11,8,11,5,6,-1,-1,-1,-1,0,11,3,0,6,11,0,9,6,5,6,9,1,2,10,-1,11,8,5,11,5,6,8,0,5,10,5,2,0,2,5,-1,6,11,3,6,3,5,2,10,3,10,5,3,-1,-1,-1,-1,5,8,9,5,2,8,5,6,2,3,8,2,-1,-1,-1,-1,9,5,6,9,6,0,0,6,2,-1,-1,-1,-1,-1,-1,-1,1,5,8,1,8,0,5,6,8,3,8,2,6,2,8,-1,1,5,6,2,1,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,3,6,1,6,10,3,8,6,5,6,9,8,9,6,-1,10,1,0,10,0,6,9,5,0,5,6,0,-1,-1,-1,-1,0,3,8,5,6,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,10,5,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,5,10,7,5,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,5,10,11,7,5,8,3,0,-1,-1,-1,-1,-1,-1,-1,5,11,7,5,10,11,1,9,0,-1,-1,-1,-1,-1,-1,-1,10,7,5,10,11,7,9,8,1,8,3,1,-1,-1,-1,-1,11,1,2,11,7,1,7,5,1,-1,-1,-1,-1,-1,-1,-1,0,8,3,1,2,7,1,7,5,7,2,11,-1,-1,-1,-1,9,7,5,9,2,7,9,0,2,2,11,7,-1,-1,-1,-1,7,5,2,7,2,11,5,9,2,3,2,8,9,8,2,-1,2,5,10,2,3,5,3,7,5,-1,-1,-1,-1,-1,-1,-1,8,2,0,8,5,2,8,7,5,10,2,5,-1,-1,-1,-1,9,0,1,5,10,3,5,3,7,3,10,2,-1,-1,-1,-1,9,8,2,9,2,1,8,7,2,10,2,5,7,5,2,-1,1,3,5,3,7,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,7,0,7,1,1,7,5,-1,-1,-1,-1,-1,-1,-1,9,0,3,9,3,5,5,3,7,-1,-1,-1,-1,-1,-1,-1,9,8,7,5,9,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,5,8,4,5,10,8,10,11,8,-1,-1,-1,-1,-1,-1,-1,5,0,4,5,11,0,5,10,11,11,3,0,-1,-1,-1,-1,0,1,9,8,4,10,8,10,11,10,4,5,-1,-1,-1,-1,10,11,4,10,4,5,11,3,4,9,4,1,3,1,4,-1,2,5,1,2,8,5,2,11,8,4,5,8,-1,-1,-1,-1,0,4,11,0,11,3,4,5,11,2,11,1,5,1,11,-1,0,2,5,0,5,9,2,11,5,4,5,8,11,8,5,-1,9,4,5,2,11,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,5,10,3,5,2,3,4,5,3,8,4,-1,-1,-1,-1,5,10,2,5,2,4,4,2,0,-1,-1,-1,-1,-1,-1,-1,3,10,2,3,5,10,3,8,5,4,5,8,0,1,9,-1,5,10,2,5,2,4,1,9,2,9,4,2,-1,-1,-1,-1,8,4,5,8,5,3,3,5,1,-1,-1,-1,-1,-1,-1,-1,0,4,5,1,0,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,4,5,8,5,3,9,0,5,0,3,5,-1,-1,-1,-1,9,4,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,11,7,4,9,11,9,10,11,-1,-1,-1,-1,-1,-1,-1,0,8,3,4,9,7,9,11,7,9,10,11,-1,-1,-1,-1,1,10,11,1,11,4,1,4,0,7,4,11,-1,-1,-1,-1,3,1,4,3,4,8,1,10,4,7,4,11,10,11,4,-1,4,11,7,9,11,4,9,2,11,9,1,2,-1,-1,-1,-1,9,7,4,9,11,7,9,1,11,2,11,1,0,8,3,-1,11,7,4,11,4,2,2,4,0,-1,-1,-1,-1,-1,-1,-1,11,7,4,11,4,2,8,3,4,3,2,4,-1,-1,-1,-1,2,9,10,2,7,9,2,3,7,7,4,9,-1,-1,-1,-1,9,10,7,9,7,4,10,2,7,8,7,0,2,0,7,-1,3,7,10,3,10,2,7,4,10,1,10,0,4,0,10,-1,1,10,2,8,7,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,9,1,4,1,7,7,1,3,-1,-1,-1,-1,-1,-1,-1,4,9,1,4,1,7,0,8,1,8,7,1,-1,-1,-1,-1,4,0,3,7,4,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,8,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,10,8,10,11,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,9,3,9,11,11,9,10,-1,-1,-1,-1,-1,-1,-1,0,1,10,0,10,8,8,10,11,-1,-1,-1,-1,-1,-1,-1,3,1,10,11,3,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,11,1,11,9,9,11,8,-1,-1,-1,-1,-1,-1,-1,3,0,9,3,9,11,1,2,9,2,11,9,-1,-1,-1,-1,0,2,11,8,0,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,2,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,8,2,8,10,10,8,9,-1,-1,-1,-1,-1,-1,-1,9,10,2,0,9,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,8,2,8,10,0,1,8,1,10,8,-1,-1,-1,-1,1,10,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,3,8,9,1,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,9,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,3,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]);var su=Object.defineProperty,ou=(l,e,t)=>e in l?su(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,ut=(l,e,t)=>(ou(l,typeof e!="symbol"?e+"":e,t),t),Bn=class{constructor(e=Math){ut(this,"grad3",[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]]),ut(this,"grad4",[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]]),ut(this,"p",[]),ut(this,"perm",[]),ut(this,"simplex",[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]),ut(this,"dot",(t,i,n)=>t[0]*i+t[1]*n),ut(this,"dot3",(t,i,n,s)=>t[0]*i+t[1]*n+t[2]*s),ut(this,"dot4",(t,i,n,s,o)=>t[0]*i+t[1]*n+t[2]*s+t[3]*o),ut(this,"noise",(t,i)=>{let n,s,o,r=.5*(Math.sqrt(3)-1),a=(t+i)*r,h=Math.floor(t+a),u=Math.floor(i+a),c=(3-Math.sqrt(3))/6,f=(h+u)*c,m=h-f,y=u-f,p=t-m,d=i-y,A=0,x=1;p>d&&(A=1,x=0);let v=p-A+c,g=d-x+c,T=p-1+2*c,S=d-1+2*c,F=h&255,w=u&255,P=this.perm[F+this.perm[w]]%12,E=this.perm[F+A+this.perm[w+x]]%12,R=this.perm[F+1+this.perm[w+1]]%12,O=.5-p*p-d*d;O<0?n=0:(O*=O,n=O*O*this.dot(this.grad3[P],p,d));let C=.5-v*v-g*g;C<0?s=0:(C*=C,s=C*C*this.dot(this.grad3[E],v,g));let z=.5-T*T-S*S;return z<0?o=0:(z*=z,o=z*z*this.dot(this.grad3[R],T,S)),70*(n+s+o)}),ut(this,"noise3d",(t,i,n)=>{let s,o,r,a,u=(t+i+n)*.3333333333333333,c=Math.floor(t+u),f=Math.floor(i+u),m=Math.floor(n+u),y=1/6,p=(c+f+m)*y,d=c-p,A=f-p,x=m-p,v=t-d,g=i-A,T=n-x,S,F,w,P,E,R;v>=g?g>=T?(S=1,F=0,w=0,P=1,E=1,R=0):v>=T?(S=1,F=0,w=0,P=1,E=0,R=1):(S=0,F=0,w=1,P=1,E=0,R=1):g<T?(S=0,F=0,w=1,P=0,E=1,R=1):v<T?(S=0,F=1,w=0,P=0,E=1,R=1):(S=0,F=1,w=0,P=1,E=1,R=0);let O=v-S+y,C=g-F+y,z=T-w+y,V=v-P+2*y,j=g-E+2*y,ee=T-R+2*y,q=v-1+3*y,X=g-1+3*y,Q=T-1+3*y,Z=c&255,te=f&255,ie=m&255,D=this.perm[Z+this.perm[te+this.perm[ie]]]%12,N=this.perm[Z+S+this.perm[te+F+this.perm[ie+w]]]%12,_=this.perm[Z+P+this.perm[te+E+this.perm[ie+R]]]%12,M=this.perm[Z+1+this.perm[te+1+this.perm[ie+1]]]%12,b=.6-v*v-g*g-T*T;b<0?s=0:(b*=b,s=b*b*this.dot3(this.grad3[D],v,g,T));let H=.6-O*O-C*C-z*z;H<0?o=0:(H*=H,o=H*H*this.dot3(this.grad3[N],O,C,z));let Y=.6-V*V-j*j-ee*ee;Y<0?r=0:(Y*=Y,r=Y*Y*this.dot3(this.grad3[_],V,j,ee));let B=.6-q*q-X*X-Q*Q;return B<0?a=0:(B*=B,a=B*B*this.dot3(this.grad3[M],q,X,Q)),32*(s+o+r+a)}),ut(this,"noise4d",(t,i,n,s)=>{let o=this.grad4,r=this.simplex,a=this.perm,h=(Math.sqrt(5)-1)/4,u=(5-Math.sqrt(5))/20,c,f,m,y,p,d=(t+i+n+s)*h,A=Math.floor(t+d),x=Math.floor(i+d),v=Math.floor(n+d),g=Math.floor(s+d),T=(A+x+v+g)*u,S=A-T,F=x-T,w=v-T,P=g-T,E=t-S,R=i-F,O=n-w,C=s-P,z=E>R?32:0,V=E>O?16:0,j=R>O?8:0,ee=E>C?4:0,q=R>C?2:0,X=O>C?1:0,Q=z+V+j+ee+q+X,Z,te,ie,D,N,_,M,b,H,Y,B,W;Z=r[Q][0]>=3?1:0,te=r[Q][1]>=3?1:0,ie=r[Q][2]>=3?1:0,D=r[Q][3]>=3?1:0,N=r[Q][0]>=2?1:0,_=r[Q][1]>=2?1:0,M=r[Q][2]>=2?1:0,b=r[Q][3]>=2?1:0,H=r[Q][0]>=1?1:0,Y=r[Q][1]>=1?1:0,B=r[Q][2]>=1?1:0,W=r[Q][3]>=1?1:0;let ne=E-Z+u,se=R-te+u,G=O-ie+u,K=C-D+u,oe=E-N+2*u,re=R-_+2*u,U=O-M+2*u,L=C-b+2*u,ae=E-H+3*u,pe=R-Y+3*u,De=O-B+3*u,Oe=C-W+3*u,Le=E-1+4*u,We=R-1+4*u,lt=O-1+4*u,gt=C-1+4*u,tt=A&255,ct=x&255,$e=v&255,vt=g&255,pi=a[tt+a[ct+a[$e+a[vt]]]]%32,mi=a[tt+Z+a[ct+te+a[$e+ie+a[vt+D]]]]%32,Qt=a[tt+N+a[ct+_+a[$e+M+a[vt+b]]]]%32,I=a[tt+H+a[ct+Y+a[$e+B+a[vt+W]]]]%32,$=a[tt+1+a[ct+1+a[$e+1+a[vt+1]]]]%32,le=.6-E*E-R*R-O*O-C*C;le<0?c=0:(le*=le,c=le*le*this.dot4(o[pi],E,R,O,C));let me=.6-ne*ne-se*se-G*G-K*K;me<0?f=0:(me*=me,f=me*me*this.dot4(o[mi],ne,se,G,K));let Fe=.6-oe*oe-re*re-U*U-L*L;Fe<0?m=0:(Fe*=Fe,m=Fe*Fe*this.dot4(o[Qt],oe,re,U,L));let Ye=.6-ae*ae-pe*pe-De*De-Oe*Oe;Ye<0?y=0:(Ye*=Ye,y=Ye*Ye*this.dot4(o[I],ae,pe,De,Oe));let Qe=.6-Le*Le-We*We-lt*lt-gt*gt;return Qe<0?p=0:(Qe*=Qe,p=Qe*Qe*this.dot4(o[$],Le,We,lt,gt)),27*(c+f+m+y+p)});for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);for(let t=0;t<512;t++)this.perm[t]=this.p[t&255]}};import{Vector3 as Ca,ShaderMaterial as lu,UniformsUtils as cu,BackSide as hu,Mesh as uu,BoxGeometry as fu}from"three";var ru=Object.defineProperty,au=(l,e,t)=>e in l?ru(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Ra=(l,e,t)=>(au(l,typeof e!="symbol"?e+"":e,t),t),Ia=(()=>{let l={uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new Ca},up:{value:new Ca(0,1,0)}},vertexShader:`
      uniform vec3 sunPosition;
      uniform float rayleigh;
      uniform float turbidity;
      uniform float mieCoefficient;
      uniform vec3 up;

      varying vec3 vWorldPosition;
      varying vec3 vSunDirection;
      varying float vSunfade;
      varying vec3 vBetaR;
      varying vec3 vBetaM;
      varying float vSunE;

      // constants for atmospheric scattering
      const float e = 2.71828182845904523536028747135266249775724709369995957;
      const float pi = 3.141592653589793238462643383279502884197169;

      // wavelength of used primaries, according to preetham
      const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
      // this pre-calcuation replaces older TotalRayleigh(vec3 lambda) function:
      // (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
      const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

      // mie stuff
      // K coefficient for the primaries
      const float v = 4.0;
      const vec3 K = vec3( 0.686, 0.678, 0.666 );
      // MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
      const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

      // earth shadow hack
      // cutoffAngle = pi / 1.95;
      const float cutoffAngle = 1.6110731556870734;
      const float steepness = 1.5;
      const float EE = 1000.0;

      float sunIntensity( float zenithAngleCos ) {
        zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
        return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
      }

      vec3 totalMie( float T ) {
        float c = ( 0.2 * T ) * 10E-18;
        return 0.434 * c * MieConst;
      }

      void main() {

        vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
        vWorldPosition = worldPosition.xyz;

        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        gl_Position.z = gl_Position.w; // set z to camera.far

        vSunDirection = normalize( sunPosition );

        vSunE = sunIntensity( dot( vSunDirection, up ) );

        vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

        float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

      // extinction (absorbtion + out scattering)
      // rayleigh coefficients
        vBetaR = totalRayleigh * rayleighCoefficient;

      // mie coefficients
        vBetaM = totalMie( turbidity ) * mieCoefficient;

      }
    `,fragmentShader:`
      varying vec3 vWorldPosition;
      varying vec3 vSunDirection;
      varying float vSunfade;
      varying vec3 vBetaR;
      varying vec3 vBetaM;
      varying float vSunE;

      uniform float mieDirectionalG;
      uniform vec3 up;

      const vec3 cameraPos = vec3( 0.0, 0.0, 0.0 );

      // constants for atmospheric scattering
      const float pi = 3.141592653589793238462643383279502884197169;

      const float n = 1.0003; // refractive index of air
      const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

      // optical length at zenith for molecules
      const float rayleighZenithLength = 8.4E3;
      const float mieZenithLength = 1.25E3;
      // 66 arc seconds -> degrees, and the cosine of that
      const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

      // 3.0 / ( 16.0 * pi )
      const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
      // 1.0 / ( 4.0 * pi )
      const float ONE_OVER_FOURPI = 0.07957747154594767;

      float rayleighPhase( float cosTheta ) {
        return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
      }

      float hgPhase( float cosTheta, float g ) {
        float g2 = pow( g, 2.0 );
        float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
        return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
      }

      void main() {

        vec3 direction = normalize( vWorldPosition - cameraPos );

      // optical length
      // cutoff angle at 90 to avoid singularity in next formula.
        float zenithAngle = acos( max( 0.0, dot( up, direction ) ) );
        float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
        float sR = rayleighZenithLength * inverse;
        float sM = mieZenithLength * inverse;

      // combined extinction factor
        vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

      // in scattering
        float cosTheta = dot( direction, vSunDirection );

        float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
        vec3 betaRTheta = vBetaR * rPhase;

        float mPhase = hgPhase( cosTheta, mieDirectionalG );
        vec3 betaMTheta = vBetaM * mPhase;

        vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
        Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - dot( up, vSunDirection ), 5.0 ), 0.0, 1.0 ) );

      // nightsky
        float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
        float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
        vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
        vec3 L0 = vec3( 0.1 ) * Fex;

      // composition + solar disc
        float sundisk = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta );
        L0 += ( vSunE * 19000.0 * Fex ) * sundisk;

        vec3 texColor = ( Lin + L0 ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

        vec3 retColor = pow( texColor, vec3( 1.0 / ( 1.2 + ( 1.2 * vSunfade ) ) ) );

        gl_FragColor = vec4( retColor, 1.0 );

      #include <tonemapping_fragment>
      #include <${Ke>=154?"colorspace_fragment":"encodings_fragment"}>

      }
    `},e=new lu({name:"SkyShader",fragmentShader:l.fragmentShader,vertexShader:l.vertexShader,uniforms:cu.clone(l.uniforms),side:hu,depthWrite:!1});class t extends uu{constructor(){super(new fu(1,1,1),e)}}return Ra(t,"SkyShader",l),Ra(t,"material",e),t})();import{Vector3 as Da,Quaternion as du,Matrix4 as co,AnimationMixer as pu,VectorKeyframeTrack as mu,QuaternionKeyframeTrack as gu,AnimationClip as vu,SkeletonHelper as xu}from"three";function Oa(l,e,t={}){let i=new Da,n=new du,s=new Da,o=new co,r=new co,a=new co;t.preserveMatrix=t.preserveMatrix!==void 0?t.preserveMatrix:!0,t.preservePosition=t.preservePosition!==void 0?t.preservePosition:!0,t.preserveHipPosition=t.preserveHipPosition!==void 0?t.preserveHipPosition:!1,t.useTargetMatrix=t.useTargetMatrix!==void 0?t.useTargetMatrix:!1,t.hip=t.hip!==void 0?t.hip:"hip",t.names=t.names||{};let h=e.isObject3D?e.skeleton.bones:zn(e),u=l.isObject3D?l.skeleton.bones:zn(l),c,f,m,y,p;if(l.isObject3D?l.skeleton.pose():(t.useTargetMatrix=!0,t.preserveMatrix=!1),t.preservePosition){p=[];for(let d=0;d<u.length;d++)p.push(u[d].position.clone())}if(t.preserveMatrix){l.updateMatrixWorld(),l.matrixWorld.identity();for(let d=0;d<l.children.length;++d)l.children[d].updateMatrixWorld(!0)}if(t.offsets){c=[];for(let d=0;d<u.length;++d)f=u[d],m=t.names[f.name]||f.name,t.offsets[m]&&(f.matrix.multiply(t.offsets[m]),f.matrix.decompose(f.position,f.quaternion,f.scale),f.updateMatrixWorld()),c.push(f.matrixWorld.clone())}for(let d=0;d<u.length;++d){if(f=u[d],m=t.names[f.name]||f.name,y=Na(m,h),a.copy(f.matrixWorld),y){if(y.updateMatrixWorld(),t.useTargetMatrix?r.copy(y.matrixWorld):(r.copy(l.matrixWorld).invert(),r.multiply(y.matrixWorld)),s.setFromMatrixScale(r),r.scale(s.set(1/s.x,1/s.y,1/s.z)),a.makeRotationFromQuaternion(n.setFromRotationMatrix(r)),l.isObject3D){let A=u.indexOf(f),x=c?c[A]:o.copy(l.skeleton.boneInverses[A]).invert();a.multiply(x)}a.copyPosition(r)}f.parent&&f.parent.isBone?(f.matrix.copy(f.parent.matrixWorld).invert(),f.matrix.multiply(a)):f.matrix.copy(a),t.preserveHipPosition&&m===t.hip&&f.matrix.setPosition(i.set(0,f.position.y,0)),f.matrix.decompose(f.position,f.quaternion,f.scale),f.updateMatrixWorld()}if(t.preservePosition)for(let d=0;d<u.length;++d)f=u[d],m=t.names[f.name]||f.name,m!==t.hip&&f.position.copy(p[d]);t.preserveMatrix&&l.updateMatrixWorld(!0)}function yu(l,e,t,i={}){i.useFirstFramePosition=i.useFirstFramePosition!==void 0?i.useFirstFramePosition:!1,i.fps=i.fps!==void 0?i.fps:30,i.names=i.names||[],e.isObject3D||(e=wu(e));let n=Math.round(t.duration*(i.fps/1e3)*1e3),s=1/i.fps,o=[],r=new pu(e),a=zn(l.skeleton),h=[],u,c,f,m,y;r.clipAction(t).play(),r.update(0),e.updateMatrixWorld();for(let p=0;p<n;++p){let d=p*s;Oa(l,e,i);for(let A=0;A<a.length;++A)y=i.names[a[A].name]||a[A].name,f=Na(y,e.skeleton),f&&(c=a[A],m=h[A]=h[A]||{bone:c},i.hip===y&&(m.pos||(m.pos={times:new Float32Array(n),values:new Float32Array(n*3)}),i.useFirstFramePosition&&(p===0&&(u=c.position.clone()),c.position.sub(u)),m.pos.times[p]=d,c.position.toArray(m.pos.values,p*3)),m.quat||(m.quat={times:new Float32Array(n),values:new Float32Array(n*4)}),m.quat.times[p]=d,c.quaternion.toArray(m.quat.values,p*4));r.update(s),e.updateMatrixWorld()}for(let p=0;p<h.length;++p)m=h[p],m&&(m.pos&&o.push(new mu(".bones["+m.bone.name+"].position",m.pos.times,m.pos.values)),o.push(new gu(".bones["+m.bone.name+"].quaternion",m.quat.times,m.quat.values)));return r.uncacheAction(t),new vu(t.name,-1,o)}function Au(l){let e=new Map,t=new Map,i=l.clone();return Ua(l,i,function(n,s){e.set(s,n),t.set(n,s)}),i.traverse(function(n){if(!n.isSkinnedMesh)return;let s=n,o=e.get(n),r=o.skeleton.bones;s.skeleton=o.skeleton.clone(),s.bindMatrix.copy(o.bindMatrix),s.skeleton.bones=r.map(function(a){return t.get(a)}),s.bind(s.skeleton,s.bindMatrix)}),i}function Na(l,e){for(let t=0,i=zn(e);t<i.length;t++)if(l===i[t].name)return i[t]}function zn(l){return Array.isArray(l)?l:l.bones}function wu(l){let e=new xu(l.bones[0]);return e.skeleton=l,e}function Ua(l,e,t){t(l,e);for(let i=0;i<l.children.length;i++)Ua(l.children[i],e.children[i],t)}var Ba={retarget:Oa,retargetClip:yu,clone:Au};import{Triangle as bu,Vector3 as Tu}from"three";var ke=new bu,kn=new Tu,Xn=class{constructor(e){let t=e.geometry;t.index&&(console.warn("THREE.MeshSurfaceSampler: Converting geometry to non-indexed BufferGeometry."),t=t.toNonIndexed()),this.geometry=t,this.randomFunction=Math.random,this.positionAttribute=this.geometry.getAttribute("position"),this.colorAttribute=this.geometry.getAttribute("color"),this.weightAttribute=null,this.distribution=null}setWeightAttribute(e){return this.weightAttribute=e?this.geometry.getAttribute(e):null,this}build(){let e=this.positionAttribute,t=this.weightAttribute,i=new Float32Array(e.count/3);for(let s=0;s<e.count;s+=3){let o=1;t&&(o=t.getX(s)+t.getX(s+1)+t.getX(s+2)),ke.a.fromBufferAttribute(e,s),ke.b.fromBufferAttribute(e,s+1),ke.c.fromBufferAttribute(e,s+2),o*=ke.getArea(),i[s/3]=o}this.distribution=new Float32Array(e.count/3);let n=0;for(let s=0;s<i.length;s++)n+=i[s],this.distribution[s]=n;return this}setRandomGenerator(e){return this.randomFunction=e,this}sample(e,t,i){let n=this.sampleFaceIndex();return this.sampleFace(n,e,t,i)}sampleFaceIndex(){let e=this.distribution[this.distribution.length-1];return this.binarySearch(this.randomFunction()*e)}binarySearch(e){let t=this.distribution,i=0,n=t.length-1,s=-1;for(;i<=n;){let o=Math.ceil((i+n)/2);if(o===0||t[o-1]<=e&&t[o]>e){s=o;break}else e<t[o]?n=o-1:i=o+1}return s}sampleFace(e,t,i,n){let s=this.randomFunction(),o=this.randomFunction();return s+o>1&&(s=1-s,o=1-o),ke.a.fromBufferAttribute(this.positionAttribute,e*3),ke.b.fromBufferAttribute(this.positionAttribute,e*3+1),ke.c.fromBufferAttribute(this.positionAttribute,e*3+2),t.set(0,0,0).addScaledVector(ke.a,s).addScaledVector(ke.b,o).addScaledVector(ke.c,1-(s+o)),i!==void 0&&ke.getNormal(i),n!==void 0&&this.colorAttribute!==void 0&&(ke.a.fromBufferAttribute(this.colorAttribute,e*3),ke.b.fromBufferAttribute(this.colorAttribute,e*3+1),ke.c.fromBufferAttribute(this.colorAttribute,e*3+2),kn.set(0,0,0).addScaledVector(ke.a,s).addScaledVector(ke.b,o).addScaledVector(ke.c,1-(s+o)),n.r=kn.x,n.g=kn.y,n.b=kn.z),this}};import{Vector3 as qe,Matrix3 as ja,MathUtils as ho,Box3 as Su,Matrix4 as Ga,Ray as Eu}from"three";var ye={c:null,u:[new qe,new qe,new qe],e:[]},we={c:null,u:[new qe,new qe,new qe],e:[]},_e=[[],[],[]],fe=[[],[],[]],Pe=[],Zt=new qe,Jt=new qe,$t=new qe,Ne=new qe,za=new qe,ka=new qe,ft=new ja,Xa=new Su,Hn=new Ga,Ha=new Ga,Va=new Eu,Hi=class{constructor(e=new qe,t=new qe,i=new ja){this.center=e,this.halfSize=t,this.rotation=i}set(e,t,i){return this.center=e,this.halfSize=t,this.rotation=i,this}copy(e){return this.center.copy(e.center),this.halfSize.copy(e.halfSize),this.rotation.copy(e.rotation),this}clone(){return new this.constructor().copy(this)}getSize(e){return e.copy(this.halfSize).multiplyScalar(2)}clampPoint(e,t){let i=this.halfSize;Ne.subVectors(e,this.center),this.rotation.extractBasis(Zt,Jt,$t),t.copy(this.center);let n=ho.clamp(Ne.dot(Zt),-i.x,i.x);t.add(Zt.multiplyScalar(n));let s=ho.clamp(Ne.dot(Jt),-i.y,i.y);t.add(Jt.multiplyScalar(s));let o=ho.clamp(Ne.dot($t),-i.z,i.z);return t.add($t.multiplyScalar(o)),t}containsPoint(e){return Ne.subVectors(e,this.center),this.rotation.extractBasis(Zt,Jt,$t),Math.abs(Ne.dot(Zt))<=this.halfSize.x&&Math.abs(Ne.dot(Jt))<=this.halfSize.y&&Math.abs(Ne.dot($t))<=this.halfSize.z}intersectsBox3(e){return this.intersectsOBB(Mu.fromBox3(e))}intersectsSphere(e){return this.clampPoint(e.center,ka),ka.distanceToSquared(e.center)<=e.radius*e.radius}intersectsOBB(e,t=Number.EPSILON){ye.c=this.center,ye.e[0]=this.halfSize.x,ye.e[1]=this.halfSize.y,ye.e[2]=this.halfSize.z,this.rotation.extractBasis(ye.u[0],ye.u[1],ye.u[2]),we.c=e.center,we.e[0]=e.halfSize.x,we.e[1]=e.halfSize.y,we.e[2]=e.halfSize.z,e.rotation.extractBasis(we.u[0],we.u[1],we.u[2]);for(let s=0;s<3;s++)for(let o=0;o<3;o++)_e[s][o]=ye.u[s].dot(we.u[o]);Ne.subVectors(we.c,ye.c),Pe[0]=Ne.dot(ye.u[0]),Pe[1]=Ne.dot(ye.u[1]),Pe[2]=Ne.dot(ye.u[2]);for(let s=0;s<3;s++)for(let o=0;o<3;o++)fe[s][o]=Math.abs(_e[s][o])+t;let i,n;for(let s=0;s<3;s++)if(i=ye.e[s],n=we.e[0]*fe[s][0]+we.e[1]*fe[s][1]+we.e[2]*fe[s][2],Math.abs(Pe[s])>i+n)return!1;for(let s=0;s<3;s++)if(i=ye.e[0]*fe[0][s]+ye.e[1]*fe[1][s]+ye.e[2]*fe[2][s],n=we.e[s],Math.abs(Pe[0]*_e[0][s]+Pe[1]*_e[1][s]+Pe[2]*_e[2][s])>i+n)return!1;return i=ye.e[1]*fe[2][0]+ye.e[2]*fe[1][0],n=we.e[1]*fe[0][2]+we.e[2]*fe[0][1],!(Math.abs(Pe[2]*_e[1][0]-Pe[1]*_e[2][0])>i+n||(i=ye.e[1]*fe[2][1]+ye.e[2]*fe[1][1],n=we.e[0]*fe[0][2]+we.e[2]*fe[0][0],Math.abs(Pe[2]*_e[1][1]-Pe[1]*_e[2][1])>i+n)||(i=ye.e[1]*fe[2][2]+ye.e[2]*fe[1][2],n=we.e[0]*fe[0][1]+we.e[1]*fe[0][0],Math.abs(Pe[2]*_e[1][2]-Pe[1]*_e[2][2])>i+n)||(i=ye.e[0]*fe[2][0]+ye.e[2]*fe[0][0],n=we.e[1]*fe[1][2]+we.e[2]*fe[1][1],Math.abs(Pe[0]*_e[2][0]-Pe[2]*_e[0][0])>i+n)||(i=ye.e[0]*fe[2][1]+ye.e[2]*fe[0][1],n=we.e[0]*fe[1][2]+we.e[2]*fe[1][0],Math.abs(Pe[0]*_e[2][1]-Pe[2]*_e[0][1])>i+n)||(i=ye.e[0]*fe[2][2]+ye.e[2]*fe[0][2],n=we.e[0]*fe[1][1]+we.e[1]*fe[1][0],Math.abs(Pe[0]*_e[2][2]-Pe[2]*_e[0][2])>i+n)||(i=ye.e[0]*fe[1][0]+ye.e[1]*fe[0][0],n=we.e[1]*fe[2][2]+we.e[2]*fe[2][1],Math.abs(Pe[1]*_e[0][0]-Pe[0]*_e[1][0])>i+n)||(i=ye.e[0]*fe[1][1]+ye.e[1]*fe[0][1],n=we.e[0]*fe[2][2]+we.e[2]*fe[2][0],Math.abs(Pe[1]*_e[0][1]-Pe[0]*_e[1][1])>i+n)||(i=ye.e[0]*fe[1][2]+ye.e[1]*fe[0][2],n=we.e[0]*fe[2][1]+we.e[1]*fe[2][0],Math.abs(Pe[1]*_e[0][2]-Pe[0]*_e[1][2])>i+n))}intersectsPlane(e){this.rotation.extractBasis(Zt,Jt,$t);let t=this.halfSize.x*Math.abs(e.normal.dot(Zt))+this.halfSize.y*Math.abs(e.normal.dot(Jt))+this.halfSize.z*Math.abs(e.normal.dot($t)),i=e.normal.dot(this.center)-e.constant;return Math.abs(i)<=t}intersectRay(e,t){return this.getSize(za),Xa.setFromCenterAndSize(Ne.set(0,0,0),za),Hn.setFromMatrix3(this.rotation),Hn.setPosition(this.center),Ha.copy(Hn).invert(),Va.copy(e).applyMatrix4(Ha),Va.intersectBox(Xa,t)?t.applyMatrix4(Hn):null}intersectsRay(e){return this.intersectRay(e,Ne)!==null}fromBox3(e){return e.getCenter(this.center),e.getSize(this.halfSize).multiplyScalar(.5),this.rotation.identity(),this}equals(e){return e.center.equals(this.center)&&e.halfSize.equals(this.halfSize)&&e.rotation.equals(this.rotation)}applyMatrix4(e){let t=e.elements,i=Ne.set(t[0],t[1],t[2]).length(),n=Ne.set(t[4],t[5],t[6]).length(),s=Ne.set(t[8],t[9],t[10]).length();e.determinant()<0&&(i=-i),ft.setFromMatrix4(e);let r=1/i,a=1/n,h=1/s;return ft.elements[0]*=r,ft.elements[1]*=r,ft.elements[2]*=r,ft.elements[3]*=a,ft.elements[4]*=a,ft.elements[5]*=a,ft.elements[6]*=h,ft.elements[7]*=h,ft.elements[8]*=h,this.rotation.multiply(ft),this.halfSize.x*=i,this.halfSize.y*=n,this.halfSize.z*=s,Ne.setFromMatrixPosition(e),this.center.add(Ne),this}},Mu=new Hi;import{Vector3 as Vi}from"three";var Pu=new Vi,Fu=new Vi,Lu=new Vi,_u=1e-10,xi=class l{constructor(e=new Vi(0,0,0),t=new Vi(0,1,0),i=1){this.start=e,this.end=t,this.radius=i}clone(){return new l(this.start.clone(),this.end.clone(),this.radius)}set(e,t,i){this.start.copy(e),this.end.copy(t),this.radius=i}copy(e){this.start.copy(e.start),this.end.copy(e.end),this.radius=e.radius}getCenter(e){return e.copy(this.end).add(this.start).multiplyScalar(.5)}translate(e){this.start.add(e),this.end.add(e)}checkAABBAxis(e,t,i,n,s,o,r,a,h){return(s-e<h||s-i<h)&&(e-o<h||i-o<h)&&(r-t<h||r-n<h)&&(t-a<h||n-a<h)}intersectsBox(e){return this.checkAABBAxis(this.start.x,this.start.y,this.end.x,this.end.y,e.min.x,e.max.x,e.min.y,e.max.y,this.radius)&&this.checkAABBAxis(this.start.x,this.start.z,this.end.x,this.end.z,e.min.x,e.max.x,e.min.z,e.max.z,this.radius)&&this.checkAABBAxis(this.start.y,this.start.z,this.end.y,this.end.z,e.min.y,e.max.y,e.min.z,e.max.z,this.radius)}lineLineMinimumPoints(e,t){let i=Pu.copy(e.end).sub(e.start),n=Fu.copy(t.end).sub(t.start),s=Lu.copy(t.start).sub(e.start),o=i.dot(n),r=i.dot(i),a=n.dot(n),h=n.dot(s),u=i.dot(s),c,f,m=r*a-o*o;if(Math.abs(m)<_u){let d=-h/a,A=(o-h)/a;Math.abs(d-.5)<Math.abs(A-.5)?(c=0,f=d):(c=1,f=A)}else c=(h*o+u*a)/m,f=(c*o-h)/a;f=Math.max(0,Math.min(1,f)),c=Math.max(0,Math.min(1,c));let y=i.multiplyScalar(c).add(e.start),p=n.multiplyScalar(f).add(t.start);return[y,p]}};function Ru(){let l=[151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180];for(let e=0;e<256;e++)l[256+e]=l[e];return l}var Ze=Ru();function uo(l){return l*l*l*(l*(l*6-15)+10)}function ei(l,e,t){return e+l*(t-e)}function Ut(l,e,t,i){let n=l&15,s=n<8?e:t,o=n<4?t:n==12||n==14?e:i;return((n&1)==0?s:-s)+((n&2)==0?o:-o)}var Vn=class{noise(e,t,i){let n=Math.floor(e),s=Math.floor(t),o=Math.floor(i),r=n&255,a=s&255,h=o&255;e-=n,t-=s,i-=o;let u=e-1,c=t-1,f=i-1,m=uo(e),y=uo(t),p=uo(i),d=Ze[r]+a,A=Ze[d]+h,x=Ze[d+1]+h,v=Ze[r+1]+a,g=Ze[v]+h,T=Ze[v+1]+h;return ei(p,ei(y,ei(m,Ut(Ze[A],e,t,i),Ut(Ze[g],u,t,i)),ei(m,Ut(Ze[x],e,c,i),Ut(Ze[T],u,c,i))),ei(y,ei(m,Ut(Ze[A+1],e,t,f),Ut(Ze[g+1],u,t,f)),ei(m,Ut(Ze[x+1],e,c,f),Ut(Ze[T+1],u,c,f))))}};import{Box3 as Ya,Vector3 as yi,Triangle as Cu,Plane as Iu,Line3 as Wa,Sphere as Du}from"three";var ji=new yi,Gi=new yi,At=new Iu,fo=new Wa,Ou=new Wa,jn=new Du,Yi=new xi,Gn=class l{constructor(e){this.triangles=[],this.box=e,this.subTrees=[]}addTriangle(e){return this.bounds||(this.bounds=new Ya),this.bounds.min.x=Math.min(this.bounds.min.x,e.a.x,e.b.x,e.c.x),this.bounds.min.y=Math.min(this.bounds.min.y,e.a.y,e.b.y,e.c.y),this.bounds.min.z=Math.min(this.bounds.min.z,e.a.z,e.b.z,e.c.z),this.bounds.max.x=Math.max(this.bounds.max.x,e.a.x,e.b.x,e.c.x),this.bounds.max.y=Math.max(this.bounds.max.y,e.a.y,e.b.y,e.c.y),this.bounds.max.z=Math.max(this.bounds.max.z,e.a.z,e.b.z,e.c.z),this.triangles.push(e),this}calcBox(){return this.box=this.bounds.clone(),this.box.min.x-=.01,this.box.min.y-=.01,this.box.min.z-=.01,this}split(e){if(!this.box)return;let t=[],i=Gi.copy(this.box.max).sub(this.box.min).multiplyScalar(.5);for(let s=0;s<2;s++)for(let o=0;o<2;o++)for(let r=0;r<2;r++){let a=new Ya,h=ji.set(s,o,r);a.min.copy(this.box.min).add(h.multiply(i)),a.max.copy(a.min).add(i),t.push(new l(a))}let n;for(;n=this.triangles.pop();)for(let s=0;s<t.length;s++)t[s].box.intersectsTriangle(n)&&t[s].triangles.push(n);for(let s=0;s<t.length;s++){let o=t[s].triangles.length;o>8&&e<16&&t[s].split(e+1),o!==0&&this.subTrees.push(t[s])}return this}build(){return this.calcBox(),this.split(0),this}getRayTriangles(e,t){for(let i=0;i<this.subTrees.length;i++){let n=this.subTrees[i];if(e.intersectsBox(n.box))if(n.triangles.length>0)for(let s=0;s<n.triangles.length;s++)t.indexOf(n.triangles[s])===-1&&t.push(n.triangles[s]);else n.getRayTriangles(e,t)}return t}triangleCapsuleIntersect(e,t){t.getPlane(At);let i=At.distanceToPoint(e.start)-e.radius,n=At.distanceToPoint(e.end)-e.radius;if(i>0&&n>0||i<-e.radius&&n<-e.radius)return!1;let s=Math.abs(i/(Math.abs(i)+Math.abs(n))),o=ji.copy(e.start).lerp(e.end,s);if(t.containsPoint(o))return{normal:At.normal.clone(),point:o.clone(),depth:Math.abs(Math.min(i,n))};let r=e.radius*e.radius,a=fo.set(e.start,e.end),h=[[t.a,t.b],[t.b,t.c],[t.c,t.a]];for(let u=0;u<h.length;u++){let c=Ou.set(h[u][0],h[u][1]),[f,m]=e.lineLineMinimumPoints(a,c);if(f.distanceToSquared(m)<r)return{normal:f.clone().sub(m).normalize(),point:m.clone(),depth:e.radius-f.distanceTo(m)}}return!1}triangleSphereIntersect(e,t){if(t.getPlane(At),!e.intersectsPlane(At))return!1;let i=Math.abs(At.distanceToSphere(e)),n=e.radius*e.radius-i*i,s=At.projectPoint(e.center,ji);if(t.containsPoint(e.center))return{normal:At.normal.clone(),point:s.clone(),depth:Math.abs(At.distanceToSphere(e))};let o=[[t.a,t.b],[t.b,t.c],[t.c,t.a]];for(let r=0;r<o.length;r++){fo.set(o[r][0],o[r][1]),fo.closestPointToPoint(s,!0,Gi);let a=Gi.distanceToSquared(e.center);if(a<n)return{normal:e.center.clone().sub(Gi).normalize(),point:Gi.clone(),depth:e.radius-Math.sqrt(a)}}return!1}getSphereTriangles(e,t){for(let i=0;i<this.subTrees.length;i++){let n=this.subTrees[i];if(e.intersectsBox(n.box))if(n.triangles.length>0)for(let s=0;s<n.triangles.length;s++)t.indexOf(n.triangles[s])===-1&&t.push(n.triangles[s]);else n.getSphereTriangles(e,t)}}getCapsuleTriangles(e,t){for(let i=0;i<this.subTrees.length;i++){let n=this.subTrees[i];if(e.intersectsBox(n.box))if(n.triangles.length>0)for(let s=0;s<n.triangles.length;s++)t.indexOf(n.triangles[s])===-1&&t.push(n.triangles[s]);else n.getCapsuleTriangles(e,t)}}sphereIntersect(e){jn.copy(e);let t=[],i,n=!1;this.getSphereTriangles(e,t);for(let s=0;s<t.length;s++)(i=this.triangleSphereIntersect(jn,t[s]))&&(n=!0,jn.center.add(i.normal.multiplyScalar(i.depth)));if(n){let s=jn.center.clone().sub(e.center),o=s.length();return{normal:s.normalize(),depth:o}}return!1}capsuleIntersect(e){Yi.copy(e);let t=[],i,n=!1;this.getCapsuleTriangles(Yi,t);for(let s=0;s<t.length;s++)(i=this.triangleCapsuleIntersect(Yi,t[s]))&&(n=!0,Yi.translate(i.normal.multiplyScalar(i.depth)));if(n){let s=Yi.getCenter(new yi).sub(e.getCenter(ji)),o=s.length();return{normal:s.normalize(),depth:o}}return!1}rayIntersect(e){if(e.direction.length()===0)return;let t=[],i,n,s=1e100;this.getRayTriangles(e,t);for(let o=0;o<t.length;o++){let r=e.intersectTriangle(t[o].a,t[o].b,t[o].c,!0,ji);if(r){let a=r.sub(e.origin).length();s>a&&(n=r.clone().add(e.origin),s=a,i=t[o])}}return s<1e100?{distance:s,triangle:i,position:n}:!1}fromGraphNode(e){return e.updateWorldMatrix(!0,!0),e.traverse(t=>{if(t.isMesh===!0){let i,n=!1;t.geometry.index!==null?(n=!0,i=t.geometry.toNonIndexed()):i=t.geometry;let s=i.getAttribute("position");for(let o=0;o<s.count;o+=3){let r=new yi().fromBufferAttribute(s,o),a=new yi().fromBufferAttribute(s,o+1),h=new yi().fromBufferAttribute(s,o+2);r.applyMatrix4(t.matrixWorld),a.applyMatrix4(t.matrixWorld),h.applyMatrix4(t.matrixWorld),this.addTriangle(new Cu(r,a,h))}n&&i.dispose()}}),this.build(),this}};import{Color as Bt,MathUtils as Nu}from"three";var Wn=class{constructor(e,t=32){this.isLut=!0,this.lut=[],this.map=[],this.n=0,this.minV=0,this.maxV=1,this.setColorMap(e,t)}set(e){return e.isLut===!0&&this.copy(e),this}setMin(e){return this.minV=e,this}setMax(e){return this.maxV=e,this}setColorMap(e,t=32){this.map=Yn[e]||Yn.rainbow,this.n=t;let i=1/this.n,n=new Bt,s=new Bt;this.lut.length=0,this.lut.push(new Bt(this.map[0][1]));for(let o=1;o<t;o++){let r=o*i;for(let a=0;a<this.map.length-1;a++)if(r>this.map[a][0]&&r<=this.map[a+1][0]){let h=this.map[a][0],u=this.map[a+1][0];n.setHex(this.map[a][1],"srgb-linear"),s.setHex(this.map[a+1][1],"srgb-linear");let c=new Bt().lerpColors(n,s,(r-h)/(u-h));this.lut.push(c)}}return this.lut.push(new Bt(this.map[this.map.length-1][1])),this}copy(e){return this.lut=e.lut,this.map=e.map,this.n=e.n,this.minV=e.minV,this.maxV=e.maxV,this}getColor(e){e=Nu.clamp(e,this.minV,this.maxV),e=(e-this.minV)/(this.maxV-this.minV);let t=Math.round(e*this.n);return this.lut[t]}addColorMap(e,t){return Yn[e]=t,this}createCanvas(){let e=document.createElement("canvas");return e.width=1,e.height=this.n,this.updateCanvas(e),e}updateCanvas(e){let t=e.getContext("2d",{alpha:!1}),i=t.getImageData(0,0,1,this.n),n=i.data,s=0,o=1/this.n,r=new Bt,a=new Bt,h=new Bt;for(let u=1;u>=0;u-=o)for(let c=this.map.length-1;c>=0;c--)if(u<this.map[c][0]&&u>=this.map[c-1][0]){let f=this.map[c-1][0],m=this.map[c][0];r.setHex(this.map[c-1][1],"srgb-linear"),a.setHex(this.map[c][1],"srgb-linear"),h.lerpColors(r,a,(u-f)/(m-f)),n[s*4]=Math.round(h.r*255),n[s*4+1]=Math.round(h.g*255),n[s*4+2]=Math.round(h.b*255),n[s*4+3]=255,s+=1}return t.putImageData(i,0,0),e}},Yn={rainbow:[[0,255],[.2,65535],[.5,65280],[.8,16776960],[1,16711680]],cooltowarm:[[0,3952322],[.2,10206463],[.5,14474460],[.8,16163717],[1,11797542]],blackbody:[[0,0],[.2,7864320],[.5,15086080],[.8,16776960],[1,16777215]],grayscale:[[0,0],[.2,4210752],[.5,8355712],[.8,12566463],[1,16777215]]};var Uu=Object.defineProperty,Bu=(l,e,t)=>e in l?Uu(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,zu=(l,e,t)=>(Bu(l,typeof e!="symbol"?e+"":e,t),t),je=class{constructor(){zu(this,"_listeners")}addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){if(this._listeners===void 0)return!1;let i=this._listeners;return i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){if(this._listeners===void 0)return;let n=this._listeners[e];if(n!==void 0){let s=n.indexOf(t);s!==-1&&n.splice(s,1)}}dispatchEvent(e){if(this._listeners===void 0)return;let i=this._listeners[e.type];if(i!==void 0){e.target=this;let n=i.slice(0);for(let s=0,o=n.length;s<o;s++)n[s].call(this,e);e.target=null}}};import{Vector3 as Qn,Spherical as Hu,MathUtils as Ai}from"three";var ku=Object.defineProperty,Xu=(l,e,t)=>e in l?ku(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,ue=(l,e,t)=>(Xu(l,typeof e!="symbol"?e+"":e,t),t),Qa=new Qn,Kn=class extends je{constructor(e,t){super(),ue(this,"object"),ue(this,"domElement"),ue(this,"enabled",!0),ue(this,"movementSpeed",1),ue(this,"lookSpeed",.005),ue(this,"lookVertical",!0),ue(this,"autoForward",!1),ue(this,"activeLook",!0),ue(this,"heightSpeed",!1),ue(this,"heightCoef",1),ue(this,"heightMin",0),ue(this,"heightMax",1),ue(this,"constrainVertical",!1),ue(this,"verticalMin",0),ue(this,"verticalMax",Math.PI),ue(this,"mouseDragOn",!1),ue(this,"autoSpeedFactor",0),ue(this,"mouseX",0),ue(this,"mouseY",0),ue(this,"moveForward",!1),ue(this,"moveBackward",!1),ue(this,"moveLeft",!1),ue(this,"moveRight",!1),ue(this,"moveUp",!1),ue(this,"moveDown",!1),ue(this,"viewHalfX",0),ue(this,"viewHalfY",0),ue(this,"lat",0),ue(this,"lon",0),ue(this,"lookDirection",new Qn),ue(this,"spherical",new Hu),ue(this,"target",new Qn),ue(this,"connect",i=>{i.setAttribute("tabindex","-1"),i.style.touchAction="none",i.addEventListener("contextmenu",this.contextmenu),i.addEventListener("mousemove",this.onMouseMove),i.addEventListener("mousedown",this.onMouseDown),i.addEventListener("mouseup",this.onMouseUp),this.domElement=i,window.addEventListener("keydown",this.onKeyDown),window.addEventListener("keyup",this.onKeyUp),this.handleResize()}),ue(this,"dispose",()=>{var i,n,s,o;(i=this.domElement)==null||i.removeEventListener("contextmenu",this.contextmenu),(n=this.domElement)==null||n.removeEventListener("mousedown",this.onMouseDown),(s=this.domElement)==null||s.removeEventListener("mousemove",this.onMouseMove),(o=this.domElement)==null||o.removeEventListener("mouseup",this.onMouseUp),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("keyup",this.onKeyUp)}),ue(this,"handleResize",()=>{this.domElement&&(this.viewHalfX=this.domElement.offsetWidth/2,this.viewHalfY=this.domElement.offsetHeight/2)}),ue(this,"onMouseDown",i=>{var n;if((n=this.domElement)==null||n.focus(),this.activeLook)switch(i.button){case 0:this.moveForward=!0;break;case 2:this.moveBackward=!0;break}this.mouseDragOn=!0}),ue(this,"onMouseUp",i=>{if(this.activeLook)switch(i.button){case 0:this.moveForward=!1;break;case 2:this.moveBackward=!1;break}this.mouseDragOn=!1}),ue(this,"onMouseMove",i=>{this.domElement&&(this.mouseX=i.pageX-this.domElement.offsetLeft-this.viewHalfX,this.mouseY=i.pageY-this.domElement.offsetTop-this.viewHalfY)}),ue(this,"onKeyDown",i=>{switch(i.code){case"ArrowUp":case"KeyW":this.moveForward=!0;break;case"ArrowLeft":case"KeyA":this.moveLeft=!0;break;case"ArrowDown":case"KeyS":this.moveBackward=!0;break;case"ArrowRight":case"KeyD":this.moveRight=!0;break;case"KeyR":this.moveUp=!0;break;case"KeyF":this.moveDown=!0;break}}),ue(this,"onKeyUp",i=>{switch(i.code){case"ArrowUp":case"KeyW":this.moveForward=!1;break;case"ArrowLeft":case"KeyA":this.moveLeft=!1;break;case"ArrowDown":case"KeyS":this.moveBackward=!1;break;case"ArrowRight":case"KeyD":this.moveRight=!1;break;case"KeyR":this.moveUp=!1;break;case"KeyF":this.moveDown=!1;break}}),ue(this,"lookAt",(i,n,s)=>(i instanceof Qn?this.target.copy(i):n&&s&&this.target.set(i,n,s),this.object.lookAt(this.target),this.setOrientation(),this)),ue(this,"update",i=>{if(!this.enabled)return;if(this.heightSpeed){let c=Ai.clamp(this.object.position.y,this.heightMin,this.heightMax)-this.heightMin;this.autoSpeedFactor=i*(c*this.heightCoef)}else this.autoSpeedFactor=0;let n=i*this.movementSpeed;(this.moveForward||this.autoForward&&!this.moveBackward)&&this.object.translateZ(-(n+this.autoSpeedFactor)),this.moveBackward&&this.object.translateZ(n),this.moveLeft&&this.object.translateX(-n),this.moveRight&&this.object.translateX(n),this.moveUp&&this.object.translateY(n),this.moveDown&&this.object.translateY(-n);let s=i*this.lookSpeed;this.activeLook||(s=0);let o=1;this.constrainVertical&&(o=Math.PI/(this.verticalMax-this.verticalMin)),this.lon-=this.mouseX*s,this.lookVertical&&(this.lat-=this.mouseY*s*o),this.lat=Math.max(-85,Math.min(85,this.lat));let r=Ai.degToRad(90-this.lat),a=Ai.degToRad(this.lon);this.constrainVertical&&(r=Ai.mapLinear(r,0,Math.PI,this.verticalMin,this.verticalMax));let h=this.object.position;Qa.setFromSphericalCoords(1,r,a).add(h),this.object.lookAt(Qa)}),ue(this,"contextmenu",i=>i.preventDefault()),ue(this,"setOrientation",()=>{this.lookDirection.set(0,0,-1).applyQuaternion(this.object.quaternion),this.spherical.setFromVector3(this.lookDirection),this.lat=90-Ai.radToDeg(this.spherical.phi),this.lon=Ai.radToDeg(this.spherical.theta)}),this.object=e,this.domElement=t,this.setOrientation(),t&&this.connect(t)}};import{Object3D as go,Raycaster as Gu,Vector3 as de,Quaternion as Ge,Euler as Yu,Matrix4 as Ka,MeshBasicMaterial as qa,DoubleSide as Za,LineBasicMaterial as Wu,CylinderGeometry as dt,BoxGeometry as ti,BufferGeometry as po,Float32BufferAttribute as mo,Mesh as he,Line as be,OctahedronGeometry as ii,PlaneGeometry as ni,TorusGeometry as qn,SphereGeometry as Qu,Color as Zn}from"three";var Vu=Object.defineProperty,ju=(l,e,t)=>e in l?Vu(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,k=(l,e,t)=>(ju(l,typeof e!="symbol"?e+"":e,t),t),Jn=class extends go{constructor(e,t){super(),k(this,"isTransformControls",!0),k(this,"visible",!1),k(this,"domElement"),k(this,"raycaster",new Gu),k(this,"gizmo"),k(this,"plane"),k(this,"tempVector",new de),k(this,"tempVector2",new de),k(this,"tempQuaternion",new Ge),k(this,"unit",{X:new de(1,0,0),Y:new de(0,1,0),Z:new de(0,0,1)}),k(this,"pointStart",new de),k(this,"pointEnd",new de),k(this,"offset",new de),k(this,"rotationAxis",new de),k(this,"startNorm",new de),k(this,"endNorm",new de),k(this,"rotationAngle",0),k(this,"cameraPosition",new de),k(this,"cameraQuaternion",new Ge),k(this,"cameraScale",new de),k(this,"parentPosition",new de),k(this,"parentQuaternion",new Ge),k(this,"parentQuaternionInv",new Ge),k(this,"parentScale",new de),k(this,"worldPositionStart",new de),k(this,"worldQuaternionStart",new Ge),k(this,"worldScaleStart",new de),k(this,"worldPosition",new de),k(this,"worldQuaternion",new Ge),k(this,"worldQuaternionInv",new Ge),k(this,"worldScale",new de),k(this,"eye",new de),k(this,"positionStart",new de),k(this,"quaternionStart",new Ge),k(this,"scaleStart",new de),k(this,"camera"),k(this,"object"),k(this,"enabled",!0),k(this,"axis",null),k(this,"mode","translate"),k(this,"translationSnap",null),k(this,"rotationSnap",null),k(this,"scaleSnap",null),k(this,"space","world"),k(this,"size",1),k(this,"dragging",!1),k(this,"showX",!0),k(this,"showY",!0),k(this,"showZ",!0),k(this,"changeEvent",{type:"change"}),k(this,"mouseDownEvent",{type:"mouseDown",mode:this.mode}),k(this,"mouseUpEvent",{type:"mouseUp",mode:this.mode}),k(this,"objectChangeEvent",{type:"objectChange"}),k(this,"intersectObjectWithRay",(n,s,o)=>{let r=s.intersectObject(n,!0);for(let a=0;a<r.length;a++)if(r[a].object.visible||o)return r[a];return!1}),k(this,"attach",n=>(this.object=n,this.visible=!0,this)),k(this,"detach",()=>(this.object=void 0,this.visible=!1,this.axis=null,this)),k(this,"reset",()=>this.enabled?(this.dragging&&this.object!==void 0&&(this.object.position.copy(this.positionStart),this.object.quaternion.copy(this.quaternionStart),this.object.scale.copy(this.scaleStart),this.dispatchEvent(this.changeEvent),this.dispatchEvent(this.objectChangeEvent),this.pointStart.copy(this.pointEnd)),this):this),k(this,"updateMatrixWorld",()=>{this.object!==void 0&&(this.object.updateMatrixWorld(),this.object.parent===null?console.error("TransformControls: The attached 3D object must be a part of the scene graph."):this.object.parent.matrixWorld.decompose(this.parentPosition,this.parentQuaternion,this.parentScale),this.object.matrixWorld.decompose(this.worldPosition,this.worldQuaternion,this.worldScale),this.parentQuaternionInv.copy(this.parentQuaternion).invert(),this.worldQuaternionInv.copy(this.worldQuaternion).invert()),this.camera.updateMatrixWorld(),this.camera.matrixWorld.decompose(this.cameraPosition,this.cameraQuaternion,this.cameraScale),this.eye.copy(this.cameraPosition).sub(this.worldPosition).normalize(),super.updateMatrixWorld()}),k(this,"pointerHover",n=>{if(this.object===void 0||this.dragging===!0)return;this.raycaster.setFromCamera(n,this.camera);let s=this.intersectObjectWithRay(this.gizmo.picker[this.mode],this.raycaster);s?this.axis=s.object.name:this.axis=null}),k(this,"pointerDown",n=>{if(!(this.object===void 0||this.dragging===!0||n.button!==0)&&this.axis!==null){this.raycaster.setFromCamera(n,this.camera);let s=this.intersectObjectWithRay(this.plane,this.raycaster,!0);if(s){let o=this.space;if(this.mode==="scale"?o="local":(this.axis==="E"||this.axis==="XYZE"||this.axis==="XYZ")&&(o="world"),o==="local"&&this.mode==="rotate"){let r=this.rotationSnap;this.axis==="X"&&r&&(this.object.rotation.x=Math.round(this.object.rotation.x/r)*r),this.axis==="Y"&&r&&(this.object.rotation.y=Math.round(this.object.rotation.y/r)*r),this.axis==="Z"&&r&&(this.object.rotation.z=Math.round(this.object.rotation.z/r)*r)}this.object.updateMatrixWorld(),this.object.parent&&this.object.parent.updateMatrixWorld(),this.positionStart.copy(this.object.position),this.quaternionStart.copy(this.object.quaternion),this.scaleStart.copy(this.object.scale),this.object.matrixWorld.decompose(this.worldPositionStart,this.worldQuaternionStart,this.worldScaleStart),this.pointStart.copy(s.point).sub(this.worldPositionStart)}this.dragging=!0,this.mouseDownEvent.mode=this.mode,this.dispatchEvent(this.mouseDownEvent)}}),k(this,"pointerMove",n=>{let s=this.axis,o=this.mode,r=this.object,a=this.space;if(o==="scale"?a="local":(s==="E"||s==="XYZE"||s==="XYZ")&&(a="world"),r===void 0||s===null||this.dragging===!1||n.button!==-1)return;this.raycaster.setFromCamera(n,this.camera);let h=this.intersectObjectWithRay(this.plane,this.raycaster,!0);if(h){if(this.pointEnd.copy(h.point).sub(this.worldPositionStart),o==="translate")this.offset.copy(this.pointEnd).sub(this.pointStart),a==="local"&&s!=="XYZ"&&this.offset.applyQuaternion(this.worldQuaternionInv),s.indexOf("X")===-1&&(this.offset.x=0),s.indexOf("Y")===-1&&(this.offset.y=0),s.indexOf("Z")===-1&&(this.offset.z=0),a==="local"&&s!=="XYZ"?this.offset.applyQuaternion(this.quaternionStart).divide(this.parentScale):this.offset.applyQuaternion(this.parentQuaternionInv).divide(this.parentScale),r.position.copy(this.offset).add(this.positionStart),this.translationSnap&&(a==="local"&&(r.position.applyQuaternion(this.tempQuaternion.copy(this.quaternionStart).invert()),s.search("X")!==-1&&(r.position.x=Math.round(r.position.x/this.translationSnap)*this.translationSnap),s.search("Y")!==-1&&(r.position.y=Math.round(r.position.y/this.translationSnap)*this.translationSnap),s.search("Z")!==-1&&(r.position.z=Math.round(r.position.z/this.translationSnap)*this.translationSnap),r.position.applyQuaternion(this.quaternionStart)),a==="world"&&(r.parent&&r.position.add(this.tempVector.setFromMatrixPosition(r.parent.matrixWorld)),s.search("X")!==-1&&(r.position.x=Math.round(r.position.x/this.translationSnap)*this.translationSnap),s.search("Y")!==-1&&(r.position.y=Math.round(r.position.y/this.translationSnap)*this.translationSnap),s.search("Z")!==-1&&(r.position.z=Math.round(r.position.z/this.translationSnap)*this.translationSnap),r.parent&&r.position.sub(this.tempVector.setFromMatrixPosition(r.parent.matrixWorld))));else if(o==="scale"){if(s.search("XYZ")!==-1){let u=this.pointEnd.length()/this.pointStart.length();this.pointEnd.dot(this.pointStart)<0&&(u*=-1),this.tempVector2.set(u,u,u)}else this.tempVector.copy(this.pointStart),this.tempVector2.copy(this.pointEnd),this.tempVector.applyQuaternion(this.worldQuaternionInv),this.tempVector2.applyQuaternion(this.worldQuaternionInv),this.tempVector2.divide(this.tempVector),s.search("X")===-1&&(this.tempVector2.x=1),s.search("Y")===-1&&(this.tempVector2.y=1),s.search("Z")===-1&&(this.tempVector2.z=1);r.scale.copy(this.scaleStart).multiply(this.tempVector2),this.scaleSnap&&this.object&&(s.search("X")!==-1&&(this.object.scale.x=Math.round(r.scale.x/this.scaleSnap)*this.scaleSnap||this.scaleSnap),s.search("Y")!==-1&&(r.scale.y=Math.round(r.scale.y/this.scaleSnap)*this.scaleSnap||this.scaleSnap),s.search("Z")!==-1&&(r.scale.z=Math.round(r.scale.z/this.scaleSnap)*this.scaleSnap||this.scaleSnap))}else if(o==="rotate"){this.offset.copy(this.pointEnd).sub(this.pointStart);let u=20/this.worldPosition.distanceTo(this.tempVector.setFromMatrixPosition(this.camera.matrixWorld));s==="E"?(this.rotationAxis.copy(this.eye),this.rotationAngle=this.pointEnd.angleTo(this.pointStart),this.startNorm.copy(this.pointStart).normalize(),this.endNorm.copy(this.pointEnd).normalize(),this.rotationAngle*=this.endNorm.cross(this.startNorm).dot(this.eye)<0?1:-1):s==="XYZE"?(this.rotationAxis.copy(this.offset).cross(this.eye).normalize(),this.rotationAngle=this.offset.dot(this.tempVector.copy(this.rotationAxis).cross(this.eye))*u):(s==="X"||s==="Y"||s==="Z")&&(this.rotationAxis.copy(this.unit[s]),this.tempVector.copy(this.unit[s]),a==="local"&&this.tempVector.applyQuaternion(this.worldQuaternion),this.rotationAngle=this.offset.dot(this.tempVector.cross(this.eye).normalize())*u),this.rotationSnap&&(this.rotationAngle=Math.round(this.rotationAngle/this.rotationSnap)*this.rotationSnap),a==="local"&&s!=="E"&&s!=="XYZE"?(r.quaternion.copy(this.quaternionStart),r.quaternion.multiply(this.tempQuaternion.setFromAxisAngle(this.rotationAxis,this.rotationAngle)).normalize()):(this.rotationAxis.applyQuaternion(this.parentQuaternionInv),r.quaternion.copy(this.tempQuaternion.setFromAxisAngle(this.rotationAxis,this.rotationAngle)),r.quaternion.multiply(this.quaternionStart).normalize())}this.dispatchEvent(this.changeEvent),this.dispatchEvent(this.objectChangeEvent)}}),k(this,"pointerUp",n=>{n.button===0&&(this.dragging&&this.axis!==null&&(this.mouseUpEvent.mode=this.mode,this.dispatchEvent(this.mouseUpEvent)),this.dragging=!1,this.axis=null)}),k(this,"getPointer",n=>{var s;if(this.domElement&&((s=this.domElement.ownerDocument)!=null&&s.pointerLockElement))return{x:0,y:0,button:n.button};{let o=n.changedTouches?n.changedTouches[0]:n,r=this.domElement.getBoundingClientRect();return{x:(o.clientX-r.left)/r.width*2-1,y:-(o.clientY-r.top)/r.height*2+1,button:n.button}}}),k(this,"onPointerHover",n=>{if(this.enabled)switch(n.pointerType){case"mouse":case"pen":this.pointerHover(this.getPointer(n));break}}),k(this,"onPointerDown",n=>{!this.enabled||!this.domElement||(this.domElement.style.touchAction="none",this.domElement.ownerDocument.addEventListener("pointermove",this.onPointerMove),this.pointerHover(this.getPointer(n)),this.pointerDown(this.getPointer(n)))}),k(this,"onPointerMove",n=>{this.enabled&&this.pointerMove(this.getPointer(n))}),k(this,"onPointerUp",n=>{!this.enabled||!this.domElement||(this.domElement.style.touchAction="",this.domElement.ownerDocument.removeEventListener("pointermove",this.onPointerMove),this.pointerUp(this.getPointer(n)))}),k(this,"getMode",()=>this.mode),k(this,"setMode",n=>{this.mode=n}),k(this,"setTranslationSnap",n=>{this.translationSnap=n}),k(this,"setRotationSnap",n=>{this.rotationSnap=n}),k(this,"setScaleSnap",n=>{this.scaleSnap=n}),k(this,"setSize",n=>{this.size=n}),k(this,"setSpace",n=>{this.space=n}),k(this,"update",()=>{console.warn("THREE.TransformControls: update function has no more functionality and therefore has been deprecated.")}),k(this,"connect",n=>{n===document&&console.error('THREE.OrbitControls: "document" should not be used as the target "domElement". Please use "renderer.domElement" instead.'),this.domElement=n,this.domElement.addEventListener("pointerdown",this.onPointerDown),this.domElement.addEventListener("pointermove",this.onPointerHover),this.domElement.ownerDocument.addEventListener("pointerup",this.onPointerUp)}),k(this,"dispose",()=>{var n,s,o,r,a,h;(n=this.domElement)==null||n.removeEventListener("pointerdown",this.onPointerDown),(s=this.domElement)==null||s.removeEventListener("pointermove",this.onPointerHover),(r=(o=this.domElement)==null?void 0:o.ownerDocument)==null||r.removeEventListener("pointermove",this.onPointerMove),(h=(a=this.domElement)==null?void 0:a.ownerDocument)==null||h.removeEventListener("pointerup",this.onPointerUp),this.traverse(u=>{let c=u;c.geometry&&c.geometry.dispose(),c.material&&c.material.dispose()})}),this.domElement=t,this.camera=e,this.gizmo=new $n,this.add(this.gizmo),this.plane=new es,this.add(this.plane);let i=(n,s)=>{let o=s;Object.defineProperty(this,n,{get:function(){return o!==void 0?o:s},set:function(r){o!==r&&(o=r,this.plane[n]=r,this.gizmo[n]=r,this.dispatchEvent({type:n+"-changed",value:r}),this.dispatchEvent(this.changeEvent))}}),this[n]=s,this.plane[n]=s,this.gizmo[n]=s};i("camera",this.camera),i("object",this.object),i("enabled",this.enabled),i("axis",this.axis),i("mode",this.mode),i("translationSnap",this.translationSnap),i("rotationSnap",this.rotationSnap),i("scaleSnap",this.scaleSnap),i("space",this.space),i("size",this.size),i("dragging",this.dragging),i("showX",this.showX),i("showY",this.showY),i("showZ",this.showZ),i("worldPosition",this.worldPosition),i("worldPositionStart",this.worldPositionStart),i("worldQuaternion",this.worldQuaternion),i("worldQuaternionStart",this.worldQuaternionStart),i("cameraPosition",this.cameraPosition),i("cameraQuaternion",this.cameraQuaternion),i("pointStart",this.pointStart),i("pointEnd",this.pointEnd),i("rotationAxis",this.rotationAxis),i("rotationAngle",this.rotationAngle),i("eye",this.eye),t!==void 0&&this.connect(t)}},$n=class extends go{constructor(){super(),k(this,"isTransformControlsGizmo",!0),k(this,"type","TransformControlsGizmo"),k(this,"tempVector",new de(0,0,0)),k(this,"tempEuler",new Yu),k(this,"alignVector",new de(0,1,0)),k(this,"zeroVector",new de(0,0,0)),k(this,"lookAtMatrix",new Ka),k(this,"tempQuaternion",new Ge),k(this,"tempQuaternion2",new Ge),k(this,"identityQuaternion",new Ge),k(this,"unitX",new de(1,0,0)),k(this,"unitY",new de(0,1,0)),k(this,"unitZ",new de(0,0,1)),k(this,"gizmo"),k(this,"picker"),k(this,"helper"),k(this,"rotationAxis",new de),k(this,"cameraPosition",new de),k(this,"worldPositionStart",new de),k(this,"worldQuaternionStart",new Ge),k(this,"worldPosition",new de),k(this,"worldQuaternion",new Ge),k(this,"eye",new de),k(this,"camera",null),k(this,"enabled",!0),k(this,"axis",null),k(this,"mode","translate"),k(this,"space","world"),k(this,"size",1),k(this,"dragging",!1),k(this,"showX",!0),k(this,"showY",!0),k(this,"showZ",!0),k(this,"updateMatrixWorld",()=>{let Q=this.space;this.mode==="scale"&&(Q="local");let Z=Q==="local"?this.worldQuaternion:this.identityQuaternion;this.gizmo.translate.visible=this.mode==="translate",this.gizmo.rotate.visible=this.mode==="rotate",this.gizmo.scale.visible=this.mode==="scale",this.helper.translate.visible=this.mode==="translate",this.helper.rotate.visible=this.mode==="rotate",this.helper.scale.visible=this.mode==="scale";let te=[];te=te.concat(this.picker[this.mode].children),te=te.concat(this.gizmo[this.mode].children),te=te.concat(this.helper[this.mode].children);for(let ie=0;ie<te.length;ie++){let D=te[ie];D.visible=!0,D.rotation.set(0,0,0),D.position.copy(this.worldPosition);let N;if(this.camera.isOrthographicCamera?N=(this.camera.top-this.camera.bottom)/this.camera.zoom:N=this.worldPosition.distanceTo(this.cameraPosition)*Math.min(1.9*Math.tan(Math.PI*this.camera.fov/360)/this.camera.zoom,7),D.scale.set(1,1,1).multiplyScalar(N*this.size/7),D.tag==="helper"){D.visible=!1,D.name==="AXIS"?(D.position.copy(this.worldPositionStart),D.visible=!!this.axis,this.axis==="X"&&(this.tempQuaternion.setFromEuler(this.tempEuler.set(0,0,0)),D.quaternion.copy(Z).multiply(this.tempQuaternion),Math.abs(this.alignVector.copy(this.unitX).applyQuaternion(Z).dot(this.eye))>.9&&(D.visible=!1)),this.axis==="Y"&&(this.tempQuaternion.setFromEuler(this.tempEuler.set(0,0,Math.PI/2)),D.quaternion.copy(Z).multiply(this.tempQuaternion),Math.abs(this.alignVector.copy(this.unitY).applyQuaternion(Z).dot(this.eye))>.9&&(D.visible=!1)),this.axis==="Z"&&(this.tempQuaternion.setFromEuler(this.tempEuler.set(0,Math.PI/2,0)),D.quaternion.copy(Z).multiply(this.tempQuaternion),Math.abs(this.alignVector.copy(this.unitZ).applyQuaternion(Z).dot(this.eye))>.9&&(D.visible=!1)),this.axis==="XYZE"&&(this.tempQuaternion.setFromEuler(this.tempEuler.set(0,Math.PI/2,0)),this.alignVector.copy(this.rotationAxis),D.quaternion.setFromRotationMatrix(this.lookAtMatrix.lookAt(this.zeroVector,this.alignVector,this.unitY)),D.quaternion.multiply(this.tempQuaternion),D.visible=this.dragging),this.axis==="E"&&(D.visible=!1)):D.name==="START"?(D.position.copy(this.worldPositionStart),D.visible=this.dragging):D.name==="END"?(D.position.copy(this.worldPosition),D.visible=this.dragging):D.name==="DELTA"?(D.position.copy(this.worldPositionStart),D.quaternion.copy(this.worldQuaternionStart),this.tempVector.set(1e-10,1e-10,1e-10).add(this.worldPositionStart).sub(this.worldPosition).multiplyScalar(-1),this.tempVector.applyQuaternion(this.worldQuaternionStart.clone().invert()),D.scale.copy(this.tempVector),D.visible=this.dragging):(D.quaternion.copy(Z),this.dragging?D.position.copy(this.worldPositionStart):D.position.copy(this.worldPosition),this.axis&&(D.visible=this.axis.search(D.name)!==-1));continue}D.quaternion.copy(Z),this.mode==="translate"||this.mode==="scale"?((D.name==="X"||D.name==="XYZX")&&Math.abs(this.alignVector.copy(this.unitX).applyQuaternion(Z).dot(this.eye))>.99&&(D.scale.set(1e-10,1e-10,1e-10),D.visible=!1),(D.name==="Y"||D.name==="XYZY")&&Math.abs(this.alignVector.copy(this.unitY).applyQuaternion(Z).dot(this.eye))>.99&&(D.scale.set(1e-10,1e-10,1e-10),D.visible=!1),(D.name==="Z"||D.name==="XYZZ")&&Math.abs(this.alignVector.copy(this.unitZ).applyQuaternion(Z).dot(this.eye))>.99&&(D.scale.set(1e-10,1e-10,1e-10),D.visible=!1),D.name==="XY"&&Math.abs(this.alignVector.copy(this.unitZ).applyQuaternion(Z).dot(this.eye))<.2&&(D.scale.set(1e-10,1e-10,1e-10),D.visible=!1),D.name==="YZ"&&Math.abs(this.alignVector.copy(this.unitX).applyQuaternion(Z).dot(this.eye))<.2&&(D.scale.set(1e-10,1e-10,1e-10),D.visible=!1),D.name==="XZ"&&Math.abs(this.alignVector.copy(this.unitY).applyQuaternion(Z).dot(this.eye))<.2&&(D.scale.set(1e-10,1e-10,1e-10),D.visible=!1),D.name.search("X")!==-1&&(this.alignVector.copy(this.unitX).applyQuaternion(Z).dot(this.eye)<0?D.tag==="fwd"?D.visible=!1:D.scale.x*=-1:D.tag==="bwd"&&(D.visible=!1)),D.name.search("Y")!==-1&&(this.alignVector.copy(this.unitY).applyQuaternion(Z).dot(this.eye)<0?D.tag==="fwd"?D.visible=!1:D.scale.y*=-1:D.tag==="bwd"&&(D.visible=!1)),D.name.search("Z")!==-1&&(this.alignVector.copy(this.unitZ).applyQuaternion(Z).dot(this.eye)<0?D.tag==="fwd"?D.visible=!1:D.scale.z*=-1:D.tag==="bwd"&&(D.visible=!1))):this.mode==="rotate"&&(this.tempQuaternion2.copy(Z),this.alignVector.copy(this.eye).applyQuaternion(this.tempQuaternion.copy(Z).invert()),D.name.search("E")!==-1&&D.quaternion.setFromRotationMatrix(this.lookAtMatrix.lookAt(this.eye,this.zeroVector,this.unitY)),D.name==="X"&&(this.tempQuaternion.setFromAxisAngle(this.unitX,Math.atan2(-this.alignVector.y,this.alignVector.z)),this.tempQuaternion.multiplyQuaternions(this.tempQuaternion2,this.tempQuaternion),D.quaternion.copy(this.tempQuaternion)),D.name==="Y"&&(this.tempQuaternion.setFromAxisAngle(this.unitY,Math.atan2(this.alignVector.x,this.alignVector.z)),this.tempQuaternion.multiplyQuaternions(this.tempQuaternion2,this.tempQuaternion),D.quaternion.copy(this.tempQuaternion)),D.name==="Z"&&(this.tempQuaternion.setFromAxisAngle(this.unitZ,Math.atan2(this.alignVector.y,this.alignVector.x)),this.tempQuaternion.multiplyQuaternions(this.tempQuaternion2,this.tempQuaternion),D.quaternion.copy(this.tempQuaternion))),D.visible=D.visible&&(D.name.indexOf("X")===-1||this.showX),D.visible=D.visible&&(D.name.indexOf("Y")===-1||this.showY),D.visible=D.visible&&(D.name.indexOf("Z")===-1||this.showZ),D.visible=D.visible&&(D.name.indexOf("E")===-1||this.showX&&this.showY&&this.showZ),D.material.tempOpacity=D.material.tempOpacity||D.material.opacity,D.material.tempColor=D.material.tempColor||D.material.color.clone(),D.material.color.copy(D.material.tempColor),D.material.opacity=D.material.tempOpacity,this.enabled?this.axis&&(D.name===this.axis?(D.material.opacity=1,D.material.color.lerp(new Zn(1,1,1),.5)):this.axis.split("").some(function(_){return D.name===_})?(D.material.opacity=1,D.material.color.lerp(new Zn(1,1,1),.5)):(D.material.opacity*=.25,D.material.color.lerp(new Zn(1,1,1),.5))):(D.material.opacity*=.5,D.material.color.lerp(new Zn(1,1,1),.5))}super.updateMatrixWorld()});let e=new qa({depthTest:!1,depthWrite:!1,transparent:!0,side:Za,fog:!1,toneMapped:!1}),t=new Wu({depthTest:!1,depthWrite:!1,transparent:!0,linewidth:1,fog:!1,toneMapped:!1}),i=e.clone();i.opacity=.15;let n=e.clone();n.opacity=.33;let s=e.clone();s.color.set(16711680);let o=e.clone();o.color.set(65280);let r=e.clone();r.color.set(255);let a=e.clone();a.opacity=.25;let h=a.clone();h.color.set(16776960);let u=a.clone();u.color.set(65535);let c=a.clone();c.color.set(16711935),e.clone().color.set(16776960);let m=t.clone();m.color.set(16711680);let y=t.clone();y.color.set(65280);let p=t.clone();p.color.set(255);let d=t.clone();d.color.set(65535);let A=t.clone();A.color.set(16711935);let x=t.clone();x.color.set(16776960);let v=t.clone();v.color.set(7895160);let g=x.clone();g.opacity=.25;let T=new dt(0,.05,.2,12,1,!1),S=new ti(.125,.125,.125),F=new po;F.setAttribute("position",new mo([0,0,0,1,0,0],3));let w=(Q,Z)=>{let te=new po,ie=[];for(let D=0;D<=64*Z;++D)ie.push(0,Math.cos(D/32*Math.PI)*Q,Math.sin(D/32*Math.PI)*Q);return te.setAttribute("position",new mo(ie,3)),te},P=()=>{let Q=new po;return Q.setAttribute("position",new mo([0,0,0,1,1,1],3)),Q},E={X:[[new he(T,s),[1,0,0],[0,0,-Math.PI/2],null,"fwd"],[new he(T,s),[1,0,0],[0,0,Math.PI/2],null,"bwd"],[new be(F,m)]],Y:[[new he(T,o),[0,1,0],null,null,"fwd"],[new he(T,o),[0,1,0],[Math.PI,0,0],null,"bwd"],[new be(F,y),null,[0,0,Math.PI/2]]],Z:[[new he(T,r),[0,0,1],[Math.PI/2,0,0],null,"fwd"],[new he(T,r),[0,0,1],[-Math.PI/2,0,0],null,"bwd"],[new be(F,p),null,[0,-Math.PI/2,0]]],XYZ:[[new he(new ii(.1,0),a.clone()),[0,0,0],[0,0,0]]],XY:[[new he(new ni(.295,.295),h.clone()),[.15,.15,0]],[new be(F,x),[.18,.3,0],null,[.125,1,1]],[new be(F,x),[.3,.18,0],[0,0,Math.PI/2],[.125,1,1]]],YZ:[[new he(new ni(.295,.295),u.clone()),[0,.15,.15],[0,Math.PI/2,0]],[new be(F,d),[0,.18,.3],[0,0,Math.PI/2],[.125,1,1]],[new be(F,d),[0,.3,.18],[0,-Math.PI/2,0],[.125,1,1]]],XZ:[[new he(new ni(.295,.295),c.clone()),[.15,0,.15],[-Math.PI/2,0,0]],[new be(F,A),[.18,0,.3],null,[.125,1,1]],[new be(F,A),[.3,0,.18],[0,-Math.PI/2,0],[.125,1,1]]]},R={X:[[new he(new dt(.2,0,1,4,1,!1),i),[.6,0,0],[0,0,-Math.PI/2]]],Y:[[new he(new dt(.2,0,1,4,1,!1),i),[0,.6,0]]],Z:[[new he(new dt(.2,0,1,4,1,!1),i),[0,0,.6],[Math.PI/2,0,0]]],XYZ:[[new he(new ii(.2,0),i)]],XY:[[new he(new ni(.4,.4),i),[.2,.2,0]]],YZ:[[new he(new ni(.4,.4),i),[0,.2,.2],[0,Math.PI/2,0]]],XZ:[[new he(new ni(.4,.4),i),[.2,0,.2],[-Math.PI/2,0,0]]]},O={START:[[new he(new ii(.01,2),n),null,null,null,"helper"]],END:[[new he(new ii(.01,2),n),null,null,null,"helper"]],DELTA:[[new be(P(),n),null,null,null,"helper"]],X:[[new be(F,n.clone()),[-1e3,0,0],null,[1e6,1,1],"helper"]],Y:[[new be(F,n.clone()),[0,-1e3,0],[0,0,Math.PI/2],[1e6,1,1],"helper"]],Z:[[new be(F,n.clone()),[0,0,-1e3],[0,-Math.PI/2,0],[1e6,1,1],"helper"]]},C={X:[[new be(w(1,.5),m)],[new he(new ii(.04,0),s),[0,0,.99],null,[1,3,1]]],Y:[[new be(w(1,.5),y),null,[0,0,-Math.PI/2]],[new he(new ii(.04,0),o),[0,0,.99],null,[3,1,1]]],Z:[[new be(w(1,.5),p),null,[0,Math.PI/2,0]],[new he(new ii(.04,0),r),[.99,0,0],null,[1,3,1]]],E:[[new be(w(1.25,1),g),null,[0,Math.PI/2,0]],[new he(new dt(.03,0,.15,4,1,!1),g),[1.17,0,0],[0,0,-Math.PI/2],[1,1,.001]],[new he(new dt(.03,0,.15,4,1,!1),g),[-1.17,0,0],[0,0,Math.PI/2],[1,1,.001]],[new he(new dt(.03,0,.15,4,1,!1),g),[0,-1.17,0],[Math.PI,0,0],[1,1,.001]],[new he(new dt(.03,0,.15,4,1,!1),g),[0,1.17,0],[0,0,0],[1,1,.001]]],XYZE:[[new be(w(1,1),v),null,[0,Math.PI/2,0]]]},z={AXIS:[[new be(F,n.clone()),[-1e3,0,0],null,[1e6,1,1],"helper"]]},V={X:[[new he(new qn(1,.1,4,24),i),[0,0,0],[0,-Math.PI/2,-Math.PI/2]]],Y:[[new he(new qn(1,.1,4,24),i),[0,0,0],[Math.PI/2,0,0]]],Z:[[new he(new qn(1,.1,4,24),i),[0,0,0],[0,0,-Math.PI/2]]],E:[[new he(new qn(1.25,.1,2,24),i)]],XYZE:[[new he(new Qu(.7,10,8),i)]]},j={X:[[new he(S,s),[.8,0,0],[0,0,-Math.PI/2]],[new be(F,m),null,null,[.8,1,1]]],Y:[[new he(S,o),[0,.8,0]],[new be(F,y),null,[0,0,Math.PI/2],[.8,1,1]]],Z:[[new he(S,r),[0,0,.8],[Math.PI/2,0,0]],[new be(F,p),null,[0,-Math.PI/2,0],[.8,1,1]]],XY:[[new he(S,h),[.85,.85,0],null,[2,2,.2]],[new be(F,x),[.855,.98,0],null,[.125,1,1]],[new be(F,x),[.98,.855,0],[0,0,Math.PI/2],[.125,1,1]]],YZ:[[new he(S,u),[0,.85,.85],null,[.2,2,2]],[new be(F,d),[0,.855,.98],[0,0,Math.PI/2],[.125,1,1]],[new be(F,d),[0,.98,.855],[0,-Math.PI/2,0],[.125,1,1]]],XZ:[[new he(S,c),[.85,0,.85],null,[2,.2,2]],[new be(F,A),[.855,0,.98],null,[.125,1,1]],[new be(F,A),[.98,0,.855],[0,-Math.PI/2,0],[.125,1,1]]],XYZX:[[new he(new ti(.125,.125,.125),a.clone()),[1.1,0,0]]],XYZY:[[new he(new ti(.125,.125,.125),a.clone()),[0,1.1,0]]],XYZZ:[[new he(new ti(.125,.125,.125),a.clone()),[0,0,1.1]]]},ee={X:[[new he(new dt(.2,0,.8,4,1,!1),i),[.5,0,0],[0,0,-Math.PI/2]]],Y:[[new he(new dt(.2,0,.8,4,1,!1),i),[0,.5,0]]],Z:[[new he(new dt(.2,0,.8,4,1,!1),i),[0,0,.5],[Math.PI/2,0,0]]],XY:[[new he(S,i),[.85,.85,0],null,[3,3,.2]]],YZ:[[new he(S,i),[0,.85,.85],null,[.2,3,3]]],XZ:[[new he(S,i),[.85,0,.85],null,[3,.2,3]]],XYZX:[[new he(new ti(.2,.2,.2),i),[1.1,0,0]]],XYZY:[[new he(new ti(.2,.2,.2),i),[0,1.1,0]]],XYZZ:[[new he(new ti(.2,.2,.2),i),[0,0,1.1]]]},q={X:[[new be(F,n.clone()),[-1e3,0,0],null,[1e6,1,1],"helper"]],Y:[[new be(F,n.clone()),[0,-1e3,0],[0,0,Math.PI/2],[1e6,1,1],"helper"]],Z:[[new be(F,n.clone()),[0,0,-1e3],[0,-Math.PI/2,0],[1e6,1,1],"helper"]]},X=Q=>{let Z=new go;for(let te in Q)for(let ie=Q[te].length;ie--;){let D=Q[te][ie][0].clone(),N=Q[te][ie][1],_=Q[te][ie][2],M=Q[te][ie][3],b=Q[te][ie][4];D.name=te,D.tag=b,N&&D.position.set(N[0],N[1],N[2]),_&&D.rotation.set(_[0],_[1],_[2]),M&&D.scale.set(M[0],M[1],M[2]),D.updateMatrix();let H=D.geometry.clone();H.applyMatrix4(D.matrix),D.geometry=H,D.renderOrder=1/0,D.position.set(0,0,0),D.rotation.set(0,0,0),D.scale.set(1,1,1),Z.add(D)}return Z};this.gizmo={},this.picker={},this.helper={},this.add(this.gizmo.translate=X(E)),this.add(this.gizmo.rotate=X(C)),this.add(this.gizmo.scale=X(j)),this.add(this.picker.translate=X(R)),this.add(this.picker.rotate=X(V)),this.add(this.picker.scale=X(ee)),this.add(this.helper.translate=X(O)),this.add(this.helper.rotate=X(z)),this.add(this.helper.scale=X(q)),this.picker.translate.visible=!1,this.picker.rotate.visible=!1,this.picker.scale.visible=!1}},es=class extends he{constructor(){super(new ni(1e5,1e5,2,2),new qa({visible:!1,wireframe:!0,side:Za,transparent:!0,opacity:.1,toneMapped:!1})),k(this,"isTransformControlsPlane",!0),k(this,"type","TransformControlsPlane"),k(this,"unitX",new de(1,0,0)),k(this,"unitY",new de(0,1,0)),k(this,"unitZ",new de(0,0,1)),k(this,"tempVector",new de),k(this,"dirVector",new de),k(this,"alignVector",new de),k(this,"tempMatrix",new Ka),k(this,"identityQuaternion",new Ge),k(this,"cameraQuaternion",new Ge),k(this,"worldPosition",new de),k(this,"worldQuaternion",new Ge),k(this,"eye",new de),k(this,"axis",null),k(this,"mode","translate"),k(this,"space","world"),k(this,"updateMatrixWorld",()=>{let e=this.space;switch(this.position.copy(this.worldPosition),this.mode==="scale"&&(e="local"),this.unitX.set(1,0,0).applyQuaternion(e==="local"?this.worldQuaternion:this.identityQuaternion),this.unitY.set(0,1,0).applyQuaternion(e==="local"?this.worldQuaternion:this.identityQuaternion),this.unitZ.set(0,0,1).applyQuaternion(e==="local"?this.worldQuaternion:this.identityQuaternion),this.alignVector.copy(this.unitY),this.mode){case"translate":case"scale":switch(this.axis){case"X":this.alignVector.copy(this.eye).cross(this.unitX),this.dirVector.copy(this.unitX).cross(this.alignVector);break;case"Y":this.alignVector.copy(this.eye).cross(this.unitY),this.dirVector.copy(this.unitY).cross(this.alignVector);break;case"Z":this.alignVector.copy(this.eye).cross(this.unitZ),this.dirVector.copy(this.unitZ).cross(this.alignVector);break;case"XY":this.dirVector.copy(this.unitZ);break;case"YZ":this.dirVector.copy(this.unitX);break;case"XZ":this.alignVector.copy(this.unitZ),this.dirVector.copy(this.unitY);break;case"XYZ":case"E":this.dirVector.set(0,0,0);break}break;default:this.dirVector.set(0,0,0)}this.dirVector.length()===0?this.quaternion.copy(this.cameraQuaternion):(this.tempMatrix.lookAt(this.tempVector.set(0,0,0),this.dirVector,this.alignVector),this.quaternion.setFromRotationMatrix(this.tempMatrix)),super.updateMatrixWorld()})}};import{Plane as Zu,Raycaster as Ju,Vector2 as $u,Vector3 as vo,Matrix4 as ef}from"three";var Ku=Object.defineProperty,qu=(l,e,t)=>e in l?Ku(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Te=(l,e,t)=>(qu(l,typeof e!="symbol"?e+"":e,t),t),ts=class extends je{constructor(e,t,i){super(),Te(this,"enabled",!0),Te(this,"transformGroup",!1),Te(this,"_objects"),Te(this,"_camera"),Te(this,"_domElement"),Te(this,"_plane",new Zu),Te(this,"_raycaster",new Ju),Te(this,"_mouse",new $u),Te(this,"_offset",new vo),Te(this,"_intersection",new vo),Te(this,"_worldPosition",new vo),Te(this,"_inverseMatrix",new ef),Te(this,"_intersections",[]),Te(this,"_selected",null),Te(this,"_hovered",null),Te(this,"activate",()=>{this._domElement.addEventListener("pointermove",this.onPointerMove),this._domElement.addEventListener("pointerdown",this.onPointerDown),this._domElement.addEventListener("pointerup",this.onPointerCancel),this._domElement.addEventListener("pointerleave",this.onPointerCancel),this._domElement.addEventListener("touchmove",this.onTouchMove),this._domElement.addEventListener("touchstart",this.onTouchStart),this._domElement.addEventListener("touchend",this.onTouchEnd)}),Te(this,"deactivate",()=>{this._domElement.removeEventListener("pointermove",this.onPointerMove),this._domElement.removeEventListener("pointerdown",this.onPointerDown),this._domElement.removeEventListener("pointerup",this.onPointerCancel),this._domElement.removeEventListener("pointerleave",this.onPointerCancel),this._domElement.removeEventListener("touchmove",this.onTouchMove),this._domElement.removeEventListener("touchstart",this.onTouchStart),this._domElement.removeEventListener("touchend",this.onTouchEnd),this._domElement.style.cursor=""}),Te(this,"dispose",()=>this.deactivate()),Te(this,"getObjects",()=>this._objects),Te(this,"getRaycaster",()=>this._raycaster),Te(this,"onMouseMove",n=>{let s=this._domElement.getBoundingClientRect();if(this._mouse.x=(n.clientX-s.left)/s.width*2-1,this._mouse.y=-((n.clientY-s.top)/s.height)*2+1,this._raycaster.setFromCamera(this._mouse,this._camera),this._selected&&this.enabled){this._raycaster.ray.intersectPlane(this._plane,this._intersection)&&this._selected.position.copy(this._intersection.sub(this._offset).applyMatrix4(this._inverseMatrix)),this.dispatchEvent({type:"drag",object:this._selected});return}if(this._intersections.length=0,this._raycaster.setFromCamera(this._mouse,this._camera),this._raycaster.intersectObjects(this._objects,!0,this._intersections),this._intersections.length>0){let o=this._intersections[0].object;this._plane.setFromNormalAndCoplanarPoint(this._camera.getWorldDirection(this._plane.normal),this._worldPosition.setFromMatrixPosition(o.matrixWorld)),this._hovered!==o&&(this.dispatchEvent({type:"hoveron",object:o}),this._domElement.style.cursor="pointer",this._hovered=o)}else this._hovered!==null&&(this.dispatchEvent({type:"hoveroff",object:this._hovered}),this._domElement.style.cursor="auto",this._hovered=null)}),Te(this,"onMouseDown",()=>{this._intersections.length=0,this._raycaster.setFromCamera(this._mouse,this._camera),this._raycaster.intersectObjects(this._objects,!0,this._intersections),this._intersections.length>0&&(this._selected=this.transformGroup===!0?this._objects[0]:this._intersections[0].object,this._raycaster.ray.intersectPlane(this._plane,this._intersection)&&this._selected.parent&&(this._inverseMatrix.copy(this._selected.parent.matrixWorld).invert(),this._offset.copy(this._intersection).sub(this._worldPosition.setFromMatrixPosition(this._selected.matrixWorld))),this._domElement.style.cursor="move",this.dispatchEvent({type:"dragstart",object:this._selected}))}),Te(this,"onMouseCancel",()=>{this._selected&&(this.dispatchEvent({type:"dragend",object:this._selected}),this._selected=null),this._domElement.style.cursor=this._hovered?"pointer":"auto"}),Te(this,"onPointerMove",n=>{switch(n.pointerType){case"mouse":case"pen":this.onMouseMove(n);break}}),Te(this,"onPointerDown",n=>{switch(n.pointerType){case"mouse":case"pen":this.onMouseDown();break}}),Te(this,"onPointerCancel",n=>{switch(n.pointerType){case"mouse":case"pen":this.onMouseCancel();break}}),Te(this,"onTouchMove",n=>{n.preventDefault();let s=n.changedTouches[0],o=this._domElement.getBoundingClientRect();if(this._mouse.x=(s.clientX-o.left)/o.width*2-1,this._mouse.y=-((s.clientY-o.top)/o.height)*2+1,this._raycaster.setFromCamera(this._mouse,this._camera),this._selected&&this.enabled){this._raycaster.ray.intersectPlane(this._plane,this._intersection)&&this._selected.position.copy(this._intersection.sub(this._offset).applyMatrix4(this._inverseMatrix)),this.dispatchEvent({type:"drag",object:this._selected});return}}),Te(this,"onTouchStart",n=>{n.preventDefault();let s=n.changedTouches[0],o=this._domElement.getBoundingClientRect();this._mouse.x=(s.clientX-o.left)/o.width*2-1,this._mouse.y=-((s.clientY-o.top)/o.height)*2+1,this._intersections.length=0,this._raycaster.setFromCamera(this._mouse,this._camera),this._raycaster.intersectObjects(this._objects,!0,this._intersections),this._intersections.length>0&&(this._selected=this.transformGroup===!0?this._objects[0]:this._intersections[0].object,this._plane.setFromNormalAndCoplanarPoint(this._camera.getWorldDirection(this._plane.normal),this._worldPosition.setFromMatrixPosition(this._selected.matrixWorld)),this._raycaster.ray.intersectPlane(this._plane,this._intersection)&&this._selected.parent&&(this._inverseMatrix.copy(this._selected.parent.matrixWorld).invert(),this._offset.copy(this._intersection).sub(this._worldPosition.setFromMatrixPosition(this._selected.matrixWorld))),this._domElement.style.cursor="move",this.dispatchEvent({type:"dragstart",object:this._selected}))}),Te(this,"onTouchEnd",n=>{n.preventDefault(),this._selected&&(this.dispatchEvent({type:"dragend",object:this._selected}),this._selected=null),this._domElement.style.cursor="auto"}),this._objects=e,this._camera=t,this._domElement=i,this.activate()}};import{Vector3 as el,Euler as sf}from"three";var tf=Object.defineProperty,nf=(l,e,t)=>e in l?tf(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Ue=(l,e,t)=>(nf(l,typeof e!="symbol"?e+"":e,t),t),wi=new sf(0,0,0,"YXZ"),bi=new el,of={type:"change"},rf={type:"lock"},af={type:"unlock"},Ja=.002,$a=Math.PI/2,is=class extends je{constructor(e,t){super(),Ue(this,"camera"),Ue(this,"domElement"),Ue(this,"isLocked"),Ue(this,"minPolarAngle"),Ue(this,"maxPolarAngle"),Ue(this,"pointerSpeed"),Ue(this,"onMouseMove",i=>{!this.domElement||this.isLocked===!1||(wi.setFromQuaternion(this.camera.quaternion),wi.y-=i.movementX*Ja*this.pointerSpeed,wi.x-=i.movementY*Ja*this.pointerSpeed,wi.x=Math.max($a-this.maxPolarAngle,Math.min($a-this.minPolarAngle,wi.x)),this.camera.quaternion.setFromEuler(wi),this.dispatchEvent(of))}),Ue(this,"onPointerlockChange",()=>{this.domElement&&(this.domElement.ownerDocument.pointerLockElement===this.domElement?(this.dispatchEvent(rf),this.isLocked=!0):(this.dispatchEvent(af),this.isLocked=!1))}),Ue(this,"onPointerlockError",()=>{console.error("THREE.PointerLockControls: Unable to use Pointer Lock API")}),Ue(this,"connect",i=>{this.domElement=i||this.domElement,this.domElement&&(this.domElement.ownerDocument.addEventListener("mousemove",this.onMouseMove),this.domElement.ownerDocument.addEventListener("pointerlockchange",this.onPointerlockChange),this.domElement.ownerDocument.addEventListener("pointerlockerror",this.onPointerlockError))}),Ue(this,"disconnect",()=>{this.domElement&&(this.domElement.ownerDocument.removeEventListener("mousemove",this.onMouseMove),this.domElement.ownerDocument.removeEventListener("pointerlockchange",this.onPointerlockChange),this.domElement.ownerDocument.removeEventListener("pointerlockerror",this.onPointerlockError))}),Ue(this,"dispose",()=>{this.disconnect()}),Ue(this,"getObject",()=>this.camera),Ue(this,"direction",new el(0,0,-1)),Ue(this,"getDirection",i=>i.copy(this.direction).applyQuaternion(this.camera.quaternion)),Ue(this,"moveForward",i=>{bi.setFromMatrixColumn(this.camera.matrix,0),bi.crossVectors(this.camera.up,bi),this.camera.position.addScaledVector(bi,i)}),Ue(this,"moveRight",i=>{bi.setFromMatrixColumn(this.camera.matrix,0),this.camera.position.addScaledVector(bi,i)}),Ue(this,"lock",()=>{this.domElement&&this.domElement.requestPointerLock()}),Ue(this,"unlock",()=>{this.domElement&&this.domElement.ownerDocument.exitPointerLock()}),this.camera=e,this.domElement=t,this.isLocked=!1,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.pointerSpeed=1,t&&this.connect(t)}};import{Vector3 as hf,Euler as uf,Quaternion as xo,MathUtils as ns}from"three";var lf=Object.defineProperty,cf=(l,e,t)=>e in l?lf(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Be=(l,e,t)=>(cf(l,typeof e!="symbol"?e+"":e,t),t),ss=class extends je{constructor(e){super(),Be(this,"object"),Be(this,"changeEvent",{type:"change"}),Be(this,"EPS",1e-6),Be(this,"enabled",!0),Be(this,"deviceOrientation",{alpha:0,beta:0,gamma:0}),Be(this,"screenOrientation",0),Be(this,"alphaOffset",0),Be(this,"onDeviceOrientationChangeEvent",t=>{this.deviceOrientation=t}),Be(this,"onScreenOrientationChangeEvent",()=>{this.screenOrientation=window.orientation||0}),Be(this,"zee",new hf(0,0,1)),Be(this,"euler",new uf),Be(this,"q0",new xo),Be(this,"q1",new xo(-Math.sqrt(.5),0,0,Math.sqrt(.5))),Be(this,"setObjectQuaternion",(t,i,n,s,o)=>{this.euler.set(n,i,-s,"YXZ"),t.setFromEuler(this.euler),t.multiply(this.q1),t.multiply(this.q0.setFromAxisAngle(this.zee,-o))}),Be(this,"connect",()=>{this.onScreenOrientationChangeEvent(),window.DeviceOrientationEvent!==void 0&&typeof window.DeviceOrientationEvent.requestPermission=="function"?window.DeviceOrientationEvent.requestPermission().then(t=>{t=="granted"&&(window.addEventListener("orientationchange",this.onScreenOrientationChangeEvent),window.addEventListener("deviceorientation",this.onDeviceOrientationChangeEvent))}).catch(t=>{console.error("THREE.DeviceOrientationControls: Unable to use DeviceOrientation API:",t)}):(window.addEventListener("orientationchange",this.onScreenOrientationChangeEvent),window.addEventListener("deviceorientation",this.onDeviceOrientationChangeEvent)),this.enabled=!0}),Be(this,"disconnect",()=>{window.removeEventListener("orientationchange",this.onScreenOrientationChangeEvent),window.removeEventListener("deviceorientation",this.onDeviceOrientationChangeEvent),this.enabled=!1}),Be(this,"lastQuaternion",new xo),Be(this,"update",()=>{if(this.enabled===!1)return;let t=this.deviceOrientation;if(t){let i=t.alpha?ns.degToRad(t.alpha)+this.alphaOffset:0,n=t.beta?ns.degToRad(t.beta):0,s=t.gamma?ns.degToRad(t.gamma):0,o=this.screenOrientation?ns.degToRad(this.screenOrientation):0;this.setObjectQuaternion(this.object.quaternion,i,n,s,o),8*(1-this.lastQuaternion.dot(this.object.quaternion))>this.EPS&&(this.lastQuaternion.copy(this.object.quaternion),this.dispatchEvent(this.changeEvent))}}),Be(this,"dispose",()=>this.disconnect()),this.object=e,this.object.rotation.reorder("YXZ"),this.connect()}};import{MOUSE as yo,Vector3 as et,Vector2 as wt,Quaternion as pf}from"three";var ff=Object.defineProperty,df=(l,e,t)=>e in l?ff(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,J=(l,e,t)=>(df(l,typeof e!="symbol"?e+"":e,t),t),os=class extends je{constructor(e,t){super(),J(this,"enabled",!0),J(this,"screen",{left:0,top:0,width:0,height:0}),J(this,"rotateSpeed",1),J(this,"zoomSpeed",1.2),J(this,"panSpeed",.3),J(this,"noRotate",!1),J(this,"noZoom",!1),J(this,"noPan",!1),J(this,"staticMoving",!1),J(this,"dynamicDampingFactor",.2),J(this,"minDistance",0),J(this,"maxDistance",1/0),J(this,"keys",["KeyA","KeyS","KeyD"]),J(this,"mouseButtons",{LEFT:yo.ROTATE,MIDDLE:yo.DOLLY,RIGHT:yo.PAN}),J(this,"object"),J(this,"domElement"),J(this,"cursorZoom",!1),J(this,"target",new et),J(this,"mousePosition",new wt),J(this,"STATE",{NONE:-1,ROTATE:0,ZOOM:1,PAN:2,TOUCH_ROTATE:3,TOUCH_ZOOM_PAN:4}),J(this,"EPS",1e-6),J(this,"lastZoom",1),J(this,"lastPosition",new et),J(this,"cursorVector",new et),J(this,"targetVector",new et),J(this,"_state",this.STATE.NONE),J(this,"_keyState",this.STATE.NONE),J(this,"_eye",new et),J(this,"_movePrev",new wt),J(this,"_moveCurr",new wt),J(this,"_lastAxis",new et),J(this,"_lastAngle",0),J(this,"_zoomStart",new wt),J(this,"_zoomEnd",new wt),J(this,"_touchZoomDistanceStart",0),J(this,"_touchZoomDistanceEnd",0),J(this,"_panStart",new wt),J(this,"_panEnd",new wt),J(this,"target0"),J(this,"position0"),J(this,"up0"),J(this,"zoom0"),J(this,"changeEvent",{type:"change"}),J(this,"startEvent",{type:"start"}),J(this,"endEvent",{type:"end"}),J(this,"onScreenVector",new wt),J(this,"getMouseOnScreen",(i,n)=>(this.onScreenVector.set((i-this.screen.left)/this.screen.width,(n-this.screen.top)/this.screen.height),this.onScreenVector)),J(this,"onCircleVector",new wt),J(this,"getMouseOnCircle",(i,n)=>(this.onCircleVector.set((i-this.screen.width*.5-this.screen.left)/(this.screen.width*.5),(this.screen.height+2*(this.screen.top-n))/this.screen.width),this.onCircleVector)),J(this,"axis",new et),J(this,"quaternion",new pf),J(this,"eyeDirection",new et),J(this,"objectUpDirection",new et),J(this,"objectSidewaysDirection",new et),J(this,"moveDirection",new et),J(this,"angle",0),J(this,"rotateCamera",()=>{this.moveDirection.set(this._moveCurr.x-this._movePrev.x,this._moveCurr.y-this._movePrev.y,0),this.angle=this.moveDirection.length(),this.angle?(this._eye.copy(this.object.position).sub(this.target),this.eyeDirection.copy(this._eye).normalize(),this.objectUpDirection.copy(this.object.up).normalize(),this.objectSidewaysDirection.crossVectors(this.objectUpDirection,this.eyeDirection).normalize(),this.objectUpDirection.setLength(this._moveCurr.y-this._movePrev.y),this.objectSidewaysDirection.setLength(this._moveCurr.x-this._movePrev.x),this.moveDirection.copy(this.objectUpDirection.add(this.objectSidewaysDirection)),this.axis.crossVectors(this.moveDirection,this._eye).normalize(),this.angle*=this.rotateSpeed,this.quaternion.setFromAxisAngle(this.axis,this.angle),this._eye.applyQuaternion(this.quaternion),this.object.up.applyQuaternion(this.quaternion),this._lastAxis.copy(this.axis),this._lastAngle=this.angle):!this.staticMoving&&this._lastAngle&&(this._lastAngle*=Math.sqrt(1-this.dynamicDampingFactor),this._eye.copy(this.object.position).sub(this.target),this.quaternion.setFromAxisAngle(this._lastAxis,this._lastAngle),this._eye.applyQuaternion(this.quaternion),this.object.up.applyQuaternion(this.quaternion)),this._movePrev.copy(this._moveCurr)}),J(this,"zoomCamera",()=>{let i;if(this._state===this.STATE.TOUCH_ZOOM_PAN)i=this._touchZoomDistanceStart/this._touchZoomDistanceEnd,this._touchZoomDistanceStart=this._touchZoomDistanceEnd,this.object.isPerspectiveCamera?this._eye.multiplyScalar(i):this.object.isOrthographicCamera?(this.object.zoom/=i,this.object.updateProjectionMatrix()):console.warn("THREE.TrackballControls: Unsupported camera type");else{if(i=1+(this._zoomEnd.y-this._zoomStart.y)*this.zoomSpeed,Math.abs(i-1)>this.EPS&&i>0&&(this.object.isPerspectiveCamera?(i>1&&this._eye.length()>=this.maxDistance-this.EPS&&(i=1),this._eye.multiplyScalar(i)):this.object.isOrthographicCamera?(i>1&&this.object.zoom<this.maxDistance*this.maxDistance&&(i=1),this.object.zoom/=i):console.warn("THREE.TrackballControls: Unsupported camera type")),this.staticMoving?this._zoomStart.copy(this._zoomEnd):this._zoomStart.y+=(this._zoomEnd.y-this._zoomStart.y)*this.dynamicDampingFactor,this.cursorZoom){this.targetVector.copy(this.target).project(this.object);let n=this.cursorVector.set(this.mousePosition.x,this.mousePosition.y,this.targetVector.z).unproject(this.object);this.target.lerpVectors(n,this.target,i)}this.object.isOrthographicCamera&&this.object.updateProjectionMatrix()}}),J(this,"mouseChange",new wt),J(this,"objectUp",new et),J(this,"pan",new et),J(this,"panCamera",()=>{if(this.domElement&&(this.mouseChange.copy(this._panEnd).sub(this._panStart),this.mouseChange.lengthSq()>this.EPS)){if(this.object.isOrthographicCamera){let i=this.object,n=(i.right-i.left)/this.object.zoom,s=(i.top-i.bottom)/this.object.zoom;this.mouseChange.x*=n,this.mouseChange.y*=s}else this.mouseChange.multiplyScalar(this._eye.length()*this.panSpeed);this.pan.copy(this._eye).cross(this.object.up).setLength(this.mouseChange.x),this.pan.add(this.objectUp.copy(this.object.up).setLength(this.mouseChange.y)),this.object.position.add(this.pan),this.target.add(this.pan),this.staticMoving?this._panStart.copy(this._panEnd):this._panStart.add(this.mouseChange.subVectors(this._panEnd,this._panStart).multiplyScalar(this.dynamicDampingFactor))}}),J(this,"checkDistances",()=>{(!this.noZoom||!this.noPan)&&(this._eye.lengthSq()>this.maxDistance*this.maxDistance&&(this.object.position.addVectors(this.target,this._eye.setLength(this.maxDistance)),this._zoomStart.copy(this._zoomEnd)),this._eye.lengthSq()<this.minDistance*this.minDistance&&(this.object.position.addVectors(this.target,this._eye.setLength(this.minDistance)),this._zoomStart.copy(this._zoomEnd)))}),J(this,"handleResize",()=>{if(!this.domElement)return;let i=this.domElement.getBoundingClientRect(),n=this.domElement.ownerDocument.documentElement;this.screen.left=i.left+window.pageXOffset-n.clientLeft,this.screen.top=i.top+window.pageYOffset-n.clientTop,this.screen.width=i.width,this.screen.height=i.height}),J(this,"update",()=>{this._eye.subVectors(this.object.position,this.target),this.noRotate||this.rotateCamera(),this.noZoom||this.zoomCamera(),this.noPan||this.panCamera(),this.object.position.addVectors(this.target,this._eye),this.object.isPerspectiveCamera?(this.checkDistances(),this.object.lookAt(this.target),this.lastPosition.distanceToSquared(this.object.position)>this.EPS&&(this.dispatchEvent(this.changeEvent),this.lastPosition.copy(this.object.position))):this.object.isOrthographicCamera?(this.object.lookAt(this.target),(this.lastPosition.distanceToSquared(this.object.position)>this.EPS||this.lastZoom!==this.object.zoom)&&(this.dispatchEvent(this.changeEvent),this.lastPosition.copy(this.object.position),this.lastZoom=this.object.zoom)):console.warn("THREE.TrackballControls: Unsupported camera type")}),J(this,"reset",()=>{this._state=this.STATE.NONE,this._keyState=this.STATE.NONE,this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.up.copy(this.up0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this._eye.subVectors(this.object.position,this.target),this.object.lookAt(this.target),this.dispatchEvent(this.changeEvent),this.lastPosition.copy(this.object.position),this.lastZoom=this.object.zoom}),J(this,"keydown",i=>{this.enabled!==!1&&(window.removeEventListener("keydown",this.keydown),this._keyState===this.STATE.NONE&&(i.code===this.keys[this.STATE.ROTATE]&&!this.noRotate?this._keyState=this.STATE.ROTATE:i.code===this.keys[this.STATE.ZOOM]&&!this.noZoom?this._keyState=this.STATE.ZOOM:i.code===this.keys[this.STATE.PAN]&&!this.noPan&&(this._keyState=this.STATE.PAN)))}),J(this,"onPointerDown",i=>{if(this.enabled!==!1)switch(i.pointerType){case"mouse":case"pen":this.onMouseDown(i);break}}),J(this,"onPointerMove",i=>{if(this.enabled!==!1)switch(i.pointerType){case"mouse":case"pen":this.onMouseMove(i);break}}),J(this,"onPointerUp",i=>{if(this.enabled!==!1)switch(i.pointerType){case"mouse":case"pen":this.onMouseUp();break}}),J(this,"keyup",()=>{this.enabled!==!1&&(this._keyState=this.STATE.NONE,window.addEventListener("keydown",this.keydown))}),J(this,"onMouseDown",i=>{if(!this.domElement)return;if(this._state===this.STATE.NONE)switch(i.button){case this.mouseButtons.LEFT:this._state=this.STATE.ROTATE;break;case this.mouseButtons.MIDDLE:this._state=this.STATE.ZOOM;break;case this.mouseButtons.RIGHT:this._state=this.STATE.PAN;break}let n=this._keyState!==this.STATE.NONE?this._keyState:this._state;n===this.STATE.ROTATE&&!this.noRotate?(this._moveCurr.copy(this.getMouseOnCircle(i.pageX,i.pageY)),this._movePrev.copy(this._moveCurr)):n===this.STATE.ZOOM&&!this.noZoom?(this._zoomStart.copy(this.getMouseOnScreen(i.pageX,i.pageY)),this._zoomEnd.copy(this._zoomStart)):n===this.STATE.PAN&&!this.noPan&&(this._panStart.copy(this.getMouseOnScreen(i.pageX,i.pageY)),this._panEnd.copy(this._panStart)),this.domElement.ownerDocument.addEventListener("pointermove",this.onPointerMove),this.domElement.ownerDocument.addEventListener("pointerup",this.onPointerUp),this.dispatchEvent(this.startEvent)}),J(this,"onMouseMove",i=>{if(this.enabled===!1)return;let n=this._keyState!==this.STATE.NONE?this._keyState:this._state;n===this.STATE.ROTATE&&!this.noRotate?(this._movePrev.copy(this._moveCurr),this._moveCurr.copy(this.getMouseOnCircle(i.pageX,i.pageY))):n===this.STATE.ZOOM&&!this.noZoom?this._zoomEnd.copy(this.getMouseOnScreen(i.pageX,i.pageY)):n===this.STATE.PAN&&!this.noPan&&this._panEnd.copy(this.getMouseOnScreen(i.pageX,i.pageY))}),J(this,"onMouseUp",()=>{this.domElement&&this.enabled!==!1&&(this._state=this.STATE.NONE,this.domElement.ownerDocument.removeEventListener("pointermove",this.onPointerMove),this.domElement.ownerDocument.removeEventListener("pointerup",this.onPointerUp),this.dispatchEvent(this.endEvent))}),J(this,"mousewheel",i=>{if(this.enabled!==!1&&this.noZoom!==!0){switch(i.preventDefault(),i.deltaMode){case 2:this._zoomStart.y-=i.deltaY*.025;break;case 1:this._zoomStart.y-=i.deltaY*.01;break;default:this._zoomStart.y-=i.deltaY*25e-5;break}this.mousePosition.x=i.offsetX/this.screen.width*2-1,this.mousePosition.y=-(i.offsetY/this.screen.height)*2+1,this.dispatchEvent(this.startEvent),this.dispatchEvent(this.endEvent)}}),J(this,"touchstart",i=>{if(this.enabled!==!1){if(i.preventDefault(),i.touches.length===1)this._state=this.STATE.TOUCH_ROTATE,this._moveCurr.copy(this.getMouseOnCircle(i.touches[0].pageX,i.touches[0].pageY)),this._movePrev.copy(this._moveCurr);else{this._state=this.STATE.TOUCH_ZOOM_PAN;let n=i.touches[0].pageX-i.touches[1].pageX,s=i.touches[0].pageY-i.touches[1].pageY;this._touchZoomDistanceEnd=this._touchZoomDistanceStart=Math.sqrt(n*n+s*s);let o=(i.touches[0].pageX+i.touches[1].pageX)/2,r=(i.touches[0].pageY+i.touches[1].pageY)/2;this._panStart.copy(this.getMouseOnScreen(o,r)),this._panEnd.copy(this._panStart)}this.dispatchEvent(this.startEvent)}}),J(this,"touchmove",i=>{if(this.enabled!==!1)if(i.preventDefault(),i.touches.length===1)this._movePrev.copy(this._moveCurr),this._moveCurr.copy(this.getMouseOnCircle(i.touches[0].pageX,i.touches[0].pageY));else{let n=i.touches[0].pageX-i.touches[1].pageX,s=i.touches[0].pageY-i.touches[1].pageY;this._touchZoomDistanceEnd=Math.sqrt(n*n+s*s);let o=(i.touches[0].pageX+i.touches[1].pageX)/2,r=(i.touches[0].pageY+i.touches[1].pageY)/2;this._panEnd.copy(this.getMouseOnScreen(o,r))}}),J(this,"touchend",i=>{if(this.enabled!==!1){switch(i.touches.length){case 0:this._state=this.STATE.NONE;break;case 1:this._state=this.STATE.TOUCH_ROTATE,this._moveCurr.copy(this.getMouseOnCircle(i.touches[0].pageX,i.touches[0].pageY)),this._movePrev.copy(this._moveCurr);break}this.dispatchEvent(this.endEvent)}}),J(this,"contextmenu",i=>{this.enabled!==!1&&i.preventDefault()}),J(this,"connect",i=>{i===document&&console.error('THREE.OrbitControls: "document" should not be used as the target "domElement". Please use "renderer.domElement" instead.'),this.domElement=i,this.domElement.addEventListener("contextmenu",this.contextmenu),this.domElement.addEventListener("pointerdown",this.onPointerDown),this.domElement.addEventListener("wheel",this.mousewheel),this.domElement.addEventListener("touchstart",this.touchstart),this.domElement.addEventListener("touchend",this.touchend),this.domElement.addEventListener("touchmove",this.touchmove),this.domElement.ownerDocument.addEventListener("pointermove",this.onPointerMove),this.domElement.ownerDocument.addEventListener("pointerup",this.onPointerUp),window.addEventListener("keydown",this.keydown),window.addEventListener("keyup",this.keyup),this.handleResize()}),J(this,"dispose",()=>{this.domElement&&(this.domElement.removeEventListener("contextmenu",this.contextmenu),this.domElement.removeEventListener("pointerdown",this.onPointerDown),this.domElement.removeEventListener("wheel",this.mousewheel),this.domElement.removeEventListener("touchstart",this.touchstart),this.domElement.removeEventListener("touchend",this.touchend),this.domElement.removeEventListener("touchmove",this.touchmove),this.domElement.ownerDocument.removeEventListener("pointermove",this.onPointerMove),this.domElement.ownerDocument.removeEventListener("pointerup",this.onPointerUp),window.removeEventListener("keydown",this.keydown),window.removeEventListener("keyup",this.keyup))}),this.object=e,this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.up0=this.object.up.clone(),this.zoom0=this.object.zoom,t!==void 0&&this.connect(t),this.update()}};import{Vector3 as pt,MOUSE as zt,TOUCH as kt,Quaternion as tl,PerspectiveCamera as Ao,OrthographicCamera as wo,Spherical as il,Vector2 as mt,Ray as vf,Plane as xf}from"three";var mf=Object.defineProperty,gf=(l,e,t)=>e in l?mf(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,ce=(l,e,t)=>(gf(l,typeof e!="symbol"?e+"":e,t),t),rs=new vf,nl=new xf,yf=Math.cos(70*(Math.PI/180)),sl=(l,e)=>(l%e+e)%e,Wi=class extends je{constructor(e,t){super(),ce(this,"object"),ce(this,"domElement"),ce(this,"enabled",!0),ce(this,"target",new pt),ce(this,"minDistance",0),ce(this,"maxDistance",1/0),ce(this,"minZoom",0),ce(this,"maxZoom",1/0),ce(this,"minPolarAngle",0),ce(this,"maxPolarAngle",Math.PI),ce(this,"minAzimuthAngle",-1/0),ce(this,"maxAzimuthAngle",1/0),ce(this,"enableDamping",!1),ce(this,"dampingFactor",.05),ce(this,"enableZoom",!0),ce(this,"zoomSpeed",1),ce(this,"enableRotate",!0),ce(this,"rotateSpeed",1),ce(this,"enablePan",!0),ce(this,"panSpeed",1),ce(this,"screenSpacePanning",!0),ce(this,"keyPanSpeed",7),ce(this,"zoomToCursor",!1),ce(this,"autoRotate",!1),ce(this,"autoRotateSpeed",2),ce(this,"reverseOrbit",!1),ce(this,"reverseHorizontalOrbit",!1),ce(this,"reverseVerticalOrbit",!1),ce(this,"keys",{LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"}),ce(this,"mouseButtons",{LEFT:zt.ROTATE,MIDDLE:zt.DOLLY,RIGHT:zt.PAN}),ce(this,"touches",{ONE:kt.ROTATE,TWO:kt.DOLLY_PAN}),ce(this,"target0"),ce(this,"position0"),ce(this,"zoom0"),ce(this,"_domElementKeyEvents",null),ce(this,"getPolarAngle"),ce(this,"getAzimuthalAngle"),ce(this,"setPolarAngle"),ce(this,"setAzimuthalAngle"),ce(this,"getDistance"),ce(this,"getZoomScale"),ce(this,"listenToKeyEvents"),ce(this,"stopListenToKeyEvents"),ce(this,"saveState"),ce(this,"reset"),ce(this,"update"),ce(this,"connect"),ce(this,"dispose"),ce(this,"dollyIn"),ce(this,"dollyOut"),ce(this,"getScale"),ce(this,"setScale"),this.object=e,this.domElement=t,this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this.getPolarAngle=()=>u.phi,this.getAzimuthalAngle=()=>u.theta,this.setPolarAngle=I=>{let $=sl(I,2*Math.PI),le=u.phi;le<0&&(le+=2*Math.PI),$<0&&($+=2*Math.PI);let me=Math.abs($-le);2*Math.PI-me<me&&($<le?$+=2*Math.PI:le+=2*Math.PI),c.phi=$-le,i.update()},this.setAzimuthalAngle=I=>{let $=sl(I,2*Math.PI),le=u.theta;le<0&&(le+=2*Math.PI),$<0&&($+=2*Math.PI);let me=Math.abs($-le);2*Math.PI-me<me&&($<le?$+=2*Math.PI:le+=2*Math.PI),c.theta=$-le,i.update()},this.getDistance=()=>i.object.position.distanceTo(i.target),this.listenToKeyEvents=I=>{I.addEventListener("keydown",gt),this._domElementKeyEvents=I},this.stopListenToKeyEvents=()=>{this._domElementKeyEvents.removeEventListener("keydown",gt),this._domElementKeyEvents=null},this.saveState=()=>{i.target0.copy(i.target),i.position0.copy(i.object.position),i.zoom0=i.object.zoom},this.reset=()=>{i.target.copy(i.target0),i.object.position.copy(i.position0),i.object.zoom=i.zoom0,i.object.updateProjectionMatrix(),i.dispatchEvent(n),i.update(),a=r.NONE},this.update=(()=>{let I=new pt,$=new pt(0,1,0),le=new tl().setFromUnitVectors(e.up,$),me=le.clone().invert(),Fe=new pt,Ye=new tl,Qe=2*Math.PI;return function(){let Or=i.object.position;le.setFromUnitVectors(e.up,$),me.copy(le).invert(),I.copy(Or).sub(i.target),I.applyQuaternion(le),u.setFromVector3(I),i.autoRotate&&a===r.NONE&&z(O()),i.enableDamping?(u.theta+=c.theta*i.dampingFactor,u.phi+=c.phi*i.dampingFactor):(u.theta+=c.theta,u.phi+=c.phi);let Lt=i.minAzimuthAngle,_t=i.maxAzimuthAngle;isFinite(Lt)&&isFinite(_t)&&(Lt<-Math.PI?Lt+=Qe:Lt>Math.PI&&(Lt-=Qe),_t<-Math.PI?_t+=Qe:_t>Math.PI&&(_t-=Qe),Lt<=_t?u.theta=Math.max(Lt,Math.min(_t,u.theta)):u.theta=u.theta>(Lt+_t)/2?Math.max(Lt,u.theta):Math.min(_t,u.theta)),u.phi=Math.max(i.minPolarAngle,Math.min(i.maxPolarAngle,u.phi)),u.makeSafe(),i.enableDamping===!0?i.target.addScaledVector(m,i.dampingFactor):i.target.add(m),i.zoomToCursor&&P||i.object.isOrthographicCamera?u.radius=ie(u.radius):u.radius=ie(u.radius*f),I.setFromSpherical(u),I.applyQuaternion(me),Or.copy(i.target).add(I),i.object.matrixAutoUpdate||i.object.updateMatrix(),i.object.lookAt(i.target),i.enableDamping===!0?(c.theta*=1-i.dampingFactor,c.phi*=1-i.dampingFactor,m.multiplyScalar(1-i.dampingFactor)):(c.set(0,0,0),m.set(0,0,0));let Ii=!1;if(i.zoomToCursor&&P){let Di=null;if(i.object instanceof Ao&&i.object.isPerspectiveCamera){let Oi=I.length();Di=ie(Oi*f);let mn=Oi-Di;i.object.position.addScaledVector(F,mn),i.object.updateMatrixWorld()}else if(i.object.isOrthographicCamera){let Oi=new pt(w.x,w.y,0);Oi.unproject(i.object),i.object.zoom=Math.max(i.minZoom,Math.min(i.maxZoom,i.object.zoom/f)),i.object.updateProjectionMatrix(),Ii=!0;let mn=new pt(w.x,w.y,0);mn.unproject(i.object),i.object.position.sub(mn).add(Oi),i.object.updateMatrixWorld(),Di=I.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),i.zoomToCursor=!1;Di!==null&&(i.screenSpacePanning?i.target.set(0,0,-1).transformDirection(i.object.matrix).multiplyScalar(Di).add(i.object.position):(rs.origin.copy(i.object.position),rs.direction.set(0,0,-1).transformDirection(i.object.matrix),Math.abs(i.object.up.dot(rs.direction))<yf?e.lookAt(i.target):(nl.setFromNormalAndCoplanarPoint(i.object.up,i.target),rs.intersectPlane(nl,i.target))))}else i.object instanceof wo&&i.object.isOrthographicCamera&&(Ii=f!==1,Ii&&(i.object.zoom=Math.max(i.minZoom,Math.min(i.maxZoom,i.object.zoom/f)),i.object.updateProjectionMatrix()));return f=1,P=!1,Ii||Fe.distanceToSquared(i.object.position)>h||8*(1-Ye.dot(i.object.quaternion))>h?(i.dispatchEvent(n),Fe.copy(i.object.position),Ye.copy(i.object.quaternion),Ii=!1,!0):!1}})(),this.connect=I=>{i.domElement=I,i.domElement.style.touchAction="none",i.domElement.addEventListener("contextmenu",$e),i.domElement.addEventListener("pointerdown",pe),i.domElement.addEventListener("pointercancel",Oe),i.domElement.addEventListener("wheel",lt)},this.dispose=()=>{var I,$,le,me,Fe,Ye;i.domElement&&(i.domElement.style.touchAction="auto"),(I=i.domElement)==null||I.removeEventListener("contextmenu",$e),($=i.domElement)==null||$.removeEventListener("pointerdown",pe),(le=i.domElement)==null||le.removeEventListener("pointercancel",Oe),(me=i.domElement)==null||me.removeEventListener("wheel",lt),(Fe=i.domElement)==null||Fe.ownerDocument.removeEventListener("pointermove",De),(Ye=i.domElement)==null||Ye.ownerDocument.removeEventListener("pointerup",Oe),i._domElementKeyEvents!==null&&i._domElementKeyEvents.removeEventListener("keydown",gt)};let i=this,n={type:"change"},s={type:"start"},o={type:"end"},r={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},a=r.NONE,h=1e-6,u=new il,c=new il,f=1,m=new pt,y=new mt,p=new mt,d=new mt,A=new mt,x=new mt,v=new mt,g=new mt,T=new mt,S=new mt,F=new pt,w=new mt,P=!1,E=[],R={};function O(){return 2*Math.PI/60/60*i.autoRotateSpeed}function C(){return Math.pow(.95,i.zoomSpeed)}function z(I){i.reverseOrbit||i.reverseHorizontalOrbit?c.theta+=I:c.theta-=I}function V(I){i.reverseOrbit||i.reverseVerticalOrbit?c.phi+=I:c.phi-=I}let j=(()=>{let I=new pt;return function(le,me){I.setFromMatrixColumn(me,0),I.multiplyScalar(-le),m.add(I)}})(),ee=(()=>{let I=new pt;return function(le,me){i.screenSpacePanning===!0?I.setFromMatrixColumn(me,1):(I.setFromMatrixColumn(me,0),I.crossVectors(i.object.up,I)),I.multiplyScalar(le),m.add(I)}})(),q=(()=>{let I=new pt;return function(le,me){let Fe=i.domElement;if(Fe&&i.object instanceof Ao&&i.object.isPerspectiveCamera){let Ye=i.object.position;I.copy(Ye).sub(i.target);let Qe=I.length();Qe*=Math.tan(i.object.fov/2*Math.PI/180),j(2*le*Qe/Fe.clientHeight,i.object.matrix),ee(2*me*Qe/Fe.clientHeight,i.object.matrix)}else Fe&&i.object instanceof wo&&i.object.isOrthographicCamera?(j(le*(i.object.right-i.object.left)/i.object.zoom/Fe.clientWidth,i.object.matrix),ee(me*(i.object.top-i.object.bottom)/i.object.zoom/Fe.clientHeight,i.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),i.enablePan=!1)}})();function X(I){i.object instanceof Ao&&i.object.isPerspectiveCamera||i.object instanceof wo&&i.object.isOrthographicCamera?f=I:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),i.enableZoom=!1)}function Q(I){X(f/I)}function Z(I){X(f*I)}function te(I){if(!i.zoomToCursor||!i.domElement)return;P=!0;let $=i.domElement.getBoundingClientRect(),le=I.clientX-$.left,me=I.clientY-$.top,Fe=$.width,Ye=$.height;w.x=le/Fe*2-1,w.y=-(me/Ye)*2+1,F.set(w.x,w.y,1).unproject(i.object).sub(i.object.position).normalize()}function ie(I){return Math.max(i.minDistance,Math.min(i.maxDistance,I))}function D(I){y.set(I.clientX,I.clientY)}function N(I){te(I),g.set(I.clientX,I.clientY)}function _(I){A.set(I.clientX,I.clientY)}function M(I){p.set(I.clientX,I.clientY),d.subVectors(p,y).multiplyScalar(i.rotateSpeed);let $=i.domElement;$&&(z(2*Math.PI*d.x/$.clientHeight),V(2*Math.PI*d.y/$.clientHeight)),y.copy(p),i.update()}function b(I){T.set(I.clientX,I.clientY),S.subVectors(T,g),S.y>0?Q(C()):S.y<0&&Z(C()),g.copy(T),i.update()}function H(I){x.set(I.clientX,I.clientY),v.subVectors(x,A).multiplyScalar(i.panSpeed),q(v.x,v.y),A.copy(x),i.update()}function Y(I){te(I),I.deltaY<0?Z(C()):I.deltaY>0&&Q(C()),i.update()}function B(I){let $=!1;switch(I.code){case i.keys.UP:q(0,i.keyPanSpeed),$=!0;break;case i.keys.BOTTOM:q(0,-i.keyPanSpeed),$=!0;break;case i.keys.LEFT:q(i.keyPanSpeed,0),$=!0;break;case i.keys.RIGHT:q(-i.keyPanSpeed,0),$=!0;break}$&&(I.preventDefault(),i.update())}function W(){if(E.length==1)y.set(E[0].pageX,E[0].pageY);else{let I=.5*(E[0].pageX+E[1].pageX),$=.5*(E[0].pageY+E[1].pageY);y.set(I,$)}}function ne(){if(E.length==1)A.set(E[0].pageX,E[0].pageY);else{let I=.5*(E[0].pageX+E[1].pageX),$=.5*(E[0].pageY+E[1].pageY);A.set(I,$)}}function se(){let I=E[0].pageX-E[1].pageX,$=E[0].pageY-E[1].pageY,le=Math.sqrt(I*I+$*$);g.set(0,le)}function G(){i.enableZoom&&se(),i.enablePan&&ne()}function K(){i.enableZoom&&se(),i.enableRotate&&W()}function oe(I){if(E.length==1)p.set(I.pageX,I.pageY);else{let le=Qt(I),me=.5*(I.pageX+le.x),Fe=.5*(I.pageY+le.y);p.set(me,Fe)}d.subVectors(p,y).multiplyScalar(i.rotateSpeed);let $=i.domElement;$&&(z(2*Math.PI*d.x/$.clientHeight),V(2*Math.PI*d.y/$.clientHeight)),y.copy(p)}function re(I){if(E.length==1)x.set(I.pageX,I.pageY);else{let $=Qt(I),le=.5*(I.pageX+$.x),me=.5*(I.pageY+$.y);x.set(le,me)}v.subVectors(x,A).multiplyScalar(i.panSpeed),q(v.x,v.y),A.copy(x)}function U(I){let $=Qt(I),le=I.pageX-$.x,me=I.pageY-$.y,Fe=Math.sqrt(le*le+me*me);T.set(0,Fe),S.set(0,Math.pow(T.y/g.y,i.zoomSpeed)),Q(S.y),g.copy(T)}function L(I){i.enableZoom&&U(I),i.enablePan&&re(I)}function ae(I){i.enableZoom&&U(I),i.enableRotate&&oe(I)}function pe(I){var $,le;i.enabled!==!1&&(E.length===0&&(($=i.domElement)==null||$.ownerDocument.addEventListener("pointermove",De),(le=i.domElement)==null||le.ownerDocument.addEventListener("pointerup",Oe)),vt(I),I.pointerType==="touch"?tt(I):Le(I))}function De(I){i.enabled!==!1&&(I.pointerType==="touch"?ct(I):We(I))}function Oe(I){var $,le,me;pi(I),E.length===0&&(($=i.domElement)==null||$.releasePointerCapture(I.pointerId),(le=i.domElement)==null||le.ownerDocument.removeEventListener("pointermove",De),(me=i.domElement)==null||me.ownerDocument.removeEventListener("pointerup",Oe)),i.dispatchEvent(o),a=r.NONE}function Le(I){let $;switch(I.button){case 0:$=i.mouseButtons.LEFT;break;case 1:$=i.mouseButtons.MIDDLE;break;case 2:$=i.mouseButtons.RIGHT;break;default:$=-1}switch($){case zt.DOLLY:if(i.enableZoom===!1)return;N(I),a=r.DOLLY;break;case zt.ROTATE:if(I.ctrlKey||I.metaKey||I.shiftKey){if(i.enablePan===!1)return;_(I),a=r.PAN}else{if(i.enableRotate===!1)return;D(I),a=r.ROTATE}break;case zt.PAN:if(I.ctrlKey||I.metaKey||I.shiftKey){if(i.enableRotate===!1)return;D(I),a=r.ROTATE}else{if(i.enablePan===!1)return;_(I),a=r.PAN}break;default:a=r.NONE}a!==r.NONE&&i.dispatchEvent(s)}function We(I){if(i.enabled!==!1)switch(a){case r.ROTATE:if(i.enableRotate===!1)return;M(I);break;case r.DOLLY:if(i.enableZoom===!1)return;b(I);break;case r.PAN:if(i.enablePan===!1)return;H(I);break}}function lt(I){i.enabled===!1||i.enableZoom===!1||a!==r.NONE&&a!==r.ROTATE||(I.preventDefault(),i.dispatchEvent(s),Y(I),i.dispatchEvent(o))}function gt(I){i.enabled===!1||i.enablePan===!1||B(I)}function tt(I){switch(mi(I),E.length){case 1:switch(i.touches.ONE){case kt.ROTATE:if(i.enableRotate===!1)return;W(),a=r.TOUCH_ROTATE;break;case kt.PAN:if(i.enablePan===!1)return;ne(),a=r.TOUCH_PAN;break;default:a=r.NONE}break;case 2:switch(i.touches.TWO){case kt.DOLLY_PAN:if(i.enableZoom===!1&&i.enablePan===!1)return;G(),a=r.TOUCH_DOLLY_PAN;break;case kt.DOLLY_ROTATE:if(i.enableZoom===!1&&i.enableRotate===!1)return;K(),a=r.TOUCH_DOLLY_ROTATE;break;default:a=r.NONE}break;default:a=r.NONE}a!==r.NONE&&i.dispatchEvent(s)}function ct(I){switch(mi(I),a){case r.TOUCH_ROTATE:if(i.enableRotate===!1)return;oe(I),i.update();break;case r.TOUCH_PAN:if(i.enablePan===!1)return;re(I),i.update();break;case r.TOUCH_DOLLY_PAN:if(i.enableZoom===!1&&i.enablePan===!1)return;L(I),i.update();break;case r.TOUCH_DOLLY_ROTATE:if(i.enableZoom===!1&&i.enableRotate===!1)return;ae(I),i.update();break;default:a=r.NONE}}function $e(I){i.enabled!==!1&&I.preventDefault()}function vt(I){E.push(I)}function pi(I){delete R[I.pointerId];for(let $=0;$<E.length;$++)if(E[$].pointerId==I.pointerId){E.splice($,1);return}}function mi(I){let $=R[I.pointerId];$===void 0&&($=new mt,R[I.pointerId]=$),$.set(I.pageX,I.pageY)}function Qt(I){let $=I.pointerId===E[0].pointerId?E[1]:E[0];return R[$.pointerId]}this.dollyIn=(I=C())=>{Z(I),i.update()},this.dollyOut=(I=C())=>{Q(I),i.update()},this.getScale=()=>f,this.setScale=I=>{X(I),i.update()},this.getZoomScale=()=>C(),t!==void 0&&this.connect(t),this.update()}},as=class extends Wi{constructor(e,t){super(e,t),this.screenSpacePanning=!1,this.mouseButtons.LEFT=zt.PAN,this.mouseButtons.RIGHT=zt.ROTATE,this.touches.ONE=kt.PAN,this.touches.TWO=kt.DOLLY_ROTATE}};import{Quaternion as ol,Vector3 as bo}from"three";var Af=Object.defineProperty,wf=(l,e,t)=>e in l?Af(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Me=(l,e,t)=>(wf(l,typeof e!="symbol"?e+"":e,t),t);function rl(l){l.preventDefault()}var ls=class extends je{constructor(e,t){super(),Me(this,"object"),Me(this,"domElement",null),Me(this,"movementSpeed",1),Me(this,"rollSpeed",.005),Me(this,"dragToLook",!1),Me(this,"autoForward",!1),Me(this,"changeEvent",{type:"change"}),Me(this,"EPS",1e-6),Me(this,"tmpQuaternion",new ol),Me(this,"mouseStatus",0),Me(this,"movementSpeedMultiplier",1),Me(this,"moveState",{up:0,down:0,left:0,right:0,forward:0,back:0,pitchUp:0,pitchDown:0,yawLeft:0,yawRight:0,rollLeft:0,rollRight:0}),Me(this,"moveVector",new bo(0,0,0)),Me(this,"rotationVector",new bo(0,0,0)),Me(this,"keydown",i=>{if(!i.altKey){switch(i.code){case"ShiftLeft":case"ShiftRight":this.movementSpeedMultiplier=.1;break;case"KeyW":this.moveState.forward=1;break;case"KeyS":this.moveState.back=1;break;case"KeyA":this.moveState.left=1;break;case"KeyD":this.moveState.right=1;break;case"KeyR":this.moveState.up=1;break;case"KeyF":this.moveState.down=1;break;case"ArrowUp":this.moveState.pitchUp=1;break;case"ArrowDown":this.moveState.pitchDown=1;break;case"ArrowLeft":this.moveState.yawLeft=1;break;case"ArrowRight":this.moveState.yawRight=1;break;case"KeyQ":this.moveState.rollLeft=1;break;case"KeyE":this.moveState.rollRight=1;break}this.updateMovementVector(),this.updateRotationVector()}}),Me(this,"keyup",i=>{switch(i.code){case"ShiftLeft":case"ShiftRight":this.movementSpeedMultiplier=1;break;case"KeyW":this.moveState.forward=0;break;case"KeyS":this.moveState.back=0;break;case"KeyA":this.moveState.left=0;break;case"KeyD":this.moveState.right=0;break;case"KeyR":this.moveState.up=0;break;case"KeyF":this.moveState.down=0;break;case"ArrowUp":this.moveState.pitchUp=0;break;case"ArrowDown":this.moveState.pitchDown=0;break;case"ArrowLeft":this.moveState.yawLeft=0;break;case"ArrowRight":this.moveState.yawRight=0;break;case"KeyQ":this.moveState.rollLeft=0;break;case"KeyE":this.moveState.rollRight=0;break}this.updateMovementVector(),this.updateRotationVector()}),Me(this,"pointerdown",i=>{if(this.dragToLook)this.mouseStatus++;else{switch(i.button){case 0:this.moveState.forward=1;break;case 2:this.moveState.back=1;break}this.updateMovementVector()}}),Me(this,"pointermove",i=>{if(!this.dragToLook||this.mouseStatus>0){let n=this.getContainerDimensions(),s=n.size[0]/2,o=n.size[1]/2;this.moveState.yawLeft=-(i.pageX-n.offset[0]-s)/s,this.moveState.pitchDown=(i.pageY-n.offset[1]-o)/o,this.updateRotationVector()}}),Me(this,"pointerup",i=>{if(this.dragToLook)this.mouseStatus--,this.moveState.yawLeft=this.moveState.pitchDown=0;else{switch(i.button){case 0:this.moveState.forward=0;break;case 2:this.moveState.back=0;break}this.updateMovementVector()}this.updateRotationVector()}),Me(this,"lastQuaternion",new ol),Me(this,"lastPosition",new bo),Me(this,"update",i=>{let n=i*this.movementSpeed,s=i*this.rollSpeed;this.object.translateX(this.moveVector.x*n),this.object.translateY(this.moveVector.y*n),this.object.translateZ(this.moveVector.z*n),this.tmpQuaternion.set(this.rotationVector.x*s,this.rotationVector.y*s,this.rotationVector.z*s,1).normalize(),this.object.quaternion.multiply(this.tmpQuaternion),(this.lastPosition.distanceToSquared(this.object.position)>this.EPS||8*(1-this.lastQuaternion.dot(this.object.quaternion))>this.EPS)&&(this.dispatchEvent(this.changeEvent),this.lastQuaternion.copy(this.object.quaternion),this.lastPosition.copy(this.object.position))}),Me(this,"updateMovementVector",()=>{let i=this.moveState.forward||this.autoForward&&!this.moveState.back?1:0;this.moveVector.x=-this.moveState.left+this.moveState.right,this.moveVector.y=-this.moveState.down+this.moveState.up,this.moveVector.z=-i+this.moveState.back}),Me(this,"updateRotationVector",()=>{this.rotationVector.x=-this.moveState.pitchDown+this.moveState.pitchUp,this.rotationVector.y=-this.moveState.yawRight+this.moveState.yawLeft,this.rotationVector.z=-this.moveState.rollRight+this.moveState.rollLeft}),Me(this,"getContainerDimensions",()=>this.domElement!=document&&!(this.domElement instanceof Document)?{size:[this.domElement.offsetWidth,this.domElement.offsetHeight],offset:[this.domElement.offsetLeft,this.domElement.offsetTop]}:{size:[window.innerWidth,window.innerHeight],offset:[0,0]}),Me(this,"connect",i=>{this.domElement=i,i instanceof Document||i.setAttribute("tabindex",-1),this.domElement.addEventListener("contextmenu",rl),this.domElement.addEventListener("pointermove",this.pointermove),this.domElement.addEventListener("pointerdown",this.pointerdown),this.domElement.addEventListener("pointerup",this.pointerup),window.addEventListener("keydown",this.keydown),window.addEventListener("keyup",this.keyup)}),Me(this,"dispose",()=>{this.domElement.removeEventListener("contextmenu",rl),this.domElement.removeEventListener("pointermove",this.pointermove),this.domElement.removeEventListener("pointerdown",this.pointerdown),this.domElement.removeEventListener("pointerup",this.pointerup),window.removeEventListener("keydown",this.keydown),window.removeEventListener("keyup",this.keyup)}),this.object=e,t!==void 0&&this.connect(t),this.updateMovementVector(),this.updateRotationVector()}};import{ShaderMaterial as al,UniformsUtils as Lf}from"three";import{OrthographicCamera as Sf,PlaneGeometry as Ef,Mesh as Mf}from"three";var bf=Object.defineProperty,Tf=(l,e,t)=>e in l?bf(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,si=(l,e,t)=>(Tf(l,typeof e!="symbol"?e+"":e,t),t),Re=class{constructor(){si(this,"enabled",!0),si(this,"needsSwap",!0),si(this,"clear",!1),si(this,"renderToScreen",!1)}setSize(e,t){}render(e,t,i,n,s){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},ze=class{constructor(e){si(this,"camera",new Sf(-1,1,1,-1,0,1)),si(this,"geometry",new Ef(2,2)),si(this,"mesh"),this.mesh=new Mf(this.geometry,e)}get material(){return this.mesh.material}set material(e){this.mesh.material=e}dispose(){this.mesh.geometry.dispose()}render(e){e.render(this.mesh,this.camera)}};var Pf=Object.defineProperty,Ff=(l,e,t)=>e in l?Pf(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,cs=(l,e,t)=>(Ff(l,typeof e!="symbol"?e+"":e,t),t),oi=class extends Re{constructor(e,t="tDiffuse"){super(),cs(this,"textureID"),cs(this,"uniforms"),cs(this,"material"),cs(this,"fsQuad"),this.textureID=t,e instanceof al?(this.uniforms=e.uniforms,this.material=e):(this.uniforms=Lf.clone(e.uniforms),this.material=new al({defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new ze(this.material)}render(e,t,i){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=i.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.fsQuad.dispose(),this.material.dispose()}};import{UniformsUtils as Cf,ShaderMaterial as If,MathUtils as nt,DataTexture as Df,RedFormat as Of,FloatType as Nf}from"three";var hs={uniforms:{tDiffuse:{value:null},tDisp:{value:null},byp:{value:0},amount:{value:.08},angle:{value:.02},seed:{value:.02},seed_x:{value:.02},seed_y:{value:.02},distortion_x:{value:.5},distortion_y:{value:.6},col_s:{value:.05}},vertexShader:`
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}
	`,fragmentShader:`
		uniform int byp; //should we apply the glitch ?
		uniform sampler2D tDiffuse;
		uniform sampler2D tDisp;
		uniform float amount;
		uniform float angle;
		uniform float seed;
		uniform float seed_x;
		uniform float seed_y;
		uniform float distortion_x;
		uniform float distortion_y;
		uniform float col_s;

		varying vec2 vUv;

		float rand(vec2 co){
			return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
		}

		void main() {
			if(byp<1) {
				vec2 p = vUv;
				float xs = floor(gl_FragCoord.x / 0.5);
				float ys = floor(gl_FragCoord.y / 0.5);
		//based on staffantans glitch shader for unity https://github.com/staffantan/unityglitch
				vec4 normal = texture2D (tDisp, p*seed*seed);
				if(p.y<distortion_x+col_s && p.y>distortion_x-col_s*seed) {
					if(seed_x>0.){
						p.y = 1. - (p.y + distortion_y);
					}
					else {
						p.y = distortion_y;
					}
				}
				if(p.x<distortion_y+col_s && p.x>distortion_y-col_s*seed) {
					if(seed_y>0.){
						p.x=distortion_x;
					}
					else {
						p.x = 1. - (p.x + distortion_x);
					}
				}
				p.x+=normal.x*seed_x*(seed/5.);
				p.y+=normal.y*seed_y*(seed/5.);
		//base from RGB shift shader
				vec2 offset = amount * vec2( cos(angle), sin(angle));
				vec4 cr = texture2D(tDiffuse, p + offset);
				vec4 cga = texture2D(tDiffuse, p);
				vec4 cb = texture2D(tDiffuse, p - offset);
				gl_FragColor = vec4(cr.r, cga.g, cb.b, cga.a);
		//add noise
				vec4 snow = 200.*amount*vec4(rand(vec2(xs * seed,ys * seed*50.))*0.2);
				gl_FragColor = gl_FragColor+ snow;
			}
			else {
				gl_FragColor=texture2D (tDiffuse, vUv);
			}
		}
`};var _f=Object.defineProperty,Rf=(l,e,t)=>e in l?_f(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Ti=(l,e,t)=>(Rf(l,typeof e!="symbol"?e+"":e,t),t),us=class extends Re{constructor(e=64){super(),Ti(this,"material"),Ti(this,"fsQuad"),Ti(this,"goWild"),Ti(this,"curF"),Ti(this,"randX"),Ti(this,"uniforms"),this.uniforms=Cf.clone(hs.uniforms),this.uniforms.tDisp.value=this.generateHeightmap(e),this.material=new If({uniforms:this.uniforms,vertexShader:hs.vertexShader,fragmentShader:hs.fragmentShader}),this.fsQuad=new ze(this.material),this.goWild=!1,this.curF=0,this.generateTrigger()}render(e,t,i){this.uniforms.tDiffuse.value=i.texture,this.uniforms.seed.value=Math.random(),this.uniforms.byp.value=0,this.curF%this.randX==0||this.goWild==!0?(this.uniforms.amount.value=Math.random()/30,this.uniforms.angle.value=nt.randFloat(-Math.PI,Math.PI),this.uniforms.seed_x.value=nt.randFloat(-1,1),this.uniforms.seed_y.value=nt.randFloat(-1,1),this.uniforms.distortion_x.value=nt.randFloat(0,1),this.uniforms.distortion_y.value=nt.randFloat(0,1),this.curF=0,this.generateTrigger()):this.curF%this.randX<this.randX/5?(this.uniforms.amount.value=Math.random()/90,this.uniforms.angle.value=nt.randFloat(-Math.PI,Math.PI),this.uniforms.distortion_x.value=nt.randFloat(0,1),this.uniforms.distortion_y.value=nt.randFloat(0,1),this.uniforms.seed_x.value=nt.randFloat(-.3,.3),this.uniforms.seed_y.value=nt.randFloat(-.3,.3)):this.goWild==!1&&(this.uniforms.byp.value=1),this.curF++,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(),this.fsQuad.render(e))}generateTrigger(){this.randX=nt.randInt(120,240)}generateHeightmap(e){let t=new Float32Array(e*e),i=e*e;for(let s=0;s<i;s++){let o=nt.randFloat(0,1);t[s]=o}let n=new Df(t,e,e,Of,Nf);return n.needsUpdate=!0,n}};import{UniformsUtils as zf,ShaderMaterial as kf}from"three";var Qi={uniforms:{tDiffuse:{value:null},shape:{value:1},radius:{value:4},rotateR:{value:Math.PI/12*1},rotateG:{value:Math.PI/12*2},rotateB:{value:Math.PI/12*3},scatter:{value:0},width:{value:1},height:{value:1},blending:{value:1},blendingMode:{value:1},greyscale:{value:!1},disable:{value:!1}},vertexShader:`
    varying vec2 vUV;

    void main() {

    	vUV = uv;
    	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);

    }
  `,fragmentShader:`
    #define SQRT2_MINUS_ONE 0.41421356
    #define SQRT2_HALF_MINUS_ONE 0.20710678
    #define PI2 6.28318531
    #define SHAPE_DOT 1
    #define SHAPE_ELLIPSE 2
    #define SHAPE_LINE 3
    #define SHAPE_SQUARE 4
    #define BLENDING_LINEAR 1
    #define BLENDING_MULTIPLY 2
    #define BLENDING_ADD 3
    #define BLENDING_LIGHTER 4
    #define BLENDING_DARKER 5
    uniform sampler2D tDiffuse;
    uniform float radius;
    uniform float rotateR;
    uniform float rotateG;
    uniform float rotateB;
    uniform float scatter;
    uniform float width;
    uniform float height;
    uniform int shape;
    uniform bool disable;
    uniform float blending;
    uniform int blendingMode;
    varying vec2 vUV;
    uniform bool greyscale;
    const int samples = 8;

    float blend( float a, float b, float t ) {

    // linear blend
    	return a * ( 1.0 - t ) + b * t;

    }

    float hypot( float x, float y ) {

    // vector magnitude
    	return sqrt( x * x + y * y );

    }

    float rand( vec2 seed ){

    // get pseudo-random number
    return fract( sin( dot( seed.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );

    }

    float distanceToDotRadius( float channel, vec2 coord, vec2 normal, vec2 p, float angle, float rad_max ) {

    // apply shape-specific transforms
    	float dist = hypot( coord.x - p.x, coord.y - p.y );
    	float rad = channel;

    	if ( shape == SHAPE_DOT ) {

    		rad = pow( abs( rad ), 1.125 ) * rad_max;

    	} else if ( shape == SHAPE_ELLIPSE ) {

    		rad = pow( abs( rad ), 1.125 ) * rad_max;

    		if ( dist != 0.0 ) {
    			float dot_p = abs( ( p.x - coord.x ) / dist * normal.x + ( p.y - coord.y ) / dist * normal.y );
    			dist = ( dist * ( 1.0 - SQRT2_HALF_MINUS_ONE ) ) + dot_p * dist * SQRT2_MINUS_ONE;
    		}

    	} else if ( shape == SHAPE_LINE ) {

    		rad = pow( abs( rad ), 1.5) * rad_max;
    		float dot_p = ( p.x - coord.x ) * normal.x + ( p.y - coord.y ) * normal.y;
    		dist = hypot( normal.x * dot_p, normal.y * dot_p );

    	} else if ( shape == SHAPE_SQUARE ) {

    		float theta = atan( p.y - coord.y, p.x - coord.x ) - angle;
    		float sin_t = abs( sin( theta ) );
    		float cos_t = abs( cos( theta ) );
    		rad = pow( abs( rad ), 1.4 );
    		rad = rad_max * ( rad + ( ( sin_t > cos_t ) ? rad - sin_t * rad : rad - cos_t * rad ) );

    	}

    	return rad - dist;

    }

    struct Cell {

    // grid sample positions
    	vec2 normal;
    	vec2 p1;
    	vec2 p2;
    	vec2 p3;
    	vec2 p4;
    	float samp2;
    	float samp1;
    	float samp3;
    	float samp4;

    };

    vec4 getSample( vec2 point ) {

    // multi-sampled point
    	vec4 tex = texture2D( tDiffuse, vec2( point.x / width, point.y / height ) );
    	float base = rand( vec2( floor( point.x ), floor( point.y ) ) ) * PI2;
    	float step = PI2 / float( samples );
    	float dist = radius * 0.66;

    	for ( int i = 0; i < samples; ++i ) {

    		float r = base + step * float( i );
    		vec2 coord = point + vec2( cos( r ) * dist, sin( r ) * dist );
    		tex += texture2D( tDiffuse, vec2( coord.x / width, coord.y / height ) );

    	}

    	tex /= float( samples ) + 1.0;
    	return tex;

    }

    float getDotColour( Cell c, vec2 p, int channel, float angle, float aa ) {

    // get colour for given point
    	float dist_c_1, dist_c_2, dist_c_3, dist_c_4, res;

    	if ( channel == 0 ) {

    		c.samp1 = getSample( c.p1 ).r;
    		c.samp2 = getSample( c.p2 ).r;
    		c.samp3 = getSample( c.p3 ).r;
    		c.samp4 = getSample( c.p4 ).r;

    	} else if (channel == 1) {

    		c.samp1 = getSample( c.p1 ).g;
    		c.samp2 = getSample( c.p2 ).g;
    		c.samp3 = getSample( c.p3 ).g;
    		c.samp4 = getSample( c.p4 ).g;

    	} else {

    		c.samp1 = getSample( c.p1 ).b;
    		c.samp3 = getSample( c.p3 ).b;
    		c.samp2 = getSample( c.p2 ).b;
    		c.samp4 = getSample( c.p4 ).b;

    	}

    	dist_c_1 = distanceToDotRadius( c.samp1, c.p1, c.normal, p, angle, radius );
    	dist_c_2 = distanceToDotRadius( c.samp2, c.p2, c.normal, p, angle, radius );
    	dist_c_3 = distanceToDotRadius( c.samp3, c.p3, c.normal, p, angle, radius );
    	dist_c_4 = distanceToDotRadius( c.samp4, c.p4, c.normal, p, angle, radius );
    	res = ( dist_c_1 > 0.0 ) ? clamp( dist_c_1 / aa, 0.0, 1.0 ) : 0.0;
    	res += ( dist_c_2 > 0.0 ) ? clamp( dist_c_2 / aa, 0.0, 1.0 ) : 0.0;
    	res += ( dist_c_3 > 0.0 ) ? clamp( dist_c_3 / aa, 0.0, 1.0 ) : 0.0;
    	res += ( dist_c_4 > 0.0 ) ? clamp( dist_c_4 / aa, 0.0, 1.0 ) : 0.0;
    	res = clamp( res, 0.0, 1.0 );

    	return res;

    }

    Cell getReferenceCell( vec2 p, vec2 origin, float grid_angle, float step ) {

    // get containing cell
    	Cell c;

    // calc grid
    	vec2 n = vec2( cos( grid_angle ), sin( grid_angle ) );
    	float threshold = step * 0.5;
    	float dot_normal = n.x * ( p.x - origin.x ) + n.y * ( p.y - origin.y );
    	float dot_line = -n.y * ( p.x - origin.x ) + n.x * ( p.y - origin.y );
    	vec2 offset = vec2( n.x * dot_normal, n.y * dot_normal );
    	float offset_normal = mod( hypot( offset.x, offset.y ), step );
    	float normal_dir = ( dot_normal < 0.0 ) ? 1.0 : -1.0;
    	float normal_scale = ( ( offset_normal < threshold ) ? -offset_normal : step - offset_normal ) * normal_dir;
    	float offset_line = mod( hypot( ( p.x - offset.x ) - origin.x, ( p.y - offset.y ) - origin.y ), step );
    	float line_dir = ( dot_line < 0.0 ) ? 1.0 : -1.0;
    	float line_scale = ( ( offset_line < threshold ) ? -offset_line : step - offset_line ) * line_dir;

    // get closest corner
    	c.normal = n;
    	c.p1.x = p.x - n.x * normal_scale + n.y * line_scale;
    	c.p1.y = p.y - n.y * normal_scale - n.x * line_scale;

    // scatter
    	if ( scatter != 0.0 ) {

    		float off_mag = scatter * threshold * 0.5;
    		float off_angle = rand( vec2( floor( c.p1.x ), floor( c.p1.y ) ) ) * PI2;
    		c.p1.x += cos( off_angle ) * off_mag;
    		c.p1.y += sin( off_angle ) * off_mag;

    	}

    // find corners
    	float normal_step = normal_dir * ( ( offset_normal < threshold ) ? step : -step );
    	float line_step = line_dir * ( ( offset_line < threshold ) ? step : -step );
    	c.p2.x = c.p1.x - n.x * normal_step;
    	c.p2.y = c.p1.y - n.y * normal_step;
    	c.p3.x = c.p1.x + n.y * line_step;
    	c.p3.y = c.p1.y - n.x * line_step;
    	c.p4.x = c.p1.x - n.x * normal_step + n.y * line_step;
    	c.p4.y = c.p1.y - n.y * normal_step - n.x * line_step;

    	return c;

    }

    float blendColour( float a, float b, float t ) {

    // blend colours
    	if ( blendingMode == BLENDING_LINEAR ) {
    		return blend( a, b, 1.0 - t );
    	} else if ( blendingMode == BLENDING_ADD ) {
    		return blend( a, min( 1.0, a + b ), t );
    	} else if ( blendingMode == BLENDING_MULTIPLY ) {
    		return blend( a, max( 0.0, a * b ), t );
    	} else if ( blendingMode == BLENDING_LIGHTER ) {
    		return blend( a, max( a, b ), t );
    	} else if ( blendingMode == BLENDING_DARKER ) {
    		return blend( a, min( a, b ), t );
    	} else {
    		return blend( a, b, 1.0 - t );
    	}

    }

    void main() {

    	if ( ! disable ) {

    // setup
    		vec2 p = vec2( vUV.x * width, vUV.y * height );
    		vec2 origin = vec2( 0, 0 );
    		float aa = ( radius < 2.5 ) ? radius * 0.5 : 1.25;

    // get channel samples
    		Cell cell_r = getReferenceCell( p, origin, rotateR, radius );
    		Cell cell_g = getReferenceCell( p, origin, rotateG, radius );
    		Cell cell_b = getReferenceCell( p, origin, rotateB, radius );
    		float r = getDotColour( cell_r, p, 0, rotateR, aa );
    		float g = getDotColour( cell_g, p, 1, rotateG, aa );
    		float b = getDotColour( cell_b, p, 2, rotateB, aa );

    // blend with original
    		vec4 colour = texture2D( tDiffuse, vUV );
    		r = blendColour( r, colour.r, blending );
    		g = blendColour( g, colour.g, blending );
    		b = blendColour( b, colour.b, blending );

    		if ( greyscale ) {
    			r = g = b = (r + b + g) / 3.0;
    		}

    		gl_FragColor = vec4( r, g, b, 1.0 );

    	} else {

    		gl_FragColor = texture2D( tDiffuse, vUV );

    	}

    }
  `};var Uf=Object.defineProperty,Bf=(l,e,t)=>e in l?Uf(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,To=(l,e,t)=>(Bf(l,typeof e!="symbol"?e+"":e,t),t),fs=class extends Re{constructor(e,t,i){super(),To(this,"material"),To(this,"fsQuad"),To(this,"uniforms"),Qi===void 0&&console.error("THREE.HalftonePass requires HalftoneShader"),this.uniforms=zf.clone(Qi.uniforms),this.material=new kf({uniforms:this.uniforms,fragmentShader:Qi.fragmentShader,vertexShader:Qi.vertexShader}),this.uniforms.width.value=e,this.uniforms.height.value=t;for(let n in i)i.hasOwnProperty(n)&&this.uniforms.hasOwnProperty(n)&&(this.uniforms[n].value=i[n]);this.fsQuad=new ze(this.material)}render(e,t,i){this.material.uniforms.tDiffuse.value=i.texture,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(),this.fsQuad.render(e))}setSize(e,t){this.uniforms.width.value=e,this.uniforms.height.value=t}};import{WebGLRenderTarget as ll,Texture as cl,LinearFilter as Xf,NearestFilter as hl,UniformsUtils as Eo,ShaderMaterial as Mo}from"three";import{Vector2 as So}from"three";var Si={defines:{SMAA_THRESHOLD:"0.1"},uniforms:{tDiffuse:{value:null},resolution:{value:new So(1/1024,1/512)}},vertexShader:`
    uniform vec2 resolution;

    varying vec2 vUv;
    varying vec4 vOffset[ 3 ];

    void SMAAEdgeDetectionVS( vec2 texcoord ) {
    	vOffset[ 0 ] = texcoord.xyxy + resolution.xyxy * vec4( -1.0, 0.0, 0.0,  1.0 ); // WebGL port note: Changed sign in W component
    	vOffset[ 1 ] = texcoord.xyxy + resolution.xyxy * vec4(  1.0, 0.0, 0.0, -1.0 ); // WebGL port note: Changed sign in W component
    	vOffset[ 2 ] = texcoord.xyxy + resolution.xyxy * vec4( -2.0, 0.0, 0.0,  2.0 ); // WebGL port note: Changed sign in W component
    }

    void main() {

    	vUv = uv;

    	SMAAEdgeDetectionVS( vUv );

    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;

    varying vec2 vUv;
    varying vec4 vOffset[ 3 ];

    vec4 SMAAColorEdgeDetectionPS( vec2 texcoord, vec4 offset[3], sampler2D colorTex ) {
    	vec2 threshold = vec2( SMAA_THRESHOLD, SMAA_THRESHOLD );

    // Calculate color deltas:
    	vec4 delta;
    	vec3 C = texture2D( colorTex, texcoord ).rgb;

    	vec3 Cleft = texture2D( colorTex, offset[0].xy ).rgb;
    	vec3 t = abs( C - Cleft );
    	delta.x = max( max( t.r, t.g ), t.b );

    	vec3 Ctop = texture2D( colorTex, offset[0].zw ).rgb;
    	t = abs( C - Ctop );
    	delta.y = max( max( t.r, t.g ), t.b );

    // We do the usual threshold:
    	vec2 edges = step( threshold, delta.xy );

    // Then discard if there is no edge:
    	if ( dot( edges, vec2( 1.0, 1.0 ) ) == 0.0 )
    		discard;

    // Calculate right and bottom deltas:
    	vec3 Cright = texture2D( colorTex, offset[1].xy ).rgb;
    	t = abs( C - Cright );
    	delta.z = max( max( t.r, t.g ), t.b );

    	vec3 Cbottom  = texture2D( colorTex, offset[1].zw ).rgb;
    	t = abs( C - Cbottom );
    	delta.w = max( max( t.r, t.g ), t.b );

    // Calculate the maximum delta in the direct neighborhood:
    	float maxDelta = max( max( max( delta.x, delta.y ), delta.z ), delta.w );

    // Calculate left-left and top-top deltas:
    	vec3 Cleftleft  = texture2D( colorTex, offset[2].xy ).rgb;
    	t = abs( C - Cleftleft );
    	delta.z = max( max( t.r, t.g ), t.b );

    	vec3 Ctoptop = texture2D( colorTex, offset[2].zw ).rgb;
    	t = abs( C - Ctoptop );
    	delta.w = max( max( t.r, t.g ), t.b );

    // Calculate the final maximum delta:
    	maxDelta = max( max( maxDelta, delta.z ), delta.w );

    // Local contrast adaptation in action:
    	edges.xy *= step( 0.5 * maxDelta, delta.xy );

    	return vec4( edges, 0.0, 0.0 );
    }

    void main() {

    	gl_FragColor = SMAAColorEdgeDetectionPS( vUv, vOffset, tDiffuse );

    }
  `},Ki={defines:{SMAA_MAX_SEARCH_STEPS:"8",SMAA_AREATEX_MAX_DISTANCE:"16",SMAA_AREATEX_PIXEL_SIZE:"( 1.0 / vec2( 160.0, 560.0 ) )",SMAA_AREATEX_SUBTEX_SIZE:"( 1.0 / 7.0 )"},uniforms:{tDiffuse:{value:null},tArea:{value:null},tSearch:{value:null},resolution:{value:new So(1/1024,1/512)}},vertexShader:`
    uniform vec2 resolution;

    varying vec2 vUv;
    varying vec4 vOffset[ 3 ];
    varying vec2 vPixcoord;

    void SMAABlendingWeightCalculationVS( vec2 texcoord ) {
    	vPixcoord = texcoord / resolution;

    // We will use these offsets for the searches later on (see @PSEUDO_GATHER4):
    	vOffset[ 0 ] = texcoord.xyxy + resolution.xyxy * vec4( -0.25, 0.125, 1.25, 0.125 ); // WebGL port note: Changed sign in Y and W components
    	vOffset[ 1 ] = texcoord.xyxy + resolution.xyxy * vec4( -0.125, 0.25, -0.125, -1.25 ); // WebGL port note: Changed sign in Y and W components

    // And these for the searches, they indicate the ends of the loops:
    	vOffset[ 2 ] = vec4( vOffset[ 0 ].xz, vOffset[ 1 ].yw ) + vec4( -2.0, 2.0, -2.0, 2.0 ) * resolution.xxyy * float( SMAA_MAX_SEARCH_STEPS );

    }

    void main() {

    	vUv = uv;

    	SMAABlendingWeightCalculationVS( vUv );

    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    #define SMAASampleLevelZeroOffset( tex, coord, offset ) texture2D( tex, coord + float( offset ) * resolution, 0.0 )

    uniform sampler2D tDiffuse;
    uniform sampler2D tArea;
    uniform sampler2D tSearch;
    uniform vec2 resolution;

    varying vec2 vUv;
    varying vec4 vOffset[3];
    varying vec2 vPixcoord;

    #if __VERSION__ == 100
    vec2 round( vec2 x ) {
    	return sign( x ) * floor( abs( x ) + 0.5 );
    }
    #endif

    float SMAASearchLength( sampler2D searchTex, vec2 e, float bias, float scale ) {
    // Not required if searchTex accesses are set to point:
    // float2 SEARCH_TEX_PIXEL_SIZE = 1.0 / float2(66.0, 33.0);
    // e = float2(bias, 0.0) + 0.5 * SEARCH_TEX_PIXEL_SIZE +
    //     e * float2(scale, 1.0) * float2(64.0, 32.0) * SEARCH_TEX_PIXEL_SIZE;
    	e.r = bias + e.r * scale;
    	return 255.0 * texture2D( searchTex, e, 0.0 ).r;
    }

    float SMAASearchXLeft( sampler2D edgesTex, sampler2D searchTex, vec2 texcoord, float end ) {
    /**
     * @PSEUDO_GATHER4
     * This texcoord has been offset by (-0.25, -0.125) in the vertex shader to
     * sample between edge, thus fetching four edges in a row.
     * Sampling with different offsets in each direction allows to disambiguate
     * which edges are active from the four fetched ones.
     */
    	vec2 e = vec2( 0.0, 1.0 );

    	for ( int i = 0; i < SMAA_MAX_SEARCH_STEPS; i ++ ) { // WebGL port note: Changed while to for
    		e = texture2D( edgesTex, texcoord, 0.0 ).rg;
    		texcoord -= vec2( 2.0, 0.0 ) * resolution;
    		if ( ! ( texcoord.x > end && e.g > 0.8281 && e.r == 0.0 ) ) break;
    	}

    // We correct the previous (-0.25, -0.125) offset we applied:
    	texcoord.x += 0.25 * resolution.x;

    // The searches are bias by 1, so adjust the coords accordingly:
    	texcoord.x += resolution.x;

    // Disambiguate the length added by the last step:
    	texcoord.x += 2.0 * resolution.x; // Undo last step
    	texcoord.x -= resolution.x * SMAASearchLength(searchTex, e, 0.0, 0.5);

    	return texcoord.x;
    }

    float SMAASearchXRight( sampler2D edgesTex, sampler2D searchTex, vec2 texcoord, float end ) {
    	vec2 e = vec2( 0.0, 1.0 );

    	for ( int i = 0; i < SMAA_MAX_SEARCH_STEPS; i ++ ) { // WebGL port note: Changed while to for
    		e = texture2D( edgesTex, texcoord, 0.0 ).rg;
    		texcoord += vec2( 2.0, 0.0 ) * resolution;
    		if ( ! ( texcoord.x < end && e.g > 0.8281 && e.r == 0.0 ) ) break;
    	}

    	texcoord.x -= 0.25 * resolution.x;
    	texcoord.x -= resolution.x;
    	texcoord.x -= 2.0 * resolution.x;
    	texcoord.x += resolution.x * SMAASearchLength( searchTex, e, 0.5, 0.5 );

    	return texcoord.x;
    }

    float SMAASearchYUp( sampler2D edgesTex, sampler2D searchTex, vec2 texcoord, float end ) {
    	vec2 e = vec2( 1.0, 0.0 );

    	for ( int i = 0; i < SMAA_MAX_SEARCH_STEPS; i ++ ) { // WebGL port note: Changed while to for
    		e = texture2D( edgesTex, texcoord, 0.0 ).rg;
    		texcoord += vec2( 0.0, 2.0 ) * resolution; // WebGL port note: Changed sign
    		if ( ! ( texcoord.y > end && e.r > 0.8281 && e.g == 0.0 ) ) break;
    	}

    	texcoord.y -= 0.25 * resolution.y; // WebGL port note: Changed sign
    	texcoord.y -= resolution.y; // WebGL port note: Changed sign
    	texcoord.y -= 2.0 * resolution.y; // WebGL port note: Changed sign
    	texcoord.y += resolution.y * SMAASearchLength( searchTex, e.gr, 0.0, 0.5 ); // WebGL port note: Changed sign

    	return texcoord.y;
    }

    float SMAASearchYDown( sampler2D edgesTex, sampler2D searchTex, vec2 texcoord, float end ) {
    	vec2 e = vec2( 1.0, 0.0 );

    	for ( int i = 0; i < SMAA_MAX_SEARCH_STEPS; i ++ ) { // WebGL port note: Changed while to for
    		e = texture2D( edgesTex, texcoord, 0.0 ).rg;
    		texcoord -= vec2( 0.0, 2.0 ) * resolution; // WebGL port note: Changed sign
    		if ( ! ( texcoord.y < end && e.r > 0.8281 && e.g == 0.0 ) ) break;
    	}

    	texcoord.y += 0.25 * resolution.y; // WebGL port note: Changed sign
    	texcoord.y += resolution.y; // WebGL port note: Changed sign
    	texcoord.y += 2.0 * resolution.y; // WebGL port note: Changed sign
    	texcoord.y -= resolution.y * SMAASearchLength( searchTex, e.gr, 0.5, 0.5 ); // WebGL port note: Changed sign

    	return texcoord.y;
    }

    vec2 SMAAArea( sampler2D areaTex, vec2 dist, float e1, float e2, float offset ) {
    // Rounding prevents precision errors of bilinear filtering:
    	vec2 texcoord = float( SMAA_AREATEX_MAX_DISTANCE ) * round( 4.0 * vec2( e1, e2 ) ) + dist;

    // We do a scale and bias for mapping to texel space:
    	texcoord = SMAA_AREATEX_PIXEL_SIZE * texcoord + ( 0.5 * SMAA_AREATEX_PIXEL_SIZE );

    // Move to proper place, according to the subpixel offset:
    	texcoord.y += SMAA_AREATEX_SUBTEX_SIZE * offset;

    	return texture2D( areaTex, texcoord, 0.0 ).rg;
    }

    vec4 SMAABlendingWeightCalculationPS( vec2 texcoord, vec2 pixcoord, vec4 offset[ 3 ], sampler2D edgesTex, sampler2D areaTex, sampler2D searchTex, ivec4 subsampleIndices ) {
    	vec4 weights = vec4( 0.0, 0.0, 0.0, 0.0 );

    	vec2 e = texture2D( edgesTex, texcoord ).rg;

    	if ( e.g > 0.0 ) { // Edge at north
    		vec2 d;

    // Find the distance to the left:
    		vec2 coords;
    		coords.x = SMAASearchXLeft( edgesTex, searchTex, offset[ 0 ].xy, offset[ 2 ].x );
    		coords.y = offset[ 1 ].y; // offset[1].y = texcoord.y - 0.25 * resolution.y (@CROSSING_OFFSET)
    		d.x = coords.x;

    // Now fetch the left crossing edges, two at a time using bilinear
    // filtering. Sampling at -0.25 (see @CROSSING_OFFSET) enables to
    // discern what value each edge has:
    		float e1 = texture2D( edgesTex, coords, 0.0 ).r;

    // Find the distance to the right:
    		coords.x = SMAASearchXRight( edgesTex, searchTex, offset[ 0 ].zw, offset[ 2 ].y );
    		d.y = coords.x;

    // We want the distances to be in pixel units (doing this here allow to
    // better interleave arithmetic and memory accesses):
    		d = d / resolution.x - pixcoord.x;

    // SMAAArea below needs a sqrt, as the areas texture is compressed
    // quadratically:
    		vec2 sqrt_d = sqrt( abs( d ) );

    // Fetch the right crossing edges:
    		coords.y -= 1.0 * resolution.y; // WebGL port note: Added
    		float e2 = SMAASampleLevelZeroOffset( edgesTex, coords, ivec2( 1, 0 ) ).r;

    // Ok, we know how this pattern looks like, now it is time for getting
    // the actual area:
    		weights.rg = SMAAArea( areaTex, sqrt_d, e1, e2, float( subsampleIndices.y ) );
    	}

    	if ( e.r > 0.0 ) { // Edge at west
    		vec2 d;

    // Find the distance to the top:
    		vec2 coords;

    		coords.y = SMAASearchYUp( edgesTex, searchTex, offset[ 1 ].xy, offset[ 2 ].z );
    		coords.x = offset[ 0 ].x; // offset[1].x = texcoord.x - 0.25 * resolution.x;
    		d.x = coords.y;

    // Fetch the top crossing edges:
    		float e1 = texture2D( edgesTex, coords, 0.0 ).g;

    // Find the distance to the bottom:
    		coords.y = SMAASearchYDown( edgesTex, searchTex, offset[ 1 ].zw, offset[ 2 ].w );
    		d.y = coords.y;

    // We want the distances to be in pixel units:
    		d = d / resolution.y - pixcoord.y;

    // SMAAArea below needs a sqrt, as the areas texture is compressed
    // quadratically:
    		vec2 sqrt_d = sqrt( abs( d ) );

    // Fetch the bottom crossing edges:
    		coords.y -= 1.0 * resolution.y; // WebGL port note: Added
    		float e2 = SMAASampleLevelZeroOffset( edgesTex, coords, ivec2( 0, 1 ) ).g;

    // Get the area for this direction:
    		weights.ba = SMAAArea( areaTex, sqrt_d, e1, e2, float( subsampleIndices.x ) );
    	}

    	return weights;
    }

    void main() {

    	gl_FragColor = SMAABlendingWeightCalculationPS( vUv, vPixcoord, vOffset, tDiffuse, tArea, tSearch, ivec4( 0.0 ) );

    }
  `},ds={uniforms:{tDiffuse:{value:null},tColor:{value:null},resolution:{value:new So(1/1024,1/512)}},vertexShader:`
    uniform vec2 resolution;

    varying vec2 vUv;
    varying vec4 vOffset[ 2 ];

    void SMAANeighborhoodBlendingVS( vec2 texcoord ) {
    	vOffset[ 0 ] = texcoord.xyxy + resolution.xyxy * vec4( -1.0, 0.0, 0.0, 1.0 ); // WebGL port note: Changed sign in W component
    	vOffset[ 1 ] = texcoord.xyxy + resolution.xyxy * vec4( 1.0, 0.0, 0.0, -1.0 ); // WebGL port note: Changed sign in W component
    }

    void main() {

    	vUv = uv;

    	SMAANeighborhoodBlendingVS( vUv );

    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform sampler2D tColor;
    uniform vec2 resolution;

    varying vec2 vUv;
    varying vec4 vOffset[ 2 ];

    vec4 SMAANeighborhoodBlendingPS( vec2 texcoord, vec4 offset[ 2 ], sampler2D colorTex, sampler2D blendTex ) {
    // Fetch the blending weights for current pixel:
    	vec4 a;
    	a.xz = texture2D( blendTex, texcoord ).xz;
    	a.y = texture2D( blendTex, offset[ 1 ].zw ).g;
    	a.w = texture2D( blendTex, offset[ 1 ].xy ).a;

    // Is there any blending weight with a value greater than 0.0?
    	if ( dot(a, vec4( 1.0, 1.0, 1.0, 1.0 )) < 1e-5 ) {
    		return texture2D( colorTex, texcoord, 0.0 );
    	} else {
    // Up to 4 lines can be crossing a pixel (one through each edge). We
    // favor blending by choosing the line with the maximum weight for each
    // direction:
    		vec2 offset;
    		offset.x = a.a > a.b ? a.a : -a.b; // left vs. right
    		offset.y = a.g > a.r ? -a.g : a.r; // top vs. bottom // WebGL port note: Changed signs

    // Then we go in the direction that has the maximum weight:
    		if ( abs( offset.x ) > abs( offset.y )) { // horizontal vs. vertical
    			offset.y = 0.0;
    		} else {
    			offset.x = 0.0;
    		}

    // Fetch the opposite color and lerp by hand:
    		vec4 C = texture2D( colorTex, texcoord, 0.0 );
    		texcoord += sign( offset ) * resolution;
    		vec4 Cop = texture2D( colorTex, texcoord, 0.0 );
    		float s = abs( offset.x ) > abs( offset.y ) ? abs( offset.x ) : abs( offset.y );

    // WebGL port note: Added gamma correction
    		C.xyz = pow(C.xyz, vec3(2.2));
    		Cop.xyz = pow(Cop.xyz, vec3(2.2));
    		vec4 mixed = mix(C, Cop, s);
    		mixed.xyz = pow(mixed.xyz, vec3(1.0 / 2.2));

    		return mixed;
    	}
    }

    void main() {

    	gl_FragColor = SMAANeighborhoodBlendingPS( vUv, vOffset, tColor, tDiffuse );

    }
  `};var ps=class extends Re{constructor(e,t){super(),this.edgesRT=new ll(e,t,{depthBuffer:!1}),this.edgesRT.texture.name="SMAAPass.edges",this.weightsRT=new ll(e,t,{depthBuffer:!1}),this.weightsRT.texture.name="SMAAPass.weights";let i=this,n=new Image;n.src=this.getAreaTexture(),n.onload=function(){i.areaTexture.needsUpdate=!0},this.areaTexture=new cl,this.areaTexture.name="SMAAPass.area",this.areaTexture.image=n,this.areaTexture.minFilter=Xf,this.areaTexture.generateMipmaps=!1,this.areaTexture.flipY=!1;let s=new Image;s.src=this.getSearchTexture(),s.onload=function(){i.searchTexture.needsUpdate=!0},this.searchTexture=new cl,this.searchTexture.name="SMAAPass.search",this.searchTexture.image=s,this.searchTexture.magFilter=hl,this.searchTexture.minFilter=hl,this.searchTexture.generateMipmaps=!1,this.searchTexture.flipY=!1,Si===void 0&&console.error("THREE.SMAAPass relies on SMAAShader"),this.uniformsEdges=Eo.clone(Si.uniforms),this.uniformsEdges.resolution.value.set(1/e,1/t),this.materialEdges=new Mo({defines:Object.assign({},Si.defines),uniforms:this.uniformsEdges,vertexShader:Si.vertexShader,fragmentShader:Si.fragmentShader}),this.uniformsWeights=Eo.clone(Ki.uniforms),this.uniformsWeights.resolution.value.set(1/e,1/t),this.uniformsWeights.tDiffuse.value=this.edgesRT.texture,this.uniformsWeights.tArea.value=this.areaTexture,this.uniformsWeights.tSearch.value=this.searchTexture,this.materialWeights=new Mo({defines:Object.assign({},Ki.defines),uniforms:this.uniformsWeights,vertexShader:Ki.vertexShader,fragmentShader:Ki.fragmentShader}),this.uniformsBlend=Eo.clone(ds.uniforms),this.uniformsBlend.resolution.value.set(1/e,1/t),this.uniformsBlend.tDiffuse.value=this.weightsRT.texture,this.materialBlend=new Mo({uniforms:this.uniformsBlend,vertexShader:ds.vertexShader,fragmentShader:ds.fragmentShader}),this.needsSwap=!1,this.fsQuad=new ze(null)}render(e,t,i){this.uniformsEdges.tDiffuse.value=i.texture,this.fsQuad.material=this.materialEdges,e.setRenderTarget(this.edgesRT),this.clear&&e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.materialWeights,e.setRenderTarget(this.weightsRT),this.clear&&e.clear(),this.fsQuad.render(e),this.uniformsBlend.tColor.value=i.texture,this.fsQuad.material=this.materialBlend,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(),this.fsQuad.render(e))}setSize(e,t){this.edgesRT.setSize(e,t),this.weightsRT.setSize(e,t),this.materialEdges.uniforms.resolution.value.set(1/e,1/t),this.materialWeights.uniforms.resolution.value.set(1/e,1/t),this.materialBlend.uniforms.resolution.value.set(1/e,1/t)}getAreaTexture(){return"data:image/png;base64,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"}getSearchTexture(){return"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEIAAAAhCAAAAABIXyLAAAAAOElEQVRIx2NgGAWjYBSMglEwEICREYRgFBZBqDCSLA2MGPUIVQETE9iNUAqLR5gIeoQKRgwXjwAAGn4AtaFeYLEAAAAASUVORK5CYII="}};import{UniformsUtils as jf,ShaderMaterial as Gf}from"three";var Po={uniforms:{tDiffuse:{value:null},time:{value:0},nIntensity:{value:.5},sIntensity:{value:.05},sCount:{value:4096},grayscale:{value:1}},vertexShader:`
    varying vec2 vUv;

    void main() {

    	vUv = uv;
    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    #include <common>

    // control parameter
    uniform float time;

    uniform bool grayscale;

    // noise effect intensity value (0 = no effect, 1 = full effect)
    uniform float nIntensity;

    // scanlines effect intensity value (0 = no effect, 1 = full effect)
    uniform float sIntensity;

    // scanlines effect count value (0 = no effect, 4096 = full effect)
    uniform float sCount;

    uniform sampler2D tDiffuse;

    varying vec2 vUv;

    void main() {

    // sample the source
    	vec4 cTextureScreen = texture2D( tDiffuse, vUv );

    // make some noise
    	float dx = rand( vUv + time );

    // add noise
    	vec3 cResult = cTextureScreen.rgb + cTextureScreen.rgb * clamp( 0.1 + dx, 0.0, 1.0 );

    // get us a sine and cosine
    	vec2 sc = vec2( sin( vUv.y * sCount ), cos( vUv.y * sCount ) );

    // add scanlines
    	cResult += cTextureScreen.rgb * vec3( sc.x, sc.y, sc.x ) * sIntensity;

    // interpolate between source and result by intensity
    	cResult = cTextureScreen.rgb + clamp( nIntensity, 0.0,1.0 ) * ( cResult - cTextureScreen.rgb );

    // convert to grayscale if desired
    	if( grayscale ) {

    		cResult = vec3( cResult.r * 0.3 + cResult.g * 0.59 + cResult.b * 0.11 );

    	}

    	gl_FragColor =  vec4( cResult, cTextureScreen.a );

    }
  `};var Hf=Object.defineProperty,Vf=(l,e,t)=>e in l?Hf(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Fo=(l,e,t)=>(Vf(l,typeof e!="symbol"?e+"":e,t),t),ms=class extends Re{constructor(e,t,i,n){super(),Fo(this,"material"),Fo(this,"fsQuad"),Fo(this,"uniforms"),Po===void 0&&console.error("THREE.FilmPass relies on FilmShader");let s=Po;this.uniforms=jf.clone(s.uniforms),this.material=new Gf({uniforms:this.uniforms,vertexShader:s.vertexShader,fragmentShader:s.fragmentShader}),n!==void 0&&(this.uniforms.grayscale.value=n),e!==void 0&&(this.uniforms.nIntensity.value=e),t!==void 0&&(this.uniforms.sIntensity.value=t),i!==void 0&&(this.uniforms.sCount.value=i),this.fsQuad=new ze(this.material)}render(e,t,i,n){this.uniforms.tDiffuse.value=i.texture,this.uniforms.time.value+=n,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(),this.fsQuad.render(e))}};import{Vector2 as Xt,Color as qi,WebGLRenderTarget as ri,MeshDepthMaterial as Qf,DoubleSide as ul,RGBADepthPacking as Kf,NoBlending as fl,UniformsUtils as qf,ShaderMaterial as Zi,Matrix4 as Zf,Vector3 as dl,AdditiveBlending as Jf}from"three";var bt={uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`
    varying vec2 vUv;

    void main() {

    	vUv = uv;
    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    uniform float opacity;

    uniform sampler2D tDiffuse;

    varying vec2 vUv;

    void main() {

    	vec4 texel = texture2D( tDiffuse, vUv );
    	gl_FragColor = opacity * texel;

    }
  `};var Yf=Object.defineProperty,Wf=(l,e,t)=>e in l?Yf(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,ge=(l,e,t)=>(Wf(l,typeof e!="symbol"?e+"":e,t),t),gs=class extends Re{constructor(e,t,i,n){super(),ge(this,"renderScene"),ge(this,"renderCamera"),ge(this,"selectedObjects"),ge(this,"visibleEdgeColor"),ge(this,"hiddenEdgeColor"),ge(this,"edgeGlow"),ge(this,"usePatternTexture"),ge(this,"edgeThickness"),ge(this,"edgeStrength"),ge(this,"downSampleRatio"),ge(this,"pulsePeriod"),ge(this,"resolution"),ge(this,"renderTargetMaskBuffer"),ge(this,"depthMaterial"),ge(this,"prepareMaskMaterial"),ge(this,"renderTargetDepthBuffer"),ge(this,"renderTargetMaskDownSampleBuffer"),ge(this,"renderTargetBlurBuffer1"),ge(this,"renderTargetBlurBuffer2"),ge(this,"edgeDetectionMaterial"),ge(this,"renderTargetEdgeBuffer1"),ge(this,"renderTargetEdgeBuffer2"),ge(this,"separableBlurMaterial1"),ge(this,"separableBlurMaterial2"),ge(this,"overlayMaterial"),ge(this,"materialCopy"),ge(this,"oldClearAlpha"),ge(this,"fsQuad"),ge(this,"tempPulseColor1"),ge(this,"tempPulseColor2"),ge(this,"textureMatrix"),ge(this,"patternTexture"),ge(this,"_visibilityCache"),ge(this,"_oldClearColor"),ge(this,"copyUniforms"),ge(this,"BlurDirectionX",new Xt(1,0)),ge(this,"BlurDirectionY",new Xt(0,1)),this.renderScene=t,this.renderCamera=i,this.selectedObjects=n!==void 0?n:[],this.visibleEdgeColor=new qi(1,1,1),this.hiddenEdgeColor=new qi(.1,.04,.02),this.edgeGlow=0,this.usePatternTexture=!1,this.edgeThickness=1,this.edgeStrength=3,this.downSampleRatio=2,this.pulsePeriod=0,this._visibilityCache=new Map,this.resolution=e!==void 0?new Xt(e.x,e.y):new Xt(256,256);let s=Math.round(this.resolution.x/this.downSampleRatio),o=Math.round(this.resolution.y/this.downSampleRatio);this.renderTargetMaskBuffer=new ri(this.resolution.x,this.resolution.y),this.renderTargetMaskBuffer.texture.name="OutlinePass.mask",this.renderTargetMaskBuffer.texture.generateMipmaps=!1,this.depthMaterial=new Qf,this.depthMaterial.side=ul,this.depthMaterial.depthPacking=Kf,this.depthMaterial.blending=fl,this.prepareMaskMaterial=this.getPrepareMaskMaterial(),this.prepareMaskMaterial.side=ul,this.prepareMaskMaterial.fragmentShader=u(this.prepareMaskMaterial.fragmentShader,this.renderCamera),this.renderTargetDepthBuffer=new ri(this.resolution.x,this.resolution.y),this.renderTargetDepthBuffer.texture.name="OutlinePass.depth",this.renderTargetDepthBuffer.texture.generateMipmaps=!1,this.renderTargetMaskDownSampleBuffer=new ri(s,o),this.renderTargetMaskDownSampleBuffer.texture.name="OutlinePass.depthDownSample",this.renderTargetMaskDownSampleBuffer.texture.generateMipmaps=!1,this.renderTargetBlurBuffer1=new ri(s,o),this.renderTargetBlurBuffer1.texture.name="OutlinePass.blur1",this.renderTargetBlurBuffer1.texture.generateMipmaps=!1,this.renderTargetBlurBuffer2=new ri(Math.round(s/2),Math.round(o/2)),this.renderTargetBlurBuffer2.texture.name="OutlinePass.blur2",this.renderTargetBlurBuffer2.texture.generateMipmaps=!1,this.edgeDetectionMaterial=this.getEdgeDetectionMaterial(),this.renderTargetEdgeBuffer1=new ri(s,o),this.renderTargetEdgeBuffer1.texture.name="OutlinePass.edge1",this.renderTargetEdgeBuffer1.texture.generateMipmaps=!1,this.renderTargetEdgeBuffer2=new ri(Math.round(s/2),Math.round(o/2)),this.renderTargetEdgeBuffer2.texture.name="OutlinePass.edge2",this.renderTargetEdgeBuffer2.texture.generateMipmaps=!1;let r=4,a=4;this.separableBlurMaterial1=this.getSeperableBlurMaterial(r),this.separableBlurMaterial1.uniforms.texSize.value.set(s,o),this.separableBlurMaterial1.uniforms.kernelRadius.value=1,this.separableBlurMaterial2=this.getSeperableBlurMaterial(a),this.separableBlurMaterial2.uniforms.texSize.value.set(Math.round(s/2),Math.round(o/2)),this.separableBlurMaterial2.uniforms.kernelRadius.value=a,this.overlayMaterial=this.getOverlayMaterial(),bt===void 0&&console.error("THREE.OutlinePass relies on CopyShader");let h=bt;this.copyUniforms=qf.clone(h.uniforms),this.copyUniforms.opacity.value=1,this.materialCopy=new Zi({uniforms:this.copyUniforms,vertexShader:h.vertexShader,fragmentShader:h.fragmentShader,blending:fl,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new qi,this.oldClearAlpha=1,this.fsQuad=new ze(this.materialCopy),this.tempPulseColor1=new qi,this.tempPulseColor2=new qi,this.textureMatrix=new Zf;function u(c,f){let m=f.isPerspectiveCamera?"perspective":"orthographic";return c.replace(/DEPTH_TO_VIEW_Z/g,m+"DepthToViewZ")}}dispose(){this.renderTargetMaskBuffer.dispose(),this.renderTargetDepthBuffer.dispose(),this.renderTargetMaskDownSampleBuffer.dispose(),this.renderTargetBlurBuffer1.dispose(),this.renderTargetBlurBuffer2.dispose(),this.renderTargetEdgeBuffer1.dispose(),this.renderTargetEdgeBuffer2.dispose()}setSize(e,t){this.renderTargetMaskBuffer.setSize(e,t),this.renderTargetDepthBuffer.setSize(e,t);let i=Math.round(e/this.downSampleRatio),n=Math.round(t/this.downSampleRatio);this.renderTargetMaskDownSampleBuffer.setSize(i,n),this.renderTargetBlurBuffer1.setSize(i,n),this.renderTargetEdgeBuffer1.setSize(i,n),this.separableBlurMaterial1.uniforms.texSize.value.set(i,n),i=Math.round(i/2),n=Math.round(n/2),this.renderTargetBlurBuffer2.setSize(i,n),this.renderTargetEdgeBuffer2.setSize(i,n),this.separableBlurMaterial2.uniforms.texSize.value.set(i,n)}changeVisibilityOfSelectedObjects(e){let t=this._visibilityCache;function i(n){n.isMesh&&(e===!0?n.visible=t.get(n):(t.set(n,n.visible),n.visible=e))}for(let n=0;n<this.selectedObjects.length;n++)this.selectedObjects[n].traverse(i)}changeVisibilityOfNonSelectedObjects(e){let t=this._visibilityCache,i=[];function n(o){o.isMesh&&i.push(o)}for(let o=0;o<this.selectedObjects.length;o++)this.selectedObjects[o].traverse(n);function s(o){if(o.isMesh||o.isSprite){let r=!1;for(let a=0;a<i.length;a++)if(i[a].id===o.id){r=!0;break}if(r===!1){let a=o.visible;(e===!1||t.get(o)===!0)&&(o.visible=e),t.set(o,a)}}else(o.isPoints||o.isLine)&&(e===!0?o.visible=t.get(o):(t.set(o,o.visible),o.visible=e))}this.renderScene.traverse(s)}updateTextureMatrix(){this.textureMatrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),this.textureMatrix.multiply(this.renderCamera.projectionMatrix),this.textureMatrix.multiply(this.renderCamera.matrixWorldInverse)}render(e,t,i,n,s){if(this.selectedObjects.length>0){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();let o=e.autoClear;e.autoClear=!1,s&&e.state.buffers.stencil.setTest(!1),e.setClearColor(16777215,1),this.changeVisibilityOfSelectedObjects(!1);let r=this.renderScene.background;if(this.renderScene.background=null,this.renderScene.overrideMaterial=this.depthMaterial,e.setRenderTarget(this.renderTargetDepthBuffer),e.clear(),e.render(this.renderScene,this.renderCamera),this.changeVisibilityOfSelectedObjects(!0),this._visibilityCache.clear(),this.updateTextureMatrix(),this.changeVisibilityOfNonSelectedObjects(!1),this.renderScene.overrideMaterial=this.prepareMaskMaterial,this.prepareMaskMaterial.uniforms.cameraNearFar.value.set(this.renderCamera.near,this.renderCamera.far),this.prepareMaskMaterial.uniforms.depthTexture.value=this.renderTargetDepthBuffer.texture,this.prepareMaskMaterial.uniforms.textureMatrix.value=this.textureMatrix,e.setRenderTarget(this.renderTargetMaskBuffer),e.clear(),e.render(this.renderScene,this.renderCamera),this.renderScene.overrideMaterial=null,this.changeVisibilityOfNonSelectedObjects(!0),this._visibilityCache.clear(),this.renderScene.background=r,this.fsQuad.material=this.materialCopy,this.copyUniforms.tDiffuse.value=this.renderTargetMaskBuffer.texture,e.setRenderTarget(this.renderTargetMaskDownSampleBuffer),e.clear(),this.fsQuad.render(e),this.tempPulseColor1.copy(this.visibleEdgeColor),this.tempPulseColor2.copy(this.hiddenEdgeColor),this.pulsePeriod>0){let a=.625+Math.cos(performance.now()*.01/this.pulsePeriod)*.75/2;this.tempPulseColor1.multiplyScalar(a),this.tempPulseColor2.multiplyScalar(a)}this.fsQuad.material=this.edgeDetectionMaterial,this.edgeDetectionMaterial.uniforms.maskTexture.value=this.renderTargetMaskDownSampleBuffer.texture,this.edgeDetectionMaterial.uniforms.texSize.value.set(this.renderTargetMaskDownSampleBuffer.width,this.renderTargetMaskDownSampleBuffer.height),this.edgeDetectionMaterial.uniforms.visibleEdgeColor.value=this.tempPulseColor1,this.edgeDetectionMaterial.uniforms.hiddenEdgeColor.value=this.tempPulseColor2,e.setRenderTarget(this.renderTargetEdgeBuffer1),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.separableBlurMaterial1,this.separableBlurMaterial1.uniforms.colorTexture.value=this.renderTargetEdgeBuffer1.texture,this.separableBlurMaterial1.uniforms.direction.value=this.BlurDirectionX,this.separableBlurMaterial1.uniforms.kernelRadius.value=this.edgeThickness,e.setRenderTarget(this.renderTargetBlurBuffer1),e.clear(),this.fsQuad.render(e),this.separableBlurMaterial1.uniforms.colorTexture.value=this.renderTargetBlurBuffer1.texture,this.separableBlurMaterial1.uniforms.direction.value=this.BlurDirectionY,e.setRenderTarget(this.renderTargetEdgeBuffer1),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.separableBlurMaterial2,this.separableBlurMaterial2.uniforms.colorTexture.value=this.renderTargetEdgeBuffer1.texture,this.separableBlurMaterial2.uniforms.direction.value=this.BlurDirectionX,e.setRenderTarget(this.renderTargetBlurBuffer2),e.clear(),this.fsQuad.render(e),this.separableBlurMaterial2.uniforms.colorTexture.value=this.renderTargetBlurBuffer2.texture,this.separableBlurMaterial2.uniforms.direction.value=this.BlurDirectionY,e.setRenderTarget(this.renderTargetEdgeBuffer2),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.overlayMaterial,this.overlayMaterial.uniforms.maskTexture.value=this.renderTargetMaskBuffer.texture,this.overlayMaterial.uniforms.edgeTexture1.value=this.renderTargetEdgeBuffer1.texture,this.overlayMaterial.uniforms.edgeTexture2.value=this.renderTargetEdgeBuffer2.texture,this.overlayMaterial.uniforms.patternTexture.value=this.patternTexture,this.overlayMaterial.uniforms.edgeStrength.value=this.edgeStrength,this.overlayMaterial.uniforms.edgeGlow.value=this.edgeGlow,this.overlayMaterial.uniforms.usePatternTexture.value=this.usePatternTexture,s&&e.state.buffers.stencil.setTest(!0),e.setRenderTarget(i),this.fsQuad.render(e),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=o}this.renderToScreen&&(this.fsQuad.material=this.materialCopy,this.copyUniforms.tDiffuse.value=i.texture,e.setRenderTarget(null),this.fsQuad.render(e))}getPrepareMaskMaterial(){return new Zi({uniforms:{depthTexture:{value:null},cameraNearFar:{value:new Xt(.5,.5)},textureMatrix:{value:null}},vertexShader:`#include <morphtarget_pars_vertex>
				#include <skinning_pars_vertex>
				varying vec4 projTexCoord;
				varying vec4 vPosition;
				uniform mat4 textureMatrix;
				void main() {
					#include <skinbase_vertex>
					#include <begin_vertex>
					#include <morphtarget_vertex>
					#include <skinning_vertex>
					#include <project_vertex>
					vPosition = mvPosition;
					vec4 worldPosition = modelMatrix * vec4( transformed, 1.0 );
					projTexCoord = textureMatrix * worldPosition;
				}`,fragmentShader:`#include <packing>
				varying vec4 vPosition;
				varying vec4 projTexCoord;
				uniform sampler2D depthTexture;
				uniform vec2 cameraNearFar;
				void main() {
					float depth = unpackRGBAToDepth(texture2DProj( depthTexture, projTexCoord ));
					float viewZ = - DEPTH_TO_VIEW_Z( depth, cameraNearFar.x, cameraNearFar.y );
					float depthTest = (-vPosition.z > viewZ) ? 1.0 : 0.0;
					gl_FragColor = vec4(0.0, depthTest, 1.0, 1.0);
				}`})}getEdgeDetectionMaterial(){return new Zi({uniforms:{maskTexture:{value:null},texSize:{value:new Xt(.5,.5)},visibleEdgeColor:{value:new dl(1,1,1)},hiddenEdgeColor:{value:new dl(1,1,1)}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D maskTexture;
				uniform vec2 texSize;
				uniform vec3 visibleEdgeColor;
				uniform vec3 hiddenEdgeColor;
				void main() {
					vec2 invSize = 1.0 / texSize;
					vec4 uvOffset = vec4(1.0, 0.0, 0.0, 1.0) * vec4(invSize, invSize);
					vec4 c1 = texture2D( maskTexture, vUv + uvOffset.xy);
					vec4 c2 = texture2D( maskTexture, vUv - uvOffset.xy);
					vec4 c3 = texture2D( maskTexture, vUv + uvOffset.yw);
					vec4 c4 = texture2D( maskTexture, vUv - uvOffset.yw);
					float diff1 = (c1.r - c2.r)*0.5;
					float diff2 = (c3.r - c4.r)*0.5;
					float d = length( vec2(diff1, diff2) );
					float a1 = min(c1.g, c2.g);
					float a2 = min(c3.g, c4.g);
					float visibilityFactor = min(a1, a2);
					vec3 edgeColor = 1.0 - visibilityFactor > 0.001 ? visibleEdgeColor : hiddenEdgeColor;
					gl_FragColor = vec4(edgeColor, 1.0) * vec4(d);
				}`})}getSeperableBlurMaterial(e){return new Zi({defines:{MAX_RADIUS:e},uniforms:{colorTexture:{value:null},texSize:{value:new Xt(.5,.5)},direction:{value:new Xt(.5,.5)},kernelRadius:{value:1}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 texSize;
				uniform vec2 direction;
				uniform float kernelRadius;
				float gaussianPdf(in float x, in float sigma) {
					return 0.39894 * exp( -0.5 * x * x/( sigma * sigma))/sigma;
				}
				void main() {
					vec2 invSize = 1.0 / texSize;
					float weightSum = gaussianPdf(0.0, kernelRadius);
					vec4 diffuseSum = texture2D( colorTexture, vUv) * weightSum;
					vec2 delta = direction * invSize * kernelRadius/float(MAX_RADIUS);
					vec2 uvOffset = delta;
					for( int i = 1; i <= MAX_RADIUS; i ++ ) {
						float w = gaussianPdf(uvOffset.x, kernelRadius);
						vec4 sample1 = texture2D( colorTexture, vUv + uvOffset);
						vec4 sample2 = texture2D( colorTexture, vUv - uvOffset);
						diffuseSum += ((sample1 + sample2) * w);
						weightSum += (2.0 * w);
						uvOffset += delta;
					}
					gl_FragColor = diffuseSum/weightSum;
				}`})}getOverlayMaterial(){return new Zi({uniforms:{maskTexture:{value:null},edgeTexture1:{value:null},edgeTexture2:{value:null},patternTexture:{value:null},edgeStrength:{value:1},edgeGlow:{value:1},usePatternTexture:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D maskTexture;
				uniform sampler2D edgeTexture1;
				uniform sampler2D edgeTexture2;
				uniform sampler2D patternTexture;
				uniform float edgeStrength;
				uniform float edgeGlow;
				uniform bool usePatternTexture;
				void main() {
					vec4 edgeValue1 = texture2D(edgeTexture1, vUv);
					vec4 edgeValue2 = texture2D(edgeTexture2, vUv);
					vec4 maskColor = texture2D(maskTexture, vUv);
					vec4 patternColor = texture2D(patternTexture, 6.0 * vUv);
					float visibilityFactor = 1.0 - maskColor.g > 0.0 ? 1.0 : 0.5;
					vec4 edgeValue = edgeValue1 + edgeValue2 * edgeGlow;
					vec4 finalColor = edgeStrength * maskColor.r * edgeValue;
					if(usePatternTexture)
						finalColor += + visibilityFactor * (1.0 - maskColor.r) * (1.0 - patternColor.r);
					gl_FragColor = finalColor;
				}`,blending:Jf,depthTest:!1,depthWrite:!1,transparent:!0})}};import{Vector2 as Ht,Color as gl,WebGLRenderTarget as Lo,HalfFloatType as _o,UniformsUtils as vl,ShaderMaterial as vs,Vector3 as Ji,AdditiveBlending as id,MeshBasicMaterial as nd}from"three";import{Color as $f}from"three";var pl={shaderID:"luminosityHighPass",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new $f(0)},defaultOpacity:{value:0}},vertexShader:`
    varying vec2 vUv;

    void main() {

    	vUv = uv;

    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform vec3 defaultColor;
    uniform float defaultOpacity;
    uniform float luminosityThreshold;
    uniform float smoothWidth;

    varying vec2 vUv;

    void main() {

    	vec4 texel = texture2D( tDiffuse, vUv );

    	vec3 luma = vec3( 0.299, 0.587, 0.114 );

    	float v = dot( texel.xyz, luma );

    	vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

    	float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

    	gl_FragColor = mix( outputColor, texel, alpha );

    }
  `};var ed=Object.defineProperty,td=(l,e,t)=>e in l?ed(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,ml=(l,e,t)=>(td(l,typeof e!="symbol"?e+"":e,t),t),xl=(()=>{let l=class extends Re{constructor(t,i,n,s){super(),this.strength=i!==void 0?i:1,this.radius=n,this.threshold=s,this.resolution=t!==void 0?new Ht(t.x,t.y):new Ht(256,256),this.clearColor=new gl(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let o=Math.round(this.resolution.x/2),r=Math.round(this.resolution.y/2);this.renderTargetBright=new Lo(o,r,{type:_o}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let f=0;f<this.nMips;f++){let m=new Lo(o,r,{type:_o});m.texture.name="UnrealBloomPass.h"+f,m.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(m);let y=new Lo(o,r,{type:_o});y.texture.name="UnrealBloomPass.v"+f,y.texture.generateMipmaps=!1,this.renderTargetsVertical.push(y),o=Math.round(o/2),r=Math.round(r/2)}let a=pl;this.highPassUniforms=vl.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new vs({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader,defines:{}}),this.separableBlurMaterials=[];let h=[3,5,7,9,11];o=Math.round(this.resolution.x/2),r=Math.round(this.resolution.y/2);for(let f=0;f<this.nMips;f++)this.separableBlurMaterials.push(this.getSeperableBlurMaterial(h[f])),this.separableBlurMaterials[f].uniforms.texSize.value=new Ht(o,r),o=Math.round(o/2),r=Math.round(r/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=i,this.compositeMaterial.uniforms.bloomRadius.value=.1,this.compositeMaterial.needsUpdate=!0;let u=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=u,this.bloomTintColors=[new Ji(1,1,1),new Ji(1,1,1),new Ji(1,1,1),new Ji(1,1,1),new Ji(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;let c=bt;this.copyUniforms=vl.clone(c.uniforms),this.copyUniforms.opacity.value=1,this.materialCopy=new vs({uniforms:this.copyUniforms,vertexShader:c.vertexShader,fragmentShader:c.fragmentShader,blending:id,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new gl,this.oldClearAlpha=1,this.basic=new nd,this.fsQuad=new ze(null)}dispose(){for(let t=0;t<this.renderTargetsHorizontal.length;t++)this.renderTargetsHorizontal[t].dispose();for(let t=0;t<this.renderTargetsVertical.length;t++)this.renderTargetsVertical[t].dispose();this.renderTargetBright.dispose();for(let t=0;t<this.separableBlurMaterials.length;t++)this.separableBlurMaterials[t].dispose();this.compositeMaterial.dispose(),this.materialCopy.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(t,i){let n=Math.round(t/2),s=Math.round(i/2);this.renderTargetBright.setSize(n,s);for(let o=0;o<this.nMips;o++)this.renderTargetsHorizontal[o].setSize(n,s),this.renderTargetsVertical[o].setSize(n,s),this.separableBlurMaterials[o].uniforms.texSize.value=new Ht(n,s),n=Math.round(n/2),s=Math.round(s/2)}render(t,i,n,s,o){t.getClearColor(this._oldClearColor),this.oldClearAlpha=t.getClearAlpha();let r=t.autoClear;t.autoClear=!1,t.setClearColor(this.clearColor,0),o&&t.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=n.texture,t.setRenderTarget(null),t.clear(),this.fsQuad.render(t)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,t.setRenderTarget(this.renderTargetBright),t.clear(),this.fsQuad.render(t);let a=this.renderTargetBright;for(let h=0;h<this.nMips;h++)this.fsQuad.material=this.separableBlurMaterials[h],this.separableBlurMaterials[h].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[h].uniforms.direction.value=l.BlurDirectionX,t.setRenderTarget(this.renderTargetsHorizontal[h]),t.clear(),this.fsQuad.render(t),this.separableBlurMaterials[h].uniforms.colorTexture.value=this.renderTargetsHorizontal[h].texture,this.separableBlurMaterials[h].uniforms.direction.value=l.BlurDirectionY,t.setRenderTarget(this.renderTargetsVertical[h]),t.clear(),this.fsQuad.render(t),a=this.renderTargetsVertical[h];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,t.setRenderTarget(this.renderTargetsHorizontal[0]),t.clear(),this.fsQuad.render(t),this.fsQuad.material=this.materialCopy,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,o&&t.state.buffers.stencil.setTest(!0),this.renderToScreen?(t.setRenderTarget(null),this.fsQuad.render(t)):(t.setRenderTarget(n),this.fsQuad.render(t)),t.setClearColor(this._oldClearColor,this.oldClearAlpha),t.autoClear=r}getSeperableBlurMaterial(t){return new vs({defines:{KERNEL_RADIUS:t,SIGMA:t},uniforms:{colorTexture:{value:null},texSize:{value:new Ht(.5,.5)},direction:{value:new Ht(.5,.5)}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 texSize;
				uniform vec2 direction;

				float gaussianPdf(in float x, in float sigma) {
					return 0.39894 * exp( -0.5 * x * x/( sigma * sigma))/sigma;
				}
				void main() {
					vec2 invSize = 1.0 / texSize;
					float fSigma = float(SIGMA);
					float weightSum = gaussianPdf(0.0, fSigma);
					vec3 diffuseSum = texture2D( colorTexture, vUv).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianPdf(x, fSigma);
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}getCompositeMaterial(t){return new vs({defines:{NUM_MIPS:t},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}},e=l;return ml(e,"BlurDirectionX",new Ht(1,0)),ml(e,"BlurDirectionY",new Ht(0,1)),e})();import{UniformsUtils as rd,WebGLRenderTarget as Al,LinearFilter as wl,NearestFilter as bl,RGBAFormat as Tl,ShaderMaterial as ad,MeshBasicMaterial as ld}from"three";var yl={uniforms:{damp:{value:.96},tOld:{value:null},tNew:{value:null}},vertexShader:`
    varying vec2 vUv;

    void main() {

    	vUv = uv;
    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    uniform float damp;

    uniform sampler2D tOld;
    uniform sampler2D tNew;

    varying vec2 vUv;

    vec4 when_gt( vec4 x, float y ) {

    	return max( sign( x - y ), 0.0 );

    }

    void main() {

    	vec4 texelOld = texture2D( tOld, vUv );
    	vec4 texelNew = texture2D( tNew, vUv );

    	texelOld *= damp * when_gt( texelOld, 0.1 );

    	gl_FragColor = max(texelNew, texelOld);

    }
  `};var sd=Object.defineProperty,od=(l,e,t)=>e in l?sd(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,ai=(l,e,t)=>(od(l,typeof e!="symbol"?e+"":e,t),t),xs=class extends Re{constructor(e=.96,t=yl){super(),ai(this,"shader"),ai(this,"uniforms"),ai(this,"textureComp"),ai(this,"textureOld"),ai(this,"shaderMaterial"),ai(this,"compFsQuad"),ai(this,"copyFsQuad"),this.shader=t,this.uniforms=rd.clone(t.uniforms),this.uniforms.damp.value=e,this.textureComp=new Al(window.innerWidth,window.innerHeight,{minFilter:wl,magFilter:bl,format:Tl}),this.textureOld=new Al(window.innerWidth,window.innerHeight,{minFilter:wl,magFilter:bl,format:Tl}),this.shaderMaterial=new ad({uniforms:this.uniforms,vertexShader:this.shader.vertexShader,fragmentShader:this.shader.fragmentShader}),this.compFsQuad=new ze(this.shaderMaterial);let i=new ld;this.copyFsQuad=new ze(i)}render(e,t,i){this.uniforms.tOld.value=this.textureOld.texture,this.uniforms.tNew.value=i.texture,e.setRenderTarget(this.textureComp),this.compFsQuad.render(e),this.copyFsQuad.material.map=this.textureComp.texture,this.renderToScreen?(e.setRenderTarget(null),this.copyFsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(),this.copyFsQuad.render(e));let n=this.textureOld;this.textureOld=this.textureComp,this.textureComp=n}setSize(e,t){this.textureComp.setSize(e,t),this.textureOld.setSize(e,t)}};var cd=Object.defineProperty,hd=(l,e,t)=>e in l?cd(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,Ro=(l,e,t)=>(hd(l,typeof e!="symbol"?e+"":e,t),t),$i=class extends Re{constructor(e,t){super(),Ro(this,"scene"),Ro(this,"camera"),Ro(this,"inverse"),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,i){let n=e.getContext(),s=e.state;s.buffers.color.setMask(!1),s.buffers.depth.setMask(!1),s.buffers.color.setLocked(!0),s.buffers.depth.setLocked(!0);let o,r;this.inverse?(o=0,r=1):(o=1,r=0),s.buffers.stencil.setTest(!0),s.buffers.stencil.setOp(n.REPLACE,n.REPLACE,n.REPLACE),s.buffers.stencil.setFunc(n.ALWAYS,o,4294967295),s.buffers.stencil.setClear(r),s.buffers.stencil.setLocked(!0),e.setRenderTarget(i),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),s.buffers.color.setLocked(!1),s.buffers.depth.setLocked(!1),s.buffers.stencil.setLocked(!1),s.buffers.stencil.setFunc(n.EQUAL,1,4294967295),s.buffers.stencil.setOp(n.KEEP,n.KEEP,n.KEEP),s.buffers.stencil.setLocked(!0)}},ys=class extends Re{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};import{Vector2 as Sl,WebGLRenderTarget as dd,NoBlending as pd,Clock as md,LinearFilter as El,RGBAFormat as gd}from"three";var ud=Object.defineProperty,fd=(l,e,t)=>e in l?ud(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,st=(l,e,t)=>(fd(l,typeof e!="symbol"?e+"":e,t),t),As=class{constructor(e,t){if(st(this,"renderer"),st(this,"_pixelRatio"),st(this,"_width"),st(this,"_height"),st(this,"renderTarget1"),st(this,"renderTarget2"),st(this,"writeBuffer"),st(this,"readBuffer"),st(this,"renderToScreen"),st(this,"passes",[]),st(this,"copyPass"),st(this,"clock"),this.renderer=e,t===void 0){let i={minFilter:El,magFilter:El,format:gd},n=e.getSize(new Sl);this._pixelRatio=e.getPixelRatio(),this._width=n.width,this._height=n.height,t=new dd(this._width*this._pixelRatio,this._height*this._pixelRatio,i),t.texture.name="EffectComposer.rt1"}else this._pixelRatio=1,this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,bt===void 0&&console.error("THREE.EffectComposer relies on CopyShader"),oi===void 0&&console.error("THREE.EffectComposer relies on ShaderPass"),this.copyPass=new oi(bt),this.copyPass.material.blending=pd,this.clock=new md}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());let t=this.renderer.getRenderTarget(),i=!1,n=this.passes.length;for(let s=0;s<n;s++){let o=this.passes[s];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,i),o.needsSwap){if(i){let r=this.renderer.getContext(),a=this.renderer.state.buffers.stencil;a.setFunc(r.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),a.setFunc(r.EQUAL,1,4294967295)}this.swapBuffers()}$i!==void 0&&(o instanceof $i?i=!0:o instanceof ys&&(i=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new Sl);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let i=this._width*this._pixelRatio,n=this._height*this._pixelRatio;this.renderTarget1.setSize(i,n),this.renderTarget2.setSize(i,n);for(let s=0;s<this.passes.length;s++)this.passes[s].setSize(i,n)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};import{Color as yd}from"three";var vd=Object.defineProperty,xd=(l,e,t)=>e in l?vd(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,li=(l,e,t)=>(xd(l,typeof e!="symbol"?e+"":e,t),t),ws=class extends Re{constructor(e,t,i,n,s=0){super(),li(this,"scene"),li(this,"camera"),li(this,"overrideMaterial"),li(this,"clearColor"),li(this,"clearAlpha"),li(this,"clearDepth",!1),li(this,"_oldClearColor",new yd),this.scene=e,this.camera=t,this.overrideMaterial=i,this.clearColor=n,this.clearAlpha=s,this.clear=!0,this.needsSwap=!1}render(e,t,i){let n=e.autoClear;e.autoClear=!1;let s,o=null;this.overrideMaterial!==void 0&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor&&(e.getClearColor(this._oldClearColor),s=e.getClearAlpha(),e.setClearColor(this.clearColor,this.clearAlpha)),this.clearDepth&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:i),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor&&e.setClearColor(this._oldClearColor,s),this.overrideMaterial!==void 0&&(this.scene.overrideMaterial=o),e.autoClear=n}};import{Loader as Ad,LoaderUtils as nn,FileLoader as Ol,Color as ui,SpotLight as wd,PointLight as bd,DirectionalLight as Td,MeshBasicMaterial as tn,MeshPhysicalMaterial as St,Vector2 as Nl,Matrix4 as bs,Vector3 as Ei,Quaternion as Ul,InstancedMesh as Sd,InstancedBufferAttribute as Ed,Object3D as Bl,TextureLoader as Md,ImageBitmapLoader as Pd,BufferAttribute as Co,InterleavedBuffer as Fd,InterleavedBufferAttribute as Ld,LinearFilter as zl,LinearMipmapLinearFilter as kl,RepeatWrapping as Bo,PointsMaterial as _d,Material as Io,LineBasicMaterial as Rd,MeshStandardMaterial as Xl,DoubleSide as Cd,PropertyBinding as Id,BufferGeometry as Dd,SkinnedMesh as Od,Mesh as Nd,TriangleStripDrawMode as Ud,TriangleFanDrawMode as Bd,LineSegments as zd,Line as kd,LineLoop as Xd,Points as Hd,Group as Do,PerspectiveCamera as Vd,MathUtils as jd,OrthographicCamera as Gd,Skeleton as Yd,AnimationClip as Wd,Bone as Qd,InterpolateLinear as Hl,NearestFilter as Kd,NearestMipmapNearestFilter as qd,LinearMipmapNearestFilter as Zd,NearestMipmapLinearFilter as Jd,ClampToEdgeWrapping as $d,MirroredRepeatWrapping as ep,InterpolateDiscrete as tp,FrontSide as ip,Texture as Ml,VectorKeyframeTrack as Pl,NumberKeyframeTrack as Fl,QuaternionKeyframeTrack as Ll,Box3 as np,Sphere as sp,Interpolant as op}from"three";function Tt(l){if(typeof TextDecoder<"u")return new TextDecoder().decode(l);let e="";for(let t=0,i=l.length;t<i;t++)e+=String.fromCharCode(l[t]);try{return decodeURIComponent(escape(e))}catch{return e}}var hi="srgb",Dt="srgb-linear",_l=3001,rp=3e3,Ts=class extends Ad{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Ho(t)}),this.register(function(t){return new Vo(t)}),this.register(function(t){return new Jo(t)}),this.register(function(t){return new $o(t)}),this.register(function(t){return new er(t)}),this.register(function(t){return new Go(t)}),this.register(function(t){return new Yo(t)}),this.register(function(t){return new Wo(t)}),this.register(function(t){return new Qo(t)}),this.register(function(t){return new Xo(t)}),this.register(function(t){return new Ko(t)}),this.register(function(t){return new jo(t)}),this.register(function(t){return new Zo(t)}),this.register(function(t){return new qo(t)}),this.register(function(t){return new zo(t)}),this.register(function(t){return new tr(t)}),this.register(function(t){return new ir(t)})}load(e,t,i,n){let s=this,o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){let h=nn.extractUrlBase(e);o=nn.resolveURL(h,this.path)}else o=nn.extractUrlBase(e);this.manager.itemStart(e);let r=function(h){n?n(h):console.error(h),s.manager.itemError(e),s.manager.itemEnd(e)},a=new Ol(this.manager);a.setPath(this.path),a.setResponseType("arraybuffer"),a.setRequestHeader(this.requestHeader),a.setWithCredentials(this.withCredentials),a.load(e,function(h){try{s.parse(h,o,function(u){t(u),s.manager.itemEnd(e)},r)}catch(u){r(u)}},i,r)}setDRACOLoader(e){return this.dracoLoader=e,this}setDDSLoader(){throw new Error('THREE.GLTFLoader: "MSFT_texture_dds" no longer supported. Please update to "KHR_texture_basisu".')}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,i,n){let s,o={},r={};if(typeof e=="string")s=JSON.parse(e);else if(e instanceof ArrayBuffer)if(Tt(new Uint8Array(e.slice(0,4)))===Vl){try{o[ve.KHR_BINARY_GLTF]=new nr(e)}catch(u){n&&n(u);return}s=JSON.parse(o[ve.KHR_BINARY_GLTF].content)}else s=JSON.parse(Tt(new Uint8Array(e)));else s=e;if(s.asset===void 0||s.asset.version[0]<2){n&&n(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}let a=new hr(s,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});a.fileLoader.setRequestHeader(this.requestHeader);for(let h=0;h<this.pluginCallbacks.length;h++){let u=this.pluginCallbacks[h](a);u.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),r[u.name]=u,o[u.name]=!0}if(s.extensionsUsed)for(let h=0;h<s.extensionsUsed.length;++h){let u=s.extensionsUsed[h],c=s.extensionsRequired||[];switch(u){case ve.KHR_MATERIALS_UNLIT:o[u]=new ko;break;case ve.KHR_DRACO_MESH_COMPRESSION:o[u]=new sr(s,this.dracoLoader);break;case ve.KHR_TEXTURE_TRANSFORM:o[u]=new or;break;case ve.KHR_MESH_QUANTIZATION:o[u]=new rr;break;default:c.indexOf(u)>=0&&r[u]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+u+'".')}}a.setExtensions(o),a.setPlugins(r),a.parse(i,n)}parseAsync(e,t){let i=this;return new Promise(function(n,s){i.parse(e,t,n,s)})}};function ap(){let l={};return{get:function(e){return l[e]},add:function(e,t){l[e]=t},remove:function(e){delete l[e]},removeAll:function(){l={}}}}var ve={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"},zo=class{constructor(e){this.parser=e,this.name=ve.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let i=0,n=t.length;i<n;i++){let s=t[i];s.extensions&&s.extensions[this.name]&&s.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,s.extensions[this.name].light)}}_loadLight(e){let t=this.parser,i="light:"+e,n=t.cache.get(i);if(n)return n;let s=t.json,a=((s.extensions&&s.extensions[this.name]||{}).lights||[])[e],h,u=new ui(16777215);a.color!==void 0&&u.setRGB(a.color[0],a.color[1],a.color[2],Dt);let c=a.range!==void 0?a.range:0;switch(a.type){case"directional":h=new Td(u),h.target.position.set(0,0,-1),h.add(h.target);break;case"point":h=new bd(u),h.distance=c;break;case"spot":h=new wd(u),h.distance=c,a.spot=a.spot||{},a.spot.innerConeAngle=a.spot.innerConeAngle!==void 0?a.spot.innerConeAngle:0,a.spot.outerConeAngle=a.spot.outerConeAngle!==void 0?a.spot.outerConeAngle:Math.PI/4,h.angle=a.spot.outerConeAngle,h.penumbra=1-a.spot.innerConeAngle/a.spot.outerConeAngle,h.target.position.set(0,0,-1),h.add(h.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+a.type)}return h.position.set(0,0,0),h.decay=2,It(h,a),a.intensity!==void 0&&(h.intensity=a.intensity),h.name=t.createUniqueName(a.name||"light_"+e),n=Promise.resolve(h),t.cache.add(i,n),n}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){let t=this,i=this.parser,s=i.json.nodes[e],r=(s.extensions&&s.extensions[this.name]||{}).light;return r===void 0?null:this._loadLight(r).then(function(a){return i._getNodeRef(t.cache,r,a)})}},ko=class{constructor(){this.name=ve.KHR_MATERIALS_UNLIT}getMaterialType(){return tn}extendParams(e,t,i){let n=[];e.color=new ui(1,1,1),e.opacity=1;let s=t.pbrMetallicRoughness;if(s){if(Array.isArray(s.baseColorFactor)){let o=s.baseColorFactor;e.color.setRGB(o[0],o[1],o[2],Dt),e.opacity=o[3]}s.baseColorTexture!==void 0&&n.push(i.assignTexture(e,"map",s.baseColorTexture,hi))}return Promise.all(n)}},Xo=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=this.parser.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=n.extensions[this.name].emissiveStrength;return s!==void 0&&(t.emissiveIntensity=s),Promise.resolve()}},Ho=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let i=this.parser,n=i.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=[],o=n.extensions[this.name];if(o.clearcoatFactor!==void 0&&(t.clearcoat=o.clearcoatFactor),o.clearcoatTexture!==void 0&&s.push(i.assignTexture(t,"clearcoatMap",o.clearcoatTexture)),o.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=o.clearcoatRoughnessFactor),o.clearcoatRoughnessTexture!==void 0&&s.push(i.assignTexture(t,"clearcoatRoughnessMap",o.clearcoatRoughnessTexture)),o.clearcoatNormalTexture!==void 0&&(s.push(i.assignTexture(t,"clearcoatNormalMap",o.clearcoatNormalTexture)),o.clearcoatNormalTexture.scale!==void 0)){let r=o.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Nl(r,r)}return Promise.all(s)}},Vo=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_DISPERSION}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let n=this.parser.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=n.extensions[this.name];return t.dispersion=s.dispersion!==void 0?s.dispersion:0,Promise.resolve()}},jo=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let i=this.parser,n=i.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=[],o=n.extensions[this.name];return o.iridescenceFactor!==void 0&&(t.iridescence=o.iridescenceFactor),o.iridescenceTexture!==void 0&&s.push(i.assignTexture(t,"iridescenceMap",o.iridescenceTexture)),o.iridescenceIor!==void 0&&(t.iridescenceIOR=o.iridescenceIor),t.iridescenceThicknessRange===void 0&&(t.iridescenceThicknessRange=[100,400]),o.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessRange[0]=o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessRange[1]=o.iridescenceThicknessMaximum),o.iridescenceThicknessTexture!==void 0&&s.push(i.assignTexture(t,"iridescenceThicknessMap",o.iridescenceThicknessTexture)),Promise.all(s)}},Go=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_SHEEN}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let i=this.parser,n=i.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=[];t.sheenColor=new ui(0,0,0),t.sheenRoughness=0,t.sheen=1;let o=n.extensions[this.name];if(o.sheenColorFactor!==void 0){let r=o.sheenColorFactor;t.sheenColor.setRGB(r[0],r[1],r[2],Dt)}return o.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=o.sheenRoughnessFactor),o.sheenColorTexture!==void 0&&s.push(i.assignTexture(t,"sheenColorMap",o.sheenColorTexture,hi)),o.sheenRoughnessTexture!==void 0&&s.push(i.assignTexture(t,"sheenRoughnessMap",o.sheenRoughnessTexture)),Promise.all(s)}},Yo=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let i=this.parser,n=i.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=[],o=n.extensions[this.name];return o.transmissionFactor!==void 0&&(t.transmission=o.transmissionFactor),o.transmissionTexture!==void 0&&s.push(i.assignTexture(t,"transmissionMap",o.transmissionTexture)),Promise.all(s)}},Wo=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_VOLUME}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let i=this.parser,n=i.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=[],o=n.extensions[this.name];t.thickness=o.thicknessFactor!==void 0?o.thicknessFactor:0,o.thicknessTexture!==void 0&&s.push(i.assignTexture(t,"thicknessMap",o.thicknessTexture)),t.attenuationDistance=o.attenuationDistance||1/0;let r=o.attenuationColor||[1,1,1];return t.attenuationColor=new ui().setRGB(r[0],r[1],r[2],Dt),Promise.all(s)}},Qo=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_IOR}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let n=this.parser.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=n.extensions[this.name];return t.ior=s.ior!==void 0?s.ior:1.5,Promise.resolve()}},Ko=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_SPECULAR}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let i=this.parser,n=i.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=[],o=n.extensions[this.name];t.specularIntensity=o.specularFactor!==void 0?o.specularFactor:1,o.specularTexture!==void 0&&s.push(i.assignTexture(t,"specularIntensityMap",o.specularTexture));let r=o.specularColorFactor||[1,1,1];return t.specularColor=new ui().setRGB(r[0],r[1],r[2],Dt),o.specularColorTexture!==void 0&&s.push(i.assignTexture(t,"specularColorMap",o.specularColorTexture,hi)),Promise.all(s)}},qo=class{constructor(e){this.parser=e,this.name=ve.EXT_MATERIALS_BUMP}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let i=this.parser,n=i.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=[],o=n.extensions[this.name];return t.bumpScale=o.bumpFactor!==void 0?o.bumpFactor:1,o.bumpTexture!==void 0&&s.push(i.assignTexture(t,"bumpMap",o.bumpTexture)),Promise.all(s)}},Zo=class{constructor(e){this.parser=e,this.name=ve.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){let i=this.parser.json.materials[e];return!i.extensions||!i.extensions[this.name]?null:St}extendMaterialParams(e,t){let i=this.parser,n=i.json.materials[e];if(!n.extensions||!n.extensions[this.name])return Promise.resolve();let s=[],o=n.extensions[this.name];return o.anisotropyStrength!==void 0&&(t.anisotropy=o.anisotropyStrength),o.anisotropyRotation!==void 0&&(t.anisotropyRotation=o.anisotropyRotation),o.anisotropyTexture!==void 0&&s.push(i.assignTexture(t,"anisotropyMap",o.anisotropyTexture)),Promise.all(s)}},Jo=class{constructor(e){this.parser=e,this.name=ve.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,i=t.json,n=i.textures[e];if(!n.extensions||!n.extensions[this.name])return null;let s=n.extensions[this.name],o=t.options.ktx2Loader;if(!o){if(i.extensionsRequired&&i.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,s.source,o)}},$o=class{constructor(e){this.parser=e,this.name=ve.EXT_TEXTURE_WEBP,this.isSupported=null}loadTexture(e){let t=this.name,i=this.parser,n=i.json,s=n.textures[e];if(!s.extensions||!s.extensions[t])return null;let o=s.extensions[t],r=n.images[o.source],a=i.textureLoader;if(r.uri){let h=i.options.manager.getHandler(r.uri);h!==null&&(a=h)}return this.detectSupport().then(function(h){if(h)return i.loadTextureImage(e,o.source,a);if(n.extensionsRequired&&n.extensionsRequired.indexOf(t)>=0)throw new Error("THREE.GLTFLoader: WebP required by asset but unsupported.");return i.loadTexture(e)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(e){let t=new Image;t.src="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA",t.onload=t.onerror=function(){e(t.height===1)}})),this.isSupported}},er=class{constructor(e){this.parser=e,this.name=ve.EXT_TEXTURE_AVIF,this.isSupported=null}loadTexture(e){let t=this.name,i=this.parser,n=i.json,s=n.textures[e];if(!s.extensions||!s.extensions[t])return null;let o=s.extensions[t],r=n.images[o.source],a=i.textureLoader;if(r.uri){let h=i.options.manager.getHandler(r.uri);h!==null&&(a=h)}return this.detectSupport().then(function(h){if(h)return i.loadTextureImage(e,o.source,a);if(n.extensionsRequired&&n.extensionsRequired.indexOf(t)>=0)throw new Error("THREE.GLTFLoader: AVIF required by asset but unsupported.");return i.loadTexture(e)})}detectSupport(){return this.isSupported||(this.isSupported=new Promise(function(e){let t=new Image;t.src="data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=",t.onload=t.onerror=function(){e(t.height===1)}})),this.isSupported}},tr=class{constructor(e){this.name=ve.EXT_MESHOPT_COMPRESSION,this.parser=e}loadBufferView(e){let t=this.parser.json,i=t.bufferViews[e];if(i.extensions&&i.extensions[this.name]){let n=i.extensions[this.name],s=this.parser.getDependency("buffer",n.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return s.then(function(r){let a=n.byteOffset||0,h=n.byteLength||0,u=n.count,c=n.byteStride,f=new Uint8Array(r,a,h);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(u,c,f,n.mode,n.filter).then(function(m){return m.buffer}):o.ready.then(function(){let m=new ArrayBuffer(u*c);return o.decodeGltfBuffer(new Uint8Array(m),u,c,f,n.mode,n.filter),m})})}else return null}},ir=class{constructor(e){this.name=ve.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,i=t.nodes[e];if(!i.extensions||!i.extensions[this.name]||i.mesh===void 0)return null;let n=t.meshes[i.mesh];for(let h of n.primitives)if(h.mode!==ot.TRIANGLES&&h.mode!==ot.TRIANGLE_STRIP&&h.mode!==ot.TRIANGLE_FAN&&h.mode!==void 0)return null;let o=i.extensions[this.name].attributes,r=[],a={};for(let h in o)r.push(this.parser.getDependency("accessor",o[h]).then(u=>(a[h]=u,a[h])));return r.length<1?null:(r.push(this.parser.createNodeMesh(e)),Promise.all(r).then(h=>{let u=h.pop(),c=u.isGroup?u.children:[u],f=h[0].count,m=[];for(let y of c){let p=new bs,d=new Ei,A=new Ul,x=new Ei(1,1,1),v=new Sd(y.geometry,y.material,f);for(let g=0;g<f;g++)a.TRANSLATION&&d.fromBufferAttribute(a.TRANSLATION,g),a.ROTATION&&A.fromBufferAttribute(a.ROTATION,g),a.SCALE&&x.fromBufferAttribute(a.SCALE,g),v.setMatrixAt(g,p.compose(d,A,x));for(let g in a)if(g==="_COLOR_0"){let T=a[g];v.instanceColor=new Ed(T.array,T.itemSize,T.normalized)}else g!=="TRANSLATION"&&g!=="ROTATION"&&g!=="SCALE"&&y.geometry.setAttribute(g,a[g]);Bl.prototype.copy.call(v,y),this.parser.assignFinalMaterial(v),m.push(v)}return u.isGroup?(u.clear(),u.add(...m),u):m[0]}))}},Vl="glTF",en=12,Rl={JSON:1313821514,BIN:5130562},nr=class{constructor(e){this.name=ve.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,en);if(this.header={magic:Tt(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==Vl)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");let i=this.header.length-en,n=new DataView(e,en),s=0;for(;s<i;){let o=n.getUint32(s,!0);s+=4;let r=n.getUint32(s,!0);if(s+=4,r===Rl.JSON){let a=new Uint8Array(e,en+s,o);this.content=Tt(a)}else if(r===Rl.BIN){let a=en+s;this.body=e.slice(a,a+o)}s+=o}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}},sr=class{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=ve.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let i=this.json,n=this.dracoLoader,s=e.extensions[this.name].bufferView,o=e.extensions[this.name].attributes,r={},a={},h={};for(let u in o){let c=lr[u]||u.toLowerCase();r[c]=o[u]}for(let u in e.attributes){let c=lr[u]||u.toLowerCase();if(o[u]!==void 0){let f=i.accessors[e.attributes[u]],m=Mi[f.componentType];h[c]=m.name,a[c]=f.normalized===!0}}return t.getDependency("bufferView",s).then(function(u){return new Promise(function(c,f){n.decodeDracoFile(u,function(m){for(let y in m.attributes){let p=m.attributes[y],d=a[y];d!==void 0&&(p.normalized=d)}c(m)},r,h,Dt,f)})})}},or=class{constructor(){this.name=ve.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){return(t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0||(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),e.needsUpdate=!0),e}},rr=class{constructor(){this.name=ve.KHR_MESH_QUANTIZATION}},Ss=class extends op{constructor(e,t,i,n){super(e,t,i,n)}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,n=this.valueSize,s=e*n*3+n;for(let o=0;o!==n;o++)t[o]=i[s+o];return t}interpolate_(e,t,i,n){let s=this.resultBuffer,o=this.sampleValues,r=this.valueSize,a=r*2,h=r*3,u=n-t,c=(i-t)/u,f=c*c,m=f*c,y=e*h,p=y-h,d=-2*m+3*f,A=m-f,x=1-d,v=A-f+c;for(let g=0;g!==r;g++){let T=o[p+g+r],S=o[p+g+a]*u,F=o[y+g+r],w=o[y+g]*u;s[g]=x*T+v*S+d*F+A*w}return s}},lp=new Ul,ar=class extends Ss{interpolate_(e,t,i,n){let s=super.interpolate_(e,t,i,n);return lp.fromArray(s).normalize().toArray(s),s}},ot={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},Mi={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},Cl={9728:Kd,9729:zl,9984:qd,9985:Zd,9986:Jd,9987:kl},Il={33071:$d,33648:ep,10497:Bo},Oo={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},lr={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",...Ke>=152?{TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3"}:{TEXCOORD_0:"uv",TEXCOORD_1:"uv2"},COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},Vt={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},cp={CUBICSPLINE:void 0,LINEAR:Hl,STEP:tp},No={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function hp(l){return l.DefaultMaterial===void 0&&(l.DefaultMaterial=new Xl({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:ip})),l.DefaultMaterial}function ci(l,e,t){for(let i in t.extensions)l[i]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[i]=t.extensions[i])}function It(l,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(l.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function up(l,e,t){let i=!1,n=!1,s=!1;for(let h=0,u=e.length;h<u;h++){let c=e[h];if(c.POSITION!==void 0&&(i=!0),c.NORMAL!==void 0&&(n=!0),c.COLOR_0!==void 0&&(s=!0),i&&n&&s)break}if(!i&&!n&&!s)return Promise.resolve(l);let o=[],r=[],a=[];for(let h=0,u=e.length;h<u;h++){let c=e[h];if(i){let f=c.POSITION!==void 0?t.getDependency("accessor",c.POSITION):l.attributes.position;o.push(f)}if(n){let f=c.NORMAL!==void 0?t.getDependency("accessor",c.NORMAL):l.attributes.normal;r.push(f)}if(s){let f=c.COLOR_0!==void 0?t.getDependency("accessor",c.COLOR_0):l.attributes.color;a.push(f)}}return Promise.all([Promise.all(o),Promise.all(r),Promise.all(a)]).then(function(h){let u=h[0],c=h[1],f=h[2];return i&&(l.morphAttributes.position=u),n&&(l.morphAttributes.normal=c),s&&(l.morphAttributes.color=f),l.morphTargetsRelative=!0,l})}function fp(l,e){if(l.updateMorphTargets(),e.weights!==void 0)for(let t=0,i=e.weights.length;t<i;t++)l.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){let t=e.extras.targetNames;if(l.morphTargetInfluences.length===t.length){l.morphTargetDictionary={};for(let i=0,n=t.length;i<n;i++)l.morphTargetDictionary[t[i]]=i}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function dp(l){let e,t=l.extensions&&l.extensions[ve.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Uo(t.attributes):e=l.indices+":"+Uo(l.attributes)+":"+l.mode,l.targets!==void 0)for(let i=0,n=l.targets.length;i<n;i++)e+=":"+Uo(l.targets[i]);return e}function Uo(l){let e="",t=Object.keys(l).sort();for(let i=0,n=t.length;i<n;i++)e+=t[i]+":"+l[t[i]]+";";return e}function cr(l){switch(l){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function pp(l){return l.search(/\.jpe?g($|\?)/i)>0||l.search(/^data\:image\/jpeg/)===0?"image/jpeg":l.search(/\.webp($|\?)/i)>0||l.search(/^data\:image\/webp/)===0?"image/webp":"image/png"}var mp=new bs,hr=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new ap,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let i=!1,n=!1,s=-1;typeof navigator<"u"&&typeof navigator.userAgent<"u"&&(i=/^((?!chrome|android).)*safari/i.test(navigator.userAgent)===!0,n=navigator.userAgent.indexOf("Firefox")>-1,s=n?navigator.userAgent.match(/Firefox\/([0-9]+)\./)[1]:-1),typeof createImageBitmap>"u"||i||n&&s<98?this.textureLoader=new Md(this.options.manager):this.textureLoader=new Pd(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Ol(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let i=this,n=this.json,s=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([i.getDependencies("scene"),i.getDependencies("animation"),i.getDependencies("camera")])}).then(function(o){let r={scene:o[0][n.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:n.asset,parser:i,userData:{}};return ci(s,r,n),It(r,n),Promise.all(i._invokeAll(function(a){return a.afterRoot&&a.afterRoot(r)})).then(function(){for(let a of r.scenes)a.updateMatrixWorld();e(r)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],i=this.json.meshes||[];for(let n=0,s=t.length;n<s;n++){let o=t[n].joints;for(let r=0,a=o.length;r<a;r++)e[o[r]].isBone=!0}for(let n=0,s=e.length;n<s;n++){let o=e[n];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(i[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,i){if(e.refs[t]<=1)return i;let n=i.clone(),s=(o,r)=>{let a=this.associations.get(o);a!=null&&this.associations.set(r,a);for(let[h,u]of o.children.entries())s(u,r.children[h])};return s(i,n),n.name+="_instance_"+e.uses[t]++,n}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let i=0;i<t.length;i++){let n=e(t[i]);if(n)return n}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let i=[];for(let n=0;n<t.length;n++){let s=e(t[n]);s&&i.push(s)}return i}getDependency(e,t){let i=e+":"+t,n=this.cache.get(i);if(!n){switch(e){case"scene":n=this.loadScene(t);break;case"node":n=this._invokeOne(function(s){return s.loadNode&&s.loadNode(t)});break;case"mesh":n=this._invokeOne(function(s){return s.loadMesh&&s.loadMesh(t)});break;case"accessor":n=this.loadAccessor(t);break;case"bufferView":n=this._invokeOne(function(s){return s.loadBufferView&&s.loadBufferView(t)});break;case"buffer":n=this.loadBuffer(t);break;case"material":n=this._invokeOne(function(s){return s.loadMaterial&&s.loadMaterial(t)});break;case"texture":n=this._invokeOne(function(s){return s.loadTexture&&s.loadTexture(t)});break;case"skin":n=this.loadSkin(t);break;case"animation":n=this._invokeOne(function(s){return s.loadAnimation&&s.loadAnimation(t)});break;case"camera":n=this.loadCamera(t);break;default:if(n=this._invokeOne(function(s){return s!=this&&s.getDependency&&s.getDependency(e,t)}),!n)throw new Error("Unknown type: "+e);break}this.cache.add(i,n)}return n}getDependencies(e){let t=this.cache.get(e);if(!t){let i=this,n=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(n.map(function(s,o){return i.getDependency(e,o)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],i=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[ve.KHR_BINARY_GLTF].body);let n=this.options;return new Promise(function(s,o){i.load(nn.resolveURL(t.uri,n.path),s,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(i){let n=t.byteLength||0,s=t.byteOffset||0;return i.slice(s,s+n)})}loadAccessor(e){let t=this,i=this.json,n=this.json.accessors[e];if(n.bufferView===void 0&&n.sparse===void 0){let o=Oo[n.type],r=Mi[n.componentType],a=n.normalized===!0,h=new r(n.count*o);return Promise.resolve(new Co(h,o,a))}let s=[];return n.bufferView!==void 0?s.push(this.getDependency("bufferView",n.bufferView)):s.push(null),n.sparse!==void 0&&(s.push(this.getDependency("bufferView",n.sparse.indices.bufferView)),s.push(this.getDependency("bufferView",n.sparse.values.bufferView))),Promise.all(s).then(function(o){let r=o[0],a=Oo[n.type],h=Mi[n.componentType],u=h.BYTES_PER_ELEMENT,c=u*a,f=n.byteOffset||0,m=n.bufferView!==void 0?i.bufferViews[n.bufferView].byteStride:void 0,y=n.normalized===!0,p,d;if(m&&m!==c){let A=Math.floor(f/m),x="InterleavedBuffer:"+n.bufferView+":"+n.componentType+":"+A+":"+n.count,v=t.cache.get(x);v||(p=new h(r,A*m,n.count*m/u),v=new Fd(p,m/u),t.cache.add(x,v)),d=new Ld(v,a,f%m/u,y)}else r===null?p=new h(n.count*a):p=new h(r,f,n.count*a),d=new Co(p,a,y);if(n.sparse!==void 0){let A=Oo.SCALAR,x=Mi[n.sparse.indices.componentType],v=n.sparse.indices.byteOffset||0,g=n.sparse.values.byteOffset||0,T=new x(o[1],v,n.sparse.count*A),S=new h(o[2],g,n.sparse.count*a);r!==null&&(d=new Co(d.array.slice(),d.itemSize,d.normalized));for(let F=0,w=T.length;F<w;F++){let P=T[F];if(d.setX(P,S[F*a]),a>=2&&d.setY(P,S[F*a+1]),a>=3&&d.setZ(P,S[F*a+2]),a>=4&&d.setW(P,S[F*a+3]),a>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}}return d})}loadTexture(e){let t=this.json,i=this.options,s=t.textures[e].source,o=t.images[s],r=this.textureLoader;if(o.uri){let a=i.manager.getHandler(o.uri);a!==null&&(r=a)}return this.loadTextureImage(e,s,r)}loadTextureImage(e,t,i){let n=this,s=this.json,o=s.textures[e],r=s.images[t],a=(r.uri||r.bufferView)+":"+o.sampler;if(this.textureCache[a])return this.textureCache[a];let h=this.loadImageSource(t,i).then(function(u){u.flipY=!1,u.name=o.name||r.name||"",u.name===""&&typeof r.uri=="string"&&r.uri.startsWith("data:image/")===!1&&(u.name=r.uri);let f=(s.samplers||{})[o.sampler]||{};return u.magFilter=Cl[f.magFilter]||zl,u.minFilter=Cl[f.minFilter]||kl,u.wrapS=Il[f.wrapS]||Bo,u.wrapT=Il[f.wrapT]||Bo,n.associations.set(u,{textures:e}),u}).catch(function(){return null});return this.textureCache[a]=h,h}loadImageSource(e,t){let i=this,n=this.json,s=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(c=>c.clone());let o=n.images[e],r=self.URL||self.webkitURL,a=o.uri||"",h=!1;if(o.bufferView!==void 0)a=i.getDependency("bufferView",o.bufferView).then(function(c){h=!0;let f=new Blob([c],{type:o.mimeType});return a=r.createObjectURL(f),a});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");let u=Promise.resolve(a).then(function(c){return new Promise(function(f,m){let y=f;t.isImageBitmapLoader===!0&&(y=function(p){let d=new Ml(p);d.needsUpdate=!0,f(d)}),t.load(nn.resolveURL(c,s.path),y,void 0,m)})}).then(function(c){return h===!0&&r.revokeObjectURL(a),It(c,o),c.userData.mimeType=o.mimeType||pp(o.uri),c}).catch(function(c){throw console.error("THREE.GLTFLoader: Couldn't load texture",a),c});return this.sourceCache[e]=u,u}assignTexture(e,t,i,n){let s=this;return this.getDependency("texture",i.index).then(function(o){if(!o)return null;if(i.texCoord!==void 0&&i.texCoord>0&&(o=o.clone(),o.channel=i.texCoord),s.extensions[ve.KHR_TEXTURE_TRANSFORM]){let r=i.extensions!==void 0?i.extensions[ve.KHR_TEXTURE_TRANSFORM]:void 0;if(r){let a=s.associations.get(o);o=s.extensions[ve.KHR_TEXTURE_TRANSFORM].extendTexture(o,r),s.associations.set(o,a)}}return n!==void 0&&(typeof n=="number"&&(n=n===_l?hi:Dt),"colorSpace"in o?o.colorSpace=n:o.encoding=n===hi?_l:rp),e[t]=o,o})}assignFinalMaterial(e){let t=e.geometry,i=e.material,n=t.attributes.tangent===void 0,s=t.attributes.color!==void 0,o=t.attributes.normal===void 0;if(e.isPoints){let r="PointsMaterial:"+i.uuid,a=this.cache.get(r);a||(a=new _d,Io.prototype.copy.call(a,i),a.color.copy(i.color),a.map=i.map,a.sizeAttenuation=!1,this.cache.add(r,a)),i=a}else if(e.isLine){let r="LineBasicMaterial:"+i.uuid,a=this.cache.get(r);a||(a=new Rd,Io.prototype.copy.call(a,i),a.color.copy(i.color),a.map=i.map,this.cache.add(r,a)),i=a}if(n||s||o){let r="ClonedMaterial:"+i.uuid+":";n&&(r+="derivative-tangents:"),s&&(r+="vertex-colors:"),o&&(r+="flat-shading:");let a=this.cache.get(r);a||(a=i.clone(),s&&(a.vertexColors=!0),o&&(a.flatShading=!0),n&&(a.normalScale&&(a.normalScale.y*=-1),a.clearcoatNormalScale&&(a.clearcoatNormalScale.y*=-1)),this.cache.add(r,a),this.associations.set(a,this.associations.get(i))),i=a}e.material=i}getMaterialType(){return Xl}loadMaterial(e){let t=this,i=this.json,n=this.extensions,s=i.materials[e],o,r={},a=s.extensions||{},h=[];if(a[ve.KHR_MATERIALS_UNLIT]){let c=n[ve.KHR_MATERIALS_UNLIT];o=c.getMaterialType(),h.push(c.extendParams(r,s,t))}else{let c=s.pbrMetallicRoughness||{};if(r.color=new ui(1,1,1),r.opacity=1,Array.isArray(c.baseColorFactor)){let f=c.baseColorFactor;r.color.setRGB(f[0],f[1],f[2],Dt),r.opacity=f[3]}c.baseColorTexture!==void 0&&h.push(t.assignTexture(r,"map",c.baseColorTexture,hi)),r.metalness=c.metallicFactor!==void 0?c.metallicFactor:1,r.roughness=c.roughnessFactor!==void 0?c.roughnessFactor:1,c.metallicRoughnessTexture!==void 0&&(h.push(t.assignTexture(r,"metalnessMap",c.metallicRoughnessTexture)),h.push(t.assignTexture(r,"roughnessMap",c.metallicRoughnessTexture))),o=this._invokeOne(function(f){return f.getMaterialType&&f.getMaterialType(e)}),h.push(Promise.all(this._invokeAll(function(f){return f.extendMaterialParams&&f.extendMaterialParams(e,r)})))}s.doubleSided===!0&&(r.side=Cd);let u=s.alphaMode||No.OPAQUE;if(u===No.BLEND?(r.transparent=!0,r.depthWrite=!1):(r.transparent=!1,u===No.MASK&&(r.alphaTest=s.alphaCutoff!==void 0?s.alphaCutoff:.5)),s.normalTexture!==void 0&&o!==tn&&(h.push(t.assignTexture(r,"normalMap",s.normalTexture)),r.normalScale=new Nl(1,1),s.normalTexture.scale!==void 0)){let c=s.normalTexture.scale;r.normalScale.set(c,c)}if(s.occlusionTexture!==void 0&&o!==tn&&(h.push(t.assignTexture(r,"aoMap",s.occlusionTexture)),s.occlusionTexture.strength!==void 0&&(r.aoMapIntensity=s.occlusionTexture.strength)),s.emissiveFactor!==void 0&&o!==tn){let c=s.emissiveFactor;r.emissive=new ui().setRGB(c[0],c[1],c[2],Dt)}return s.emissiveTexture!==void 0&&o!==tn&&h.push(t.assignTexture(r,"emissiveMap",s.emissiveTexture,hi)),Promise.all(h).then(function(){let c=new o(r);return s.name&&(c.name=s.name),It(c,s),t.associations.set(c,{materials:e}),s.extensions&&ci(n,c,s),c})}createUniqueName(e){let t=Id.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){let t=this,i=this.extensions,n=this.primitiveCache;function s(r){return i[ve.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(r,t).then(function(a){return Dl(a,r,t)})}let o=[];for(let r=0,a=e.length;r<a;r++){let h=e[r],u=dp(h),c=n[u];if(c)o.push(c.promise);else{let f;h.extensions&&h.extensions[ve.KHR_DRACO_MESH_COMPRESSION]?f=s(h):f=Dl(new Dd,h,t),n[u]={primitive:h,promise:f},o.push(f)}}return Promise.all(o)}loadMesh(e){let t=this,i=this.json,n=this.extensions,s=i.meshes[e],o=s.primitives,r=[];for(let a=0,h=o.length;a<h;a++){let u=o[a].material===void 0?hp(this.cache):this.getDependency("material",o[a].material);r.push(u)}return r.push(t.loadGeometries(o)),Promise.all(r).then(function(a){let h=a.slice(0,a.length-1),u=a[a.length-1],c=[];for(let m=0,y=u.length;m<y;m++){let p=u[m],d=o[m],A,x=h[m];if(d.mode===ot.TRIANGLES||d.mode===ot.TRIANGLE_STRIP||d.mode===ot.TRIANGLE_FAN||d.mode===void 0)A=s.isSkinnedMesh===!0?new Od(p,x):new Nd(p,x),A.isSkinnedMesh===!0&&A.normalizeSkinWeights(),d.mode===ot.TRIANGLE_STRIP?A.geometry=Rn(A.geometry,Ud):d.mode===ot.TRIANGLE_FAN&&(A.geometry=Rn(A.geometry,Bd));else if(d.mode===ot.LINES)A=new zd(p,x);else if(d.mode===ot.LINE_STRIP)A=new kd(p,x);else if(d.mode===ot.LINE_LOOP)A=new Xd(p,x);else if(d.mode===ot.POINTS)A=new Hd(p,x);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+d.mode);Object.keys(A.geometry.morphAttributes).length>0&&fp(A,s),A.name=t.createUniqueName(s.name||"mesh_"+e),It(A,s),d.extensions&&ci(n,A,d),t.assignFinalMaterial(A),c.push(A)}for(let m=0,y=c.length;m<y;m++)t.associations.set(c[m],{meshes:e,primitives:m});if(c.length===1)return s.extensions&&ci(n,c[0],s),c[0];let f=new Do;s.extensions&&ci(n,f,s),t.associations.set(f,{meshes:e});for(let m=0,y=c.length;m<y;m++)f.add(c[m]);return f})}loadCamera(e){let t,i=this.json.cameras[e],n=i[i.type];if(!n){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return i.type==="perspective"?t=new Vd(jd.radToDeg(n.yfov),n.aspectRatio||1,n.znear||1,n.zfar||2e6):i.type==="orthographic"&&(t=new Gd(-n.xmag,n.xmag,n.ymag,-n.ymag,n.znear,n.zfar)),i.name&&(t.name=this.createUniqueName(i.name)),It(t,i),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],i=[];for(let n=0,s=t.joints.length;n<s;n++)i.push(this._loadNodeShallow(t.joints[n]));return t.inverseBindMatrices!==void 0?i.push(this.getDependency("accessor",t.inverseBindMatrices)):i.push(null),Promise.all(i).then(function(n){let s=n.pop(),o=n,r=[],a=[];for(let h=0,u=o.length;h<u;h++){let c=o[h];if(c){r.push(c);let f=new bs;s!==null&&f.fromArray(s.array,h*16),a.push(f)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[h])}return new Yd(r,a)})}loadAnimation(e){let t=this.json,i=this,n=t.animations[e],s=n.name?n.name:"animation_"+e,o=[],r=[],a=[],h=[],u=[];for(let c=0,f=n.channels.length;c<f;c++){let m=n.channels[c],y=n.samplers[m.sampler],p=m.target,d=p.node,A=n.parameters!==void 0?n.parameters[y.input]:y.input,x=n.parameters!==void 0?n.parameters[y.output]:y.output;p.node!==void 0&&(o.push(this.getDependency("node",d)),r.push(this.getDependency("accessor",A)),a.push(this.getDependency("accessor",x)),h.push(y),u.push(p))}return Promise.all([Promise.all(o),Promise.all(r),Promise.all(a),Promise.all(h),Promise.all(u)]).then(function(c){let f=c[0],m=c[1],y=c[2],p=c[3],d=c[4],A=[];for(let x=0,v=f.length;x<v;x++){let g=f[x],T=m[x],S=y[x],F=p[x],w=d[x];if(g===void 0)continue;g.updateMatrix&&g.updateMatrix();let P=i._createAnimationTracks(g,T,S,F,w);if(P)for(let E=0;E<P.length;E++)A.push(P[E])}return new Wd(s,void 0,A)})}createNodeMesh(e){let t=this.json,i=this,n=t.nodes[e];return n.mesh===void 0?null:i.getDependency("mesh",n.mesh).then(function(s){let o=i._getNodeRef(i.meshCache,n.mesh,s);return n.weights!==void 0&&o.traverse(function(r){if(r.isMesh)for(let a=0,h=n.weights.length;a<h;a++)r.morphTargetInfluences[a]=n.weights[a]}),o})}loadNode(e){let t=this.json,i=this,n=t.nodes[e],s=i._loadNodeShallow(e),o=[],r=n.children||[];for(let h=0,u=r.length;h<u;h++)o.push(i.getDependency("node",r[h]));let a=n.skin===void 0?Promise.resolve(null):i.getDependency("skin",n.skin);return Promise.all([s,Promise.all(o),a]).then(function(h){let u=h[0],c=h[1],f=h[2];f!==null&&u.traverse(function(m){m.isSkinnedMesh&&m.bind(f,mp)});for(let m=0,y=c.length;m<y;m++)u.add(c[m]);return u})}_loadNodeShallow(e){let t=this.json,i=this.extensions,n=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let s=t.nodes[e],o=s.name?n.createUniqueName(s.name):"",r=[],a=n._invokeOne(function(h){return h.createNodeMesh&&h.createNodeMesh(e)});return a&&r.push(a),s.camera!==void 0&&r.push(n.getDependency("camera",s.camera).then(function(h){return n._getNodeRef(n.cameraCache,s.camera,h)})),n._invokeAll(function(h){return h.createNodeAttachment&&h.createNodeAttachment(e)}).forEach(function(h){r.push(h)}),this.nodeCache[e]=Promise.all(r).then(function(h){let u;if(s.isBone===!0?u=new Qd:h.length>1?u=new Do:h.length===1?u=h[0]:u=new Bl,u!==h[0])for(let c=0,f=h.length;c<f;c++)u.add(h[c]);if(s.name&&(u.userData.name=s.name,u.name=o),It(u,s),s.extensions&&ci(i,u,s),s.matrix!==void 0){let c=new bs;c.fromArray(s.matrix),u.applyMatrix4(c)}else s.translation!==void 0&&u.position.fromArray(s.translation),s.rotation!==void 0&&u.quaternion.fromArray(s.rotation),s.scale!==void 0&&u.scale.fromArray(s.scale);return n.associations.has(u)||n.associations.set(u,{}),n.associations.get(u).nodes=e,u}),this.nodeCache[e]}loadScene(e){let t=this.extensions,i=this.json.scenes[e],n=this,s=new Do;i.name&&(s.name=n.createUniqueName(i.name)),It(s,i),i.extensions&&ci(t,s,i);let o=i.nodes||[],r=[];for(let a=0,h=o.length;a<h;a++)r.push(n.getDependency("node",o[a]));return Promise.all(r).then(function(a){for(let u=0,c=a.length;u<c;u++)s.add(a[u]);let h=u=>{let c=new Map;for(let[f,m]of n.associations)(f instanceof Io||f instanceof Ml)&&c.set(f,m);return u.traverse(f=>{let m=n.associations.get(f);m!=null&&c.set(f,m)}),c};return n.associations=h(s),s})}_createAnimationTracks(e,t,i,n,s){let o=[],r=e.name?e.name:e.uuid,a=[];Vt[s.path]===Vt.weights?e.traverse(function(f){f.morphTargetInfluences&&a.push(f.name?f.name:f.uuid)}):a.push(r);let h;switch(Vt[s.path]){case Vt.weights:h=Fl;break;case Vt.rotation:h=Ll;break;case Vt.position:case Vt.scale:h=Pl;break;default:i.itemSize===1?h=Fl:h=Pl;break}let u=n.interpolation!==void 0?cp[n.interpolation]:Hl,c=this._getArrayFromAccessor(i);for(let f=0,m=a.length;f<m;f++){let y=new h(a[f]+"."+Vt[s.path],t.array,c,u);n.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(y),o.push(y)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let i=cr(t.constructor),n=new Float32Array(t.length);for(let s=0,o=t.length;s<o;s++)n[s]=t[s]*i;t=n}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(i){let n=this instanceof Ll?ar:Ss;return new n(this.times,this.values,this.getValueSize()/3,i)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function gp(l,e,t){let i=e.attributes,n=new np;if(i.POSITION!==void 0){let r=t.json.accessors[i.POSITION],a=r.min,h=r.max;if(a!==void 0&&h!==void 0){if(n.set(new Ei(a[0],a[1],a[2]),new Ei(h[0],h[1],h[2])),r.normalized){let u=cr(Mi[r.componentType]);n.min.multiplyScalar(u),n.max.multiplyScalar(u)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;let s=e.targets;if(s!==void 0){let r=new Ei,a=new Ei;for(let h=0,u=s.length;h<u;h++){let c=s[h];if(c.POSITION!==void 0){let f=t.json.accessors[c.POSITION],m=f.min,y=f.max;if(m!==void 0&&y!==void 0){if(a.setX(Math.max(Math.abs(m[0]),Math.abs(y[0]))),a.setY(Math.max(Math.abs(m[1]),Math.abs(y[1]))),a.setZ(Math.max(Math.abs(m[2]),Math.abs(y[2]))),f.normalized){let p=cr(Mi[f.componentType]);a.multiplyScalar(p)}r.max(a)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}n.expandByVector(r)}l.boundingBox=n;let o=new sp;n.getCenter(o.center),o.radius=n.min.distanceTo(n.max)/2,l.boundingSphere=o}function Dl(l,e,t){let i=e.attributes,n=[];function s(o,r){return t.getDependency("accessor",o).then(function(a){l.setAttribute(r,a)})}for(let o in i){let r=lr[o]||o.toLowerCase();r in l.attributes||n.push(s(i[o],r))}if(e.indices!==void 0&&!l.index){let o=t.getDependency("accessor",e.indices).then(function(r){l.setIndex(r)});n.push(o)}return It(l,e),gp(l,e,t),Promise.all(n).then(function(){return e.targets!==void 0?up(l,e.targets,t):l})}import{BufferGeometry as vp,Vector3 as sn,Float32BufferAttribute as ur}from"three";var Es=class extends vp{constructor(e=(n,s,o)=>o.set(n,s,Math.cos(n)*Math.sin(s)),t=8,i=8){super(),this.type="ParametricGeometry",this.parameters={func:e,slices:t,stacks:i};let n=[],s=[],o=[],r=[],a=1e-5,h=new sn,u=new sn,c=new sn,f=new sn,m=new sn,y=t+1;for(let p=0;p<=i;p++){let d=p/i;for(let A=0;A<=t;A++){let x=A/t;e(x,d,u),s.push(u.x,u.y,u.z),x-a>=0?(e(x-a,d,c),f.subVectors(u,c)):(e(x+a,d,c),f.subVectors(c,u)),d-a>=0?(e(x,d-a,c),m.subVectors(u,c)):(e(x,d+a,c),m.subVectors(c,u)),h.crossVectors(f,m).normalize(),o.push(h.x,h.y,h.z),r.push(x,d)}}for(let p=0;p<i;p++)for(let d=0;d<t;d++){let A=p*y+d,x=p*y+d+1,v=(p+1)*y+d+1,g=(p+1)*y+d;n.push(A,x,g),n.push(x,v,g)}this.setIndex(n),this.setAttribute("position",new ur(s,3)),this.setAttribute("normal",new ur(o,3)),this.setAttribute("uv",new ur(r,2))}};import{BoxGeometry as xp,Vector3 as rn}from"three";var on=new rn;function rt(l,e,t,i,n,s){let o=2*Math.PI*n/4,r=Math.max(s-2*n,0),a=Math.PI/4;on.copy(e),on[i]=0,on.normalize();let h=.5*o/(o+r),u=1-on.angleTo(l)/a;return Math.sign(on[t])===1?u*h:r/(o+r)+h+h*(1-u)}var Ms=class extends xp{constructor(e=1,t=1,i=1,n=2,s=.1){if(n=n*2+1,s=Math.min(e/2,t/2,i/2,s),super(1,1,1,n,n,n),n===1)return;let o=this.toNonIndexed();this.index=null,this.attributes.position=o.attributes.position,this.attributes.normal=o.attributes.normal,this.attributes.uv=o.attributes.uv;let r=new rn,a=new rn,h=new rn(e,t,i).divideScalar(2).subScalar(s),u=this.attributes.position.array,c=this.attributes.normal.array,f=this.attributes.uv.array,m=u.length/6,y=new rn,p=.5/n;for(let d=0,A=0;d<u.length;d+=3,A+=2)switch(r.fromArray(u,d),a.copy(r),a.x-=Math.sign(a.x)*p,a.y-=Math.sign(a.y)*p,a.z-=Math.sign(a.z)*p,a.normalize(),u[d+0]=h.x*Math.sign(r.x)+a.x*s,u[d+1]=h.y*Math.sign(r.y)+a.y*s,u[d+2]=h.z*Math.sign(r.z)+a.z*s,c[d+0]=a.x,c[d+1]=a.y,c[d+2]=a.z,Math.floor(d/m)){case 0:y.set(1,0,0),f[A+0]=rt(y,a,"z","y",s,i),f[A+1]=1-rt(y,a,"y","z",s,t);break;case 1:y.set(-1,0,0),f[A+0]=1-rt(y,a,"z","y",s,i),f[A+1]=1-rt(y,a,"y","z",s,t);break;case 2:y.set(0,1,0),f[A+0]=1-rt(y,a,"x","z",s,e),f[A+1]=rt(y,a,"z","x",s,i);break;case 3:y.set(0,-1,0),f[A+0]=1-rt(y,a,"x","z",s,e),f[A+1]=1-rt(y,a,"z","x",s,i);break;case 4:y.set(0,0,1),f[A+0]=1-rt(y,a,"x","y",s,e),f[A+1]=1-rt(y,a,"y","x",s,t);break;case 5:y.set(0,0,-1),f[A+0]=rt(y,a,"x","y",s,e),f[A+1]=1-rt(y,a,"y","x",s,t);break}}};import{BufferGeometry as yp,Vector3 as an,Matrix4 as jl,Float32BufferAttribute as fr}from"three";var Ps=class extends yp{constructor(e,t,i,n){super();let s=[],o=[],r=[],a=new an,h=new jl;h.makeRotationFromEuler(i),h.setPosition(t);let u=new jl;u.copy(h).invert(),c(),this.setAttribute("position",new fr(s,3)),this.setAttribute("normal",new fr(o,3)),this.setAttribute("uv",new fr(r,2));function c(){let p,d=[],A=new an,x=new an;if(e.geometry.isGeometry===!0){console.error("THREE.DecalGeometry no longer supports THREE.Geometry. Use BufferGeometry instead.");return}let v=e.geometry,g=v.attributes.position,T=v.attributes.normal;if(v.index!==null){let S=v.index;for(p=0;p<S.count;p++)A.fromBufferAttribute(g,S.getX(p)),x.fromBufferAttribute(T,S.getX(p)),f(d,A,x)}else for(p=0;p<g.count;p++)A.fromBufferAttribute(g,p),x.fromBufferAttribute(T,p),f(d,A,x);for(d=m(d,a.set(1,0,0)),d=m(d,a.set(-1,0,0)),d=m(d,a.set(0,1,0)),d=m(d,a.set(0,-1,0)),d=m(d,a.set(0,0,1)),d=m(d,a.set(0,0,-1)),p=0;p<d.length;p++){let S=d[p];r.push(.5+S.position.x/n.x,.5+S.position.y/n.y),S.position.applyMatrix4(h),s.push(S.position.x,S.position.y,S.position.z),o.push(S.normal.x,S.normal.y,S.normal.z)}}function f(p,d,A){d.applyMatrix4(e.matrixWorld),d.applyMatrix4(u),A.transformDirection(e.matrixWorld),p.push(new ln(d.clone(),A.clone()))}function m(p,d){let A=[],x=.5*Math.abs(n.dot(d));for(let v=0;v<p.length;v+=3){let g,T,S,F=0,w,P,E,R,O=p[v+0].position.dot(d)-x,C=p[v+1].position.dot(d)-x,z=p[v+2].position.dot(d)-x;switch(g=O>0,T=C>0,S=z>0,F=(g?1:0)+(T?1:0)+(S?1:0),F){case 0:{A.push(p[v]),A.push(p[v+1]),A.push(p[v+2]);break}case 1:{if(g&&(w=p[v+1],P=p[v+2],E=y(p[v],w,d,x),R=y(p[v],P,d,x)),T){w=p[v],P=p[v+2],E=y(p[v+1],w,d,x),R=y(p[v+1],P,d,x),A.push(E),A.push(P.clone()),A.push(w.clone()),A.push(P.clone()),A.push(E.clone()),A.push(R);break}S&&(w=p[v],P=p[v+1],E=y(p[v+2],w,d,x),R=y(p[v+2],P,d,x)),A.push(w.clone()),A.push(P.clone()),A.push(E),A.push(R),A.push(E.clone()),A.push(P.clone());break}case 2:{g||(w=p[v].clone(),P=y(w,p[v+1],d,x),E=y(w,p[v+2],d,x),A.push(w),A.push(P),A.push(E)),T||(w=p[v+1].clone(),P=y(w,p[v+2],d,x),E=y(w,p[v],d,x),A.push(w),A.push(P),A.push(E)),S||(w=p[v+2].clone(),P=y(w,p[v],d,x),E=y(w,p[v+1],d,x),A.push(w),A.push(P),A.push(E));break}}}return A}function y(p,d,A,x){let v=p.position.dot(A)-x,g=d.position.dot(A)-x,T=v/(v-g);return new ln(new an(p.position.x+T*(d.position.x-p.position.x),p.position.y+T*(d.position.y-p.position.y),p.position.z+T*(d.position.z-p.position.z)),new an(p.normal.x+T*(d.normal.x-p.normal.x),p.normal.y+T*(d.normal.y-p.normal.y),p.normal.z+T*(d.normal.z-p.normal.z)))}}},ln=class{constructor(e,t){this.position=e,this.normal=t}clone(){return new this.constructor(this.position.clone(),this.normal.clone())}};import{ExtrudeGeometry as Ap}from"three";var cn=class extends Ap{constructor(e,t={}){let{bevelEnabled:i=!1,bevelSize:n=8,bevelThickness:s=10,font:o,height:r=50,size:a=100,lineHeight:h=1,letterSpacing:u=0,...c}=t;if(o===void 0)super();else{let f=o.generateShapes(e,a,{lineHeight:h,letterSpacing:u});super(f,{...c,bevelEnabled:i,bevelSize:n,bevelThickness:s,depth:r})}this.type="TextGeometry"}};import{Vector2 as wp}from"three";var Gl={uniforms:{tDiffuse:{value:null},resolution:{value:new wp(1/1024,1/512)}},vertexShader:`
    varying vec2 vUv;

    void main() {

    	vUv = uv;
    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    precision highp float;
    
    uniform sampler2D tDiffuse;
    
    uniform vec2 resolution;
    
    varying vec2 vUv;
    
    // FXAA 3.11 implementation by NVIDIA, ported to WebGL by Agost Biro (biro@archilogic.com)
    
    //----------------------------------------------------------------------------------
    // File:        es3-keplerFXAAassetsshaders/FXAA_DefaultES.frag
    // SDK Version: v3.00
    // Email:       gameworks@nvidia.com
    // Site:        http://developer.nvidia.com/
    //
    // Copyright (c) 2014-2015, NVIDIA CORPORATION. All rights reserved.
    //
    // Redistribution and use in source and binary forms, with or without
    // modification, are permitted provided that the following conditions
    // are met:
    //  * Redistributions of source code must retain the above copyright
    //    notice, this list of conditions and the following disclaimer.
    //  * Redistributions in binary form must reproduce the above copyright
    //    notice, this list of conditions and the following disclaimer in the
    //    documentation and/or other materials provided with the distribution.
    //  * Neither the name of NVIDIA CORPORATION nor the names of its
    //    contributors may be used to endorse or promote products derived
    //    from this software without specific prior written permission.
    //
    // THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AS IS AND ANY
    // EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
    // IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
    // PURPOSE ARE DISCLAIMED.  IN NO EVENT SHALL THE COPYRIGHT OWNER OR
    // CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
    // EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
    // PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
    // PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY
    // OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
    // (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
    // OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
    //
    //----------------------------------------------------------------------------------
    
    #define FXAA_PC 1
    #define FXAA_GLSL_100 1
    #define FXAA_QUALITY_PRESET 12
    
    #define FXAA_GREEN_AS_LUMA 1
    
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_PC_CONSOLE
        //
        // The console algorithm for PC is included
        // for developers targeting really low spec machines.
        // Likely better to just run FXAA_PC, and use a really low preset.
        //
        #define FXAA_PC_CONSOLE 0
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_GLSL_120
        #define FXAA_GLSL_120 0
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_GLSL_130
        #define FXAA_GLSL_130 0
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_HLSL_3
        #define FXAA_HLSL_3 0
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_HLSL_4
        #define FXAA_HLSL_4 0
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_HLSL_5
        #define FXAA_HLSL_5 0
    #endif
    /*==========================================================================*/
    #ifndef FXAA_GREEN_AS_LUMA
        //
        // For those using non-linear color,
        // and either not able to get luma in alpha, or not wanting to,
        // this enables FXAA to run using green as a proxy for luma.
        // So with this enabled, no need to pack luma in alpha.
        //
        // This will turn off AA on anything which lacks some amount of green.
        // Pure red and blue or combination of only R and B, will get no AA.
        //
        // Might want to lower the settings for both,
        //    fxaaConsoleEdgeThresholdMin
        //    fxaaQualityEdgeThresholdMin
        // In order to insure AA does not get turned off on colors
        // which contain a minor amount of green.
        //
        // 1 = On.
        // 0 = Off.
        //
        #define FXAA_GREEN_AS_LUMA 0
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_EARLY_EXIT
        //
        // Controls algorithms early exit path.
        // On PS3 turning this ON adds 2 cycles to the shader.
        // On 360 turning this OFF adds 10ths of a millisecond to the shader.
        // Turning this off on console will result in a more blurry image.
        // So this defaults to on.
        //
        // 1 = On.
        // 0 = Off.
        //
        #define FXAA_EARLY_EXIT 1
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_DISCARD
        //
        // Only valid for PC OpenGL currently.
        // Probably will not work when FXAA_GREEN_AS_LUMA = 1.
        //
        // 1 = Use discard on pixels which dont need AA.
        //     For APIs which enable concurrent TEX+ROP from same surface.
        // 0 = Return unchanged color on pixels which dont need AA.
        //
        #define FXAA_DISCARD 0
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_FAST_PIXEL_OFFSET
        //
        // Used for GLSL 120 only.
        //
        // 1 = GL API supports fast pixel offsets
        // 0 = do not use fast pixel offsets
        //
        #ifdef GL_EXT_gpu_shader4
            #define FXAA_FAST_PIXEL_OFFSET 1
        #endif
        #ifdef GL_NV_gpu_shader5
            #define FXAA_FAST_PIXEL_OFFSET 1
        #endif
        #ifdef GL_ARB_gpu_shader5
            #define FXAA_FAST_PIXEL_OFFSET 1
        #endif
        #ifndef FXAA_FAST_PIXEL_OFFSET
            #define FXAA_FAST_PIXEL_OFFSET 0
        #endif
    #endif
    /*--------------------------------------------------------------------------*/
    #ifndef FXAA_GATHER4_ALPHA
        //
        // 1 = API supports gather4 on alpha channel.
        // 0 = API does not support gather4 on alpha channel.
        //
        #if (FXAA_HLSL_5 == 1)
            #define FXAA_GATHER4_ALPHA 1
        #endif
        #ifdef GL_ARB_gpu_shader5
            #define FXAA_GATHER4_ALPHA 1
        #endif
        #ifdef GL_NV_gpu_shader5
            #define FXAA_GATHER4_ALPHA 1
        #endif
        #ifndef FXAA_GATHER4_ALPHA
            #define FXAA_GATHER4_ALPHA 0
        #endif
    #endif
    
    
    /*============================================================================
                            FXAA QUALITY - TUNING KNOBS
    ------------------------------------------------------------------------------
    NOTE the other tuning knobs are now in the shader function inputs!
    ============================================================================*/
    #ifndef FXAA_QUALITY_PRESET
        //
        // Choose the quality preset.
        // This needs to be compiled into the shader as it effects code.
        // Best option to include multiple presets is to
        // in each shader define the preset, then include this file.
        //
        // OPTIONS
        // -----------------------------------------------------------------------
        // 10 to 15 - default medium dither (10=fastest, 15=highest quality)
        // 20 to 29 - less dither, more expensive (20=fastest, 29=highest quality)
        // 39       - no dither, very expensive
        //
        // NOTES
        // -----------------------------------------------------------------------
        // 12 = slightly faster then FXAA 3.9 and higher edge quality (default)
        // 13 = about same speed as FXAA 3.9 and better than 12
        // 23 = closest to FXAA 3.9 visually and performance wise
        //  _ = the lowest digit is directly related to performance
        // _  = the highest digit is directly related to style
        //
        #define FXAA_QUALITY_PRESET 12
    #endif
    
    
    /*============================================================================
    
                               FXAA QUALITY - PRESETS
    
    ============================================================================*/
    
    /*============================================================================
                         FXAA QUALITY - MEDIUM DITHER PRESETS
    ============================================================================*/
    #if (FXAA_QUALITY_PRESET == 10)
        #define FXAA_QUALITY_PS 3
        #define FXAA_QUALITY_P0 1.5
        #define FXAA_QUALITY_P1 3.0
        #define FXAA_QUALITY_P2 12.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 11)
        #define FXAA_QUALITY_PS 4
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 3.0
        #define FXAA_QUALITY_P3 12.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 12)
        #define FXAA_QUALITY_PS 5
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 4.0
        #define FXAA_QUALITY_P4 12.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 13)
        #define FXAA_QUALITY_PS 6
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 4.0
        #define FXAA_QUALITY_P5 12.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 14)
        #define FXAA_QUALITY_PS 7
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 4.0
        #define FXAA_QUALITY_P6 12.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 15)
        #define FXAA_QUALITY_PS 8
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 2.0
        #define FXAA_QUALITY_P6 4.0
        #define FXAA_QUALITY_P7 12.0
    #endif
    
    /*============================================================================
                         FXAA QUALITY - LOW DITHER PRESETS
    ============================================================================*/
    #if (FXAA_QUALITY_PRESET == 20)
        #define FXAA_QUALITY_PS 3
        #define FXAA_QUALITY_P0 1.5
        #define FXAA_QUALITY_P1 2.0
        #define FXAA_QUALITY_P2 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 21)
        #define FXAA_QUALITY_PS 4
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 22)
        #define FXAA_QUALITY_PS 5
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 23)
        #define FXAA_QUALITY_PS 6
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 24)
        #define FXAA_QUALITY_PS 7
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 3.0
        #define FXAA_QUALITY_P6 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 25)
        #define FXAA_QUALITY_PS 8
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 2.0
        #define FXAA_QUALITY_P6 4.0
        #define FXAA_QUALITY_P7 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 26)
        #define FXAA_QUALITY_PS 9
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 2.0
        #define FXAA_QUALITY_P6 2.0
        #define FXAA_QUALITY_P7 4.0
        #define FXAA_QUALITY_P8 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 27)
        #define FXAA_QUALITY_PS 10
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 2.0
        #define FXAA_QUALITY_P6 2.0
        #define FXAA_QUALITY_P7 2.0
        #define FXAA_QUALITY_P8 4.0
        #define FXAA_QUALITY_P9 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 28)
        #define FXAA_QUALITY_PS 11
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 2.0
        #define FXAA_QUALITY_P6 2.0
        #define FXAA_QUALITY_P7 2.0
        #define FXAA_QUALITY_P8 2.0
        #define FXAA_QUALITY_P9 4.0
        #define FXAA_QUALITY_P10 8.0
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_QUALITY_PRESET == 29)
        #define FXAA_QUALITY_PS 12
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.5
        #define FXAA_QUALITY_P2 2.0
        #define FXAA_QUALITY_P3 2.0
        #define FXAA_QUALITY_P4 2.0
        #define FXAA_QUALITY_P5 2.0
        #define FXAA_QUALITY_P6 2.0
        #define FXAA_QUALITY_P7 2.0
        #define FXAA_QUALITY_P8 2.0
        #define FXAA_QUALITY_P9 2.0
        #define FXAA_QUALITY_P10 4.0
        #define FXAA_QUALITY_P11 8.0
    #endif
    
    /*============================================================================
                         FXAA QUALITY - EXTREME QUALITY
    ============================================================================*/
    #if (FXAA_QUALITY_PRESET == 39)
        #define FXAA_QUALITY_PS 12
        #define FXAA_QUALITY_P0 1.0
        #define FXAA_QUALITY_P1 1.0
        #define FXAA_QUALITY_P2 1.0
        #define FXAA_QUALITY_P3 1.0
        #define FXAA_QUALITY_P4 1.0
        #define FXAA_QUALITY_P5 1.5
        #define FXAA_QUALITY_P6 2.0
        #define FXAA_QUALITY_P7 2.0
        #define FXAA_QUALITY_P8 2.0
        #define FXAA_QUALITY_P9 2.0
        #define FXAA_QUALITY_P10 4.0
        #define FXAA_QUALITY_P11 8.0
    #endif
    
    
    
    /*============================================================================
    
                                    API PORTING
    
    ============================================================================*/
    #if (FXAA_GLSL_100 == 1) || (FXAA_GLSL_120 == 1) || (FXAA_GLSL_130 == 1)
        #define FxaaBool bool
        #define FxaaDiscard discard
        #define FxaaFloat float
        #define FxaaFloat2 vec2
        #define FxaaFloat3 vec3
        #define FxaaFloat4 vec4
        #define FxaaHalf float
        #define FxaaHalf2 vec2
        #define FxaaHalf3 vec3
        #define FxaaHalf4 vec4
        #define FxaaInt2 ivec2
        #define FxaaSat(x) clamp(x, 0.0, 1.0)
        #define FxaaTex sampler2D
    #else
        #define FxaaBool bool
        #define FxaaDiscard clip(-1)
        #define FxaaFloat float
        #define FxaaFloat2 float2
        #define FxaaFloat3 float3
        #define FxaaFloat4 float4
        #define FxaaHalf half
        #define FxaaHalf2 half2
        #define FxaaHalf3 half3
        #define FxaaHalf4 half4
        #define FxaaSat(x) saturate(x)
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_GLSL_100 == 1)
      #define FxaaTexTop(t, p) texture2D(t, p, 0.0)
      #define FxaaTexOff(t, p, o, r) texture2D(t, p + (o * r), 0.0)
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_GLSL_120 == 1)
        // Requires,
        //  #version 120
        // And at least,
        //  #extension GL_EXT_gpu_shader4 : enable
        //  (or set FXAA_FAST_PIXEL_OFFSET 1 to work like DX9)
        #define FxaaTexTop(t, p) texture2DLod(t, p, 0.0)
        #if (FXAA_FAST_PIXEL_OFFSET == 1)
            #define FxaaTexOff(t, p, o, r) texture2DLodOffset(t, p, 0.0, o)
        #else
            #define FxaaTexOff(t, p, o, r) texture2DLod(t, p + (o * r), 0.0)
        #endif
        #if (FXAA_GATHER4_ALPHA == 1)
            // use #extension GL_ARB_gpu_shader5 : enable
            #define FxaaTexAlpha4(t, p) textureGather(t, p, 3)
            #define FxaaTexOffAlpha4(t, p, o) textureGatherOffset(t, p, o, 3)
            #define FxaaTexGreen4(t, p) textureGather(t, p, 1)
            #define FxaaTexOffGreen4(t, p, o) textureGatherOffset(t, p, o, 1)
        #endif
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_GLSL_130 == 1)
        // Requires "#version 130" or better
        #define FxaaTexTop(t, p) textureLod(t, p, 0.0)
        #define FxaaTexOff(t, p, o, r) textureLodOffset(t, p, 0.0, o)
        #if (FXAA_GATHER4_ALPHA == 1)
            // use #extension GL_ARB_gpu_shader5 : enable
            #define FxaaTexAlpha4(t, p) textureGather(t, p, 3)
            #define FxaaTexOffAlpha4(t, p, o) textureGatherOffset(t, p, o, 3)
            #define FxaaTexGreen4(t, p) textureGather(t, p, 1)
            #define FxaaTexOffGreen4(t, p, o) textureGatherOffset(t, p, o, 1)
        #endif
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_HLSL_3 == 1)
        #define FxaaInt2 float2
        #define FxaaTex sampler2D
        #define FxaaTexTop(t, p) tex2Dlod(t, float4(p, 0.0, 0.0))
        #define FxaaTexOff(t, p, o, r) tex2Dlod(t, float4(p + (o * r), 0, 0))
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_HLSL_4 == 1)
        #define FxaaInt2 int2
        struct FxaaTex { SamplerState smpl; Texture2D tex; };
        #define FxaaTexTop(t, p) t.tex.SampleLevel(t.smpl, p, 0.0)
        #define FxaaTexOff(t, p, o, r) t.tex.SampleLevel(t.smpl, p, 0.0, o)
    #endif
    /*--------------------------------------------------------------------------*/
    #if (FXAA_HLSL_5 == 1)
        #define FxaaInt2 int2
        struct FxaaTex { SamplerState smpl; Texture2D tex; };
        #define FxaaTexTop(t, p) t.tex.SampleLevel(t.smpl, p, 0.0)
        #define FxaaTexOff(t, p, o, r) t.tex.SampleLevel(t.smpl, p, 0.0, o)
        #define FxaaTexAlpha4(t, p) t.tex.GatherAlpha(t.smpl, p)
        #define FxaaTexOffAlpha4(t, p, o) t.tex.GatherAlpha(t.smpl, p, o)
        #define FxaaTexGreen4(t, p) t.tex.GatherGreen(t.smpl, p)
        #define FxaaTexOffGreen4(t, p, o) t.tex.GatherGreen(t.smpl, p, o)
    #endif
    
    
    /*============================================================================
                       GREEN AS LUMA OPTION SUPPORT FUNCTION
    ============================================================================*/
    #if (FXAA_GREEN_AS_LUMA == 0)
        FxaaFloat FxaaLuma(FxaaFloat4 rgba) { return rgba.w; }
    #else
        FxaaFloat FxaaLuma(FxaaFloat4 rgba) { return rgba.y; }
    #endif
    
    
    
    
    /*============================================================================
    
                                 FXAA3 QUALITY - PC
    
    ============================================================================*/
    #if (FXAA_PC == 1)
    /*--------------------------------------------------------------------------*/
    FxaaFloat4 FxaaPixelShader(
        //
        // Use noperspective interpolation here (turn off perspective interpolation).
        // {xy} = center of pixel
        FxaaFloat2 pos,
        //
        // Used only for FXAA Console, and not used on the 360 version.
        // Use noperspective interpolation here (turn off perspective interpolation).
        // {xy_} = upper left of pixel
        // {_zw} = lower right of pixel
        FxaaFloat4 fxaaConsolePosPos,
        //
        // Input color texture.
        // {rgb_} = color in linear or perceptual color space
        // if (FXAA_GREEN_AS_LUMA == 0)
        //     {__a} = luma in perceptual color space (not linear)
        FxaaTex tex,
        //
        // Only used on the optimized 360 version of FXAA Console.
        // For everything but 360, just use the same input here as for "tex".
        // For 360, same texture, just alias with a 2nd sampler.
        // This sampler needs to have an exponent bias of -1.
        FxaaTex fxaaConsole360TexExpBiasNegOne,
        //
        // Only used on the optimized 360 version of FXAA Console.
        // For everything but 360, just use the same input here as for "tex".
        // For 360, same texture, just alias with a 3nd sampler.
        // This sampler needs to have an exponent bias of -2.
        FxaaTex fxaaConsole360TexExpBiasNegTwo,
        //
        // Only used on FXAA Quality.
        // This must be from a constant/uniform.
        // {x_} = 1.0/screenWidthInPixels
        // {_y} = 1.0/screenHeightInPixels
        FxaaFloat2 fxaaQualityRcpFrame,
        //
        // Only used on FXAA Console.
        // This must be from a constant/uniform.
        // This effects sub-pixel AA quality and inversely sharpness.
        //   Where N ranges between,
        //     N = 0.50 (default)
        //     N = 0.33 (sharper)
        // {x__} = -N/screenWidthInPixels
        // {_y_} = -N/screenHeightInPixels
        // {_z_} =  N/screenWidthInPixels
        // {__w} =  N/screenHeightInPixels
        FxaaFloat4 fxaaConsoleRcpFrameOpt,
        //
        // Only used on FXAA Console.
        // Not used on 360, but used on PS3 and PC.
        // This must be from a constant/uniform.
        // {x__} = -2.0/screenWidthInPixels
        // {_y_} = -2.0/screenHeightInPixels
        // {_z_} =  2.0/screenWidthInPixels
        // {__w} =  2.0/screenHeightInPixels
        FxaaFloat4 fxaaConsoleRcpFrameOpt2,
        //
        // Only used on FXAA Console.
        // Only used on 360 in place of fxaaConsoleRcpFrameOpt2.
        // This must be from a constant/uniform.
        // {x__} =  8.0/screenWidthInPixels
        // {_y_} =  8.0/screenHeightInPixels
        // {_z_} = -4.0/screenWidthInPixels
        // {__w} = -4.0/screenHeightInPixels
        FxaaFloat4 fxaaConsole360RcpFrameOpt2,
        //
        // Only used on FXAA Quality.
        // This used to be the FXAA_QUALITY_SUBPIX define.
        // It is here now to allow easier tuning.
        // Choose the amount of sub-pixel aliasing removal.
        // This can effect sharpness.
        //   1.00 - upper limit (softer)
        //   0.75 - default amount of filtering
        //   0.50 - lower limit (sharper, less sub-pixel aliasing removal)
        //   0.25 - almost off
        //   0.00 - completely off
        FxaaFloat fxaaQualitySubpix,
        //
        // Only used on FXAA Quality.
        // This used to be the FXAA_QUALITY_EDGE_THRESHOLD define.
        // It is here now to allow easier tuning.
        // The minimum amount of local contrast required to apply algorithm.
        //   0.333 - too little (faster)
        //   0.250 - low quality
        //   0.166 - default
        //   0.125 - high quality
        //   0.063 - overkill (slower)
        FxaaFloat fxaaQualityEdgeThreshold,
        //
        // Only used on FXAA Quality.
        // This used to be the FXAA_QUALITY_EDGE_THRESHOLD_MIN define.
        // It is here now to allow easier tuning.
        // Trims the algorithm from processing darks.
        //   0.0833 - upper limit (default, the start of visible unfiltered edges)
        //   0.0625 - high quality (faster)
        //   0.0312 - visible limit (slower)
        // Special notes when using FXAA_GREEN_AS_LUMA,
        //   Likely want to set this to zero.
        //   As colors that are mostly not-green
        //   will appear very dark in the green channel!
        //   Tune by looking at mostly non-green content,
        //   then start at zero and increase until aliasing is a problem.
        FxaaFloat fxaaQualityEdgeThresholdMin,
        //
        // Only used on FXAA Console.
        // This used to be the FXAA_CONSOLE_EDGE_SHARPNESS define.
        // It is here now to allow easier tuning.
        // This does not effect PS3, as this needs to be compiled in.
        //   Use FXAA_CONSOLE_PS3_EDGE_SHARPNESS for PS3.
        //   Due to the PS3 being ALU bound,
        //   there are only three safe values here: 2 and 4 and 8.
        //   These options use the shaders ability to a free *|/ by 2|4|8.
        // For all other platforms can be a non-power of two.
        //   8.0 is sharper (default!!!)
        //   4.0 is softer
        //   2.0 is really soft (good only for vector graphics inputs)
        FxaaFloat fxaaConsoleEdgeSharpness,
        //
        // Only used on FXAA Console.
        // This used to be the FXAA_CONSOLE_EDGE_THRESHOLD define.
        // It is here now to allow easier tuning.
        // This does not effect PS3, as this needs to be compiled in.
        //   Use FXAA_CONSOLE_PS3_EDGE_THRESHOLD for PS3.
        //   Due to the PS3 being ALU bound,
        //   there are only two safe values here: 1/4 and 1/8.
        //   These options use the shaders ability to a free *|/ by 2|4|8.
        // The console setting has a different mapping than the quality setting.
        // Other platforms can use other values.
        //   0.125 leaves less aliasing, but is softer (default!!!)
        //   0.25 leaves more aliasing, and is sharper
        FxaaFloat fxaaConsoleEdgeThreshold,
        //
        // Only used on FXAA Console.
        // This used to be the FXAA_CONSOLE_EDGE_THRESHOLD_MIN define.
        // It is here now to allow easier tuning.
        // Trims the algorithm from processing darks.
        // The console setting has a different mapping than the quality setting.
        // This only applies when FXAA_EARLY_EXIT is 1.
        // This does not apply to PS3,
        // PS3 was simplified to avoid more shader instructions.
        //   0.06 - faster but more aliasing in darks
        //   0.05 - default
        //   0.04 - slower and less aliasing in darks
        // Special notes when using FXAA_GREEN_AS_LUMA,
        //   Likely want to set this to zero.
        //   As colors that are mostly not-green
        //   will appear very dark in the green channel!
        //   Tune by looking at mostly non-green content,
        //   then start at zero and increase until aliasing is a problem.
        FxaaFloat fxaaConsoleEdgeThresholdMin,
        //
        // Extra constants for 360 FXAA Console only.
        // Use zeros or anything else for other platforms.
        // These must be in physical constant registers and NOT immediates.
        // Immediates will result in compiler un-optimizing.
        // {xyzw} = float4(1.0, -1.0, 0.25, -0.25)
        FxaaFloat4 fxaaConsole360ConstDir
    ) {
    /*--------------------------------------------------------------------------*/
        FxaaFloat2 posM;
        posM.x = pos.x;
        posM.y = pos.y;
        #if (FXAA_GATHER4_ALPHA == 1)
            #if (FXAA_DISCARD == 0)
                FxaaFloat4 rgbyM = FxaaTexTop(tex, posM);
                #if (FXAA_GREEN_AS_LUMA == 0)
                    #define lumaM rgbyM.w
                #else
                    #define lumaM rgbyM.y
                #endif
            #endif
            #if (FXAA_GREEN_AS_LUMA == 0)
                FxaaFloat4 luma4A = FxaaTexAlpha4(tex, posM);
                FxaaFloat4 luma4B = FxaaTexOffAlpha4(tex, posM, FxaaInt2(-1, -1));
            #else
                FxaaFloat4 luma4A = FxaaTexGreen4(tex, posM);
                FxaaFloat4 luma4B = FxaaTexOffGreen4(tex, posM, FxaaInt2(-1, -1));
            #endif
            #if (FXAA_DISCARD == 1)
                #define lumaM luma4A.w
            #endif
            #define lumaE luma4A.z
            #define lumaS luma4A.x
            #define lumaSE luma4A.y
            #define lumaNW luma4B.w
            #define lumaN luma4B.z
            #define lumaW luma4B.x
        #else
            FxaaFloat4 rgbyM = FxaaTexTop(tex, posM);
            #if (FXAA_GREEN_AS_LUMA == 0)
                #define lumaM rgbyM.w
            #else
                #define lumaM rgbyM.y
            #endif
            #if (FXAA_GLSL_100 == 1)
              FxaaFloat lumaS = FxaaLuma(FxaaTexOff(tex, posM, FxaaFloat2( 0.0, 1.0), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaE = FxaaLuma(FxaaTexOff(tex, posM, FxaaFloat2( 1.0, 0.0), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaN = FxaaLuma(FxaaTexOff(tex, posM, FxaaFloat2( 0.0,-1.0), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaW = FxaaLuma(FxaaTexOff(tex, posM, FxaaFloat2(-1.0, 0.0), fxaaQualityRcpFrame.xy));
            #else
              FxaaFloat lumaS = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2( 0, 1), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaE = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2( 1, 0), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaN = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2( 0,-1), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaW = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2(-1, 0), fxaaQualityRcpFrame.xy));
            #endif
        #endif
    /*--------------------------------------------------------------------------*/
        FxaaFloat maxSM = max(lumaS, lumaM);
        FxaaFloat minSM = min(lumaS, lumaM);
        FxaaFloat maxESM = max(lumaE, maxSM);
        FxaaFloat minESM = min(lumaE, minSM);
        FxaaFloat maxWN = max(lumaN, lumaW);
        FxaaFloat minWN = min(lumaN, lumaW);
        FxaaFloat rangeMax = max(maxWN, maxESM);
        FxaaFloat rangeMin = min(minWN, minESM);
        FxaaFloat rangeMaxScaled = rangeMax * fxaaQualityEdgeThreshold;
        FxaaFloat range = rangeMax - rangeMin;
        FxaaFloat rangeMaxClamped = max(fxaaQualityEdgeThresholdMin, rangeMaxScaled);
        FxaaBool earlyExit = range < rangeMaxClamped;
    /*--------------------------------------------------------------------------*/
        if(earlyExit)
            #if (FXAA_DISCARD == 1)
                FxaaDiscard;
            #else
                return rgbyM;
            #endif
    /*--------------------------------------------------------------------------*/
        #if (FXAA_GATHER4_ALPHA == 0)
            #if (FXAA_GLSL_100 == 1)
              FxaaFloat lumaNW = FxaaLuma(FxaaTexOff(tex, posM, FxaaFloat2(-1.0,-1.0), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaSE = FxaaLuma(FxaaTexOff(tex, posM, FxaaFloat2( 1.0, 1.0), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaNE = FxaaLuma(FxaaTexOff(tex, posM, FxaaFloat2( 1.0,-1.0), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaSW = FxaaLuma(FxaaTexOff(tex, posM, FxaaFloat2(-1.0, 1.0), fxaaQualityRcpFrame.xy));
            #else
              FxaaFloat lumaNW = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2(-1,-1), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaSE = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2( 1, 1), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaNE = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2( 1,-1), fxaaQualityRcpFrame.xy));
              FxaaFloat lumaSW = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2(-1, 1), fxaaQualityRcpFrame.xy));
            #endif
        #else
            FxaaFloat lumaNE = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2(1, -1), fxaaQualityRcpFrame.xy));
            FxaaFloat lumaSW = FxaaLuma(FxaaTexOff(tex, posM, FxaaInt2(-1, 1), fxaaQualityRcpFrame.xy));
        #endif
    /*--------------------------------------------------------------------------*/
        FxaaFloat lumaNS = lumaN + lumaS;
        FxaaFloat lumaWE = lumaW + lumaE;
        FxaaFloat subpixRcpRange = 1.0/range;
        FxaaFloat subpixNSWE = lumaNS + lumaWE;
        FxaaFloat edgeHorz1 = (-2.0 * lumaM) + lumaNS;
        FxaaFloat edgeVert1 = (-2.0 * lumaM) + lumaWE;
    /*--------------------------------------------------------------------------*/
        FxaaFloat lumaNESE = lumaNE + lumaSE;
        FxaaFloat lumaNWNE = lumaNW + lumaNE;
        FxaaFloat edgeHorz2 = (-2.0 * lumaE) + lumaNESE;
        FxaaFloat edgeVert2 = (-2.0 * lumaN) + lumaNWNE;
    /*--------------------------------------------------------------------------*/
        FxaaFloat lumaNWSW = lumaNW + lumaSW;
        FxaaFloat lumaSWSE = lumaSW + lumaSE;
        FxaaFloat edgeHorz4 = (abs(edgeHorz1) * 2.0) + abs(edgeHorz2);
        FxaaFloat edgeVert4 = (abs(edgeVert1) * 2.0) + abs(edgeVert2);
        FxaaFloat edgeHorz3 = (-2.0 * lumaW) + lumaNWSW;
        FxaaFloat edgeVert3 = (-2.0 * lumaS) + lumaSWSE;
        FxaaFloat edgeHorz = abs(edgeHorz3) + edgeHorz4;
        FxaaFloat edgeVert = abs(edgeVert3) + edgeVert4;
    /*--------------------------------------------------------------------------*/
        FxaaFloat subpixNWSWNESE = lumaNWSW + lumaNESE;
        FxaaFloat lengthSign = fxaaQualityRcpFrame.x;
        FxaaBool horzSpan = edgeHorz >= edgeVert;
        FxaaFloat subpixA = subpixNSWE * 2.0 + subpixNWSWNESE;
    /*--------------------------------------------------------------------------*/
        if(!horzSpan) lumaN = lumaW;
        if(!horzSpan) lumaS = lumaE;
        if(horzSpan) lengthSign = fxaaQualityRcpFrame.y;
        FxaaFloat subpixB = (subpixA * (1.0/12.0)) - lumaM;
    /*--------------------------------------------------------------------------*/
        FxaaFloat gradientN = lumaN - lumaM;
        FxaaFloat gradientS = lumaS - lumaM;
        FxaaFloat lumaNN = lumaN + lumaM;
        FxaaFloat lumaSS = lumaS + lumaM;
        FxaaBool pairN = abs(gradientN) >= abs(gradientS);
        FxaaFloat gradient = max(abs(gradientN), abs(gradientS));
        if(pairN) lengthSign = -lengthSign;
        FxaaFloat subpixC = FxaaSat(abs(subpixB) * subpixRcpRange);
    /*--------------------------------------------------------------------------*/
        FxaaFloat2 posB;
        posB.x = posM.x;
        posB.y = posM.y;
        FxaaFloat2 offNP;
        offNP.x = (!horzSpan) ? 0.0 : fxaaQualityRcpFrame.x;
        offNP.y = ( horzSpan) ? 0.0 : fxaaQualityRcpFrame.y;
        if(!horzSpan) posB.x += lengthSign * 0.5;
        if( horzSpan) posB.y += lengthSign * 0.5;
    /*--------------------------------------------------------------------------*/
        FxaaFloat2 posN;
        posN.x = posB.x - offNP.x * FXAA_QUALITY_P0;
        posN.y = posB.y - offNP.y * FXAA_QUALITY_P0;
        FxaaFloat2 posP;
        posP.x = posB.x + offNP.x * FXAA_QUALITY_P0;
        posP.y = posB.y + offNP.y * FXAA_QUALITY_P0;
        FxaaFloat subpixD = ((-2.0)*subpixC) + 3.0;
        FxaaFloat lumaEndN = FxaaLuma(FxaaTexTop(tex, posN));
        FxaaFloat subpixE = subpixC * subpixC;
        FxaaFloat lumaEndP = FxaaLuma(FxaaTexTop(tex, posP));
    /*--------------------------------------------------------------------------*/
        if(!pairN) lumaNN = lumaSS;
        FxaaFloat gradientScaled = gradient * 1.0/4.0;
        FxaaFloat lumaMM = lumaM - lumaNN * 0.5;
        FxaaFloat subpixF = subpixD * subpixE;
        FxaaBool lumaMLTZero = lumaMM < 0.0;
    /*--------------------------------------------------------------------------*/
        lumaEndN -= lumaNN * 0.5;
        lumaEndP -= lumaNN * 0.5;
        FxaaBool doneN = abs(lumaEndN) >= gradientScaled;
        FxaaBool doneP = abs(lumaEndP) >= gradientScaled;
        if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P1;
        if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P1;
        FxaaBool doneNP = (!doneN) || (!doneP);
        if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P1;
        if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P1;
    /*--------------------------------------------------------------------------*/
        if(doneNP) {
            if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
            if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
            if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
            if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
            doneN = abs(lumaEndN) >= gradientScaled;
            doneP = abs(lumaEndP) >= gradientScaled;
            if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P2;
            if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P2;
            doneNP = (!doneN) || (!doneP);
            if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P2;
            if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P2;
    /*--------------------------------------------------------------------------*/
            #if (FXAA_QUALITY_PS > 3)
            if(doneNP) {
                if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                doneN = abs(lumaEndN) >= gradientScaled;
                doneP = abs(lumaEndP) >= gradientScaled;
                if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P3;
                if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P3;
                doneNP = (!doneN) || (!doneP);
                if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P3;
                if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P3;
    /*--------------------------------------------------------------------------*/
                #if (FXAA_QUALITY_PS > 4)
                if(doneNP) {
                    if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                    if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                    if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                    if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                    doneN = abs(lumaEndN) >= gradientScaled;
                    doneP = abs(lumaEndP) >= gradientScaled;
                    if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P4;
                    if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P4;
                    doneNP = (!doneN) || (!doneP);
                    if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P4;
                    if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P4;
    /*--------------------------------------------------------------------------*/
                    #if (FXAA_QUALITY_PS > 5)
                    if(doneNP) {
                        if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                        if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                        if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                        if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                        doneN = abs(lumaEndN) >= gradientScaled;
                        doneP = abs(lumaEndP) >= gradientScaled;
                        if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P5;
                        if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P5;
                        doneNP = (!doneN) || (!doneP);
                        if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P5;
                        if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P5;
    /*--------------------------------------------------------------------------*/
                        #if (FXAA_QUALITY_PS > 6)
                        if(doneNP) {
                            if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                            if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                            if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                            if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                            doneN = abs(lumaEndN) >= gradientScaled;
                            doneP = abs(lumaEndP) >= gradientScaled;
                            if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P6;
                            if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P6;
                            doneNP = (!doneN) || (!doneP);
                            if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P6;
                            if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P6;
    /*--------------------------------------------------------------------------*/
                            #if (FXAA_QUALITY_PS > 7)
                            if(doneNP) {
                                if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                                if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                                if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                                if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                                doneN = abs(lumaEndN) >= gradientScaled;
                                doneP = abs(lumaEndP) >= gradientScaled;
                                if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P7;
                                if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P7;
                                doneNP = (!doneN) || (!doneP);
                                if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P7;
                                if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P7;
    /*--------------------------------------------------------------------------*/
        #if (FXAA_QUALITY_PS > 8)
        if(doneNP) {
            if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
            if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
            if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
            if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
            doneN = abs(lumaEndN) >= gradientScaled;
            doneP = abs(lumaEndP) >= gradientScaled;
            if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P8;
            if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P8;
            doneNP = (!doneN) || (!doneP);
            if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P8;
            if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P8;
    /*--------------------------------------------------------------------------*/
            #if (FXAA_QUALITY_PS > 9)
            if(doneNP) {
                if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                doneN = abs(lumaEndN) >= gradientScaled;
                doneP = abs(lumaEndP) >= gradientScaled;
                if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P9;
                if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P9;
                doneNP = (!doneN) || (!doneP);
                if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P9;
                if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P9;
    /*--------------------------------------------------------------------------*/
                #if (FXAA_QUALITY_PS > 10)
                if(doneNP) {
                    if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                    if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                    if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                    if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                    doneN = abs(lumaEndN) >= gradientScaled;
                    doneP = abs(lumaEndP) >= gradientScaled;
                    if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P10;
                    if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P10;
                    doneNP = (!doneN) || (!doneP);
                    if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P10;
                    if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P10;
    /*--------------------------------------------------------------------------*/
                    #if (FXAA_QUALITY_PS > 11)
                    if(doneNP) {
                        if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                        if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                        if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                        if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                        doneN = abs(lumaEndN) >= gradientScaled;
                        doneP = abs(lumaEndP) >= gradientScaled;
                        if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P11;
                        if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P11;
                        doneNP = (!doneN) || (!doneP);
                        if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P11;
                        if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P11;
    /*--------------------------------------------------------------------------*/
                        #if (FXAA_QUALITY_PS > 12)
                        if(doneNP) {
                            if(!doneN) lumaEndN = FxaaLuma(FxaaTexTop(tex, posN.xy));
                            if(!doneP) lumaEndP = FxaaLuma(FxaaTexTop(tex, posP.xy));
                            if(!doneN) lumaEndN = lumaEndN - lumaNN * 0.5;
                            if(!doneP) lumaEndP = lumaEndP - lumaNN * 0.5;
                            doneN = abs(lumaEndN) >= gradientScaled;
                            doneP = abs(lumaEndP) >= gradientScaled;
                            if(!doneN) posN.x -= offNP.x * FXAA_QUALITY_P12;
                            if(!doneN) posN.y -= offNP.y * FXAA_QUALITY_P12;
                            doneNP = (!doneN) || (!doneP);
                            if(!doneP) posP.x += offNP.x * FXAA_QUALITY_P12;
                            if(!doneP) posP.y += offNP.y * FXAA_QUALITY_P12;
    /*--------------------------------------------------------------------------*/
                        }
                        #endif
    /*--------------------------------------------------------------------------*/
                    }
                    #endif
    /*--------------------------------------------------------------------------*/
                }
                #endif
    /*--------------------------------------------------------------------------*/
            }
            #endif
    /*--------------------------------------------------------------------------*/
        }
        #endif
    /*--------------------------------------------------------------------------*/
                            }
                            #endif
    /*--------------------------------------------------------------------------*/
                        }
                        #endif
    /*--------------------------------------------------------------------------*/
                    }
                    #endif
    /*--------------------------------------------------------------------------*/
                }
                #endif
    /*--------------------------------------------------------------------------*/
            }
            #endif
    /*--------------------------------------------------------------------------*/
        }
    /*--------------------------------------------------------------------------*/
        FxaaFloat dstN = posM.x - posN.x;
        FxaaFloat dstP = posP.x - posM.x;
        if(!horzSpan) dstN = posM.y - posN.y;
        if(!horzSpan) dstP = posP.y - posM.y;
    /*--------------------------------------------------------------------------*/
        FxaaBool goodSpanN = (lumaEndN < 0.0) != lumaMLTZero;
        FxaaFloat spanLength = (dstP + dstN);
        FxaaBool goodSpanP = (lumaEndP < 0.0) != lumaMLTZero;
        FxaaFloat spanLengthRcp = 1.0/spanLength;
    /*--------------------------------------------------------------------------*/
        FxaaBool directionN = dstN < dstP;
        FxaaFloat dst = min(dstN, dstP);
        FxaaBool goodSpan = directionN ? goodSpanN : goodSpanP;
        FxaaFloat subpixG = subpixF * subpixF;
        FxaaFloat pixelOffset = (dst * (-spanLengthRcp)) + 0.5;
        FxaaFloat subpixH = subpixG * fxaaQualitySubpix;
    /*--------------------------------------------------------------------------*/
        FxaaFloat pixelOffsetGood = goodSpan ? pixelOffset : 0.0;
        FxaaFloat pixelOffsetSubpix = max(pixelOffsetGood, subpixH);
        if(!horzSpan) posM.x += pixelOffsetSubpix * lengthSign;
        if( horzSpan) posM.y += pixelOffsetSubpix * lengthSign;
        #if (FXAA_DISCARD == 1)
            return FxaaTexTop(tex, posM);
        #else
            return FxaaFloat4(FxaaTexTop(tex, posM).xyz, lumaM);
        #endif
    }
    /*==========================================================================*/
    #endif
    
    void main() {
      gl_FragColor = FxaaPixelShader(
        vUv,
        vec4(0.0),
        tDiffuse,
        tDiffuse,
        tDiffuse,
        resolution,
        vec4(0.0),
        vec4(0.0),
        vec4(0.0),
        0.75,
        0.166,
        0.0833,
        0.0,
        0.0,
        0.0,
        vec4(0.0)
      );
    
      // TODO avoid querying texture twice for same texel
      gl_FragColor.a = texture2D(tDiffuse, vUv).a;
    }
  `};var Yl={uniforms:{tDiffuse:{value:null}},vertexShader:`
    varying vec2 vUv;

    void main() {

    	vUv = uv;
    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;

    varying vec2 vUv;

    void main() {

    	vec4 tex = texture2D( tDiffuse, vUv );

    	#ifdef LinearTosRGB
    		gl_FragColor = LinearTosRGB( tex );
    	#else
    		gl_FragColor = sRGBTransferOETF( tex );
    	#endif

    }
  `};var Wl={uniforms:{tDiffuse:{value:null},amount:{value:.005},angle:{value:0}},vertexShader:`
    varying vec2 vUv;

    void main() {

    	vUv = uv;
    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform float amount;
    uniform float angle;

    varying vec2 vUv;

    void main() {

    	vec2 offset = amount * vec2( cos(angle), sin(angle));
    	vec4 cr = texture2D(tDiffuse, vUv + offset);
    	vec4 cga = texture2D(tDiffuse, vUv);
    	vec4 cb = texture2D(tDiffuse, vUv - offset);
    	gl_FragColor = vec4(cr.r, cga.g, cb.b, cga.a);

    }
  `};var Ql={uniforms:{tDiffuse:{value:null},offset:{value:1},darkness:{value:1}},vertexShader:`
    varying vec2 vUv;

    void main() {

    	vUv = uv;
    	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`
    uniform float offset;
    uniform float darkness;

    uniform sampler2D tDiffuse;

    varying vec2 vUv;

    void main() {

    // Eskils vignette

    	vec4 texel = texture2D( tDiffuse, vUv );
    	vec2 uv = ( vUv - vec2( 0.5 ) ) * vec2( offset );
    	gl_FragColor = vec4( mix( texel.rgb, vec3( 1.0 - darkness ), dot( uv, uv ) ), texel.a );

    /*
		// alternative version from glfx.js
		// this one makes more "dusty" look (as opposed to "burned")

		vec4 color = texture2D( tDiffuse, vUv );
		float dist = distance( vUv, vec2( 0.5 ) );
		color.rgb *= smoothstep( 0.8, offset * 0.799, dist *( darkness + offset ) );
		gl_FragColor = color;
		*/

    }
  `};import{Loader as _p,LoaderUtils as Rp,FileLoader as Cp,TextureLoader as Ip,RepeatWrapping as ec,ClampToEdgeWrapping as tc,Texture as ic,MeshPhongMaterial as dr,MeshLambertMaterial as Dp,Color as jt,EquirectangularReflectionMapping as Op,Matrix4 as Ce,Group as nc,Bone as sc,PropertyBinding as Rs,Object3D as pr,OrthographicCamera as Np,PerspectiveCamera as Up,PointLight as oc,MathUtils as Et,SpotLight as Bp,DirectionalLight as zp,SkinnedMesh as kp,Mesh as Xp,LineBasicMaterial as Hp,Line as Vp,Vector3 as fn,Skeleton as jp,AmbientLight as Gp,BufferGeometry as Fs,Float32BufferAttribute as Pi,Uint16BufferAttribute as Yp,Matrix3 as Wp,Vector4 as Qp,AnimationClip as Kp,Quaternion as Ls,Euler as un,VectorKeyframeTrack as qp,QuaternionKeyframeTrack as Zp,NumberKeyframeTrack as Jp}from"three";import{Curve as Fp,Vector4 as Lp,Vector3 as $l}from"three";import{Vector4 as Kl,Vector3 as bp}from"three";function ql(l,e,t){let i=t.length-l-1;if(e>=t[i])return i-1;if(e<=t[l])return l;let n=l,s=i,o=Math.floor((n+s)/2);for(;e<t[o]||e>=t[o+1];)e<t[o]?s=o:n=o,o=Math.floor((n+s)/2);return o}function Tp(l,e,t,i){let n=[],s=[],o=[];n[0]=1;for(let r=1;r<=t;++r){s[r]=e-i[l+1-r],o[r]=i[l+r]-e;let a=0;for(let h=0;h<r;++h){let u=o[h+1],c=s[r-h],f=n[h]/(u+c);n[h]=a+u*f,a=c*f}n[r]=a}return n}function Zl(l,e,t,i){let n=ql(l,i,e),s=Tp(n,i,l,e),o=new Kl(0,0,0,0);for(let r=0;r<=l;++r){let a=t[n-l+r],h=s[r],u=a.w*h;o.x+=a.x*u,o.y+=a.y*u,o.z+=a.z*u,o.w+=a.w*h}return o}function Sp(l,e,t,i,n){let s=[];for(let c=0;c<=t;++c)s[c]=0;let o=[];for(let c=0;c<=i;++c)o[c]=s.slice(0);let r=[];for(let c=0;c<=t;++c)r[c]=s.slice(0);r[0][0]=1;let a=s.slice(0),h=s.slice(0);for(let c=1;c<=t;++c){a[c]=e-n[l+1-c],h[c]=n[l+c]-e;let f=0;for(let m=0;m<c;++m){let y=h[m+1],p=a[c-m];r[c][m]=y+p;let d=r[m][c-1]/r[c][m];r[m][c]=f+y*d,f=p*d}r[c][c]=f}for(let c=0;c<=t;++c)o[0][c]=r[c][t];for(let c=0;c<=t;++c){let f=0,m=1,y=[];for(let p=0;p<=t;++p)y[p]=s.slice(0);y[0][0]=1;for(let p=1;p<=i;++p){let d=0,A=c-p,x=t-p;c>=p&&(y[m][0]=y[f][0]/r[x+1][A],d=y[m][0]*r[A][x]);let v=A>=-1?1:-A,g=c-1<=x?p-1:t-c;for(let S=v;S<=g;++S)y[m][S]=(y[f][S]-y[f][S-1])/r[x+1][A+S],d+=y[m][S]*r[A+S][x];c<=x&&(y[m][p]=-y[f][p-1]/r[x+1][c],d+=y[m][p]*r[c][x]),o[p][c]=d;let T=f;f=m,m=T}}let u=t;for(let c=1;c<=i;++c){for(let f=0;f<=t;++f)o[c][f]*=u;u*=t-c}return o}function Ep(l,e,t,i,n){let s=n<l?n:l,o=[],r=ql(l,i,e),a=Sp(r,i,l,s,e),h=[];for(let u=0;u<t.length;++u){let c=t[u].clone(),f=c.w;c.x*=f,c.y*=f,c.z*=f,h[u]=c}for(let u=0;u<=s;++u){let c=h[r-l].clone().multiplyScalar(a[u][0]);for(let f=1;f<=l;++f)c.add(h[r-l+f].clone().multiplyScalar(a[u][f]));o[u]=c}for(let u=s+1;u<=n+1;++u)o[u]=new Kl(0,0,0);return o}function Mp(l,e){let t=1;for(let n=2;n<=l;++n)t*=n;let i=1;for(let n=2;n<=e;++n)i*=n;for(let n=2;n<=l-e;++n)i*=n;return t/i}function Pp(l){let e=l.length,t=[],i=[];for(let s=0;s<e;++s){let o=l[s];t[s]=new bp(o.x,o.y,o.z),i[s]=o.w}let n=[];for(let s=0;s<e;++s){let o=t[s].clone();for(let r=1;r<=s;++r)o.sub(n[s-r].clone().multiplyScalar(Mp(s,r)*i[r]));n[s]=o.divideScalar(i[0])}return n}function Jl(l,e,t,i,n){let s=Ep(l,e,t,i,n);return Pp(s)}var hn=class extends Fp{constructor(e,t,i,n,s){super(),this.degree=e,this.knots=t,this.controlPoints=[],this.startKnot=n||0,this.endKnot=s||this.knots.length-1;for(let o=0;o<i.length;++o){let r=i[o];this.controlPoints[o]=new Lp(r.x,r.y,r.z,r.w)}}getPoint(e,t){let i=t||new $l,n=this.knots[this.startKnot]+e*(this.knots[this.endKnot]-this.knots[this.startKnot]),s=Zl(this.degree,this.knots,this.controlPoints,n);return s.w!=1&&s.divideScalar(s.w),i.set(s.x,s.y,s.z)}getTangent(e,t){let i=t||new $l,n=this.knots[0]+e*(this.knots[this.knots.length-1]-this.knots[0]),s=Jl(this.degree,this.knots,this.controlPoints,n,1);return i.copy(s[1]).normalize(),i}};var xe,Ie,Je,Cs=class extends _p{constructor(e){super(e)}load(e,t,i,n){let s=this,o=s.path===""?Rp.extractUrlBase(e):s.path,r=new Cp(this.manager);r.setPath(s.path),r.setResponseType("arraybuffer"),r.setRequestHeader(s.requestHeader),r.setWithCredentials(s.withCredentials),r.load(e,function(a){try{t(s.parse(a,o))}catch(h){n?n(h):console.error(h),s.manager.itemError(e)}},i,n)}parse(e,t){if($p(e))xe=new wr().parse(e);else{let n=hc(e);if(!em(n))throw new Error("THREE.FBXLoader: Unknown format.");if(rc(n)<7e3)throw new Error("THREE.FBXLoader: FBX version not supported, FileVersion: "+rc(n));xe=new Ar().parse(n)}let i=new Ip(this.manager).setPath(this.resourcePath||t).setCrossOrigin(this.crossOrigin);return new vr(i,this.manager).parse(xe)}},vr=class{constructor(e,t){this.textureLoader=e,this.manager=t}parse(){Ie=this.parseConnections();let e=this.parseImages(),t=this.parseTextures(e),i=this.parseMaterials(t),n=this.parseDeformers(),s=new xr().parse(n);return this.parseScene(n,s,i),Je}parseConnections(){let e=new Map;return"Connections"in xe&&xe.Connections.connections.forEach(function(i){let n=i[0],s=i[1],o=i[2];e.has(n)||e.set(n,{parents:[],children:[]});let r={ID:s,relationship:o};e.get(n).parents.push(r),e.has(s)||e.set(s,{parents:[],children:[]});let a={ID:n,relationship:o};e.get(s).children.push(a)}),e}parseImages(){let e={},t={};if("Video"in xe.Objects){let i=xe.Objects.Video;for(let n in i){let s=i[n],o=parseInt(n);if(e[o]=s.RelativeFilename||s.Filename,"Content"in s){let r=s.Content instanceof ArrayBuffer&&s.Content.byteLength>0,a=typeof s.Content=="string"&&s.Content!=="";if(r||a){let h=this.parseImage(i[n]);t[s.RelativeFilename||s.Filename]=h}}}}for(let i in e){let n=e[i];t[n]!==void 0?e[i]=t[n]:e[i]=e[i].split("\\").pop()}return e}parseImage(e){let t=e.Content,i=e.RelativeFilename||e.Filename,n=i.slice(i.lastIndexOf(".")+1).toLowerCase(),s;switch(n){case"bmp":s="image/bmp";break;case"jpg":case"jpeg":s="image/jpeg";break;case"png":s="image/png";break;case"tif":s="image/tiff";break;case"tga":this.manager.getHandler(".tga")===null&&console.warn("FBXLoader: TGA loader not found, skipping ",i),s="image/tga";break;default:console.warn('FBXLoader: Image type "'+n+'" is not supported.');return}if(typeof t=="string")return"data:"+s+";base64,"+t;{let o=new Uint8Array(t);return window.URL.createObjectURL(new Blob([o],{type:s}))}}parseTextures(e){let t=new Map;if("Texture"in xe.Objects){let i=xe.Objects.Texture;for(let n in i){let s=this.parseTexture(i[n],e);t.set(parseInt(n),s)}}return t}parseTexture(e,t){let i=this.loadTexture(e,t);i.ID=e.id,i.name=e.attrName;let n=e.WrapModeU,s=e.WrapModeV,o=n!==void 0?n.value:0,r=s!==void 0?s.value:0;if(i.wrapS=o===0?ec:tc,i.wrapT=r===0?ec:tc,"Scaling"in e){let a=e.Scaling.value;i.repeat.x=a[0],i.repeat.y=a[1]}return i}loadTexture(e,t){let i,n=this.textureLoader.path,s=Ie.get(e.id).children;s!==void 0&&s.length>0&&t[s[0].ID]!==void 0&&(i=t[s[0].ID],(i.indexOf("blob:")===0||i.indexOf("data:")===0)&&this.textureLoader.setPath(void 0));let o,r=e.FileName.slice(-3).toLowerCase();if(r==="tga"){let a=this.manager.getHandler(".tga");a===null?(console.warn("FBXLoader: TGA loader not found, creating placeholder texture for",e.RelativeFilename),o=new ic):(a.setPath(this.textureLoader.path),o=a.load(i))}else r==="psd"?(console.warn("FBXLoader: PSD textures are not supported, creating placeholder texture for",e.RelativeFilename),o=new ic):o=this.textureLoader.load(i);return this.textureLoader.setPath(n),o}parseMaterials(e){let t=new Map;if("Material"in xe.Objects){let i=xe.Objects.Material;for(let n in i){let s=this.parseMaterial(i[n],e);s!==null&&t.set(parseInt(n),s)}}return t}parseMaterial(e,t){let i=e.id,n=e.attrName,s=e.ShadingModel;if(typeof s=="object"&&(s=s.value),!Ie.has(i))return null;let o=this.parseParameters(e,t,i),r;switch(s.toLowerCase()){case"phong":r=new dr;break;case"lambert":r=new Dp;break;default:console.warn('THREE.FBXLoader: unknown material type "%s". Defaulting to MeshPhongMaterial.',s),r=new dr;break}return r.setValues(o),r.name=n,r}parseParameters(e,t,i){let n={};e.BumpFactor&&(n.bumpScale=e.BumpFactor.value),e.Diffuse?n.color=new jt().fromArray(e.Diffuse.value):e.DiffuseColor&&(e.DiffuseColor.type==="Color"||e.DiffuseColor.type==="ColorRGB")&&(n.color=new jt().fromArray(e.DiffuseColor.value)),e.DisplacementFactor&&(n.displacementScale=e.DisplacementFactor.value),e.Emissive?n.emissive=new jt().fromArray(e.Emissive.value):e.EmissiveColor&&(e.EmissiveColor.type==="Color"||e.EmissiveColor.type==="ColorRGB")&&(n.emissive=new jt().fromArray(e.EmissiveColor.value)),e.EmissiveFactor&&(n.emissiveIntensity=parseFloat(e.EmissiveFactor.value)),e.Opacity&&(n.opacity=parseFloat(e.Opacity.value)),n.opacity<1&&(n.transparent=!0),e.ReflectionFactor&&(n.reflectivity=e.ReflectionFactor.value),e.Shininess&&(n.shininess=e.Shininess.value),e.Specular?n.specular=new jt().fromArray(e.Specular.value):e.SpecularColor&&e.SpecularColor.type==="Color"&&(n.specular=new jt().fromArray(e.SpecularColor.value));let s=this;return Ie.get(i).children.forEach(function(o){let r=o.relationship;switch(r){case"Bump":n.bumpMap=s.getTexture(t,o.ID);break;case"Maya|TEX_ao_map":n.aoMap=s.getTexture(t,o.ID);break;case"DiffuseColor":case"Maya|TEX_color_map":n.map=s.getTexture(t,o.ID),n.map!==void 0&&("colorSpace"in n.map?n.map.colorSpace="srgb":n.map.encoding=3001);break;case"DisplacementColor":n.displacementMap=s.getTexture(t,o.ID);break;case"EmissiveColor":n.emissiveMap=s.getTexture(t,o.ID),n.emissiveMap!==void 0&&("colorSpace"in n.emissiveMap?n.emissiveMap.colorSpace="srgb":n.emissiveMap.encoding=3001);break;case"NormalMap":case"Maya|TEX_normal_map":n.normalMap=s.getTexture(t,o.ID);break;case"ReflectionColor":n.envMap=s.getTexture(t,o.ID),n.envMap!==void 0&&(n.envMap.mapping=Op,"colorSpace"in n.envMap?n.envMap.colorSpace="srgb":n.envMap.encoding=3001);break;case"SpecularColor":n.specularMap=s.getTexture(t,o.ID),n.specularMap!==void 0&&("colorSpace"in n.specularMap?n.specularMap.colorSpace="srgb":n.specularMap.encoding=3001);break;case"TransparentColor":case"TransparencyFactor":n.alphaMap=s.getTexture(t,o.ID),n.transparent=!0;break;default:console.warn("THREE.FBXLoader: %s map is not supported in three.js, skipping texture.",r);break}}),n}getTexture(e,t){return"LayeredTexture"in xe.Objects&&t in xe.Objects.LayeredTexture&&(console.warn("THREE.FBXLoader: layered textures are not supported in three.js. Discarding all but first layer."),t=Ie.get(t).children[0].ID),e.get(t)}parseDeformers(){let e={},t={};if("Deformer"in xe.Objects){let i=xe.Objects.Deformer;for(let n in i){let s=i[n],o=Ie.get(parseInt(n));if(s.attrType==="Skin"){let r=this.parseSkeleton(o,i);r.ID=n,o.parents.length>1&&console.warn("THREE.FBXLoader: skeleton attached to more than one geometry is not supported."),r.geometryID=o.parents[0].ID,e[n]=r}else if(s.attrType==="BlendShape"){let r={id:n};r.rawTargets=this.parseMorphTargets(o,i),r.id=n,o.parents.length>1&&console.warn("THREE.FBXLoader: morph target attached to more than one geometry is not supported."),t[n]=r}}}return{skeletons:e,morphTargets:t}}parseSkeleton(e,t){let i=[];return e.children.forEach(function(n){let s=t[n.ID];if(s.attrType!=="Cluster")return;let o={ID:n.ID,indices:[],weights:[],transformLink:new Ce().fromArray(s.TransformLink.a)};"Indexes"in s&&(o.indices=s.Indexes.a,o.weights=s.Weights.a),i.push(o)}),{rawBones:i,bones:[]}}parseMorphTargets(e,t){let i=[];for(let n=0;n<e.children.length;n++){let s=e.children[n],o=t[s.ID],r={name:o.attrName,initialWeight:o.DeformPercent,id:o.id,fullWeights:o.FullWeights.a};if(o.attrType!=="BlendShapeChannel")return;r.geoID=Ie.get(parseInt(s.ID)).children.filter(function(a){return a.relationship===void 0})[0].ID,i.push(r)}return i}parseScene(e,t,i){Je=new nc;let n=this.parseModels(e.skeletons,t,i),s=xe.Objects.Model,o=this;n.forEach(function(a){let h=s[a.ID];o.setLookAtProperties(a,h),Ie.get(a.ID).parents.forEach(function(c){let f=n.get(c.ID);f!==void 0&&f.add(a)}),a.parent===null&&Je.add(a)}),this.bindSkeleton(e.skeletons,t,n),this.createAmbientLight(),Je.traverse(function(a){if(a.userData.transformData){a.parent&&(a.userData.transformData.parentMatrix=a.parent.matrix,a.userData.transformData.parentMatrixWorld=a.parent.matrixWorld);let h=lc(a.userData.transformData);a.applyMatrix4(h),a.updateWorldMatrix()}});let r=new yr().parse();Je.children.length===1&&Je.children[0].isGroup&&(Je.children[0].animations=r,Je=Je.children[0]),Je.animations=r}parseModels(e,t,i){let n=new Map,s=xe.Objects.Model;for(let o in s){let r=parseInt(o),a=s[o],h=Ie.get(r),u=this.buildSkeleton(h,e,r,a.attrName);if(!u){switch(a.attrType){case"Camera":u=this.createCamera(h);break;case"Light":u=this.createLight(h);break;case"Mesh":u=this.createMesh(h,t,i);break;case"NurbsCurve":u=this.createCurve(h,t);break;case"LimbNode":case"Root":u=new sc;break;default:u=new nc;break}u.name=a.attrName?Rs.sanitizeNodeName(a.attrName):"",u.ID=r}this.getTransformData(u,a),n.set(r,u)}return n}buildSkeleton(e,t,i,n){let s=null;return e.parents.forEach(function(o){for(let r in t){let a=t[r];a.rawBones.forEach(function(h,u){if(h.ID===o.ID){let c=s;s=new sc,s.matrixWorld.copy(h.transformLink),s.name=n?Rs.sanitizeNodeName(n):"",s.ID=i,a.bones[u]=s,c!==null&&s.add(c)}})}}),s}createCamera(e){let t,i;if(e.children.forEach(function(n){let s=xe.Objects.NodeAttribute[n.ID];s!==void 0&&(i=s)}),i===void 0)t=new pr;else{let n=0;i.CameraProjectionType!==void 0&&i.CameraProjectionType.value===1&&(n=1);let s=1;i.NearPlane!==void 0&&(s=i.NearPlane.value/1e3);let o=1e3;i.FarPlane!==void 0&&(o=i.FarPlane.value/1e3);let r=window.innerWidth,a=window.innerHeight;i.AspectWidth!==void 0&&i.AspectHeight!==void 0&&(r=i.AspectWidth.value,a=i.AspectHeight.value);let h=r/a,u=45;i.FieldOfView!==void 0&&(u=i.FieldOfView.value);let c=i.FocalLength?i.FocalLength.value:null;switch(n){case 0:t=new Up(u,h,s,o),c!==null&&t.setFocalLength(c);break;case 1:t=new Np(-r/2,r/2,a/2,-a/2,s,o);break;default:console.warn("THREE.FBXLoader: Unknown camera type "+n+"."),t=new pr;break}}return t}createLight(e){let t,i;if(e.children.forEach(function(n){let s=xe.Objects.NodeAttribute[n.ID];s!==void 0&&(i=s)}),i===void 0)t=new pr;else{let n;i.LightType===void 0?n=0:n=i.LightType.value;let s=16777215;i.Color!==void 0&&(s=new jt().fromArray(i.Color.value));let o=i.Intensity===void 0?1:i.Intensity.value/100;i.CastLightOnObject!==void 0&&i.CastLightOnObject.value===0&&(o=0);let r=0;i.FarAttenuationEnd!==void 0&&(i.EnableFarAttenuation!==void 0&&i.EnableFarAttenuation.value===0?r=0:r=i.FarAttenuationEnd.value);let a=1;switch(n){case 0:t=new oc(s,o,r,a);break;case 1:t=new zp(s,o);break;case 2:let h=Math.PI/3;i.InnerAngle!==void 0&&(h=Et.degToRad(i.InnerAngle.value));let u=0;i.OuterAngle!==void 0&&(u=Et.degToRad(i.OuterAngle.value),u=Math.max(u,1)),t=new Bp(s,o,r,h,u,a);break;default:console.warn("THREE.FBXLoader: Unknown light type "+i.LightType.value+", defaulting to a PointLight."),t=new oc(s,o);break}i.CastShadows!==void 0&&i.CastShadows.value===1&&(t.castShadow=!0)}return t}createMesh(e,t,i){let n,s=null,o=null,r=[];return e.children.forEach(function(a){t.has(a.ID)&&(s=t.get(a.ID)),i.has(a.ID)&&r.push(i.get(a.ID))}),r.length>1?o=r:r.length>0?o=r[0]:(o=new dr({color:13421772}),r.push(o)),"color"in s.attributes&&r.forEach(function(a){a.vertexColors=!0}),s.FBX_Deformer?(n=new kp(s,o),n.normalizeSkinWeights()):n=new Xp(s,o),n}createCurve(e,t){let i=e.children.reduce(function(s,o){return t.has(o.ID)&&(s=t.get(o.ID)),s},null),n=new Hp({color:3342591,linewidth:1});return new Vp(i,n)}getTransformData(e,t){let i={};"InheritType"in t&&(i.inheritType=parseInt(t.InheritType.value)),"RotationOrder"in t?i.eulerOrder=cc(t.RotationOrder.value):i.eulerOrder="ZYX","Lcl_Translation"in t&&(i.translation=t.Lcl_Translation.value),"PreRotation"in t&&(i.preRotation=t.PreRotation.value),"Lcl_Rotation"in t&&(i.rotation=t.Lcl_Rotation.value),"PostRotation"in t&&(i.postRotation=t.PostRotation.value),"Lcl_Scaling"in t&&(i.scale=t.Lcl_Scaling.value),"ScalingOffset"in t&&(i.scalingOffset=t.ScalingOffset.value),"ScalingPivot"in t&&(i.scalingPivot=t.ScalingPivot.value),"RotationOffset"in t&&(i.rotationOffset=t.RotationOffset.value),"RotationPivot"in t&&(i.rotationPivot=t.RotationPivot.value),e.userData.transformData=i}setLookAtProperties(e,t){"LookAtProperty"in t&&Ie.get(e.ID).children.forEach(function(n){if(n.relationship==="LookAtProperty"){let s=xe.Objects.Model[n.ID];if("Lcl_Translation"in s){let o=s.Lcl_Translation.value;e.target!==void 0?(e.target.position.fromArray(o),Je.add(e.target)):e.lookAt(new fn().fromArray(o))}}})}bindSkeleton(e,t,i){let n=this.parsePoseNodes();for(let s in e){let o=e[s];Ie.get(parseInt(o.ID)).parents.forEach(function(a){if(t.has(a.ID)){let h=a.ID;Ie.get(h).parents.forEach(function(c){i.has(c.ID)&&i.get(c.ID).bind(new jp(o.bones),n[c.ID])})}})}}parsePoseNodes(){let e={};if("Pose"in xe.Objects){let t=xe.Objects.Pose;for(let i in t)if(t[i].attrType==="BindPose"&&t[i].NbPoseNodes>0){let n=t[i].PoseNode;Array.isArray(n)?n.forEach(function(s){e[s.Node]=new Ce().fromArray(s.Matrix.a)}):e[n.Node]=new Ce().fromArray(n.Matrix.a)}}return e}createAmbientLight(){if("GlobalSettings"in xe&&"AmbientColor"in xe.GlobalSettings){let e=xe.GlobalSettings.AmbientColor.value,t=e[0],i=e[1],n=e[2];if(t!==0||i!==0||n!==0){let s=new jt(t,i,n);Je.add(new Gp(s,1))}}}},xr=class{parse(e){let t=new Map;if("Geometry"in xe.Objects){let i=xe.Objects.Geometry;for(let n in i){let s=Ie.get(parseInt(n)),o=this.parseGeometry(s,i[n],e);t.set(parseInt(n),o)}}return t}parseGeometry(e,t,i){switch(t.attrType){case"Mesh":return this.parseMeshGeometry(e,t,i);case"NurbsCurve":return this.parseNurbsGeometry(t)}}parseMeshGeometry(e,t,i){let n=i.skeletons,s=[],o=e.parents.map(function(c){return xe.Objects.Model[c.ID]});if(o.length===0)return;let r=e.children.reduce(function(c,f){return n[f.ID]!==void 0&&(c=n[f.ID]),c},null);e.children.forEach(function(c){i.morphTargets[c.ID]!==void 0&&s.push(i.morphTargets[c.ID])});let a=o[0],h={};"RotationOrder"in a&&(h.eulerOrder=cc(a.RotationOrder.value)),"InheritType"in a&&(h.inheritType=parseInt(a.InheritType.value)),"GeometricTranslation"in a&&(h.translation=a.GeometricTranslation.value),"GeometricRotation"in a&&(h.rotation=a.GeometricRotation.value),"GeometricScaling"in a&&(h.scale=a.GeometricScaling.value);let u=lc(h);return this.genGeometry(t,r,s,u)}genGeometry(e,t,i,n){let s=new Fs;e.attrName&&(s.name=e.attrName);let o=this.parseGeoNode(e,t),r=this.genBuffers(o),a=new Pi(r.vertex,3);if(a.applyMatrix4(n),s.setAttribute("position",a),r.colors.length>0&&s.setAttribute("color",new Pi(r.colors,3)),t&&(s.setAttribute("skinIndex",new Yp(r.weightsIndices,4)),s.setAttribute("skinWeight",new Pi(r.vertexWeights,4)),s.FBX_Deformer=t),r.normal.length>0){let h=new Wp().getNormalMatrix(n),u=new Pi(r.normal,3);u.applyNormalMatrix(h),s.setAttribute("normal",u)}if(r.uvs.forEach(function(h,u){Ui==="uv2"&&u++;let c=u===0?"uv":`uv${u}`;s.setAttribute(c,new Pi(r.uvs[u],2))}),o.material&&o.material.mappingType!=="AllSame"){let h=r.materialIndex[0],u=0;if(r.materialIndex.forEach(function(c,f){c!==h&&(s.addGroup(u,f-u,h),h=c,u=f)}),s.groups.length>0){let c=s.groups[s.groups.length-1],f=c.start+c.count;f!==r.materialIndex.length&&s.addGroup(f,r.materialIndex.length-f,h)}s.groups.length===0&&s.addGroup(0,r.materialIndex.length,r.materialIndex[0])}return this.addMorphTargets(s,e,i,n),s}parseGeoNode(e,t){let i={};if(i.vertexPositions=e.Vertices!==void 0?e.Vertices.a:[],i.vertexIndices=e.PolygonVertexIndex!==void 0?e.PolygonVertexIndex.a:[],e.LayerElementColor&&(i.color=this.parseVertexColors(e.LayerElementColor[0])),e.LayerElementMaterial&&(i.material=this.parseMaterialIndices(e.LayerElementMaterial[0])),e.LayerElementNormal&&(i.normal=this.parseNormals(e.LayerElementNormal[0])),e.LayerElementUV){i.uv=[];let n=0;for(;e.LayerElementUV[n];)e.LayerElementUV[n].UV&&i.uv.push(this.parseUVs(e.LayerElementUV[n])),n++}return i.weightTable={},t!==null&&(i.skeleton=t,t.rawBones.forEach(function(n,s){n.indices.forEach(function(o,r){i.weightTable[o]===void 0&&(i.weightTable[o]=[]),i.weightTable[o].push({id:s,weight:n.weights[r]})})})),i}genBuffers(e){let t={vertex:[],normal:[],colors:[],uvs:[],materialIndex:[],vertexWeights:[],weightsIndices:[]},i=0,n=0,s=!1,o=[],r=[],a=[],h=[],u=[],c=[],f=this;return e.vertexIndices.forEach(function(m,y){let p,d=!1;m<0&&(m=m^-1,d=!0);let A=[],x=[];if(o.push(m*3,m*3+1,m*3+2),e.color){let v=_s(y,i,m,e.color);a.push(v[0],v[1],v[2])}if(e.skeleton){if(e.weightTable[m]!==void 0&&e.weightTable[m].forEach(function(v){x.push(v.weight),A.push(v.id)}),x.length>4){s||(console.warn("THREE.FBXLoader: Vertex has more than 4 skinning weights assigned to vertex. Deleting additional weights."),s=!0);let v=[0,0,0,0],g=[0,0,0,0];x.forEach(function(T,S){let F=T,w=A[S];g.forEach(function(P,E,R){if(F>P){R[E]=F,F=P;let O=v[E];v[E]=w,w=O}})}),A=v,x=g}for(;x.length<4;)x.push(0),A.push(0);for(let v=0;v<4;++v)u.push(x[v]),c.push(A[v])}if(e.normal){let v=_s(y,i,m,e.normal);r.push(v[0],v[1],v[2])}e.material&&e.material.mappingType!=="AllSame"&&(p=_s(y,i,m,e.material)[0]),e.uv&&e.uv.forEach(function(v,g){let T=_s(y,i,m,v);h[g]===void 0&&(h[g]=[]),h[g].push(T[0]),h[g].push(T[1])}),n++,d&&(f.genFace(t,e,o,p,r,a,h,u,c,n),i++,n=0,o=[],r=[],a=[],h=[],u=[],c=[])}),t}genFace(e,t,i,n,s,o,r,a,h,u){for(let c=2;c<u;c++)e.vertex.push(t.vertexPositions[i[0]]),e.vertex.push(t.vertexPositions[i[1]]),e.vertex.push(t.vertexPositions[i[2]]),e.vertex.push(t.vertexPositions[i[(c-1)*3]]),e.vertex.push(t.vertexPositions[i[(c-1)*3+1]]),e.vertex.push(t.vertexPositions[i[(c-1)*3+2]]),e.vertex.push(t.vertexPositions[i[c*3]]),e.vertex.push(t.vertexPositions[i[c*3+1]]),e.vertex.push(t.vertexPositions[i[c*3+2]]),t.skeleton&&(e.vertexWeights.push(a[0]),e.vertexWeights.push(a[1]),e.vertexWeights.push(a[2]),e.vertexWeights.push(a[3]),e.vertexWeights.push(a[(c-1)*4]),e.vertexWeights.push(a[(c-1)*4+1]),e.vertexWeights.push(a[(c-1)*4+2]),e.vertexWeights.push(a[(c-1)*4+3]),e.vertexWeights.push(a[c*4]),e.vertexWeights.push(a[c*4+1]),e.vertexWeights.push(a[c*4+2]),e.vertexWeights.push(a[c*4+3]),e.weightsIndices.push(h[0]),e.weightsIndices.push(h[1]),e.weightsIndices.push(h[2]),e.weightsIndices.push(h[3]),e.weightsIndices.push(h[(c-1)*4]),e.weightsIndices.push(h[(c-1)*4+1]),e.weightsIndices.push(h[(c-1)*4+2]),e.weightsIndices.push(h[(c-1)*4+3]),e.weightsIndices.push(h[c*4]),e.weightsIndices.push(h[c*4+1]),e.weightsIndices.push(h[c*4+2]),e.weightsIndices.push(h[c*4+3])),t.color&&(e.colors.push(o[0]),e.colors.push(o[1]),e.colors.push(o[2]),e.colors.push(o[(c-1)*3]),e.colors.push(o[(c-1)*3+1]),e.colors.push(o[(c-1)*3+2]),e.colors.push(o[c*3]),e.colors.push(o[c*3+1]),e.colors.push(o[c*3+2])),t.material&&t.material.mappingType!=="AllSame"&&(e.materialIndex.push(n),e.materialIndex.push(n),e.materialIndex.push(n)),t.normal&&(e.normal.push(s[0]),e.normal.push(s[1]),e.normal.push(s[2]),e.normal.push(s[(c-1)*3]),e.normal.push(s[(c-1)*3+1]),e.normal.push(s[(c-1)*3+2]),e.normal.push(s[c*3]),e.normal.push(s[c*3+1]),e.normal.push(s[c*3+2])),t.uv&&t.uv.forEach(function(f,m){e.uvs[m]===void 0&&(e.uvs[m]=[]),e.uvs[m].push(r[m][0]),e.uvs[m].push(r[m][1]),e.uvs[m].push(r[m][(c-1)*2]),e.uvs[m].push(r[m][(c-1)*2+1]),e.uvs[m].push(r[m][c*2]),e.uvs[m].push(r[m][c*2+1])})}addMorphTargets(e,t,i,n){if(i.length===0)return;e.morphTargetsRelative=!0,e.morphAttributes.position=[];let s=this;i.forEach(function(o){o.rawTargets.forEach(function(r){let a=xe.Objects.Geometry[r.geoID];a!==void 0&&s.genMorphGeometry(e,t,a,n,r.name)})})}genMorphGeometry(e,t,i,n,s){let o=t.PolygonVertexIndex!==void 0?t.PolygonVertexIndex.a:[],r=i.Vertices!==void 0?i.Vertices.a:[],a=i.Indexes!==void 0?i.Indexes.a:[],h=e.attributes.position.count*3,u=new Float32Array(h);for(let y=0;y<a.length;y++){let p=a[y]*3;u[p]=r[y*3],u[p+1]=r[y*3+1],u[p+2]=r[y*3+2]}let c={vertexIndices:o,vertexPositions:u},f=this.genBuffers(c),m=new Pi(f.vertex,3);m.name=s||i.attrName,m.applyMatrix4(n),e.morphAttributes.position.push(m)}parseNormals(e){let t=e.MappingInformationType,i=e.ReferenceInformationType,n=e.Normals.a,s=[];return i==="IndexToDirect"&&("NormalIndex"in e?s=e.NormalIndex.a:"NormalsIndex"in e&&(s=e.NormalsIndex.a)),{dataSize:3,buffer:n,indices:s,mappingType:t,referenceType:i}}parseUVs(e){let t=e.MappingInformationType,i=e.ReferenceInformationType,n=e.UV.a,s=[];return i==="IndexToDirect"&&(s=e.UVIndex.a),{dataSize:2,buffer:n,indices:s,mappingType:t,referenceType:i}}parseVertexColors(e){let t=e.MappingInformationType,i=e.ReferenceInformationType,n=e.Colors.a,s=[];return i==="IndexToDirect"&&(s=e.ColorIndex.a),{dataSize:4,buffer:n,indices:s,mappingType:t,referenceType:i}}parseMaterialIndices(e){let t=e.MappingInformationType,i=e.ReferenceInformationType;if(t==="NoMappingInformation")return{dataSize:1,buffer:[0],indices:[0],mappingType:"AllSame",referenceType:i};let n=e.Materials.a,s=[];for(let o=0;o<n.length;++o)s.push(o);return{dataSize:1,buffer:n,indices:s,mappingType:t,referenceType:i}}parseNurbsGeometry(e){if(hn===void 0)return console.error("THREE.FBXLoader: The loader relies on NURBSCurve for any nurbs present in the model. Nurbs will show up as empty geometry."),new Fs;let t=parseInt(e.Order);if(isNaN(t))return console.error("THREE.FBXLoader: Invalid Order %s given for geometry ID: %s",e.Order,e.id),new Fs;let i=t-1,n=e.KnotVector.a,s=[],o=e.Points.a;for(let c=0,f=o.length;c<f;c+=4)s.push(new Qp().fromArray(o,c));let r,a;if(e.Form==="Closed")s.push(s[0]);else if(e.Form==="Periodic"){r=i,a=n.length-1-r;for(let c=0;c<i;++c)s.push(s[c])}let u=new hn(i,n,s,r,a).getPoints(s.length*12);return new Fs().setFromPoints(u)}},yr=class{parse(){let e=[],t=this.parseClips();if(t!==void 0)for(let i in t){let n=t[i],s=this.addClip(n);e.push(s)}return e}parseClips(){if(xe.Objects.AnimationCurve===void 0)return;let e=this.parseAnimationCurveNodes();this.parseAnimationCurves(e);let t=this.parseAnimationLayers(e);return this.parseAnimStacks(t)}parseAnimationCurveNodes(){let e=xe.Objects.AnimationCurveNode,t=new Map;for(let i in e){let n=e[i];if(n.attrName.match(/S|R|T|DeformPercent/)!==null){let s={id:n.id,attr:n.attrName,curves:{}};t.set(s.id,s)}}return t}parseAnimationCurves(e){let t=xe.Objects.AnimationCurve;for(let i in t){let n={id:t[i].id,times:t[i].KeyTime.a.map(tm),values:t[i].KeyValueFloat.a},s=Ie.get(n.id);if(s!==void 0){let o=s.parents[0].ID,r=s.parents[0].relationship;r.match(/X/)?e.get(o).curves.x=n:r.match(/Y/)?e.get(o).curves.y=n:r.match(/Z/)?e.get(o).curves.z=n:r.match(/d|DeformPercent/)&&e.has(o)&&(e.get(o).curves.morph=n)}}}parseAnimationLayers(e){let t=xe.Objects.AnimationLayer,i=new Map;for(let n in t){let s=[],o=Ie.get(parseInt(n));o!==void 0&&(o.children.forEach(function(a,h){if(e.has(a.ID)){let u=e.get(a.ID);if(u.curves.x!==void 0||u.curves.y!==void 0||u.curves.z!==void 0){if(s[h]===void 0){let c=Ie.get(a.ID).parents.filter(function(f){return f.relationship!==void 0})[0].ID;if(c!==void 0){let f=xe.Objects.Model[c.toString()];if(f===void 0){console.warn("THREE.FBXLoader: Encountered a unused curve.",a);return}let m={modelName:f.attrName?Rs.sanitizeNodeName(f.attrName):"",ID:f.id,initialPosition:[0,0,0],initialRotation:[0,0,0],initialScale:[1,1,1]};Je.traverse(function(y){y.ID===f.id&&(m.transform=y.matrix,y.userData.transformData&&(m.eulerOrder=y.userData.transformData.eulerOrder))}),m.transform||(m.transform=new Ce),"PreRotation"in f&&(m.preRotation=f.PreRotation.value),"PostRotation"in f&&(m.postRotation=f.PostRotation.value),s[h]=m}}s[h]&&(s[h][u.attr]=u)}else if(u.curves.morph!==void 0){if(s[h]===void 0){let c=Ie.get(a.ID).parents.filter(function(A){return A.relationship!==void 0})[0].ID,f=Ie.get(c).parents[0].ID,m=Ie.get(f).parents[0].ID,y=Ie.get(m).parents[0].ID,p=xe.Objects.Model[y],d={modelName:p.attrName?Rs.sanitizeNodeName(p.attrName):"",morphName:xe.Objects.Deformer[c].attrName};s[h]=d}s[h][u.attr]=u}}}),i.set(parseInt(n),s))}return i}parseAnimStacks(e){let t=xe.Objects.AnimationStack,i={};for(let n in t){let s=Ie.get(parseInt(n)).children;s.length>1&&console.warn("THREE.FBXLoader: Encountered an animation stack with multiple layers, this is currently not supported. Ignoring subsequent layers.");let o=e.get(s[0].ID);i[n]={name:t[n].attrName,layer:o}}return i}addClip(e){let t=[],i=this;return e.layer.forEach(function(n){t=t.concat(i.generateTracks(n))}),new Kp(e.name,-1,t)}generateTracks(e){let t=[],i=new fn,n=new Ls,s=new fn;if(e.transform&&e.transform.decompose(i,n,s),i=i.toArray(),n=new un().setFromQuaternion(n,e.eulerOrder).toArray(),s=s.toArray(),e.T!==void 0&&Object.keys(e.T.curves).length>0){let o=this.generateVectorTrack(e.modelName,e.T.curves,i,"position");o!==void 0&&t.push(o)}if(e.R!==void 0&&Object.keys(e.R.curves).length>0){let o=this.generateRotationTrack(e.modelName,e.R.curves,n,e.preRotation,e.postRotation,e.eulerOrder);o!==void 0&&t.push(o)}if(e.S!==void 0&&Object.keys(e.S.curves).length>0){let o=this.generateVectorTrack(e.modelName,e.S.curves,s,"scale");o!==void 0&&t.push(o)}if(e.DeformPercent!==void 0){let o=this.generateMorphTrack(e);o!==void 0&&t.push(o)}return t}generateVectorTrack(e,t,i,n){let s=this.getTimesForAllAxes(t),o=this.getKeyframeTrackValues(s,t,i);return new qp(e+"."+n,s,o)}generateRotationTrack(e,t,i,n,s,o){t.x!==void 0&&(this.interpolateRotations(t.x),t.x.values=t.x.values.map(Et.degToRad)),t.y!==void 0&&(this.interpolateRotations(t.y),t.y.values=t.y.values.map(Et.degToRad)),t.z!==void 0&&(this.interpolateRotations(t.z),t.z.values=t.z.values.map(Et.degToRad));let r=this.getTimesForAllAxes(t),a=this.getKeyframeTrackValues(r,t,i);n!==void 0&&(n=n.map(Et.degToRad),n.push(o),n=new un().fromArray(n),n=new Ls().setFromEuler(n)),s!==void 0&&(s=s.map(Et.degToRad),s.push(o),s=new un().fromArray(s),s=new Ls().setFromEuler(s).invert());let h=new Ls,u=new un,c=[];for(let f=0;f<a.length;f+=3)u.set(a[f],a[f+1],a[f+2],o),h.setFromEuler(u),n!==void 0&&h.premultiply(n),s!==void 0&&h.multiply(s),h.toArray(c,f/3*4);return new Zp(e+".quaternion",r,c)}generateMorphTrack(e){let t=e.DeformPercent.curves.morph,i=t.values.map(function(s){return s/100}),n=Je.getObjectByName(e.modelName).morphTargetDictionary[e.morphName];return new Jp(e.modelName+".morphTargetInfluences["+n+"]",t.times,i)}getTimesForAllAxes(e){let t=[];if(e.x!==void 0&&(t=t.concat(e.x.times)),e.y!==void 0&&(t=t.concat(e.y.times)),e.z!==void 0&&(t=t.concat(e.z.times)),t=t.sort(function(i,n){return i-n}),t.length>1){let i=1,n=t[0];for(let s=1;s<t.length;s++){let o=t[s];o!==n&&(t[i]=o,n=o,i++)}t=t.slice(0,i)}return t}getKeyframeTrackValues(e,t,i){let n=i,s=[],o=-1,r=-1,a=-1;return e.forEach(function(h){if(t.x&&(o=t.x.times.indexOf(h)),t.y&&(r=t.y.times.indexOf(h)),t.z&&(a=t.z.times.indexOf(h)),o!==-1){let u=t.x.values[o];s.push(u),n[0]=u}else s.push(n[0]);if(r!==-1){let u=t.y.values[r];s.push(u),n[1]=u}else s.push(n[1]);if(a!==-1){let u=t.z.values[a];s.push(u),n[2]=u}else s.push(n[2])}),s}interpolateRotations(e){for(let t=1;t<e.values.length;t++){let i=e.values[t-1],n=e.values[t]-i,s=Math.abs(n);if(s>=180){let o=s/180,r=n/o,a=i+r,h=e.times[t-1],c=(e.times[t]-h)/o,f=h+c,m=[],y=[];for(;f<e.times[t];)m.push(f),f+=c,y.push(a),a+=r;e.times=ac(e.times,t,m),e.values=ac(e.values,t,y)}}}},Ar=class{getPrevNode(){return this.nodeStack[this.currentIndent-2]}getCurrentNode(){return this.nodeStack[this.currentIndent-1]}getCurrentProp(){return this.currentProp}pushStack(e){this.nodeStack.push(e),this.currentIndent+=1}popStack(){this.nodeStack.pop(),this.currentIndent-=1}setCurrentProp(e,t){this.currentProp=e,this.currentPropName=t}parse(e){this.currentIndent=0,this.allNodes=new Ds,this.nodeStack=[],this.currentProp=[],this.currentPropName="";let t=this,i=e.split(/[\r\n]+/);return i.forEach(function(n,s){let o=n.match(/^[\s\t]*;/),r=n.match(/^[\s\t]*$/);if(o||r)return;let a=n.match("^\\t{"+t.currentIndent+"}(\\w+):(.*){",""),h=n.match("^\\t{"+t.currentIndent+"}(\\w+):[\\s\\t\\r\\n](.*)"),u=n.match("^\\t{"+(t.currentIndent-1)+"}}");a?t.parseNodeBegin(n,a):h?t.parseNodeProperty(n,h,i[++s]):u?t.popStack():n.match(/^[^\s\t}]/)&&t.parseNodePropertyContinued(n)}),this.allNodes}parseNodeBegin(e,t){let i=t[1].trim().replace(/^"/,"").replace(/"$/,""),n=t[2].split(",").map(function(a){return a.trim().replace(/^"/,"").replace(/"$/,"")}),s={name:i},o=this.parseNodeAttr(n),r=this.getCurrentNode();this.currentIndent===0?this.allNodes.add(i,s):i in r?(i==="PoseNode"?r.PoseNode.push(s):r[i].id!==void 0&&(r[i]={},r[i][r[i].id]=r[i]),o.id!==""&&(r[i][o.id]=s)):typeof o.id=="number"?(r[i]={},r[i][o.id]=s):i!=="Properties70"&&(i==="PoseNode"?r[i]=[s]:r[i]=s),typeof o.id=="number"&&(s.id=o.id),o.name!==""&&(s.attrName=o.name),o.type!==""&&(s.attrType=o.type),this.pushStack(s)}parseNodeAttr(e){let t=e[0];e[0]!==""&&(t=parseInt(e[0]),isNaN(t)&&(t=e[0]));let i="",n="";return e.length>1&&(i=e[1].replace(/^(\w+)::/,""),n=e[2]),{id:t,name:i,type:n}}parseNodeProperty(e,t,i){let n=t[1].replace(/^"/,"").replace(/"$/,"").trim(),s=t[2].replace(/^"/,"").replace(/"$/,"").trim();n==="Content"&&s===","&&(s=i.replace(/"/g,"").replace(/,$/,"").trim());let o=this.getCurrentNode();if(o.name==="Properties70"){this.parseNodeSpecialProperty(e,n,s);return}if(n==="C"){let a=s.split(",").slice(1),h=parseInt(a[0]),u=parseInt(a[1]),c=s.split(",").slice(3);c=c.map(function(f){return f.trim().replace(/^"/,"")}),n="connections",s=[h,u],nm(s,c),o[n]===void 0&&(o[n]=[])}n==="Node"&&(o.id=s),n in o&&Array.isArray(o[n])?o[n].push(s):n!=="a"?o[n]=s:o.a=s,this.setCurrentProp(o,n),n==="a"&&s.slice(-1)!==","&&(o.a=gr(s))}parseNodePropertyContinued(e){let t=this.getCurrentNode();t.a+=e,e.slice(-1)!==","&&(t.a=gr(t.a))}parseNodeSpecialProperty(e,t,i){let n=i.split('",').map(function(u){return u.trim().replace(/^\"/,"").replace(/\s/,"_")}),s=n[0],o=n[1],r=n[2],a=n[3],h=n[4];switch(o){case"int":case"enum":case"bool":case"ULongLong":case"double":case"Number":case"FieldOfView":h=parseFloat(h);break;case"Color":case"ColorRGB":case"Vector3D":case"Lcl_Translation":case"Lcl_Rotation":case"Lcl_Scaling":h=gr(h);break}this.getPrevNode()[s]={type:o,type2:r,flag:a,value:h},this.setCurrentProp(this.getPrevNode(),s)}},wr=class{parse(e){let t=new Is(e);t.skip(23);let i=t.getUint32();if(i<6400)throw new Error("THREE.FBXLoader: FBX version not supported, FileVersion: "+i);let n=new Ds;for(;!this.endOfContent(t);){let s=this.parseNode(t,i);s!==null&&n.add(s.name,s)}return n}endOfContent(e){return e.size()%16===0?(e.getOffset()+160+16&-16)>=e.size():e.getOffset()+160+16>=e.size()}parseNode(e,t){let i={},n=t>=7500?e.getUint64():e.getUint32(),s=t>=7500?e.getUint64():e.getUint32();t>=7500?e.getUint64():e.getUint32();let o=e.getUint8(),r=e.getString(o);if(n===0)return null;let a=[];for(let f=0;f<s;f++)a.push(this.parseProperty(e));let h=a.length>0?a[0]:"",u=a.length>1?a[1]:"",c=a.length>2?a[2]:"";for(i.singleProperty=s===1&&e.getOffset()===n;n>e.getOffset();){let f=this.parseNode(e,t);f!==null&&this.parseSubNode(r,i,f)}return i.propertyList=a,typeof h=="number"&&(i.id=h),u!==""&&(i.attrName=u),c!==""&&(i.attrType=c),r!==""&&(i.name=r),i}parseSubNode(e,t,i){if(i.singleProperty===!0){let n=i.propertyList[0];Array.isArray(n)?(t[i.name]=i,i.a=n):t[i.name]=n}else if(e==="Connections"&&i.name==="C"){let n=[];i.propertyList.forEach(function(s,o){o!==0&&n.push(s)}),t.connections===void 0&&(t.connections=[]),t.connections.push(n)}else if(i.name==="Properties70")Object.keys(i).forEach(function(s){t[s]=i[s]});else if(e==="Properties70"&&i.name==="P"){let n=i.propertyList[0],s=i.propertyList[1],o=i.propertyList[2],r=i.propertyList[3],a;n.indexOf("Lcl ")===0&&(n=n.replace("Lcl ","Lcl_")),s.indexOf("Lcl ")===0&&(s=s.replace("Lcl ","Lcl_")),s==="Color"||s==="ColorRGB"||s==="Vector"||s==="Vector3D"||s.indexOf("Lcl_")===0?a=[i.propertyList[4],i.propertyList[5],i.propertyList[6]]:a=i.propertyList[4],t[n]={type:s,type2:o,flag:r,value:a}}else t[i.name]===void 0?typeof i.id=="number"?(t[i.name]={},t[i.name][i.id]=i):t[i.name]=i:i.name==="PoseNode"?(Array.isArray(t[i.name])||(t[i.name]=[t[i.name]]),t[i.name].push(i)):t[i.name][i.id]===void 0&&(t[i.name][i.id]=i)}parseProperty(e){let t=e.getString(1),i;switch(t){case"C":return e.getBoolean();case"D":return e.getFloat64();case"F":return e.getFloat32();case"I":return e.getInt32();case"L":return e.getInt64();case"R":return i=e.getUint32(),e.getArrayBuffer(i);case"S":return i=e.getUint32(),e.getString(i);case"Y":return e.getInt16();case"b":case"c":case"d":case"f":case"i":case"l":let n=e.getUint32(),s=e.getUint32(),o=e.getUint32();if(s===0)switch(t){case"b":case"c":return e.getBooleanArray(n);case"d":return e.getFloat64Array(n);case"f":return e.getFloat32Array(n);case"i":return e.getInt32Array(n);case"l":return e.getInt64Array(n)}let r=fa(new Uint8Array(e.getArrayBuffer(o))),a=new Is(r.buffer);switch(t){case"b":case"c":return a.getBooleanArray(n);case"d":return a.getFloat64Array(n);case"f":return a.getFloat32Array(n);case"i":return a.getInt32Array(n);case"l":return a.getInt64Array(n)}default:throw new Error("THREE.FBXLoader: Unknown property type "+t)}}},Is=class{constructor(e,t){this.dv=new DataView(e),this.offset=0,this.littleEndian=t!==void 0?t:!0}getOffset(){return this.offset}size(){return this.dv.buffer.byteLength}skip(e){this.offset+=e}getBoolean(){return(this.getUint8()&1)===1}getBooleanArray(e){let t=[];for(let i=0;i<e;i++)t.push(this.getBoolean());return t}getUint8(){let e=this.dv.getUint8(this.offset);return this.offset+=1,e}getInt16(){let e=this.dv.getInt16(this.offset,this.littleEndian);return this.offset+=2,e}getInt32(){let e=this.dv.getInt32(this.offset,this.littleEndian);return this.offset+=4,e}getInt32Array(e){let t=[];for(let i=0;i<e;i++)t.push(this.getInt32());return t}getUint32(){let e=this.dv.getUint32(this.offset,this.littleEndian);return this.offset+=4,e}getInt64(){let e,t;return this.littleEndian?(e=this.getUint32(),t=this.getUint32()):(t=this.getUint32(),e=this.getUint32()),t&2147483648?(t=~t&4294967295,e=~e&4294967295,e===4294967295&&(t=t+1&4294967295),e=e+1&4294967295,-(t*4294967296+e)):t*4294967296+e}getInt64Array(e){let t=[];for(let i=0;i<e;i++)t.push(this.getInt64());return t}getUint64(){let e,t;return this.littleEndian?(e=this.getUint32(),t=this.getUint32()):(t=this.getUint32(),e=this.getUint32()),t*4294967296+e}getFloat32(){let e=this.dv.getFloat32(this.offset,this.littleEndian);return this.offset+=4,e}getFloat32Array(e){let t=[];for(let i=0;i<e;i++)t.push(this.getFloat32());return t}getFloat64(){let e=this.dv.getFloat64(this.offset,this.littleEndian);return this.offset+=8,e}getFloat64Array(e){let t=[];for(let i=0;i<e;i++)t.push(this.getFloat64());return t}getArrayBuffer(e){let t=this.dv.buffer.slice(this.offset,this.offset+e);return this.offset+=e,t}getString(e){let t=[];for(let n=0;n<e;n++)t[n]=this.getUint8();let i=t.indexOf(0);return i>=0&&(t=t.slice(0,i)),Tt(new Uint8Array(t))}},Ds=class{add(e,t){this[e]=t}};function $p(l){let e="Kaydara FBX Binary  \0";return l.byteLength>=e.length&&e===hc(l,0,e.length)}function em(l){let e=["K","a","y","d","a","r","a","\\","F","B","X","\\","B","i","n","a","r","y","\\","\\"],t=0;function i(n){let s=l[n-1];return l=l.slice(t+n),t++,s}for(let n=0;n<e.length;++n)if(i(1)===e[n])return!1;return!0}function rc(l){let e=/FBXVersion: (\d+)/,t=l.match(e);if(t)return parseInt(t[1]);throw new Error("THREE.FBXLoader: Cannot find the version number for the file given.")}function tm(l){return l/46186158e3}var im=[];function _s(l,e,t,i){let n;switch(i.mappingType){case"ByPolygonVertex":n=l;break;case"ByPolygon":n=e;break;case"ByVertice":n=t;break;case"AllSame":n=i.indices[0];break;default:console.warn("THREE.FBXLoader: unknown attribute mapping type "+i.mappingType)}i.referenceType==="IndexToDirect"&&(n=i.indices[n]);let s=n*i.dataSize,o=s+i.dataSize;return sm(im,i.buffer,s,o)}var mr=new un,Fi=new fn;function lc(l){let e=new Ce,t=new Ce,i=new Ce,n=new Ce,s=new Ce,o=new Ce,r=new Ce,a=new Ce,h=new Ce,u=new Ce,c=new Ce,f=new Ce,m=l.inheritType?l.inheritType:0;if(l.translation&&e.setPosition(Fi.fromArray(l.translation)),l.preRotation){let E=l.preRotation.map(Et.degToRad);E.push(l.eulerOrder),t.makeRotationFromEuler(mr.fromArray(E))}if(l.rotation){let E=l.rotation.map(Et.degToRad);E.push(l.eulerOrder),i.makeRotationFromEuler(mr.fromArray(E))}if(l.postRotation){let E=l.postRotation.map(Et.degToRad);E.push(l.eulerOrder),n.makeRotationFromEuler(mr.fromArray(E)),n.invert()}l.scale&&s.scale(Fi.fromArray(l.scale)),l.scalingOffset&&r.setPosition(Fi.fromArray(l.scalingOffset)),l.scalingPivot&&o.setPosition(Fi.fromArray(l.scalingPivot)),l.rotationOffset&&a.setPosition(Fi.fromArray(l.rotationOffset)),l.rotationPivot&&h.setPosition(Fi.fromArray(l.rotationPivot)),l.parentMatrixWorld&&(c.copy(l.parentMatrix),u.copy(l.parentMatrixWorld));let y=t.clone().multiply(i).multiply(n),p=new Ce;p.extractRotation(u);let d=new Ce;d.copyPosition(u);let A=d.clone().invert().multiply(u),x=p.clone().invert().multiply(A),v=s,g=new Ce;if(m===0)g.copy(p).multiply(y).multiply(x).multiply(v);else if(m===1)g.copy(p).multiply(x).multiply(y).multiply(v);else{let R=new Ce().scale(new fn().setFromMatrixScale(c)).clone().invert(),O=x.clone().multiply(R);g.copy(p).multiply(y).multiply(O).multiply(v)}let T=h.clone().invert(),S=o.clone().invert(),F=e.clone().multiply(a).multiply(h).multiply(t).multiply(i).multiply(n).multiply(T).multiply(r).multiply(o).multiply(s).multiply(S),w=new Ce().copyPosition(F),P=u.clone().multiply(w);return f.copyPosition(P),F=f.clone().multiply(g),F.premultiply(u.invert()),F}function cc(l){l=l||0;let e=["ZYX","YZX","XZY","ZXY","YXZ","XYZ"];return l===6?(console.warn("THREE.FBXLoader: unsupported Euler Order: Spherical XYZ. Animations and rotations may be incorrect."),e[0]):e[l]}function gr(l){return l.split(",").map(function(t){return parseFloat(t)})}function hc(l,e,t){return e===void 0&&(e=0),t===void 0&&(t=l.byteLength),Tt(new Uint8Array(l,e,t))}function nm(l,e){for(let t=0,i=l.length,n=e.length;t<n;t++,i++)l[i]=e[t]}function sm(l,e,t,i){for(let n=t,s=0;n<i;n++,s++)l[s]=e[n];return l}function ac(l,e,t){return l.slice(0,e).concat(t).concat(l.slice(e))}import{Loader as am,FileLoader as lm,ShapePath as cm}from"three";var om=Object.defineProperty,rm=(l,e,t)=>e in l?om(l,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):l[e]=t,br=(l,e,t)=>(rm(l,typeof e!="symbol"?e+"":e,t),t),Os=class extends am{constructor(e){super(e)}load(e,t,i,n){let s=new lm(this.manager);s.setPath(this.path),s.setRequestHeader(this.requestHeader),s.setWithCredentials(this.withCredentials),s.load(e,o=>{if(typeof o!="string")throw new Error("unsupported data type");let r=JSON.parse(o),a=this.parse(r);t&&t(a)},i,n)}loadAsync(e,t){return super.loadAsync(e,t)}parse(e){return new Ns(e)}},Ns=class{constructor(e){br(this,"data"),br(this,"isFont",!0),br(this,"type","Font"),this.data=e}generateShapes(e,t=100,i){let n=[],s={letterSpacing:0,lineHeight:1,...i},o=hm(e,t,this.data,s);for(let r=0,a=o.length;r<a;r++)Array.prototype.push.apply(n,o[r].toShapes(!1));return n}};function hm(l,e,t,i){let n=Array.from(l),s=e/t.resolution,o=(t.boundingBox.yMax-t.boundingBox.yMin+t.underlineThickness)*s,r=[],a=0,h=0;for(let u=0;u<n.length;u++){let c=n[u];if(c===`
`)a=0,h-=o*i.lineHeight;else{let f=um(c,s,a,h,t);f&&(a+=f.offsetX+i.letterSpacing,r.push(f.path))}}return r}function um(l,e,t,i,n){let s=n.glyphs[l]||n.glyphs["?"];if(!s){console.error('THREE.Font: character "'+l+'" does not exists in font family '+n.familyName+".");return}let o=new cm,r,a,h,u,c,f,m,y;if(s.o){let p=s._cachedOutline||(s._cachedOutline=s.o.split(" "));for(let d=0,A=p.length;d<A;)switch(p[d++]){case"m":r=parseInt(p[d++])*e+t,a=parseInt(p[d++])*e+i,o.moveTo(r,a);break;case"l":r=parseInt(p[d++])*e+t,a=parseInt(p[d++])*e+i,o.lineTo(r,a);break;case"q":h=parseInt(p[d++])*e+t,u=parseInt(p[d++])*e+i,c=parseInt(p[d++])*e+t,f=parseInt(p[d++])*e+i,o.quadraticCurveTo(c,f,h,u);break;case"b":h=parseInt(p[d++])*e+t,u=parseInt(p[d++])*e+i,c=parseInt(p[d++])*e+t,f=parseInt(p[d++])*e+i,m=parseInt(p[d++])*e+t,y=parseInt(p[d++])*e+i,o.bezierCurveTo(c,f,m,y,h,u);break}}return{offsetX:s.ha*e,path:o}}import{Loader as fm,FileLoader as dm,BufferGeometry as uc,BufferAttribute as Tr,Vector3 as pm,Float32BufferAttribute as fc}from"three";var Us=class extends fm{constructor(e){super(e)}load(e,t,i,n){let s=this,o=new dm(this.manager);o.setPath(this.path),o.setResponseType("arraybuffer"),o.setRequestHeader(this.requestHeader),o.setWithCredentials(this.withCredentials),o.load(e,function(r){try{t(s.parse(r))}catch(a){n?n(a):console.error(a),s.manager.itemError(e)}},i,n)}parse(e){function t(h){let u=new DataView(h),c=32/8*3+32/8*3*3+16/8,f=u.getUint32(80,!0);if(80+32/8+f*c===u.byteLength)return!0;let y=[115,111,108,105,100];for(let p=0;p<5;p++)if(i(y,u,p))return!1;return!0}function i(h,u,c){for(let f=0,m=h.length;f<m;f++)if(h[f]!==u.getUint8(c+f,!1))return!1;return!0}function n(h){let u=new DataView(h),c=u.getUint32(80,!0),f,m,y,p=!1,d,A,x,v,g;for(let E=0;E<70;E++)u.getUint32(E,!1)==1129270351&&u.getUint8(E+4)==82&&u.getUint8(E+5)==61&&(p=!0,d=new Float32Array(c*3*3),A=u.getUint8(E+6)/255,x=u.getUint8(E+7)/255,v=u.getUint8(E+8)/255,g=u.getUint8(E+9)/255);let T=84,S=50,F=new uc,w=new Float32Array(c*3*3),P=new Float32Array(c*3*3);for(let E=0;E<c;E++){let R=T+E*S,O=u.getFloat32(R,!0),C=u.getFloat32(R+4,!0),z=u.getFloat32(R+8,!0);if(p){let V=u.getUint16(R+48,!0);(V&32768)===0?(f=(V&31)/31,m=(V>>5&31)/31,y=(V>>10&31)/31):(f=A,m=x,y=v)}for(let V=1;V<=3;V++){let j=R+V*12,ee=E*3*3+(V-1)*3;w[ee]=u.getFloat32(j,!0),w[ee+1]=u.getFloat32(j+4,!0),w[ee+2]=u.getFloat32(j+8,!0),P[ee]=O,P[ee+1]=C,P[ee+2]=z,p&&(d[ee]=f,d[ee+1]=m,d[ee+2]=y)}}return F.setAttribute("position",new Tr(w,3)),F.setAttribute("normal",new Tr(P,3)),p&&(F.setAttribute("color",new Tr(d,3)),F.hasColors=!0,F.alpha=g),F}function s(h){let u=new uc,c=/solid([\s\S]*?)endsolid/g,f=/facet([\s\S]*?)endfacet/g,m=0,y=/[\s]+([+-]?(?:\d*)(?:\.\d*)?(?:[eE][+-]?\d+)?)/.source,p=new RegExp("vertex"+y+y+y,"g"),d=new RegExp("normal"+y+y+y,"g"),A=[],x=[],v=new pm,g,T=0,S=0,F=0;for(;(g=c.exec(h))!==null;){S=F;let w=g[0];for(;(g=f.exec(w))!==null;){let R=0,O=0,C=g[0];for(;(g=d.exec(C))!==null;)v.x=parseFloat(g[1]),v.y=parseFloat(g[2]),v.z=parseFloat(g[3]),O++;for(;(g=p.exec(C))!==null;)A.push(parseFloat(g[1]),parseFloat(g[2]),parseFloat(g[3])),x.push(v.x,v.y,v.z),R++,F++;O!==1&&console.error("THREE.STLLoader: Something isn't right with the normal of face number "+m),R!==3&&console.error("THREE.STLLoader: Something isn't right with the vertices of face number "+m),m++}let P=S,E=F-S;u.addGroup(P,E,T),T++}return u.setAttribute("position",new fc(A,3)),u.setAttribute("normal",new fc(x,3)),u}function o(h){return typeof h!="string"?Tt(new Uint8Array(h)):h}function r(h){if(typeof h=="string"){let u=new Uint8Array(h.length);for(let c=0;c<h.length;c++)u[c]=h.charCodeAt(c)&255;return u.buffer||u}else return h}let a=r(e);return t(a)?n(a):s(o(e))}};import{Loader as mm,LoaderUtils as gm,FileLoader as vm,FrontSide as xm,RepeatWrapping as ym,Color as Sr,MeshPhongMaterial as Am,Vector2 as dc,DefaultLoadingManager as wm,TextureLoader as bm}from"three";var Bs=class extends mm{constructor(e){super(e)}load(e,t,i,n){let s=this,o=this.path===""?gm.extractUrlBase(e):this.path,r=new vm(this.manager);r.setPath(this.path),r.setRequestHeader(this.requestHeader),r.setWithCredentials(this.withCredentials),r.load(e,function(a){try{t(s.parse(a,o))}catch(h){n?n(h):console.error(h),s.manager.itemError(e)}},i,n)}setMaterialOptions(e){return this.materialOptions=e,this}parse(e,t){let i=e.split(`
`),n={},s=/\s+/,o={};for(let a=0;a<i.length;a++){let h=i[a];if(h=h.trim(),h.length===0||h.charAt(0)==="#")continue;let u=h.indexOf(" "),c=u>=0?h.substring(0,u):h;c=c.toLowerCase();let f=u>=0?h.substring(u+1):"";if(f=f.trim(),c==="newmtl")n={name:f},o[f]=n;else if(c==="ka"||c==="kd"||c==="ks"||c==="ke"){let m=f.split(s,3);n[c]=[parseFloat(m[0]),parseFloat(m[1]),parseFloat(m[2])]}else n[c]=f}let r=new Er(this.resourcePath||t,this.materialOptions);return r.setCrossOrigin(this.crossOrigin),r.setManager(this.manager),r.setMaterials(o),r}},Er=class{constructor(e="",t={}){this.baseUrl=e,this.options=t,this.materialsInfo={},this.materials={},this.materialsArray=[],this.nameLookup={},this.crossOrigin="anonymous",this.side=this.options.side!==void 0?this.options.side:xm,this.wrap=this.options.wrap!==void 0?this.options.wrap:ym}setCrossOrigin(e){return this.crossOrigin=e,this}setManager(e){this.manager=e}setMaterials(e){this.materialsInfo=this.convert(e),this.materials={},this.materialsArray=[],this.nameLookup={}}convert(e){if(!this.options)return e;let t={};for(let i in e){let n=e[i],s={};t[i]=s;for(let o in n){let r=!0,a=n[o],h=o.toLowerCase();switch(h){case"kd":case"ka":case"ks":this.options&&this.options.normalizeRGB&&(a=[a[0]/255,a[1]/255,a[2]/255]),this.options&&this.options.ignoreZeroRGBs&&a[0]===0&&a[1]===0&&a[2]===0&&(r=!1);break}r&&(s[h]=a)}}return t}preload(){for(let e in this.materialsInfo)this.create(e)}getIndex(e){return this.nameLookup[e]}getAsArray(){let e=0;for(let t in this.materialsInfo)this.materialsArray[e]=this.create(t),this.nameLookup[t]=e,e++;return this.materialsArray}create(e){return this.materials[e]===void 0&&this.createMaterial_(e),this.materials[e]}createMaterial_(e){let t=this,i=this.materialsInfo[e],n={name:e,side:this.side};function s(r,a){return typeof a!="string"||a===""?"":/^https?:\/\//i.test(a)?a:r+a}function o(r,a){if(n[r])return;let h=t.getTextureParams(a,n),u=t.loadTexture(s(t.baseUrl,h.url));u.repeat.copy(h.scale),u.offset.copy(h.offset),u.wrapS=t.wrap,u.wrapT=t.wrap,n[r]=u}for(let r in i){let a=i[r],h;if(a!=="")switch(r.toLowerCase()){case"kd":n.color=new Sr().fromArray(a);break;case"ks":n.specular=new Sr().fromArray(a);break;case"ke":n.emissive=new Sr().fromArray(a);break;case"map_kd":o("map",a);break;case"map_ks":o("specularMap",a);break;case"map_ke":o("emissiveMap",a);break;case"norm":o("normalMap",a);break;case"map_bump":case"bump":o("bumpMap",a);break;case"map_d":o("alphaMap",a),n.transparent=!0;break;case"ns":n.shininess=parseFloat(a);break;case"d":h=parseFloat(a),h<1&&(n.opacity=h,n.transparent=!0);break;case"tr":h=parseFloat(a),this.options&&this.options.invertTrProperty&&(h=1-h),h>0&&(n.opacity=1-h,n.transparent=!0);break}}return this.materials[e]=new Am(n),this.materials[e]}getTextureParams(e,t){let i={scale:new dc(1,1),offset:new dc(0,0)},n=e.split(/\s+/),s;return s=n.indexOf("-bm"),s>=0&&(t.bumpScale=parseFloat(n[s+1]),n.splice(s,2)),s=n.indexOf("-s"),s>=0&&(i.scale.set(parseFloat(n[s+1]),parseFloat(n[s+2])),n.splice(s,4)),s=n.indexOf("-o"),s>=0&&(i.offset.set(parseFloat(n[s+1]),parseFloat(n[s+2])),n.splice(s,4)),i.url=n.join(" ").trim(),i}loadTexture(e,t,i,n,s){let o=this.manager!==void 0?this.manager:wm,r=o.getHandler(e);r===null&&(r=new bm(o)),r.setCrossOrigin&&r.setCrossOrigin(this.crossOrigin);let a=r.load(e,i,n,s);return t!==void 0&&(a.mapping=t),a}};import{DataTextureLoader as Tm,HalfFloatType as zs,FloatType as Mr,DataUtils as ks,LinearFilter as pc}from"three";var Xs=class extends Tm{constructor(e){super(e),this.type=zs}parse(e){let o=function(w,P){switch(w){case 1:throw new Error("THREE.RGBELoader: Read Error: "+(P||""));case 2:throw new Error("THREE.RGBELoader: Write Error: "+(P||""));case 3:throw new Error("THREE.RGBELoader: Bad File Format: "+(P||""));default:case 4:throw new Error("THREE.RGBELoader: Memory Error: "+(P||""))}},c=function(w,P,E){P=P||1024;let O=w.pos,C=-1,z=0,V="",j=String.fromCharCode.apply(null,new Uint16Array(w.subarray(O,O+128)));for(;0>(C=j.indexOf(`
`))&&z<P&&O<w.byteLength;)V+=j,z+=j.length,O+=128,j+=String.fromCharCode.apply(null,new Uint16Array(w.subarray(O,O+128)));return-1<C?(E!==!1&&(w.pos+=z+C+1),V+j.slice(0,C)):!1},f=function(w){let P=/^#\?(\S+)/,E=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,R=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,O=/^\s*FORMAT=(\S+)\s*$/,C=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,z={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0},V,j;for((w.pos>=w.byteLength||!(V=c(w)))&&o(1,"no header found"),(j=V.match(P))||o(3,"bad initial token"),z.valid|=1,z.programtype=j[1],z.string+=V+`
`;V=c(w),V!==!1;){if(z.string+=V+`
`,V.charAt(0)==="#"){z.comments+=V+`
`;continue}if((j=V.match(E))&&(z.gamma=parseFloat(j[1])),(j=V.match(R))&&(z.exposure=parseFloat(j[1])),(j=V.match(O))&&(z.valid|=2,z.format=j[1]),(j=V.match(C))&&(z.valid|=4,z.height=parseInt(j[1],10),z.width=parseInt(j[2],10)),z.valid&2&&z.valid&4)break}return z.valid&2||o(3,"missing format specifier"),z.valid&4||o(3,"missing image size specifier"),z},m=function(w,P,E){let R=P;if(R<8||R>32767||w[0]!==2||w[1]!==2||w[2]&128)return new Uint8Array(w);R!==(w[2]<<8|w[3])&&o(3,"wrong scanline width");let O=new Uint8Array(4*P*E);O.length||o(4,"unable to allocate buffer space");let C=0,z=0,V=4*R,j=new Uint8Array(4),ee=new Uint8Array(V),q=E;for(;q>0&&z<w.byteLength;){z+4>w.byteLength&&o(1),j[0]=w[z++],j[1]=w[z++],j[2]=w[z++],j[3]=w[z++],(j[0]!=2||j[1]!=2||(j[2]<<8|j[3])!=R)&&o(3,"bad rgbe scanline format");let X=0,Q;for(;X<V&&z<w.byteLength;){Q=w[z++];let te=Q>128;if(te&&(Q-=128),(Q===0||X+Q>V)&&o(3,"bad scanline data"),te){let ie=w[z++];for(let D=0;D<Q;D++)ee[X++]=ie}else ee.set(w.subarray(z,z+Q),X),X+=Q,z+=Q}let Z=R;for(let te=0;te<Z;te++){let ie=0;O[C]=ee[te+ie],ie+=R,O[C+1]=ee[te+ie],ie+=R,O[C+2]=ee[te+ie],ie+=R,O[C+3]=ee[te+ie],C+=4}q--}return O},y=function(w,P,E,R){let O=w[P+3],C=Math.pow(2,O-128)/255;E[R+0]=w[P+0]*C,E[R+1]=w[P+1]*C,E[R+2]=w[P+2]*C,E[R+3]=1},p=function(w,P,E,R){let O=w[P+3],C=Math.pow(2,O-128)/255;E[R+0]=ks.toHalfFloat(Math.min(w[P+0]*C,65504)),E[R+1]=ks.toHalfFloat(Math.min(w[P+1]*C,65504)),E[R+2]=ks.toHalfFloat(Math.min(w[P+2]*C,65504)),E[R+3]=ks.toHalfFloat(1)},d=new Uint8Array(e);d.pos=0;let A=f(d),x=A.width,v=A.height,g=m(d.subarray(d.pos),x,v),T,S,F;switch(this.type){case Mr:F=g.length/4;let w=new Float32Array(F*4);for(let E=0;E<F;E++)y(g,E*4,w,E*4);T=w,S=Mr;break;case zs:F=g.length/4;let P=new Uint16Array(F*4);for(let E=0;E<F;E++)p(g,E*4,P,E*4);T=P,S=zs;break;default:throw new Error("THREE.RGBELoader: Unsupported type: "+this.type)}return{width:x,height:v,data:T,header:A.string,gamma:A.gamma,exposure:A.exposure,type:S}}setDataType(e){return this.type=e,this}load(e,t,i,n){function s(o,r){switch(o.type){case Mr:case zs:"colorSpace"in o?o.colorSpace="srgb-linear":o.encoding=3e3,o.minFilter=pc,o.magFilter=pc,o.generateMipmaps=!1,o.flipY=!0;break}t&&t(o,r)}return super.load(e,s,i,n)}};import{Loader as Sm,FileLoader as Em,Matrix3 as Li,Vector2 as Se,Vector3 as Hs,ShapeUtils as Mm,Box2 as Pm,Shape as Fm,Path as Pr,BufferGeometry as Lm,Float32BufferAttribute as Fr,ShapePath as fi}from"three";var _m="srgb",mc=(()=>{class l extends Sm{constructor(t){super(t),this.defaultDPI=90,this.defaultUnit="px"}load(t,i,n,s){let o=this,r=new Em(o.manager);r.setPath(o.path),r.setRequestHeader(o.requestHeader),r.setWithCredentials(o.withCredentials),r.load(t,function(a){try{i(o.parse(a))}catch(h){s?s(h):console.error(h),o.manager.itemError(t)}},n,s)}parse(t){let i=this;function n(N,_){if(N.nodeType!==1)return;let M=T(N),b=!1,H=null;switch(N.nodeName){case"svg":_=p(N,_);break;case"style":o(N);break;case"g":_=p(N,_);break;case"path":_=p(N,_),N.hasAttribute("d")&&(H=s(N));break;case"rect":_=p(N,_),H=h(N);break;case"polygon":_=p(N,_),H=u(N);break;case"polyline":_=p(N,_),H=c(N);break;case"circle":_=p(N,_),H=f(N);break;case"ellipse":_=p(N,_),H=m(N);break;case"line":_=p(N,_),H=y(N);break;case"defs":b=!0;break;case"use":_=p(N,_);let W=(N.getAttributeNS("http://www.w3.org/1999/xlink","href")||"").substring(1),ne=N.viewportElement.getElementById(W);ne?n(ne,_):console.warn("SVGLoader: 'use node' references non-existent node id: "+W);break}H&&(_.fill!==void 0&&_.fill!=="none"&&H.color.setStyle(_.fill,_m),F(H,te),C.push(H),H.userData={node:N,style:_});let Y=N.childNodes;for(let B=0;B<Y.length;B++){let W=Y[B];b&&W.nodeName!=="style"&&W.nodeName!=="defs"||n(W,_)}M&&(V.pop(),V.length>0?te.copy(V[V.length-1]):te.identity())}function s(N){let _=new fi,M=new Se,b=new Se,H=new Se,Y=!0,B=!1,W=N.getAttribute("d");if(W===""||W==="none")return null;let ne=W.match(/[a-df-z][^a-df-z]*/gi);for(let se=0,G=ne.length;se<G;se++){let K=ne[se],oe=K.charAt(0),re=K.slice(1).trim();Y===!0&&(B=!0,Y=!1);let U;switch(oe){case"M":U=A(re);for(let L=0,ae=U.length;L<ae;L+=2)M.x=U[L+0],M.y=U[L+1],b.x=M.x,b.y=M.y,L===0?_.moveTo(M.x,M.y):_.lineTo(M.x,M.y),L===0&&H.copy(M);break;case"H":U=A(re);for(let L=0,ae=U.length;L<ae;L++)M.x=U[L],b.x=M.x,b.y=M.y,_.lineTo(M.x,M.y),L===0&&B===!0&&H.copy(M);break;case"V":U=A(re);for(let L=0,ae=U.length;L<ae;L++)M.y=U[L],b.x=M.x,b.y=M.y,_.lineTo(M.x,M.y),L===0&&B===!0&&H.copy(M);break;case"L":U=A(re);for(let L=0,ae=U.length;L<ae;L+=2)M.x=U[L+0],M.y=U[L+1],b.x=M.x,b.y=M.y,_.lineTo(M.x,M.y),L===0&&B===!0&&H.copy(M);break;case"C":U=A(re);for(let L=0,ae=U.length;L<ae;L+=6)_.bezierCurveTo(U[L+0],U[L+1],U[L+2],U[L+3],U[L+4],U[L+5]),b.x=U[L+2],b.y=U[L+3],M.x=U[L+4],M.y=U[L+5],L===0&&B===!0&&H.copy(M);break;case"S":U=A(re);for(let L=0,ae=U.length;L<ae;L+=4)_.bezierCurveTo(d(M.x,b.x),d(M.y,b.y),U[L+0],U[L+1],U[L+2],U[L+3]),b.x=U[L+0],b.y=U[L+1],M.x=U[L+2],M.y=U[L+3],L===0&&B===!0&&H.copy(M);break;case"Q":U=A(re);for(let L=0,ae=U.length;L<ae;L+=4)_.quadraticCurveTo(U[L+0],U[L+1],U[L+2],U[L+3]),b.x=U[L+0],b.y=U[L+1],M.x=U[L+2],M.y=U[L+3],L===0&&B===!0&&H.copy(M);break;case"T":U=A(re);for(let L=0,ae=U.length;L<ae;L+=2){let pe=d(M.x,b.x),De=d(M.y,b.y);_.quadraticCurveTo(pe,De,U[L+0],U[L+1]),b.x=pe,b.y=De,M.x=U[L+0],M.y=U[L+1],L===0&&B===!0&&H.copy(M)}break;case"A":U=A(re,[3,4],7);for(let L=0,ae=U.length;L<ae;L+=7){if(U[L+5]==M.x&&U[L+6]==M.y)continue;let pe=M.clone();M.x=U[L+5],M.y=U[L+6],b.x=M.x,b.y=M.y,r(_,U[L],U[L+1],U[L+2],U[L+3],U[L+4],pe,M),L===0&&B===!0&&H.copy(M)}break;case"m":U=A(re);for(let L=0,ae=U.length;L<ae;L+=2)M.x+=U[L+0],M.y+=U[L+1],b.x=M.x,b.y=M.y,L===0?_.moveTo(M.x,M.y):_.lineTo(M.x,M.y),L===0&&H.copy(M);break;case"h":U=A(re);for(let L=0,ae=U.length;L<ae;L++)M.x+=U[L],b.x=M.x,b.y=M.y,_.lineTo(M.x,M.y),L===0&&B===!0&&H.copy(M);break;case"v":U=A(re);for(let L=0,ae=U.length;L<ae;L++)M.y+=U[L],b.x=M.x,b.y=M.y,_.lineTo(M.x,M.y),L===0&&B===!0&&H.copy(M);break;case"l":U=A(re);for(let L=0,ae=U.length;L<ae;L+=2)M.x+=U[L+0],M.y+=U[L+1],b.x=M.x,b.y=M.y,_.lineTo(M.x,M.y),L===0&&B===!0&&H.copy(M);break;case"c":U=A(re);for(let L=0,ae=U.length;L<ae;L+=6)_.bezierCurveTo(M.x+U[L+0],M.y+U[L+1],M.x+U[L+2],M.y+U[L+3],M.x+U[L+4],M.y+U[L+5]),b.x=M.x+U[L+2],b.y=M.y+U[L+3],M.x+=U[L+4],M.y+=U[L+5],L===0&&B===!0&&H.copy(M);break;case"s":U=A(re);for(let L=0,ae=U.length;L<ae;L+=4)_.bezierCurveTo(d(M.x,b.x),d(M.y,b.y),M.x+U[L+0],M.y+U[L+1],M.x+U[L+2],M.y+U[L+3]),b.x=M.x+U[L+0],b.y=M.y+U[L+1],M.x+=U[L+2],M.y+=U[L+3],L===0&&B===!0&&H.copy(M);break;case"q":U=A(re);for(let L=0,ae=U.length;L<ae;L+=4)_.quadraticCurveTo(M.x+U[L+0],M.y+U[L+1],M.x+U[L+2],M.y+U[L+3]),b.x=M.x+U[L+0],b.y=M.y+U[L+1],M.x+=U[L+2],M.y+=U[L+3],L===0&&B===!0&&H.copy(M);break;case"t":U=A(re);for(let L=0,ae=U.length;L<ae;L+=2){let pe=d(M.x,b.x),De=d(M.y,b.y);_.quadraticCurveTo(pe,De,M.x+U[L+0],M.y+U[L+1]),b.x=pe,b.y=De,M.x=M.x+U[L+0],M.y=M.y+U[L+1],L===0&&B===!0&&H.copy(M)}break;case"a":U=A(re,[3,4],7);for(let L=0,ae=U.length;L<ae;L+=7){if(U[L+5]==0&&U[L+6]==0)continue;let pe=M.clone();M.x+=U[L+5],M.y+=U[L+6],b.x=M.x,b.y=M.y,r(_,U[L],U[L+1],U[L+2],U[L+3],U[L+4],pe,M),L===0&&B===!0&&H.copy(M)}break;case"Z":case"z":_.currentPath.autoClose=!0,_.currentPath.curves.length>0&&(M.copy(H),_.currentPath.currentPoint.copy(M),Y=!0);break;default:console.warn(K)}B=!1}return _}function o(N){if(!(!N.sheet||!N.sheet.cssRules||!N.sheet.cssRules.length))for(let _=0;_<N.sheet.cssRules.length;_++){let M=N.sheet.cssRules[_];if(M.type!==1)continue;let b=M.selectorText.split(/,/gm).filter(Boolean).map(H=>H.trim());for(let H=0;H<b.length;H++){let Y=Object.fromEntries(Object.entries(M.style).filter(([,B])=>B!==""));z[b[H]]=Object.assign(z[b[H]]||{},Y)}}}function r(N,_,M,b,H,Y,B,W){if(_==0||M==0){N.lineTo(W.x,W.y);return}b=b*Math.PI/180,_=Math.abs(_),M=Math.abs(M);let ne=(B.x-W.x)/2,se=(B.y-W.y)/2,G=Math.cos(b)*ne+Math.sin(b)*se,K=-Math.sin(b)*ne+Math.cos(b)*se,oe=_*_,re=M*M,U=G*G,L=K*K,ae=U/oe+L/re;if(ae>1){let $e=Math.sqrt(ae);_=$e*_,M=$e*M,oe=_*_,re=M*M}let pe=oe*L+re*U,De=(oe*re-pe)/pe,Oe=Math.sqrt(Math.max(0,De));H===Y&&(Oe=-Oe);let Le=Oe*_*K/M,We=-Oe*M*G/_,lt=Math.cos(b)*Le-Math.sin(b)*We+(B.x+W.x)/2,gt=Math.sin(b)*Le+Math.cos(b)*We+(B.y+W.y)/2,tt=a(1,0,(G-Le)/_,(K-We)/M),ct=a((G-Le)/_,(K-We)/M,(-G-Le)/_,(-K-We)/M)%(Math.PI*2);N.currentPath.absellipse(lt,gt,_,M,tt,tt+ct,Y===0,b)}function a(N,_,M,b){let H=N*M+_*b,Y=Math.sqrt(N*N+_*_)*Math.sqrt(M*M+b*b),B=Math.acos(Math.max(-1,Math.min(1,H/Y)));return N*b-_*M<0&&(B=-B),B}function h(N){let _=g(N.getAttribute("x")||0),M=g(N.getAttribute("y")||0),b=g(N.getAttribute("rx")||N.getAttribute("ry")||0),H=g(N.getAttribute("ry")||N.getAttribute("rx")||0),Y=g(N.getAttribute("width")),B=g(N.getAttribute("height")),W=1-.551915024494,ne=new fi;return ne.moveTo(_+b,M),ne.lineTo(_+Y-b,M),(b!==0||H!==0)&&ne.bezierCurveTo(_+Y-b*W,M,_+Y,M+H*W,_+Y,M+H),ne.lineTo(_+Y,M+B-H),(b!==0||H!==0)&&ne.bezierCurveTo(_+Y,M+B-H*W,_+Y-b*W,M+B,_+Y-b,M+B),ne.lineTo(_+b,M+B),(b!==0||H!==0)&&ne.bezierCurveTo(_+b*W,M+B,_,M+B-H*W,_,M+B-H),ne.lineTo(_,M+H),(b!==0||H!==0)&&ne.bezierCurveTo(_,M+H*W,_+b*W,M,_+b,M),ne}function u(N){function _(Y,B,W){let ne=g(B),se=g(W);H===0?b.moveTo(ne,se):b.lineTo(ne,se),H++}let M=/([+-]?\d*\.?\d+(?:e[+-]?\d+)?)(?:,|\s)([+-]?\d*\.?\d+(?:e[+-]?\d+)?)/g,b=new fi,H=0;return N.getAttribute("points").replace(M,_),b.currentPath.autoClose=!0,b}function c(N){function _(Y,B,W){let ne=g(B),se=g(W);H===0?b.moveTo(ne,se):b.lineTo(ne,se),H++}let M=/([+-]?\d*\.?\d+(?:e[+-]?\d+)?)(?:,|\s)([+-]?\d*\.?\d+(?:e[+-]?\d+)?)/g,b=new fi,H=0;return N.getAttribute("points").replace(M,_),b.currentPath.autoClose=!1,b}function f(N){let _=g(N.getAttribute("cx")||0),M=g(N.getAttribute("cy")||0),b=g(N.getAttribute("r")||0),H=new Pr;H.absarc(_,M,b,0,Math.PI*2);let Y=new fi;return Y.subPaths.push(H),Y}function m(N){let _=g(N.getAttribute("cx")||0),M=g(N.getAttribute("cy")||0),b=g(N.getAttribute("rx")||0),H=g(N.getAttribute("ry")||0),Y=new Pr;Y.absellipse(_,M,b,H,0,Math.PI*2);let B=new fi;return B.subPaths.push(Y),B}function y(N){let _=g(N.getAttribute("x1")||0),M=g(N.getAttribute("y1")||0),b=g(N.getAttribute("x2")||0),H=g(N.getAttribute("y2")||0),Y=new fi;return Y.moveTo(_,M),Y.lineTo(b,H),Y.currentPath.autoClose=!1,Y}function p(N,_){_=Object.assign({},_);let M={};if(N.hasAttribute("class")){let B=N.getAttribute("class").split(/\s/).filter(Boolean).map(W=>W.trim());for(let W=0;W<B.length;W++)M=Object.assign(M,z["."+B[W]])}N.hasAttribute("id")&&(M=Object.assign(M,z["#"+N.getAttribute("id")]));function b(B,W,ne){ne===void 0&&(ne=function(G){return G.startsWith("url")&&console.warn("SVGLoader: url access in attributes is not implemented."),G}),N.hasAttribute(B)&&(_[W]=ne(N.getAttribute(B))),M[B]&&(_[W]=ne(M[B])),N.style&&N.style[B]!==""&&(_[W]=ne(N.style[B]))}function H(B){return Math.max(0,Math.min(1,g(B)))}function Y(B){return Math.max(0,g(B))}return b("fill","fill"),b("fill-opacity","fillOpacity",H),b("fill-rule","fillRule"),b("opacity","opacity",H),b("stroke","stroke"),b("stroke-opacity","strokeOpacity",H),b("stroke-width","strokeWidth",Y),b("stroke-linejoin","strokeLineJoin"),b("stroke-linecap","strokeLineCap"),b("stroke-miterlimit","strokeMiterLimit",Y),b("visibility","visibility"),_}function d(N,_){return N-(_-N)}function A(N,_,M){if(typeof N!="string")throw new TypeError("Invalid input: "+typeof N);let b={SEPARATOR:/[ \t\r\n\,.\-+]/,WHITESPACE:/[ \t\r\n]/,DIGIT:/[\d]/,SIGN:/[-+]/,POINT:/\./,COMMA:/,/,EXP:/e/i,FLAGS:/[01]/},H=0,Y=1,B=2,W=3,ne=H,se=!0,G="",K="",oe=[];function re(pe,De,Oe){let Le=new SyntaxError('Unexpected character "'+pe+'" at index '+De+".");throw Le.partial=Oe,Le}function U(){G!==""&&(K===""?oe.push(Number(G)):oe.push(Number(G)*Math.pow(10,Number(K)))),G="",K=""}let L,ae=N.length;for(let pe=0;pe<ae;pe++){if(L=N[pe],Array.isArray(_)&&_.includes(oe.length%M)&&b.FLAGS.test(L)){ne=Y,G=L,U();continue}if(ne===H){if(b.WHITESPACE.test(L))continue;if(b.DIGIT.test(L)||b.SIGN.test(L)){ne=Y,G=L;continue}if(b.POINT.test(L)){ne=B,G=L;continue}b.COMMA.test(L)&&(se&&re(L,pe,oe),se=!0)}if(ne===Y){if(b.DIGIT.test(L)){G+=L;continue}if(b.POINT.test(L)){G+=L,ne=B;continue}if(b.EXP.test(L)){ne=W;continue}b.SIGN.test(L)&&G.length===1&&b.SIGN.test(G[0])&&re(L,pe,oe)}if(ne===B){if(b.DIGIT.test(L)){G+=L;continue}if(b.EXP.test(L)){ne=W;continue}b.POINT.test(L)&&G[G.length-1]==="."&&re(L,pe,oe)}if(ne===W){if(b.DIGIT.test(L)){K+=L;continue}if(b.SIGN.test(L)){if(K===""){K+=L;continue}K.length===1&&b.SIGN.test(K)&&re(L,pe,oe)}}b.WHITESPACE.test(L)?(U(),ne=H,se=!1):b.COMMA.test(L)?(U(),ne=H,se=!0):b.SIGN.test(L)?(U(),ne=Y,G=L):b.POINT.test(L)?(U(),ne=B,G=L):re(L,pe,oe)}return U(),oe}let x=["mm","cm","in","pt","pc","px"],v={mm:{mm:1,cm:.1,in:1/25.4,pt:72/25.4,pc:6/25.4,px:-1},cm:{mm:10,cm:1,in:1/2.54,pt:72/2.54,pc:6/2.54,px:-1},in:{mm:25.4,cm:2.54,in:1,pt:72,pc:6,px:-1},pt:{mm:25.4/72,cm:2.54/72,in:1/72,pt:1,pc:6/72,px:-1},pc:{mm:25.4/6,cm:2.54/6,in:1/6,pt:72/6,pc:1,px:-1},px:{px:1}};function g(N){let _="px";if(typeof N=="string"||N instanceof String)for(let b=0,H=x.length;b<H;b++){let Y=x[b];if(N.endsWith(Y)){_=Y,N=N.substring(0,N.length-Y.length);break}}let M;return _==="px"&&i.defaultUnit!=="px"?M=v.in[i.defaultUnit]/i.defaultDPI:(M=v[_][i.defaultUnit],M<0&&(M=v[_].in*i.defaultDPI)),M*parseFloat(N)}function T(N){if(!(N.hasAttribute("transform")||N.nodeName==="use"&&(N.hasAttribute("x")||N.hasAttribute("y"))))return null;let _=S(N);return V.length>0&&_.premultiply(V[V.length-1]),te.copy(_),V.push(_),_}function S(N){let _=new Li,M=j;if(N.nodeName==="use"&&(N.hasAttribute("x")||N.hasAttribute("y"))){let b=g(N.getAttribute("x")),H=g(N.getAttribute("y"));_.translate(b,H)}if(N.hasAttribute("transform")){let b=N.getAttribute("transform").split(")");for(let H=b.length-1;H>=0;H--){let Y=b[H].trim();if(Y==="")continue;let B=Y.indexOf("("),W=Y.length;if(B>0&&B<W){let ne=Y.slice(0,B),se=A(Y.slice(B+1));switch(M.identity(),ne){case"translate":if(se.length>=1){let G=se[0],K=0;se.length>=2&&(K=se[1]),M.translate(G,K)}break;case"rotate":if(se.length>=1){let G=0,K=0,oe=0;G=se[0]*Math.PI/180,se.length>=3&&(K=se[1],oe=se[2]),ee.makeTranslation(-K,-oe),q.makeRotation(G),X.multiplyMatrices(q,ee),ee.makeTranslation(K,oe),M.multiplyMatrices(ee,X)}break;case"scale":if(se.length>=1){let G=se[0],K=G;se.length>=2&&(K=se[1]),M.scale(G,K)}break;case"skewX":se.length===1&&M.set(1,Math.tan(se[0]*Math.PI/180),0,0,1,0,0,0,1);break;case"skewY":se.length===1&&M.set(1,0,0,Math.tan(se[0]*Math.PI/180),1,0,0,0,1);break;case"matrix":se.length===6&&M.set(se[0],se[2],se[4],se[1],se[3],se[5],0,0,1);break}}_.premultiply(M)}}return _}function F(N,_){function M(B){Z.set(B.x,B.y,1).applyMatrix3(_),B.set(Z.x,Z.y)}function b(B){let W=B.xRadius,ne=B.yRadius,se=Math.cos(B.aRotation),G=Math.sin(B.aRotation),K=new Hs(W*se,W*G,0),oe=new Hs(-ne*G,ne*se,0),re=K.applyMatrix3(_),U=oe.applyMatrix3(_),L=j.set(re.x,U.x,0,re.y,U.y,0,0,0,1),ae=ee.copy(L).invert(),Oe=q.copy(ae).transpose().multiply(ae).elements,Le=O(Oe[0],Oe[1],Oe[4]),We=Math.sqrt(Le.rt1),lt=Math.sqrt(Le.rt2);if(B.xRadius=1/We,B.yRadius=1/lt,B.aRotation=Math.atan2(Le.sn,Le.cs),!((B.aEndAngle-B.aStartAngle)%(2*Math.PI)<Number.EPSILON)){let tt=ee.set(We,0,0,0,lt,0,0,0,1),ct=q.set(Le.cs,Le.sn,0,-Le.sn,Le.cs,0,0,0,1),$e=tt.multiply(ct).multiply(L),vt=pi=>{let{x:mi,y:Qt}=new Hs(Math.cos(pi),Math.sin(pi),0).applyMatrix3($e);return Math.atan2(Qt,mi)};B.aStartAngle=vt(B.aStartAngle),B.aEndAngle=vt(B.aEndAngle),w(_)&&(B.aClockwise=!B.aClockwise)}}function H(B){let W=E(_),ne=R(_);B.xRadius*=W,B.yRadius*=ne;let se=W>Number.EPSILON?Math.atan2(_.elements[1],_.elements[0]):Math.atan2(-_.elements[3],_.elements[4]);B.aRotation+=se,w(_)&&(B.aStartAngle*=-1,B.aEndAngle*=-1,B.aClockwise=!B.aClockwise)}let Y=N.subPaths;for(let B=0,W=Y.length;B<W;B++){let se=Y[B].curves;for(let G=0;G<se.length;G++){let K=se[G];K.isLineCurve?(M(K.v1),M(K.v2)):K.isCubicBezierCurve?(M(K.v0),M(K.v1),M(K.v2),M(K.v3)):K.isQuadraticBezierCurve?(M(K.v0),M(K.v1),M(K.v2)):K.isEllipseCurve&&(Q.set(K.aX,K.aY),M(Q),K.aX=Q.x,K.aY=Q.y,P(_)?b(K):H(K))}}}function w(N){let _=N.elements;return _[0]*_[4]-_[1]*_[3]<0}function P(N){let _=N.elements,M=_[0]*_[3]+_[1]*_[4];if(M===0)return!1;let b=E(N),H=R(N);return Math.abs(M/(b*H))>Number.EPSILON}function E(N){let _=N.elements;return Math.sqrt(_[0]*_[0]+_[1]*_[1])}function R(N){let _=N.elements;return Math.sqrt(_[3]*_[3]+_[4]*_[4])}function O(N,_,M){let b,H,Y,B,W,ne=N+M,se=N-M,G=Math.sqrt(se*se+4*_*_);return ne>0?(b=.5*(ne+G),W=1/b,H=N*W*M-_*W*_):ne<0?H=.5*(ne-G):(b=.5*G,H=-.5*G),se>0?Y=se+G:Y=se-G,Math.abs(Y)>2*Math.abs(_)?(W=-2*_/Y,B=1/Math.sqrt(1+W*W),Y=W*B):Math.abs(_)===0?(Y=1,B=0):(W=-.5*Y/_,Y=1/Math.sqrt(1+W*W),B=W*Y),se>0&&(W=Y,Y=-B,B=W),{rt1:b,rt2:H,cs:Y,sn:B}}let C=[],z={},V=[],j=new Li,ee=new Li,q=new Li,X=new Li,Q=new Se,Z=new Hs,te=new Li,ie=new DOMParser().parseFromString(t,"image/svg+xml");return n(ie.documentElement,{fill:"#000",fillOpacity:1,strokeOpacity:1,strokeWidth:1,strokeLineJoin:"miter",strokeLineCap:"butt",strokeMiterLimit:4}),{paths:C,xml:ie.documentElement}}static createShapes(t){let n={ORIGIN:0,DESTINATION:1,BETWEEN:2,LEFT:3,RIGHT:4,BEHIND:5,BEYOND:6},s={loc:n.ORIGIN,t:0};function o(d,A,x,v){let g=d.x,T=A.x,S=x.x,F=v.x,w=d.y,P=A.y,E=x.y,R=v.y,O=(F-S)*(w-E)-(R-E)*(g-S),C=(T-g)*(w-E)-(P-w)*(g-S),z=(R-E)*(T-g)-(F-S)*(P-w),V=O/z,j=C/z;if(z===0&&O!==0||V<=0||V>=1||j<0||j>1)return null;if(O===0&&z===0){for(let ee=0;ee<2;ee++)if(r(ee===0?x:v,d,A),s.loc==n.ORIGIN){let q=ee===0?x:v;return{x:q.x,y:q.y,t:s.t}}else if(s.loc==n.BETWEEN){let q=+(g+s.t*(T-g)).toPrecision(10),X=+(w+s.t*(P-w)).toPrecision(10);return{x:q,y:X,t:s.t}}return null}else{for(let X=0;X<2;X++)if(r(X===0?x:v,d,A),s.loc==n.ORIGIN){let Q=X===0?x:v;return{x:Q.x,y:Q.y,t:s.t}}let ee=+(g+V*(T-g)).toPrecision(10),q=+(w+V*(P-w)).toPrecision(10);return{x:ee,y:q,t:V}}}function r(d,A,x){let v=x.x-A.x,g=x.y-A.y,T=d.x-A.x,S=d.y-A.y,F=v*S-T*g;if(d.x===A.x&&d.y===A.y){s.loc=n.ORIGIN,s.t=0;return}if(d.x===x.x&&d.y===x.y){s.loc=n.DESTINATION,s.t=1;return}if(F<-Number.EPSILON){s.loc=n.LEFT;return}if(F>Number.EPSILON){s.loc=n.RIGHT;return}if(v*T<0||g*S<0){s.loc=n.BEHIND;return}if(Math.sqrt(v*v+g*g)<Math.sqrt(T*T+S*S)){s.loc=n.BEYOND;return}let w;v!==0?w=T/v:w=S/g,s.loc=n.BETWEEN,s.t=w}function a(d,A){let x=[],v=[];for(let g=1;g<d.length;g++){let T=d[g-1],S=d[g];for(let F=1;F<A.length;F++){let w=A[F-1],P=A[F],E=o(T,S,w,P);E!==null&&x.find(R=>R.t<=E.t+Number.EPSILON&&R.t>=E.t-Number.EPSILON)===void 0&&(x.push(E),v.push(new Se(E.x,E.y)))}}return v}function h(d,A,x){let v=new Se;A.getCenter(v);let g=[];return x.forEach(T=>{T.boundingBox.containsPoint(v)&&a(d,T.points).forEach(F=>{g.push({identifier:T.identifier,isCW:T.isCW,point:F})})}),g.sort((T,S)=>T.point.x-S.point.x),g}function u(d,A,x,v,g){(g==null||g==="")&&(g="nonzero");let T=new Se;d.boundingBox.getCenter(T);let S=[new Se(x,T.y),new Se(v,T.y)],F=h(S,d.boundingBox,A);F.sort((C,z)=>C.point.x-z.point.x);let w=[],P=[];F.forEach(C=>{C.identifier===d.identifier?w.push(C):P.push(C)});let E=w[0].point.x,R=[],O=0;for(;O<P.length&&P[O].point.x<E;)R.length>0&&R[R.length-1]===P[O].identifier?R.pop():R.push(P[O].identifier),O++;if(R.push(d.identifier),g==="evenodd"){let C=R.length%2===0,z=R[R.length-2];return{identifier:d.identifier,isHole:C,for:z}}else if(g==="nonzero"){let C=!0,z=null,V=null;for(let j=0;j<R.length;j++){let ee=R[j];C?(V=A[ee].isCW,C=!1,z=ee):V!==A[ee].isCW&&(V=A[ee].isCW,C=!0)}return{identifier:d.identifier,isHole:C,for:z}}else console.warn('fill-rule: "'+g+'" is currently not implemented.')}let c=999999999,f=-999999999,m=t.subPaths.map(d=>{let A=d.getPoints(),x=-999999999,v=999999999,g=-999999999,T=999999999;for(let S=0;S<A.length;S++){let F=A[S];F.y>x&&(x=F.y),F.y<v&&(v=F.y),F.x>g&&(g=F.x),F.x<T&&(T=F.x)}return f<=g&&(f=g+1),c>=T&&(c=T-1),{curves:d.curves,points:A,isCW:Mm.isClockWise(A),identifier:-1,boundingBox:new Pm(new Se(T,v),new Se(g,x))}});m=m.filter(d=>d.points.length>1);for(let d=0;d<m.length;d++)m[d].identifier=d;let y=m.map(d=>u(d,m,c,f,t.userData?t.userData.style.fillRule:void 0)),p=[];return m.forEach(d=>{if(!y[d.identifier].isHole){let x=new Fm;x.curves=d.curves,y.filter(g=>g.isHole&&g.for===d.identifier).forEach(g=>{let T=m[g.identifier],S=new Pr;S.curves=T.curves,x.holes.push(S)}),p.push(x)}}),p}static getStrokeStyle(t,i,n,s,o){return t=t!==void 0?t:1,i=i!==void 0?i:"#000",n=n!==void 0?n:"miter",s=s!==void 0?s:"butt",o=o!==void 0?o:4,{strokeColor:i,strokeWidth:t,strokeLineJoin:n,strokeLineCap:s,strokeMiterLimit:o}}static pointsToStroke(t,i,n,s){let o=[],r=[],a=[];if(l.pointsToStrokeWithBuffers(t,i,n,s,o,r,a)===0)return null;let h=new Lm;return h.setAttribute("position",new Fr(o,3)),h.setAttribute("normal",new Fr(r,3)),h.setAttribute("uv",new Fr(a,2)),h}static pointsToStrokeWithBuffers(t,i,n,s,o,r,a,h){let u=new Se,c=new Se,f=new Se,m=new Se,y=new Se,p=new Se,d=new Se,A=new Se,x=new Se,v=new Se,g=new Se,T=new Se,S=new Se,F=new Se,w=new Se,P=new Se,E=new Se;n=n!==void 0?n:12,s=s!==void 0?s:.001,h=h!==void 0?h:0,t=se(t);let R=t.length;if(R<2)return 0;let O=t[0].equals(t[R-1]),C,z=t[0],V,j=i.strokeWidth/2,ee=1/(R-1),q=0,X,Q,Z,te,ie=!1,D=0,N=h*3,_=h*2;M(t[0],t[1],u).multiplyScalar(j),A.copy(t[0]).sub(u),x.copy(t[0]).add(u),v.copy(A),g.copy(x);for(let G=1;G<R;G++){C=t[G],G===R-1?O?V=t[1]:V=void 0:V=t[G+1];let K=u;if(M(z,C,K),f.copy(K).multiplyScalar(j),T.copy(C).sub(f),S.copy(C).add(f),X=q+ee,Q=!1,V!==void 0){M(C,V,c),f.copy(c).multiplyScalar(j),F.copy(C).sub(f),w.copy(C).add(f),Z=!0,f.subVectors(V,z),K.dot(f)<0&&(Z=!1),G===1&&(ie=Z),f.subVectors(V,C),f.normalize();let oe=Math.abs(K.dot(f));if(oe>Number.EPSILON){let re=j/oe;f.multiplyScalar(-re),m.subVectors(C,z),y.copy(m).setLength(re).add(f),P.copy(y).negate();let U=y.length(),L=m.length();m.divideScalar(L),p.subVectors(V,C);let ae=p.length();switch(p.divideScalar(ae),m.dot(P)<L&&p.dot(P)<ae&&(Q=!0),E.copy(y).add(C),P.add(C),te=!1,Q?Z?(w.copy(P),S.copy(P)):(F.copy(P),T.copy(P)):Y(),i.strokeLineJoin){case"bevel":B(Z,Q,X);break;case"round":W(Z,Q),Z?H(C,T,F,X,0):H(C,w,S,X,1);break;default:let pe=j*i.strokeMiterLimit/U;if(pe<1)if(i.strokeLineJoin!=="miter-clip"){B(Z,Q,X);break}else W(Z,Q),Z?(p.subVectors(E,T).multiplyScalar(pe).add(T),d.subVectors(E,F).multiplyScalar(pe).add(F),b(T,X,0),b(p,X,0),b(C,X,.5),b(C,X,.5),b(p,X,0),b(d,X,0),b(C,X,.5),b(d,X,0),b(F,X,0)):(p.subVectors(E,S).multiplyScalar(pe).add(S),d.subVectors(E,w).multiplyScalar(pe).add(w),b(S,X,1),b(p,X,1),b(C,X,.5),b(C,X,.5),b(p,X,1),b(d,X,1),b(C,X,.5),b(d,X,1),b(w,X,1));else Q?(Z?(b(x,q,1),b(A,q,0),b(E,X,0),b(x,q,1),b(E,X,0),b(P,X,1)):(b(x,q,1),b(A,q,0),b(E,X,1),b(A,q,0),b(P,X,0),b(E,X,1)),Z?F.copy(E):w.copy(E)):Z?(b(T,X,0),b(E,X,0),b(C,X,.5),b(C,X,.5),b(E,X,0),b(F,X,0)):(b(S,X,1),b(E,X,1),b(C,X,.5),b(C,X,.5),b(E,X,1),b(w,X,1)),te=!0;break}}else Y()}else Y();!O&&G===R-1&&ne(t[0],v,g,Z,!0,q),q=X,z=C,A.copy(F),x.copy(w)}if(!O)ne(C,T,S,Z,!1,X);else if(Q&&o){let G=E,K=P;ie!==Z&&(G=P,K=E),Z?(te||ie)&&(K.toArray(o,0),K.toArray(o,9),te&&G.toArray(o,3)):(te||!ie)&&(K.toArray(o,3),K.toArray(o,9),te&&G.toArray(o,0))}return D;function M(G,K,oe){return oe.subVectors(K,G),oe.set(-oe.y,oe.x).normalize()}function b(G,K,oe){o&&(o[N]=G.x,o[N+1]=G.y,o[N+2]=0,r&&(r[N]=0,r[N+1]=0,r[N+2]=1),N+=3,a&&(a[_]=K,a[_+1]=oe,_+=2)),D+=3}function H(G,K,oe,re,U){u.copy(K).sub(G).normalize(),c.copy(oe).sub(G).normalize();let L=Math.PI,ae=u.dot(c);Math.abs(ae)<1&&(L=Math.abs(Math.acos(ae))),L/=n,f.copy(K);for(let pe=0,De=n-1;pe<De;pe++)m.copy(f).rotateAround(G,L),b(f,re,U),b(m,re,U),b(G,re,.5),f.copy(m);b(m,re,U),b(oe,re,U),b(G,re,.5)}function Y(){b(x,q,1),b(A,q,0),b(T,X,0),b(x,q,1),b(T,X,0),b(S,X,1)}function B(G,K,oe){K?G?(b(x,q,1),b(A,q,0),b(T,X,0),b(x,q,1),b(T,X,0),b(P,X,1),b(T,oe,0),b(F,oe,0),b(P,oe,.5)):(b(x,q,1),b(A,q,0),b(S,X,1),b(A,q,0),b(P,X,0),b(S,X,1),b(S,oe,1),b(P,oe,0),b(w,oe,1)):G?(b(T,oe,0),b(F,oe,0),b(C,oe,.5)):(b(S,oe,1),b(w,oe,0),b(C,oe,.5))}function W(G,K){K&&(G?(b(x,q,1),b(A,q,0),b(T,X,0),b(x,q,1),b(T,X,0),b(P,X,1),b(T,q,0),b(C,X,.5),b(P,X,1),b(C,X,.5),b(F,q,0),b(P,X,1)):(b(x,q,1),b(A,q,0),b(S,X,1),b(A,q,0),b(P,X,0),b(S,X,1),b(S,q,1),b(P,X,0),b(C,X,.5),b(C,X,.5),b(P,X,0),b(w,q,1)))}function ne(G,K,oe,re,U,L){switch(i.strokeLineCap){case"round":U?H(G,oe,K,L,.5):H(G,K,oe,L,.5);break;case"square":if(U)u.subVectors(K,G),c.set(u.y,-u.x),f.addVectors(u,c).add(G),m.subVectors(c,u).add(G),re?(f.toArray(o,3),m.toArray(o,0),m.toArray(o,9)):(f.toArray(o,3),a[7]===1?m.toArray(o,9):f.toArray(o,9),m.toArray(o,0));else{u.subVectors(oe,G),c.set(u.y,-u.x),f.addVectors(u,c).add(G),m.subVectors(c,u).add(G);let ae=o.length;re?(f.toArray(o,ae-3),m.toArray(o,ae-6),m.toArray(o,ae-12)):(m.toArray(o,ae-6),f.toArray(o,ae-3),m.toArray(o,ae-12))}break}}function se(G){let K=!1;for(let re=1,U=G.length-1;re<U;re++)if(G[re].distanceTo(G[re+1])<s){K=!0;break}if(!K)return G;let oe=[];oe.push(G[0]);for(let re=1,U=G.length-1;re<U;re++)G[re].distanceTo(G[re+1])>=s&&oe.push(G[re]);return oe.push(G[G.length-1]),oe}}}return l})();import{Loader as Rm,FileLoader as Cm,Group as Im,BufferGeometry as gc,Float32BufferAttribute as _i,LineBasicMaterial as Lr,Material as vc,PointsMaterial as Vs,MeshPhongMaterial as Dm,LineSegments as xc,Points as _r,Mesh as yc,Vector3 as dn}from"three";var Om=/^[og]\s*(.+)?/,Nm=/^mtllib /,Um=/^usemtl /,Bm=/^usemap /,Ac=new dn,Rr=new dn,wc=new dn,bc=new dn,at=new dn;function zm(){let l={objects:[],object:{},vertices:[],normals:[],colors:[],uvs:[],materials:{},materialLibraries:[],startObject:function(e,t){if(this.object&&this.object.fromDeclaration===!1){this.object.name=e,this.object.fromDeclaration=t!==!1;return}let i=this.object&&typeof this.object.currentMaterial=="function"?this.object.currentMaterial():void 0;if(this.object&&typeof this.object._finalize=="function"&&this.object._finalize(!0),this.object={name:e||"",fromDeclaration:t!==!1,geometry:{vertices:[],normals:[],colors:[],uvs:[],hasUVIndices:!1},materials:[],smooth:!0,startMaterial:function(n,s){let o=this._finalize(!1);o&&(o.inherited||o.groupCount<=0)&&this.materials.splice(o.index,1);let r={index:this.materials.length,name:n||"",mtllib:Array.isArray(s)&&s.length>0?s[s.length-1]:"",smooth:o!==void 0?o.smooth:this.smooth,groupStart:o!==void 0?o.groupEnd:0,groupEnd:-1,groupCount:-1,inherited:!1,clone:function(a){let h={index:typeof a=="number"?a:this.index,name:this.name,mtllib:this.mtllib,smooth:this.smooth,groupStart:0,groupEnd:-1,groupCount:-1,inherited:!1};return h.clone=this.clone.bind(h),h}};return this.materials.push(r),r},currentMaterial:function(){if(this.materials.length>0)return this.materials[this.materials.length-1]},_finalize:function(n){let s=this.currentMaterial();if(s&&s.groupEnd===-1&&(s.groupEnd=this.geometry.vertices.length/3,s.groupCount=s.groupEnd-s.groupStart,s.inherited=!1),n&&this.materials.length>1)for(let o=this.materials.length-1;o>=0;o--)this.materials[o].groupCount<=0&&this.materials.splice(o,1);return n&&this.materials.length===0&&this.materials.push({name:"",smooth:this.smooth}),s}},i&&i.name&&typeof i.clone=="function"){let n=i.clone(0);n.inherited=!0,this.object.materials.push(n)}this.objects.push(this.object)},finalize:function(){this.object&&typeof this.object._finalize=="function"&&this.object._finalize(!0)},parseVertexIndex:function(e,t){let i=parseInt(e,10);return(i>=0?i-1:i+t/3)*3},parseNormalIndex:function(e,t){let i=parseInt(e,10);return(i>=0?i-1:i+t/3)*3},parseUVIndex:function(e,t){let i=parseInt(e,10);return(i>=0?i-1:i+t/2)*2},addVertex:function(e,t,i){let n=this.vertices,s=this.object.geometry.vertices;s.push(n[e+0],n[e+1],n[e+2]),s.push(n[t+0],n[t+1],n[t+2]),s.push(n[i+0],n[i+1],n[i+2])},addVertexPoint:function(e){let t=this.vertices;this.object.geometry.vertices.push(t[e+0],t[e+1],t[e+2])},addVertexLine:function(e){let t=this.vertices;this.object.geometry.vertices.push(t[e+0],t[e+1],t[e+2])},addNormal:function(e,t,i){let n=this.normals,s=this.object.geometry.normals;s.push(n[e+0],n[e+1],n[e+2]),s.push(n[t+0],n[t+1],n[t+2]),s.push(n[i+0],n[i+1],n[i+2])},addFaceNormal:function(e,t,i){let n=this.vertices,s=this.object.geometry.normals;Ac.fromArray(n,e),Rr.fromArray(n,t),wc.fromArray(n,i),at.subVectors(wc,Rr),bc.subVectors(Ac,Rr),at.cross(bc),at.normalize(),s.push(at.x,at.y,at.z),s.push(at.x,at.y,at.z),s.push(at.x,at.y,at.z)},addColor:function(e,t,i){let n=this.colors,s=this.object.geometry.colors;n[e]!==void 0&&s.push(n[e+0],n[e+1],n[e+2]),n[t]!==void 0&&s.push(n[t+0],n[t+1],n[t+2]),n[i]!==void 0&&s.push(n[i+0],n[i+1],n[i+2])},addUV:function(e,t,i){let n=this.uvs,s=this.object.geometry.uvs;s.push(n[e+0],n[e+1]),s.push(n[t+0],n[t+1]),s.push(n[i+0],n[i+1])},addDefaultUV:function(){let e=this.object.geometry.uvs;e.push(0,0),e.push(0,0),e.push(0,0)},addUVLine:function(e){let t=this.uvs;this.object.geometry.uvs.push(t[e+0],t[e+1])},addFace:function(e,t,i,n,s,o,r,a,h){let u=this.vertices.length,c=this.parseVertexIndex(e,u),f=this.parseVertexIndex(t,u),m=this.parseVertexIndex(i,u);if(this.addVertex(c,f,m),this.addColor(c,f,m),r!==void 0&&r!==""){let y=this.normals.length;c=this.parseNormalIndex(r,y),f=this.parseNormalIndex(a,y),m=this.parseNormalIndex(h,y),this.addNormal(c,f,m)}else this.addFaceNormal(c,f,m);if(n!==void 0&&n!==""){let y=this.uvs.length;c=this.parseUVIndex(n,y),f=this.parseUVIndex(s,y),m=this.parseUVIndex(o,y),this.addUV(c,f,m),this.object.geometry.hasUVIndices=!0}else this.addDefaultUV()},addPointGeometry:function(e){this.object.geometry.type="Points";let t=this.vertices.length;for(let i=0,n=e.length;i<n;i++){let s=this.parseVertexIndex(e[i],t);this.addVertexPoint(s),this.addColor(s)}},addLineGeometry:function(e,t){this.object.geometry.type="Line";let i=this.vertices.length,n=this.uvs.length;for(let s=0,o=e.length;s<o;s++)this.addVertexLine(this.parseVertexIndex(e[s],i));for(let s=0,o=t.length;s<o;s++)this.addUVLine(this.parseUVIndex(t[s],n))}};return l.startObject("",!1),l}var js=class extends Rm{constructor(e){super(e),this.materials=null}load(e,t,i,n){let s=this,o=new Cm(this.manager);o.setPath(this.path),o.setRequestHeader(this.requestHeader),o.setWithCredentials(this.withCredentials),o.load(e,function(r){try{t(s.parse(r))}catch(a){n?n(a):console.error(a),s.manager.itemError(e)}},i,n)}setMaterials(e){return this.materials=e,this}parse(e){let t=new zm;e.indexOf(`\r
`)!==-1&&(e=e.replace(/\r\n/g,`
`)),e.indexOf(`\\
`)!==-1&&(e=e.replace(/\\\n/g,""));let i=e.split(`
`),n="",s="",o=0,r=[],a=typeof"".trimLeft=="function";for(let c=0,f=i.length;c<f;c++)if(n=i[c],n=a?n.trimLeft():n.trim(),o=n.length,o!==0&&(s=n.charAt(0),s!=="#"))if(s==="v"){let m=n.split(/\s+/);switch(m[0]){case"v":t.vertices.push(parseFloat(m[1]),parseFloat(m[2]),parseFloat(m[3])),m.length>=7?t.colors.push(parseFloat(m[4]),parseFloat(m[5]),parseFloat(m[6])):t.colors.push(void 0,void 0,void 0);break;case"vn":t.normals.push(parseFloat(m[1]),parseFloat(m[2]),parseFloat(m[3]));break;case"vt":t.uvs.push(parseFloat(m[1]),parseFloat(m[2]));break}}else if(s==="f"){let y=n.substr(1).trim().split(/\s+/),p=[];for(let A=0,x=y.length;A<x;A++){let v=y[A];if(v.length>0){let g=v.split("/");p.push(g)}}let d=p[0];for(let A=1,x=p.length-1;A<x;A++){let v=p[A],g=p[A+1];t.addFace(d[0],v[0],g[0],d[1],v[1],g[1],d[2],v[2],g[2])}}else if(s==="l"){let m=n.substring(1).trim().split(" "),y=[],p=[];if(n.indexOf("/")===-1)y=m;else for(let d=0,A=m.length;d<A;d++){let x=m[d].split("/");x[0]!==""&&y.push(x[0]),x[1]!==""&&p.push(x[1])}t.addLineGeometry(y,p)}else if(s==="p"){let y=n.substr(1).trim().split(" ");t.addPointGeometry(y)}else if((r=Om.exec(n))!==null){let m=(" "+r[0].substr(1).trim()).substr(1);t.startObject(m)}else if(Um.test(n))t.object.startMaterial(n.substring(7).trim(),t.materialLibraries);else if(Nm.test(n))t.materialLibraries.push(n.substring(7).trim());else if(Bm.test(n))console.warn('THREE.OBJLoader: Rendering identifier "usemap" not supported. Textures must be defined in MTL files.');else if(s==="s"){if(r=n.split(" "),r.length>1){let y=r[1].trim().toLowerCase();t.object.smooth=y!=="0"&&y!=="off"}else t.object.smooth=!0;let m=t.object.currentMaterial();m&&(m.smooth=t.object.smooth)}else{if(n==="\0")continue;console.warn('THREE.OBJLoader: Unexpected line: "'+n+'"')}t.finalize();let h=new Im;if(h.materialLibraries=[].concat(t.materialLibraries),!(t.objects.length===1&&t.objects[0].geometry.vertices.length===0)===!0)for(let c=0,f=t.objects.length;c<f;c++){let m=t.objects[c],y=m.geometry,p=m.materials,d=y.type==="Line",A=y.type==="Points",x=!1;if(y.vertices.length===0)continue;let v=new gc;v.setAttribute("position",new _i(y.vertices,3)),y.normals.length>0&&v.setAttribute("normal",new _i(y.normals,3)),y.colors.length>0&&(x=!0,v.setAttribute("color",new _i(y.colors,3))),y.hasUVIndices===!0&&v.setAttribute("uv",new _i(y.uvs,2));let g=[];for(let S=0,F=p.length;S<F;S++){let w=p[S],P=w.name+"_"+w.smooth+"_"+x,E=t.materials[P];if(this.materials!==null){if(E=this.materials.create(w.name),d&&E&&!(E instanceof Lr)){let R=new Lr;vc.prototype.copy.call(R,E),R.color.copy(E.color),E=R}else if(A&&E&&!(E instanceof Vs)){let R=new Vs({size:10,sizeAttenuation:!1});vc.prototype.copy.call(R,E),R.color.copy(E.color),R.map=E.map,E=R}}E===void 0&&(d?E=new Lr:A?E=new Vs({size:1,sizeAttenuation:!1}):E=new Dm,E.name=w.name,E.flatShading=!w.smooth,E.vertexColors=x,t.materials[P]=E),g.push(E)}let T;if(g.length>1){for(let S=0,F=p.length;S<F;S++){let w=p[S];v.addGroup(w.groupStart,w.groupCount,S)}d?T=new xc(v,g):A?T=new _r(v,g):T=new yc(v,g)}else d?T=new xc(v,g[0]):A?T=new _r(v,g[0]):T=new yc(v,g[0]);T.name=m.name,h.add(T)}else if(t.vertices.length>0){let c=new Vs({size:1,sizeAttenuation:!1}),f=new gc;f.setAttribute("position",new _i(t.vertices,3)),t.colors.length>0&&t.colors[0]!==void 0&&(f.setAttribute("color",new _i(t.colors,3)),c.vertexColors=!0);let m=new _r(f,c);h.add(m)}return h}};import{InstancedBufferGeometry as km,Float32BufferAttribute as Tc,InstancedInterleavedBuffer as Sc,InterleavedBufferAttribute as Gs,WireframeGeometry as Xm,Box3 as Mc,Sphere as Hm,Vector3 as Vm}from"three";var Ec=new Mc,Ys=new Vm,Gt=class extends km{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry";let e=[-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],t=[-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],i=[0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5];this.setIndex(i),this.setAttribute("position",new Tc(e,3)),this.setAttribute("uv",new Tc(t,2))}applyMatrix4(e){let t=this.attributes.instanceStart,i=this.attributes.instanceEnd;return t!==void 0&&(t.applyMatrix4(e),i.applyMatrix4(e),t.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(e){let t;e instanceof Float32Array?t=e:Array.isArray(e)&&(t=new Float32Array(e));let i=new Sc(t,6,1);return this.setAttribute("instanceStart",new Gs(i,3,0)),this.setAttribute("instanceEnd",new Gs(i,3,3)),this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(e,t=3){let i;e instanceof Float32Array?i=e:Array.isArray(e)&&(i=new Float32Array(e));let n=new Sc(i,t*2,1);return this.setAttribute("instanceColorStart",new Gs(n,t,0)),this.setAttribute("instanceColorEnd",new Gs(n,t,t)),this}fromWireframeGeometry(e){return this.setPositions(e.attributes.position.array),this}fromEdgesGeometry(e){return this.setPositions(e.attributes.position.array),this}fromMesh(e){return this.fromWireframeGeometry(new Xm(e.geometry)),this}fromLineSegments(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Mc);let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;e!==void 0&&t!==void 0&&(this.boundingBox.setFromBufferAttribute(e),Ec.setFromBufferAttribute(t),this.boundingBox.union(Ec))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Hm),this.boundingBox===null&&this.computeBoundingBox();let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;if(e!==void 0&&t!==void 0){let i=this.boundingSphere.center;this.boundingBox.getCenter(i);let n=0;for(let s=0,o=e.count;s<o;s++)Ys.fromBufferAttribute(e,s),n=Math.max(n,i.distanceToSquared(Ys)),Ys.fromBufferAttribute(t,s),n=Math.max(n,i.distanceToSquared(Ys));this.boundingSphere.radius=Math.sqrt(n),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}applyMatrix(e){return console.warn("THREE.LineSegmentsGeometry: applyMatrix() has been renamed to applyMatrix4()."),this.applyMatrix4(e)}};var Ri=class extends Gt{constructor(){super(),this.isLineGeometry=!0,this.type="LineGeometry"}setPositions(e){let t=e.length-3,i=new Float32Array(2*t);for(let n=0;n<t;n+=3)i[2*n]=e[n],i[2*n+1]=e[n+1],i[2*n+2]=e[n+2],i[2*n+3]=e[n+3],i[2*n+4]=e[n+4],i[2*n+5]=e[n+5];return super.setPositions(i),this}setColors(e,t=3){let i=e.length-t,n=new Float32Array(2*i);if(t===3)for(let s=0;s<i;s+=t)n[2*s]=e[s],n[2*s+1]=e[s+1],n[2*s+2]=e[s+2],n[2*s+3]=e[s+3],n[2*s+4]=e[s+4],n[2*s+5]=e[s+5];else for(let s=0;s<i;s+=t)n[2*s]=e[s],n[2*s+1]=e[s+1],n[2*s+2]=e[s+2],n[2*s+3]=e[s+3],n[2*s+4]=e[s+4],n[2*s+5]=e[s+5],n[2*s+6]=e[s+6],n[2*s+7]=e[s+7];return super.setColors(n,t),this}fromLine(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}};import{ShaderMaterial as jm,UniformsUtils as Pc,UniformsLib as Fc,Vector2 as Gm}from"three";var Yt=class extends jm{constructor(e){super({type:"LineMaterial",uniforms:Pc.clone(Pc.merge([Fc.common,Fc.fog,{worldUnits:{value:1},linewidth:{value:1},resolution:{value:new Gm(1,1)},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}}])),vertexShader:`
				#include <common>
				#include <fog_pars_vertex>
				#include <logdepthbuf_pars_vertex>
				#include <clipping_planes_pars_vertex>

				uniform float linewidth;
				uniform vec2 resolution;

				attribute vec3 instanceStart;
				attribute vec3 instanceEnd;

				#ifdef USE_COLOR
					#ifdef USE_LINE_COLOR_ALPHA
						varying vec4 vLineColor;
						attribute vec4 instanceColorStart;
						attribute vec4 instanceColorEnd;
					#else
						varying vec3 vLineColor;
						attribute vec3 instanceColorStart;
						attribute vec3 instanceColorEnd;
					#endif
				#endif

				#ifdef WORLD_UNITS

					varying vec4 worldPos;
					varying vec3 worldStart;
					varying vec3 worldEnd;

					#ifdef USE_DASH

						varying vec2 vUv;

					#endif

				#else

					varying vec2 vUv;

				#endif

				#ifdef USE_DASH

					uniform float dashScale;
					attribute float instanceDistanceStart;
					attribute float instanceDistanceEnd;
					varying float vLineDistance;

				#endif

				void trimSegment( const in vec4 start, inout vec4 end ) {

					// trim end segment so it terminates between the camera plane and the near plane

					// conservative estimate of the near plane
					float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
					float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column
					float nearEstimate = - 0.5 * b / a;

					float alpha = ( nearEstimate - start.z ) / ( end.z - start.z );

					end.xyz = mix( start.xyz, end.xyz, alpha );

				}

				void main() {

					#ifdef USE_COLOR

						vLineColor = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

					#endif

					#ifdef USE_DASH

						vLineDistance = ( position.y < 0.5 ) ? dashScale * instanceDistanceStart : dashScale * instanceDistanceEnd;
						vUv = uv;

					#endif

					float aspect = resolution.x / resolution.y;

					// camera space
					vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
					vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

					#ifdef WORLD_UNITS

						worldStart = start.xyz;
						worldEnd = end.xyz;

					#else

						vUv = uv;

					#endif

					// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
					// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
					// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
					// perhaps there is a more elegant solution -- WestLangley

					bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

					if ( perspective ) {

						if ( start.z < 0.0 && end.z >= 0.0 ) {

							trimSegment( start, end );

						} else if ( end.z < 0.0 && start.z >= 0.0 ) {

							trimSegment( end, start );

						}

					}

					// clip space
					vec4 clipStart = projectionMatrix * start;
					vec4 clipEnd = projectionMatrix * end;

					// ndc space
					vec3 ndcStart = clipStart.xyz / clipStart.w;
					vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

					// direction
					vec2 dir = ndcEnd.xy - ndcStart.xy;

					// account for clip-space aspect ratio
					dir.x *= aspect;
					dir = normalize( dir );

					#ifdef WORLD_UNITS

						// get the offset direction as perpendicular to the view vector
						vec3 worldDir = normalize( end.xyz - start.xyz );
						vec3 offset;
						if ( position.y < 0.5 ) {

							offset = normalize( cross( start.xyz, worldDir ) );

						} else {

							offset = normalize( cross( end.xyz, worldDir ) );

						}

						// sign flip
						if ( position.x < 0.0 ) offset *= - 1.0;

						float forwardOffset = dot( worldDir, vec3( 0.0, 0.0, 1.0 ) );

						// don't extend the line if we're rendering dashes because we
						// won't be rendering the endcaps
						#ifndef USE_DASH

							// extend the line bounds to encompass  endcaps
							start.xyz += - worldDir * linewidth * 0.5;
							end.xyz += worldDir * linewidth * 0.5;

							// shift the position of the quad so it hugs the forward edge of the line
							offset.xy -= dir * forwardOffset;
							offset.z += 0.5;

						#endif

						// endcaps
						if ( position.y > 1.0 || position.y < 0.0 ) {

							offset.xy += dir * 2.0 * forwardOffset;

						}

						// adjust for linewidth
						offset *= linewidth * 0.5;

						// set the world position
						worldPos = ( position.y < 0.5 ) ? start : end;
						worldPos.xyz += offset;

						// project the worldpos
						vec4 clip = projectionMatrix * worldPos;

						// shift the depth of the projected points so the line
						// segments overlap neatly
						vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;
						clip.z = clipPose.z * clip.w;

					#else

						vec2 offset = vec2( dir.y, - dir.x );
						// undo aspect ratio adjustment
						dir.x /= aspect;
						offset.x /= aspect;

						// sign flip
						if ( position.x < 0.0 ) offset *= - 1.0;

						// endcaps
						if ( position.y < 0.0 ) {

							offset += - dir;

						} else if ( position.y > 1.0 ) {

							offset += dir;

						}

						// adjust for linewidth
						offset *= linewidth;

						// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
						offset /= resolution.y;

						// select end
						vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

						// back to clip space
						offset *= clip.w;

						clip.xy += offset;

					#endif

					gl_Position = clip;

					vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

					#include <logdepthbuf_vertex>
					#include <clipping_planes_vertex>
					#include <fog_vertex>

				}
			`,fragmentShader:`
				uniform vec3 diffuse;
				uniform float opacity;
				uniform float linewidth;

				#ifdef USE_DASH

					uniform float dashOffset;
					uniform float dashSize;
					uniform float gapSize;

				#endif

				varying float vLineDistance;

				#ifdef WORLD_UNITS

					varying vec4 worldPos;
					varying vec3 worldStart;
					varying vec3 worldEnd;

					#ifdef USE_DASH

						varying vec2 vUv;

					#endif

				#else

					varying vec2 vUv;

				#endif

				#include <common>
				#include <fog_pars_fragment>
				#include <logdepthbuf_pars_fragment>
				#include <clipping_planes_pars_fragment>

				#ifdef USE_COLOR
					#ifdef USE_LINE_COLOR_ALPHA
						varying vec4 vLineColor;
					#else
						varying vec3 vLineColor;
					#endif
				#endif

				vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

					float mua;
					float mub;

					vec3 p13 = p1 - p3;
					vec3 p43 = p4 - p3;

					vec3 p21 = p2 - p1;

					float d1343 = dot( p13, p43 );
					float d4321 = dot( p43, p21 );
					float d1321 = dot( p13, p21 );
					float d4343 = dot( p43, p43 );
					float d2121 = dot( p21, p21 );

					float denom = d2121 * d4343 - d4321 * d4321;

					float numer = d1343 * d4321 - d1321 * d4343;

					mua = numer / denom;
					mua = clamp( mua, 0.0, 1.0 );
					mub = ( d1343 + d4321 * ( mua ) ) / d4343;
					mub = clamp( mub, 0.0, 1.0 );

					return vec2( mua, mub );

				}

				void main() {

					#include <clipping_planes_fragment>

					#ifdef USE_DASH

						if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

						if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

					#endif

					float alpha = opacity;

					#ifdef WORLD_UNITS

						// Find the closest points on the view ray and the line segment
						vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
						vec3 lineDir = worldEnd - worldStart;
						vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

						vec3 p1 = worldStart + lineDir * params.x;
						vec3 p2 = rayEnd * params.y;
						vec3 delta = p1 - p2;
						float len = length( delta );
						float norm = len / linewidth;

						#ifndef USE_DASH

							#ifdef USE_ALPHA_TO_COVERAGE

								float dnorm = fwidth( norm );
								alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

							#else

								if ( norm > 0.5 ) {

									discard;

								}

							#endif

						#endif

					#else

						#ifdef USE_ALPHA_TO_COVERAGE

							// artifacts appear on some hardware if a derivative is taken within a conditional
							float a = vUv.x;
							float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
							float len2 = a * a + b * b;
							float dlen = fwidth( len2 );

							if ( abs( vUv.y ) > 1.0 ) {

								alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

							}

						#else

							if ( abs( vUv.y ) > 1.0 ) {

								float a = vUv.x;
								float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
								float len2 = a * a + b * b;

								if ( len2 > 1.0 ) discard;

							}

						#endif

					#endif

					vec4 diffuseColor = vec4( diffuse, alpha );
					#ifdef USE_COLOR
						#ifdef USE_LINE_COLOR_ALPHA
							diffuseColor *= vLineColor;
						#else
							diffuseColor.rgb *= vLineColor;
						#endif
					#endif

					#include <logdepthbuf_fragment>

					gl_FragColor = diffuseColor;

					#include <tonemapping_fragment>
					#include <${Ke>=154?"colorspace_fragment":"encodings_fragment"}>
					#include <fog_fragment>
					#include <premultiplied_alpha_fragment>

				}
			`,clipping:!0}),this.isLineMaterial=!0,this.onBeforeCompile=function(){this.transparent?this.defines.USE_LINE_COLOR_ALPHA="1":delete this.defines.USE_LINE_COLOR_ALPHA},Object.defineProperties(this,{color:{enumerable:!0,get:function(){return this.uniforms.diffuse.value},set:function(t){this.uniforms.diffuse.value=t}},worldUnits:{enumerable:!0,get:function(){return"WORLD_UNITS"in this.defines},set:function(t){t===!0?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}},linewidth:{enumerable:!0,get:function(){return this.uniforms.linewidth.value},set:function(t){this.uniforms.linewidth.value=t}},dashed:{enumerable:!0,get:function(){return"USE_DASH"in this.defines},set(t){!!t!="USE_DASH"in this.defines&&(this.needsUpdate=!0),t===!0?this.defines.USE_DASH="":delete this.defines.USE_DASH}},dashScale:{enumerable:!0,get:function(){return this.uniforms.dashScale.value},set:function(t){this.uniforms.dashScale.value=t}},dashSize:{enumerable:!0,get:function(){return this.uniforms.dashSize.value},set:function(t){this.uniforms.dashSize.value=t}},dashOffset:{enumerable:!0,get:function(){return this.uniforms.dashOffset.value},set:function(t){this.uniforms.dashOffset.value=t}},gapSize:{enumerable:!0,get:function(){return this.uniforms.gapSize.value},set:function(t){this.uniforms.gapSize.value=t}},opacity:{enumerable:!0,get:function(){return this.uniforms.opacity.value},set:function(t){this.uniforms.opacity.value=t}},resolution:{enumerable:!0,get:function(){return this.uniforms.resolution.value},set:function(t){this.uniforms.resolution.value.copy(t)}},alphaToCoverage:{enumerable:!0,get:function(){return"USE_ALPHA_TO_COVERAGE"in this.defines},set:function(t){!!t!="USE_ALPHA_TO_COVERAGE"in this.defines&&(this.needsUpdate=!0),t===!0?(this.defines.USE_ALPHA_TO_COVERAGE="",this.extensions.derivatives=!0):(delete this.defines.USE_ALPHA_TO_COVERAGE,this.extensions.derivatives=!1)}}}),this.setValues(e)}};import{Mesh as Ym,InstancedInterleavedBuffer as Wm,InterleavedBufferAttribute as Lc,Vector4 as pn,Vector3 as Wt,Box3 as Qm,Sphere as Km,MathUtils as qm,Matrix4 as Zm,Line3 as Jm}from"three";var Cr=new pn,_c=new Wt,Rc=new Wt,Xe=new pn,He=new pn,Mt=new pn,Ir=new Wt,Dr=new Zm,Ve=new Jm,Cc=new Wt,Ws=new Qm,Qs=new Km,Pt=new pn,Ft,di;function Ic(l,e,t){return Pt.set(0,0,-e,1).applyMatrix4(l.projectionMatrix),Pt.multiplyScalar(1/Pt.w),Pt.x=di/t.width,Pt.y=di/t.height,Pt.applyMatrix4(l.projectionMatrixInverse),Pt.multiplyScalar(1/Pt.w),Math.abs(Math.max(Pt.x,Pt.y))}function $m(l,e){let t=l.matrixWorld,i=l.geometry,n=i.attributes.instanceStart,s=i.attributes.instanceEnd,o=Math.min(i.instanceCount,n.count);for(let r=0,a=o;r<a;r++){Ve.start.fromBufferAttribute(n,r),Ve.end.fromBufferAttribute(s,r),Ve.applyMatrix4(t);let h=new Wt,u=new Wt;Ft.distanceSqToSegment(Ve.start,Ve.end,u,h),u.distanceTo(h)<di*.5&&e.push({point:u,pointOnLine:h,distance:Ft.origin.distanceTo(u),object:l,face:null,faceIndex:r,uv:null,[Ui]:null})}}function e1(l,e,t){let i=e.projectionMatrix,s=l.material.resolution,o=l.matrixWorld,r=l.geometry,a=r.attributes.instanceStart,h=r.attributes.instanceEnd,u=Math.min(r.instanceCount,a.count),c=-e.near;Ft.at(1,Mt),Mt.w=1,Mt.applyMatrix4(e.matrixWorldInverse),Mt.applyMatrix4(i),Mt.multiplyScalar(1/Mt.w),Mt.x*=s.x/2,Mt.y*=s.y/2,Mt.z=0,Ir.copy(Mt),Dr.multiplyMatrices(e.matrixWorldInverse,o);for(let f=0,m=u;f<m;f++){if(Xe.fromBufferAttribute(a,f),He.fromBufferAttribute(h,f),Xe.w=1,He.w=1,Xe.applyMatrix4(Dr),He.applyMatrix4(Dr),Xe.z>c&&He.z>c)continue;if(Xe.z>c){let v=Xe.z-He.z,g=(Xe.z-c)/v;Xe.lerp(He,g)}else if(He.z>c){let v=He.z-Xe.z,g=(He.z-c)/v;He.lerp(Xe,g)}Xe.applyMatrix4(i),He.applyMatrix4(i),Xe.multiplyScalar(1/Xe.w),He.multiplyScalar(1/He.w),Xe.x*=s.x/2,Xe.y*=s.y/2,He.x*=s.x/2,He.y*=s.y/2,Ve.start.copy(Xe),Ve.start.z=0,Ve.end.copy(He),Ve.end.z=0;let p=Ve.closestPointToPointParameter(Ir,!0);Ve.at(p,Cc);let d=qm.lerp(Xe.z,He.z,p),A=d>=-1&&d<=1,x=Ir.distanceTo(Cc)<di*.5;if(A&&x){Ve.start.fromBufferAttribute(a,f),Ve.end.fromBufferAttribute(h,f),Ve.start.applyMatrix4(o),Ve.end.applyMatrix4(o);let v=new Wt,g=new Wt;Ft.distanceSqToSegment(Ve.start,Ve.end,g,v),t.push({point:g,pointOnLine:v,distance:Ft.origin.distanceTo(g),object:l,face:null,faceIndex:f,uv:null,[Ui]:null})}}}var Ci=class extends Ym{constructor(e=new Gt,t=new Yt({color:Math.random()*16777215})){super(e,t),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let e=this.geometry,t=e.attributes.instanceStart,i=e.attributes.instanceEnd,n=new Float32Array(2*t.count);for(let o=0,r=0,a=t.count;o<a;o++,r+=2)_c.fromBufferAttribute(t,o),Rc.fromBufferAttribute(i,o),n[r]=r===0?0:n[r-1],n[r+1]=n[r]+_c.distanceTo(Rc);let s=new Wm(n,2,1);return e.setAttribute("instanceDistanceStart",new Lc(s,1,0)),e.setAttribute("instanceDistanceEnd",new Lc(s,1,1)),this}raycast(e,t){let i=this.material.worldUnits,n=e.camera;n===null&&!i&&console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.');let s=e.params.Line2!==void 0&&e.params.Line2.threshold||0;Ft=e.ray;let o=this.matrixWorld,r=this.geometry,a=this.material;di=a.linewidth+s,r.boundingSphere===null&&r.computeBoundingSphere(),Qs.copy(r.boundingSphere).applyMatrix4(o);let h;if(i)h=di*.5;else{let c=Math.max(n.near,Qs.distanceToPoint(Ft.origin));h=Ic(n,c,a.resolution)}if(Qs.radius+=h,Ft.intersectsSphere(Qs)===!1)return;r.boundingBox===null&&r.computeBoundingBox(),Ws.copy(r.boundingBox).applyMatrix4(o);let u;if(i)u=di*.5;else{let c=Math.max(n.near,Ws.distanceToPoint(Ft.origin));u=Ic(n,c,a.resolution)}Ws.expandByScalar(u),Ft.intersectsBox(Ws)!==!1&&(i?$m(this,t):e1(this,n,t))}onBeforeRender(e){let t=this.material.uniforms;t&&t.resolution&&(e.getViewport(Cr),this.material.uniforms.resolution.value.set(Cr.z,Cr.w))}};var Ks=class extends Ci{constructor(e=new Ri,t=new Yt({color:Math.random()*16777215})){super(e,t),this.isLine2=!0,this.type="Line2"}};export{xs as AfterimagePass,En as CSS2DObject,Mn as CSS2DRenderer,Pn as CSS3DObject,Fn as CSS3DRenderer,xi as Capsule,An as ConvexGeometry,bt as CopyShader,Ps as DecalGeometry,ss as DeviceOrientationControls,ts as DragControls,As as EffectComposer,Cs as FBXLoader,Gl as FXAAShader,ms as FilmPass,Kn as FirstPersonControls,ls as FlyControls,Os as FontLoader,Ts as GLTFLoader,bn as GPUComputationRenderer,Yl as GammaCorrectionShader,us as GlitchPass,Tn as Gyroscope,fs as HalftonePass,Vn as ImprovedNoise,Ma as Lensflare,ao as LensflareElement,Ks as Line2,Ri as LineGeometry,Yt as LineMaterial,Ci as LineSegments2,Gt as LineSegmentsGeometry,Wn as Lut,Bs as MTLLoader,as as MapControls,Un as MarchingCubes,Xn as MeshSurfaceSampler,Hi as OBB,js as OBJLoader,Gn as Octree,Wi as OrbitControls,gs as OutlinePass,Es as ParametricGeometry,is as PointerLockControls,Xs as RGBELoader,Wl as RGBShiftShader,va as Reflector,ba as Refractor,ws as RenderPass,da as RoomEnvironment,Ms as RoundedBoxGeometry,ps as SMAAPass,Us as STLLoader,mc as SVGLoader,oi as ShaderPass,Bn as SimplexNoise,Ba as SkeletonUtils,Ia as Sky,cn as TextGeometry,os as TrackballControls,Jn as TransformControls,xl as UnrealBloomPass,Ql as VignetteShader,Dn as Water,_n as mergeBufferAttributes,ia as mergeBufferGeometries,na as mergeVertices,sa as toCreasedNormals};
