var vh=Object.create;var qi=Object.defineProperty;var gh=Object.getOwnPropertyDescriptor;var yh=Object.getOwnPropertyNames;var xh=Object.getPrototypeOf,Rh=Object.prototype.hasOwnProperty;var Eh=(t,e,r)=>()=>{if(r)throw r[0];try{return t&&(e=t(t=0)),e}catch(n){throw r=[n],n}};var fr=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(r){throw e=0,r}};var Do=(t,e,r,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of yh(e))!Rh.call(t,o)&&o!==r&&qi(t,o,{get:()=>e[o],enumerable:!(n=gh(e,o))||n.enumerable});return t},$i=(t,e,r)=>(Do(t,e,"default"),r&&Do(r,e,"default")),Ki=(t,e,r)=>(r=t!=null?vh(xh(t)):{},Do(e||!t||!t.__esModule?qi(r,"default",{value:t,enumerable:!0}):r,t)),Ws=t=>Do(qi({},"__esModule",{value:!0}),t);var Bf=fr((vs,gs)=>{(function(t,e){typeof vs=="object"&&typeof gs<"u"?gs.exports=e():typeof define=="function"&&define.amd?define(e):t.Stats=e()})(vs,function(){var t=function(){function e(f){return o.appendChild(f.dom),f}function r(f){for(var m=0;m<o.children.length;m++)o.children[m].style.display=m===f?"block":"none";n=f}var n=0,o=document.createElement("div");o.style.cssText="position:fixed;top:0;left:0;cursor:pointer;opacity:0.9;z-index:10000",o.addEventListener("click",function(f){f.preventDefault(),r(++n%o.children.length)},!1);var i=(performance||Date).now(),a=i,s=0,l=e(new t.Panel("FPS","#0ff","#002")),c=e(new t.Panel("MS","#0f0","#020"));if(self.performance&&self.performance.memory)var u=e(new t.Panel("MB","#f08","#201"));return r(0),{REVISION:16,dom:o,addPanel:e,showPanel:r,begin:function(){i=(performance||Date).now()},end:function(){s++;var f=(performance||Date).now();if(c.update(f-i,200),f>a+1e3&&(l.update(1e3*s/(f-a),100),a=f,s=0,u)){var m=performance.memory;u.update(m.usedJSHeapSize/1048576,m.jsHeapSizeLimit/1048576)}return f},update:function(){i=this.end()},domElement:o,setMode:r}};return t.Panel=function(e,r,n){var o=1/0,i=0,a=Math.round,s=a(window.devicePixelRatio||1),l=80*s,c=48*s,u=3*s,f=2*s,m=3*s,d=15*s,g=74*s,h=30*s,p=document.createElement("canvas");p.width=l,p.height=c,p.style.cssText="width:80px;height:48px";var v=p.getContext("2d");return v.font="bold "+9*s+"px Helvetica,Arial,sans-serif",v.textBaseline="top",v.fillStyle=n,v.fillRect(0,0,l,c),v.fillStyle=r,v.fillText(e,u,f),v.fillRect(m,d,g,h),v.fillStyle=n,v.globalAlpha=.9,v.fillRect(m,d,g,h),{dom:p,update:function(y,x){o=Math.min(o,y),i=Math.max(i,y),v.fillStyle=n,v.globalAlpha=1,v.fillRect(0,0,l,d),v.fillStyle=r,v.fillText(a(y)+" "+e+" ("+a(o)+"-"+a(i)+")",u,f),v.drawImage(p,m+s,d,g-s,h,m,d,g-s,h),v.fillRect(m+g-s,d,s,h),v.fillStyle=n,v.globalAlpha=.9,v.fillRect(m+g-s,d,s,a((1-y/x)*h))}}},t})});var qf=fr(($M,Wf)=>{"use strict";var Iy="SECRET_DO_NOT_PASS_THIS_OR_YOU_WILL_BE_FIRED";Wf.exports=Iy});var Yf=fr((KM,Xf)=>{"use strict";var Oy=qf();function $f(){}function Kf(){}Kf.resetWarningCache=$f;Xf.exports=function(){function t(n,o,i,a,s,l){if(l!==Oy){var c=new Error("Calling PropTypes validators directly is not supported by the `prop-types` package. Use PropTypes.checkPropTypes() to call them. Read more at http://fb.me/use-check-prop-types");throw c.name="Invariant Violation",c}}t.isRequired=t;function e(){return t}var r={array:t,bigint:t,bool:t,func:t,number:t,object:t,string:t,symbol:t,any:t,arrayOf:e,element:t,elementType:t,instanceOf:e,node:t,objectOf:e,oneOf:e,oneOfType:e,shape:e,exact:e,checkPropTypes:Kf,resetWarningCache:$f};return r.PropTypes=r,r}});var Qf=fr((ZM,Zf)=>{Zf.exports=Yf()();var XM,YM});var Fn={};import*as vT from"react";var Bs=Eh(()=>{$i(Fn,vT)});var Nd=fr(jd=>{"use strict";var Bn=(Bs(),Ws(Fn));function cx(t,e){return t===e&&(t!==0||1/t===1/e)||t!==t&&e!==e}var lx=typeof Object.is=="function"?Object.is:cx,ux=Bn.useState,fx=Bn.useEffect,mx=Bn.useLayoutEffect,dx=Bn.useDebugValue;function hx(t,e){var r=e(),n=ux({inst:{value:r,getSnapshot:e}}),o=n[0].inst,i=n[1];return mx(function(){o.value=r,o.getSnapshot=e,zs(o)&&i({inst:o})},[t,r,e]),fx(function(){return zs(o)&&i({inst:o}),t(function(){zs(o)&&i({inst:o})})},[t]),dx(r),r}function zs(t){var e=t.getSnapshot;t=t.value;try{var r=e();return!lx(t,r)}catch{return!0}}function px(t,e){return e()}var vx=typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"?px:hx;jd.useSyncExternalStore=Bn.useSyncExternalStore!==void 0?Bn.useSyncExternalStore:vx});var Wd=fr((yT,Gd)=>{"use strict";Gd.exports=Nd()});var $d=fr(qd=>{"use strict";var Ui=(Bs(),Ws(Fn)),gx=Wd();function yx(t,e){return t===e&&(t!==0||1/t===1/e)||t!==t&&e!==e}var xx=typeof Object.is=="function"?Object.is:yx,Rx=gx.useSyncExternalStore,Ex=Ui.useRef,wx=Ui.useEffect,bx=Ui.useMemo,Sx=Ui.useDebugValue;qd.useSyncExternalStoreWithSelector=function(t,e,r,n,o){var i=Ex(null);if(i.current===null){var a={hasValue:!1,value:null};i.current=a}else a=i.current;i=bx(function(){function l(d){if(!c){if(c=!0,u=d,d=n(d),o!==void 0&&a.hasValue){var g=a.value;if(o(g,d))return f=g}return f=d}if(g=f,xx(u,d))return g;var h=n(d);return o!==void 0&&o(g,h)?(u=d,g):(u=d,f=h)}var c=!1,u,f,m=r===void 0?null:r;return[function(){return l(e())},m===null?void 0:function(){return l(m())}]},[e,r,n,o]);var s=Rx(t,i[0],i[1]);return wx(function(){a.hasValue=!0,a.value=s},[s]),Sx(s),s}});var Xd=fr((RT,Kd)=>{"use strict";Kd.exports=$d()});import*as He from"three";import{GLTFLoader as js}from"three/addons/loaders/GLTFLoader.js";import{forwardRef as Ni,useEffect as mh,useLayoutEffect as Fx,useMemo as zn,Children as dh,isValidElement as Bx}from"react";import{useThree as hh,useLoader as Ns}from"@react-three/fiber";function C(){return C=Object.assign?Object.assign.bind():function(t){for(var e=1;e<arguments.length;e++){var r=arguments[e];for(var n in r)({}).hasOwnProperty.call(r,n)&&(t[n]=r[n])}return t},C.apply(null,arguments)}import*as ee from"react";import*as $s from"react-dom";import{Vector3 as Io,DoubleSide as wh,OrthographicCamera as Ks,PerspectiveCamera as Xs,Vector2 as bh}from"three";import{useThree as Sh,useFrame as Mh}from"@react-three/fiber";var Nn=new Io,Yi=new Io,_h=new Io,qs=new bh;function Th(t,e,r){let n=Nn.setFromMatrixPosition(t.matrixWorld);n.project(e);let o=r.width/2,i=r.height/2;return[n.x*o+o,-(n.y*i)+i]}function Ph(t,e){let r=Nn.setFromMatrixPosition(t.matrixWorld),n=Yi.setFromMatrixPosition(e.matrixWorld),o=r.sub(n),i=e.getWorldDirection(_h);return o.angleTo(i)>Math.PI/2}function Ah(t,e,r,n){let o=Nn.setFromMatrixPosition(t.matrixWorld),i=o.clone();i.project(e),qs.set(i.x,i.y),r.setFromCamera(qs,e);let a=r.intersectObjects(n,!0);if(a.length){let s=a[0].distance;return o.distanceTo(r.ray.origin)<s}return!0}function Ch(t,e){if(e instanceof Ks)return e.zoom;if(e instanceof Xs){let r=Nn.setFromMatrixPosition(t.matrixWorld),n=Yi.setFromMatrixPosition(e.matrixWorld),o=e.fov*Math.PI/180,i=r.distanceTo(n);return 1/(2*Math.tan(o/2)*i)}else return 1}function Dh(t,e,r){if(e instanceof Xs||e instanceof Ks){let n=Nn.setFromMatrixPosition(t.matrixWorld),o=Yi.setFromMatrixPosition(e.matrixWorld),i=n.distanceTo(o),a=(r[1]-r[0])/(e.far-e.near),s=r[1]-a*e.far;return Math.round(a*i+s)}}var Xi=t=>Math.abs(t)<1e-10?0:t;function Ys(t,e,r=""){let n="matrix3d(";for(let o=0;o!==16;o++)n+=Xi(e[o]*t.elements[o])+(o!==15?",":")");return r+n}var Ih=(t=>e=>Ys(e,t))([1,-1,1,1,1,-1,1,1,1,-1,1,1,1,-1,1,1]),Oh=(t=>(e,r)=>Ys(e,t(r),"translate(-50%,-50%)"))(t=>[1/t,1/t,1/t,1,-1/t,-1/t,-1/t,-1,1/t,1/t,1/t,1,1,1,1,1]);function Lh(t){return t&&typeof t=="object"&&"current"in t}var Zs=ee.forwardRef(({children:t,eps:e=.001,style:r,className:n,prepend:o,center:i,fullscreen:a,portal:s,distanceFactor:l,sprite:c=!1,transform:u=!1,occlude:f,onOcclude:m,castShadow:d,receiveShadow:g,material:h,geometry:p,zIndexRange:v=[16777271,0],calculatePosition:y=Th,as:x="div",wrapperClass:w,pointerEvents:R="auto",...E},S)=>{let{gl:M,camera:T,scene:_,size:P,raycaster:I,events:O,viewport:H}=Sh(),[k]=ee.useState(()=>document.createElement(x)),Y=ee.useRef(),V=ee.useRef(null),ce=ee.useRef(0),me=ee.useRef([0,0]),X=ee.useRef(null),j=ee.useRef(null),U=s?.current||O.connected||M.domElement.parentNode,L=ee.useRef(null),ie=ee.useRef(!1),Re=ee.useMemo(()=>f&&f!=="blending"||Array.isArray(f)&&f.length&&Lh(f[0]),[f]);ee.useLayoutEffect(()=>{let ne=M.domElement;f&&f==="blending"?(ne.style.zIndex=`${Math.floor(v[0]/2)}`,ne.style.position="absolute",ne.style.pointerEvents="none"):(ne.style.zIndex=null,ne.style.position=null,ne.style.pointerEvents=null)},[f]),ee.useLayoutEffect(()=>{if(V.current){let ne=Y.current=$s.createRoot(k);if(_.updateMatrixWorld(),u)k.style.cssText="position:absolute;top:0;left:0;pointer-events:none;overflow:hidden;";else{let N=y(V.current,T,P);k.style.cssText=`position:absolute;top:0;left:0;transform:translate3d(${N[0]}px,${N[1]}px,0);transform-origin:0 0;`}return U&&(o?U.prepend(k):U.appendChild(k)),()=>{U&&U.removeChild(k),ne.unmount()}}},[U,u]),ee.useLayoutEffect(()=>{w&&(k.className=w)},[w]);let Se=ee.useMemo(()=>u?{position:"absolute",top:0,left:0,width:P.width,height:P.height,transformStyle:"preserve-3d",pointerEvents:"none"}:{position:"absolute",transform:i?"translate3d(-50%,-50%,0)":"none",...a&&{top:-P.height/2,left:-P.width/2,width:P.width,height:P.height},...r},[r,i,a,P,u]),Xe=ee.useMemo(()=>({position:"absolute",pointerEvents:R}),[R]);ee.useLayoutEffect(()=>{if(ie.current=!1,u){var ne;(ne=Y.current)==null||ne.render(ee.createElement("div",{ref:X,style:Se},ee.createElement("div",{ref:j,style:Xe},ee.createElement("div",{ref:S,className:n,style:r,children:t}))))}else{var N;(N=Y.current)==null||N.render(ee.createElement("div",{ref:S,style:Se,className:n,children:t}))}});let Ee=ee.useRef(!0);Mh(ne=>{if(V.current){T.updateMatrixWorld(),V.current.updateWorldMatrix(!0,!1);let N=u?me.current:y(V.current,T,P);if(u||Math.abs(ce.current-T.zoom)>e||Math.abs(me.current[0]-N[0])>e||Math.abs(me.current[1]-N[1])>e){let Ie=Ph(V.current,T),_e=!1;Re&&(Array.isArray(f)?_e=f.map(Ye=>Ye.current):f!=="blending"&&(_e=[_]));let ft=Ee.current;if(_e){let Ye=Ah(V.current,T,I,_e);Ee.current=Ye&&!Ie}else Ee.current=!Ie;ft!==Ee.current&&(m?m(!Ee.current):k.style.display=Ee.current?"block":"none");let Ot=Math.floor(v[0]/2),Dr=f?Re?[v[0],Ot]:[Ot-1,0]:v;if(k.style.zIndex=`${Dh(V.current,T,Dr)}`,u){let[Ye,Yt]=[P.width/2,P.height/2],Lt=T.projectionMatrix.elements[5]*Yt,{isOrthographicCamera:cr,top:Ir,left:lr,bottom:Zt,right:Rt}=T,Or=Ih(T.matrixWorldInverse),Lr=cr?`scale(${Lt})translate(${Xi(-(Rt+lr)/2)}px,${Xi((Ir+Zt)/2)}px)`:`translateZ(${Lt}px)`,Ze=V.current.matrixWorld;c&&(Ze=T.matrixWorldInverse.clone().transpose().copyPosition(Ze).scale(V.current.scale),Ze.elements[3]=Ze.elements[7]=Ze.elements[11]=0,Ze.elements[15]=1),k.style.width=P.width+"px",k.style.height=P.height+"px",k.style.perspective=cr?"":`${Lt}px`,X.current&&j.current&&(X.current.style.transform=`${Lr}${Or}translate(${Ye}px,${Yt}px)`,j.current.style.transform=Oh(Ze,1/((l||10)/400)))}else{let Ye=l===void 0?1:Ch(V.current,T)*l;k.style.transform=`translate3d(${N[0]}px,${N[1]}px,0) scale(${Ye})`}me.current=N,ce.current=T.zoom}}if(!Re&&L.current&&!ie.current)if(u){if(X.current){let N=X.current.children[0];if(N!=null&&N.clientWidth&&N!=null&&N.clientHeight){let{isOrthographicCamera:Ie}=T;if(Ie||p)E.scale&&(Array.isArray(E.scale)?E.scale instanceof Io?L.current.scale.copy(E.scale.clone().divideScalar(1)):L.current.scale.set(1/E.scale[0],1/E.scale[1],1/E.scale[2]):L.current.scale.setScalar(1/E.scale));else{let _e=(l||10)/400,ft=N.clientWidth*_e,Ot=N.clientHeight*_e;L.current.scale.set(ft,Ot,1)}ie.current=!0}}}else{let N=k.children[0];if(N!=null&&N.clientWidth&&N!=null&&N.clientHeight){let Ie=1/H.factor,_e=N.clientWidth*Ie,ft=N.clientHeight*Ie;L.current.scale.set(_e,ft,1),ie.current=!0}L.current.lookAt(ne.camera.position)}});let we=ee.useMemo(()=>({vertexShader:u?void 0:`
          /*
            This shader is from the THREE's SpriteMaterial.
            We need to turn the backing plane into a Sprite
            (make it always face the camera) if "transfrom"
            is false.
          */
          #include <common>

          void main() {
            vec2 center = vec2(0., 1.);
            float rotation = 0.0;

            // This is somewhat arbitrary, but it seems to work well
            // Need to figure out how to derive this dynamically if it even matters
            float size = 0.03;

            vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
            vec2 scale;
            scale.x = length( vec3( modelMatrix[ 0 ].x, modelMatrix[ 0 ].y, modelMatrix[ 0 ].z ) );
            scale.y = length( vec3( modelMatrix[ 1 ].x, modelMatrix[ 1 ].y, modelMatrix[ 1 ].z ) );

            bool isPerspective = isPerspectiveMatrix( projectionMatrix );
            if ( isPerspective ) scale *= - mvPosition.z;

            vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale * size;
            vec2 rotatedPosition;
            rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
            rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
            mvPosition.xy += rotatedPosition;

            gl_Position = projectionMatrix * mvPosition;
          }
      `,fragmentShader:`
        void main() {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
        }
      `}),[u]);return ee.createElement("group",C({},E,{ref:V}),f&&!Re&&ee.createElement("mesh",{castShadow:d,receiveShadow:g,ref:L},p||ee.createElement("planeGeometry",null),h||ee.createElement("shaderMaterial",{side:wh,vertexShader:we.vertexShader,fragmentShader:we.fragmentShader})))});import*as Qs from"react";function Js(t,e="pointer",r="auto",n=document.body){Qs.useEffect(()=>{if(t)return n.style.cursor=e,()=>{n.style.cursor=r}},[t])}import*as Oe from"react";import*as nc from"react";import{DefaultLoadingManager as Lo}from"three";var ec=t=>{let e,r=new Set,n=(c,u)=>{let f=typeof c=="function"?c(e):c;if(!Object.is(f,e)){let m=e;e=u??(typeof f!="object"||f===null)?f:Object.assign({},e,f),r.forEach(d=>d(e,m))}},o=()=>e,s={setState:n,getState:o,getInitialState:()=>l,subscribe:c=>(r.add(c),()=>r.delete(c))},l=e=t(n,o,s);return s},tc=(t=>t?ec(t):ec);import Zi from"react";var kh=t=>t;function Fh(t,e=kh){let r=Zi.useSyncExternalStore(t.subscribe,Zi.useCallback(()=>e(t.getState()),[t,e]),()=>e(t.getInitialState()));return Zi.useDebugValue(r),r}var rc=t=>{let e=tc(t),r=n=>Fh(e,n);return Object.assign(r,e),r},Oo=(t=>t?rc(t):rc);var Gn=0,ko=Oo(t=>(Lo.onStart=(e,r,n)=>{t({active:!0,item:e,loaded:r,total:n,progress:(r-Gn)/(n-Gn)*100})},Lo.onLoad=()=>{t({active:!1})},Lo.onError=e=>t(r=>({errors:[...r.errors,e]})),Lo.onProgress=(e,r,n)=>{r===n&&(Gn=n),t({active:!0,item:e,loaded:r,total:n,progress:(r-Gn)/(n-Gn)*100||100})},{errors:[],active:!1,progress:0,item:"",loaded:0,total:0}));var Bh=t=>`Loading ${t.toFixed(2)}%`;function oc({containerStyles:t,innerStyles:e,barStyles:r,dataStyles:n,dataInterpolation:o=Bh,initialState:i=a=>a}){let{active:a,progress:s}=ko(),l=Oe.useRef(0),c=Oe.useRef(0),u=Oe.useRef(null),[f,m]=Oe.useState(i(a));Oe.useEffect(()=>{let g;return a!==f&&(g=setTimeout(()=>m(a),300)),()=>clearTimeout(g)},[f,a]);let d=Oe.useCallback(()=>{u.current&&(l.current+=(s-l.current)/2,(l.current>.95*s||s===100)&&(l.current=s),u.current.innerText=o(l.current),l.current<s&&(c.current=requestAnimationFrame(d)))},[o,s]);return Oe.useEffect(()=>(d(),()=>cancelAnimationFrame(c.current)),[d]),f?Oe.createElement("div",{style:{...Fo.container,opacity:a?1:0,...t}},Oe.createElement("div",null,Oe.createElement("div",{style:{...Fo.inner,...e}},Oe.createElement("div",{style:{...Fo.bar,transform:`scaleX(${s/100})`,...r}}),Oe.createElement("span",{ref:u,style:{...Fo.data,...n}})))):null}var Fo={container:{position:"absolute",top:0,left:0,width:"100%",height:"100%",background:"#171717",display:"flex",alignItems:"center",justifyContent:"center",transition:"opacity 300ms ease",zIndex:1e3},inner:{width:100,height:3,background:"#272727",textAlign:"center"},bar:{height:3,width:"100%",background:"white",transition:"transform 200ms",transformOrigin:"left center"},data:{display:"inline-block",position:"relative",fontVariantNumeric:"tabular-nums",marginTop:"0.8em",color:"#f0f0f0",fontSize:"0.6em",fontFamily:'-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", "Helvetica Neue", Helvetica, Arial, Roboto, Ubuntu, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"',whiteSpace:"nowrap"}};function zh(t,e,r){return Math.max(e,Math.min(t,r))}var le={toVector(t,e){return t===void 0&&(t=e),Array.isArray(t)?t:[t,t]},add(t,e){return[t[0]+e[0],t[1]+e[1]]},sub(t,e){return[t[0]-e[0],t[1]-e[1]]},addTo(t,e){t[0]+=e[0],t[1]+=e[1]},subTo(t,e){t[0]-=e[0],t[1]-=e[1]}};function ic(t,e,r){return e===0||Math.abs(e)===1/0?Math.pow(t,r*5):t*e*r/(e+r*t)}function ac(t,e,r,n=.15){return n===0?zh(t,e,r):t<e?-ic(e-t,r-e,n)+e:t>r?+ic(t-r,r-e,n)+r:t}function sc(t,[e,r],[n,o]){let[[i,a],[s,l]]=t;return[ac(e,i,a,n),ac(r,s,l,o)]}function Uh(t,e){if(typeof t!="object"||t===null)return t;var r=t[Symbol.toPrimitive];if(r!==void 0){var n=r.call(t,e||"default");if(typeof n!="object")return n;throw new TypeError("@@toPrimitive must return a primitive value.")}return(e==="string"?String:Number)(t)}function Hh(t){var e=Uh(t,"string");return typeof e=="symbol"?e:String(e)}function be(t,e,r){return e=Hh(e),e in t?Object.defineProperty(t,e,{value:r,enumerable:!0,configurable:!0,writable:!0}):t[e]=r,t}function cc(t,e){var r=Object.keys(t);if(Object.getOwnPropertySymbols){var n=Object.getOwnPropertySymbols(t);e&&(n=n.filter(function(o){return Object.getOwnPropertyDescriptor(t,o).enumerable})),r.push.apply(r,n)}return r}function he(t){for(var e=1;e<arguments.length;e++){var r=arguments[e]!=null?arguments[e]:{};e%2?cc(Object(r),!0).forEach(function(n){be(t,n,r[n])}):Object.getOwnPropertyDescriptors?Object.defineProperties(t,Object.getOwnPropertyDescriptors(r)):cc(Object(r)).forEach(function(n){Object.defineProperty(t,n,Object.getOwnPropertyDescriptor(r,n))})}return t}var gc={pointer:{start:"down",change:"move",end:"up"},mouse:{start:"down",change:"move",end:"up"},touch:{start:"start",change:"move",end:"end"},gesture:{start:"start",change:"change",end:"end"}};function lc(t){return t?t[0].toUpperCase()+t.slice(1):""}var Vh=["enter","leave"];function jh(t=!1,e){return t&&!Vh.includes(e)}function yc(t,e="",r=!1){let n=gc[t],o=n&&n[e]||e;return"on"+lc(t)+lc(o)+(jh(r,o)?"Capture":"")}var Nh=["gotpointercapture","lostpointercapture"];function xc(t){let e=t.substring(2).toLowerCase(),r=!!~e.indexOf("passive");r&&(e=e.replace("passive",""));let n=Nh.includes(e)?"capturecapture":"capture",o=!!~e.indexOf(n);return o&&(e=e.replace("capture","")),{device:e,capture:o,passive:r}}function Rc(t,e=""){let r=gc[t],n=r&&r[e]||e;return t+n}function Wn(t){return"touches"in t}function Ec(t){return Wn(t)?"touch":"pointerType"in t?t.pointerType:"mouse"}function Gh(t){return Array.from(t.touches).filter(e=>{var r,n;return e.target===t.currentTarget||((r=t.currentTarget)===null||r===void 0||(n=r.contains)===null||n===void 0?void 0:n.call(r,e.target))})}function Wh(t){return t.type==="touchend"||t.type==="touchcancel"?t.changedTouches:t.targetTouches}function wc(t){return Wn(t)?Wh(t)[0]:t}function Ji(t,e){try{let r=e.clientX-t.clientX,n=e.clientY-t.clientY,o=(e.clientX+t.clientX)/2,i=(e.clientY+t.clientY)/2,a=Math.hypot(r,n);return{angle:-(Math.atan2(r,n)*180)/Math.PI,distance:a,origin:[o,i]}}catch{}return null}function bc(t){return Gh(t).map(e=>e.identifier)}function uc(t,e){let[r,n]=Array.from(t.touches).filter(o=>e.includes(o.identifier));return Ji(r,n)}function Qi(t){let e=wc(t);return Wn(t)?e.identifier:e.pointerId}function nn(t){let e=wc(t);return[e.clientX,e.clientY]}var fc=40,mc=800;function Sc(t){let{deltaX:e,deltaY:r,deltaMode:n}=t;return n===1?(e*=fc,r*=fc):n===2&&(e*=mc,r*=mc),[e,r]}function qh(t){var e,r;let{scrollX:n,scrollY:o,scrollLeft:i,scrollTop:a}=t.currentTarget;return[(e=n??i)!==null&&e!==void 0?e:0,(r=o??a)!==null&&r!==void 0?r:0]}function $h(t){let e={};if("buttons"in t&&(e.buttons=t.buttons),"shiftKey"in t){let{shiftKey:r,altKey:n,metaKey:o,ctrlKey:i}=t;Object.assign(e,{shiftKey:r,altKey:n,metaKey:o,ctrlKey:i})}return e}function Bo(t,...e){return typeof t=="function"?t(...e):t}function Kh(){}function Mc(...t){return t.length===0?Kh:t.length===1?t[0]:function(){let e;for(let r of t)e=r.apply(this,arguments)||e;return e}}function dc(t,e){return Object.assign({},e,t||{})}var Xh=32,zo=class{constructor(e,r,n){this.ctrl=e,this.args=r,this.key=n,this.state||(this.state={},this.computeValues([0,0]),this.computeInitial(),this.init&&this.init(),this.reset())}get state(){return this.ctrl.state[this.key]}set state(e){this.ctrl.state[this.key]=e}get shared(){return this.ctrl.state.shared}get eventStore(){return this.ctrl.gestureEventStores[this.key]}get timeoutStore(){return this.ctrl.gestureTimeoutStores[this.key]}get config(){return this.ctrl.config[this.key]}get sharedConfig(){return this.ctrl.config.shared}get handler(){return this.ctrl.handlers[this.key]}reset(){let{state:e,shared:r,ingKey:n,args:o}=this;r[n]=e._active=e.active=e._blocked=e._force=!1,e._step=[!1,!1],e.intentional=!1,e._movement=[0,0],e._distance=[0,0],e._direction=[0,0],e._delta=[0,0],e._bounds=[[-1/0,1/0],[-1/0,1/0]],e.args=o,e.axis=void 0,e.memo=void 0,e.elapsedTime=e.timeDelta=0,e.direction=[0,0],e.distance=[0,0],e.overflow=[0,0],e._movementBound=[!1,!1],e.velocity=[0,0],e.movement=[0,0],e.delta=[0,0],e.timeStamp=0}start(e){let r=this.state,n=this.config;r._active||(this.reset(),this.computeInitial(),r._active=!0,r.target=e.target,r.currentTarget=e.currentTarget,r.lastOffset=n.from?Bo(n.from,r):r.offset,r.offset=r.lastOffset,r.startTime=r.timeStamp=e.timeStamp)}computeValues(e){let r=this.state;r._values=e,r.values=this.config.transform(e)}computeInitial(){let e=this.state;e._initial=e._values,e.initial=e.values}compute(e){let{state:r,config:n,shared:o}=this;r.args=this.args;let i=0;if(e&&(r.event=e,n.preventDefault&&e.cancelable&&r.event.preventDefault(),r.type=e.type,o.touches=this.ctrl.pointerIds.size||this.ctrl.touchIds.size,o.locked=!!document.pointerLockElement,Object.assign(o,$h(e)),o.down=o.pressed=o.buttons%2===1||o.touches>0,i=e.timeStamp-r.timeStamp,r.timeStamp=e.timeStamp,r.elapsedTime=r.timeStamp-r.startTime),r._active){let E=r._delta.map(Math.abs);le.addTo(r._distance,E)}this.axisIntent&&this.axisIntent(e);let[a,s]=r._movement,[l,c]=n.threshold,{_step:u,values:f}=r;if(n.hasCustomTransform?(u[0]===!1&&(u[0]=Math.abs(a)>=l&&f[0]),u[1]===!1&&(u[1]=Math.abs(s)>=c&&f[1])):(u[0]===!1&&(u[0]=Math.abs(a)>=l&&Math.sign(a)*l),u[1]===!1&&(u[1]=Math.abs(s)>=c&&Math.sign(s)*c)),r.intentional=u[0]!==!1||u[1]!==!1,!r.intentional)return;let m=[0,0];if(n.hasCustomTransform){let[E,S]=f;m[0]=u[0]!==!1?E-u[0]:0,m[1]=u[1]!==!1?S-u[1]:0}else m[0]=u[0]!==!1?a-u[0]:0,m[1]=u[1]!==!1?s-u[1]:0;this.restrictToAxis&&!r._blocked&&this.restrictToAxis(m);let d=r.offset,g=r._active&&!r._blocked||r.active;g&&(r.first=r._active&&!r.active,r.last=!r._active&&r.active,r.active=o[this.ingKey]=r._active,e&&(r.first&&("bounds"in n&&(r._bounds=Bo(n.bounds,r)),this.setup&&this.setup()),r.movement=m,this.computeOffset()));let[h,p]=r.offset,[[v,y],[x,w]]=r._bounds;r.overflow=[h<v?-1:h>y?1:0,p<x?-1:p>w?1:0],r._movementBound[0]=r.overflow[0]?r._movementBound[0]===!1?r._movement[0]:r._movementBound[0]:!1,r._movementBound[1]=r.overflow[1]?r._movementBound[1]===!1?r._movement[1]:r._movementBound[1]:!1;let R=r._active?n.rubberband||[0,0]:[0,0];if(r.offset=sc(r._bounds,r.offset,R),r.delta=le.sub(r.offset,d),this.computeMovement(),g&&(!r.last||i>Xh)){r.delta=le.sub(r.offset,d);let E=r.delta.map(Math.abs);le.addTo(r.distance,E),r.direction=r.delta.map(Math.sign),r._direction=r._delta.map(Math.sign),!r.first&&i>0&&(r.velocity=[E[0]/i,E[1]/i],r.timeDelta=i)}}emit(){let e=this.state,r=this.shared,n=this.config;if(e._active||this.clean(),(e._blocked||!e.intentional)&&!e._force&&!n.triggerAllEvents)return;let o=this.handler(he(he(he({},r),e),{},{[this.aliasKey]:e.values}));o!==void 0&&(e.memo=o)}clean(){this.eventStore.clean(),this.timeoutStore.clean()}};function Yh([t,e],r){let n=Math.abs(t),o=Math.abs(e);if(n>o&&n>r)return"x";if(o>n&&o>r)return"y"}var Ur=class extends zo{constructor(...e){super(...e),be(this,"aliasKey","xy")}reset(){super.reset(),this.state.axis=void 0}init(){this.state.offset=[0,0],this.state.lastOffset=[0,0]}computeOffset(){this.state.offset=le.add(this.state.lastOffset,this.state.movement)}computeMovement(){this.state.movement=le.sub(this.state.offset,this.state.lastOffset)}axisIntent(e){let r=this.state,n=this.config;if(!r.axis&&e){let o=typeof n.axisThreshold=="object"?n.axisThreshold[Ec(e)]:n.axisThreshold;r.axis=Yh(r._movement,o)}r._blocked=(n.lockDirection||!!n.axis)&&!r.axis||!!n.axis&&n.axis!==r.axis}restrictToAxis(e){if(this.config.axis||this.config.lockDirection)switch(this.state.axis){case"x":e[1]=0;break;case"y":e[0]=0;break}}},Zh=t=>t,hc=.15,_c={enabled(t=!0){return t},eventOptions(t,e,r){return he(he({},r.shared.eventOptions),t)},preventDefault(t=!1){return t},triggerAllEvents(t=!1){return t},rubberband(t=0){switch(t){case!0:return[hc,hc];case!1:return[0,0];default:return le.toVector(t)}},from(t){if(typeof t=="function")return t;if(t!=null)return le.toVector(t)},transform(t,e,r){let n=t||r.shared.transform;return this.hasCustomTransform=!!n,n||Zh},threshold(t){return le.toVector(t,0)}},Qh=0,Hr=he(he({},_c),{},{axis(t,e,{axis:r}){if(this.lockDirection=r==="lock",!this.lockDirection)return r},axisThreshold(t=Qh){return t},bounds(t={}){if(typeof t=="function")return i=>Hr.bounds(t(i));if("current"in t)return()=>t.current;if(typeof HTMLElement=="function"&&t instanceof HTMLElement)return t;let{left:e=-1/0,right:r=1/0,top:n=-1/0,bottom:o=1/0}=t;return[[e,r],[n,o]]}}),pc={ArrowRight:(t,e=1)=>[t*e,0],ArrowLeft:(t,e=1)=>[-1*t*e,0],ArrowUp:(t,e=1)=>[0,-1*t*e],ArrowDown:(t,e=1)=>[0,t*e]},ea=class extends Ur{constructor(...e){super(...e),be(this,"ingKey","dragging")}reset(){super.reset();let e=this.state;e._pointerId=void 0,e._pointerActive=!1,e._keyboardActive=!1,e._preventScroll=!1,e._delayed=!1,e.swipe=[0,0],e.tap=!1,e.canceled=!1,e.cancel=this.cancel.bind(this)}setup(){let e=this.state;if(e._bounds instanceof HTMLElement){let r=e._bounds.getBoundingClientRect(),n=e.currentTarget.getBoundingClientRect(),o={left:r.left-n.left+e.offset[0],right:r.right-n.right+e.offset[0],top:r.top-n.top+e.offset[1],bottom:r.bottom-n.bottom+e.offset[1]};e._bounds=Hr.bounds(o)}}cancel(){let e=this.state;e.canceled||(e.canceled=!0,e._active=!1,setTimeout(()=>{this.compute(),this.emit()},0))}setActive(){this.state._active=this.state._pointerActive||this.state._keyboardActive}clean(){this.pointerClean(),this.state._pointerActive=!1,this.state._keyboardActive=!1,super.clean()}pointerDown(e){let r=this.config,n=this.state;if(e.buttons!=null&&(Array.isArray(r.pointerButtons)?!r.pointerButtons.includes(e.buttons):r.pointerButtons!==-1&&r.pointerButtons!==e.buttons))return;let o=this.ctrl.setEventIds(e);r.pointerCapture&&e.target.setPointerCapture(e.pointerId),!(o&&o.size>1&&n._pointerActive)&&(this.start(e),this.setupPointer(e),n._pointerId=Qi(e),n._pointerActive=!0,this.computeValues(nn(e)),this.computeInitial(),r.preventScrollAxis&&Ec(e)!=="mouse"?(n._active=!1,this.setupScrollPrevention(e)):r.delay>0?(this.setupDelayTrigger(e),r.triggerAllEvents&&(this.compute(e),this.emit())):this.startPointerDrag(e))}startPointerDrag(e){let r=this.state;r._active=!0,r._preventScroll=!0,r._delayed=!1,this.compute(e),this.emit()}pointerMove(e){let r=this.state,n=this.config;if(!r._pointerActive)return;let o=Qi(e);if(r._pointerId!==void 0&&o!==r._pointerId)return;let i=nn(e);if(document.pointerLockElement===e.target?r._delta=[e.movementX,e.movementY]:(r._delta=le.sub(i,r._values),this.computeValues(i)),le.addTo(r._movement,r._delta),this.compute(e),r._delayed&&r.intentional){this.timeoutStore.remove("dragDelay"),r.active=!1,this.startPointerDrag(e);return}if(n.preventScrollAxis&&!r._preventScroll)if(r.axis)if(r.axis===n.preventScrollAxis||n.preventScrollAxis==="xy"){r._active=!1,this.clean();return}else{this.timeoutStore.remove("startPointerDrag"),this.startPointerDrag(e);return}else return;this.emit()}pointerUp(e){this.ctrl.setEventIds(e);try{this.config.pointerCapture&&e.target.hasPointerCapture(e.pointerId)&&e.target.releasePointerCapture(e.pointerId)}catch{}let r=this.state,n=this.config;if(!r._active||!r._pointerActive)return;let o=Qi(e);if(r._pointerId!==void 0&&o!==r._pointerId)return;this.state._pointerActive=!1,this.setActive(),this.compute(e);let[i,a]=r._distance;if(r.tap=i<=n.tapsThreshold&&a<=n.tapsThreshold,r.tap&&n.filterTaps)r._force=!0;else{let[s,l]=r._delta,[c,u]=r._movement,[f,m]=n.swipe.velocity,[d,g]=n.swipe.distance,h=n.swipe.duration;if(r.elapsedTime<h){let p=Math.abs(s/r.timeDelta),v=Math.abs(l/r.timeDelta);p>f&&Math.abs(c)>d&&(r.swipe[0]=Math.sign(s)),v>m&&Math.abs(u)>g&&(r.swipe[1]=Math.sign(l))}}this.emit()}pointerClick(e){!this.state.tap&&e.detail>0&&(e.preventDefault(),e.stopPropagation())}setupPointer(e){let r=this.config,n=r.device;r.pointerLock&&e.currentTarget.requestPointerLock(),r.pointerCapture||(this.eventStore.add(this.sharedConfig.window,n,"change",this.pointerMove.bind(this)),this.eventStore.add(this.sharedConfig.window,n,"end",this.pointerUp.bind(this)),this.eventStore.add(this.sharedConfig.window,n,"cancel",this.pointerUp.bind(this)))}pointerClean(){this.config.pointerLock&&document.pointerLockElement===this.state.currentTarget&&document.exitPointerLock()}preventScroll(e){this.state._preventScroll&&e.cancelable&&e.preventDefault()}setupScrollPrevention(e){this.state._preventScroll=!1,Jh(e);let r=this.eventStore.add(this.sharedConfig.window,"touch","change",this.preventScroll.bind(this),{passive:!1});this.eventStore.add(this.sharedConfig.window,"touch","end",r),this.eventStore.add(this.sharedConfig.window,"touch","cancel",r),this.timeoutStore.add("startPointerDrag",this.startPointerDrag.bind(this),this.config.preventScrollDelay,e)}setupDelayTrigger(e){this.state._delayed=!0,this.timeoutStore.add("dragDelay",()=>{this.state._step=[0,0],this.startPointerDrag(e)},this.config.delay)}keyDown(e){let r=pc[e.key];if(r){let n=this.state,o=e.shiftKey?10:e.altKey?.1:1;this.start(e),n._delta=r(this.config.keyboardDisplacement,o),n._keyboardActive=!0,le.addTo(n._movement,n._delta),this.compute(e),this.emit()}}keyUp(e){e.key in pc&&(this.state._keyboardActive=!1,this.setActive(),this.compute(e),this.emit())}bind(e){let r=this.config.device;e(r,"start",this.pointerDown.bind(this)),this.config.pointerCapture&&(e(r,"change",this.pointerMove.bind(this)),e(r,"end",this.pointerUp.bind(this)),e(r,"cancel",this.pointerUp.bind(this)),e("lostPointerCapture","",this.pointerUp.bind(this))),this.config.keys&&(e("key","down",this.keyDown.bind(this)),e("key","up",this.keyUp.bind(this))),this.config.filterTaps&&e("click","",this.pointerClick.bind(this),{capture:!0,passive:!1})}};function Jh(t){"persist"in t&&typeof t.persist=="function"&&t.persist()}var qn=typeof window<"u"&&window.document&&window.document.createElement;function Tc(){return qn&&"ontouchstart"in window}function ep(){return Tc()||qn&&window.navigator.maxTouchPoints>1}function tp(){return qn&&"onpointerdown"in window}function rp(){return qn&&"exitPointerLock"in window.document}function np(){try{return"constructor"in GestureEvent}catch{return!1}}var ot={isBrowser:qn,gesture:np(),touch:Tc(),touchscreen:ep(),pointer:tp(),pointerLock:rp()},op=250,ip=180,ap=.5,sp=50,cp=250,lp=10,vc={mouse:0,touch:0,pen:8},up=he(he({},Hr),{},{device(t,e,{pointer:{touch:r=!1,lock:n=!1,mouse:o=!1}={}}){return this.pointerLock=n&&ot.pointerLock,ot.touch&&r?"touch":this.pointerLock?"mouse":ot.pointer&&!o?"pointer":ot.touch?"touch":"mouse"},preventScrollAxis(t,e,{preventScroll:r}){if(this.preventScrollDelay=typeof r=="number"?r:r||r===void 0&&t?op:void 0,!(!ot.touchscreen||r===!1))return t||(r!==void 0?"y":void 0)},pointerCapture(t,e,{pointer:{capture:r=!0,buttons:n=1,keys:o=!0}={}}){return this.pointerButtons=n,this.keys=o,!this.pointerLock&&this.device==="pointer"&&r},threshold(t,e,{filterTaps:r=!1,tapsThreshold:n=3,axis:o=void 0}){let i=le.toVector(t,r?n:o?1:0);return this.filterTaps=r,this.tapsThreshold=n,i},swipe({velocity:t=ap,distance:e=sp,duration:r=cp}={}){return{velocity:this.transform(le.toVector(t)),distance:this.transform(le.toVector(e)),duration:r}},delay(t=0){switch(t){case!0:return ip;case!1:return 0;default:return t}},axisThreshold(t){return t?he(he({},vc),t):vc},keyboardDisplacement(t=lp){return t}});function Pc(t){let[e,r]=t.overflow,[n,o]=t._delta,[i,a]=t._direction;(e<0&&n>0&&i<0||e>0&&n<0&&i>0)&&(t._movement[0]=t._movementBound[0]),(r<0&&o>0&&a<0||r>0&&o<0&&a>0)&&(t._movement[1]=t._movementBound[1])}var fp=30,mp=100,ta=class extends zo{constructor(...e){super(...e),be(this,"ingKey","pinching"),be(this,"aliasKey","da")}init(){this.state.offset=[1,0],this.state.lastOffset=[1,0],this.state._pointerEvents=new Map}reset(){super.reset();let e=this.state;e._touchIds=[],e.canceled=!1,e.cancel=this.cancel.bind(this),e.turns=0}computeOffset(){let{type:e,movement:r,lastOffset:n}=this.state;e==="wheel"?this.state.offset=le.add(r,n):this.state.offset=[(1+r[0])*n[0],r[1]+n[1]]}computeMovement(){let{offset:e,lastOffset:r}=this.state;this.state.movement=[e[0]/r[0],e[1]-r[1]]}axisIntent(){let e=this.state,[r,n]=e._movement;if(!e.axis){let o=Math.abs(r)*fp-Math.abs(n);o<0?e.axis="angle":o>0&&(e.axis="scale")}}restrictToAxis(e){this.config.lockDirection&&(this.state.axis==="scale"?e[1]=0:this.state.axis==="angle"&&(e[0]=0))}cancel(){let e=this.state;e.canceled||setTimeout(()=>{e.canceled=!0,e._active=!1,this.compute(),this.emit()},0)}touchStart(e){this.ctrl.setEventIds(e);let r=this.state,n=this.ctrl.touchIds;if(r._active&&r._touchIds.every(i=>n.has(i))||n.size<2)return;this.start(e),r._touchIds=Array.from(n).slice(0,2);let o=uc(e,r._touchIds);o&&this.pinchStart(e,o)}pointerStart(e){if(e.buttons!=null&&e.buttons%2!==1)return;this.ctrl.setEventIds(e),e.target.setPointerCapture(e.pointerId);let r=this.state,n=r._pointerEvents,o=this.ctrl.pointerIds;if(r._active&&Array.from(n.keys()).every(a=>o.has(a))||(n.size<2&&n.set(e.pointerId,e),r._pointerEvents.size<2))return;this.start(e);let i=Ji(...Array.from(n.values()));i&&this.pinchStart(e,i)}pinchStart(e,r){let n=this.state;n.origin=r.origin,this.computeValues([r.distance,r.angle]),this.computeInitial(),this.compute(e),this.emit()}touchMove(e){if(!this.state._active)return;let r=uc(e,this.state._touchIds);r&&this.pinchMove(e,r)}pointerMove(e){let r=this.state._pointerEvents;if(r.has(e.pointerId)&&r.set(e.pointerId,e),!this.state._active)return;let n=Ji(...Array.from(r.values()));n&&this.pinchMove(e,n)}pinchMove(e,r){let n=this.state,o=n._values[1],i=r.angle-o,a=0;Math.abs(i)>270&&(a+=Math.sign(i)),this.computeValues([r.distance,r.angle-360*a]),n.origin=r.origin,n.turns=a,n._movement=[n._values[0]/n._initial[0]-1,n._values[1]-n._initial[1]],this.compute(e),this.emit()}touchEnd(e){this.ctrl.setEventIds(e),this.state._active&&this.state._touchIds.some(r=>!this.ctrl.touchIds.has(r))&&(this.state._active=!1,this.compute(e),this.emit())}pointerEnd(e){let r=this.state;this.ctrl.setEventIds(e);try{e.target.releasePointerCapture(e.pointerId)}catch{}r._pointerEvents.has(e.pointerId)&&r._pointerEvents.delete(e.pointerId),r._active&&r._pointerEvents.size<2&&(r._active=!1,this.compute(e),this.emit())}gestureStart(e){e.cancelable&&e.preventDefault();let r=this.state;r._active||(this.start(e),this.computeValues([e.scale,e.rotation]),r.origin=[e.clientX,e.clientY],this.compute(e),this.emit())}gestureMove(e){if(e.cancelable&&e.preventDefault(),!this.state._active)return;let r=this.state;this.computeValues([e.scale,e.rotation]),r.origin=[e.clientX,e.clientY];let n=r._movement;r._movement=[e.scale-1,e.rotation],r._delta=le.sub(r._movement,n),this.compute(e),this.emit()}gestureEnd(e){this.state._active&&(this.state._active=!1,this.compute(e),this.emit())}wheel(e){let r=this.config.modifierKey;r&&(Array.isArray(r)?!r.find(n=>e[n]):!e[r])||(this.state._active?this.wheelChange(e):this.wheelStart(e),this.timeoutStore.add("wheelEnd",this.wheelEnd.bind(this)))}wheelStart(e){this.start(e),this.wheelChange(e)}wheelChange(e){"uv"in e||e.cancelable&&e.preventDefault();let n=this.state;n._delta=[-Sc(e)[1]/mp*n.offset[0],0],le.addTo(n._movement,n._delta),Pc(n),this.state.origin=[e.clientX,e.clientY],this.compute(e),this.emit()}wheelEnd(){this.state._active&&(this.state._active=!1,this.compute(),this.emit())}bind(e){let r=this.config.device;r&&(e(r,"start",this[r+"Start"].bind(this)),e(r,"change",this[r+"Move"].bind(this)),e(r,"end",this[r+"End"].bind(this)),e(r,"cancel",this[r+"End"].bind(this)),e("lostPointerCapture","",this[r+"End"].bind(this))),this.config.pinchOnWheel&&e("wheel","",this.wheel.bind(this),{passive:!1})}},dp=he(he({},_c),{},{device(t,e,{shared:r,pointer:{touch:n=!1}={}}){if(r.target&&!ot.touch&&ot.gesture)return"gesture";if(ot.touch&&n)return"touch";if(ot.touchscreen){if(ot.pointer)return"pointer";if(ot.touch)return"touch"}},bounds(t,e,{scaleBounds:r={},angleBounds:n={}}){let o=a=>{let s=dc(Bo(r,a),{min:-1/0,max:1/0});return[s.min,s.max]},i=a=>{let s=dc(Bo(n,a),{min:-1/0,max:1/0});return[s.min,s.max]};return typeof r!="function"&&typeof n!="function"?[o(),i()]:a=>[o(a),i(a)]},threshold(t,e,r){return this.lockDirection=r.axis==="lock",le.toVector(t,this.lockDirection?[.1,3]:0)},modifierKey(t){return t===void 0?"ctrlKey":t},pinchOnWheel(t=!0){return t}}),ra=class extends Ur{constructor(...e){super(...e),be(this,"ingKey","moving")}move(e){this.config.mouseOnly&&e.pointerType!=="mouse"||(this.state._active?this.moveChange(e):this.moveStart(e),this.timeoutStore.add("moveEnd",this.moveEnd.bind(this)))}moveStart(e){this.start(e),this.computeValues(nn(e)),this.compute(e),this.computeInitial(),this.emit()}moveChange(e){if(!this.state._active)return;let r=nn(e),n=this.state;n._delta=le.sub(r,n._values),le.addTo(n._movement,n._delta),this.computeValues(r),this.compute(e),this.emit()}moveEnd(e){this.state._active&&(this.state._active=!1,this.compute(e),this.emit())}bind(e){e("pointer","change",this.move.bind(this)),e("pointer","leave",this.moveEnd.bind(this))}},hp=he(he({},Hr),{},{mouseOnly:(t=!0)=>t}),na=class extends Ur{constructor(...e){super(...e),be(this,"ingKey","scrolling")}scroll(e){this.state._active||this.start(e),this.scrollChange(e),this.timeoutStore.add("scrollEnd",this.scrollEnd.bind(this))}scrollChange(e){e.cancelable&&e.preventDefault();let r=this.state,n=qh(e);r._delta=le.sub(n,r._values),le.addTo(r._movement,r._delta),this.computeValues(n),this.compute(e),this.emit()}scrollEnd(){this.state._active&&(this.state._active=!1,this.compute(),this.emit())}bind(e){e("scroll","",this.scroll.bind(this))}},pp=Hr,oa=class extends Ur{constructor(...e){super(...e),be(this,"ingKey","wheeling")}wheel(e){this.state._active||this.start(e),this.wheelChange(e),this.timeoutStore.add("wheelEnd",this.wheelEnd.bind(this))}wheelChange(e){let r=this.state;r._delta=Sc(e),le.addTo(r._movement,r._delta),Pc(r),this.compute(e),this.emit()}wheelEnd(){this.state._active&&(this.state._active=!1,this.compute(),this.emit())}bind(e){e("wheel","",this.wheel.bind(this))}},vp=Hr,ia=class extends Ur{constructor(...e){super(...e),be(this,"ingKey","hovering")}enter(e){this.config.mouseOnly&&e.pointerType!=="mouse"||(this.start(e),this.computeValues(nn(e)),this.compute(e),this.emit())}leave(e){if(this.config.mouseOnly&&e.pointerType!=="mouse")return;let r=this.state;if(!r._active)return;r._active=!1;let n=nn(e);r._movement=r._delta=le.sub(n,r._values),this.computeValues(n),this.compute(e),r.delta=r.movement,this.emit()}bind(e){e("pointer","enter",this.enter.bind(this)),e("pointer","leave",this.leave.bind(this))}},gp=he(he({},Hr),{},{mouseOnly:(t=!0)=>t}),$n=new Map,Kn=new Map;function aa(t){$n.set(t.key,t.engine),Kn.set(t.key,t.resolver)}var sa={key:"drag",engine:ea,resolver:up},ca={key:"hover",engine:ia,resolver:gp},la={key:"move",engine:ra,resolver:hp},ua={key:"pinch",engine:ta,resolver:dp},fa={key:"scroll",engine:na,resolver:pp},ma={key:"wheel",engine:oa,resolver:vp};import ha from"react";function yp(t,e){if(t==null)return{};var r={},n=Object.keys(t),o,i;for(i=0;i<n.length;i++)o=n[i],!(e.indexOf(o)>=0)&&(r[o]=t[o]);return r}function xp(t,e){if(t==null)return{};var r=yp(t,e),n,o;if(Object.getOwnPropertySymbols){var i=Object.getOwnPropertySymbols(t);for(o=0;o<i.length;o++)n=i[o],!(e.indexOf(n)>=0)&&Object.prototype.propertyIsEnumerable.call(t,n)&&(r[n]=t[n])}return r}var Rp={target(t){if(t)return()=>"current"in t?t.current:t},enabled(t=!0){return t},window(t=ot.isBrowser?window:void 0){return t},eventOptions({passive:t=!0,capture:e=!1}={}){return{passive:t,capture:e}},transform(t){return t}},Ep=["target","eventOptions","window","enabled","transform"];function Uo(t={},e){let r={};for(let[n,o]of Object.entries(e))switch(typeof o){case"function":r[n]=o.call(r,t[n],n,t);break;case"object":r[n]=Uo(t[n],o);break;case"boolean":o&&(r[n]=t[n]);break}return r}function wp(t,e,r={}){let n=t,{target:o,eventOptions:i,window:a,enabled:s,transform:l}=n,c=xp(n,Ep);if(r.shared=Uo({target:o,eventOptions:i,window:a,enabled:s,transform:l},Rp),e){let u=Kn.get(e);r[e]=Uo(he({shared:r.shared},c),u)}else for(let u in c){let f=Kn.get(u);f&&(r[u]=Uo(he({shared:r.shared},c[u]),f))}return r}var Ho=class{constructor(e,r){be(this,"_listeners",new Set),this._ctrl=e,this._gestureKey=r}add(e,r,n,o,i){let a=this._listeners,s=Rc(r,n),l=this._gestureKey?this._ctrl.config[this._gestureKey].eventOptions:{},c=he(he({},l),i);e.addEventListener(s,o,c);let u=()=>{e.removeEventListener(s,o,c),a.delete(u)};return a.add(u),u}clean(){this._listeners.forEach(e=>e()),this._listeners.clear()}},da=class{constructor(){be(this,"_timeouts",new Map)}add(e,r,n=140,...o){this.remove(e),this._timeouts.set(e,window.setTimeout(r,n,...o))}remove(e){let r=this._timeouts.get(e);r&&window.clearTimeout(r)}clean(){this._timeouts.forEach(e=>{window.clearTimeout(e)}),this._timeouts.clear()}},Vo=class{constructor(e){be(this,"gestures",new Set),be(this,"_targetEventStore",new Ho(this)),be(this,"gestureEventStores",{}),be(this,"gestureTimeoutStores",{}),be(this,"handlers",{}),be(this,"config",{}),be(this,"pointerIds",new Set),be(this,"touchIds",new Set),be(this,"state",{shared:{shiftKey:!1,metaKey:!1,ctrlKey:!1,altKey:!1}}),bp(this,e)}setEventIds(e){if(Wn(e))return this.touchIds=new Set(bc(e)),this.touchIds;if("pointerId"in e)return e.type==="pointerup"||e.type==="pointercancel"?this.pointerIds.delete(e.pointerId):e.type==="pointerdown"&&this.pointerIds.add(e.pointerId),this.pointerIds}applyHandlers(e,r){this.handlers=e,this.nativeHandlers=r}applyConfig(e,r){this.config=wp(e,r,this.config)}clean(){this._targetEventStore.clean();for(let e of this.gestures)this.gestureEventStores[e].clean(),this.gestureTimeoutStores[e].clean()}effect(){return this.config.shared.target&&this.bind(),()=>this._targetEventStore.clean()}bind(...e){let r=this.config.shared,n={},o;if(!(r.target&&(o=r.target(),!o))){if(r.enabled){for(let a of this.gestures){let s=this.config[a],l=Ac(n,s.eventOptions,!!o);if(s.enabled){let c=$n.get(a);new c(this,e,a).bind(l)}}let i=Ac(n,r.eventOptions,!!o);for(let a in this.nativeHandlers)i(a,"",s=>this.nativeHandlers[a](he(he({},this.state.shared),{},{event:s,args:e})),void 0,!0)}for(let i in n)n[i]=Mc(...n[i]);if(!o)return n;for(let i in n){let{device:a,capture:s,passive:l}=xc(i);this._targetEventStore.add(o,a,"",n[i],{capture:s,passive:l})}}}};function on(t,e){t.gestures.add(e),t.gestureEventStores[e]=new Ho(t,e),t.gestureTimeoutStores[e]=new da}function bp(t,e){e.drag&&on(t,"drag"),e.wheel&&on(t,"wheel"),e.scroll&&on(t,"scroll"),e.move&&on(t,"move"),e.pinch&&on(t,"pinch"),e.hover&&on(t,"hover")}var Ac=(t,e,r)=>(n,o,i,a={},s=!1)=>{var l,c;let u=(l=a.capture)!==null&&l!==void 0?l:e.capture,f=(c=a.passive)!==null&&c!==void 0?c:e.passive,m=s?n:yc(n,o,u);r&&f&&(m+="Passive"),t[m]=t[m]||[],t[m].push(i)},Sp=/^on(Drag|Wheel|Scroll|Move|Pinch|Hover)/;function Mp(t){let e={},r={},n=new Set;for(let o in t)Sp.test(o)?(n.add(RegExp.lastMatch),r[o]=t[o]):e[o]=t[o];return[r,e,n]}function an(t,e,r,n,o,i){if(!t.has(r)||!$n.has(n))return;let a=r+"Start",s=r+"End",l=c=>{let u;return c.first&&a in e&&e[a](c),r in e&&(u=e[r](c)),c.last&&s in e&&e[s](c),u};o[n]=l,i[n]=i[n]||{}}function Cc(t,e){let[r,n,o]=Mp(t),i={};return an(o,r,"onDrag","drag",i,e),an(o,r,"onWheel","wheel",i,e),an(o,r,"onScroll","scroll",i,e),an(o,r,"onPinch","pinch",i,e),an(o,r,"onMove","move",i,e),an(o,r,"onHover","hover",i,e),{handlers:i,config:e,nativeHandlers:n}}function _p(t,e={},r,n){let o=ha.useMemo(()=>new Vo(t),[]);if(o.applyHandlers(t,n),o.applyConfig(e,r),ha.useEffect(o.effect.bind(o)),ha.useEffect(()=>o.clean.bind(o),[]),e.target===void 0)return o.bind.bind(o)}function Tp(t){return t.forEach(aa),function(r,n){let{handlers:o,nativeHandlers:i,config:a}=Cc(r,n||{});return _p(o,a,void 0,i)}}function Dc(t,e){return Tp([sa,ua,fa,ma,la,ca])(t,e||{})}import*as te from"react";import*as xl from"react-dom";import{useThree as xa,useFrame as Ra,context as yl}from"@react-three/fiber";function sn(t,e,r){return e in t?Object.defineProperty(t,e,{value:r,enumerable:!0,configurable:!0,writable:!0}):t[e]=r,t}import{Vector2 as Ic,Matrix4 as AR}from"three";import{Matrix3 as bR}from"three";function pa(t,e){(e==null||e>t.length)&&(e=t.length);for(var r=0,n=new Array(e);r<e;r++)n[r]=t[r];return n}function Cp(t,e){if(t){if(typeof t=="string")return pa(t,e);var r=Object.prototype.toString.call(t).slice(8,-1);if(r==="Object"&&t.constructor&&(r=t.constructor.name),r==="Map"||r==="Set")return Array.from(t);if(r==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r))return pa(t,e)}}function Dp(t){if(Array.isArray(t))return pa(t)}function Ip(t){if(typeof Symbol<"u"&&t[Symbol.iterator]!=null||t["@@iterator"]!=null)return Array.from(t)}function Op(){throw new TypeError(`Invalid attempt to spread non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}function va(t){return Dp(t)||Ip(t)||Cp(t)||Op()}var DR=new Ic,IR=new Ic;import{Quaternion as YR,Vector3 as ZR}from"three";import{Vector3 as zR,Matrix3 as UR}from"three";function kp(t,e,r){return Math.max(e,Math.min(r,t))}function Fp(t,e){return kp(t-Math.floor(t/e)*e,0,e)}function Oc(t,e){var r=Fp(e-t,Math.PI*2);return r>Math.PI&&(r-=Math.PI*2),r}function jo(t,e){if(!(t instanceof e))throw new TypeError("Cannot call a class as a function")}var mt=function t(e,r,n){var o=this;jo(this,t),sn(this,"dot2",function(i,a){return o.x*i+o.y*a}),sn(this,"dot3",function(i,a,s){return o.x*i+o.y*a+o.z*s}),this.x=e,this.y=r,this.z=n},Up=[new mt(1,1,0),new mt(-1,1,0),new mt(1,-1,0),new mt(-1,-1,0),new mt(1,0,1),new mt(-1,0,1),new mt(1,0,-1),new mt(-1,0,-1),new mt(0,1,1),new mt(0,-1,1),new mt(0,1,-1),new mt(0,-1,-1)],Lc=[151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180],kc=new Array(512),Fc=new Array(512),Hp=function(e){e>0&&e<1&&(e*=65536),e=Math.floor(e),e<256&&(e|=e<<8);for(var r=0;r<256;r++){var n;r&1?n=Lc[r]^e&255:n=Lc[r]^e>>8&255,kc[r]=kc[r+256]=n,Fc[r]=Fc[r+256]=Up[n%12]}};Hp(0);var sE=.5*(Math.sqrt(3)-1),cE=(3-Math.sqrt(3))/6,lE=1/3,uE=1/6;var fE=Math.PI*2;function Vp(t){if(typeof t=="number")t=Math.abs(t);else if(typeof t=="string"){var e=t;t=0;for(var r=0;r<e.length;r++)t=(t+(r+1)*(e.charCodeAt(r)%96))%2147483647}return t===0&&(t=311),t}function Bc(t){var e=Vp(t);return function(){var r=e*48271%2147483647;return e=r,r/2147483647}}var jp=function t(e){var r=this;jo(this,t),sn(this,"seed",0),sn(this,"init",function(n){r.seed=n,r.value=Bc(n)}),sn(this,"value",Bc(this.seed)),this.init(e)},mE=new jp(Math.random());import{Color as pl,Vector3 as jr,Quaternion as to,Matrix4 as vl,Vector2 as Np,Vector4 as Wo,Euler as Gp,Spherical as Wp}from"three";var qp=function(e){var r=arguments.length>1&&arguments[1]!==void 0?arguments[1]:.01,n=arguments.length>2&&arguments[2]!==void 0?arguments[2]:1,o=arguments.length>3&&arguments[3]!==void 0?arguments[3]:1/(2*Math.PI);return n/Math.atan(1/r)*Math.atan(Math.sin(2*Math.PI*e*o)/r)},gl=function(e){return 1/(1+e+.48*e*e+.235*e*e*e)},$p=function(e){return e},Kp={in:function(e){return 1-Math.cos(e*Math.PI/2)},out:function(e){return Math.sin(e*Math.PI/2)},inOut:function(e){return-(Math.cos(Math.PI*e)-1)/2}},Xp={in:function(e){return e*e*e},out:function(e){return 1-Math.pow(1-e,3)},inOut:function(e){return e<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2}},Yp={in:function(e){return e*e*e*e*e},out:function(e){return 1-Math.pow(1-e,5)},inOut:function(e){return e<.5?16*e*e*e*e*e:1-Math.pow(-2*e+2,5)/2}},Zp={in:function(e){return 1-Math.sqrt(1-Math.pow(e,2))},out:function(e){return Math.sqrt(1-Math.pow(e-1,2))},inOut:function(e){return e<.5?(1-Math.sqrt(1-Math.pow(2*e,2)))/2:(Math.sqrt(1-Math.pow(-2*e+2,2))+1)/2}},Qp={in:function(e){return e*e*e*e},out:function(e){return 1- --e*e*e*e},inOut:function(e){return e<.5?8*e*e*e*e:1-8*--e*e*e*e}},Jp={in:function(e){return e===0?0:Math.pow(2,10*e-10)},out:function(e){return e===1?1:1-Math.pow(2,-10*e)},inOut:function(e){return e===0?0:e===1?1:e<.5?Math.pow(2,20*e-10)/2:(2-Math.pow(2,-20*e+10))/2}};function Te(t,e,r){var n=arguments.length>3&&arguments[3]!==void 0?arguments[3]:.25,o=arguments.length>4&&arguments[4]!==void 0?arguments[4]:.01,i=arguments.length>5&&arguments[5]!==void 0?arguments[5]:1/0,a=arguments.length>6&&arguments[6]!==void 0?arguments[6]:gl,s=arguments.length>7&&arguments[7]!==void 0?arguments[7]:.001,l="velocity_"+e;if(t.__damp===void 0&&(t.__damp={}),t.__damp[l]===void 0&&(t.__damp[l]=0),Math.abs(t[e]-r)<=s)return t[e]=r,!1;n=Math.max(1e-4,n);var c=2/n,u=a(c*o),f=t[e]-r,m=r,d=i*n;f=Math.min(Math.max(f,-d),d),r=t[e]-f;var g=(t.__damp[l]+c*f)*o;t.__damp[l]=(t.__damp[l]-c*g)*u;var h=r+(f+g)*u;return m-t[e]>0==h>m&&(h=m,t.__damp[l]=(h-m)/o),t[e]=h,!0}var ev=function(e){return e&&e.isCamera},tv=function(e){return e&&e.isLight},Xn=new jr,zc=new to,Uc=new to,Yn=new vl,ga=new jr;function rv(t,e,r,n,o,i,a){typeof e=="number"?Xn.setScalar(e):Array.isArray(e)?Xn.set(e[0],e[1],e[2]):Xn.copy(e);var s=t.parent;t.updateWorldMatrix(!0,!1),ga.setFromMatrixPosition(t.matrixWorld),ev(t)||tv(t)?Yn.lookAt(ga,Xn,t.up):Yn.lookAt(Xn,ga,t.up),Go(t.quaternion,Uc.setFromRotationMatrix(Yn),r,n,o,i,a),s&&(Yn.extractRotation(s.matrixWorld),zc.setFromRotationMatrix(Yn),Go(t.quaternion,Uc.copy(t.quaternion).premultiply(zc.invert()),r,n,o,i,a))}function un(t,e,r,n,o,i,a,s){return Te(t,e,t[e]+Oc(t[e],r),n,o,i,a,s)}var Zn=new Np,Hc,Vc;function nv(t,e,r,n,o,i,a){return typeof e=="number"?Zn.setScalar(e):Array.isArray(e)?Zn.set(e[0],e[1]):Zn.copy(e),Hc=Te(t,"x",Zn.x,r,n,o,i,a),Vc=Te(t,"y",Zn.y,r,n,o,i,a),Hc||Vc}var cn=new jr,jc,Nc,Gc;function ya(t,e,r,n,o,i,a){return typeof e=="number"?cn.setScalar(e):Array.isArray(e)?cn.set(e[0],e[1],e[2]):cn.copy(e),jc=Te(t,"x",cn.x,r,n,o,i,a),Nc=Te(t,"y",cn.y,r,n,o,i,a),Gc=Te(t,"z",cn.z,r,n,o,i,a),jc||Nc||Gc}var Vr=new Wo,Wc,qc,$c,Kc;function ov(t,e,r,n,o,i,a){return typeof e=="number"?Vr.setScalar(e):Array.isArray(e)?Vr.set(e[0],e[1],e[2],e[3]):Vr.copy(e),Wc=Te(t,"x",Vr.x,r,n,o,i,a),qc=Te(t,"y",Vr.y,r,n,o,i,a),$c=Te(t,"z",Vr.z,r,n,o,i,a),Kc=Te(t,"w",Vr.w,r,n,o,i,a),Wc||qc||$c||Kc}var Qn=new Gp,Xc,Yc,Zc;function iv(t,e,r,n,o,i,a){return Array.isArray(e)?Qn.set(e[0],e[1],e[2],e[3]):Qn.copy(e),Xc=un(t,"x",Qn.x,r,n,o,i,a),Yc=un(t,"y",Qn.y,r,n,o,i,a),Zc=un(t,"z",Qn.z,r,n,o,i,a),Xc||Yc||Zc}var ln=new pl,Qc,Jc,el;function av(t,e,r,n,o,i,a){return e instanceof pl?ln.copy(e):Array.isArray(e)?ln.setRGB(e[0],e[1],e[2]):ln.set(e),Qc=Te(t,"r",ln.r,r,n,o,i,a),Jc=Te(t,"g",ln.g,r,n,o,i,a),el=Te(t,"b",ln.b,r,n,o,i,a),Qc||Jc||el}var Et=new to,er=new Wo,tl=new Wo,Jn=new Wo,rl,nl,ol,il;function Go(t,e,r,n,o,i,a){var s=t;Array.isArray(e)?Et.set(e[0],e[1],e[2],e[3]):Et.copy(e);var l=t.dot(Et)>0?1:-1;return Et.x*=l,Et.y*=l,Et.z*=l,Et.w*=l,rl=Te(t,"x",Et.x,r,n,o,i,a),nl=Te(t,"y",Et.y,r,n,o,i,a),ol=Te(t,"z",Et.z,r,n,o,i,a),il=Te(t,"w",Et.w,r,n,o,i,a),er.set(t.x,t.y,t.z,t.w).normalize(),tl.set(s.__damp.velocity_x,s.__damp.velocity_y,s.__damp.velocity_z,s.__damp.velocity_w),Jn.copy(er).multiplyScalar(tl.dot(er)/er.dot(er)),s.__damp.velocity_x-=Jn.x,s.__damp.velocity_y-=Jn.y,s.__damp.velocity_z-=Jn.z,s.__damp.velocity_w-=Jn.w,t.set(er.x,er.y,er.z,er.w),rl||nl||ol||il}var eo=new Wp,al,sl,cl;function sv(t,e,r,n,o,i,a){return Array.isArray(e)?eo.set(e[0],e[1],e[2]):eo.copy(e),al=Te(t,"radius",eo.radius,r,n,o,i,a),sl=un(t,"phi",eo.phi,r,n,o,i,a),cl=un(t,"theta",eo.theta,r,n,o,i,a),al||sl||cl}var No=new vl,ll=new jr,ul=new to,fl=new jr,ml,dl,hl;function cv(t,e,r,n,o,i,a){var s=t;return s.__damp===void 0&&(s.__damp={position:new jr,rotation:new to,scale:new jr},t.decompose(s.__damp.position,s.__damp.rotation,s.__damp.scale)),Array.isArray(e)?No.set.apply(No,va(e)):No.copy(e),No.decompose(ll,ul,fl),ml=ya(s.__damp.position,ll,r,n,o,i,a),dl=Go(s.__damp.rotation,ul,r,n,o,i,a),hl=ya(s.__damp.scale,fl,r,n,o,i,a),t.compose(s.__damp.position,s.__damp.rotation,s.__damp.scale),ml||dl||hl}var qo=Object.freeze({__proto__:null,rsqw:qp,exp:gl,linear:$p,sine:Kp,cubic:Xp,quint:Yp,circ:Zp,quart:Qp,expo:Jp,damp:Te,dampLookAt:rv,dampAngle:un,damp2:nv,damp3:ya,damp4:ov,dampE:iv,dampC:av,dampQ:Go,dampS:sv,dampM:cv});import*as tr from"three";import{Vector3 as wE,Vector2 as bE}from"three";import"three";var Ea=te.createContext(null);function $o(){return te.useContext(Ea)}function Rl({eps:t=1e-5,enabled:e=!0,infinite:r,horizontal:n,pages:o=1,distance:i=1,damping:a=.25,maxSpeed:s=1/0,prepend:l=!1,style:c={},children:u}){let{get:f,setEvents:m,gl:d,size:g,invalidate:h,events:p}=xa(),[v]=te.useState(()=>document.createElement("div")),[y]=te.useState(()=>document.createElement("div")),[x]=te.useState(()=>document.createElement("div")),w=d.domElement.parentNode,R=te.useRef(0),E=te.useMemo(()=>({el:v,eps:t,fill:y,fixed:x,horizontal:n,damping:a,offset:0,delta:0,scroll:R,pages:o,range(T,_,P=0){let I=T-P,O=I+_+P*2;return this.offset<I?0:this.offset>O?1:(this.offset-I)/(O-I)},curve(T,_,P=0){return Math.sin(this.range(T,_,P)*Math.PI)},visible(T,_,P=0){let I=T-P,O=I+_+P*2;return this.offset>=I&&this.offset<=O}}),[t,a,n,o]);te.useEffect(()=>{v.style.position="absolute",v.style.width="100%",v.style.height="100%",v.style[n?"overflowX":"overflowY"]="auto",v.style[n?"overflowY":"overflowX"]="hidden",v.style.top="0px",v.style.left="0px";for(let _ in c)v.style[_]=c[_];x.style.position="sticky",x.style.top="0px",x.style.left="0px",x.style.width="100%",x.style.height="100%",x.style.overflow="hidden",v.appendChild(x),y.style.height=n?"100%":`${o*i*100}%`,y.style.width=n?`${o*i*100}%`:"100%",y.style.pointerEvents="none",v.appendChild(y),l?w.prepend(v):w.appendChild(v),v[n?"scrollLeft":"scrollTop"]=1;let M=p.connected||d.domElement;requestAnimationFrame(()=>p.connect==null?void 0:p.connect(v));let T=f().events.compute;return m({compute(_,P){let{left:I,top:O}=w.getBoundingClientRect(),H=_.clientX-I,k=_.clientY-O;P.pointer.set(H/P.size.width*2-1,-(k/P.size.height)*2+1),P.raycaster.setFromCamera(P.pointer,P.camera)}}),()=>{w.removeChild(v),m({compute:T}),p.connect==null||p.connect(M)}},[o,i,n,v,y,x,w]),te.useEffect(()=>{if(p.connected===v){let M=g[n?"width":"height"],T=v[n?"scrollWidth":"scrollHeight"],_=T-M,P=0,I=!0,O=!0,H=()=>{if(!(!e||O)&&(h(),P=v[n?"scrollLeft":"scrollTop"],R.current=P/_,r)){if(!I){if(P>=_){let Y=1-E.offset;v[n?"scrollLeft":"scrollTop"]=1,R.current=E.offset=-Y,I=!0}else if(P<=0){let Y=1+E.offset;v[n?"scrollLeft":"scrollTop"]=T,R.current=E.offset=Y,I=!0}}I&&setTimeout(()=>I=!1,40)}};v.addEventListener("scroll",H,{passive:!0}),requestAnimationFrame(()=>O=!1);let k=Y=>v.scrollLeft+=Y.deltaY/2;return n&&v.addEventListener("wheel",k,{passive:!0}),()=>{v.removeEventListener("scroll",H),n&&v.removeEventListener("wheel",k)}}},[v,p,g,r,E,h,n,e]);let S=0;return Ra((M,T)=>{S=E.offset,qo.damp(E,"offset",R.current,a,T,s,void 0,t),qo.damp(E,"delta",Math.abs(S-E.offset),a,T,s,void 0,t),E.delta>t&&h()}),te.createElement(Ea.Provider,{value:E},u)}var lv=te.forwardRef(({children:t},e)=>{let r=te.useRef(null);te.useImperativeHandle(e,()=>r.current,[]);let n=$o(),{width:o,height:i}=xa(a=>a.viewport);return Ra(()=>{r.current.position.x=n.horizontal?-o*(n.pages-1)*n.offset:0,r.current.position.y=n.horizontal?0:i*(n.pages-1)*n.offset}),te.createElement("group",{ref:r},t)}),uv=te.forwardRef(({children:t,style:e,...r},n)=>{let o=$o(),i=te.useRef(null);te.useImperativeHandle(n,()=>i.current,[]);let{width:a,height:s}=xa(u=>u.size),l=te.useContext(yl),c=te.useMemo(()=>xl.createRoot(o.fixed),[o.fixed]);return Ra(()=>{o.delta>o.eps&&(i.current.style.transform=`translate3d(${o.horizontal?-a*(o.pages-1)*o.offset:0}px,${o.horizontal?0:s*(o.pages-1)*-o.offset}px,0)`)}),c.render(te.createElement("div",C({ref:i,style:{...e,position:"absolute",top:0,left:0,willChange:"transform"}},r),te.createElement(Ea.Provider,{value:o},te.createElement(yl.Provider,{value:l},t)))),null}),El=te.forwardRef(({html:t,...e},r)=>te.createElement(t?uv:lv,C({ref:r},e)));import*as or from"react";import{MathUtils as mi}from"three";import{useThree as Za}from"@react-three/fiber";import{applyProps as C0,addEffect as D0}from"@react-three/fiber";var ba=no(),F=t=>ro(t,ba),Sa=no();F.write=t=>ro(t,Sa);var Ko=no();F.onStart=t=>ro(t,Ko);var Ma=no();F.onFrame=t=>ro(t,Ma);var _a=no();F.onFinish=t=>ro(t,_a);var fn=[];F.setTimeout=(t,e)=>{let r=F.now()+e,n=()=>{let i=fn.findIndex(a=>a.cancel==n);~i&&fn.splice(i,1),dr-=~i?1:0},o={time:r,handler:t,cancel:n};return fn.splice(wl(r),0,o),dr+=1,bl(),o};var wl=t=>~(~fn.findIndex(e=>e.time>t)||~fn.length);F.cancel=t=>{Ko.delete(t),Ma.delete(t),_a.delete(t),ba.delete(t),Sa.delete(t)};F.sync=t=>{wa=!0,F.batchedUpdates(t),wa=!1};F.throttle=t=>{let e;function r(){try{t(...e)}finally{e=null}}function n(...o){e=o,F.onStart(r)}return n.handler=t,n.cancel=()=>{Ko.delete(r),e=null},n};var Ta=typeof window<"u"?window.requestAnimationFrame:(()=>{});F.use=t=>Ta=t;F.now=typeof performance<"u"?()=>performance.now():Date.now;F.batchedUpdates=t=>t();F.catch=console.error;F.frameLoop="always";F.advance=()=>{F.frameLoop!=="demand"?console.warn("Cannot call the manual advancement of rafz whilst frameLoop is not set as demand"):Ml()};var mr=-1,dr=0,wa=!1;function ro(t,e){wa?(e.delete(t),t(0)):(e.add(t),bl())}function bl(){mr<0&&(mr=0,F.frameLoop!=="demand"&&Ta(Sl))}function fv(){mr=-1}function Sl(){~mr&&(Ta(Sl),F.batchedUpdates(Ml))}function Ml(){let t=mr;mr=F.now();let e=wl(mr);if(e&&(_l(fn.splice(0,e),r=>r.handler()),dr-=e),!dr){fv();return}Ko.flush(),ba.flush(t?Math.min(64,mr-t):16.667),Ma.flush(),Sa.flush(),_a.flush()}function no(){let t=new Set,e=t;return{add(r){dr+=e==t&&!t.has(r)?1:0,t.add(r)},delete(r){return dr-=e==t&&t.has(r)?1:0,t.delete(r)},flush(r){e.size&&(t=new Set,dr-=e.size,_l(e,n=>n(r)&&t.add(n)),dr+=t.size,e=t)}}}function _l(t,e){t.forEach(r=>{try{e(r)}catch(n){F.catch(n)}})}import{useRef as o2}from"react";import{useState as zv}from"react";import{useRef as Uv}from"react";import{useEffect as Hv,useLayoutEffect as Vv}from"react";import{useEffect as Nv,useRef as Gv,useState as Wv}from"react";import{useEffect as $v}from"react";import{useEffect as Xv,useRef as Yv}from"react";import{useState as m2}from"react";var mv=Object.defineProperty,dv=(t,e)=>{for(var r in e)mv(t,r,{get:e[r],enumerable:!0})},Pe={};dv(Pe,{assign:()=>hv,colors:()=>hr,createStringInterpolator:()=>Oa,skipAnimation:()=>Bl,to:()=>Fl,willAdvance:()=>La});function ri(){}var kl=(t,e,r)=>Object.defineProperty(t,e,{value:r,writable:!0,configurable:!0}),A={arr:Array.isArray,obj:t=>!!t&&t.constructor.name==="Object",fun:t=>typeof t=="function",str:t=>typeof t=="string",num:t=>typeof t=="number",und:t=>t===void 0};function bt(t,e){if(A.arr(t)){if(!A.arr(e)||t.length!==e.length)return!1;for(let r=0;r<t.length;r++)if(t[r]!==e[r])return!1;return!0}return t===e}var W=(t,e)=>t.forEach(e);function We(t,e,r){if(A.arr(t)){for(let n=0;n<t.length;n++)e.call(r,t[n],`${n}`);return}for(let n in t)t.hasOwnProperty(n)&&e.call(r,t[n],n)}var Le=t=>A.und(t)?[]:A.arr(t)?t:[t];function Nr(t,e){if(t.size){let r=Array.from(t);t.clear(),W(r,e)}}var Gr=(t,...e)=>Nr(t,r=>r(...e)),Ia=()=>typeof window>"u"||!window.navigator||/ServerSideRendering|^Deno\//.test(window.navigator.userAgent),Oa,Fl,hr=null,Bl=!1,La=ri,hv=t=>{t.to&&(Fl=t.to),t.now&&(F.now=t.now),t.colors!==void 0&&(hr=t.colors),t.skipAnimation!=null&&(Bl=t.skipAnimation),t.createStringInterpolator&&(Oa=t.createStringInterpolator),t.requestAnimationFrame&&F.use(t.requestAnimationFrame),t.batchedUpdates&&(F.batchedUpdates=t.batchedUpdates),t.willAdvance&&(La=t.willAdvance),t.frameLoop&&(F.frameLoop=t.frameLoop)},oo=new Set,dt=[],Pa=[],Jo=0,rr={get idle(){return!oo.size&&!dt.length},start(t){Jo>t.priority?(oo.add(t),F.onStart(pv)):(zl(t),F(Da))},advance:Da,sort(t){if(Jo)F.onFrame(()=>rr.sort(t));else{let e=dt.indexOf(t);~e&&(dt.splice(e,1),Ul(t))}},clear(){dt=[],oo.clear()}};function pv(){oo.forEach(zl),oo.clear(),F(Da)}function zl(t){dt.includes(t)||Ul(t)}function Ul(t){dt.splice(vv(dt,e=>e.priority>t.priority),0,t)}function Da(t){let e=Pa;for(let r=0;r<dt.length;r++){let n=dt[r];Jo=n.priority,n.idle||(La(n),n.advance(t),n.idle||e.push(n))}return Jo=0,Pa=dt,Pa.length=0,dt=e,dt.length>0}function vv(t,e){let r=t.findIndex(e);return r<0?t.length:r}var gv=(t,e,r)=>Math.min(Math.max(r,t),e),Hl={transparent:0,aliceblue:4042850303,antiquewhite:4209760255,aqua:16777215,aquamarine:2147472639,azure:4043309055,beige:4126530815,bisque:4293182719,black:255,blanchedalmond:4293643775,blue:65535,blueviolet:2318131967,brown:2771004159,burlywood:3736635391,burntsienna:3934150143,cadetblue:1604231423,chartreuse:2147418367,chocolate:3530104575,coral:4286533887,cornflowerblue:1687547391,cornsilk:4294499583,crimson:3692313855,cyan:16777215,darkblue:35839,darkcyan:9145343,darkgoldenrod:3095792639,darkgray:2846468607,darkgreen:6553855,darkgrey:2846468607,darkkhaki:3182914559,darkmagenta:2332068863,darkolivegreen:1433087999,darkorange:4287365375,darkorchid:2570243327,darkred:2332033279,darksalmon:3918953215,darkseagreen:2411499519,darkslateblue:1211993087,darkslategray:793726975,darkslategrey:793726975,darkturquoise:13554175,darkviolet:2483082239,deeppink:4279538687,deepskyblue:12582911,dimgray:1768516095,dimgrey:1768516095,dodgerblue:512819199,firebrick:2988581631,floralwhite:4294635775,forestgreen:579543807,fuchsia:4278255615,gainsboro:3705462015,ghostwhite:4177068031,gold:4292280575,goldenrod:3668254975,gray:2155905279,green:8388863,greenyellow:2919182335,grey:2155905279,honeydew:4043305215,hotpink:4285117695,indianred:3445382399,indigo:1258324735,ivory:4294963455,khaki:4041641215,lavender:3873897215,lavenderblush:4293981695,lawngreen:2096890111,lemonchiffon:4294626815,lightblue:2916673279,lightcoral:4034953471,lightcyan:3774873599,lightgoldenrodyellow:4210742015,lightgray:3553874943,lightgreen:2431553791,lightgrey:3553874943,lightpink:4290167295,lightsalmon:4288707327,lightseagreen:548580095,lightskyblue:2278488831,lightslategray:2005441023,lightslategrey:2005441023,lightsteelblue:2965692159,lightyellow:4294959359,lime:16711935,limegreen:852308735,linen:4210091775,magenta:4278255615,maroon:2147483903,mediumaquamarine:1724754687,mediumblue:52735,mediumorchid:3126187007,mediumpurple:2473647103,mediumseagreen:1018393087,mediumslateblue:2070474495,mediumspringgreen:16423679,mediumturquoise:1221709055,mediumvioletred:3340076543,midnightblue:421097727,mintcream:4127193855,mistyrose:4293190143,moccasin:4293178879,navajowhite:4292783615,navy:33023,oldlace:4260751103,olive:2155872511,olivedrab:1804477439,orange:4289003775,orangered:4282712319,orchid:3664828159,palegoldenrod:4008225535,palegreen:2566625535,paleturquoise:2951671551,palevioletred:3681588223,papayawhip:4293907967,peachpuff:4292524543,peru:3448061951,pink:4290825215,plum:3718307327,powderblue:2967529215,purple:2147516671,rebeccapurple:1714657791,red:4278190335,rosybrown:3163525119,royalblue:1097458175,saddlebrown:2336560127,salmon:4202722047,sandybrown:4104413439,seagreen:780883967,seashell:4294307583,sienna:2689740287,silver:3233857791,skyblue:2278484991,slateblue:1784335871,slategray:1887473919,slategrey:1887473919,snow:4294638335,springgreen:16744447,steelblue:1182971135,tan:3535047935,teal:8421631,thistle:3636451583,tomato:4284696575,turquoise:1088475391,violet:4001558271,wheat:4125012991,white:4294967295,whitesmoke:4126537215,yellow:4294902015,yellowgreen:2597139199},wt="[-+]?\\d*\\.?\\d+",ei=wt+"%";function ni(...t){return"\\(\\s*("+t.join(")\\s*,\\s*(")+")\\s*\\)"}var yv=new RegExp("rgb"+ni(wt,wt,wt)),xv=new RegExp("rgba"+ni(wt,wt,wt,wt)),Rv=new RegExp("hsl"+ni(wt,ei,ei)),Ev=new RegExp("hsla"+ni(wt,ei,ei,wt)),wv=/^#([0-9a-fA-F]{1})([0-9a-fA-F]{1})([0-9a-fA-F]{1})$/,bv=/^#([0-9a-fA-F]{1})([0-9a-fA-F]{1})([0-9a-fA-F]{1})([0-9a-fA-F]{1})$/,Sv=/^#([0-9a-fA-F]{6})$/,Mv=/^#([0-9a-fA-F]{8})$/;function _v(t){let e;return typeof t=="number"?t>>>0===t&&t>=0&&t<=4294967295?t:null:(e=Sv.exec(t))?parseInt(e[1]+"ff",16)>>>0:hr&&hr[t]!==void 0?hr[t]:(e=yv.exec(t))?(mn(e[1])<<24|mn(e[2])<<16|mn(e[3])<<8|255)>>>0:(e=xv.exec(t))?(mn(e[1])<<24|mn(e[2])<<16|mn(e[3])<<8|Al(e[4]))>>>0:(e=wv.exec(t))?parseInt(e[1]+e[1]+e[2]+e[2]+e[3]+e[3]+"ff",16)>>>0:(e=Mv.exec(t))?parseInt(e[1],16)>>>0:(e=bv.exec(t))?parseInt(e[1]+e[1]+e[2]+e[2]+e[3]+e[3]+e[4]+e[4],16)>>>0:(e=Rv.exec(t))?(Tl(Pl(e[1]),Xo(e[2]),Xo(e[3]))|255)>>>0:(e=Ev.exec(t))?(Tl(Pl(e[1]),Xo(e[2]),Xo(e[3]))|Al(e[4]))>>>0:null}function Aa(t,e,r){return r<0&&(r+=1),r>1&&(r-=1),r<1/6?t+(e-t)*6*r:r<1/2?e:r<2/3?t+(e-t)*(2/3-r)*6:t}function Tl(t,e,r){let n=r<.5?r*(1+e):r+e-r*e,o=2*r-n,i=Aa(o,n,t+1/3),a=Aa(o,n,t),s=Aa(o,n,t-1/3);return Math.round(i*255)<<24|Math.round(a*255)<<16|Math.round(s*255)<<8}function mn(t){let e=parseInt(t,10);return e<0?0:e>255?255:e}function Pl(t){return(parseFloat(t)%360+360)%360/360}function Al(t){let e=parseFloat(t);return e<0?0:e>1?255:Math.round(e*255)}function Xo(t){let e=parseFloat(t);return e<0?0:e>100?1:e/100}function Cl(t){let e=_v(t);if(e===null)return t;e=e||0;let r=(e&4278190080)>>>24,n=(e&16711680)>>>16,o=(e&65280)>>>8,i=(e&255)/255;return`rgba(${r}, ${n}, ${o}, ${i})`}var pr=(t,e,r)=>{if(A.fun(t))return t;if(A.arr(t))return pr({range:t,output:e,extrapolate:r});if(A.str(t.output[0]))return Oa(t);let n=t,o=n.output,i=n.range||[0,1],a=n.extrapolateLeft||n.extrapolate||"extend",s=n.extrapolateRight||n.extrapolate||"extend",l=n.easing||(c=>c);return c=>{let u=Pv(c,i);return Tv(c,i[u],i[u+1],o[u],o[u+1],l,a,s,n.map)}};function Tv(t,e,r,n,o,i,a,s,l){let c=l?l(t):t;if(c<e){if(a==="identity")return c;a==="clamp"&&(c=e)}if(c>r){if(s==="identity")return c;s==="clamp"&&(c=r)}return n===o?n:e===r?t<=e?n:o:(e===-1/0?c=-c:r===1/0?c=c-e:c=(c-e)/(r-e),c=i(c),n===-1/0?c=-c:o===1/0?c=c+n:c=c*(o-n)+n,c)}function Pv(t,e){for(var r=1;r<e.length-1&&!(e[r]>=t);++r);return r-1}var Av=(t,e="end")=>r=>{r=e==="end"?Math.min(r,.999):Math.max(r,.001);let n=r*t,o=e==="end"?Math.floor(n):Math.ceil(n);return gv(0,1,o/t)},ti=1.70158,Yo=ti*1.525,Dl=ti+1,Il=2*Math.PI/3,Ol=2*Math.PI/4.5,Zo=t=>t<1/2.75?7.5625*t*t:t<2/2.75?7.5625*(t-=1.5/2.75)*t+.75:t<2.5/2.75?7.5625*(t-=2.25/2.75)*t+.9375:7.5625*(t-=2.625/2.75)*t+.984375,ka={linear:t=>t,easeInQuad:t=>t*t,easeOutQuad:t=>1-(1-t)*(1-t),easeInOutQuad:t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,easeInCubic:t=>t*t*t,easeOutCubic:t=>1-Math.pow(1-t,3),easeInOutCubic:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,easeInQuart:t=>t*t*t*t,easeOutQuart:t=>1-Math.pow(1-t,4),easeInOutQuart:t=>t<.5?8*t*t*t*t:1-Math.pow(-2*t+2,4)/2,easeInQuint:t=>t*t*t*t*t,easeOutQuint:t=>1-Math.pow(1-t,5),easeInOutQuint:t=>t<.5?16*t*t*t*t*t:1-Math.pow(-2*t+2,5)/2,easeInSine:t=>1-Math.cos(t*Math.PI/2),easeOutSine:t=>Math.sin(t*Math.PI/2),easeInOutSine:t=>-(Math.cos(Math.PI*t)-1)/2,easeInExpo:t=>t===0?0:Math.pow(2,10*t-10),easeOutExpo:t=>t===1?1:1-Math.pow(2,-10*t),easeInOutExpo:t=>t===0?0:t===1?1:t<.5?Math.pow(2,20*t-10)/2:(2-Math.pow(2,-20*t+10))/2,easeInCirc:t=>1-Math.sqrt(1-Math.pow(t,2)),easeOutCirc:t=>Math.sqrt(1-Math.pow(t-1,2)),easeInOutCirc:t=>t<.5?(1-Math.sqrt(1-Math.pow(2*t,2)))/2:(Math.sqrt(1-Math.pow(-2*t+2,2))+1)/2,easeInBack:t=>Dl*t*t*t-ti*t*t,easeOutBack:t=>1+Dl*Math.pow(t-1,3)+ti*Math.pow(t-1,2),easeInOutBack:t=>t<.5?Math.pow(2*t,2)*((Yo+1)*2*t-Yo)/2:(Math.pow(2*t-2,2)*((Yo+1)*(t*2-2)+Yo)+2)/2,easeInElastic:t=>t===0?0:t===1?1:-Math.pow(2,10*t-10)*Math.sin((t*10-10.75)*Il),easeOutElastic:t=>t===0?0:t===1?1:Math.pow(2,-10*t)*Math.sin((t*10-.75)*Il)+1,easeInOutElastic:t=>t===0?0:t===1?1:t<.5?-(Math.pow(2,20*t-10)*Math.sin((20*t-11.125)*Ol))/2:Math.pow(2,-20*t+10)*Math.sin((20*t-11.125)*Ol)/2+1,easeInBounce:t=>1-Zo(1-t),easeOutBounce:Zo,easeInOutBounce:t=>t<.5?(1-Zo(1-2*t))/2:(1+Zo(2*t-1))/2,steps:Av},io=Symbol.for("FluidValue.get"),dn=Symbol.for("FluidValue.observers"),it=t=>!!(t&&t[io]),Ve=t=>t&&t[io]?t[io]():t,Fa=t=>t[dn]||null;function Cv(t,e){t.eventObserved?t.eventObserved(e):t(e)}function Wr(t,e){let r=t[dn];r&&r.forEach(n=>{Cv(n,e)})}var Vl=class{constructor(t){if(!t&&!(t=this.get))throw Error("Unknown getter");Dv(this,t)}},Dv=(t,e)=>jl(t,io,e);function nr(t,e){if(t[io]){let r=t[dn];r||jl(t,dn,r=new Set),r.has(e)||(r.add(e),t.observerAdded&&t.observerAdded(r.size,e))}return e}function qr(t,e){let r=t[dn];if(r&&r.has(e)){let n=r.size-1;n?r.delete(e):t[dn]=null,t.observerRemoved&&t.observerRemoved(n,e)}}var jl=(t,e,r)=>Object.defineProperty(t,e,{value:r,writable:!0,configurable:!0}),Qo=/[+\-]?(?:0|[1-9]\d*)(?:\.\d*)?(?:[eE][+\-]?\d+)?/g,Iv=/(#(?:[0-9a-f]{2}){2,4}|(#[0-9a-f]{3})|(rgb|hsl)a?\((-?\d+%?[,\s]+){2,3}\s*[\d\.]+%?\))/gi,Ll=new RegExp(`(${Qo.source})(%|[a-z]+)`,"i"),Ov=/rgba\(([0-9\.-]+), ([0-9\.-]+), ([0-9\.-]+), ([0-9\.-]+)\)/gi,oi=/var\((--[a-zA-Z0-9-_]+),? ?([a-zA-Z0-9 ()%#.,-]+)?\)/,Nl=t=>{let[e,r]=Lv(t);if(!e||Ia())return t;let n=window.getComputedStyle(document.documentElement).getPropertyValue(e);if(n)return n.trim();if(r&&r.startsWith("--")){let o=window.getComputedStyle(document.documentElement).getPropertyValue(r);return o||t}else{if(r&&oi.test(r))return Nl(r);if(r)return r}return t},Lv=t=>{let e=oi.exec(t);if(!e)return[,];let[,r,n]=e;return[r,n]},Ca,kv=(t,e,r,n,o)=>`rgba(${Math.round(e)}, ${Math.round(r)}, ${Math.round(n)}, ${o})`,ii=t=>{Ca||(Ca=hr?new RegExp(`(${Object.keys(hr).join("|")})(?!\\w)`,"g"):/^\b$/);let e=t.output.map(i=>Ve(i).replace(oi,Nl).replace(Iv,Cl).replace(Ca,Cl)),r=e.map(i=>i.match(Qo).map(Number)),o=r[0].map((i,a)=>r.map(s=>{if(!(a in s))throw Error('The arity of each "output" value must be equal');return s[a]})).map(i=>pr({...t,output:i}));return i=>{let a=!Ll.test(e[0])&&e.find(l=>Ll.test(l))?.replace(Qo,""),s=0;return e[0].replace(Qo,()=>`${o[s++](i)}${a||""}`).replace(Ov,kv)}},Ba="react-spring: ",Gl=t=>{let e=t,r=!1;if(typeof e!="function")throw new TypeError(`${Ba}once requires a function parameter`);return(...n)=>{r||(e(...n),r=!0)}},Fv=Gl(console.warn);function za(){Fv(`${Ba}The "interpolate" function is deprecated in v9 (use "to" instead)`)}var Bv=Gl(console.warn);function Wl(){Bv(`${Ba}Directly calling start instead of using the api object is deprecated in v9 (use ".start" instead), this will be removed in later 0.X.0 versions`)}function vr(t){return A.str(t)&&(t[0]=="#"||/\d/.test(t)||!Ia()&&oi.test(t)||t in(hr||{}))}var ht=Ia()?Hv:Vv,jv=()=>{let t=Uv(!1);return ht(()=>(t.current=!0,()=>{t.current=!1}),[]),t};function ao(){let t=zv()[1],e=jv();return()=>{e.current&&t(Math.random())}}function ql(t,e){let[r]=Wv(()=>({inputs:e,result:t()})),n=Gv(),o=n.current,i=o;return i?e&&i.inputs&&qv(e,i.inputs)||(i={inputs:e,result:t()}):i=r,Nv(()=>{n.current=i,o==r&&(r.inputs=r.result=void 0)},[i]),i.result}function qv(t,e){if(t.length!==e.length)return!1;for(let r=0;r<t.length;r++)if(t[r]!==e[r])return!1;return!0}var hn=t=>$v(t,Kv),Kv=[];function ai(t){let e=Yv();return Xv(()=>{e.current=t}),e.current}import{useContext as m0,useMemo as ci,useRef as tu}from"react";import*as Jl from"react";import{forwardRef as Jv,useRef as $l,useCallback as e0,useEffect as t0}from"react";var so=Symbol.for("Animated:node"),Zv=t=>!!t&&t[so]===t,at=t=>t&&t[so],co=(t,e)=>kl(t,so,e),pn=t=>t&&t[so]&&t[so].getPayload(),Zl=class{constructor(){co(this,this)}getPayload(){return this.payload||[]}},vn=class extends Zl{constructor(t){super(),this._value=t,this.done=!0,this.durationProgress=0,A.num(this._value)&&(this.lastPosition=this._value)}static create(t){return new vn(t)}getPayload(){return[this]}getValue(){return this._value}setValue(t,e){return A.num(t)&&(this.lastPosition=t,e&&(t=Math.round(t/e)*e,this.done&&(this.lastPosition=t))),this._value===t?!1:(this._value=t,!0)}reset(){let{done:t}=this;this.done=!1,A.num(this._value)&&(this.elapsedTime=0,this.durationProgress=0,this.lastPosition=this._value,t&&(this.lastVelocity=null),this.v0=null)}},gn=class extends vn{constructor(t){super(0),this._string=null,this._toString=pr({output:[t,t]})}static create(t){return new gn(t)}getValue(){let t=this._string;return t??(this._string=this._toString(this._value))}setValue(t){if(A.str(t)){if(t==this._string)return!1;this._string=t,this._value=1}else if(super.setValue(t))this._string=null;else return!1;return!0}reset(t){t&&(this._toString=pr({output:[this.getValue(),t]})),this._value=0,super.reset()}},si={dependencies:null},Ua=class extends Zl{constructor(t){super(),this.source=t,this.setValue(t)}getValue(t){let e={};return We(this.source,(r,n)=>{Zv(r)?e[n]=r.getValue(t):it(r)?e[n]=Ve(r):t||(e[n]=r)}),e}setValue(t){this.source=t,this.payload=this._makePayload(t)}reset(){this.payload&&W(this.payload,t=>t.reset())}_makePayload(t){if(t){let e=new Set;return We(t,this._addToPayload,e),Array.from(e)}}_addToPayload(t){si.dependencies&&it(t)&&si.dependencies.add(t);let e=pn(t);e&&W(e,r=>this.add(r))}},Ql=class extends Ua{constructor(t){super(t)}static create(t){return new Ql(t)}getValue(){return this.source.map(t=>t.getValue())}setValue(t){let e=this.getPayload();return t.length==e.length?e.map((r,n)=>r.setValue(t[n])).some(Boolean):(super.setValue(t.map(Qv)),!0)}};function Qv(t){return(vr(t)?gn:vn).create(t)}function lo(t){let e=at(t);return e?e.constructor:A.arr(t)?Ql:vr(t)?gn:vn}var Kl=(t,e)=>{let r=!A.fun(t)||t.prototype&&t.prototype.isReactComponent;return Jv((n,o)=>{let i=$l(null),a=r&&e0(g=>{i.current=o0(o,g)},[o]),[s,l]=n0(n,e),c=ao(),u=()=>{let g=i.current;if(r&&!g)return;(g?e.applyAnimatedValues(g,s.getValue(!0)):!1)===!1&&c()},f=new r0(u,l),m=$l();ht(()=>(m.current=f,W(l,g=>nr(g,f)),()=>{m.current&&(W(m.current.deps,g=>qr(g,m.current)),F.cancel(m.current.update))})),t0(u,[]),hn(()=>()=>{let g=m.current;W(g.deps,h=>qr(h,g))});let d=e.getComponentProps(s.getValue());return Jl.createElement(t,{...d,ref:a})})},r0=class{constructor(t,e){this.update=t,this.deps=e}eventObserved(t){t.type=="change"&&F.write(this.update)}};function n0(t,e){let r=new Set;return si.dependencies=r,t.style&&(t={...t,style:e.createAnimatedStyle(t.style)}),t=new Ua(t),si.dependencies=null,[t,r]}function o0(t,e){return t&&(A.fun(t)?t(e):t.current=e),e}var Xl=Symbol.for("AnimatedComponent"),eu=(t,{applyAnimatedValues:e=()=>!1,createAnimatedStyle:r=o=>new Ua(o),getComponentProps:n=o=>o}={})=>{let o={applyAnimatedValues:e,createAnimatedStyle:r,getComponentProps:n},i=a=>{let s=Yl(a)||"Anonymous";return A.str(a)?a=i[a]||(i[a]=Kl(a,o)):a=a[Xl]||(a[Xl]=Kl(a,o)),a.displayName=`Animated(${s})`,a};return We(t,(a,s)=>{A.arr(t)&&(s=Yl(a)),i[s]=i(a)}),{animated:i}},Yl=t=>A.str(t)?t:t&&A.str(t.displayName)?t.displayName:A.fun(t)&&t.name||null;import*as ui from"react";import{useContext as S0}from"react";import{useState as ew}from"react";import*as _u from"react";import{useContext as ow,useRef as iw,useMemo as aw}from"react";import{useRef as fw,useState as mw}from"react";function $r(t,...e){return A.fun(t)?t(...e):t}var ho=(t,e)=>t===!0||!!(e&&t&&(A.fun(t)?t(e):Le(t).includes(e))),mu=(t,e)=>A.obj(t)?e&&t[e]:t,du=(t,e)=>t.default===!0?t[e]:t.default?t.default[e]:void 0,i0=t=>t,Ka=(t,e=i0)=>{let r=a0;t.default&&t.default!==!0&&(t=t.default,r=Object.keys(t));let n={};for(let o of r){let i=e(t[o],o);A.und(i)||(n[o]=i)}return n},a0=["config","onProps","onStart","onChange","onPause","onResume","onRest"],s0={config:1,from:1,to:1,ref:1,loop:1,reset:1,pause:1,cancel:1,reverse:1,immediate:1,default:1,delay:1,onProps:1,onStart:1,onChange:1,onPause:1,onResume:1,onRest:1,onResolve:1,items:1,trail:1,sort:1,expires:1,initial:1,enter:1,update:1,leave:1,children:1,onDestroyed:1,keys:1,callId:1,parentId:1};function c0(t){let e={},r=0;if(We(t,(n,o)=>{s0[o]||(e[o]=n,r++)}),r)return e}function hu(t){let e=c0(t);if(e){let r={to:e};return We(t,(n,o)=>o in e||(r[o]=n)),r}return{...t}}function po(t){return t=Ve(t),A.arr(t)?t.map(po):vr(t)?Pe.createStringInterpolator({range:[0,1],output:[t,t]})(1):t}function l0(t){for(let e in t)return!0;return!1}function ja(t){return A.fun(t)||A.arr(t)&&A.obj(t[0])}function u0(t,e){t.ref?.delete(t),e?.delete(t)}function f0(t,e){e&&t.ref!==e&&(t.ref?.delete(t),e.add(t),t.ref=e)}var d0={default:{tension:170,friction:26},gentle:{tension:120,friction:14},wobbly:{tension:180,friction:12},stiff:{tension:210,friction:20},slow:{tension:280,friction:60},molasses:{tension:280,friction:120}},Na={...d0.default,mass:1,damping:1,easing:ka.linear,clamp:!1},h0=class{constructor(){this.velocity=0,Object.assign(this,Na)}};function p0(t,e,r){r&&(r={...r},ru(r,e),e={...r,...e}),ru(t,e),Object.assign(t,e);for(let a in Na)t[a]==null&&(t[a]=Na[a]);let{frequency:n,damping:o}=t,{mass:i}=t;return A.und(n)||(n<.01&&(n=.01),o<0&&(o=0),t.tension=Math.pow(2*Math.PI/n,2)*i,t.friction=4*Math.PI*o*i/n),t}function ru(t,e){if(!A.und(e.decay))t.duration=void 0;else{let r=!A.und(e.tension)||!A.und(e.friction);(r||!A.und(e.frequency)||!A.und(e.damping)||!A.und(e.mass))&&(t.duration=void 0,t.decay=void 0),r&&(t.frequency=void 0)}}var nu=[],v0=class{constructor(){this.changed=!1,this.values=nu,this.toValues=null,this.fromValues=nu,this.config=new h0,this.immediate=!1}};function pu(t,{key:e,props:r,defaultProps:n,state:o,actions:i}){return new Promise((a,s)=>{let l,c,u=ho(r.cancel??n?.cancel,e);if(u)d();else{A.und(r.pause)||(o.paused=ho(r.pause,e));let g=n?.pause;g!==!0&&(g=o.paused||ho(g,e)),l=$r(r.delay||0,e),g?(o.resumeQueue.add(m),i.pause()):(i.resume(),m())}function f(){o.resumeQueue.add(m),o.timeouts.delete(c),c.cancel(),l=c.time-F.now()}function m(){l>0&&!Pe.skipAnimation?(o.delayed=!0,c=F.setTimeout(d,l),o.pauseQueue.add(f),o.timeouts.add(c)):d()}function d(){o.delayed&&(o.delayed=!1),o.pauseQueue.delete(f),o.timeouts.delete(c),t<=(o.cancelId||0)&&(u=!0);try{i.start({...r,callId:t,cancel:u},a)}catch(g){s(g)}}})}var Xa=(t,e)=>e.length==1?e[0]:e.some(r=>r.cancelled)?yn(t.get()):e.every(r=>r.noop)?vu(t.get()):St(t.get(),e.every(r=>r.finished)),vu=t=>({value:t,noop:!0,finished:!0,cancelled:!1}),St=(t,e,r=!1)=>({value:t,finished:e,cancelled:r}),yn=t=>({value:t,cancelled:!0,finished:!1});function gu(t,e,r,n){let{callId:o,parentId:i,onRest:a}=e,{asyncTo:s,promise:l}=r;return!i&&t===s&&!e.reset?l:r.promise=(async()=>{r.asyncId=o,r.asyncTo=t;let c=Ka(e,(p,v)=>v==="onRest"?void 0:p),u,f,m=new Promise((p,v)=>(u=p,f=v)),d=p=>{let v=o<=(r.cancelId||0)&&yn(n)||o!==r.asyncId&&St(n,!1);if(v)throw p.result=v,f(p),p},g=(p,v)=>{let y=new ou,x=new iu;return(async()=>{if(Pe.skipAnimation)throw vo(r),x.result=St(n,!1),f(x),x;d(y);let w=A.obj(p)?{...p}:{...v,to:p};w.parentId=o,We(c,(E,S)=>{A.und(w[S])&&(w[S]=E)});let R=await n.start(w);return d(y),r.paused&&await new Promise(E=>{r.resumeQueue.add(E)}),R})()},h;if(Pe.skipAnimation)return vo(r),St(n,!1);try{let p;A.arr(t)?p=(async v=>{for(let y of v)await g(y)})(t):p=Promise.resolve(t(g,n.stop.bind(n))),await Promise.all([p.then(u),m]),h=St(n.get(),!0,!1)}catch(p){if(p instanceof ou)h=p.result;else if(p instanceof iu)h=p.result;else throw p}finally{o==r.asyncId&&(r.asyncId=i,r.asyncTo=i?s:void 0,r.promise=i?l:void 0)}return A.fun(a)&&F.batchedUpdates(()=>{a(h,n,n.item)}),h})()}function vo(t,e){Nr(t.timeouts,r=>r.cancel()),t.pauseQueue.clear(),t.resumeQueue.clear(),t.asyncId=t.asyncTo=t.promise=void 0,e&&(t.cancelId=e)}var ou=class extends Error{constructor(){super("An async animation has been interrupted. You see this error because you forgot to use `await` or `.catch(...)` on its returned promise.")}},iu=class extends Error{constructor(){super("SkipAnimationSignal")}},Ga=t=>t instanceof Ya,g0=1,Ya=class extends Vl{constructor(){super(...arguments),this.id=g0++,this._priority=0}get priority(){return this._priority}set priority(t){this._priority!=t&&(this._priority=t,this._onPriorityChange(t))}get(){let t=at(this);return t&&t.getValue()}to(...t){return Pe.to(this,t)}interpolate(...t){return za(),Pe.to(this,t)}toJSON(){return this.get()}observerAdded(t){t==1&&this._attach()}observerRemoved(t){t==0&&this._detach()}_attach(){}_detach(){}_onChange(t,e=!1){Wr(this,{type:"change",parent:this,value:t,idle:e})}_onPriorityChange(t){this.idle||rr.sort(this),Wr(this,{type:"priority",parent:this,priority:t})}},Kr=Symbol.for("SpringPhase"),yu=1,Wa=2,qa=4,Ha=t=>(t[Kr]&yu)>0,gr=t=>(t[Kr]&Wa)>0,uo=t=>(t[Kr]&qa)>0,au=(t,e)=>e?t[Kr]|=Wa|yu:t[Kr]&=~Wa,su=(t,e)=>e?t[Kr]|=qa:t[Kr]&=~qa,y0=class extends Ya{constructor(t,e){if(super(),this.animation=new v0,this.defaultProps={},this._state={paused:!1,delayed:!1,pauseQueue:new Set,resumeQueue:new Set,timeouts:new Set},this._pendingCalls=new Set,this._lastCallId=0,this._lastToId=0,this._memoizedDuration=0,!A.und(t)||!A.und(e)){let r=A.obj(t)?{...t}:{...e,from:t};A.und(r.default)&&(r.default=!0),this.start(r)}}get idle(){return!(gr(this)||this._state.asyncTo)||uo(this)}get goal(){return Ve(this.animation.to)}get velocity(){let t=at(this);return t instanceof vn?t.lastVelocity||0:t.getPayload().map(e=>e.lastVelocity||0)}get hasAnimated(){return Ha(this)}get isAnimating(){return gr(this)}get isPaused(){return uo(this)}get isDelayed(){return this._state.delayed}advance(t){let e=!0,r=!1,n=this.animation,{toValues:o}=n,{config:i}=n,a=pn(n.to);!a&&it(n.to)&&(o=Le(Ve(n.to))),n.values.forEach((c,u)=>{if(c.done)return;let f=c.constructor==gn?1:a?a[u].lastPosition:o[u],m=n.immediate,d=f;if(!m){if(d=c.lastPosition,i.tension<=0){c.done=!0;return}let g=c.elapsedTime+=t,h=n.fromValues[u],p=c.v0!=null?c.v0:c.v0=A.arr(i.velocity)?i.velocity[u]:i.velocity,v,y=i.precision||(h==f?.005:Math.min(1,Math.abs(f-h)*.001));if(A.und(i.duration))if(i.decay){let x=i.decay===!0?.998:i.decay,w=Math.exp(-(1-x)*g);d=h+p/(1-x)*(1-w),m=Math.abs(c.lastPosition-d)<=y,v=p*w}else{v=c.lastVelocity==null?p:c.lastVelocity;let x=i.restVelocity||y/10,w=i.clamp?0:i.bounce,R=!A.und(w),E=h==f?c.v0>0:h<f,S,M=!1,T=1,_=Math.ceil(t/T);for(let P=0;P<_&&(S=Math.abs(v)>x,!(!S&&(m=Math.abs(f-d)<=y,m)));++P){R&&(M=d==f||d>f==E,M&&(v=-v*w,d=f));let I=-i.tension*1e-6*(d-f),O=-i.friction*.001*v,H=(I+O)/i.mass;v=v+H*T,d=d+v*T}}else{let x=1;i.duration>0&&(this._memoizedDuration!==i.duration&&(this._memoizedDuration=i.duration,c.durationProgress>0&&(c.elapsedTime=i.duration*c.durationProgress,g=c.elapsedTime+=t)),x=(i.progress||0)+g/this._memoizedDuration,x=x>1?1:x<0?0:x,c.durationProgress=x),d=h+i.easing(x)*(f-h),v=(d-c.lastPosition)/t,m=x==1}c.lastVelocity=v,Number.isNaN(d)&&(console.warn("Got NaN while animating:",this),m=!0)}a&&!a[u].done&&(m=!1),m?c.done=!0:e=!1,c.setValue(d,i.round)&&(r=!0)});let s=at(this),l=s.getValue();if(e){let c=Ve(n.to);(l!==c||r)&&!i.decay?(s.setValue(c),this._onChange(c)):r&&i.decay&&this._onChange(l),this._stop()}else r&&this._onChange(l)}set(t){return F.batchedUpdates(()=>{this._stop(),this._focus(t),this._set(t)}),this}pause(){this._update({pause:!0})}resume(){this._update({pause:!1})}finish(){if(gr(this)){let{to:t,config:e}=this.animation;F.batchedUpdates(()=>{this._onStart(),e.decay||this._set(t,!1),this._stop()})}return this}update(t){return(this.queue||(this.queue=[])).push(t),this}start(t,e){let r;return A.und(t)?(r=this.queue||[],this.queue=[]):r=[A.obj(t)?t:{...e,to:t}],Promise.all(r.map(n=>this._update(n))).then(n=>Xa(this,n))}stop(t){let{to:e}=this.animation;return this._focus(this.get()),vo(this._state,t&&this._lastCallId),F.batchedUpdates(()=>this._stop(e,t)),this}reset(){this._update({reset:!0})}eventObserved(t){t.type=="change"?this._start():t.type=="priority"&&(this.priority=t.priority+1)}_prepareNode(t){let e=this.key||"",{to:r,from:n}=t;r=A.obj(r)?r[e]:r,(r==null||ja(r))&&(r=void 0),n=A.obj(n)?n[e]:n,n==null&&(n=void 0);let o={to:r,from:n};return Ha(this)||(t.reverse&&([r,n]=[n,r]),n=Ve(n),A.und(n)?at(this)||this._set(r):this._set(n)),o}_update({...t},e){let{key:r,defaultProps:n}=this;t.default&&Object.assign(n,Ka(t,(a,s)=>/^on/.test(s)?mu(a,r):a)),lu(this,t,"onProps"),mo(this,"onProps",t,this);let o=this._prepareNode(t);if(Object.isFrozen(this))throw Error("Cannot animate a `SpringValue` object that is frozen. Did you forget to pass your component to `animated(...)` before animating its props?");let i=this._state;return pu(++this._lastCallId,{key:r,props:t,defaultProps:n,state:i,actions:{pause:()=>{uo(this)||(su(this,!0),Gr(i.pauseQueue),mo(this,"onPause",St(this,fo(this,this.animation.to)),this))},resume:()=>{uo(this)&&(su(this,!1),gr(this)&&this._resume(),Gr(i.resumeQueue),mo(this,"onResume",St(this,fo(this,this.animation.to)),this))},start:this._merge.bind(this,o)}}).then(a=>{if(t.loop&&a.finished&&!(e&&a.noop)){let s=xu(t);if(s)return this._update(s,!0)}return a})}_merge(t,e,r){if(e.cancel)return this.stop(!0),r(yn(this));let n=!A.und(t.to),o=!A.und(t.from);if(n||o)if(e.callId>this._lastToId)this._lastToId=e.callId;else return r(yn(this));let{key:i,defaultProps:a,animation:s}=this,{to:l,from:c}=s,{to:u=l,from:f=c}=t;o&&!n&&(!e.default||A.und(u))&&(u=f),e.reverse&&([u,f]=[f,u]);let m=!bt(f,c);m&&(s.from=f),f=Ve(f);let d=!bt(u,l);d&&this._focus(u);let g=ja(e.to),{config:h}=s,{decay:p,velocity:v}=h;(n||o)&&(h.velocity=0),e.config&&!g&&p0(h,$r(e.config,i),e.config!==a.config?$r(a.config,i):void 0);let y=at(this);if(!y||A.und(u))return r(St(this,!0));let x=A.und(e.reset)?o&&!e.default:!A.und(f)&&ho(e.reset,i),w=x?f:this.get(),R=po(u),E=A.num(R)||A.arr(R)||vr(R),S=!g&&(!E||ho(a.immediate||e.immediate,i));if(d){let P=lo(u);if(P!==y.constructor)if(S)y=this._set(R);else throw Error(`Cannot animate between ${y.constructor.name} and ${P.name}, as the "to" prop suggests`)}let M=y.constructor,T=it(u),_=!1;if(!T){let P=x||!Ha(this)&&m;(d||P)&&(_=bt(po(w),R),T=!_),(!bt(s.immediate,S)&&!S||!bt(h.decay,p)||!bt(h.velocity,v))&&(T=!0)}if(_&&gr(this)&&(s.changed&&!x?T=!0:T||this._stop(l)),!g&&((T||it(l))&&(s.values=y.getPayload(),s.toValues=it(u)?null:M==gn?[1]:Le(R)),s.immediate!=S&&(s.immediate=S,!S&&!x&&this._set(l)),T)){let{onRest:P}=s;W(R0,O=>lu(this,e,O));let I=St(this,fo(this,l));Gr(this._pendingCalls,I),this._pendingCalls.add(r),s.changed&&F.batchedUpdates(()=>{s.changed=!x,P?.(I,this),x?$r(a.onRest,I):s.onStart?.(I,this)})}x&&this._set(w),g?r(gu(e.to,e,this._state,this)):T?this._start():gr(this)&&!d?this._pendingCalls.add(r):r(vu(w))}_focus(t){let e=this.animation;t!==e.to&&(Fa(this)&&this._detach(),e.to=t,Fa(this)&&this._attach())}_attach(){let t=0,{to:e}=this.animation;it(e)&&(nr(e,this),Ga(e)&&(t=e.priority+1)),this.priority=t}_detach(){let{to:t}=this.animation;it(t)&&qr(t,this)}_set(t,e=!0){let r=Ve(t);if(!A.und(r)){let n=at(this);if(!n||!bt(r,n.getValue())){let o=lo(r);!n||n.constructor!=o?co(this,o.create(r)):n.setValue(r),n&&F.batchedUpdates(()=>{this._onChange(r,e)})}}return at(this)}_onStart(){let t=this.animation;t.changed||(t.changed=!0,mo(this,"onStart",St(this,fo(this,t.to)),this))}_onChange(t,e){e||(this._onStart(),$r(this.animation.onChange,t,this)),$r(this.defaultProps.onChange,t,this),super._onChange(t,e)}_start(){let t=this.animation;at(this).reset(Ve(t.to)),t.immediate||(t.fromValues=t.values.map(e=>e.lastPosition)),gr(this)||(au(this,!0),uo(this)||this._resume())}_resume(){Pe.skipAnimation?this.finish():rr.start(this)}_stop(t,e){if(gr(this)){au(this,!1);let r=this.animation;W(r.values,o=>{o.done=!0}),r.toValues&&(r.onChange=r.onPause=r.onResume=void 0),Wr(this,{type:"idle",parent:this});let n=e?yn(this.get()):St(this.get(),fo(this,t??r.to));Gr(this._pendingCalls,n),r.changed&&(r.changed=!1,mo(this,"onRest",n,this))}}};function fo(t,e){let r=po(e),n=po(t.get());return bt(n,r)}function xu(t,e=t.loop,r=t.to){let n=$r(e);if(n){let o=n!==!0&&hu(n),i=(o||t).reverse,a=!o||o.reset;return go({...t,loop:e,default:!1,pause:void 0,to:!i||ja(r)?r:void 0,from:a?t.from:void 0,reset:a,...o})}}function go(t){let{to:e,from:r}=t=hu(t),n=new Set;return A.obj(e)&&cu(e,n),A.obj(r)&&cu(r,n),t.keys=n.size?Array.from(n):null,t}function x0(t){let e=go(t);return A.und(e.default)&&(e.default=Ka(e)),e}function cu(t,e){We(t,(r,n)=>r!=null&&e.add(n))}var R0=["onStart","onRest","onChange","onPause","onResume"];function lu(t,e,r){t.animation[r]=e[r]!==du(e,r)?mu(e[r],t.key):void 0}function mo(t,e,...r){t.animation[e]?.(...r),t.defaultProps[e]?.(...r)}var E0=["onStart","onChange","onRest"],w0=1,b0=class{constructor(t,e){this.id=w0++,this.springs={},this.queue=[],this._lastAsyncId=0,this._active=new Set,this._changed=new Set,this._started=!1,this._state={paused:!1,pauseQueue:new Set,resumeQueue:new Set,timeouts:new Set},this._events={onStart:new Map,onChange:new Map,onRest:new Map},this._onFrame=this._onFrame.bind(this),e&&(this._flush=e),t&&this.start({default:!0,...t})}get idle(){return!this._state.asyncTo&&Object.values(this.springs).every(t=>t.idle&&!t.isDelayed&&!t.isPaused)}get item(){return this._item}set item(t){this._item=t}get(){let t={};return this.each((e,r)=>t[r]=e.get()),t}set(t){for(let e in t){let r=t[e];A.und(r)||this.springs[e].set(r)}}update(t){return t&&this.queue.push(go(t)),this}start(t){let{queue:e}=this;return t?e=Le(t).map(go):this.queue=[],this._flush?this._flush(this,e):(Su(this,e),$a(this,e))}stop(t,e){if(t!==!!t&&(e=t),e){let r=this.springs;W(Le(e),n=>r[n].stop(!!t))}else vo(this._state,this._lastAsyncId),this.each(r=>r.stop(!!t));return this}pause(t){if(A.und(t))this.start({pause:!0});else{let e=this.springs;W(Le(t),r=>e[r].pause())}return this}resume(t){if(A.und(t))this.start({pause:!1});else{let e=this.springs;W(Le(t),r=>e[r].resume())}return this}each(t){We(this.springs,t)}_onFrame(){let{onStart:t,onChange:e,onRest:r}=this._events,n=this._active.size>0,o=this._changed.size>0;(n&&!this._started||o&&!this._started)&&(this._started=!0,Nr(t,([s,l])=>{l.value=this.get(),s(l,this,this._item)}));let i=!n&&this._started,a=o||i&&r.size?this.get():null;o&&e.size&&Nr(e,([s,l])=>{l.value=a,s(l,this,this._item)}),i&&(this._started=!1,Nr(r,([s,l])=>{l.value=a,s(l,this,this._item)}))}eventObserved(t){if(t.type=="change")this._changed.add(t.parent),t.idle||this._active.add(t.parent);else if(t.type=="idle")this._active.delete(t.parent);else return;F.onFrame(this._onFrame)}};function $a(t,e){return Promise.all(e.map(r=>Ru(t,r))).then(r=>Xa(t,r))}async function Ru(t,e,r){let{keys:n,to:o,from:i,loop:a,onRest:s,onResolve:l}=e,c=A.obj(e.default)&&e.default;a&&(e.loop=!1),o===!1&&(e.to=null),i===!1&&(e.from=null);let u=A.arr(o)||A.fun(o)?o:void 0;u?(e.to=void 0,e.onRest=void 0,c&&(c.onRest=void 0)):W(E0,h=>{let p=e[h];if(A.fun(p)){let v=t._events[h];e[h]=({finished:y,cancelled:x})=>{let w=v.get(p);w?(y||(w.finished=!1),x&&(w.cancelled=!0)):v.set(p,{value:null,finished:y||!1,cancelled:x||!1})},c&&(c[h]=e[h])}});let f=t._state;e.pause===!f.paused?(f.paused=e.pause,Gr(e.pause?f.pauseQueue:f.resumeQueue)):f.paused&&(e.pause=!0);let m=(n||Object.keys(t.springs)).map(h=>t.springs[h].start(e)),d=e.cancel===!0||du(e,"cancel")===!0;(u||d&&f.asyncId)&&m.push(pu(++t._lastAsyncId,{props:e,state:f,actions:{pause:ri,resume:ri,start(h,p){d?(vo(f,t._lastAsyncId),p(yn(t))):(h.onRest=s,p(gu(u,h,f,t)))}}})),f.paused&&await new Promise(h=>{f.resumeQueue.add(h)});let g=Xa(t,await Promise.all(m));if(a&&g.finished&&!(r&&g.noop)){let h=xu(e,a,o);if(h)return Su(t,[h]),Ru(t,h,!0)}return l&&F.batchedUpdates(()=>l(g,t,t.item)),g}function uu(t,e){let r={...t.springs};return e&&W(Le(e),n=>{A.und(n.keys)&&(n=go(n)),A.obj(n.to)||(n={...n,to:void 0}),bu(r,n,o=>wu(o))}),Eu(t,r),r}function Eu(t,e){We(e,(r,n)=>{t.springs[n]||(t.springs[n]=r,nr(r,t))})}function wu(t,e){let r=new y0;return r.key=t,e&&nr(r,e),r}function bu(t,e,r){e.keys&&W(e.keys,n=>{(t[n]||(t[n]=r(n)))._prepareNode(e)})}function Su(t,e){W(e,r=>{bu(t.springs,r,n=>wu(n,t))})}var fi=({children:t,...e})=>{let r=S0(li),n=e.pause||!!r.pause,o=e.immediate||!!r.immediate;e=ql(()=>({pause:n,immediate:o}),[n,o]);let{Provider:i}=li;return ui.createElement(i,{value:e},t)},li=M0(fi,{});fi.Provider=li.Provider;fi.Consumer=li.Consumer;function M0(t,e){return Object.assign(t,ui.createContext(e)),t.Provider._context=t,t.Consumer._context=t,t}var _0=()=>{let t=[],e=function(n){Wl();let o=[];return W(t,(i,a)=>{if(A.und(n))o.push(i.start());else{let s=r(n,i,a);s&&o.push(i.start(s))}}),o};e.current=t,e.add=function(n){t.includes(n)||t.push(n)},e.delete=function(n){let o=t.indexOf(n);~o&&t.splice(o,1)},e.pause=function(){return W(t,n=>n.pause(...arguments)),this},e.resume=function(){return W(t,n=>n.resume(...arguments)),this},e.set=function(n){W(t,(o,i)=>{let a=A.fun(n)?n(i,o):n;a&&o.set(a)})},e.start=function(n){let o=[];return W(t,(i,a)=>{if(A.und(n))o.push(i.start());else{let s=this._getProps(n,i,a);s&&o.push(i.start(s))}}),o},e.stop=function(){return W(t,n=>n.stop(...arguments)),this},e.update=function(n){return W(t,(o,i)=>o.update(this._getProps(n,o,i))),this};let r=function(n,o,i){return A.fun(n)?n(i,o):n};return e._getProps=r,e};function T0(t,e,r){let n=A.fun(e)&&e;n&&!r&&(r=[]);let o=ci(()=>n||arguments.length==3?_0():void 0,[]),i=tu(0),a=ao(),s=ci(()=>({ctrls:[],queue:[],flush(v,y){let x=uu(v,y);return i.current>0&&!s.queue.length&&!Object.keys(x).some(R=>!v.springs[R])?$a(v,y):new Promise(R=>{Eu(v,x),s.queue.push(()=>{R($a(v,y))}),a()})}}),[]),l=tu([...s.ctrls]),c=[],u=ai(t)||0;ci(()=>{W(l.current.slice(t,u),v=>{u0(v,o),v.stop(!0)}),l.current.length=t,f(u,t)},[t]),ci(()=>{f(0,Math.min(u,t))},r);function f(v,y){for(let x=v;x<y;x++){let w=l.current[x]||(l.current[x]=new b0(null,s.flush)),R=n?n(x,w):e[x];R&&(c[x]=x0(R))}}let m=l.current.map((v,y)=>uu(v,c[y])),d=m0(fi),g=ai(d),h=d!==g&&l0(d);ht(()=>{i.current++,s.ctrls=l.current;let{queue:v}=s;v.length&&(s.queue=[],W(v,y=>y())),W(l.current,(y,x)=>{o?.add(y),h&&y.start({default:d});let w=c[x];w&&(f0(y,w.ref),y.ref?y.queue.push(w):y.start(w))})}),hn(()=>()=>{W(s.ctrls,v=>v.stop(!0))});let p=m.map(v=>({...v}));return o?[p,o]:p}function Mu(t,e){let r=A.fun(t),[[n],o]=T0(1,r?t:[t],r?e||[]:e);return r||arguments.length==2?[n,o]:n}var P0=class extends Ya{constructor(t,e){super(),this.source=t,this.idle=!0,this._active=new Set,this.calc=pr(...e);let r=this._get(),n=lo(r);co(this,n.create(r))}advance(t){let e=this._get(),r=this.get();bt(e,r)||(at(this).setValue(e),this._onChange(e,this.idle)),!this.idle&&fu(this._active)&&Va(this)}_get(){let t=A.arr(this.source)?this.source.map(Ve):Le(Ve(this.source));return this.calc(...t)}_start(){this.idle&&!fu(this._active)&&(this.idle=!1,W(pn(this),t=>{t.done=!1}),Pe.skipAnimation?(F.batchedUpdates(()=>this.advance()),Va(this)):rr.start(this))}_attach(){let t=1;W(Le(this.source),e=>{it(e)&&nr(e,this),Ga(e)&&(e.idle||this._active.add(e),t=Math.max(t,e.priority+1))}),this.priority=t,this._start()}_detach(){W(Le(this.source),t=>{it(t)&&qr(t,this)}),this._active.clear(),Va(this)}eventObserved(t){t.type=="change"?t.idle?this.advance():(this._active.add(t.parent),this._start()):t.type=="idle"?this._active.delete(t.parent):t.type=="priority"&&(this.priority=Le(this.source).reduce((e,r)=>Math.max(e,(Ga(r)?r.priority:0)+1),0))}};function A0(t){return t.idle!==!1}function fu(t){return!t.size||Array.from(t).every(A0)}function Va(t){t.idle||(t.idle=!0,W(pn(t),e=>{e.done=!0}),Wr(t,{type:"idle",parent:t}))}Pe.assign({createStringInterpolator:ii,to:(t,e)=>new P0(t,e)});var xw=rr.advance;import*as I0 from"three";import"@react-three/fiber";var O0=["primitive"].concat(Object.keys(I0).filter(t=>/^[A-Z]/.test(t)).map(t=>t[0].toLowerCase()+t.slice(1)));Pe.assign({createStringInterpolator:ii,colors:Hl,frameLoop:"demand"});D0(()=>{F.advance()});var L0=eu(O0,{applyAnimatedValues:C0}),Tu=L0.animated;function Pu({enabled:t=!0,snap:e,global:r,domElement:n,cursor:o=!0,children:i,speed:a=1,rotation:s=[0,0,0],zoom:l=1,polar:c=[0,Math.PI/2],azimuth:u=[-1/0,1/0],config:f={mass:1,tension:170,friction:26}}){let m=Za(E=>E.events),d=Za(E=>E.gl),g=n||m.connected||d.domElement,{size:h}=Za(),p=or.useMemo(()=>[s[0]+c[0],s[0]+c[1]],[s[0],c[0],c[1]]),v=or.useMemo(()=>[s[1]+u[0],s[1]+u[1]],[s[1],u[0],u[1]]),y=or.useMemo(()=>[mi.clamp(s[0],...p),mi.clamp(s[1],...v),s[2]],[s[0],s[1],s[2],p,v]),[x,w]=Mu(()=>({scale:1,rotation:y,config:f}));or.useEffect(()=>{w.start({scale:1,rotation:y,config:f})},[y]),or.useEffect(()=>{if(r&&o&&t)return g.style.cursor="grab",d.domElement.style.cursor="",()=>{g.style.cursor="default",d.domElement.style.cursor="default"}},[r,o,g,t]);let R=Dc({onHover:({last:E})=>{o&&!r&&t&&(g.style.cursor=E?"auto":"grab")},onDrag:({down:E,delta:[S,M],memo:[T,_]=x.rotation.animation.to||y})=>{if(!t)return[M,S];o&&(g.style.cursor=E?"grabbing":"grab"),S=mi.clamp(_+S/h.width*Math.PI*a,...v),M=mi.clamp(T+M/h.height*Math.PI*a,...p);let P=e&&!E&&typeof e!="boolean"?e:f;return w.start({scale:E&&M>p[1]/2?l:1,rotation:e&&!E?y:[M,S,0],config:I=>I==="scale"?{...P,friction:P.friction*3}:P}),[M,S]}},{target:r?g:void 0});return or.createElement(Tu.group,C({},R?.(),x),i)}import*as Mt from"react";var k0=t=>(e,r,n)=>{let o=n.subscribe;return n.subscribe=((a,s,l)=>{let c=a;if(s){let u=l?.equalityFn||Object.is,f=a(n.getState());c=m=>{let d=a(m);if(!u(f,d)){let g=f;s(f=d,g)}},l?.fireImmediately&&s(f,f)}return o(c)}),t(e,r,n)},Au=k0;var Cu=Mt.createContext(null);function Du({map:t,children:e,onChange:r,domElement:n}){let o=t.map(l=>l.name+l.keys).join("-"),i=Mt.useMemo(()=>Oo(Au(()=>t.reduce((l,c)=>({...l,[c.name]:!1}),{}))),[o]),a=Mt.useMemo(()=>[i.subscribe,i.getState,i],[o]),s=i.setState;return Mt.useEffect(()=>{let c=t.map(({name:d,keys:g,up:h})=>({keys:g,up:h,fn:p=>{s({[d]:p}),r&&r(d,p,a[1]())}})).reduce((d,{keys:g,fn:h,up:p=!0})=>(g.forEach(v=>d[v]={fn:h,pressed:!1,up:p}),d),{}),u=({key:d,code:g})=>{let h=c[d]||c[g];if(!h)return;let{fn:p,pressed:v,up:y}=h;h.pressed=!0,(y||!v)&&p(!0)},f=({key:d,code:g})=>{let h=c[d]||c[g];if(!h)return;let{fn:p,up:v}=h;h.pressed=!1,v&&p(!1)},m=n||window;return m.addEventListener("keydown",u,{passive:!0}),m.addEventListener("keyup",f,{passive:!0}),()=>{m.removeEventListener("keydown",u),m.removeEventListener("keyup",f)}},[n,o]),Mt.createElement(Cu.Provider,{value:a,children:e})}function Iu(t){let[e,r,n]=Mt.useContext(Cu);return t?n(t):[e,r]}import{REVISION as F0}from"three";var xn=parseInt(F0.replace(/\D+/g,""));var Qa=xn>=125?"uv1":"uv2";import{BufferGeometry as Jw,BufferAttribute as B0,InterleavedBuffer as eb,InterleavedBufferAttribute as tb,TrianglesDrawMode as rb,TriangleFanDrawMode as nb,TriangleStripDrawMode as ob,Vector3 as yr,Float32BufferAttribute as ib}from"three";function yo(t,e=Math.PI/3){let r=Math.cos(e),n=(1+1e-10)*100,o=[new yr,new yr,new yr],i=new yr,a=new yr,s=new yr,l=new yr;function c(h){let p=~~(h.x*n),v=~~(h.y*n),y=~~(h.z*n);return`${p},${v},${y}`}let u=t.index?t.toNonIndexed():t,f=u.attributes.position,m={};for(let h=0,p=f.count/3;h<p;h++){let v=3*h,y=o[0].fromBufferAttribute(f,v+0),x=o[1].fromBufferAttribute(f,v+1),w=o[2].fromBufferAttribute(f,v+2);i.subVectors(w,x),a.subVectors(y,x);let R=new yr().crossVectors(i,a).normalize();for(let E=0;E<3;E++){let S=o[E],M=c(S);M in m||(m[M]=[]),m[M].push(R)}}let d=new Float32Array(f.count*3),g=new B0(d,3,!1);for(let h=0,p=f.count/3;h<p;h++){let v=3*h,y=o[0].fromBufferAttribute(f,v+0),x=o[1].fromBufferAttribute(f,v+1),w=o[2].fromBufferAttribute(f,v+2);i.subVectors(w,x),a.subVectors(y,x),s.crossVectors(i,a).normalize();for(let R=0;R<3;R++){let E=o[R],S=c(E),M=m[S];l.set(0,0,0);for(let T=0,_=M.length;T<_;T++){let P=M[T];s.dot(P)>r&&l.add(P)}l.normalize(),g.setXYZ(v+R,l.x,l.y,l.z)}}return u.setAttribute("normal",g),u}var z0=Object.defineProperty,U0=(t,e,r)=>e in t?z0(t,e,{enumerable:!0,configurable:!0,writable:!0,value:r}):t[e]=r,_t=(t,e,r)=>(U0(t,typeof e!="symbol"?e+"":e,r),r),Xr=class{constructor(e=Math){_t(this,"grad3",[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]]),_t(this,"grad4",[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]]),_t(this,"p",[]),_t(this,"perm",[]),_t(this,"simplex",[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]),_t(this,"dot",(r,n,o)=>r[0]*n+r[1]*o),_t(this,"dot3",(r,n,o,i)=>r[0]*n+r[1]*o+r[2]*i),_t(this,"dot4",(r,n,o,i,a)=>r[0]*n+r[1]*o+r[2]*i+r[3]*a),_t(this,"noise",(r,n)=>{let o,i,a,s=.5*(Math.sqrt(3)-1),l=(r+n)*s,c=Math.floor(r+l),u=Math.floor(n+l),f=(3-Math.sqrt(3))/6,m=(c+u)*f,d=c-m,g=u-m,h=r-d,p=n-g,v=0,y=1;h>p&&(v=1,y=0);let x=h-v+f,w=p-y+f,R=h-1+2*f,E=p-1+2*f,S=c&255,M=u&255,T=this.perm[S+this.perm[M]]%12,_=this.perm[S+v+this.perm[M+y]]%12,P=this.perm[S+1+this.perm[M+1]]%12,I=.5-h*h-p*p;I<0?o=0:(I*=I,o=I*I*this.dot(this.grad3[T],h,p));let O=.5-x*x-w*w;O<0?i=0:(O*=O,i=O*O*this.dot(this.grad3[_],x,w));let H=.5-R*R-E*E;return H<0?a=0:(H*=H,a=H*H*this.dot(this.grad3[P],R,E)),70*(o+i+a)}),_t(this,"noise3d",(r,n,o)=>{let i,a,s,l,u=(r+n+o)*.3333333333333333,f=Math.floor(r+u),m=Math.floor(n+u),d=Math.floor(o+u),g=1/6,h=(f+m+d)*g,p=f-h,v=m-h,y=d-h,x=r-p,w=n-v,R=o-y,E,S,M,T,_,P;x>=w?w>=R?(E=1,S=0,M=0,T=1,_=1,P=0):x>=R?(E=1,S=0,M=0,T=1,_=0,P=1):(E=0,S=0,M=1,T=1,_=0,P=1):w<R?(E=0,S=0,M=1,T=0,_=1,P=1):x<R?(E=0,S=1,M=0,T=0,_=1,P=1):(E=0,S=1,M=0,T=1,_=1,P=0);let I=x-E+g,O=w-S+g,H=R-M+g,k=x-T+2*g,Y=w-_+2*g,V=R-P+2*g,ce=x-1+3*g,me=w-1+3*g,X=R-1+3*g,j=f&255,U=m&255,L=d&255,ie=this.perm[j+this.perm[U+this.perm[L]]]%12,Re=this.perm[j+E+this.perm[U+S+this.perm[L+M]]]%12,Se=this.perm[j+T+this.perm[U+_+this.perm[L+P]]]%12,Xe=this.perm[j+1+this.perm[U+1+this.perm[L+1]]]%12,Ee=.6-x*x-w*w-R*R;Ee<0?i=0:(Ee*=Ee,i=Ee*Ee*this.dot3(this.grad3[ie],x,w,R));let we=.6-I*I-O*O-H*H;we<0?a=0:(we*=we,a=we*we*this.dot3(this.grad3[Re],I,O,H));let ne=.6-k*k-Y*Y-V*V;ne<0?s=0:(ne*=ne,s=ne*ne*this.dot3(this.grad3[Se],k,Y,V));let N=.6-ce*ce-me*me-X*X;return N<0?l=0:(N*=N,l=N*N*this.dot3(this.grad3[Xe],ce,me,X)),32*(i+a+s+l)}),_t(this,"noise4d",(r,n,o,i)=>{let a=this.grad4,s=this.simplex,l=this.perm,c=(Math.sqrt(5)-1)/4,u=(5-Math.sqrt(5))/20,f,m,d,g,h,p=(r+n+o+i)*c,v=Math.floor(r+p),y=Math.floor(n+p),x=Math.floor(o+p),w=Math.floor(i+p),R=(v+y+x+w)*u,E=v-R,S=y-R,M=x-R,T=w-R,_=r-E,P=n-S,I=o-M,O=i-T,H=_>P?32:0,k=_>I?16:0,Y=P>I?8:0,V=_>O?4:0,ce=P>O?2:0,me=I>O?1:0,X=H+k+Y+V+ce+me,j,U,L,ie,Re,Se,Xe,Ee,we,ne,N,Ie;j=s[X][0]>=3?1:0,U=s[X][1]>=3?1:0,L=s[X][2]>=3?1:0,ie=s[X][3]>=3?1:0,Re=s[X][0]>=2?1:0,Se=s[X][1]>=2?1:0,Xe=s[X][2]>=2?1:0,Ee=s[X][3]>=2?1:0,we=s[X][0]>=1?1:0,ne=s[X][1]>=1?1:0,N=s[X][2]>=1?1:0,Ie=s[X][3]>=1?1:0;let _e=_-j+u,ft=P-U+u,Ot=I-L+u,Dr=O-ie+u,Ye=_-Re+2*u,Yt=P-Se+2*u,Lt=I-Xe+2*u,cr=O-Ee+2*u,Ir=_-we+3*u,lr=P-ne+3*u,Zt=I-N+3*u,Rt=O-Ie+3*u,Or=_-1+4*u,Lr=P-1+4*u,Ze=I-1+4*u,kr=O-1+4*u,Fr=v&255,Br=y&255,ur=x&255,zr=w&255,Wi=l[Fr+l[Br+l[ur+l[zr]]]]%32,Ao=l[Fr+j+l[Br+U+l[ur+L+l[zr+ie]]]]%32,Un=l[Fr+Re+l[Br+Se+l[ur+Xe+l[zr+Ee]]]]%32,b=l[Fr+we+l[Br+ne+l[ur+N+l[zr+Ie]]]]%32,D=l[Fr+1+l[Br+1+l[ur+1+l[zr+1]]]]%32,B=.6-_*_-P*P-I*I-O*O;B<0?f=0:(B*=B,f=B*B*this.dot4(a[Wi],_,P,I,O));let Z=.6-_e*_e-ft*ft-Ot*Ot-Dr*Dr;Z<0?m=0:(Z*=Z,m=Z*Z*this.dot4(a[Ao],_e,ft,Ot,Dr));let de=.6-Ye*Ye-Yt*Yt-Lt*Lt-cr*cr;de<0?d=0:(de*=de,d=de*de*this.dot4(a[Un],Ye,Yt,Lt,cr));let Ge=.6-Ir*Ir-lr*lr-Zt*Zt-Rt*Rt;Ge<0?g=0:(Ge*=Ge,g=Ge*Ge*this.dot4(a[b],Ir,lr,Zt,Rt));let Qe=.6-Or*Or-Lr*Lr-Ze*Ze-kr*kr;return Qe<0?h=0:(Qe*=Qe,h=Qe*Qe*this.dot4(a[D],Or,Lr,Ze,kr)),27*(f+m+d+g+h)});for(let r=0;r<256;r++)this.p[r]=Math.floor(e.random()*256);for(let r=0;r<512;r++)this.perm[r]=this.p[r&255]}};import{Vector3 as Lu,ShaderMaterial as j0,UniformsUtils as N0,BackSide as G0,Mesh as W0,BoxGeometry as q0}from"three";var H0=Object.defineProperty,V0=(t,e,r)=>e in t?H0(t,e,{enumerable:!0,configurable:!0,writable:!0,value:r}):t[e]=r,Ou=(t,e,r)=>(V0(t,typeof e!="symbol"?e+"":e,r),r),Ja=(()=>{let t={uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new Lu},up:{value:new Lu(0,1,0)}},vertexShader:`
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
      #include <${xn>=154?"colorspace_fragment":"encodings_fragment"}>

      }
    `},e=new j0({name:"SkyShader",fragmentShader:t.fragmentShader,vertexShader:t.vertexShader,uniforms:N0.clone(t.uniforms),side:G0,depthWrite:!1});class r extends W0{constructor(){super(new q0(1,1,1),e)}}return Ou(r,"SkyShader",t),Ou(r,"material",e),r})();import{Vector3 as ku,Quaternion as $0,Matrix4 as es,AnimationMixer as K0,VectorKeyframeTrack as X0,QuaternionKeyframeTrack as Y0,AnimationClip as Z0,SkeletonHelper as Q0}from"three";function Fu(t,e,r={}){let n=new ku,o=new $0,i=new ku,a=new es,s=new es,l=new es;r.preserveMatrix=r.preserveMatrix!==void 0?r.preserveMatrix:!0,r.preservePosition=r.preservePosition!==void 0?r.preservePosition:!0,r.preserveHipPosition=r.preserveHipPosition!==void 0?r.preserveHipPosition:!1,r.useTargetMatrix=r.useTargetMatrix!==void 0?r.useTargetMatrix:!1,r.hip=r.hip!==void 0?r.hip:"hip",r.names=r.names||{};let c=e.isObject3D?e.skeleton.bones:di(e),u=t.isObject3D?t.skeleton.bones:di(t),f,m,d,g,h;if(t.isObject3D?t.skeleton.pose():(r.useTargetMatrix=!0,r.preserveMatrix=!1),r.preservePosition){h=[];for(let p=0;p<u.length;p++)h.push(u[p].position.clone())}if(r.preserveMatrix){t.updateMatrixWorld(),t.matrixWorld.identity();for(let p=0;p<t.children.length;++p)t.children[p].updateMatrixWorld(!0)}if(r.offsets){f=[];for(let p=0;p<u.length;++p)m=u[p],d=r.names[m.name]||m.name,r.offsets[d]&&(m.matrix.multiply(r.offsets[d]),m.matrix.decompose(m.position,m.quaternion,m.scale),m.updateMatrixWorld()),f.push(m.matrixWorld.clone())}for(let p=0;p<u.length;++p){if(m=u[p],d=r.names[m.name]||m.name,g=Bu(d,c),l.copy(m.matrixWorld),g){if(g.updateMatrixWorld(),r.useTargetMatrix?s.copy(g.matrixWorld):(s.copy(t.matrixWorld).invert(),s.multiply(g.matrixWorld)),i.setFromMatrixScale(s),s.scale(i.set(1/i.x,1/i.y,1/i.z)),l.makeRotationFromQuaternion(o.setFromRotationMatrix(s)),t.isObject3D){let v=u.indexOf(m),y=f?f[v]:a.copy(t.skeleton.boneInverses[v]).invert();l.multiply(y)}l.copyPosition(s)}m.parent&&m.parent.isBone?(m.matrix.copy(m.parent.matrixWorld).invert(),m.matrix.multiply(l)):m.matrix.copy(l),r.preserveHipPosition&&d===r.hip&&m.matrix.setPosition(n.set(0,m.position.y,0)),m.matrix.decompose(m.position,m.quaternion,m.scale),m.updateMatrixWorld()}if(r.preservePosition)for(let p=0;p<u.length;++p)m=u[p],d=r.names[m.name]||m.name,d!==r.hip&&m.position.copy(h[p]);r.preserveMatrix&&t.updateMatrixWorld(!0)}function J0(t,e,r,n={}){n.useFirstFramePosition=n.useFirstFramePosition!==void 0?n.useFirstFramePosition:!1,n.fps=n.fps!==void 0?n.fps:30,n.names=n.names||[],e.isObject3D||(e=tg(e));let o=Math.round(r.duration*(n.fps/1e3)*1e3),i=1/n.fps,a=[],s=new K0(e),l=di(t.skeleton),c=[],u,f,m,d,g;s.clipAction(r).play(),s.update(0),e.updateMatrixWorld();for(let h=0;h<o;++h){let p=h*i;Fu(t,e,n);for(let v=0;v<l.length;++v)g=n.names[l[v].name]||l[v].name,m=Bu(g,e.skeleton),m&&(f=l[v],d=c[v]=c[v]||{bone:f},n.hip===g&&(d.pos||(d.pos={times:new Float32Array(o),values:new Float32Array(o*3)}),n.useFirstFramePosition&&(h===0&&(u=f.position.clone()),f.position.sub(u)),d.pos.times[h]=p,f.position.toArray(d.pos.values,h*3)),d.quat||(d.quat={times:new Float32Array(o),values:new Float32Array(o*4)}),d.quat.times[h]=p,f.quaternion.toArray(d.quat.values,h*4));s.update(i),e.updateMatrixWorld()}for(let h=0;h<c.length;++h)d=c[h],d&&(d.pos&&a.push(new X0(".bones["+d.bone.name+"].position",d.pos.times,d.pos.values)),a.push(new Y0(".bones["+d.bone.name+"].quaternion",d.quat.times,d.quat.values)));return s.uncacheAction(r),new Z0(r.name,-1,a)}function eg(t){let e=new Map,r=new Map,n=t.clone();return zu(t,n,function(o,i){e.set(i,o),r.set(o,i)}),n.traverse(function(o){if(!o.isSkinnedMesh)return;let i=o,a=e.get(o),s=a.skeleton.bones;i.skeleton=a.skeleton.clone(),i.bindMatrix.copy(a.bindMatrix),i.skeleton.bones=s.map(function(l){return r.get(l)}),i.bind(i.skeleton,i.bindMatrix)}),n}function Bu(t,e){for(let r=0,n=di(e);r<n.length;r++)if(t===n[r].name)return n[r]}function di(t){return Array.isArray(t)?t:t.bones}function tg(t){let e=new Q0(t.bones[0]);return e.skeleton=t,e}function zu(t,e,r){r(t,e);for(let n=0;n<t.children.length;n++)zu(t.children[n],e.children[n],r)}var ts={retarget:Fu,retargetClip:J0,clone:eg};var rg=Object.defineProperty,ng=(t,e,r)=>e in t?rg(t,e,{enumerable:!0,configurable:!0,writable:!0,value:r}):t[e]=r,og=(t,e,r)=>(ng(t,typeof e!="symbol"?e+"":e,r),r),xr=class{constructor(){og(this,"_listeners")}addEventListener(e,r){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(r)===-1&&n[e].push(r)}hasEventListener(e,r){if(this._listeners===void 0)return!1;let n=this._listeners;return n[e]!==void 0&&n[e].indexOf(r)!==-1}removeEventListener(e,r){if(this._listeners===void 0)return;let o=this._listeners[e];if(o!==void 0){let i=o.indexOf(r);i!==-1&&o.splice(i,1)}}dispatchEvent(e){if(this._listeners===void 0)return;let n=this._listeners[e.type];if(n!==void 0){e.target=this;let o=n.slice(0);for(let i=0,a=o.length;i<a;i++)o[i].call(this,e);e.target=null}}};import{Vector3 as hi,Spherical as sg,MathUtils as Rn}from"three";var ig=Object.defineProperty,ag=(t,e,r)=>e in t?ig(t,e,{enumerable:!0,configurable:!0,writable:!0,value:r}):t[e]=r,G=(t,e,r)=>(ag(t,typeof e!="symbol"?e+"":e,r),r),Uu=new hi,xo=class extends xr{constructor(e,r){super(),G(this,"object"),G(this,"domElement"),G(this,"enabled",!0),G(this,"movementSpeed",1),G(this,"lookSpeed",.005),G(this,"lookVertical",!0),G(this,"autoForward",!1),G(this,"activeLook",!0),G(this,"heightSpeed",!1),G(this,"heightCoef",1),G(this,"heightMin",0),G(this,"heightMax",1),G(this,"constrainVertical",!1),G(this,"verticalMin",0),G(this,"verticalMax",Math.PI),G(this,"mouseDragOn",!1),G(this,"autoSpeedFactor",0),G(this,"mouseX",0),G(this,"mouseY",0),G(this,"moveForward",!1),G(this,"moveBackward",!1),G(this,"moveLeft",!1),G(this,"moveRight",!1),G(this,"moveUp",!1),G(this,"moveDown",!1),G(this,"viewHalfX",0),G(this,"viewHalfY",0),G(this,"lat",0),G(this,"lon",0),G(this,"lookDirection",new hi),G(this,"spherical",new sg),G(this,"target",new hi),G(this,"connect",n=>{n.setAttribute("tabindex","-1"),n.style.touchAction="none",n.addEventListener("contextmenu",this.contextmenu),n.addEventListener("mousemove",this.onMouseMove),n.addEventListener("mousedown",this.onMouseDown),n.addEventListener("mouseup",this.onMouseUp),this.domElement=n,window.addEventListener("keydown",this.onKeyDown),window.addEventListener("keyup",this.onKeyUp),this.handleResize()}),G(this,"dispose",()=>{var n,o,i,a;(n=this.domElement)==null||n.removeEventListener("contextmenu",this.contextmenu),(o=this.domElement)==null||o.removeEventListener("mousedown",this.onMouseDown),(i=this.domElement)==null||i.removeEventListener("mousemove",this.onMouseMove),(a=this.domElement)==null||a.removeEventListener("mouseup",this.onMouseUp),window.removeEventListener("keydown",this.onKeyDown),window.removeEventListener("keyup",this.onKeyUp)}),G(this,"handleResize",()=>{this.domElement&&(this.viewHalfX=this.domElement.offsetWidth/2,this.viewHalfY=this.domElement.offsetHeight/2)}),G(this,"onMouseDown",n=>{var o;if((o=this.domElement)==null||o.focus(),this.activeLook)switch(n.button){case 0:this.moveForward=!0;break;case 2:this.moveBackward=!0;break}this.mouseDragOn=!0}),G(this,"onMouseUp",n=>{if(this.activeLook)switch(n.button){case 0:this.moveForward=!1;break;case 2:this.moveBackward=!1;break}this.mouseDragOn=!1}),G(this,"onMouseMove",n=>{this.domElement&&(this.mouseX=n.pageX-this.domElement.offsetLeft-this.viewHalfX,this.mouseY=n.pageY-this.domElement.offsetTop-this.viewHalfY)}),G(this,"onKeyDown",n=>{switch(n.code){case"ArrowUp":case"KeyW":this.moveForward=!0;break;case"ArrowLeft":case"KeyA":this.moveLeft=!0;break;case"ArrowDown":case"KeyS":this.moveBackward=!0;break;case"ArrowRight":case"KeyD":this.moveRight=!0;break;case"KeyR":this.moveUp=!0;break;case"KeyF":this.moveDown=!0;break}}),G(this,"onKeyUp",n=>{switch(n.code){case"ArrowUp":case"KeyW":this.moveForward=!1;break;case"ArrowLeft":case"KeyA":this.moveLeft=!1;break;case"ArrowDown":case"KeyS":this.moveBackward=!1;break;case"ArrowRight":case"KeyD":this.moveRight=!1;break;case"KeyR":this.moveUp=!1;break;case"KeyF":this.moveDown=!1;break}}),G(this,"lookAt",(n,o,i)=>(n instanceof hi?this.target.copy(n):o&&i&&this.target.set(n,o,i),this.object.lookAt(this.target),this.setOrientation(),this)),G(this,"update",n=>{if(!this.enabled)return;if(this.heightSpeed){let f=Rn.clamp(this.object.position.y,this.heightMin,this.heightMax)-this.heightMin;this.autoSpeedFactor=n*(f*this.heightCoef)}else this.autoSpeedFactor=0;let o=n*this.movementSpeed;(this.moveForward||this.autoForward&&!this.moveBackward)&&this.object.translateZ(-(o+this.autoSpeedFactor)),this.moveBackward&&this.object.translateZ(o),this.moveLeft&&this.object.translateX(-o),this.moveRight&&this.object.translateX(o),this.moveUp&&this.object.translateY(o),this.moveDown&&this.object.translateY(-o);let i=n*this.lookSpeed;this.activeLook||(i=0);let a=1;this.constrainVertical&&(a=Math.PI/(this.verticalMax-this.verticalMin)),this.lon-=this.mouseX*i,this.lookVertical&&(this.lat-=this.mouseY*i*a),this.lat=Math.max(-85,Math.min(85,this.lat));let s=Rn.degToRad(90-this.lat),l=Rn.degToRad(this.lon);this.constrainVertical&&(s=Rn.mapLinear(s,0,Math.PI,this.verticalMin,this.verticalMax));let c=this.object.position;Uu.setFromSphericalCoords(1,s,l).add(c),this.object.lookAt(Uu)}),G(this,"contextmenu",n=>n.preventDefault()),G(this,"setOrientation",()=>{this.lookDirection.set(0,0,-1).applyQuaternion(this.object.quaternion),this.spherical.setFromVector3(this.lookDirection),this.lat=90-Rn.radToDeg(this.spherical.phi),this.lon=Rn.radToDeg(this.spherical.theta)}),this.object=e,this.domElement=r,this.setOrientation(),r&&this.connect(r)}};import{Vector3 as ju,Euler as ug}from"three";var cg=Object.defineProperty,lg=(t,e,r)=>e in t?cg(t,e,{enumerable:!0,configurable:!0,writable:!0,value:r}):t[e]=r,Ae=(t,e,r)=>(lg(t,typeof e!="symbol"?e+"":e,r),r),En=new ug(0,0,0,"YXZ"),wn=new ju,fg={type:"change"},mg={type:"lock"},dg={type:"unlock"},Hu=.002,Vu=Math.PI/2,Ro=class extends xr{constructor(e,r){super(),Ae(this,"camera"),Ae(this,"domElement"),Ae(this,"isLocked"),Ae(this,"minPolarAngle"),Ae(this,"maxPolarAngle"),Ae(this,"pointerSpeed"),Ae(this,"onMouseMove",n=>{!this.domElement||this.isLocked===!1||(En.setFromQuaternion(this.camera.quaternion),En.y-=n.movementX*Hu*this.pointerSpeed,En.x-=n.movementY*Hu*this.pointerSpeed,En.x=Math.max(Vu-this.maxPolarAngle,Math.min(Vu-this.minPolarAngle,En.x)),this.camera.quaternion.setFromEuler(En),this.dispatchEvent(fg))}),Ae(this,"onPointerlockChange",()=>{this.domElement&&(this.domElement.ownerDocument.pointerLockElement===this.domElement?(this.dispatchEvent(mg),this.isLocked=!0):(this.dispatchEvent(dg),this.isLocked=!1))}),Ae(this,"onPointerlockError",()=>{console.error("THREE.PointerLockControls: Unable to use Pointer Lock API")}),Ae(this,"connect",n=>{this.domElement=n||this.domElement,this.domElement&&(this.domElement.ownerDocument.addEventListener("mousemove",this.onMouseMove),this.domElement.ownerDocument.addEventListener("pointerlockchange",this.onPointerlockChange),this.domElement.ownerDocument.addEventListener("pointerlockerror",this.onPointerlockError))}),Ae(this,"disconnect",()=>{this.domElement&&(this.domElement.ownerDocument.removeEventListener("mousemove",this.onMouseMove),this.domElement.ownerDocument.removeEventListener("pointerlockchange",this.onPointerlockChange),this.domElement.ownerDocument.removeEventListener("pointerlockerror",this.onPointerlockError))}),Ae(this,"dispose",()=>{this.disconnect()}),Ae(this,"getObject",()=>this.camera),Ae(this,"direction",new ju(0,0,-1)),Ae(this,"getDirection",n=>n.copy(this.direction).applyQuaternion(this.camera.quaternion)),Ae(this,"moveForward",n=>{wn.setFromMatrixColumn(this.camera.matrix,0),wn.crossVectors(this.camera.up,wn),this.camera.position.addScaledVector(wn,n)}),Ae(this,"moveRight",n=>{wn.setFromMatrixColumn(this.camera.matrix,0),this.camera.position.addScaledVector(wn,n)}),Ae(this,"lock",()=>{this.domElement&&this.domElement.requestPointerLock()}),Ae(this,"unlock",()=>{this.domElement&&this.domElement.ownerDocument.exitPointerLock()}),this.camera=e,this.domElement=r,this.isLocked=!1,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.pointerSpeed=1,r&&this.connect(r)}};import{Vector3 as Tt,MOUSE as Rr,TOUCH as Er,Quaternion as Nu,PerspectiveCamera as rs,OrthographicCamera as ns,Spherical as Gu,Vector2 as Pt,Ray as vg,Plane as gg}from"three";var hg=Object.defineProperty,pg=(t,e,r)=>e in t?hg(t,e,{enumerable:!0,configurable:!0,writable:!0,value:r}):t[e]=r,z=(t,e,r)=>(pg(t,typeof e!="symbol"?e+"":e,r),r),pi=new vg,Wu=new gg,yg=Math.cos(70*(Math.PI/180)),qu=(t,e)=>(t%e+e)%e,bn=class extends xr{constructor(e,r){super(),z(this,"object"),z(this,"domElement"),z(this,"enabled",!0),z(this,"target",new Tt),z(this,"minDistance",0),z(this,"maxDistance",1/0),z(this,"minZoom",0),z(this,"maxZoom",1/0),z(this,"minPolarAngle",0),z(this,"maxPolarAngle",Math.PI),z(this,"minAzimuthAngle",-1/0),z(this,"maxAzimuthAngle",1/0),z(this,"enableDamping",!1),z(this,"dampingFactor",.05),z(this,"enableZoom",!0),z(this,"zoomSpeed",1),z(this,"enableRotate",!0),z(this,"rotateSpeed",1),z(this,"enablePan",!0),z(this,"panSpeed",1),z(this,"screenSpacePanning",!0),z(this,"keyPanSpeed",7),z(this,"zoomToCursor",!1),z(this,"autoRotate",!1),z(this,"autoRotateSpeed",2),z(this,"reverseOrbit",!1),z(this,"reverseHorizontalOrbit",!1),z(this,"reverseVerticalOrbit",!1),z(this,"keys",{LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"}),z(this,"mouseButtons",{LEFT:Rr.ROTATE,MIDDLE:Rr.DOLLY,RIGHT:Rr.PAN}),z(this,"touches",{ONE:Er.ROTATE,TWO:Er.DOLLY_PAN}),z(this,"target0"),z(this,"position0"),z(this,"zoom0"),z(this,"_domElementKeyEvents",null),z(this,"getPolarAngle"),z(this,"getAzimuthalAngle"),z(this,"setPolarAngle"),z(this,"setAzimuthalAngle"),z(this,"getDistance"),z(this,"getZoomScale"),z(this,"listenToKeyEvents"),z(this,"stopListenToKeyEvents"),z(this,"saveState"),z(this,"reset"),z(this,"update"),z(this,"connect"),z(this,"dispose"),z(this,"dollyIn"),z(this,"dollyOut"),z(this,"getScale"),z(this,"setScale"),this.object=e,this.domElement=r,this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this.getPolarAngle=()=>u.phi,this.getAzimuthalAngle=()=>u.theta,this.setPolarAngle=b=>{let D=qu(b,2*Math.PI),B=u.phi;B<0&&(B+=2*Math.PI),D<0&&(D+=2*Math.PI);let Z=Math.abs(D-B);2*Math.PI-Z<Z&&(D<B?D+=2*Math.PI:B+=2*Math.PI),f.phi=D-B,n.update()},this.setAzimuthalAngle=b=>{let D=qu(b,2*Math.PI),B=u.theta;B<0&&(B+=2*Math.PI),D<0&&(D+=2*Math.PI);let Z=Math.abs(D-B);2*Math.PI-Z<Z&&(D<B?D+=2*Math.PI:B+=2*Math.PI),f.theta=D-B,n.update()},this.getDistance=()=>n.object.position.distanceTo(n.target),this.listenToKeyEvents=b=>{b.addEventListener("keydown",kr),this._domElementKeyEvents=b},this.stopListenToKeyEvents=()=>{this._domElementKeyEvents.removeEventListener("keydown",kr),this._domElementKeyEvents=null},this.saveState=()=>{n.target0.copy(n.target),n.position0.copy(n.object.position),n.zoom0=n.object.zoom},this.reset=()=>{n.target.copy(n.target0),n.object.position.copy(n.position0),n.object.zoom=n.zoom0,n.object.updateProjectionMatrix(),n.dispatchEvent(o),n.update(),l=s.NONE},this.update=(()=>{let b=new Tt,D=new Tt(0,1,0),B=new Nu().setFromUnitVectors(e.up,D),Z=B.clone().invert(),de=new Tt,Ge=new Nu,Qe=2*Math.PI;return function(){let Gs=n.object.position;B.setFromUnitVectors(e.up,D),Z.copy(B).invert(),b.copy(Gs).sub(n.target),b.applyQuaternion(B),u.setFromVector3(b),n.autoRotate&&l===s.NONE&&H(I()),n.enableDamping?(u.theta+=f.theta*n.dampingFactor,u.phi+=f.phi*n.dampingFactor):(u.theta+=f.theta,u.phi+=f.phi);let Qt=n.minAzimuthAngle,Jt=n.maxAzimuthAngle;isFinite(Qt)&&isFinite(Jt)&&(Qt<-Math.PI?Qt+=Qe:Qt>Math.PI&&(Qt-=Qe),Jt<-Math.PI?Jt+=Qe:Jt>Math.PI&&(Jt-=Qe),Qt<=Jt?u.theta=Math.max(Qt,Math.min(Jt,u.theta)):u.theta=u.theta>(Qt+Jt)/2?Math.max(Qt,u.theta):Math.min(Jt,u.theta)),u.phi=Math.max(n.minPolarAngle,Math.min(n.maxPolarAngle,u.phi)),u.makeSafe(),n.enableDamping===!0?n.target.addScaledVector(d,n.dampingFactor):n.target.add(d),n.zoomToCursor&&T||n.object.isOrthographicCamera?u.radius=L(u.radius):u.radius=L(u.radius*m),b.setFromSpherical(u),b.applyQuaternion(Z),Gs.copy(n.target).add(b),n.object.matrixAutoUpdate||n.object.updateMatrix(),n.object.lookAt(n.target),n.enableDamping===!0?(f.theta*=1-n.dampingFactor,f.phi*=1-n.dampingFactor,d.multiplyScalar(1-n.dampingFactor)):(f.set(0,0,0),d.set(0,0,0));let Hn=!1;if(n.zoomToCursor&&T){let Vn=null;if(n.object instanceof rs&&n.object.isPerspectiveCamera){let jn=b.length();Vn=L(jn*m);let Co=jn-Vn;n.object.position.addScaledVector(S,Co),n.object.updateMatrixWorld()}else if(n.object.isOrthographicCamera){let jn=new Tt(M.x,M.y,0);jn.unproject(n.object),n.object.zoom=Math.max(n.minZoom,Math.min(n.maxZoom,n.object.zoom/m)),n.object.updateProjectionMatrix(),Hn=!0;let Co=new Tt(M.x,M.y,0);Co.unproject(n.object),n.object.position.sub(Co).add(jn),n.object.updateMatrixWorld(),Vn=b.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),n.zoomToCursor=!1;Vn!==null&&(n.screenSpacePanning?n.target.set(0,0,-1).transformDirection(n.object.matrix).multiplyScalar(Vn).add(n.object.position):(pi.origin.copy(n.object.position),pi.direction.set(0,0,-1).transformDirection(n.object.matrix),Math.abs(n.object.up.dot(pi.direction))<yg?e.lookAt(n.target):(Wu.setFromNormalAndCoplanarPoint(n.object.up,n.target),pi.intersectPlane(Wu,n.target))))}else n.object instanceof ns&&n.object.isOrthographicCamera&&(Hn=m!==1,Hn&&(n.object.zoom=Math.max(n.minZoom,Math.min(n.maxZoom,n.object.zoom/m)),n.object.updateProjectionMatrix()));return m=1,T=!1,Hn||de.distanceToSquared(n.object.position)>c||8*(1-Ge.dot(n.object.quaternion))>c?(n.dispatchEvent(o),de.copy(n.object.position),Ge.copy(n.object.quaternion),Hn=!1,!0):!1}})(),this.connect=b=>{n.domElement=b,n.domElement.style.touchAction="none",n.domElement.addEventListener("contextmenu",ur),n.domElement.addEventListener("pointerdown",lr),n.domElement.addEventListener("pointercancel",Rt),n.domElement.addEventListener("wheel",Ze)},this.dispose=()=>{var b,D,B,Z,de,Ge;n.domElement&&(n.domElement.style.touchAction="auto"),(b=n.domElement)==null||b.removeEventListener("contextmenu",ur),(D=n.domElement)==null||D.removeEventListener("pointerdown",lr),(B=n.domElement)==null||B.removeEventListener("pointercancel",Rt),(Z=n.domElement)==null||Z.removeEventListener("wheel",Ze),(de=n.domElement)==null||de.ownerDocument.removeEventListener("pointermove",Zt),(Ge=n.domElement)==null||Ge.ownerDocument.removeEventListener("pointerup",Rt),n._domElementKeyEvents!==null&&n._domElementKeyEvents.removeEventListener("keydown",kr)};let n=this,o={type:"change"},i={type:"start"},a={type:"end"},s={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},l=s.NONE,c=1e-6,u=new Gu,f=new Gu,m=1,d=new Tt,g=new Pt,h=new Pt,p=new Pt,v=new Pt,y=new Pt,x=new Pt,w=new Pt,R=new Pt,E=new Pt,S=new Tt,M=new Pt,T=!1,_=[],P={};function I(){return 2*Math.PI/60/60*n.autoRotateSpeed}function O(){return Math.pow(.95,n.zoomSpeed)}function H(b){n.reverseOrbit||n.reverseHorizontalOrbit?f.theta+=b:f.theta-=b}function k(b){n.reverseOrbit||n.reverseVerticalOrbit?f.phi+=b:f.phi-=b}let Y=(()=>{let b=new Tt;return function(B,Z){b.setFromMatrixColumn(Z,0),b.multiplyScalar(-B),d.add(b)}})(),V=(()=>{let b=new Tt;return function(B,Z){n.screenSpacePanning===!0?b.setFromMatrixColumn(Z,1):(b.setFromMatrixColumn(Z,0),b.crossVectors(n.object.up,b)),b.multiplyScalar(B),d.add(b)}})(),ce=(()=>{let b=new Tt;return function(B,Z){let de=n.domElement;if(de&&n.object instanceof rs&&n.object.isPerspectiveCamera){let Ge=n.object.position;b.copy(Ge).sub(n.target);let Qe=b.length();Qe*=Math.tan(n.object.fov/2*Math.PI/180),Y(2*B*Qe/de.clientHeight,n.object.matrix),V(2*Z*Qe/de.clientHeight,n.object.matrix)}else de&&n.object instanceof ns&&n.object.isOrthographicCamera?(Y(B*(n.object.right-n.object.left)/n.object.zoom/de.clientWidth,n.object.matrix),V(Z*(n.object.top-n.object.bottom)/n.object.zoom/de.clientHeight,n.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),n.enablePan=!1)}})();function me(b){n.object instanceof rs&&n.object.isPerspectiveCamera||n.object instanceof ns&&n.object.isOrthographicCamera?m=b:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),n.enableZoom=!1)}function X(b){me(m/b)}function j(b){me(m*b)}function U(b){if(!n.zoomToCursor||!n.domElement)return;T=!0;let D=n.domElement.getBoundingClientRect(),B=b.clientX-D.left,Z=b.clientY-D.top,de=D.width,Ge=D.height;M.x=B/de*2-1,M.y=-(Z/Ge)*2+1,S.set(M.x,M.y,1).unproject(n.object).sub(n.object.position).normalize()}function L(b){return Math.max(n.minDistance,Math.min(n.maxDistance,b))}function ie(b){g.set(b.clientX,b.clientY)}function Re(b){U(b),w.set(b.clientX,b.clientY)}function Se(b){v.set(b.clientX,b.clientY)}function Xe(b){h.set(b.clientX,b.clientY),p.subVectors(h,g).multiplyScalar(n.rotateSpeed);let D=n.domElement;D&&(H(2*Math.PI*p.x/D.clientHeight),k(2*Math.PI*p.y/D.clientHeight)),g.copy(h),n.update()}function Ee(b){R.set(b.clientX,b.clientY),E.subVectors(R,w),E.y>0?X(O()):E.y<0&&j(O()),w.copy(R),n.update()}function we(b){y.set(b.clientX,b.clientY),x.subVectors(y,v).multiplyScalar(n.panSpeed),ce(x.x,x.y),v.copy(y),n.update()}function ne(b){U(b),b.deltaY<0?j(O()):b.deltaY>0&&X(O()),n.update()}function N(b){let D=!1;switch(b.code){case n.keys.UP:ce(0,n.keyPanSpeed),D=!0;break;case n.keys.BOTTOM:ce(0,-n.keyPanSpeed),D=!0;break;case n.keys.LEFT:ce(n.keyPanSpeed,0),D=!0;break;case n.keys.RIGHT:ce(-n.keyPanSpeed,0),D=!0;break}D&&(b.preventDefault(),n.update())}function Ie(){if(_.length==1)g.set(_[0].pageX,_[0].pageY);else{let b=.5*(_[0].pageX+_[1].pageX),D=.5*(_[0].pageY+_[1].pageY);g.set(b,D)}}function _e(){if(_.length==1)v.set(_[0].pageX,_[0].pageY);else{let b=.5*(_[0].pageX+_[1].pageX),D=.5*(_[0].pageY+_[1].pageY);v.set(b,D)}}function ft(){let b=_[0].pageX-_[1].pageX,D=_[0].pageY-_[1].pageY,B=Math.sqrt(b*b+D*D);w.set(0,B)}function Ot(){n.enableZoom&&ft(),n.enablePan&&_e()}function Dr(){n.enableZoom&&ft(),n.enableRotate&&Ie()}function Ye(b){if(_.length==1)h.set(b.pageX,b.pageY);else{let B=Un(b),Z=.5*(b.pageX+B.x),de=.5*(b.pageY+B.y);h.set(Z,de)}p.subVectors(h,g).multiplyScalar(n.rotateSpeed);let D=n.domElement;D&&(H(2*Math.PI*p.x/D.clientHeight),k(2*Math.PI*p.y/D.clientHeight)),g.copy(h)}function Yt(b){if(_.length==1)y.set(b.pageX,b.pageY);else{let D=Un(b),B=.5*(b.pageX+D.x),Z=.5*(b.pageY+D.y);y.set(B,Z)}x.subVectors(y,v).multiplyScalar(n.panSpeed),ce(x.x,x.y),v.copy(y)}function Lt(b){let D=Un(b),B=b.pageX-D.x,Z=b.pageY-D.y,de=Math.sqrt(B*B+Z*Z);R.set(0,de),E.set(0,Math.pow(R.y/w.y,n.zoomSpeed)),X(E.y),w.copy(R)}function cr(b){n.enableZoom&&Lt(b),n.enablePan&&Yt(b)}function Ir(b){n.enableZoom&&Lt(b),n.enableRotate&&Ye(b)}function lr(b){var D,B;n.enabled!==!1&&(_.length===0&&((D=n.domElement)==null||D.ownerDocument.addEventListener("pointermove",Zt),(B=n.domElement)==null||B.ownerDocument.addEventListener("pointerup",Rt)),zr(b),b.pointerType==="touch"?Fr(b):Or(b))}function Zt(b){n.enabled!==!1&&(b.pointerType==="touch"?Br(b):Lr(b))}function Rt(b){var D,B,Z;Wi(b),_.length===0&&((D=n.domElement)==null||D.releasePointerCapture(b.pointerId),(B=n.domElement)==null||B.ownerDocument.removeEventListener("pointermove",Zt),(Z=n.domElement)==null||Z.ownerDocument.removeEventListener("pointerup",Rt)),n.dispatchEvent(a),l=s.NONE}function Or(b){let D;switch(b.button){case 0:D=n.mouseButtons.LEFT;break;case 1:D=n.mouseButtons.MIDDLE;break;case 2:D=n.mouseButtons.RIGHT;break;default:D=-1}switch(D){case Rr.DOLLY:if(n.enableZoom===!1)return;Re(b),l=s.DOLLY;break;case Rr.ROTATE:if(b.ctrlKey||b.metaKey||b.shiftKey){if(n.enablePan===!1)return;Se(b),l=s.PAN}else{if(n.enableRotate===!1)return;ie(b),l=s.ROTATE}break;case Rr.PAN:if(b.ctrlKey||b.metaKey||b.shiftKey){if(n.enableRotate===!1)return;ie(b),l=s.ROTATE}else{if(n.enablePan===!1)return;Se(b),l=s.PAN}break;default:l=s.NONE}l!==s.NONE&&n.dispatchEvent(i)}function Lr(b){if(n.enabled!==!1)switch(l){case s.ROTATE:if(n.enableRotate===!1)return;Xe(b);break;case s.DOLLY:if(n.enableZoom===!1)return;Ee(b);break;case s.PAN:if(n.enablePan===!1)return;we(b);break}}function Ze(b){n.enabled===!1||n.enableZoom===!1||l!==s.NONE&&l!==s.ROTATE||(b.preventDefault(),n.dispatchEvent(i),ne(b),n.dispatchEvent(a))}function kr(b){n.enabled===!1||n.enablePan===!1||N(b)}function Fr(b){switch(Ao(b),_.length){case 1:switch(n.touches.ONE){case Er.ROTATE:if(n.enableRotate===!1)return;Ie(),l=s.TOUCH_ROTATE;break;case Er.PAN:if(n.enablePan===!1)return;_e(),l=s.TOUCH_PAN;break;default:l=s.NONE}break;case 2:switch(n.touches.TWO){case Er.DOLLY_PAN:if(n.enableZoom===!1&&n.enablePan===!1)return;Ot(),l=s.TOUCH_DOLLY_PAN;break;case Er.DOLLY_ROTATE:if(n.enableZoom===!1&&n.enableRotate===!1)return;Dr(),l=s.TOUCH_DOLLY_ROTATE;break;default:l=s.NONE}break;default:l=s.NONE}l!==s.NONE&&n.dispatchEvent(i)}function Br(b){switch(Ao(b),l){case s.TOUCH_ROTATE:if(n.enableRotate===!1)return;Ye(b),n.update();break;case s.TOUCH_PAN:if(n.enablePan===!1)return;Yt(b),n.update();break;case s.TOUCH_DOLLY_PAN:if(n.enableZoom===!1&&n.enablePan===!1)return;cr(b),n.update();break;case s.TOUCH_DOLLY_ROTATE:if(n.enableZoom===!1&&n.enableRotate===!1)return;Ir(b),n.update();break;default:l=s.NONE}}function ur(b){n.enabled!==!1&&b.preventDefault()}function zr(b){_.push(b)}function Wi(b){delete P[b.pointerId];for(let D=0;D<_.length;D++)if(_[D].pointerId==b.pointerId){_.splice(D,1);return}}function Ao(b){let D=P[b.pointerId];D===void 0&&(D=new Pt,P[b.pointerId]=D),D.set(b.pageX,b.pageY)}function Un(b){let D=b.pointerId===_[0].pointerId?_[1]:_[0];return P[D.pointerId]}this.dollyIn=(b=O())=>{j(b),n.update()},this.dollyOut=(b=O())=>{X(b),n.update()},this.getScale=()=>m,this.setScale=b=>{me(b),n.update()},this.getZoomScale=()=>O(),r!==void 0&&this.connect(r),this.update()}},Eo=class extends bn{constructor(e,r){super(e,r),this.screenSpacePanning=!1,this.mouseButtons.LEFT=Rr.PAN,this.mouseButtons.RIGHT=Rr.ROTATE,this.touches.ONE=Er.PAN,this.touches.TWO=Er.DOLLY_ROTATE}};var os={uniforms:{tDiffuse:{value:null},h:{value:.001953125}},vertexShader:`
      varying vec2 vUv;

      void main() {

        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

      }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform float h;

    varying vec2 vUv;

    void main() {

    	vec4 sum = vec4( 0.0 );

    	sum += texture2D( tDiffuse, vec2( vUv.x - 4.0 * h, vUv.y ) ) * 0.051;
    	sum += texture2D( tDiffuse, vec2( vUv.x - 3.0 * h, vUv.y ) ) * 0.0918;
    	sum += texture2D( tDiffuse, vec2( vUv.x - 2.0 * h, vUv.y ) ) * 0.12245;
    	sum += texture2D( tDiffuse, vec2( vUv.x - 1.0 * h, vUv.y ) ) * 0.1531;
    	sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y ) ) * 0.1633;
    	sum += texture2D( tDiffuse, vec2( vUv.x + 1.0 * h, vUv.y ) ) * 0.1531;
    	sum += texture2D( tDiffuse, vec2( vUv.x + 2.0 * h, vUv.y ) ) * 0.12245;
    	sum += texture2D( tDiffuse, vec2( vUv.x + 3.0 * h, vUv.y ) ) * 0.0918;
    	sum += texture2D( tDiffuse, vec2( vUv.x + 4.0 * h, vUv.y ) ) * 0.051;

    	gl_FragColor = sum;

    }
  `};var is={uniforms:{tDiffuse:{value:null},v:{value:.001953125}},vertexShader:`
    varying vec2 vUv;

    void main() {

      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

    }
  `,fragmentShader:`

  uniform sampler2D tDiffuse;
  uniform float v;

  varying vec2 vUv;

  void main() {

    vec4 sum = vec4( 0.0 );

    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y - 4.0 * v ) ) * 0.051;
    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y - 3.0 * v ) ) * 0.0918;
    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y - 2.0 * v ) ) * 0.12245;
    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y - 1.0 * v ) ) * 0.1531;
    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y ) ) * 0.1633;
    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y + 1.0 * v ) ) * 0.1531;
    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y + 2.0 * v ) ) * 0.12245;
    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y + 3.0 * v ) ) * 0.0918;
    sum += texture2D( tDiffuse, vec2( vUv.x, vUv.y + 4.0 * v ) ) * 0.051;

    gl_FragColor = sum;

  }
  `};import{InstancedBufferGeometry as xg,Float32BufferAttribute as $u,InstancedInterleavedBuffer as Ku,InterleavedBufferAttribute as vi,WireframeGeometry as Rg,Box3 as Yu,Sphere as Eg,Vector3 as wg}from"three";var Xu=new Yu,gi=new wg,At=class extends xg{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry";let e=[-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],r=[-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],n=[0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5];this.setIndex(n),this.setAttribute("position",new $u(e,3)),this.setAttribute("uv",new $u(r,2))}applyMatrix4(e){let r=this.attributes.instanceStart,n=this.attributes.instanceEnd;return r!==void 0&&(r.applyMatrix4(e),n.applyMatrix4(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(e){let r;e instanceof Float32Array?r=e:Array.isArray(e)&&(r=new Float32Array(e));let n=new Ku(r,6,1);return this.setAttribute("instanceStart",new vi(n,3,0)),this.setAttribute("instanceEnd",new vi(n,3,3)),this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(e,r=3){let n;e instanceof Float32Array?n=e:Array.isArray(e)&&(n=new Float32Array(e));let o=new Ku(n,r*2,1);return this.setAttribute("instanceColorStart",new vi(o,r,0)),this.setAttribute("instanceColorEnd",new vi(o,r,r)),this}fromWireframeGeometry(e){return this.setPositions(e.attributes.position.array),this}fromEdgesGeometry(e){return this.setPositions(e.attributes.position.array),this}fromMesh(e){return this.fromWireframeGeometry(new Rg(e.geometry)),this}fromLineSegments(e){let r=e.geometry;return this.setPositions(r.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Yu);let e=this.attributes.instanceStart,r=this.attributes.instanceEnd;e!==void 0&&r!==void 0&&(this.boundingBox.setFromBufferAttribute(e),Xu.setFromBufferAttribute(r),this.boundingBox.union(Xu))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Eg),this.boundingBox===null&&this.computeBoundingBox();let e=this.attributes.instanceStart,r=this.attributes.instanceEnd;if(e!==void 0&&r!==void 0){let n=this.boundingSphere.center;this.boundingBox.getCenter(n);let o=0;for(let i=0,a=e.count;i<a;i++)gi.fromBufferAttribute(e,i),o=Math.max(o,n.distanceToSquared(gi)),gi.fromBufferAttribute(r,i),o=Math.max(o,n.distanceToSquared(gi));this.boundingSphere.radius=Math.sqrt(o),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}applyMatrix(e){return console.warn("THREE.LineSegmentsGeometry: applyMatrix() has been renamed to applyMatrix4()."),this.applyMatrix4(e)}};var Yr=class extends At{constructor(){super(),this.isLineGeometry=!0,this.type="LineGeometry"}setPositions(e){let r=e.length-3,n=new Float32Array(2*r);for(let o=0;o<r;o+=3)n[2*o]=e[o],n[2*o+1]=e[o+1],n[2*o+2]=e[o+2],n[2*o+3]=e[o+3],n[2*o+4]=e[o+4],n[2*o+5]=e[o+5];return super.setPositions(n),this}setColors(e,r=3){let n=e.length-r,o=new Float32Array(2*n);if(r===3)for(let i=0;i<n;i+=r)o[2*i]=e[i],o[2*i+1]=e[i+1],o[2*i+2]=e[i+2],o[2*i+3]=e[i+3],o[2*i+4]=e[i+4],o[2*i+5]=e[i+5];else for(let i=0;i<n;i+=r)o[2*i]=e[i],o[2*i+1]=e[i+1],o[2*i+2]=e[i+2],o[2*i+3]=e[i+3],o[2*i+4]=e[i+4],o[2*i+5]=e[i+5],o[2*i+6]=e[i+6],o[2*i+7]=e[i+7];return super.setColors(o,r),this}fromLine(e){let r=e.geometry;return this.setPositions(r.attributes.position.array),this}};import{ShaderMaterial as bg,UniformsUtils as Zu,UniformsLib as Qu,Vector2 as Sg}from"three";var Ct=class extends bg{constructor(e){super({type:"LineMaterial",uniforms:Zu.clone(Zu.merge([Qu.common,Qu.fog,{worldUnits:{value:1},linewidth:{value:1},resolution:{value:new Sg(1,1)},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}}])),vertexShader:`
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
					#include <${xn>=154?"colorspace_fragment":"encodings_fragment"}>
					#include <fog_fragment>
					#include <premultiplied_alpha_fragment>

				}
			`,clipping:!0}),this.isLineMaterial=!0,this.onBeforeCompile=function(){this.transparent?this.defines.USE_LINE_COLOR_ALPHA="1":delete this.defines.USE_LINE_COLOR_ALPHA},Object.defineProperties(this,{color:{enumerable:!0,get:function(){return this.uniforms.diffuse.value},set:function(r){this.uniforms.diffuse.value=r}},worldUnits:{enumerable:!0,get:function(){return"WORLD_UNITS"in this.defines},set:function(r){r===!0?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}},linewidth:{enumerable:!0,get:function(){return this.uniforms.linewidth.value},set:function(r){this.uniforms.linewidth.value=r}},dashed:{enumerable:!0,get:function(){return"USE_DASH"in this.defines},set(r){!!r!="USE_DASH"in this.defines&&(this.needsUpdate=!0),r===!0?this.defines.USE_DASH="":delete this.defines.USE_DASH}},dashScale:{enumerable:!0,get:function(){return this.uniforms.dashScale.value},set:function(r){this.uniforms.dashScale.value=r}},dashSize:{enumerable:!0,get:function(){return this.uniforms.dashSize.value},set:function(r){this.uniforms.dashSize.value=r}},dashOffset:{enumerable:!0,get:function(){return this.uniforms.dashOffset.value},set:function(r){this.uniforms.dashOffset.value=r}},gapSize:{enumerable:!0,get:function(){return this.uniforms.gapSize.value},set:function(r){this.uniforms.gapSize.value=r}},opacity:{enumerable:!0,get:function(){return this.uniforms.opacity.value},set:function(r){this.uniforms.opacity.value=r}},resolution:{enumerable:!0,get:function(){return this.uniforms.resolution.value},set:function(r){this.uniforms.resolution.value.copy(r)}},alphaToCoverage:{enumerable:!0,get:function(){return"USE_ALPHA_TO_COVERAGE"in this.defines},set:function(r){!!r!="USE_ALPHA_TO_COVERAGE"in this.defines&&(this.needsUpdate=!0),r===!0?(this.defines.USE_ALPHA_TO_COVERAGE="",this.extensions.derivatives=!0):(delete this.defines.USE_ALPHA_TO_COVERAGE,this.extensions.derivatives=!1)}}}),this.setValues(e)}};import{Mesh as Mg,InstancedInterleavedBuffer as _g,InterleavedBufferAttribute as Ju,Vector4 as wo,Vector3 as wr,Box3 as Tg,Sphere as Pg,MathUtils as Ag,Matrix4 as Cg,Line3 as Dg}from"three";var as=new wo,ef=new wr,tf=new wr,ke=new wo,Fe=new wo,kt=new wo,ss=new wr,cs=new Cg,Be=new Dg,rf=new wr,yi=new Tg,xi=new Pg,Ft=new wo,Bt,Zr;function nf(t,e,r){return Ft.set(0,0,-e,1).applyMatrix4(t.projectionMatrix),Ft.multiplyScalar(1/Ft.w),Ft.x=Zr/r.width,Ft.y=Zr/r.height,Ft.applyMatrix4(t.projectionMatrixInverse),Ft.multiplyScalar(1/Ft.w),Math.abs(Math.max(Ft.x,Ft.y))}function Ig(t,e){let r=t.matrixWorld,n=t.geometry,o=n.attributes.instanceStart,i=n.attributes.instanceEnd,a=Math.min(n.instanceCount,o.count);for(let s=0,l=a;s<l;s++){Be.start.fromBufferAttribute(o,s),Be.end.fromBufferAttribute(i,s),Be.applyMatrix4(r);let c=new wr,u=new wr;Bt.distanceSqToSegment(Be.start,Be.end,u,c),u.distanceTo(c)<Zr*.5&&e.push({point:u,pointOnLine:c,distance:Bt.origin.distanceTo(u),object:t,face:null,faceIndex:s,uv:null,[Qa]:null})}}function Og(t,e,r){let n=e.projectionMatrix,i=t.material.resolution,a=t.matrixWorld,s=t.geometry,l=s.attributes.instanceStart,c=s.attributes.instanceEnd,u=Math.min(s.instanceCount,l.count),f=-e.near;Bt.at(1,kt),kt.w=1,kt.applyMatrix4(e.matrixWorldInverse),kt.applyMatrix4(n),kt.multiplyScalar(1/kt.w),kt.x*=i.x/2,kt.y*=i.y/2,kt.z=0,ss.copy(kt),cs.multiplyMatrices(e.matrixWorldInverse,a);for(let m=0,d=u;m<d;m++){if(ke.fromBufferAttribute(l,m),Fe.fromBufferAttribute(c,m),ke.w=1,Fe.w=1,ke.applyMatrix4(cs),Fe.applyMatrix4(cs),ke.z>f&&Fe.z>f)continue;if(ke.z>f){let x=ke.z-Fe.z,w=(ke.z-f)/x;ke.lerp(Fe,w)}else if(Fe.z>f){let x=Fe.z-ke.z,w=(Fe.z-f)/x;Fe.lerp(ke,w)}ke.applyMatrix4(n),Fe.applyMatrix4(n),ke.multiplyScalar(1/ke.w),Fe.multiplyScalar(1/Fe.w),ke.x*=i.x/2,ke.y*=i.y/2,Fe.x*=i.x/2,Fe.y*=i.y/2,Be.start.copy(ke),Be.start.z=0,Be.end.copy(Fe),Be.end.z=0;let h=Be.closestPointToPointParameter(ss,!0);Be.at(h,rf);let p=Ag.lerp(ke.z,Fe.z,h),v=p>=-1&&p<=1,y=ss.distanceTo(rf)<Zr*.5;if(v&&y){Be.start.fromBufferAttribute(l,m),Be.end.fromBufferAttribute(c,m),Be.start.applyMatrix4(a),Be.end.applyMatrix4(a);let x=new wr,w=new wr;Bt.distanceSqToSegment(Be.start,Be.end,w,x),r.push({point:w,pointOnLine:x,distance:Bt.origin.distanceTo(w),object:t,face:null,faceIndex:m,uv:null,[Qa]:null})}}}var Qr=class extends Mg{constructor(e=new At,r=new Ct({color:Math.random()*16777215})){super(e,r),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let e=this.geometry,r=e.attributes.instanceStart,n=e.attributes.instanceEnd,o=new Float32Array(2*r.count);for(let a=0,s=0,l=r.count;a<l;a++,s+=2)ef.fromBufferAttribute(r,a),tf.fromBufferAttribute(n,a),o[s]=s===0?0:o[s-1],o[s+1]=o[s]+ef.distanceTo(tf);let i=new _g(o,2,1);return e.setAttribute("instanceDistanceStart",new Ju(i,1,0)),e.setAttribute("instanceDistanceEnd",new Ju(i,1,1)),this}raycast(e,r){let n=this.material.worldUnits,o=e.camera;o===null&&!n&&console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.');let i=e.params.Line2!==void 0&&e.params.Line2.threshold||0;Bt=e.ray;let a=this.matrixWorld,s=this.geometry,l=this.material;Zr=l.linewidth+i,s.boundingSphere===null&&s.computeBoundingSphere(),xi.copy(s.boundingSphere).applyMatrix4(a);let c;if(n)c=Zr*.5;else{let f=Math.max(o.near,xi.distanceToPoint(Bt.origin));c=nf(o,f,l.resolution)}if(xi.radius+=c,Bt.intersectsSphere(xi)===!1)return;s.boundingBox===null&&s.computeBoundingBox(),yi.copy(s.boundingBox).applyMatrix4(a);let u;if(n)u=Zr*.5;else{let f=Math.max(o.near,yi.distanceToPoint(Bt.origin));u=nf(o,f,l.resolution)}yi.expandByScalar(u),Bt.intersectsBox(yi)!==!1&&(n?Ig(this,r):Og(this,o,r))}onBeforeRender(e){let r=this.material.uniforms;r&&r.resolution&&(e.getViewport(as),this.material.uniforms.resolution.value.set(as.z,as.w))}};var Jr=class extends Qr{constructor(e=new Yr,r=new Ct({color:Math.random()*16777215})){super(e,r),this.isLine2=!0,this.type="Line2"}};import{useFrame as Lg}from"@react-three/fiber";import*as zt from"react";import{Quaternion as kg}from"three";var of=zt.forwardRef(function({children:e,follow:r=!0,lockX:n=!1,lockY:o=!1,lockZ:i=!1,...a},s){let l=zt.useRef(null),c=zt.useRef(null),u=new kg;return Lg(({camera:f})=>{if(!r||!c.current)return;let m=l.current.rotation.clone();c.current.updateMatrix(),c.current.updateWorldMatrix(!1,!1),c.current.getWorldQuaternion(u),f.getWorldQuaternion(l.current.quaternion).premultiply(u.invert()),n&&(l.current.rotation.x=m.x),o&&(l.current.rotation.y=m.y),i&&(l.current.rotation.z=m.z)}),zt.useImperativeHandle(s,()=>c.current,[]),zt.createElement("group",C({ref:c},a),zt.createElement("group",{ref:l},e))});import*as Ne from"react";import{QuadraticBezierCurve3 as Vg,Vector3 as Ri}from"three";import*as je from"react";import{Vector3 as Fg,Vector4 as Bg,Vector2 as zg,Color as Ug}from"three";import{useThree as Hg}from"@react-three/fiber";var Ut=je.forwardRef(function({points:e,color:r=16777215,vertexColors:n,linewidth:o,lineWidth:i,segments:a,dashed:s,...l},c){var u,f;let m=Hg(v=>v.size),d=je.useMemo(()=>a?new Qr:new Jr,[a]),[g]=je.useState(()=>new Ct),h=(n==null||(u=n[0])==null?void 0:u.length)===4?4:3,p=je.useMemo(()=>{let v=a?new At:new Yr,y=e.map(x=>{let w=Array.isArray(x);return x instanceof Fg||x instanceof Bg?[x.x,x.y,x.z]:x instanceof zg?[x.x,x.y,0]:w&&x.length===3?[x[0],x[1],x[2]]:w&&x.length===2?[x[0],x[1],0]:x});if(v.setPositions(y.flat()),n){r=16777215;let x=n.map(w=>w instanceof Ug?w.toArray():w);v.setColors(x.flat(),h)}return v},[e,a,n,h]);return je.useLayoutEffect(()=>{d.computeLineDistances()},[e,d]),je.useLayoutEffect(()=>{s?g.defines.USE_DASH="":delete g.defines.USE_DASH,g.needsUpdate=!0},[s,g]),je.useEffect(()=>()=>{p.dispose(),g.dispose()},[p]),je.createElement("primitive",C({object:d,ref:c},l),je.createElement("primitive",{object:p,attach:"geometry"}),je.createElement("primitive",C({object:g,attach:"material",color:r,vertexColors:!!n,resolution:[m.width,m.height],linewidth:(f=o??i)!==null&&f!==void 0?f:1,dashed:s,transparent:h===4},l)))});var jg=new Ri,af=Ne.forwardRef(function({start:e=[0,0,0],end:r=[0,0,0],mid:n,segments:o=20,...i},a){let s=Ne.useRef(null);Ne.useImperativeHandle(a,()=>s.current);let[l]=Ne.useState(()=>new Vg(void 0,void 0,void 0)),c=Ne.useCallback((f,m,d,g=20)=>(f instanceof Ri?l.v0.copy(f):l.v0.set(...f),m instanceof Ri?l.v2.copy(m):l.v2.set(...m),d instanceof Ri?l.v1.copy(d):Array.isArray(d)?l.v1.set(...d):l.v1.copy(l.v0.clone().add(l.v2.clone().sub(l.v0)).add(jg.set(0,l.v0.y-l.v2.y,0))),l.getPoints(g)),[]);Ne.useLayoutEffect(()=>{s.current.setPoints=(f,m,d)=>{let g=c(f,m,d);s.current.geometry&&s.current.geometry.setPositions(g.map(h=>h.toArray()).flat())}},[]);let u=Ne.useMemo(()=>c(e,r,n,o),[e,r,n,o]);return Ne.createElement(Ut,C({ref:s,points:u},i))});import*as Sn from"react";import{Vector3 as br,CubicBezierCurve3 as Ng}from"three";var sf=Sn.forwardRef(function({start:e,end:r,midA:n,midB:o,segments:i=20,...a},s){let l=Sn.useMemo(()=>{let c=e instanceof br?e:new br(...e),u=r instanceof br?r:new br(...r),f=n instanceof br?n:new br(...n),m=o instanceof br?o:new br(...o);return new Ng(c,f,m,u).getPoints(i)},[e,r,n,o,i]);return Sn.createElement(Ut,C({ref:s,points:l},a))});import*as Sr from"react";import{Vector3 as cf,CatmullRomCurve3 as Gg,Color as lf}from"three";var uf=Sr.forwardRef(function({points:e,closed:r=!1,curveType:n="centripetal",tension:o=.5,segments:i=20,vertexColors:a,...s},l){let c=Sr.useMemo(()=>{let m=e.map(d=>d instanceof cf?d:new cf(...d));return new Gg(m,r,n,o)},[e,r,n,o]),u=Sr.useMemo(()=>c.getPoints(i),[c,i]),f=Sr.useMemo(()=>{if(!a||a.length<2)return;if(a.length===i+1)return a;let m=a.map(h=>h instanceof lf?h:new lf(...h));r&&m.push(m[0].clone());let d=[m[0]],g=i/(m.length-1);for(let h=1;h<i;h++){let p=h%g/g,v=Math.floor(h/g);d.push(m[v].clone().lerp(m[v+1],p))}return d.push(m[m.length-1]),d},[a,i]);return Sr.createElement(Ut,C({ref:l,points:u,vertexColors:f},s))});import*as Ei from"react";import{useThree as Wg}from"@react-three/fiber";import*as ff from"three";var ls=(function(t){return t.Linear="linear",t.Radial="radial",t})({});function mf({stops:t,colors:e,size:r=1024,width:n=16,type:o=ls.Linear,innerCircleRadius:i=0,outerCircleRadius:a="auto",...s}){let l=Wg(u=>u.gl),c=Ei.useMemo(()=>{let u=document.createElement("canvas"),f=u.getContext("2d");u.width=n,u.height=r;let m;if(o===ls.Linear)m=f.createLinearGradient(0,0,0,r);else{let h=u.width/2,p=u.height/2,v=a!=="auto"?Math.abs(Number(a)):Math.sqrt(h**2+p**2);m=f.createRadialGradient(h,p,Math.abs(i),h,p,v)}let d=new ff.Color,g=t.length;for(;g--;)m.addColorStop(t[g],d.set(e[g]).getStyle());return f.save(),f.fillStyle=m,f.fillRect(0,0,n,r),f.restore(),u},[t]);return Ei.createElement("canvasTexture",C({colorSpace:l.outputColorSpace,args:[c],attach:"map"},s))}import*as Mn from"three";function Ht(t,e,r,n){let o=class extends Mn.ShaderMaterial{constructor(a={}){let s=Object.entries(t);super({uniforms:s.reduce((l,[c,u])=>{let f=Mn.UniformsUtils.clone({[c]:{value:u}});return{...l,...f}},{}),vertexShader:e,fragmentShader:r}),this.key="",s.forEach(([l])=>Object.defineProperty(this,l,{get:()=>this.uniforms[l].value,set:c=>this.uniforms[l].value=c})),Object.assign(this,a),n&&n(this)}};return o.key=Mn.MathUtils.generateUUID(),o}import*as hf from"react";import{useLayoutEffect as qg,useEffect as $g,useMemo as Kg}from"react";import{TextureLoader as us,Texture as df}from"three";import{useThree as Xg,useLoader as fs}from"@react-three/fiber";var wi=t=>t===Object(t)&&!Array.isArray(t)&&typeof t!="function";function bi(t,e){let r=Xg(i=>i.gl),n=fs(us,wi(t)?Object.values(t):t);return qg(()=>{e?.(n)},[e]),$g(()=>{if("initTexture"in r){let i=[];Array.isArray(n)?i=n:n instanceof df?i=[n]:wi(n)&&(i=Object.values(n)),i.forEach(a=>{a instanceof df&&r.initTexture(a)})}},[r,n]),Kg(()=>{if(wi(t)){let i={},a=0;for(let s in t)i[s]=n[a++];return i}else return n},[t,n])}bi.preload=t=>fs.preload(us,t);bi.clear=t=>fs.clear(us,t);import{REVISION as Yg}from"three";var Zg=()=>parseInt(Yg.replace(/\D+/g,"")),qe=Zg();import*as Je from"react";import*as pf from"three";var vf=Je.forwardRef(({threshold:t=15,geometry:e,...r},n)=>{let o=Je.useRef(null);Je.useImperativeHandle(n,()=>o.current,[]);let i=Je.useMemo(()=>[0,0,0,1,0,0],[]),a=Je.useRef(),s=Je.useRef();return Je.useLayoutEffect(()=>{let l=o.current.parent,c=e??l?.geometry;if(!c||a.current===c&&s.current===t)return;a.current=c,s.current=t;let f=new pf.EdgesGeometry(c,t).attributes.position.array;o.current.geometry.setPositions(f),o.current.geometry.attributes.instanceStart.needsUpdate=!0,o.current.geometry.attributes.instanceEnd.needsUpdate=!0,o.current.computeLineDistances()}),Je.createElement(Ut,C({segments:!0,points:i,ref:o,raycast:()=>null},r))});import*as st from"three";import*as $e from"react";import{useThree as Qg,extend as Jg,applyProps as gf}from"@react-three/fiber";var yf=Ht({screenspace:!1,color:new st.Color("black"),opacity:1,thickness:.05,size:new st.Vector2},`#include <common>
   #include <morphtarget_pars_vertex>
   #include <skinning_pars_vertex>
   #include <clipping_planes_pars_vertex>
   uniform float thickness;
   uniform bool screenspace;
   uniform vec2 size;
   void main() {
     #if defined (USE_SKINNING)
	     #include <beginnormal_vertex>
       #include <morphnormal_vertex>
       #include <skinbase_vertex>
       #include <skinnormal_vertex>
       #include <defaultnormal_vertex>
     #endif
     #include <begin_vertex>
	   #include <morphtarget_vertex>
	   #include <skinning_vertex>
     #include <project_vertex>
     #include <clipping_planes_vertex>
     vec4 tNormal = vec4(normal, 0.0);
     vec4 tPosition = vec4(transformed, 1.0);
     #ifdef USE_INSTANCING
       tNormal = instanceMatrix * tNormal;
       tPosition = instanceMatrix * tPosition;
     #endif
     if (screenspace) {
       vec3 newPosition = tPosition.xyz + tNormal.xyz * thickness;
       gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0); 
     } else {
       vec4 clipPosition = projectionMatrix * modelViewMatrix * tPosition;
       vec4 clipNormal = projectionMatrix * modelViewMatrix * tNormal;
       vec2 offset = normalize(clipNormal.xy) * thickness / size * clipPosition.w * 2.0;
       clipPosition.xy += offset;
       gl_Position = clipPosition;
     }
   }`,`uniform vec3 color;
   uniform float opacity;
   #include <clipping_planes_pars_fragment>
   void main(){
     #include <clipping_planes_fragment>
     gl_FragColor = vec4(color, opacity);
     #include <tonemapping_fragment>
     #include <${qe>=154?"colorspace_fragment":"encodings_fragment"}>
   }`);function xf({color:t="black",opacity:e=1,transparent:r=!1,screenspace:n=!1,toneMapped:o=!0,polygonOffset:i=!1,polygonOffsetFactor:a=0,renderOrder:s=0,thickness:l=.05,angle:c=Math.PI,clippingPlanes:u,...f}){let m=$e.useRef(),[d]=$e.useState(()=>new yf({side:st.BackSide})),{gl:g}=Qg(),h=g.getDrawingBufferSize(new st.Vector2);$e.useMemo(()=>Jg({OutlinesMaterial:yf}),[]);let p=$e.useRef(0),v=$e.useRef();return $e.useLayoutEffect(()=>{let y=m.current;if(!y)return;let x=y.parent;if(x&&x.geometry&&(p.current!==c||v.current!==x.geometry)){var w;p.current=c,v.current=x.geometry;let R=(w=y.children)==null?void 0:w[0];R&&(c&&R.geometry.dispose(),y.remove(R)),x.skeleton?(R=new st.SkinnedMesh,R.material=d,R.bind(x.skeleton,x.bindMatrix),y.add(R)):x.isInstancedMesh?(R=new st.InstancedMesh(x.geometry,d,x.count),R.instanceMatrix=x.instanceMatrix,y.add(R)):(R=new st.Mesh,R.material=d,y.add(R)),R.geometry=c?yo(x.geometry,c):x.geometry,R.morphTargetInfluences=x.morphTargetInfluences,R.morphTargetDictionary=x.morphTargetDictionary}}),$e.useLayoutEffect(()=>{let y=m.current;if(!y)return;let x=y.children[0];if(x){x.renderOrder=s;let w=y.parent;gf(x,{morphTargetInfluences:w.morphTargetInfluences,morphTargetDictionary:w.morphTargetDictionary}),gf(x.material,{transparent:r,thickness:l,color:t,opacity:e,size:h,screenspace:n,toneMapped:o,polygonOffset:i,polygonOffsetFactor:a,clippingPlanes:u,clipping:u&&u.length>0})}}),$e.useEffect(()=>()=>{let y=m.current;if(!y)return;let x=y.children[0];x&&(c&&x.geometry.dispose(),y.remove(x))},[]),$e.createElement("group",C({ref:m},f))}import{useFrame as wf,useThree as Rf,createPortal as sy}from"@react-three/fiber";import*as ve from"react";import{Vector3 as Ef,Object3D as cy,Vector2 as ly}from"three";import*as J from"three";var ey=Object.defineProperty,ty=(t,e,r)=>e in t?ey(t,e,{enumerable:!0,configurable:!0,writable:!0,value:r}):t[e]=r,re=(t,e,r)=>(ty(t,typeof e!="symbol"?e+"":e,r),r);function ms(t,e,r,n,o){let i;if(t=t.subarray||t.slice?t:t.buffer,r=r.subarray||r.slice?r:r.buffer,t=e?t.subarray?t.subarray(e,o&&e+o):t.slice(e,o&&e+o):t,r.set)r.set(t,n);else for(i=0;i<t.length;i++)r[i+n]=t[i];return r}function ry(t){return t instanceof Float32Array?t:t instanceof J.BufferGeometry?t.getAttribute("position").array:t.map(e=>{let r=Array.isArray(e);return e instanceof J.Vector3?[e.x,e.y,e.z]:e instanceof J.Vector2?[e.x,e.y,0]:r&&e.length===3?[e[0],e[1],e[2]]:r&&e.length===2?[e[0],e[1],0]:e}).flat()}var Si=class extends J.BufferGeometry{constructor(){super(),re(this,"type","MeshLine"),re(this,"isMeshLine",!0),re(this,"positions",[]),re(this,"previous",[]),re(this,"next",[]),re(this,"side",[]),re(this,"width",[]),re(this,"indices_array",[]),re(this,"uvs",[]),re(this,"counters",[]),re(this,"widthCallback",null),re(this,"_attributes"),re(this,"_points",[]),re(this,"points"),re(this,"matrixWorld",new J.Matrix4),Object.defineProperties(this,{points:{enumerable:!0,get(){return this._points},set(e){this.setPoints(e,this.widthCallback)}}})}setMatrixWorld(e){this.matrixWorld=e}setPoints(e,r){if(e=ry(e),this._points=e,this.widthCallback=r??null,this.positions=[],this.counters=[],e.length&&e[0]instanceof J.Vector3)for(let n=0;n<e.length;n++){let o=e[n],i=n/(e.length-1);this.positions.push(o.x,o.y,o.z),this.positions.push(o.x,o.y,o.z),this.counters.push(i),this.counters.push(i)}else for(let n=0;n<e.length;n+=3){let o=n/(e.length-1);this.positions.push(e[n],e[n+1],e[n+2]),this.positions.push(e[n],e[n+1],e[n+2]),this.counters.push(o),this.counters.push(o)}this.process()}compareV3(e,r){let n=e*6,o=r*6;return this.positions[n]===this.positions[o]&&this.positions[n+1]===this.positions[o+1]&&this.positions[n+2]===this.positions[o+2]}copyV3(e){let r=e*6;return[this.positions[r],this.positions[r+1],this.positions[r+2]]}process(){let e=this.positions.length/6;this.previous=[],this.next=[],this.side=[],this.width=[],this.indices_array=[],this.uvs=[];let r,n;this.compareV3(0,e-1)?n=this.copyV3(e-2):n=this.copyV3(0),this.previous.push(n[0],n[1],n[2]),this.previous.push(n[0],n[1],n[2]);for(let o=0;o<e;o++){if(this.side.push(1),this.side.push(-1),this.widthCallback?r=this.widthCallback(o/(e-1)):r=1,this.width.push(r),this.width.push(r),this.uvs.push(o/(e-1),0),this.uvs.push(o/(e-1),1),o<e-1){n=this.copyV3(o),this.previous.push(n[0],n[1],n[2]),this.previous.push(n[0],n[1],n[2]);let i=o*2;this.indices_array.push(i,i+1,i+2),this.indices_array.push(i+2,i+1,i+3)}o>0&&(n=this.copyV3(o),this.next.push(n[0],n[1],n[2]),this.next.push(n[0],n[1],n[2]))}this.compareV3(e-1,0)?n=this.copyV3(1):n=this.copyV3(e-1),this.next.push(n[0],n[1],n[2]),this.next.push(n[0],n[1],n[2]),!this._attributes||this._attributes.position.count!==this.counters.length?this._attributes={position:new J.BufferAttribute(new Float32Array(this.positions),3),previous:new J.BufferAttribute(new Float32Array(this.previous),3),next:new J.BufferAttribute(new Float32Array(this.next),3),side:new J.BufferAttribute(new Float32Array(this.side),1),width:new J.BufferAttribute(new Float32Array(this.width),1),uv:new J.BufferAttribute(new Float32Array(this.uvs),2),index:new J.BufferAttribute(new Uint16Array(this.indices_array),1),counters:new J.BufferAttribute(new Float32Array(this.counters),1)}:(this._attributes.position.copyArray(new Float32Array(this.positions)),this._attributes.position.needsUpdate=!0,this._attributes.previous.copyArray(new Float32Array(this.previous)),this._attributes.previous.needsUpdate=!0,this._attributes.next.copyArray(new Float32Array(this.next)),this._attributes.next.needsUpdate=!0,this._attributes.side.copyArray(new Float32Array(this.side)),this._attributes.side.needsUpdate=!0,this._attributes.width.copyArray(new Float32Array(this.width)),this._attributes.width.needsUpdate=!0,this._attributes.uv.copyArray(new Float32Array(this.uvs)),this._attributes.uv.needsUpdate=!0,this._attributes.index.copyArray(new Uint16Array(this.indices_array)),this._attributes.index.needsUpdate=!0),this.setAttribute("position",this._attributes.position),this.setAttribute("previous",this._attributes.previous),this.setAttribute("next",this._attributes.next),this.setAttribute("side",this._attributes.side),this.setAttribute("width",this._attributes.width),this.setAttribute("uv",this._attributes.uv),this.setAttribute("counters",this._attributes.counters),this.setAttribute("position",this._attributes.position),this.setAttribute("previous",this._attributes.previous),this.setAttribute("next",this._attributes.next),this.setAttribute("side",this._attributes.side),this.setAttribute("width",this._attributes.width),this.setAttribute("uv",this._attributes.uv),this.setAttribute("counters",this._attributes.counters),this.setIndex(this._attributes.index),this.computeBoundingSphere(),this.computeBoundingBox()}advance({x:e,y:r,z:n}){let o=this._attributes.position.array,i=this._attributes.previous.array,a=this._attributes.next.array,s=o.length;ms(o,0,i,0,s),ms(o,6,o,0,s-6),o[s-6]=e,o[s-5]=r,o[s-4]=n,o[s-3]=e,o[s-2]=r,o[s-1]=n,ms(o,6,a,0,s-6),a[s-6]=e,a[s-5]=r,a[s-4]=n,a[s-3]=e,a[s-2]=r,a[s-1]=n,this._attributes.position.needsUpdate=!0,this._attributes.previous.needsUpdate=!0,this._attributes.next.needsUpdate=!0}},ny=`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  #include <fog_pars_vertex>
  #include <clipping_planes_pars_vertex>

  attribute vec3 previous;
  attribute vec3 next;
  attribute float side;
  attribute float width;
  attribute float counters;
  
  uniform vec2 resolution;
  uniform float lineWidth;
  uniform vec3 color;
  uniform float opacity;
  uniform float sizeAttenuation;
  
  varying vec2 vUV;
  varying vec4 vColor;
  varying float vCounters;
  
  vec2 fix(vec4 i, float aspect) {
    vec2 res = i.xy / i.w;
    res.x *= aspect;
    return res;
  }
  
  void main() {
    float aspect = resolution.x / resolution.y;
    vColor = vec4(color, opacity);
    vUV = uv;
    vCounters = counters;
  
    mat4 m = projectionMatrix * modelViewMatrix;
    vec4 finalPosition = m * vec4(position, 1.0) * aspect;
    vec4 prevPos = m * vec4(previous, 1.0);
    vec4 nextPos = m * vec4(next, 1.0);
  
    vec2 currentP = fix(finalPosition, aspect);
    vec2 prevP = fix(prevPos, aspect);
    vec2 nextP = fix(nextPos, aspect);
  
    float w = lineWidth * width;
  
    vec2 dir;
    if (nextP == currentP) dir = normalize(currentP - prevP);
    else if (prevP == currentP) dir = normalize(nextP - currentP);
    else {
      vec2 dir1 = normalize(currentP - prevP);
      vec2 dir2 = normalize(nextP - currentP);
      dir = normalize(dir1 + dir2);
  
      vec2 perp = vec2(-dir1.y, dir1.x);
      vec2 miter = vec2(-dir.y, dir.x);
      //w = clamp(w / dot(miter, perp), 0., 4. * lineWidth * width);
    }
  
    //vec2 normal = (cross(vec3(dir, 0.), vec3(0., 0., 1.))).xy;
    vec4 normal = vec4(-dir.y, dir.x, 0., 1.);
    normal.xy *= .5 * w;
    //normal *= projectionMatrix;
    if (sizeAttenuation == 0.) {
      normal.xy *= finalPosition.w;
      normal.xy /= (vec4(resolution, 0., 1.) * projectionMatrix).xy * aspect;
    }
  
    finalPosition.xy += normal.xy * side;
    gl_Position = finalPosition;
    #include <logdepthbuf_vertex>
    #include <fog_vertex>
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    #include <clipping_planes_vertex>
    #include <fog_vertex>
  }
`,oy=parseInt(J.REVISION.replace(/\D+/g,"")),iy=oy>=154?"colorspace_fragment":"encodings_fragment",ay=`
  #include <fog_pars_fragment>
  #include <logdepthbuf_pars_fragment>
  #include <clipping_planes_pars_fragment>
  
  uniform sampler2D map;
  uniform sampler2D alphaMap;
  uniform float useGradient;
  uniform float useMap;
  uniform float useAlphaMap;
  uniform float useDash;
  uniform float dashArray;
  uniform float dashOffset;
  uniform float dashRatio;
  uniform float visibility;
  uniform float alphaTest;
  uniform vec2 repeat;
  uniform vec3 gradient[2];
  
  varying vec2 vUV;
  varying vec4 vColor;
  varying float vCounters;
  
  void main() {
    #include <logdepthbuf_fragment>
    vec4 diffuseColor = vColor;
    if (useGradient == 1.) diffuseColor = vec4(mix(gradient[0], gradient[1], vCounters), 1.0);
    if (useMap == 1.) diffuseColor *= texture2D(map, vUV * repeat);
    if (useAlphaMap == 1.) diffuseColor.a *= texture2D(alphaMap, vUV * repeat).a;
    if (diffuseColor.a < alphaTest) discard;
    if (useDash == 1.) diffuseColor.a *= ceil(mod(vCounters + dashOffset, dashArray) - (dashArray * dashRatio));
    diffuseColor.a *= step(vCounters, visibility);
    #include <clipping_planes_fragment>
    gl_FragColor = diffuseColor;     
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <${iy}>
  }
`,Mi=class extends J.ShaderMaterial{constructor(e){super({uniforms:{...J.UniformsLib.fog,lineWidth:{value:1},map:{value:null},useMap:{value:0},alphaMap:{value:null},useAlphaMap:{value:0},color:{value:new J.Color(16777215)},gradient:{value:[new J.Color(16711680),new J.Color(65280)]},opacity:{value:1},resolution:{value:new J.Vector2(1,1)},sizeAttenuation:{value:1},dashArray:{value:0},dashOffset:{value:0},dashRatio:{value:.5},useDash:{value:0},useGradient:{value:0},visibility:{value:1},alphaTest:{value:0},repeat:{value:new J.Vector2(1,1)}},vertexShader:ny,fragmentShader:ay}),re(this,"lineWidth"),re(this,"map"),re(this,"useMap"),re(this,"alphaMap"),re(this,"useAlphaMap"),re(this,"color"),re(this,"gradient"),re(this,"resolution"),re(this,"sizeAttenuation"),re(this,"dashArray"),re(this,"dashOffset"),re(this,"dashRatio"),re(this,"useDash"),re(this,"useGradient"),re(this,"visibility"),re(this,"repeat"),this.type="MeshLineMaterial",Object.defineProperties(this,{lineWidth:{enumerable:!0,get(){return this.uniforms.lineWidth.value},set(r){this.uniforms.lineWidth.value=r}},map:{enumerable:!0,get(){return this.uniforms.map.value},set(r){this.uniforms.map.value=r}},useMap:{enumerable:!0,get(){return this.uniforms.useMap.value},set(r){this.uniforms.useMap.value=r}},alphaMap:{enumerable:!0,get(){return this.uniforms.alphaMap.value},set(r){this.uniforms.alphaMap.value=r}},useAlphaMap:{enumerable:!0,get(){return this.uniforms.useAlphaMap.value},set(r){this.uniforms.useAlphaMap.value=r}},color:{enumerable:!0,get(){return this.uniforms.color.value},set(r){this.uniforms.color.value=r}},gradient:{enumerable:!0,get(){return this.uniforms.gradient.value},set(r){this.uniforms.gradient.value=r}},opacity:{enumerable:!0,get(){return this.uniforms.opacity.value},set(r){this.uniforms.opacity.value=r}},resolution:{enumerable:!0,get(){return this.uniforms.resolution.value},set(r){this.uniforms.resolution.value.copy(r)}},sizeAttenuation:{enumerable:!0,get(){return this.uniforms.sizeAttenuation.value},set(r){this.uniforms.sizeAttenuation.value=r}},dashArray:{enumerable:!0,get(){return this.uniforms.dashArray.value},set(r){this.uniforms.dashArray.value=r,this.useDash=r!==0?1:0}},dashOffset:{enumerable:!0,get(){return this.uniforms.dashOffset.value},set(r){this.uniforms.dashOffset.value=r}},dashRatio:{enumerable:!0,get(){return this.uniforms.dashRatio.value},set(r){this.uniforms.dashRatio.value=r}},useDash:{enumerable:!0,get(){return this.uniforms.useDash.value},set(r){this.uniforms.useDash.value=r}},useGradient:{enumerable:!0,get(){return this.uniforms.useGradient.value},set(r){this.uniforms.useGradient.value=r}},visibility:{enumerable:!0,get(){return this.uniforms.visibility.value},set(r){this.uniforms.visibility.value=r}},alphaTest:{enumerable:!0,get(){return this.uniforms.alphaTest.value},set(r){this.uniforms.alphaTest.value=r}},repeat:{enumerable:!0,get(){return this.uniforms.repeat.value},set(r){this.uniforms.repeat.value.copy(r)}}}),this.setValues(e)}copy(e){return super.copy(e),this.lineWidth=e.lineWidth,this.map=e.map,this.useMap=e.useMap,this.alphaMap=e.alphaMap,this.useAlphaMap=e.useAlphaMap,this.color.copy(e.color),this.gradient=e.gradient,this.opacity=e.opacity,this.resolution.copy(e.resolution),this.sizeAttenuation=e.sizeAttenuation,this.dashArray=e.dashArray,this.dashOffset=e.dashOffset,this.dashRatio=e.dashRatio,this.useDash=e.useDash,this.useGradient=e.useGradient,this.visibility=e.visibility,this.alphaTest=e.alphaTest,this.repeat.copy(e.repeat),this}};var bf={width:.2,length:1,decay:1,local:!1,stride:0,interval:1},uy=(t,e=1)=>(t.set(t.subarray(e)),t.fill(-1/0,-e),t);function ds(t,e){let{length:r,local:n,decay:o,interval:i,stride:a}={...bf,...e},s=ve.useRef(),[l]=ve.useState(()=>new Ef);ve.useLayoutEffect(()=>{t&&(s.current=Float32Array.from({length:r*10*3},(f,m)=>t.position.getComponent(m%3)))},[r,t]);let c=ve.useRef(new Ef),u=ve.useRef(0);return wf(()=>{if(t&&s.current){if(u.current===0){let f;n?f=t.position:(t.getWorldPosition(l),f=l);let m=1*o;for(let d=0;d<m;d++)f.distanceTo(c.current)<a||(uy(s.current,3),s.current.set(f.toArray(),s.current.length-3));c.current.copy(f)}u.current++,u.current=u.current%i}}),s}var Sf=ve.forwardRef((t,e)=>{let{children:r}=t,{width:n,length:o,decay:i,local:a,stride:s,interval:l}={...bf,...t},{color:c="hotpink",attenuation:u,target:f}=t,m=Rf(w=>w.size),d=Rf(w=>w.scene),g=ve.useRef(null),[h,p]=ve.useState(null),v=ds(h,{length:o,decay:i,local:a,stride:s,interval:l});ve.useEffect(()=>{let w=f?.current||g.current.children.find(R=>R instanceof cy);w&&p(w)},[v,f]);let y=ve.useMemo(()=>new Si,[]),x=ve.useMemo(()=>{var w;let R=new Mi({lineWidth:.1*n,color:c,sizeAttenuation:1,resolution:new ly(m.width,m.height)}),E;if(r)if(Array.isArray(r))E=r.find(S=>{let M=S;return typeof M.type=="string"&&M.type==="meshLineMaterial"});else{let S=r;typeof S.type=="string"&&S.type==="meshLineMaterial"&&(E=S)}return typeof((w=E)==null?void 0:w.props)=="object"&&R.setValues(E.props),R},[n,c,m,r]);return ve.useEffect(()=>{x.uniforms.resolution.value.set(m.width,m.height)},[m]),wf(()=>{v.current&&y.setPoints(v.current,u)}),ve.createElement("group",null,sy(ve.createElement("mesh",{ref:e,geometry:y,material:x}),d),ve.createElement("group",{ref:g},r))});import*as Mf from"three";import*as pt from"react";function fy(t,{keys:e=["near","far","color","distance","decay","penumbra","angle","intensity","skeleton","visible","castShadow","receiveShadow","morphTargetDictionary","morphTargetInfluences","name","geometry","material","position","rotation","scale","up","userData","bindMode","bindMatrix","bindMatrixInverse","skeleton"],deep:r,inject:n,castShadow:o,receiveShadow:i}){let a={};for(let s of e)a[s]=t[s];return r&&(a.geometry&&r!=="materialsOnly"&&(a.geometry=a.geometry.clone()),a.material&&r!=="geometriesOnly"&&(a.material=a.material.clone())),n&&(typeof n=="function"?a={...a,children:n(t)}:pt.isValidElement(n)?a={...a,children:n}:a={...a,...n}),t instanceof Mf.Mesh&&(o&&(a.castShadow=!0),i&&(a.receiveShadow=!0)),a}var _i=pt.forwardRef(({isChild:t=!1,object:e,children:r,deep:n,castShadow:o,receiveShadow:i,inject:a,keys:s,...l},c)=>{let u={keys:s,deep:n,inject:a,castShadow:o,receiveShadow:i};if(e=pt.useMemo(()=>{if(t===!1&&!Array.isArray(e)){let g=!1;if(e.traverse(h=>{h.isSkinnedMesh&&(g=!0)}),g)return ts.clone(e)}return e},[e,t]),Array.isArray(e))return pt.createElement("group",C({},l,{ref:c}),e.map(g=>pt.createElement(_i,C({key:g.uuid,object:g},u))),r);let{children:f,...m}=fy(e,u),d=e.type[0].toLowerCase()+e.type.slice(1);return pt.createElement(d,C({},m,l,{ref:c}),e.children.map(g=>g.type==="Bone"?pt.createElement("primitive",C({key:g.uuid,object:g},u)):pt.createElement(_i,C({key:g.uuid,object:g},u,{isChild:!0}))),r,f)});import*as ze from"react";import{useThree as hs,useFrame as my}from"@react-three/fiber";import*as Mr from"react";import*as Dt from"three";import{useThree as _f}from"@react-three/fiber";function en(t,e,r){let n=_f(m=>m.size),o=_f(m=>m.viewport),i=typeof t=="number"?t:n.width*o.dpr,a=typeof e=="number"?e:n.height*o.dpr,s=(typeof t=="number"?r:t)||{},{samples:l=0,depth:c,...u}=s,f=Mr.useMemo(()=>{let m=new Dt.WebGLRenderTarget(i,a,{minFilter:Dt.LinearFilter,magFilter:Dt.LinearFilter,type:Dt.HalfFloatType,...u});return c&&(m.depthTexture=new Dt.DepthTexture(i,a,Dt.FloatType)),m.samples=l,m},[]);return Mr.useLayoutEffect(()=>{f.setSize(i,a),l&&(f.samples=l)},[l,f,i,a]),Mr.useEffect(()=>()=>f.dispose(),[]),f}var dy=t=>typeof t=="function",Tf=ze.forwardRef(({envMap:t,resolution:e=256,frames:r=1/0,children:n,makeDefault:o,...i},a)=>{let s=hs(({set:p})=>p),l=hs(({camera:p})=>p),c=hs(({size:p})=>p),u=ze.useRef(null);ze.useImperativeHandle(a,()=>u.current,[]);let f=ze.useRef(null),m=en(e);ze.useLayoutEffect(()=>{i.manual||u.current.updateProjectionMatrix()},[c,i]),ze.useLayoutEffect(()=>{u.current.updateProjectionMatrix()}),ze.useLayoutEffect(()=>{if(o){let p=l;return s(()=>({camera:u.current})),()=>s(()=>({camera:p}))}},[u,o,s]);let d=0,g=null,h=dy(n);return my(p=>{h&&(r===1/0||d<r)&&(f.current.visible=!1,p.gl.setRenderTarget(m),g=p.scene.background,t&&(p.scene.background=t),p.gl.render(p.scene,u.current),p.scene.background=g,p.gl.setRenderTarget(null),f.current.visible=!0,d++)}),ze.createElement(ze.Fragment,null,ze.createElement("orthographicCamera",C({left:c.width/-2,right:c.width/2,top:c.height/2,bottom:c.height/-2,ref:u},i),!h&&n),ze.createElement("group",{ref:f},h&&n(m.texture)))});import*as Ue from"react";import{useThree as ps,useFrame as hy}from"@react-three/fiber";var py=t=>typeof t=="function",Pf=Ue.forwardRef(({envMap:t,resolution:e=256,frames:r=1/0,makeDefault:n,children:o,...i},a)=>{let s=ps(({set:p})=>p),l=ps(({camera:p})=>p),c=ps(({size:p})=>p),u=Ue.useRef(null);Ue.useImperativeHandle(a,()=>u.current,[]);let f=Ue.useRef(null),m=en(e);Ue.useLayoutEffect(()=>{i.manual||(u.current.aspect=c.width/c.height)},[c,i]),Ue.useLayoutEffect(()=>{u.current.updateProjectionMatrix()});let d=0,g=null,h=py(o);return hy(p=>{h&&(r===1/0||d<r)&&(f.current.visible=!1,p.gl.setRenderTarget(m),g=p.scene.background,t&&(p.scene.background=t),p.gl.render(p.scene,u.current),p.scene.background=g,p.gl.setRenderTarget(null),f.current.visible=!0,d++)}),Ue.useLayoutEffect(()=>{if(n){let p=l;return s(()=>({camera:u.current})),()=>s(()=>({camera:p}))}},[u,n,s]),Ue.createElement(Ue.Fragment,null,Ue.createElement("perspectiveCamera",C({ref:u},i),!h&&o),Ue.createElement("group",{ref:f},h&&o(m.texture)))});import{useThree as _n,useFrame as vy}from"@react-three/fiber";import*as ir from"react";var Af=ir.forwardRef((t={enableDamping:!0},e)=>{let{domElement:r,camera:n,makeDefault:o,onChange:i,onStart:a,onEnd:s,...l}=t,c=_n(y=>y.invalidate),u=_n(y=>y.camera),f=_n(y=>y.gl),m=_n(y=>y.events),d=_n(y=>y.set),g=_n(y=>y.get),h=r||m.connected||f.domElement,p=n||u,v=ir.useMemo(()=>new Eo(p),[p]);return ir.useEffect(()=>{v.connect(h);let y=x=>{c(),i&&i(x)};return v.addEventListener("change",y),a&&v.addEventListener("start",a),s&&v.addEventListener("end",s),()=>{v.dispose(),v.removeEventListener("change",y),a&&v.removeEventListener("start",a),s&&v.removeEventListener("end",s)}},[i,a,s,v,c,h]),ir.useEffect(()=>{if(o){let y=g().controls;return d({controls:v}),()=>d({controls:y})}},[o,v]),vy(()=>v.update(),-1),ir.createElement("primitive",C({ref:e,object:v,enableDamping:!0},l))});import{useThree as _r,useFrame as gy}from"@react-three/fiber";import*as Vt from"react";var Cf=Vt.forwardRef(({makeDefault:t,camera:e,regress:r,domElement:n,enableDamping:o=!0,keyEvents:i=!1,onChange:a,onStart:s,onEnd:l,...c},u)=>{let f=_r(E=>E.invalidate),m=_r(E=>E.camera),d=_r(E=>E.gl),g=_r(E=>E.events),h=_r(E=>E.setEvents),p=_r(E=>E.set),v=_r(E=>E.get),y=_r(E=>E.performance),x=e||m,w=n||g.connected||d.domElement,R=Vt.useMemo(()=>new bn(x),[x]);return gy(()=>{R.enabled&&R.update()},-1),Vt.useEffect(()=>(i&&R.connect(i===!0?w:i),R.connect(w),()=>{R.dispose()}),[i,w,r,R,f]),Vt.useEffect(()=>{let E=T=>{f(),r&&y.regress(),a&&a(T)},S=T=>{s&&s(T)},M=T=>{l&&l(T)};return R.addEventListener("change",E),R.addEventListener("start",S),R.addEventListener("end",M),()=>{R.removeEventListener("start",S),R.removeEventListener("end",M),R.removeEventListener("change",E)}},[a,s,l,R,f,h]),Vt.useEffect(()=>{if(t){let E=v().controls;return p({controls:R}),()=>p({controls:E})}},[t,R]),Vt.createElement("primitive",C({ref:u,object:R,enableDamping:o},c))});import{useThree as tn}from"@react-three/fiber";import*as jt from"react";var Df=jt.forwardRef(({domElement:t,selector:e,onChange:r,onLock:n,onUnlock:o,enabled:i=!0,makeDefault:a,...s},l)=>{let{camera:c,...u}=s,f=tn(R=>R.setEvents),m=tn(R=>R.gl),d=tn(R=>R.camera),g=tn(R=>R.invalidate),h=tn(R=>R.events),p=tn(R=>R.get),v=tn(R=>R.set),y=c||d,x=t||h.connected||m.domElement,w=jt.useMemo(()=>new Ro(y),[y]);return jt.useEffect(()=>{if(i){w.connect(x);let R=p().events.compute;return f({compute(E,S){let M=S.size.width/2,T=S.size.height/2;S.pointer.set(M/S.size.width*2-1,-(T/S.size.height)*2+1),S.raycaster.setFromCamera(S.pointer,S.camera)}}),()=>{w.disconnect(),f({compute:R})}}},[i,w]),jt.useEffect(()=>{let R=M=>{g(),r&&r(M)};w.addEventListener("change",R),n&&w.addEventListener("lock",n),o&&w.addEventListener("unlock",o);let E=()=>w.lock(),S=e?Array.from(document.querySelectorAll(e)):[document];return S.forEach(M=>M&&M.addEventListener("click",E)),()=>{w.removeEventListener("change",R),n&&w.removeEventListener("lock",n),o&&w.removeEventListener("unlock",o),S.forEach(M=>M?M.removeEventListener("click",E):void 0)}},[r,n,o,e,w,g]),jt.useEffect(()=>{if(a){let R=p().controls;return v({controls:w}),()=>v({controls:R})}},[a,w]),jt.createElement("primitive",C({ref:l,object:w},u))});import*as Tr from"react";import{useThree as bo,useFrame as yy}from"@react-three/fiber";var If=Tr.forwardRef(({domElement:t,makeDefault:e,...r},n)=>{let o=bo(f=>f.camera),i=bo(f=>f.gl),a=bo(f=>f.events),s=bo(f=>f.get),l=bo(f=>f.set),c=t||a.connected||i.domElement,[u]=Tr.useState(()=>new xo(o,c));return Tr.useEffect(()=>{if(e){let f=s().controls;return l({controls:u}),()=>l({controls:f})}},[e,u]),yy((f,m)=>{u.update(m)},-1),u?Tr.createElement("primitive",C({ref:n,object:u},r)):null});import*as Of from"three";import*as Nt from"react";import{useThree as Lf,createPortal as xy,useFrame as Ry}from"@react-three/fiber";function Ey({defaultScene:t,defaultCamera:e,renderPriority:r=1}){let{gl:n,scene:o,camera:i}=Lf(),a;return Ry(()=>{a=n.autoClear,r===1&&(n.autoClear=!0,n.render(t,e)),n.autoClear=!1,n.clearDepth(),n.render(o,i),n.autoClear=a},r),Nt.createElement("group",{onPointerOver:()=>null})}function kf({children:t,renderPriority:e=1}){let{scene:r,camera:n}=Lf(),[o]=Nt.useState(()=>new Of.Scene);return Nt.createElement(Nt.Fragment,null,xy(Nt.createElement(Nt.Fragment,null,t,Nt.createElement(Ey,{defaultScene:r,defaultCamera:n,renderPriority:e})),o,{events:{priority:e+1}}))}import*as Gt from"react";import*as vt from"three";import{extend as wy,useFrame as by}from"@react-three/fiber";var Sy=Ht({cellSize:.5,sectionSize:1,fadeDistance:100,fadeStrength:1,fadeFrom:1,cellThickness:.5,sectionThickness:1,cellColor:new vt.Color,sectionColor:new vt.Color,infiniteGrid:!1,followCamera:!1,worldCamProjPosition:new vt.Vector3,worldPlanePosition:new vt.Vector3},`
    varying vec3 localPosition;
    varying vec4 worldPosition;

    uniform vec3 worldCamProjPosition;
    uniform vec3 worldPlanePosition;
    uniform float fadeDistance;
    uniform bool infiniteGrid;
    uniform bool followCamera;

    void main() {
      localPosition = position.xzy;
      if (infiniteGrid) localPosition *= 1.0 + fadeDistance;
      
      worldPosition = modelMatrix * vec4(localPosition, 1.0);
      if (followCamera) {
        worldPosition.xyz += (worldCamProjPosition - worldPlanePosition);
        localPosition = (inverse(modelMatrix) * worldPosition).xyz;
      }

      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `,`
    varying vec3 localPosition;
    varying vec4 worldPosition;

    uniform vec3 worldCamProjPosition;
    uniform float cellSize;
    uniform float sectionSize;
    uniform vec3 cellColor;
    uniform vec3 sectionColor;
    uniform float fadeDistance;
    uniform float fadeStrength;
    uniform float fadeFrom;
    uniform float cellThickness;
    uniform float sectionThickness;

    float getGrid(float size, float thickness) {
      vec2 r = localPosition.xz / size;
      vec2 grid = abs(fract(r - 0.5) - 0.5) / fwidth(r);
      float line = min(grid.x, grid.y) + 1.0 - thickness;
      return 1.0 - min(line, 1.0);
    }

    void main() {
      float g1 = getGrid(cellSize, cellThickness);
      float g2 = getGrid(sectionSize, sectionThickness);

      vec3 from = worldCamProjPosition*vec3(fadeFrom);
      float dist = distance(from, worldPosition.xyz);
      float d = 1.0 - min(dist / fadeDistance, 1.0);
      vec3 color = mix(cellColor, sectionColor, min(1.0, sectionThickness * g2));

      gl_FragColor = vec4(color, (g1 + g2) * pow(d, fadeStrength));
      gl_FragColor.a = mix(0.75 * gl_FragColor.a, gl_FragColor.a, g2);
      if (gl_FragColor.a <= 0.0) discard;

      #include <tonemapping_fragment>
      #include <${qe>=154?"colorspace_fragment":"encodings_fragment"}>
    }
  `),Ff=Gt.forwardRef(({args:t,cellColor:e="#000000",sectionColor:r="#2080ff",cellSize:n=.5,sectionSize:o=1,followCamera:i=!1,infiniteGrid:a=!1,fadeDistance:s=100,fadeStrength:l=1,fadeFrom:c=1,cellThickness:u=.5,sectionThickness:f=1,side:m=vt.BackSide,...d},g)=>{wy({GridMaterial:Sy});let h=Gt.useRef(null);Gt.useImperativeHandle(g,()=>h.current,[]);let p=new vt.Plane,v=new vt.Vector3(0,1,0),y=new vt.Vector3(0,0,0);by(R=>{p.setFromNormalAndCoplanarPoint(v,y).applyMatrix4(h.current.matrixWorld);let E=h.current.material,S=E.uniforms.worldCamProjPosition,M=E.uniforms.worldPlanePosition;p.projectPoint(R.camera.position,S.value),M.value.set(0,0,0).applyMatrix4(h.current.matrixWorld)});let x={cellSize:n,sectionSize:o,cellColor:e,sectionColor:r,cellThickness:u,sectionThickness:f},w={fadeDistance:s,fadeStrength:l,fadeFrom:c,infiniteGrid:a,followCamera:i};return Gt.createElement("mesh",C({ref:h,frustumCulled:!1},d),Gt.createElement("gridMaterial",C({transparent:!0,"extensions-derivatives":!0,side:m},x,w)),Gt.createElement("planeGeometry",{args:t}))});var Vf=Ki(Bf());import*as Hf from"react";import{addEffect as My,addAfterEffect as _y}from"@react-three/fiber";import*as Ti from"react";function zf(t,e){typeof t=="function"?t(e):t!=null&&(t.current=e)}function Uf(t,e=[],r){let[n,o]=Ti.useState();return Ti.useLayoutEffect(()=>{let i=t();return o(i),zf(r,i),()=>zf(r,null)},e),n}function jf({showPanel:t=0,className:e,parent:r}){let n=Uf(()=>new Vf.default,[]);return Hf.useEffect(()=>{if(n){let o=r&&r.current||document.body;n.showPanel(t),o?.appendChild(n.dom);let i=(e??"").split(" ").filter(l=>l);i.length&&n.dom.classList.add(...i);let a=My(()=>n.begin()),s=_y(()=>n.end());return()=>{i.length&&n.dom.classList.remove(...i),o?.removeChild(n.dom),a(),s()}}},[r,n,e,t]),null}import*as gt from"react";import{Object3D as Nf,AnimationMixer as Ty}from"three";import{useFrame as Py}from"@react-three/fiber";function Gf(t,e){let r=gt.useRef(),[n]=gt.useState(()=>e?e instanceof Nf?{current:e}:e:r),[o]=gt.useState(()=>new Ty(void 0));gt.useLayoutEffect(()=>{e&&(n.current=e instanceof Nf?e:e.current),o._root=n.current});let i=gt.useRef({}),a=gt.useMemo(()=>{let s={};return t.forEach(l=>Object.defineProperty(s,l.name,{enumerable:!0,get(){if(n.current)return i.current[l.name]||(i.current[l.name]=o.clipAction(l,n.current))},configurable:!0})),{ref:n,clips:t,actions:s,names:t.map(l=>l.name),mixer:o}},[t]);return Py((s,l)=>o.update(l)),gt.useEffect(()=>{let s=n.current;return()=>{i.current={},o.stopAllAction(),Object.values(a.actions).forEach(l=>{s&&o.uncacheAction(l,s)})}},[t]),a}import{Box3 as Ay,Vector3 as Cy,Sphere as Dy}from"three";import*as et from"react";var Pi=et.forwardRef(function({children:e,disable:r,disableX:n,disableY:o,disableZ:i,left:a,right:s,top:l,bottom:c,front:u,back:f,onCentered:m,precise:d=!0,cacheKey:g=0,...h},p){let v=et.useRef(null),y=et.useRef(null),x=et.useRef(null);return et.useLayoutEffect(()=>{y.current.matrixWorld.identity();let w=new Ay().setFromObject(x.current,d),R=new Cy,E=new Dy,S=w.max.x-w.min.x,M=w.max.y-w.min.y,T=w.max.z-w.min.z;w.getCenter(R),w.getBoundingSphere(E);let _=l?M/2:c?-M/2:0,P=a?-S/2:s?S/2:0,I=u?T/2:f?-T/2:0;y.current.position.set(r||n?0:-R.x+P,r||o?0:-R.y+_,r||i?0:-R.z+I),typeof m<"u"&&m({parent:v.current.parent,container:v.current,width:S,height:M,depth:T,boundingBox:w,boundingSphere:E,center:R,verticalAlignment:_,horizontalAlignment:P,depthAlignment:I})},[g,m,l,a,u,r,n,o,i,d,s,c,f]),et.useImperativeHandle(p,()=>v.current,[]),et.createElement("group",C({ref:v},h),et.createElement("group",{ref:y},et.createElement("group",{ref:x},e)))});import*as ge from"three";import*as $ from"react";import{extend as ky,useFrame as Fy}from"@react-three/fiber";var Tn=Ki(Qf());import{cloneElement as Ly}from"react";function Ai(t){return Jf(t.children,t.components)}Ai.propTypes={children:Tn.default.func.isRequired,components:Tn.default.arrayOf(Tn.default.oneOfType([Tn.default.element,Tn.default.func])).isRequired};function Jf(t,e,r){if(r=r||[],!e[0])return t(r);function n(o){return Jf(t,e.slice(1),r.concat([o]))}return typeof e[0]=="function"?e[0]({results:r,render:n}):Ly(e[0],{children:n})}var ys=(t,e)=>{"updateRanges"in t?t.updateRanges[0]=e:t.updateRange=e};function By(t){return typeof t=="function"}var em=new ge.Matrix4,tm=new ge.Matrix4,Ci=[],So=new ge.Mesh,Di=class extends ge.Group{constructor(){super(),this.color=new ge.Color("white"),this.instance={current:void 0},this.instanceKey={current:void 0}}get geometry(){var e;return(e=this.instance.current)==null?void 0:e.geometry}raycast(e,r){let n=this.instance.current;if(!n||!n.geometry||!n.material)return;So.geometry=n.geometry;let o=n.matrixWorld,i=n.userData.instances.indexOf(this.instanceKey);if(!(i===-1||i>n.count)){n.getMatrixAt(i,em),tm.multiplyMatrices(o,em),So.matrixWorld=tm,n.material instanceof ge.Material?So.material.side=n.material.side:So.material.side=n.material[0].side,So.raycast(e,Ci);for(let a=0,s=Ci.length;a<s;a++){let l=Ci[a];l.instanceId=i,l.object=this,r.push(l)}Ci.length=0}}},sm=$.createContext(null),rm=new ge.Matrix4,nm=new ge.Matrix4,zy=new ge.Matrix4,om=new ge.Vector3,im=new ge.Quaternion,am=new ge.Vector3,Uy=t=>t.isInstancedBufferAttribute,xs=$.forwardRef(({context:t,children:e,...r},n)=>{$.useMemo(()=>ky({PositionMesh:Di}),[]);let o=$.useRef();$.useImperativeHandle(n,()=>o.current,[]);let{subscribe:i,getParent:a}=$.useContext(t||sm);return $.useLayoutEffect(()=>i(o),[]),$.createElement("positionMesh",C({instance:a(),instanceKey:o,ref:o},r),e)}),Rs=$.forwardRef(({context:t,children:e,range:r,limit:n=1e3,frames:o=1/0,...i},a)=>{let[{localContext:s,instance:l}]=$.useState(()=>{let y=$.createContext(null);return{localContext:y,instance:$.forwardRef((x,w)=>$.createElement(xs,C({context:y},x,{ref:w})))}}),c=$.useRef(null);$.useImperativeHandle(a,()=>c.current,[]);let[u,f]=$.useState([]),[[m,d]]=$.useState(()=>{let y=new Float32Array(n*16);for(let x=0;x<n;x++)zy.identity().toArray(y,x*16);return[y,new Float32Array([...new Array(n*3)].map(()=>1))]});$.useEffect(()=>{c.current.instanceMatrix.needsUpdate=!0});let g=0,h=0,p=$.useRef([]);$.useLayoutEffect(()=>{p.current=Object.entries(c.current.geometry.attributes).filter(([y,x])=>Uy(x))}),Fy(()=>{if(o===1/0||g<o){c.current.updateMatrix(),c.current.updateMatrixWorld(),rm.copy(c.current.matrixWorld).invert(),h=Math.min(n,r!==void 0?r:n,u.length),c.current.count=h,ys(c.current.instanceMatrix,{offset:0,count:h*16}),ys(c.current.instanceColor,{offset:0,count:h*3});for(let y=0;y<u.length;y++){let x=u[y].current;x.matrixWorld.decompose(om,im,am),nm.compose(om,im,am).premultiply(rm),nm.toArray(m,y*16),c.current.instanceMatrix.needsUpdate=!0,x.color.toArray(d,y*3),c.current.instanceColor.needsUpdate=!0}g++}});let v=$.useMemo(()=>({getParent:()=>c,subscribe:y=>(f(x=>[...x,y]),()=>f(x=>x.filter(w=>w.current!==y.current)))}),[]);return $.createElement("instancedMesh",C({userData:{instances:u,limit:n,frames:o},matrixAutoUpdate:!1,ref:c,args:[null,null,0],raycast:()=>null},i),$.createElement("instancedBufferAttribute",{attach:"instanceMatrix",count:m.length/16,array:m,itemSize:16,usage:ge.DynamicDrawUsage}),$.createElement("instancedBufferAttribute",{attach:"instanceColor",count:d.length/3,array:d,itemSize:3,usage:ge.DynamicDrawUsage}),By(e)?$.createElement(s.Provider,{value:v},e(l)):t?$.createElement(t.Provider,{value:v},e):$.createElement(sm.Provider,{value:v},e))}),cm=$.forwardRef(function({meshes:e,children:r,...n},o){let i=Array.isArray(e);if(!i)for(let a of Object.keys(e))e[a].isMesh||delete e[a];return $.createElement("group",{ref:o},$.createElement(Ai,{components:(i?e:Object.values(e)).map(({geometry:a,material:s})=>$.createElement(Rs,C({key:a.uuid,geometry:a,material:s},n)))},a=>i?r(...a):r(Object.keys(e).filter(s=>e[s].isMesh).reduce((s,l,c)=>({...s,[l]:a[c]}),{}))))});import*as Pn from"react";import{MeshPhysicalMaterial as Hy}from"three";import{useFrame as Vy}from"@react-three/fiber";var lm=`#define GLSLIFY 1
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}float snoise(vec3 v){const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;var Es=class extends Hy{constructor(e={}){super(e),this.setValues(e),this._time={value:0},this._distort={value:.4},this._radius={value:1}}onBeforeCompile(e){e.uniforms.time=this._time,e.uniforms.radius=this._radius,e.uniforms.distort=this._distort,e.vertexShader=`
      uniform float time;
      uniform float radius;
      uniform float distort;
      ${lm}
      ${e.vertexShader}
    `,e.vertexShader=e.vertexShader.replace("#include <begin_vertex>",`
        float updateTime = time / 50.0;
        float noise = snoise(vec3(position / 2.0 + updateTime * 5.0));
        vec3 transformed = vec3(position * (noise * pow(distort, 2.0) + radius));
        `)}get time(){return this._time.value}set time(e){this._time.value=e}get distort(){return this._distort.value}set distort(e){this._distort.value=e}get radius(){return this._radius.value}set radius(e){this._radius.value=e}},um=Pn.forwardRef(({speed:t=1,...e},r)=>{let[n]=Pn.useState(()=>new Es);return Vy(o=>n&&(n.time=o.clock.elapsedTime*t)),Pn.createElement("primitive",C({object:n,ref:r,attach:"material"},e))});import*as An from"react";import{MeshStandardMaterial as jy}from"three";import{useFrame as Ny}from"@react-three/fiber";var ws=class extends jy{constructor(e={}){super(e),this.setValues(e),this._time={value:0},this._factor={value:1}}onBeforeCompile(e){e.uniforms.time=this._time,e.uniforms.factor=this._factor,e.vertexShader=`
      uniform float time;
      uniform float factor;
      ${e.vertexShader}
    `,e.vertexShader=e.vertexShader.replace("#include <begin_vertex>",`float theta = sin( time + position.y ) / 2.0 * factor;
        float c = cos( theta );
        float s = sin( theta );
        mat3 m = mat3( c, 0, s, 0, 1, 0, -s, 0, c );
        vec3 transformed = vec3( position ) * m;
        vNormal = vNormal * m;`)}get time(){return this._time.value}set time(e){this._time.value=e}get factor(){return this._factor.value}set factor(e){this._factor.value=e}},fm=An.forwardRef(({speed:t=1,...e},r)=>{let[n]=An.useState(()=>new ws);return Ny(o=>n&&(n.time=o.clock.elapsedTime*t)),An.createElement("primitive",C({object:n,ref:r,attach:"material"},e))});import*as fe from"react";import{Plane as Qy,Vector3 as In,Matrix4 as hm,Vector4 as pm,PerspectiveCamera as Jy,WebGLRenderTarget as vm,DepthTexture as e1,DepthFormat as t1,UnsignedShortType as r1,LinearFilter as gm,HalfFloatType as n1}from"three";import{extend as o1,useThree as bs,useFrame as i1}from"@react-three/fiber";import{WebGLRenderTarget as Gy,LinearFilter as mm,HalfFloatType as Wy,Vector2 as qy,Scene as $y,Camera as Ky,BufferGeometry as Xy,BufferAttribute as dm,Mesh as Yy}from"three";import*as pe from"three";var Ii=class extends pe.ShaderMaterial{constructor(e=new pe.Vector2){super({uniforms:{inputBuffer:new pe.Uniform(null),depthBuffer:new pe.Uniform(null),resolution:new pe.Uniform(new pe.Vector2),texelSize:new pe.Uniform(new pe.Vector2),halfTexelSize:new pe.Uniform(new pe.Vector2),kernel:new pe.Uniform(0),scale:new pe.Uniform(1),cameraNear:new pe.Uniform(0),cameraFar:new pe.Uniform(1),minDepthThreshold:new pe.Uniform(0),maxDepthThreshold:new pe.Uniform(1),depthScale:new pe.Uniform(0),depthToBlurRatioBias:new pe.Uniform(.25)},fragmentShader:`#include <common>
        #include <dithering_pars_fragment>      
        uniform sampler2D inputBuffer;
        uniform sampler2D depthBuffer;
        uniform float cameraNear;
        uniform float cameraFar;
        uniform float minDepthThreshold;
        uniform float maxDepthThreshold;
        uniform float depthScale;
        uniform float depthToBlurRatioBias;
        varying vec2 vUv;
        varying vec2 vUv0;
        varying vec2 vUv1;
        varying vec2 vUv2;
        varying vec2 vUv3;

        void main() {
          float depthFactor = 0.0;
          
          #ifdef USE_DEPTH
            vec4 depth = texture2D(depthBuffer, vUv);
            depthFactor = smoothstep(minDepthThreshold, maxDepthThreshold, 1.0-(depth.r * depth.a));
            depthFactor *= depthScale;
            depthFactor = max(0.0, min(1.0, depthFactor + 0.25));
          #endif
          
          vec4 sum = texture2D(inputBuffer, mix(vUv0, vUv, depthFactor));
          sum += texture2D(inputBuffer, mix(vUv1, vUv, depthFactor));
          sum += texture2D(inputBuffer, mix(vUv2, vUv, depthFactor));
          sum += texture2D(inputBuffer, mix(vUv3, vUv, depthFactor));
          gl_FragColor = sum * 0.25 ;

          #include <dithering_fragment>
          #include <tonemapping_fragment>
          #include <${qe>=154?"colorspace_fragment":"encodings_fragment"}>
        }`,vertexShader:`uniform vec2 texelSize;
        uniform vec2 halfTexelSize;
        uniform float kernel;
        uniform float scale;
        varying vec2 vUv;
        varying vec2 vUv0;
        varying vec2 vUv1;
        varying vec2 vUv2;
        varying vec2 vUv3;

        void main() {
          vec2 uv = position.xy * 0.5 + 0.5;
          vUv = uv;

          vec2 dUv = (texelSize * vec2(kernel) + halfTexelSize) * scale;
          vUv0 = vec2(uv.x - dUv.x, uv.y + dUv.y);
          vUv1 = vec2(uv.x + dUv.x, uv.y + dUv.y);
          vUv2 = vec2(uv.x + dUv.x, uv.y - dUv.y);
          vUv3 = vec2(uv.x - dUv.x, uv.y - dUv.y);

          gl_Position = vec4(position.xy, 1.0, 1.0);
        }`,blending:pe.NoBlending,depthWrite:!1,depthTest:!1}),this.toneMapped=!1,this.setTexelSize(e.x,e.y),this.kernel=new Float32Array([0,1,2,2,3])}setTexelSize(e,r){this.uniforms.texelSize.value.set(e,r),this.uniforms.halfTexelSize.value.set(e,r).multiplyScalar(.5)}setResolution(e){this.uniforms.resolution.value.copy(e)}};var Cn=class{constructor({gl:e,resolution:r,width:n=500,height:o=500,minDepthThreshold:i=0,maxDepthThreshold:a=1,depthScale:s=0,depthToBlurRatioBias:l=.25}){this.renderToScreen=!1,this.renderTargetA=new Gy(r,r,{minFilter:mm,magFilter:mm,stencilBuffer:!1,depthBuffer:!1,type:Wy}),this.renderTargetB=this.renderTargetA.clone(),this.convolutionMaterial=new Ii,this.convolutionMaterial.setTexelSize(1/n,1/o),this.convolutionMaterial.setResolution(new qy(n,o)),this.scene=new $y,this.camera=new Ky,this.convolutionMaterial.uniforms.minDepthThreshold.value=i,this.convolutionMaterial.uniforms.maxDepthThreshold.value=a,this.convolutionMaterial.uniforms.depthScale.value=s,this.convolutionMaterial.uniforms.depthToBlurRatioBias.value=l,this.convolutionMaterial.defines.USE_DEPTH=s>0;let c=new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),u=new Float32Array([0,0,2,0,0,2]),f=new Xy;f.setAttribute("position",new dm(c,3)),f.setAttribute("uv",new dm(u,2)),this.screen=new Yy(f,this.convolutionMaterial),this.screen.frustumCulled=!1,this.scene.add(this.screen)}render(e,r,n){let o=this.scene,i=this.camera,a=this.renderTargetA,s=this.renderTargetB,l=this.convolutionMaterial,c=l.uniforms;c.depthBuffer.value=r.depthTexture;let u=l.kernel,f=r,m,d,g;for(d=0,g=u.length-1;d<g;++d)m=(d&1)===0?a:s,c.kernel.value=u[d],c.inputBuffer.value=f.texture,e.setRenderTarget(m),e.render(o,i),f=m;c.kernel.value=u[d],c.inputBuffer.value=f.texture,e.setRenderTarget(this.renderToScreen?null:n),e.render(o,i)}};import{MeshStandardMaterial as Zy}from"three";var Dn=class extends Zy{constructor(e={}){super(e),this._tDepth={value:null},this._distortionMap={value:null},this._tDiffuse={value:null},this._tDiffuseBlur={value:null},this._textureMatrix={value:null},this._hasBlur={value:!1},this._mirror={value:0},this._mixBlur={value:0},this._blurStrength={value:.5},this._minDepthThreshold={value:.9},this._maxDepthThreshold={value:1},this._depthScale={value:0},this._depthToBlurRatioBias={value:.25},this._distortion={value:1},this._mixContrast={value:1},this.setValues(e)}onBeforeCompile(e){var r;(r=e.defines)!=null&&r.USE_UV||(e.defines.USE_UV=""),e.uniforms.hasBlur=this._hasBlur,e.uniforms.tDiffuse=this._tDiffuse,e.uniforms.tDepth=this._tDepth,e.uniforms.distortionMap=this._distortionMap,e.uniforms.tDiffuseBlur=this._tDiffuseBlur,e.uniforms.textureMatrix=this._textureMatrix,e.uniforms.mirror=this._mirror,e.uniforms.mixBlur=this._mixBlur,e.uniforms.mixStrength=this._blurStrength,e.uniforms.minDepthThreshold=this._minDepthThreshold,e.uniforms.maxDepthThreshold=this._maxDepthThreshold,e.uniforms.depthScale=this._depthScale,e.uniforms.depthToBlurRatioBias=this._depthToBlurRatioBias,e.uniforms.distortion=this._distortion,e.uniforms.mixContrast=this._mixContrast,e.vertexShader=`
        uniform mat4 textureMatrix;
        varying vec4 my_vUv;
      ${e.vertexShader}`,e.vertexShader=e.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
        my_vUv = textureMatrix * vec4( position, 1.0 );
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );`),e.fragmentShader=`
        uniform sampler2D tDiffuse;
        uniform sampler2D tDiffuseBlur;
        uniform sampler2D tDepth;
        uniform sampler2D distortionMap;
        uniform float distortion;
        uniform float cameraNear;
			  uniform float cameraFar;
        uniform bool hasBlur;
        uniform float mixBlur;
        uniform float mirror;
        uniform float mixStrength;
        uniform float minDepthThreshold;
        uniform float maxDepthThreshold;
        uniform float mixContrast;
        uniform float depthScale;
        uniform float depthToBlurRatioBias;
        varying vec4 my_vUv;
        ${e.fragmentShader}`,e.fragmentShader=e.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>

      float distortionFactor = 0.0;
      #ifdef USE_DISTORTION
        distortionFactor = texture2D(distortionMap, vUv).r * distortion;
      #endif

      vec4 new_vUv = my_vUv;
      new_vUv.x += distortionFactor;
      new_vUv.y += distortionFactor;

      vec4 base = texture2DProj(tDiffuse, new_vUv);
      vec4 blur = texture2DProj(tDiffuseBlur, new_vUv);

      vec4 merge = base;

      #ifdef USE_NORMALMAP
        vec2 normal_uv = vec2(0.0);
        vec4 normalColor = texture2D(normalMap, vUv * normalScale);
        vec3 my_normal = normalize( vec3( normalColor.r * 2.0 - 1.0, normalColor.b,  normalColor.g * 2.0 - 1.0 ) );
        vec3 coord = new_vUv.xyz / new_vUv.w;
        normal_uv = coord.xy + coord.z * my_normal.xz * 0.05;
        vec4 base_normal = texture2D(tDiffuse, normal_uv);
        vec4 blur_normal = texture2D(tDiffuseBlur, normal_uv);
        merge = base_normal;
        blur = blur_normal;
      #endif

      float depthFactor = 0.0001;
      float blurFactor = 0.0;

      #ifdef USE_DEPTH
        vec4 depth = texture2DProj(tDepth, new_vUv);
        depthFactor = smoothstep(minDepthThreshold, maxDepthThreshold, 1.0-(depth.r * depth.a));
        depthFactor *= depthScale;
        depthFactor = max(0.0001, min(1.0, depthFactor));

        #ifdef USE_BLUR
          blur = blur * min(1.0, depthFactor + depthToBlurRatioBias);
          merge = merge * min(1.0, depthFactor + 0.5);
        #else
          merge = merge * depthFactor;
        #endif

      #endif

      float reflectorRoughnessFactor = roughness;
      #ifdef USE_ROUGHNESSMAP
        vec4 reflectorTexelRoughness = texture2D( roughnessMap, vUv );
        reflectorRoughnessFactor *= reflectorTexelRoughness.g;
      #endif

      #ifdef USE_BLUR
        blurFactor = min(1.0, mixBlur * reflectorRoughnessFactor);
        merge = mix(merge, blur, blurFactor);
      #endif

      vec4 newMerge = vec4(0.0, 0.0, 0.0, 1.0);
      newMerge.r = (merge.r - 0.5) * mixContrast + 0.5;
      newMerge.g = (merge.g - 0.5) * mixContrast + 0.5;
      newMerge.b = (merge.b - 0.5) * mixContrast + 0.5;

      diffuseColor.rgb = diffuseColor.rgb * ((1.0 - min(1.0, mirror)) + newMerge.rgb * mixStrength);
      `)}get tDiffuse(){return this._tDiffuse.value}set tDiffuse(e){this._tDiffuse.value=e}get tDepth(){return this._tDepth.value}set tDepth(e){this._tDepth.value=e}get distortionMap(){return this._distortionMap.value}set distortionMap(e){this._distortionMap.value=e}get tDiffuseBlur(){return this._tDiffuseBlur.value}set tDiffuseBlur(e){this._tDiffuseBlur.value=e}get textureMatrix(){return this._textureMatrix.value}set textureMatrix(e){this._textureMatrix.value=e}get hasBlur(){return this._hasBlur.value}set hasBlur(e){this._hasBlur.value=e}get mirror(){return this._mirror.value}set mirror(e){this._mirror.value=e}get mixBlur(){return this._mixBlur.value}set mixBlur(e){this._mixBlur.value=e}get mixStrength(){return this._blurStrength.value}set mixStrength(e){this._blurStrength.value=e}get minDepthThreshold(){return this._minDepthThreshold.value}set minDepthThreshold(e){this._minDepthThreshold.value=e}get maxDepthThreshold(){return this._maxDepthThreshold.value}set maxDepthThreshold(e){this._maxDepthThreshold.value=e}get depthScale(){return this._depthScale.value}set depthScale(e){this._depthScale.value=e}get depthToBlurRatioBias(){return this._depthToBlurRatioBias.value}set depthToBlurRatioBias(e){this._depthToBlurRatioBias.value=e}get distortion(){return this._distortion.value}set distortion(e){this._distortion.value=e}get mixContrast(){return this._mixContrast.value}set mixContrast(e){this._mixContrast.value=e}};var ym=fe.forwardRef(({mixBlur:t=0,mixStrength:e=1,resolution:r=256,blur:n=[0,0],minDepthThreshold:o=.9,maxDepthThreshold:i=1,depthScale:a=0,depthToBlurRatioBias:s=.25,mirror:l=0,distortion:c=1,mixContrast:u=1,distortionMap:f,reflectorOffset:m=0,...d},g)=>{o1({MeshReflectorMaterialImpl:Dn});let h=bs(({gl:j})=>j),p=bs(({camera:j})=>j),v=bs(({scene:j})=>j);n=Array.isArray(n)?n:[n,n];let y=n[0]+n[1]>0,x=fe.useRef(null);fe.useImperativeHandle(g,()=>x.current,[]);let[w]=fe.useState(()=>new Qy),[R]=fe.useState(()=>new In),[E]=fe.useState(()=>new In),[S]=fe.useState(()=>new In),[M]=fe.useState(()=>new hm),[T]=fe.useState(()=>new In(0,0,-1)),[_]=fe.useState(()=>new pm),[P]=fe.useState(()=>new In),[I]=fe.useState(()=>new In),[O]=fe.useState(()=>new pm),[H]=fe.useState(()=>new hm),[k]=fe.useState(()=>new Jy),Y=fe.useCallback(()=>{var j;let U=x.current.parent||((j=x.current)==null?void 0:j.__r3f.parent);if(!U||(E.setFromMatrixPosition(U.matrixWorld),S.setFromMatrixPosition(p.matrixWorld),M.extractRotation(U.matrixWorld),R.set(0,0,1),R.applyMatrix4(M),E.addScaledVector(R,m),P.subVectors(E,S),P.dot(R)>0))return;P.reflect(R).negate(),P.add(E),M.extractRotation(p.matrixWorld),T.set(0,0,-1),T.applyMatrix4(M),T.add(S),I.subVectors(E,T),I.reflect(R).negate(),I.add(E),k.position.copy(P),k.up.set(0,1,0),k.up.applyMatrix4(M),k.up.reflect(R),k.lookAt(I),k.far=p.far,k.updateMatrixWorld(),k.projectionMatrix.copy(p.projectionMatrix),H.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),H.multiply(k.projectionMatrix),H.multiply(k.matrixWorldInverse),H.multiply(U.matrixWorld),w.setFromNormalAndCoplanarPoint(R,E),w.applyMatrix4(k.matrixWorldInverse),_.set(w.normal.x,w.normal.y,w.normal.z,w.constant);let L=k.projectionMatrix;O.x=(Math.sign(_.x)+L.elements[8])/L.elements[0],O.y=(Math.sign(_.y)+L.elements[9])/L.elements[5],O.z=-1,O.w=(1+L.elements[10])/L.elements[14],_.multiplyScalar(2/_.dot(O)),L.elements[2]=_.x,L.elements[6]=_.y,L.elements[10]=_.z+1,L.elements[14]=_.w},[p,m]),[V,ce,me,X]=fe.useMemo(()=>{let j={minFilter:gm,magFilter:gm,type:n1},U=new vm(r,r,j);U.depthBuffer=!0,U.depthTexture=new e1(r,r),U.depthTexture.format=t1,U.depthTexture.type=r1;let L=new vm(r,r,j),ie=new Cn({gl:h,resolution:r,width:n[0],height:n[1],minDepthThreshold:o,maxDepthThreshold:i,depthScale:a,depthToBlurRatioBias:s}),Re={mirror:l,textureMatrix:H,mixBlur:t,tDiffuse:U.texture,tDepth:U.depthTexture,tDiffuseBlur:L.texture,hasBlur:y,mixStrength:e,minDepthThreshold:o,maxDepthThreshold:i,depthScale:a,depthToBlurRatioBias:s,distortion:c,distortionMap:f,mixContrast:u,"defines-USE_BLUR":y?"":void 0,"defines-USE_DEPTH":a>0?"":void 0,"defines-USE_DISTORTION":f?"":void 0};return[U,L,ie,Re]},[h,n,H,r,l,y,t,e,o,i,a,s,c,f,u]);return i1(()=>{var j;let U=x.current.parent||((j=x.current)==null?void 0:j.__r3f.parent);if(!U)return;U.visible=!1;let L=h.xr.enabled,ie=h.shadowMap.autoUpdate;Y(),h.xr.enabled=!1,h.shadowMap.autoUpdate=!1,h.setRenderTarget(V),h.state.buffers.depth.setMask(!0),h.autoClear||h.clear(),h.render(v,k),y&&me.render(h,V,ce),h.xr.enabled=L,h.shadowMap.autoUpdate=ie,U.visible=!0,h.setRenderTarget(null)}),fe.createElement("meshReflectorMaterialImpl",C({attach:"material",key:"key"+X["defines-USE_BLUR"]+X["defines-USE_DEPTH"]+X["defines-USE_DISTORTION"],ref:x},X,d))});import*as Wt from"three";import*as qt from"react";import{extend as a1,useFrame as s1}from"@react-three/fiber";var Oi=Ht({},"void main() { }","void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0); discard;  }");var Ss=class extends Wt.MeshPhysicalMaterial{constructor(e=6,r=!1){super(),this.uniforms={chromaticAberration:{value:.05},transmission:{value:0},_transmission:{value:1},transmissionMap:{value:null},roughness:{value:0},thickness:{value:0},thicknessMap:{value:null},attenuationDistance:{value:1/0},attenuationColor:{value:new Wt.Color("white")},anisotropicBlur:{value:.1},time:{value:0},distortion:{value:0},distortionScale:{value:.5},temporalDistortion:{value:0},buffer:{value:null}},this.onBeforeCompile=n=>{n.uniforms={...n.uniforms,...this.uniforms},this.anisotropy>0&&(n.defines.USE_ANISOTROPY=""),r?n.defines.USE_SAMPLER="":n.defines.USE_TRANSMISSION="",n.fragmentShader=`
      uniform float chromaticAberration;         
      uniform float anisotropicBlur;      
      uniform float time;
      uniform float distortion;
      uniform float distortionScale;
      uniform float temporalDistortion;
      uniform sampler2D buffer;

      vec3 random3(vec3 c) {
        float j = 4096.0*sin(dot(c,vec3(17.0, 59.4, 15.0)));
        vec3 r;
        r.z = fract(512.0*j);
        j *= .125;
        r.x = fract(512.0*j);
        j *= .125;
        r.y = fract(512.0*j);
        return r-0.5;
      }

      uint hash( uint x ) {
        x += ( x << 10u );
        x ^= ( x >>  6u );
        x += ( x <<  3u );
        x ^= ( x >> 11u );
        x += ( x << 15u );
        return x;
      }

      // Compound versions of the hashing algorithm I whipped together.
      uint hash( uvec2 v ) { return hash( v.x ^ hash(v.y)                         ); }
      uint hash( uvec3 v ) { return hash( v.x ^ hash(v.y) ^ hash(v.z)             ); }
      uint hash( uvec4 v ) { return hash( v.x ^ hash(v.y) ^ hash(v.z) ^ hash(v.w) ); }

      // Construct a float with half-open range [0:1] using low 23 bits.
      // All zeroes yields 0.0, all ones yields the next smallest representable value below 1.0.
      float floatConstruct( uint m ) {
        const uint ieeeMantissa = 0x007FFFFFu; // binary32 mantissa bitmask
        const uint ieeeOne      = 0x3F800000u; // 1.0 in IEEE binary32
        m &= ieeeMantissa;                     // Keep only mantissa bits (fractional part)
        m |= ieeeOne;                          // Add fractional part to 1.0
        float  f = uintBitsToFloat( m );       // Range [1:2]
        return f - 1.0;                        // Range [0:1]
      }

      // Pseudo-random value in half-open range [0:1].
      float randomBase( float x ) { return floatConstruct(hash(floatBitsToUint(x))); }
      float randomBase( vec2  v ) { return floatConstruct(hash(floatBitsToUint(v))); }
      float randomBase( vec3  v ) { return floatConstruct(hash(floatBitsToUint(v))); }
      float randomBase( vec4  v ) { return floatConstruct(hash(floatBitsToUint(v))); }
      float rand(float seed) {
        float result = randomBase(vec3(gl_FragCoord.xy, seed));
        return result;
      }

      const float F3 =  0.3333333;
      const float G3 =  0.1666667;

      float snoise(vec3 p) {
        vec3 s = floor(p + dot(p, vec3(F3)));
        vec3 x = p - s + dot(s, vec3(G3));
        vec3 e = step(vec3(0.0), x - x.yzx);
        vec3 i1 = e*(1.0 - e.zxy);
        vec3 i2 = 1.0 - e.zxy*(1.0 - e);
        vec3 x1 = x - i1 + G3;
        vec3 x2 = x - i2 + 2.0*G3;
        vec3 x3 = x - 1.0 + 3.0*G3;
        vec4 w, d;
        w.x = dot(x, x);
        w.y = dot(x1, x1);
        w.z = dot(x2, x2);
        w.w = dot(x3, x3);
        w = max(0.6 - w, 0.0);
        d.x = dot(random3(s), x);
        d.y = dot(random3(s + i1), x1);
        d.z = dot(random3(s + i2), x2);
        d.w = dot(random3(s + 1.0), x3);
        w *= w;
        w *= w;
        d *= w;
        return dot(d, vec4(52.0));
      }

      float snoiseFractal(vec3 m) {
        return 0.5333333* snoise(m)
              +0.2666667* snoise(2.0*m)
              +0.1333333* snoise(4.0*m)
              +0.0666667* snoise(8.0*m);
      }
`+n.fragmentShader,n.fragmentShader=n.fragmentShader.replace("#include <transmission_pars_fragment>",`
        #ifdef USE_TRANSMISSION
          // Transmission code is based on glTF-Sampler-Viewer
          // https://github.com/KhronosGroup/glTF-Sample-Viewer
          uniform float _transmission;
          uniform float thickness;
          uniform float attenuationDistance;
          uniform vec3 attenuationColor;
          #ifdef USE_TRANSMISSIONMAP
            uniform sampler2D transmissionMap;
          #endif
          #ifdef USE_THICKNESSMAP
            uniform sampler2D thicknessMap;
          #endif
          uniform vec2 transmissionSamplerSize;
          uniform sampler2D transmissionSamplerMap;
          uniform mat4 modelMatrix;
          uniform mat4 projectionMatrix;
          varying vec3 vWorldPosition;
          vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
            // Direction of refracted light.
            vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
            // Compute rotation-independant scaling of the model matrix.
            vec3 modelScale;
            modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
            modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
            modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
            // The thickness is specified in local space.
            return normalize( refractionVector ) * thickness * modelScale;
          }
          float applyIorToRoughness( const in float roughness, const in float ior ) {
            // Scale roughness with IOR so that an IOR of 1.0 results in no microfacet refraction and
            // an IOR of 1.5 results in the default amount of microfacet refraction.
            return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
          }
          vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
            float framebufferLod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );            
            #ifdef USE_SAMPLER
              #ifdef texture2DLodEXT
                return texture2DLodEXT(transmissionSamplerMap, fragCoord.xy, framebufferLod);
              #else
                return texture2D(transmissionSamplerMap, fragCoord.xy, framebufferLod);
              #endif
            #else
              return texture2D(buffer, fragCoord.xy);
            #endif
          }
          vec3 applyVolumeAttenuation( const in vec3 radiance, const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
            if ( isinf( attenuationDistance ) ) {
              // Attenuation distance is +\u221E, i.e. the transmitted color is not attenuated at all.
              return radiance;
            } else {
              // Compute light attenuation using Beer's law.
              vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
              vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance ); // Beer's law
              return transmittance * radiance;
            }
          }
          vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
            const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
            const in mat4 viewMatrix, const in mat4 projMatrix, const in float ior, const in float thickness,
            const in vec3 attenuationColor, const in float attenuationDistance ) {
            vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
            vec3 refractedRayExit = position + transmissionRay;
            // Project refracted vector on the framebuffer, while mapping to normalized device coordinates.
            vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
            vec2 refractionCoords = ndcPos.xy / ndcPos.w;
            refractionCoords += 1.0;
            refractionCoords /= 2.0;
            // Sample framebuffer to get pixel the refracted ray hits.
            vec4 transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
            vec3 attenuatedColor = applyVolumeAttenuation( transmittedLight.rgb, length( transmissionRay ), attenuationColor, attenuationDistance );
            // Get the specular component.
            vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
            return vec4( ( 1.0 - F ) * attenuatedColor * diffuseColor, transmittedLight.a );
          }
        #endif
`),n.fragmentShader=n.fragmentShader.replace("#include <transmission_fragment>",`  
        // Improve the refraction to use the world pos
        material.transmission = _transmission;
        material.transmissionAlpha = 1.0;
        material.thickness = thickness;
        material.attenuationDistance = attenuationDistance;
        material.attenuationColor = attenuationColor;
        #ifdef USE_TRANSMISSIONMAP
          material.transmission *= texture2D( transmissionMap, vUv ).r;
        #endif
        #ifdef USE_THICKNESSMAP
          material.thickness *= texture2D( thicknessMap, vUv ).g;
        #endif
        
        vec3 pos = vWorldPosition;
        float runningSeed = 0.0;
        vec3 v = normalize( cameraPosition - pos );
        vec3 n = inverseTransformDirection( normal, viewMatrix );
        vec3 transmission = vec3(0.0);
        float transmissionR, transmissionB, transmissionG;
        float randomCoords = rand(runningSeed++);
        float thickness_smear = thickness * max(pow(roughnessFactor, 0.33), anisotropicBlur);
        vec3 distortionNormal = vec3(0.0);
        vec3 temporalOffset = vec3(time, -time, -time) * temporalDistortion;
        if (distortion > 0.0) {
          distortionNormal = distortion * vec3(snoiseFractal(vec3((pos * distortionScale + temporalOffset))), snoiseFractal(vec3(pos.zxy * distortionScale - temporalOffset)), snoiseFractal(vec3(pos.yxz * distortionScale + temporalOffset)));
        }
        for (float i = 0.0; i < ${e}.0; i ++) {
          vec3 sampleNorm = normalize(n + roughnessFactor * roughnessFactor * 2.0 * normalize(vec3(rand(runningSeed++) - 0.5, rand(runningSeed++) - 0.5, rand(runningSeed++) - 0.5)) * pow(rand(runningSeed++), 0.33) + distortionNormal);
          transmissionR = getIBLVolumeRefraction(
            sampleNorm, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
            pos, modelMatrix, viewMatrix, projectionMatrix, material.ior, material.thickness  + thickness_smear * (i + randomCoords) / float(${e}),
            material.attenuationColor, material.attenuationDistance
          ).r;
          transmissionG = getIBLVolumeRefraction(
            sampleNorm, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
            pos, modelMatrix, viewMatrix, projectionMatrix, material.ior  * (1.0 + chromaticAberration * (i + randomCoords) / float(${e})) , material.thickness + thickness_smear * (i + randomCoords) / float(${e}),
            material.attenuationColor, material.attenuationDistance
          ).g;
          transmissionB = getIBLVolumeRefraction(
            sampleNorm, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
            pos, modelMatrix, viewMatrix, projectionMatrix, material.ior * (1.0 + 2.0 * chromaticAberration * (i + randomCoords) / float(${e})), material.thickness + thickness_smear * (i + randomCoords) / float(${e}),
            material.attenuationColor, material.attenuationDistance
          ).b;
          transmission.r += transmissionR;
          transmission.g += transmissionG;
          transmission.b += transmissionB;
        }
        transmission /= ${e}.0;
        totalDiffuse = mix( totalDiffuse, transmission.rgb, material.transmission );
`)},Object.keys(this.uniforms).forEach(n=>Object.defineProperty(this,n,{get:()=>this.uniforms[n].value,set:o=>this.uniforms[n].value=o}))}},xm=qt.forwardRef(({buffer:t,transmissionSampler:e=!1,backside:r=!1,side:n=Wt.FrontSide,transmission:o=1,thickness:i=0,backsideThickness:a=0,backsideEnvMapIntensity:s=1,samples:l=10,resolution:c,backsideResolution:u,background:f,anisotropy:m,anisotropicBlur:d,...g},h)=>{a1({MeshTransmissionMaterial:Ss});let p=qt.useRef(null),[v]=qt.useState(()=>new Oi),y=en(u||c),x=en(c),w,R,E,S;return s1(M=>{p.current.time=M.clock.elapsedTime,p.current.buffer===x.texture&&!e&&(S=p.current.__r3f.parent,S&&(E=M.gl.toneMapping,w=M.scene.background,R=p.current.envMapIntensity,M.gl.toneMapping=Wt.NoToneMapping,f&&(M.scene.background=f),S.material=v,r&&(M.gl.setRenderTarget(y),M.gl.render(M.scene,M.camera),S.material=p.current,S.material.buffer=y.texture,S.material.thickness=a,S.material.side=Wt.BackSide,S.material.envMapIntensity=s),M.gl.setRenderTarget(x),M.gl.render(M.scene,M.camera),S.material=p.current,S.material.thickness=i,S.material.side=n,S.material.buffer=x.texture,S.material.envMapIntensity=R,M.scene.background=w,M.gl.setRenderTarget(null),M.gl.toneMapping=E))}),qt.useImperativeHandle(h,()=>p.current,[]),qt.createElement("meshTransmissionMaterial",C({args:[l,e],ref:p},g,{buffer:t||x.texture,_transmission:o,anisotropicBlur:d??m,transmission:e?o:0,thickness:i,side:n}))});import*as Em from"react";import*as Mo from"three";import{useThree as Ms}from"@react-three/fiber";var c1=({focus:t=0,size:e=25,samples:r=10}={})=>`
#define PENUMBRA_FILTER_SIZE float(${e})
#define RGB_NOISE_FUNCTION(uv) (randRGB(uv))
vec3 randRGB(vec2 uv) {
  return vec3(
    fract(sin(dot(uv, vec2(12.75613, 38.12123))) * 13234.76575),
    fract(sin(dot(uv, vec2(19.45531, 58.46547))) * 43678.23431),
    fract(sin(dot(uv, vec2(23.67817, 78.23121))) * 93567.23423)
  );
}

vec3 lowPassRandRGB(vec2 uv) {
  // 3x3 convolution (average)
  // can be implemented as separable with an extra buffer for a total of 6 samples instead of 9
  vec3 result = vec3(0);
  result += RGB_NOISE_FUNCTION(uv + vec2(-1.0, -1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(-1.0,  0.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(-1.0, +1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2( 0.0, -1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2( 0.0,  0.0));
  result += RGB_NOISE_FUNCTION(uv + vec2( 0.0, +1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(+1.0, -1.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(+1.0,  0.0));
  result += RGB_NOISE_FUNCTION(uv + vec2(+1.0, +1.0));
  result *= 0.111111111; // 1.0 / 9.0
  return result;
}
vec3 highPassRandRGB(vec2 uv) {
  // by subtracting the low-pass signal from the original signal, we're being left with the high-pass signal
  // hp(x) = x - lp(x)
  return RGB_NOISE_FUNCTION(uv) - lowPassRandRGB(uv) + 0.5;
}


vec2 vogelDiskSample(int sampleIndex, int sampleCount, float angle) {
  const float goldenAngle = 2.399963f; // radians
  float r = sqrt(float(sampleIndex) + 0.5f) / sqrt(float(sampleCount));
  float theta = float(sampleIndex) * goldenAngle + angle;
  float sine = sin(theta);
  float cosine = cos(theta);
  return vec2(cosine, sine) * r;
}
float penumbraSize( const in float zReceiver, const in float zBlocker ) { // Parallel plane estimation
  return (zReceiver - zBlocker) / zBlocker;
}
float findBlocker(sampler2D shadowMap, vec2 uv, float compare, float angle) {
  float texelSize = 1.0 / float(textureSize(shadowMap, 0).x);
  float blockerDepthSum = float(${t});
  float blockers = 0.0;

  int j = 0;
  vec2 offset = vec2(0.);
  float depth = 0.;

  #pragma unroll_loop_start
  for(int i = 0; i < ${r}; i ++) {
    offset = (vogelDiskSample(j, ${r}, angle) * texelSize) * 2.0 * PENUMBRA_FILTER_SIZE;
    depth = unpackRGBAToDepth( texture2D( shadowMap, uv + offset));
    if (depth < compare) {
      blockerDepthSum += depth;
      blockers++;
    }
    j++;
  }
  #pragma unroll_loop_end

  if (blockers > 0.0) {
    return blockerDepthSum / blockers;
  }
  return -1.0;
}

        
float vogelFilter(sampler2D shadowMap, vec2 uv, float zReceiver, float filterRadius, float angle) {
  float texelSize = 1.0 / float(textureSize(shadowMap, 0).x);
  float shadow = 0.0f;
  int j = 0;
  vec2 vogelSample = vec2(0.0);
  vec2 offset = vec2(0.0);
  #pragma unroll_loop_start
  for (int i = 0; i < ${r}; i++) {
    vogelSample = vogelDiskSample(j, ${r}, angle) * texelSize;
    offset = vogelSample * (1.0 + filterRadius * float(${e}));
    shadow += step( zReceiver, unpackRGBAToDepth( texture2D( shadowMap, uv + offset ) ) );
    j++;
  }
  #pragma unroll_loop_end
  return shadow * 1.0 / ${r}.0;
}

float PCSS (sampler2D shadowMap, vec4 coords) {
  vec2 uv = coords.xy;
  float zReceiver = coords.z; // Assumed to be eye-space z in this code
  float angle = highPassRandRGB(gl_FragCoord.xy).r * PI2;
  float avgBlockerDepth = findBlocker(shadowMap, uv, zReceiver, angle);
  if (avgBlockerDepth == -1.0) {
    return 1.0;
  }
  float penumbraRatio = penumbraSize(zReceiver, avgBlockerDepth);
  return vogelFilter(shadowMap, uv, zReceiver, 1.25 * penumbraRatio, angle);
}`;function Rm(t,e,r){e.traverse(n=>{n.material&&(t.properties.remove(n.material),n.material.dispose==null||n.material.dispose())}),t.info.programs.length=0,t.compile(e,r)}function wm({focus:t=0,samples:e=10,size:r=25}){let n=Ms(a=>a.gl),o=Ms(a=>a.scene),i=Ms(a=>a.camera);return Em.useEffect(()=>{let a=Mo.ShaderChunk.shadowmap_pars_fragment;return Mo.ShaderChunk.shadowmap_pars_fragment=Mo.ShaderChunk.shadowmap_pars_fragment.replace("#ifdef USE_SHADOWMAP",`#ifdef USE_SHADOWMAP
`+c1({size:r,samples:e,focus:t})).replace("#if defined( SHADOWMAP_TYPE_PCF )",`
return PCSS(shadowMap, shadowCoord);
#if defined( SHADOWMAP_TYPE_PCF )`),Rm(n,o,i),()=>{Mo.ShaderChunk.shadowmap_pars_fragment=a,Rm(n,o,i)}},[t,r,e]),null}import*as It from"react";import*as On from"three";function Ce(t,e){let r=t+"Geometry";return It.forwardRef(({args:n,children:o,...i},a)=>{let s=It.useRef(null);return It.useImperativeHandle(a,()=>s.current),It.useLayoutEffect(()=>{e?.(s.current)}),It.createElement("mesh",C({ref:s},i),It.createElement(r,{attach:"geometry",args:n}),o)})}var bm=Ce("box"),Sm=Ce("circle"),Mm=Ce("cone"),_m=Ce("cylinder"),Tm=Ce("sphere"),Pm=Ce("plane"),Am=Ce("tube"),Cm=Ce("torus"),Dm=Ce("torusKnot"),Im=Ce("tetrahedron"),Om=Ce("ring"),Lm=Ce("polyhedron"),km=Ce("icosahedron"),Fm=Ce("octahedron"),Bm=Ce("dodecahedron"),zm=Ce("extrude"),Um=Ce("lathe"),Hm=Ce("capsule"),Vm=Ce("shape",({geometry:t})=>{let e=t.attributes.position,r=new On.Box3().setFromBufferAttribute(e),n=new On.Vector3;r.getSize(n);let o=[],i=0,a=0,s=0,l=0;for(let c=0;c<e.count;c++)i=e.getX(c),a=e.getY(c),s=(i-r.min.x)/n.x,l=(a-r.min.y)/n.y,o.push(s,l);t.setAttribute("uv",new On.Float32BufferAttribute(o,2))});import*as yt from"react";import{Shape as l1}from"three";var $t=1e-5;function u1(t,e,r){let n=new l1,o=r-$t;return n.absarc($t,$t,$t,-Math.PI/2,-Math.PI,!0),n.absarc($t,e-o*2,$t,Math.PI,Math.PI/2,!0),n.absarc(t-o*2,e-o*2,$t,Math.PI/2,0,!0),n.absarc(t-o*2,$t,$t,0,-Math.PI/2,!0),n}var jm=yt.forwardRef(function({args:[e=1,r=1,n=1]=[],radius:o=.05,steps:i=1,smoothness:a=4,bevelSegments:s=4,creaseAngle:l=.4,children:c,...u},f){let m=yt.useMemo(()=>u1(e,r,o),[e,r,o]),d=yt.useMemo(()=>({depth:n-o*2,bevelEnabled:!0,bevelSegments:s*2,steps:i,bevelSize:o-$t,bevelThickness:o,curveSegments:a}),[n,o,a]),g=yt.useRef(null);return yt.useLayoutEffect(()=>{g.current&&(g.current.center(),yo(g.current,l))},[m,d]),yt.createElement("mesh",C({ref:f},u),yt.createElement("extrudeGeometry",{ref:g,args:[m,d]}),c)});import*as Nm from"three";import*as tt from"react";var Gm=tt.forwardRef(({children:t,width:e,height:r,depth:n,box3:o,precise:i=!0,...a},s)=>{let l=tt.useRef(null),c=tt.useRef(null),u=tt.useRef(null);return tt.useLayoutEffect(()=>{c.current.matrixWorld.identity();let f=o||new Nm.Box3().setFromObject(u.current,i),m=f.max.x-f.min.x,d=f.max.y-f.min.y,g=f.max.z-f.min.z,h=Math.max(m,d,g);e&&(h=m),r&&(h=d),n&&(h=g),c.current.scale.setScalar(1/h)},[e,r,n,o,i]),tt.useImperativeHandle(s,()=>l.current,[]),tt.createElement("group",C({ref:l},a),tt.createElement("group",{ref:c},tt.createElement("group",{ref:u},t)))});import*as ye from"react";import*as se from"three";import{useThree as Wm,useFrame as f1}from"@react-three/fiber";var xt=(function(t){return t[t.NONE=0]="NONE",t[t.START=1]="START",t[t.ACTIVE=2]="ACTIVE",t})(xt||{}),Ln=t=>t&&t.isOrthographicCamera,m1=t=>t&&t.isBox3,d1=t=>1-Math.exp(-5*t)+.007*t,qm=ye.createContext(null);function $m({children:t,maxDuration:e=1,margin:r=1.2,observe:n,fit:o,clip:i,interpolateFunc:a=d1,onFit:s}){let l=ye.useRef(null),{camera:c,size:u,invalidate:f}=Wm(),m=Wm(R=>R.controls),d=ye.useRef(s);d.current=s;let g=ye.useRef({camPos:new se.Vector3,camRot:new se.Quaternion,camZoom:1}),h=ye.useRef({camPos:void 0,camRot:void 0,camZoom:void 0,camUp:void 0,target:void 0}),p=ye.useRef(xt.NONE),v=ye.useRef(0),[y]=ye.useState(()=>new se.Box3),x=ye.useMemo(()=>{function R(){let E=y.getSize(new se.Vector3),S=y.getCenter(new se.Vector3),M=Math.max(E.x,E.y,E.z),T=Ln(c)?M*4:M/(2*Math.atan(Math.PI*c.fov/360)),_=Ln(c)?M*4:T/c.aspect,P=r*Math.max(T,_);return{box:y,size:E,center:S,distance:P}}return{getSize:R,refresh(E){if(m1(E))y.copy(E);else{let S=E||l.current;if(!S)return this;S.updateWorldMatrix(!0,!0),y.setFromObject(S)}if(y.isEmpty()){let S=c.position.length()||10;y.setFromCenterAndSize(new se.Vector3,new se.Vector3(S,S,S))}return g.current.camPos.copy(c.position),g.current.camRot.copy(c.quaternion),Ln(c)&&(g.current.camZoom=c.zoom),h.current.camPos=void 0,h.current.camRot=void 0,h.current.camZoom=void 0,h.current.camUp=void 0,h.current.target=void 0,this},reset(){let{center:E,distance:S}=R(),M=c.position.clone().sub(E).normalize();h.current.camPos=E.clone().addScaledVector(M,S),h.current.target=E.clone();let T=new se.Matrix4().lookAt(h.current.camPos,h.current.target,c.up);return h.current.camRot=new se.Quaternion().setFromRotationMatrix(T),p.current=xt.START,v.current=0,this},moveTo(E){return h.current.camPos=Array.isArray(E)?new se.Vector3(...E):E.clone(),p.current=xt.START,v.current=0,this},lookAt({target:E,up:S}){h.current.target=Array.isArray(E)?new se.Vector3(...E):E.clone(),S?h.current.camUp=Array.isArray(S)?new se.Vector3(...S):S.clone():h.current.camUp=c.up.clone();let M=new se.Matrix4().lookAt(h.current.camPos||c.position,h.current.target,h.current.camUp);return h.current.camRot=new se.Quaternion().setFromRotationMatrix(M),p.current=xt.START,v.current=0,this},to({position:E,target:S}){return this.moveTo(E).lookAt({target:S})},fit(){if(!Ln(c))return this.reset();let E=0,S=0,M=[new se.Vector3(y.min.x,y.min.y,y.min.z),new se.Vector3(y.min.x,y.max.y,y.min.z),new se.Vector3(y.min.x,y.min.y,y.max.z),new se.Vector3(y.min.x,y.max.y,y.max.z),new se.Vector3(y.max.x,y.max.y,y.max.z),new se.Vector3(y.max.x,y.max.y,y.min.z),new se.Vector3(y.max.x,y.min.y,y.max.z),new se.Vector3(y.max.x,y.min.y,y.min.z)],T=h.current.camPos||c.position,_=h.current.target||m?.target,P=h.current.camUp||c.up,I=_?new se.Matrix4().lookAt(T,_,P).setPosition(T).invert():c.matrixWorldInverse;for(let k of M)k.applyMatrix4(I),E=Math.max(E,Math.abs(k.y)),S=Math.max(S,Math.abs(k.x));E*=2,S*=2;let O=(c.top-c.bottom)/E,H=(c.right-c.left)/S;return h.current.camZoom=Math.min(O,H)/r,p.current=xt.START,v.current=0,d.current&&d.current(this.getSize()),this},clip(){let{distance:E}=R();return c.near=E/100,c.far=E*100,c.updateProjectionMatrix(),m&&(m.maxDistance=E*10,m.update()),f(),this}}},[y,c,m,r,f]);ye.useLayoutEffect(()=>{if(m){let R=()=>{if(m&&h.current.target&&p.current!==xt.NONE){let E=new se.Vector3().setFromMatrixColumn(c.matrix,2),S=g.current.camPos.distanceTo(m.target),M=(h.current.camPos||g.current.camPos).distanceTo(h.current.target),T=(1-v.current)*S+v.current*M;m.target.copy(c.position).addScaledVector(E,-T),m.update()}p.current=xt.NONE};return m.addEventListener("start",R),()=>m.removeEventListener("start",R)}},[m]);let w=ye.useRef(0);return ye.useLayoutEffect(()=>{(n||w.current++===0)&&(x.refresh(),o&&x.reset().fit(),i&&x.clip())},[u,i,o,n,c,m]),f1((R,E)=>{if(p.current===xt.START)p.current=xt.ACTIVE,f();else if(p.current===xt.ACTIVE){if(v.current+=E/e,v.current>=1)h.current.camPos&&c.position.copy(h.current.camPos),h.current.camRot&&c.quaternion.copy(h.current.camRot),h.current.camUp&&c.up.copy(h.current.camUp),h.current.camZoom&&Ln(c)&&(c.zoom=h.current.camZoom),c.updateMatrixWorld(),c.updateProjectionMatrix(),m&&h.current.target&&(m.target.copy(h.current.target),m.update()),p.current=xt.NONE;else{let S=a(v.current);h.current.camPos&&c.position.lerpVectors(g.current.camPos,h.current.camPos,S),h.current.camRot&&c.quaternion.slerpQuaternions(g.current.camRot,h.current.camRot,S),h.current.camUp&&c.up.set(0,1,0).applyQuaternion(c.quaternion),h.current.camZoom&&Ln(c)&&(c.zoom=(1-S)*g.current.camZoom+S*h.current.camZoom),c.updateMatrixWorld(),c.updateProjectionMatrix()}f()}}),ye.createElement("group",{ref:l},ye.createElement(qm.Provider,{value:x},t))}function Km(){return ye.useContext(qm)}import*as ct from"react";import{useThree as Xm,useFrame as h1}from"@react-three/fiber";var Ym=ct.forwardRef(({intensity:t=1,decay:e,decayRate:r=.65,maxYaw:n=.1,maxPitch:o=.1,maxRoll:i=.1,yawFrequency:a=.1,pitchFrequency:s=.1,rollFrequency:l=.1},c)=>{let u=Xm(y=>y.camera),f=Xm(y=>y.controls),m=ct.useRef(t),d=ct.useRef(u.rotation.clone()),[g]=ct.useState(()=>new Xr),[h]=ct.useState(()=>new Xr),[p]=ct.useState(()=>new Xr),v=()=>{(m.current<0||m.current>1)&&(m.current=m.current<0?0:1)};return ct.useImperativeHandle(c,()=>({getIntensity:()=>m.current,setIntensity:y=>{m.current=y,v()}}),[]),ct.useEffect(()=>{if(f){let y=()=>{d.current=u.rotation.clone()};return f.addEventListener("change",y),y(),()=>{f.removeEventListener("change",y)}}},[u,f]),h1((y,x)=>{let w=Math.pow(m.current,2),R=n*w*g.noise(y.clock.elapsedTime*a,1),E=o*w*h.noise(y.clock.elapsedTime*s,1),S=i*w*p.noise(y.clock.elapsedTime*l,1);u.rotation.set(d.current.x+E,d.current.y+R,d.current.z+S),e&&m.current>0&&(m.current-=r*x,v())}),null});import*as Kt from"react";import{useFrame as p1}from"@react-three/fiber";import*as Zm from"three";var Qm=Kt.forwardRef(({children:t,enabled:e=!0,speed:r=1,rotationIntensity:n=1,floatIntensity:o=1,floatingRange:i=[-.1,.1],autoInvalidate:a=!1,...s},l)=>{let c=Kt.useRef(null);Kt.useImperativeHandle(l,()=>c.current,[]);let u=Kt.useRef(Math.random()*1e4);return p1(f=>{var m,d;if(!e||r===0)return;a&&f.invalidate();let g=u.current+f.clock.elapsedTime;c.current.rotation.x=Math.cos(g/4*r)/8*n,c.current.rotation.y=Math.sin(g/4*r)/8*n,c.current.rotation.z=Math.sin(g/4*r)/20*n;let h=Math.sin(g/4*r)/10;h=Zm.MathUtils.mapLinear(h,-.1,.1,(m=i?.[0])!==null&&m!==void 0?m:-.1,(d=i?.[1])!==null&&d!==void 0?d:.1),c.current.position.y=h*o,c.current.updateMatrix()}),Kt.createElement("group",s,Kt.createElement("group",{ref:c,matrixAutoUpdate:!1},t))});import*as rt from"react";import*as nt from"three";import{useThree as Jm,useFrame as v1}from"@react-three/fiber";var Li=rt.forwardRef(({scale:t=10,frames:e=1/0,opacity:r=1,width:n=1,height:o=1,blur:i=1,near:a=0,far:s=10,resolution:l=512,smooth:c=!0,color:u="#000000",depthWrite:f=!1,renderOrder:m,...d},g)=>{let h=rt.useRef(null),p=Jm(H=>H.scene),v=Jm(H=>H.gl),y=rt.useRef(null);n=n*(Array.isArray(t)?t[0]:t||1),o=o*(Array.isArray(t)?t[1]:t||1);let[x,w,R,E,S,M,T]=rt.useMemo(()=>{let H=new nt.WebGLRenderTarget(l,l),k=new nt.WebGLRenderTarget(l,l);k.texture.generateMipmaps=H.texture.generateMipmaps=!1;let Y=new nt.PlaneGeometry(n,o).rotateX(Math.PI/2),V=new nt.Mesh(Y),ce=new nt.MeshDepthMaterial;ce.depthTest=ce.depthWrite=!1,ce.onBeforeCompile=j=>{j.uniforms={...j.uniforms,ucolor:{value:new nt.Color(u)}},j.fragmentShader=j.fragmentShader.replace("void main() {",`uniform vec3 ucolor;
           void main() {
          `),j.fragmentShader=j.fragmentShader.replace("vec4( vec3( 1.0 - fragCoordZ ), opacity );","vec4( ucolor * fragCoordZ * 2.0, ( 1.0 - fragCoordZ ) * 1.0 );")};let me=new nt.ShaderMaterial(os),X=new nt.ShaderMaterial(is);return X.depthTest=me.depthTest=!1,[H,Y,ce,V,me,X,k]},[l,n,o,t,u]),_=H=>{E.visible=!0,E.material=S,S.uniforms.tDiffuse.value=x.texture,S.uniforms.h.value=H*1/256,v.setRenderTarget(T),v.render(E,y.current),E.material=M,M.uniforms.tDiffuse.value=T.texture,M.uniforms.v.value=H*1/256,v.setRenderTarget(x),v.render(E,y.current),E.visible=!1},P=0,I,O;return v1(()=>{y.current&&(e===1/0||P<e)&&(P++,I=p.background,O=p.overrideMaterial,h.current.visible=!1,p.background=null,p.overrideMaterial=R,v.setRenderTarget(x),v.render(p,y.current),_(i),c&&_(i*.4),v.setRenderTarget(null),h.current.visible=!0,p.overrideMaterial=O,p.background=I)}),rt.useImperativeHandle(g,()=>h.current,[]),rt.createElement("group",C({"rotation-x":Math.PI/2},d,{ref:h}),rt.createElement("mesh",{renderOrder:m,geometry:w,scale:[1,-1,1],rotation:[-Math.PI/2,0,0]},rt.createElement("meshBasicMaterial",{transparent:!0,map:x.texture,opacity:r,depthWrite:f})),rt.createElement("orthographicCamera",{ref:y,args:[-n/2,n/2,o/2,-o/2,a,s]}))});import*as De from"three";import*as Q from"react";import{extend as g1,useThree as ki,useFrame as y1}from"@react-three/fiber";function x1(t){return t.isLight}function R1(t){return!!t.geometry}var Ts=Q.createContext(null),E1=Ht({color:new De.Color,blend:2,alphaTest:.75,opacity:0,map:null},`varying vec2 vUv;
   void main() {
     gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.);
     vUv = uv;
   }`,`varying vec2 vUv;
   uniform sampler2D map;
   uniform vec3 color;
   uniform float opacity;
   uniform float alphaTest;
   uniform float blend;
   void main() {
     vec4 sampledDiffuseColor = texture2D(map, vUv);
     gl_FragColor = vec4(color * sampledDiffuseColor.r * blend, max(0.0, (1.0 - (sampledDiffuseColor.r + sampledDiffuseColor.g + sampledDiffuseColor.b) / alphaTest)) * opacity);
     #include <tonemapping_fragment>
     #include <${qe>=154?"colorspace_fragment":"encodings_fragment"}>
   }`),ed=Q.forwardRef(({children:t,temporal:e,frames:r=40,limit:n=1/0,blend:o=20,scale:i=10,opacity:a=1,alphaTest:s=.75,color:l="black",colorBlend:c=2,resolution:u=1024,toneMapped:f=!0,...m},d)=>{g1({SoftShadowMaterial:E1});let g=ki(E=>E.gl),h=ki(E=>E.scene),p=ki(E=>E.camera),v=ki(E=>E.invalidate),y=Q.useRef(null),x=Q.useRef(null),[w]=Q.useState(()=>new _s(g,h,u));Q.useLayoutEffect(()=>{w.configure(y.current)},[]);let R=Q.useMemo(()=>({lights:new Map,temporal:!!e,frames:Math.max(2,r),blend:Math.max(2,r===1/0?o:r),count:0,getMesh:()=>y.current,reset:()=>{w.clear();let E=y.current.material;E.opacity=0,E.alphaTest=0,R.count=0},update:(E=1)=>{let S=y.current.material;R.temporal?(S.opacity=Math.min(a,S.opacity+a/R.blend),S.alphaTest=Math.min(s,S.alphaTest+s/R.blend)):(S.opacity=a,S.alphaTest=s),x.current.visible=!0,w.prepare();for(let M=0;M<E;M++)R.lights.forEach(T=>T.update()),w.update(p,R.blend);x.current.visible=!1,w.finish()}}),[w,p,h,e,r,o,a,s]);return Q.useLayoutEffect(()=>{R.reset(),!R.temporal&&R.frames!==1/0&&R.update(R.blend)}),Q.useImperativeHandle(d,()=>R,[R]),y1(()=>{(R.temporal||R.frames===1/0)&&R.count<R.frames&&R.count<n&&(v(),R.update(),R.count++)}),Q.createElement("group",m,Q.createElement("group",{traverse:()=>null,ref:x},Q.createElement(Ts.Provider,{value:R},t)),Q.createElement("mesh",{receiveShadow:!0,ref:y,scale:i,rotation:[-Math.PI/2,0,0]},Q.createElement("planeGeometry",null),Q.createElement("softShadowMaterial",{transparent:!0,depthWrite:!1,toneMapped:f,color:l,blend:c,map:w.progressiveLightMap2.texture})))}),td=Q.forwardRef(({castShadow:t=!0,bias:e=.001,mapSize:r=512,size:n=5,near:o=.5,far:i=500,frames:a=1,position:s=[0,0,0],radius:l=1,amount:c=8,intensity:u=qe>=155?Math.PI:1,ambient:f=.5,...m},d)=>{let g=Q.useRef(null),h=new De.Vector3(...s).length(),p=Q.useContext(Ts),v=Q.useCallback(()=>{let x;if(g.current)for(let w=0;w<g.current.children.length;w++)if(x=g.current.children[w],Math.random()>f)x.position.set(s[0]+De.MathUtils.randFloatSpread(l),s[1]+De.MathUtils.randFloatSpread(l),s[2]+De.MathUtils.randFloatSpread(l));else{let R=Math.acos(2*Math.random()-1)-Math.PI/2,E=2*Math.PI*Math.random();x.position.set(Math.cos(R)*Math.cos(E)*h,Math.abs(Math.cos(R)*Math.sin(E)*h),Math.sin(R)*h)}},[l,f,h,...s]),y=Q.useMemo(()=>({update:v}),[v]);return Q.useImperativeHandle(d,()=>y,[y]),Q.useLayoutEffect(()=>{var x;let w=g.current;return p&&((x=p.lights)==null||x.set(w.uuid,y)),()=>{var R;p==null||(R=p.lights)==null?void 0:R.delete(w.uuid)}},[p,y]),Q.createElement("group",C({ref:g},m),Array.from({length:c},(x,w)=>Q.createElement("directionalLight",{key:w,castShadow:t,"shadow-bias":e,"shadow-mapSize":[r,r],intensity:u/c},Q.createElement("orthographicCamera",{attach:"shadow-camera",args:[-n,n,n,-n,o,i]}))))}),_s=class{constructor(e,r,n=1024){this.renderer=e,this.res=n,this.scene=r,this.buffer1Active=!1,this.lights=[],this.meshes=[],this.object=null,this.clearColor=new De.Color,this.clearAlpha=0;let o={type:De.HalfFloatType,magFilter:De.NearestFilter,minFilter:De.NearestFilter};this.progressiveLightMap1=new De.WebGLRenderTarget(this.res,this.res,o),this.progressiveLightMap2=new De.WebGLRenderTarget(this.res,this.res,o),this.discardMat=new Oi,this.targetMat=new De.MeshLambertMaterial({fog:!1}),this.previousShadowMap={value:this.progressiveLightMap1.texture},this.averagingWindow={value:100},this.targetMat.onBeforeCompile=i=>{i.vertexShader=`varying vec2 vUv;
`+i.vertexShader.slice(0,-1)+"vUv = uv; gl_Position = vec4((uv - 0.5) * 2.0, 1.0, 1.0); }";let a=i.fragmentShader.indexOf("void main() {");i.fragmentShader=`varying vec2 vUv;
`+i.fragmentShader.slice(0,a)+`uniform sampler2D previousShadowMap;
	uniform float averagingWindow;
`+i.fragmentShader.slice(a-1,-1)+`
vec3 texelOld = texture2D(previousShadowMap, vUv).rgb;
        gl_FragColor.rgb = mix(texelOld, gl_FragColor.rgb, 1.0/ averagingWindow);
      }`,i.uniforms.previousShadowMap=this.previousShadowMap,i.uniforms.averagingWindow=this.averagingWindow}}clear(){this.renderer.getClearColor(this.clearColor),this.clearAlpha=this.renderer.getClearAlpha(),this.renderer.setClearColor("black",1),this.renderer.setRenderTarget(this.progressiveLightMap1),this.renderer.clear(),this.renderer.setRenderTarget(this.progressiveLightMap2),this.renderer.clear(),this.renderer.setRenderTarget(null),this.renderer.setClearColor(this.clearColor,this.clearAlpha),this.lights=[],this.meshes=[],this.scene.traverse(e=>{R1(e)?this.meshes.push({object:e,material:e.material}):x1(e)&&this.lights.push({object:e,intensity:e.intensity})})}prepare(){this.lights.forEach(e=>e.object.intensity=0),this.meshes.forEach(e=>e.object.material=this.discardMat)}finish(){this.lights.forEach(e=>e.object.intensity=e.intensity),this.meshes.forEach(e=>e.object.material=e.material)}configure(e){this.object=e}update(e,r=100){if(!this.object)return;this.averagingWindow.value=r,this.object.material=this.targetMat;let n=this.buffer1Active?this.progressiveLightMap1:this.progressiveLightMap2,o=this.buffer1Active?this.progressiveLightMap2:this.progressiveLightMap1,i=this.scene.background;this.scene.background=null,this.renderer.setRenderTarget(n),this.previousShadowMap.value=o.texture,this.buffer1Active=!this.buffer1Active,this.renderer.render(this.scene,e),this.renderer.setRenderTarget(null),this.scene.background=i}};import*as Pr from"react";var w1=t=>t===0?0:Math.pow(2,10*t-10);function rd({children:t,floor:e=.25,segments:r=20,receiveShadow:n,...o}){let i=Pr.useRef(null);return Pr.useLayoutEffect(()=>{let a=0,s=r/r/2,l=i.current.attributes.position;for(let c=0;c<r+1;c++)for(let u=0;u<r+1;u++)l.setXYZ(a++,c/r-s+(c===0?-e:0),u/r-s,w1(c/r));l.needsUpdate=!0,i.current.computeVertexNormals()},[r,e]),Pr.createElement("group",o,Pr.createElement("mesh",{receiveShadow:n,rotation:[-Math.PI/2,0,Math.PI/2]},Pr.createElement("planeGeometry",{ref:i,args:[1,1,r,r]}),t))}import*as ar from"react";import{Color as b1,DoubleSide as S1}from"three";var nd=ar.forwardRef(({fog:t=!1,renderOrder:e,depthWrite:r=!1,colorStop:n=0,color:o="black",opacity:i=.5,...a},s)=>{let l=ar.useMemo(()=>{let c=document.createElement("canvas");c.width=128,c.height=128;let u=c.getContext("2d"),f=u.createRadialGradient(c.width/2,c.height/2,0,c.width/2,c.height/2,c.width/2);return f.addColorStop(n,new b1(o).getStyle()),f.addColorStop(1,"rgba(0,0,0,0)"),u.fillStyle=f,u.fillRect(0,0,c.width,c.height),c},[o,n]);return ar.createElement("mesh",C({renderOrder:e,ref:s,"rotation-x":-Math.PI/2},a),ar.createElement("planeGeometry",null),ar.createElement("meshBasicMaterial",{transparent:!0,opacity:i,fog:t,depthWrite:r,side:S1},ar.createElement("canvasTexture",{attach:"map",args:[l]})))});import*as ae from"react";import{Plane as M1,Vector3 as kn,Matrix4 as od,Vector4 as id,PerspectiveCamera as _1,WebGLRenderTarget as ad,DepthTexture as T1,DepthFormat as P1,UnsignedShortType as A1,HalfFloatType as C1,LinearFilter as sd}from"three";import{extend as D1,useThree as Ps,useFrame as I1}from"@react-three/fiber";var cd=ae.forwardRef(({mixBlur:t=0,mixStrength:e=.5,resolution:r=256,blur:n=[0,0],args:o=[1,1],minDepthThreshold:i=.9,maxDepthThreshold:a=1,depthScale:s=0,depthToBlurRatioBias:l=.25,mirror:c=0,children:u,debug:f=0,distortion:m=1,mixContrast:d=1,distortionMap:g,...h},p)=>{D1({MeshReflectorMaterial:Dn}),ae.useEffect(()=>{console.warn("Reflector has been deprecated and will be removed next major. Replace it with <MeshReflectorMaterial />!")},[]);let v=Ps(({gl:L})=>L),y=Ps(({camera:L})=>L),x=Ps(({scene:L})=>L);n=Array.isArray(n)?n:[n,n];let w=n[0]+n[1]>0,R=ae.useRef(null);ae.useImperativeHandle(p,()=>R.current,[]);let[E]=ae.useState(()=>new M1),[S]=ae.useState(()=>new kn),[M]=ae.useState(()=>new kn),[T]=ae.useState(()=>new kn),[_]=ae.useState(()=>new od),[P]=ae.useState(()=>new kn(0,0,-1)),[I]=ae.useState(()=>new id),[O]=ae.useState(()=>new kn),[H]=ae.useState(()=>new kn),[k]=ae.useState(()=>new id),[Y]=ae.useState(()=>new od),[V]=ae.useState(()=>new _1),ce=ae.useCallback(()=>{if(M.setFromMatrixPosition(R.current.matrixWorld),T.setFromMatrixPosition(y.matrixWorld),_.extractRotation(R.current.matrixWorld),S.set(0,0,1),S.applyMatrix4(_),O.subVectors(M,T),O.dot(S)>0)return;O.reflect(S).negate(),O.add(M),_.extractRotation(y.matrixWorld),P.set(0,0,-1),P.applyMatrix4(_),P.add(T),H.subVectors(M,P),H.reflect(S).negate(),H.add(M),V.position.copy(O),V.up.set(0,1,0),V.up.applyMatrix4(_),V.up.reflect(S),V.lookAt(H),V.far=y.far,V.updateMatrixWorld(),V.projectionMatrix.copy(y.projectionMatrix),Y.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),Y.multiply(V.projectionMatrix),Y.multiply(V.matrixWorldInverse),Y.multiply(R.current.matrixWorld),E.setFromNormalAndCoplanarPoint(S,M),E.applyMatrix4(V.matrixWorldInverse),I.set(E.normal.x,E.normal.y,E.normal.z,E.constant);let L=V.projectionMatrix;k.x=(Math.sign(I.x)+L.elements[8])/L.elements[0],k.y=(Math.sign(I.y)+L.elements[9])/L.elements[5],k.z=-1,k.w=(1+L.elements[10])/L.elements[14],I.multiplyScalar(2/I.dot(k)),L.elements[2]=I.x,L.elements[6]=I.y,L.elements[10]=I.z+1,L.elements[14]=I.w},[]),[me,X,j,U]=ae.useMemo(()=>{let L={type:C1,minFilter:sd,magFilter:sd},ie=new ad(r,r,L);ie.depthBuffer=!0,ie.depthTexture=new T1(r,r),ie.depthTexture.format=P1,ie.depthTexture.type=A1;let Re=new ad(r,r,L),Se=new Cn({gl:v,resolution:r,width:n[0],height:n[1],minDepthThreshold:i,maxDepthThreshold:a,depthScale:s,depthToBlurRatioBias:l}),Xe={mirror:c,textureMatrix:Y,mixBlur:t,tDiffuse:ie.texture,tDepth:ie.depthTexture,tDiffuseBlur:Re.texture,hasBlur:w,mixStrength:e,minDepthThreshold:i,maxDepthThreshold:a,depthScale:s,depthToBlurRatioBias:l,transparent:!0,debug:f,distortion:m,distortionMap:g,mixContrast:d,"defines-USE_BLUR":w?"":void 0,"defines-USE_DEPTH":s>0?"":void 0,"defines-USE_DISTORTION":g?"":void 0};return[ie,Re,Se,Xe]},[v,n,Y,r,c,w,t,e,i,a,s,l,f,m,g,d]);return I1(()=>{if(!(R!=null&&R.current))return;R.current.visible=!1;let L=v.xr.enabled,ie=v.shadowMap.autoUpdate;ce(),v.xr.enabled=!1,v.shadowMap.autoUpdate=!1,v.setRenderTarget(me),v.state.buffers.depth.setMask(!0),v.autoClear||v.clear(),v.render(x,V),w&&j.render(v,me,X),v.xr.enabled=L,v.shadowMap.autoUpdate=ie,R.current.visible=!0,v.setRenderTarget(null)}),ae.createElement("mesh",C({ref:R},h),ae.createElement("planeGeometry",{args:o}),u?u("meshReflectorMaterial",U):ae.createElement("meshReflectorMaterial",U))});import*as ue from"react";import{Vector3 as O1,CylinderGeometry as L1,Matrix4 as ld,WebGLRenderTarget as b3,RGBAFormat as S3,ShaderMaterial as M3,DoubleSide as _3,RepeatWrapping as T3}from"three";import{useThree as As,useFrame as k1}from"@react-three/fiber";import*as Ar from"three";var Fi=class extends Ar.ShaderMaterial{constructor(){super({uniforms:{depth:{value:null},opacity:{value:1},attenuation:{value:2.5},anglePower:{value:12},spotPosition:{value:new Ar.Vector3(0,0,0)},lightColor:{value:new Ar.Color("white")},cameraNear:{value:0},cameraFar:{value:1},resolution:{value:new Ar.Vector2(0,0)}},transparent:!0,depthWrite:!1,vertexShader:`
        varying vec3 vNormal;
        varying float vViewZ;
        varying float vIntensity;
        uniform vec3 spotPosition;
        uniform float attenuation;

        #include <common>
        #include <logdepthbuf_pars_vertex>

        void main() {
          // compute intensity
          vNormal = normalize(normalMatrix * normal);
          vec4 worldPosition = modelMatrix * vec4(position, 1);
          vec4 viewPosition = viewMatrix * worldPosition;
          vViewZ = viewPosition.z;

          vIntensity = 1.0 - saturate(distance(worldPosition.xyz, spotPosition) / attenuation);

          gl_Position = projectionMatrix * viewPosition;

          #include <logdepthbuf_vertex>
        }
      `,fragmentShader:`
        varying vec3 vNormal;
        varying float vViewZ;
        varying float vIntensity;

        uniform vec3 lightColor;
        uniform float anglePower;
        uniform sampler2D depth;
        uniform vec2 resolution;
        uniform float cameraNear;
        uniform float cameraFar;
        uniform float opacity;

        #include <packing>
        #include <logdepthbuf_pars_fragment>

        float readDepth(sampler2D depthSampler, vec2 uv) {
          float fragCoordZ = texture(depthSampler, uv).r;

          // https://github.com/mrdoob/three.js/issues/23072
          #ifdef USE_LOGDEPTHBUF
            float viewZ = 1.0 - exp2(fragCoordZ * log(cameraFar + 1.0) / log(2.0));
          #else
            float viewZ = perspectiveDepthToViewZ(fragCoordZ, cameraNear, cameraFar);
          #endif

          return viewZ;
        }

        void main() {
          #include <logdepthbuf_fragment>

          vec3 normal = vec3(vNormal.x, vNormal.y, abs(vNormal.z));
          float angleIntensity = pow(dot(normal, vec3(0, 0, 1)), anglePower);
          float intensity = vIntensity * angleIntensity;

          // fades when z is close to sampled depth, meaning the cone is intersecting existing geometry
          bool isSoft = resolution[0] > 0.0 && resolution[1] > 0.0;
          if (isSoft) {
            vec2 uv = gl_FragCoord.xy / resolution;
            intensity *= smoothstep(0.0, 1.0, vViewZ - readDepth(depth, uv));
          }

          gl_FragColor = vec4(lightColor, intensity * opacity);

          #include <tonemapping_fragment>
          #include <${qe>=154?"colorspace_fragment":"encodings_fragment"}>
        }
      `})}};function F1({opacity:t=1,radiusTop:e,radiusBottom:r,depthBuffer:n,color:o="white",distance:i=5,angle:a=.15,attenuation:s=5,anglePower:l=5}){let c=ue.useRef(null),u=As(p=>p.size),f=As(p=>p.camera),m=As(p=>p.viewport.dpr),[d]=ue.useState(()=>new Fi),[g]=ue.useState(()=>new O1);e=e===void 0?.1:e,r=r===void 0?a*7:r,k1(()=>{d.uniforms.spotPosition.value.copy(c.current.getWorldPosition(g)),c.current.lookAt(c.current.parent.target.getWorldPosition(g))});let h=ue.useMemo(()=>{let p=new L1(e,r,i,128,64,!0);return p.applyMatrix4(new ld().makeTranslation(0,-i/2,0)),p.applyMatrix4(new ld().makeRotationX(-Math.PI/2)),p},[i,e,r]);return ue.createElement(ue.Fragment,null,ue.createElement("mesh",{ref:c,geometry:h,raycast:()=>null},ue.createElement("primitive",{object:d,attach:"material","uniforms-opacity-value":t,"uniforms-lightColor-value":o,"uniforms-attenuation-value":s,"uniforms-anglePower-value":l,"uniforms-depth-value":n,"uniforms-cameraNear-value":f.near,"uniforms-cameraFar-value":f.far,"uniforms-resolution-value":n?[u.width*m,u.height*m]:[0,0]})))}var ud=ue.forwardRef(({opacity:t=1,radiusTop:e,radiusBottom:r,depthBuffer:n,color:o="white",distance:i=5,angle:a=.15,attenuation:s=5,anglePower:l=5,volumetric:c=!0,debug:u=!1,children:f,...m},d)=>{let g=ue.useRef(null);return ue.useImperativeHandle(d,()=>g.current,[]),ue.createElement("group",null,u&&g.current&&ue.createElement("spotLightHelper",{args:[g.current]}),ue.createElement("spotLight",C({ref:g,angle:a,color:o,distance:i,castShadow:!0},m),c&&ue.createElement(F1,{debug:u,opacity:t,radiusTop:e,radiusBottom:r,depthBuffer:n,color:o,distance:i,angle:a,attenuation:s,anglePower:l})),f&&ue.cloneElement(f,{spotlightRef:g,debug:u}))});import*as Cr from"react";import{Vector3 as fd}from"three";function md(t,e,r=new fd){let n=Math.PI*(t-.5),o=2*Math.PI*(e-.5);return r.x=Math.cos(o),r.y=Math.sin(n),r.z=Math.sin(o),r}var dd=Cr.forwardRef(({inclination:t=.6,azimuth:e=.1,distance:r=1e3,mieCoefficient:n=.005,mieDirectionalG:o=.8,rayleigh:i=.5,turbidity:a=10,sunPosition:s=md(t,e),...l},c)=>{let u=Cr.useMemo(()=>new fd().setScalar(r),[r]),[f]=Cr.useState(()=>new Ja);return Cr.createElement("primitive",C({object:f,ref:c,"material-uniforms-mieCoefficient-value":n,"material-uniforms-mieDirectionalG-value":o,"material-uniforms-rayleigh-value":i,"material-uniforms-sunPosition-value":s,"material-uniforms-turbidity-value":a,scale:u},l))});import*as Ke from"react";import{useFrame as B1}from"@react-three/fiber";import{Color as z1,AdditiveBlending as U1,ShaderMaterial as H1,Vector3 as V1,Spherical as j1}from"three";var Cs=class extends H1{constructor(){super({uniforms:{time:{value:0},fade:{value:1}},vertexShader:`
      uniform float time;
      attribute float size;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 0.5);
        gl_PointSize = size * (30.0 / -mvPosition.z) * (3.0 + sin(time + 100.0));
        gl_Position = projectionMatrix * mvPosition;
      }`,fragmentShader:`
      uniform sampler2D pointTexture;
      uniform float fade;
      varying vec3 vColor;
      void main() {
        float opacity = 1.0;
        if (fade == 1.0) {
          float d = distance(gl_PointCoord, vec2(0.5, 0.5));
          opacity = 1.0 / (1.0 + exp(16.0 * (d - 0.25)));
        }
        gl_FragColor = vec4(vColor, opacity);

        #include <tonemapping_fragment>
	      #include <${qe>=154?"colorspace_fragment":"encodings_fragment"}>
      }`})}},N1=t=>new V1().setFromSpherical(new j1(t,Math.acos(1-Math.random()*2),Math.random()*2*Math.PI)),hd=Ke.forwardRef(({radius:t=100,depth:e=50,count:r=5e3,saturation:n=0,factor:o=4,fade:i=!1,speed:a=1},s)=>{let l=Ke.useRef(),[c,u,f]=Ke.useMemo(()=>{let d=[],g=[],h=Array.from({length:r},()=>(.5+.5*Math.random())*o),p=new z1,v=t+e,y=e/r;for(let x=0;x<r;x++)v-=y*Math.random(),d.push(...N1(v).toArray()),p.setHSL(x/r,n,.9),g.push(p.r,p.g,p.b);return[new Float32Array(d),new Float32Array(g),new Float32Array(h)]},[r,e,o,t,n]);B1(d=>l.current&&(l.current.uniforms.time.value=d.clock.elapsedTime*a));let[m]=Ke.useState(()=>new Cs);return Ke.createElement("points",{ref:s},Ke.createElement("bufferGeometry",null,Ke.createElement("bufferAttribute",{attach:"attributes-position",args:[c,3]}),Ke.createElement("bufferAttribute",{attach:"attributes-color",args:[u,3]}),Ke.createElement("bufferAttribute",{attach:"attributes-size",args:[f,1]})),Ke.createElement("primitive",{ref:l,object:m,attach:"material",blending:U1,"uniforms-fade-value":i,depthWrite:!1,transparent:!0,vertexColors:!0}))});import*as Me from"react";import*as lt from"three";import{extend as G1,useThree as W1,useFrame as q1}from"@react-three/fiber";var Ds=class extends lt.ShaderMaterial{constructor(){super({uniforms:{time:{value:0},pixelRatio:{value:1}},vertexShader:`
        uniform float pixelRatio;
        uniform float time;
        attribute float size;  
        attribute float speed;  
        attribute float opacity;
        attribute vec3 noise;
        attribute vec3 color;
        varying vec3 vColor;
        varying float vOpacity;

        void main() {
          vec4 modelPosition = modelMatrix * vec4(position, 1.0);
          modelPosition.y += sin(time * speed + modelPosition.x * noise.x * 100.0) * 0.2;
          modelPosition.z += cos(time * speed + modelPosition.x * noise.y * 100.0) * 0.2;
          modelPosition.x += cos(time * speed + modelPosition.x * noise.z * 100.0) * 0.2;
          vec4 viewPosition = viewMatrix * modelPosition;
          vec4 projectionPostion = projectionMatrix * viewPosition;
          gl_Position = projectionPostion;
          gl_PointSize = size * 25. * pixelRatio;
          gl_PointSize *= (1.0 / - viewPosition.z);
          vColor = color;
          vOpacity = opacity;
        }
      `,fragmentShader:`
        varying vec3 vColor;
        varying float vOpacity;
        void main() {
          float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
          float strength = 0.05 / distanceToCenter - 0.1;
          gl_FragColor = vec4(vColor, strength * vOpacity);
          #include <tonemapping_fragment>
          #include <${qe>=154?"colorspace_fragment":"encodings_fragment"}>
        }
      `})}get time(){return this.uniforms.time.value}set time(e){this.uniforms.time.value=e}get pixelRatio(){return this.uniforms.pixelRatio.value}set pixelRatio(e){this.uniforms.pixelRatio.value=e}},pd=t=>t&&t.constructor===Float32Array,$1=t=>[t.r,t.g,t.b],vd=t=>t instanceof lt.Vector2||t instanceof lt.Vector3||t instanceof lt.Vector4,gd=t=>Array.isArray(t)?t:vd(t)?t.toArray():[t,t,t];function _o(t,e,r){return Me.useMemo(()=>{if(e!==void 0){if(pd(e))return e;if(e instanceof lt.Color){let n=Array.from({length:t*3},()=>$1(e)).flat();return Float32Array.from(n)}else if(vd(e)||Array.isArray(e)){let n=Array.from({length:t*3},()=>gd(e)).flat();return Float32Array.from(n)}return Float32Array.from({length:t},()=>e)}return Float32Array.from({length:t},r)},[e])}var yd=Me.forwardRef(({noise:t=1,count:e=100,speed:r=1,opacity:n=1,scale:o=1,size:i,color:a,children:s,...l},c)=>{Me.useMemo(()=>G1({SparklesImplMaterial:Ds}),[]);let u=Me.useRef(null),f=W1(x=>x.viewport.dpr),m=gd(o),d=Me.useMemo(()=>Float32Array.from(Array.from({length:e},()=>m.map(lt.MathUtils.randFloatSpread)).flat()),[e,...m]),g=_o(e,i,Math.random),h=_o(e,n),p=_o(e,r),v=_o(e*3,t),y=_o(a===void 0?e*3:e,pd(a)?a:new lt.Color(a),()=>1);return q1(x=>{u.current&&u.current.material&&(u.current.material.time=x.clock.elapsedTime)}),Me.useImperativeHandle(c,()=>u.current,[]),Me.createElement("points",C({key:`particle-${e}-${JSON.stringify(o)}`},l,{ref:u}),Me.createElement("bufferGeometry",null,Me.createElement("bufferAttribute",{attach:"attributes-position",args:[d,3]}),Me.createElement("bufferAttribute",{attach:"attributes-size",args:[g,1]}),Me.createElement("bufferAttribute",{attach:"attributes-opacity",args:[h,1]}),Me.createElement("bufferAttribute",{attach:"attributes-speed",args:[p,1]}),Me.createElement("bufferAttribute",{attach:"attributes-color",args:[y,3]}),Me.createElement("bufferAttribute",{attach:"attributes-noise",args:[v,3]})),s||Me.createElement("sparklesImplMaterial",{transparent:!0,pixelRatio:f,depthWrite:!1}))});import*as xe from"three";import*as q from"react";import{extend as K1,useFrame as bd}from"@react-three/fiber";var xd=new xe.Matrix4,Is=new xe.Ray,Rd=new xe.Sphere,X1=new xe.Vector3,Bi=class extends xe.Group{constructor(){super(),this.size=0,this.color=new xe.Color("white"),this.instance={current:void 0},this.instanceKey={current:void 0}}get geometry(){var e;return(e=this.instance.current)==null?void 0:e.geometry}raycast(e,r){var n,o;let i=this.instance.current;if(!i||!i.geometry)return;let a=i.userData.instances.indexOf(this.instanceKey);if(a===-1||a>i.geometry.drawRange.count)return;let s=(n=(o=e.params.Points)==null?void 0:o.threshold)!==null&&n!==void 0?n:1;if(Rd.set(this.getWorldPosition(X1),s),e.ray.intersectsSphere(Rd)===!1)return;xd.copy(i.matrixWorld).invert(),Is.copy(e.ray).applyMatrix4(xd);let l=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=l*l,u=Is.distanceSqToPoint(this.position);if(u<c){let f=new xe.Vector3;Is.closestPointToPoint(this.position,f),f.applyMatrix4(this.matrixWorld);let m=e.ray.origin.distanceTo(f);if(m<e.near||m>e.far)return;r.push({distance:m,distanceToRay:Math.sqrt(u),point:f,index:a,face:null,object:this})}}},rn,To,Sd=q.createContext(null),Ed=new xe.Matrix4,wd=new xe.Vector3,Y1=q.forwardRef(({children:t,range:e,limit:r=1e3,...n},o)=>{let i=q.useRef(null);q.useImperativeHandle(o,()=>i.current,[]);let[a,s]=q.useState([]),[[l,c,u]]=q.useState(()=>[new Float32Array(r*3),Float32Array.from({length:r*3},()=>1),Float32Array.from({length:r},()=>1)]);q.useEffect(()=>{i.current.geometry.attributes.position.needsUpdate=!0}),bd(()=>{for(i.current.updateMatrix(),i.current.updateMatrixWorld(),Ed.copy(i.current.matrixWorld).invert(),i.current.geometry.drawRange.count=Math.min(r,e!==void 0?e:r,a.length),rn=0;rn<a.length;rn++)To=a[rn].current,To.getWorldPosition(wd).applyMatrix4(Ed),wd.toArray(l,rn*3),i.current.geometry.attributes.position.needsUpdate=!0,To.matrixWorldNeedsUpdate=!0,To.color.toArray(c,rn*3),i.current.geometry.attributes.color.needsUpdate=!0,u.set([To.size],rn),i.current.geometry.attributes.size.needsUpdate=!0});let f=q.useMemo(()=>({getParent:()=>i,subscribe:m=>(s(d=>[...d,m]),()=>s(d=>d.filter(g=>g.current!==m.current)))}),[]);return q.createElement("points",C({userData:{instances:a},matrixAutoUpdate:!1,ref:i,raycast:()=>null},n),q.createElement("bufferGeometry",null,q.createElement("bufferAttribute",{attach:"attributes-position",count:l.length/3,array:l,itemSize:3,usage:xe.DynamicDrawUsage}),q.createElement("bufferAttribute",{attach:"attributes-color",count:c.length/3,array:c,itemSize:3,usage:xe.DynamicDrawUsage}),q.createElement("bufferAttribute",{attach:"attributes-size",count:u.length,array:u,itemSize:1,usage:xe.DynamicDrawUsage})),q.createElement(Sd.Provider,{value:f},t))}),Md=q.forwardRef(({children:t,...e},r)=>{q.useMemo(()=>K1({PositionPoint:Bi}),[]);let n=q.useRef(null);q.useImperativeHandle(r,()=>n.current,[]);let{subscribe:o,getParent:i}=q.useContext(Sd);return q.useLayoutEffect(()=>o(n),[]),q.createElement("positionPoint",C({instance:i(),instanceKey:n,ref:n},e),t)}),_d=q.forwardRef(({children:t,positions:e,colors:r,sizes:n,stride:o=3,...i},a)=>{let s=q.useRef(null);return q.useImperativeHandle(a,()=>s.current,[]),bd(()=>{let l=s.current.geometry.attributes;l.position.needsUpdate=!0,r&&(l.color.needsUpdate=!0),n&&(l.size.needsUpdate=!0)}),q.createElement("points",C({ref:s},i),q.createElement("bufferGeometry",null,q.createElement("bufferAttribute",{attach:"attributes-position",count:e.length/o,array:e,itemSize:o,usage:xe.DynamicDrawUsage}),r&&q.createElement("bufferAttribute",{attach:"attributes-color",count:r.length/o,array:r,itemSize:3,usage:xe.DynamicDrawUsage}),n&&q.createElement("bufferAttribute",{attach:"attributes-size",count:n.length/o,array:n,itemSize:1,usage:xe.DynamicDrawUsage})),t)}),Td=q.forwardRef((t,e)=>t.positions instanceof Float32Array?q.createElement(_d,C({},t,{ref:e})):q.createElement(Y1,C({},t,{ref:e})));import*as sr from"three";import*as oe from"react";import{extend as Z1,useFrame as Q1}from"@react-three/fiber";var Ad=oe.createContext(null),Cd=oe.forwardRef((t,e)=>{oe.useMemo(()=>Z1({SegmentObject:zi}),[]);let{limit:r=1e3,lineWidth:n=1,children:o,...i}=t,[a,s]=oe.useState([]),[l]=oe.useState(()=>new Jr),[c]=oe.useState(()=>new Ct),[u]=oe.useState(()=>new At),[f]=oe.useState(()=>new sr.Vector2(512,512)),[m]=oe.useState(()=>Array(r*6).fill(0)),[d]=oe.useState(()=>Array(r*6).fill(0)),g=oe.useMemo(()=>({subscribe:h=>(s(p=>[...p,h]),()=>s(p=>p.filter(v=>v.current!==h.current)))}),[]);return Q1(()=>{for(let p=0;p<r;p++){var h;let v=(h=a[p])==null?void 0:h.current;v&&(m[p*6+0]=v.start.x,m[p*6+1]=v.start.y,m[p*6+2]=v.start.z,m[p*6+3]=v.end.x,m[p*6+4]=v.end.y,m[p*6+5]=v.end.z,d[p*6+0]=v.color.r,d[p*6+1]=v.color.g,d[p*6+2]=v.color.b,d[p*6+3]=v.color.r,d[p*6+4]=v.color.g,d[p*6+5]=v.color.b)}u.setColors(d),u.setPositions(m),l.computeLineDistances()}),oe.createElement("primitive",{object:l,ref:e},oe.createElement("primitive",{object:u,attach:"geometry"}),oe.createElement("primitive",C({object:c,attach:"material",vertexColors:!0,resolution:f,linewidth:n},i)),oe.createElement(Ad.Provider,{value:g},o))}),zi=class{constructor(){this.color=new sr.Color("white"),this.start=new sr.Vector3(0,0,0),this.end=new sr.Vector3(0,0,0)}},Pd=t=>t instanceof sr.Vector3?t:new sr.Vector3(...typeof t=="number"?[t,t,t]:t),Dd=oe.forwardRef(({color:t,start:e,end:r},n)=>{let o=oe.useContext(Ad);if(!o)throw"Segment must used inside Segments component.";let i=oe.useRef(null);return oe.useImperativeHandle(n,()=>i.current,[]),oe.useLayoutEffect(()=>o.subscribe(i),[]),oe.createElement("segmentObject",{ref:i,color:t,start:Pd(e),end:Pd(r)})});import*as Xt from"react";import{useFrame as J1}from"@react-three/fiber";var Id=Xt.forwardRef(({children:t,hysteresis:e=0,distances:r,...n},o)=>{let i=Xt.useRef(null);return Xt.useImperativeHandle(o,()=>i.current,[]),Xt.useLayoutEffect(()=>{let{current:a}=i;a.levels.length=0,a.children.forEach((s,l)=>a.levels.push({object:s,hysteresis:e,distance:r[l]}))}),J1(a=>{var s;return(s=i.current)==null?void 0:s.update(a.camera)}),Xt.createElement("lOD",C({ref:i},n),t)});import{WebGLCubeRenderTarget as ex,CubeCamera as tx}from"three";import*as Od from"react";import{useThree as Os}from"@react-three/fiber";function Ld({all:t,scene:e,camera:r}){let n=Os(({gl:a})=>a),o=Os(({camera:a})=>a),i=Os(({scene:a})=>a);return Od.useLayoutEffect(()=>{let a=[];t&&(e||i).traverse(c=>{c.visible===!1&&(a.push(c),c.visible=!0)}),n.compile(e||i,r||o);let s=new ex(128);new tx(.01,1e5,s).update(n,e||i),s.dispose(),a.forEach(c=>c.visible=!1)},[]),null}import{useEffect as rx}from"react";import{useThree as nx}from"@react-three/fiber";function kd(){let t=nx(e=>e.gl);return rx(()=>(t.shadowMap.autoUpdate=!1,t.shadowMap.needsUpdate=!0,()=>{t.shadowMap.autoUpdate=t.shadowMap.needsUpdate=!0}),[t.shadowMap]),null}import*as Ls from"react";import{useThree as Po}from"@react-three/fiber";function Fd({pixelated:t}){let e=Po(a=>a.gl),r=Po(a=>a.internal.active),n=Po(a=>a.performance.current),o=Po(a=>a.viewport.initialDpr),i=Po(a=>a.setDpr);return Ls.useEffect(()=>{let a=e.domElement;return()=>{r&&i(o),t&&a&&(a.style.imageRendering="auto")}},[]),Ls.useEffect(()=>{i(n*o),t&&e.domElement&&(e.domElement.style.imageRendering=n===1?"auto":"pixelated")},[n]),null}import*as Fs from"react";import{useThree as ks}from"@react-three/fiber";function Bd(){let t=ks(n=>n.get),e=ks(n=>n.setEvents),r=ks(n=>n.performance.current);return Fs.useEffect(()=>{let n=t().events.enabled;return()=>e({enabled:n})},[]),Fs.useEffect(()=>e({enabled:r===1}),[r]),null}import*as zd from"react";import{useState as ox,useContext as uT,useRef as fT,useLayoutEffect as mT,createContext as ix}from"react";import{useFrame as ax}from"@react-three/fiber";var sx=ix(null);function Ud({iterations:t=10,ms:e=250,threshold:r=.75,step:n=.1,factor:o=.5,flipflops:i=1/0,bounds:a=m=>m>100?[60,100]:[40,60],onIncline:s,onDecline:l,onChange:c,onFallback:u,children:f}){let m=Math.pow(10,0),[d,g]=ox(()=>({fps:0,index:0,factor:o,flipped:0,refreshrate:0,fallback:!1,frames:[],averages:[],subscriptions:new Map,subscribe:p=>{let v=Symbol();return d.subscriptions.set(v,p.current),()=>{d.subscriptions.delete(v)}}})),h=0;return ax(()=>{let{frames:p,averages:v}=d;if(!d.fallback&&v.length<t){p.push(performance.now());let y=p[p.length-1]-p[0];if(y>=e){if(d.fps=Math.round(p.length/y*1e3*m)/m,d.refreshrate=Math.max(d.refreshrate,d.fps),v[d.index++%t]=d.fps,v.length===t){let[x,w]=a(d.refreshrate),R=v.filter(S=>S>=w),E=v.filter(S=>S<x);R.length>t*r&&(d.factor=Math.min(1,d.factor+n),d.flipped++,s&&s(d),d.subscriptions.forEach(S=>S.onIncline&&S.onIncline(d))),E.length>t*r&&(d.factor=Math.max(0,d.factor-n),d.flipped++,l&&l(d),d.subscriptions.forEach(S=>S.onDecline&&S.onDecline(d))),h!==d.factor&&(h=d.factor,c&&c(d),d.subscriptions.forEach(S=>S.onChange&&S.onChange(d))),d.flipped>i&&!d.fallback&&(d.fallback=!0,u&&u(d),d.subscriptions.forEach(S=>S.onFallback&&S.onFallback(d))),d.averages=[]}d.frames=[]}}}),zd.createElement(sx.Provider,{value:d},f)}import*as K from"react";import*as Vi from"three";import{context as Cx,useThree as ah,createPortal as Dx,useFrame as Ix}from"@react-three/fiber";import Hi from"react";var Hd=t=>{let e,r=new Set,n=(u,f)=>{let m=typeof u=="function"?u(e):u;if(!Object.is(m,e)){let d=e;e=f??(typeof m!="object"||m===null)?m:Object.assign({},e,m),r.forEach(g=>g(e,d))}},o=()=>e,l={setState:n,getState:o,getInitialState:()=>c,subscribe:u=>(r.add(u),()=>r.delete(u)),destroy:()=>{(import.meta.env?import.meta.env.MODE:void 0)!=="production"&&console.warn("[DEPRECATED] The `destroy` method will be unsupported in a future version. Instead use unsubscribe function returned by subscribe. Everything will be garbage-collected if store is garbage-collected."),r.clear()}},c=e=t(n,o,l);return l},Vd=t=>t?Hd(t):Hd;var Qd=Ki(Xd(),1);import Mx from"react";var{useDebugValue:_x}=Mx,{useSyncExternalStoreWithSelector:Tx}=Qd.default,Yd=!1,Px=t=>t;function Ax(t,e=Px,r){(import.meta.env?import.meta.env.MODE:void 0)!=="production"&&r&&!Yd&&(console.warn("[DEPRECATED] Use `createWithEqualityFn` instead of `create` or use `useStoreWithEqualityFn` instead of `useStore`. They can be imported from 'zustand/traditional'. https://github.com/pmndrs/zustand/discussions/1937"),Yd=!0);let n=Tx(t.subscribe,t.getState,t.getServerState||t.getInitialState,e,r);return _x(n),n}var Zd=t=>{(import.meta.env?import.meta.env.MODE:void 0)!=="production"&&typeof t!="function"&&console.warn("[DEPRECATED] Passing a vanilla store will be unsupported in a future version. Instead use `import { useStore } from 'zustand'`.");let e=typeof t=="function"?Vd(t):t,r=(n,o)=>Ax(e,n,o);return Object.assign(r,e),r},Jd=t=>t?Zd(t):Zd;var eh,th,rh=typeof window<"u"&&((eh=window.document)!=null&&eh.createElement||((th=window.navigator)==null?void 0:th.product)==="ReactNative")?Hi.useLayoutEffect:Hi.useEffect;function nh(){let t=Jd(e=>({current:new Array,version:0,set:e}));return{In:({children:e})=>{let r=t(o=>o.set),n=t(o=>o.version);return rh(()=>{r(o=>({version:o.version+1}))},[]),rh(()=>(r(({current:o})=>({current:[...o,e]})),()=>r(({current:o})=>({current:o.filter(i=>i!==e)}))),[e,n]),null},Out:()=>{let e=t(r=>r.current);return Hi.createElement(Hi.Fragment,null,e)}}}var Ox=t=>t&&t.isOrthographicCamera,oh=new Vi.Color,sh=nh();function ch(t){return"top"in t}function Us(t,e){let{right:r,top:n,left:o,bottom:i,width:a,height:s}=e,l=e.bottom<0||n>t.height||r<0||e.left>t.width;if(ch(t)){let f=t.top+t.height-i,m=o-t.left;return{position:{width:a,height:s,left:m,top:n,bottom:f,right:r},isOffscreen:l}}let c=t.height-i;return{position:{width:a,height:s,top:n,left:o,bottom:c,right:r},isOffscreen:l}}function Hs(t,{left:e,bottom:r,width:n,height:o}){let i,a=n/o;return Ox(t.camera)?t.camera.manual?t.camera.updateProjectionMatrix():(t.camera.left!==n/-2||t.camera.right!==n/2||t.camera.top!==o/2||t.camera.bottom!==o/-2)&&(Object.assign(t.camera,{left:n/-2,right:n/2,top:o/2,bottom:o/-2}),t.camera.updateProjectionMatrix()):t.camera.aspect!==a&&(t.camera.aspect=a,t.camera.updateProjectionMatrix()),i=t.gl.autoClear,t.gl.autoClear=!1,t.gl.setViewport(e,r,n,o),t.gl.setScissor(e,r,n,o),t.gl.setScissorTest(!0),i}function Vs(t,e){t.gl.setScissorTest(!1),t.gl.autoClear=e}function ih(t){t.gl.getClearColor(oh),t.gl.setClearColor(oh,t.gl.getClearAlpha()),t.gl.clear(!0,!0)}function Lx({visible:t=!0,canvasSize:e,scene:r,index:n,children:o,frames:i,rect:a,track:s}){let l=ah(),[c,u]=K.useState(!1),f=0;return Ix(m=>{if(i===1/0||f<=i){var d;s&&(a.current=(d=s.current)==null?void 0:d.getBoundingClientRect()),f++}if(a.current){let{position:g,isOffscreen:h}=Us(e,a.current);if(c!==h&&u(h),t&&!c&&a.current){let p=Hs(m,g);m.gl.render(o?m.scene:r,m.camera),Vs(m,p)}}},n),K.useLayoutEffect(()=>{let m=a.current;if(m&&(!t||!c)){let{position:d}=Us(e,m),g=Hs(l,d);ih(l),Vs(l,g)}},[t,c]),K.useEffect(()=>{if(!s)return;let m=a.current,d=l.get().events.connected;return l.setEvents({connected:s.current}),()=>{if(m){let{position:g}=Us(e,m),h=Hs(l,g);ih(l),Vs(l,h)}l.setEvents({connected:d})}},[s]),K.useEffect(()=>{ch(e)||console.warn(`Detected @react-three/fiber canvas size does not include position information. <View /> may not work as expected. Upgrade to @react-three/fiber ^8.1.0 for support.
 See https://github.com/pmndrs/drei/issues/944`)},[]),K.createElement(K.Fragment,null,o,K.createElement("group",{onPointerOver:()=>null}))}var lh=K.forwardRef(({track:t,visible:e=!0,index:r=1,id:n,style:o,className:i,frames:a=1/0,children:s,...l},c)=>{var u,f,m,d;let g=K.useRef(null),{size:h,scene:p}=ah(),[v]=K.useState(()=>new Vi.Scene),[y,x]=K.useReducer(()=>!0,!1),w=K.useCallback((R,E)=>{if(g.current&&t&&t.current&&R.target===t.current){let{width:S,height:M,left:T,top:_}=g.current,P=R.clientX-T,I=R.clientY-_;E.pointer.set(P/S*2-1,-(I/M)*2+1),E.raycaster.setFromCamera(E.pointer,E.camera)}},[g,t]);return K.useEffect(()=>{var R;t&&(g.current=(R=t.current)==null?void 0:R.getBoundingClientRect()),x()},[t]),K.createElement("group",C({ref:c},l),y&&Dx(K.createElement(Lx,{visible:e,canvasSize:h,frames:a,scene:p,track:t,rect:g,index:r},s),v,{events:{compute:w,priority:r},size:{width:(u=g.current)==null?void 0:u.width,height:(f=g.current)==null?void 0:f.height,top:(m=g.current)==null?void 0:m.top,left:(d=g.current)==null?void 0:d.left}}))}),kx=K.forwardRef(({as:t="div",id:e,visible:r,className:n,style:o,index:i=1,track:a,frames:s=1/0,children:l,...c},u)=>{let f=K.useId(),m=K.useRef(null);return K.useImperativeHandle(u,()=>m.current),K.createElement(K.Fragment,null,K.createElement(t,C({ref:m,id:e,className:n,style:o},c)),K.createElement(sh.In,null,K.createElement(lh,{visible:r,key:f,track:m,frames:s,index:i},l)))}),uh=(()=>{let t=K.forwardRef((e,r)=>K.useContext(Cx)?K.createElement(lh,C({ref:r},e)):K.createElement(kx,C({ref:r},e)));return t.Port=()=>K.createElement(sh.Out,null),t})();import{Fragment as Vx,jsx as ut,jsxs as ji}from"react/jsx-runtime";var fh={sunset:["#2b2d5b","#f08a5d","#3a2a3a"],dawn:["#7a9cc6","#f6c9b0","#6b5a5e"],night:["#05070f","#1b2440","#06070c"],city:["#7fa3c7","#dfe6ee","#5a5f66"],park:["#6db3f2","#e4f1fb","#4f7a3a"],forest:["#5f8f7a","#cfe0c8","#2f4a2a"],studio:["#ffffff","#c9ccd3","#5c5f66"],lobby:["#d9c7ad","#f3e7d3","#5b4c3c"],apartment:["#e9dfd0","#f6efe4","#6a5c4c"],warehouse:["#a3a7ad","#d7dade","#4b4e53"]},ph=t=>{let e=document.createElement("canvas");e.width=256,e.height=128;let r=e.getContext("2d"),n=r.createLinearGradient(0,0,0,128),[o,i,a]=fh[t]||fh.city;if(n.addColorStop(0,o),n.addColorStop(.49,i),n.addColorStop(.52,a),n.addColorStop(1,a),r.fillStyle=n,r.fillRect(0,0,256,128),t!=="night"){let l=r.createRadialGradient(180,40,1,180,40,26);l.addColorStop(0,"#fff"),l.addColorStop(1,"rgba(255,255,255,0)"),r.fillStyle=l,r.fillRect(0,0,256,128)}let s=new He.CanvasTexture(e);return s.mapping=He.EquirectangularReflectionMapping,s.colorSpace=He.SRGBColorSpace,s};function zx({preset:t="city",background:e=!1,environmentIntensity:r=1,backgroundIntensity:n=1,children:o}){let{gl:i,scene:a}=hh();return Fx(()=>{let s=ph(t),l=new He.PMREMGenerator(i),c=l.fromEquirectangular(s),u=[a.environment,a.background];return e!=="only"&&(a.environment=c.texture,a.environmentIntensity=r),e&&(a.background=s,a.backgroundIntensity=n),()=>{[a.environment,a.background]=u,c.dispose(),l.dispose(),s.dispose()}},[i,a,t,e,r,n]),o||null}var ZP=()=>null,QP=({preset:t}={})=>zn(()=>ph(t),[t]),JP=({children:t,environment:e="city",intensity:r=.5,shadows:n="contact"})=>ji(Vx,{children:[ut("ambientLight",{intensity:r}),ut("directionalLight",{position:[4,8,5],intensity:r*3,castShadow:!!n}),ut(Pi,{children:t}),n?ut(Li,{position:[0,-1.2,0],blur:2,opacity:.5}):null,e?ut(zx,{preset:typeof e=="string"?e:e.preset}):null]}),eA=({children:t,limit:e,range:r,material:n,texture:o,...i})=>ut("group",{...i,children:t}),tA=Ni(({segments:t=20,bounds:e=[5,1,1],volume:r=6,speed:n=0,opacity:o=1,color:i="#ffffff",seed:a=1,fade:s,growth:l,smallestVolume:c,concentrate:u,texture:f,material:m,limit:d,range:g,children:h,...p},v)=>{let y=zn(()=>{let x=a*9301+7,w=()=>(x=(x*9301+49297)%233280,x/233280);return Array.from({length:Math.min(t,24)},()=>{let R=w()*2-1;return[[R*e[0],(w()*2-1)*e[1],(w()*2-1)*e[2]],(1.15-Math.abs(R))*r*.16*(.6+w()*.6)]})},[t,r,a,e.join()]);return ji("group",{ref:v,...p,children:[y.map(([x,w],R)=>ji("mesh",{position:x,scale:w,children:[ut("icosahedronGeometry",{args:[1,2]}),ut("meshLambertMaterial",{color:i,transparent:!0,opacity:o*.55,depthWrite:!1})]},R)),h]})}),Ux=t=>dh.toArray(t).filter(e=>typeof e=="string"||typeof e=="number").join(""),Hx=Ni(({children:t,text:e,fontSize:r=1,color:n,anchorX:o="center",anchorY:i="middle",maxWidth:a,textAlign:s="left",lineHeight:l=1.2,letterSpacing:c,font:u,fontWeight:f=600,outlineWidth:m=0,outlineColor:d="#000",outlineOpacity:g,outlineBlur:h,strokeWidth:p,strokeColor:v,fillOpacity:y=1,characters:x,sdfGlyphSize:w,onSync:R,depthOffset:E,curveRadius:S,overflowWrap:M,whiteSpace:T,direction:_,...P},I)=>{let O=String(e??Ux(t)),H=dh.toArray(t).find(X=>Bx(X)),k=n??H?.props?.color??"#ffffff",Y=zn(()=>new He.CanvasTexture(document.createElement("canvas")),[]),V=zn(()=>{let j=Y.image,U=j.getContext("2d"),L=(f==="normal"?400:f)+" 96px system-ui, sans-serif";U.font=L;let ie=a?a/r*96:1/0,Re=O.split(`
`).flatMap(we=>{let ne=[],N="";for(let Ie of we.split(" ")){let _e=N?N+" "+Ie:Ie;N&&U.measureText(_e).width>ie?(ne.push(N),N=Ie):N=_e}return[...ne,N]}),Se=Math.max(4,(typeof m=="number"?m/r:parseFloat(m)/100||0)*96),Xe=96*(typeof l=="number"?l:1.2);j.width=Math.max(1,Math.ceil(Math.max(...Re.map(we=>U.measureText(we).width))+Se*2)),j.height=Math.ceil(Re.length*Xe+Se*2),U.font=L,U.textBaseline="middle",U.textAlign=s==="justify"?"left":s,U.lineJoin="round";let Ee=s==="center"?j.width/2:s==="right"?j.width-Se:Se;return Re.forEach((we,ne)=>{let N=Se+Xe*(ne+.5);m&&(U.lineWidth=Se*2,U.strokeStyle=new He.Color(d).getStyle(),U.strokeText(we,Ee,N)),U.fillStyle=new He.Color(k).getStyle(),U.fillText(we,Ee,N)}),Y.dispose(),Y.colorSpace=He.SRGBColorSpace,Y.anisotropy=4,Y.needsUpdate=!0,[j.width/96*r,j.height/96*r]},[O,r,k,a,s,l,f,m,d]);mh(()=>()=>Y.dispose(),[Y]);let ce=o==="left"?V[0]/2:o==="right"?-V[0]/2:typeof o=="number"?V[0]/2-o:0,me=/^top/.test(i)?-V[1]/2:/^bottom/.test(i)?V[1]/2:typeof i=="number"?-V[1]/2+i:0;return ut("group",{ref:I,...P,children:ji("mesh",{position:[ce,me,0],scale:[V[0],V[1],1],children:[ut("planeGeometry",{}),ut("meshBasicMaterial",{map:Y,transparent:!0,opacity:y,side:He.DoubleSide,toneMapped:!1,depthWrite:!1})]})})}),rA=Ni(({size:t=1,height:e,curveSegments:r,bevelEnabled:n,bevelSize:o,bevelThickness:i,bevelSegments:a,bevelOffset:s,letterSpacing:l,lineHeight:c,smooth:u,font:f,...m},d)=>ut(Hx,{ref:d,fontSize:t*1.3,anchorX:"left",anchorY:"bottom",fontWeight:800,...m})),Gi=t=>{let e=Ns(js,t);return zn(()=>{let r=n=>{let o={},i={};return n.scene.traverse(a=>{a.name&&(o[a.name]=a),a.material?.name&&(i[a.material.name]=a.material)}),Object.assign(n,{nodes:o,materials:i})};return Array.isArray(e)?e.map(r):r(e)},[e])};Gi.preload=t=>Ns.preload(js,t);Gi.clear=t=>Ns.clear(js,t);Gi.setDecoderPath=()=>{};var nA=Ni(({src:t,...e},r)=>ut("primitive",{ref:r,object:Gi(t).scene.clone(),...e})),oA=()=>({current:null}),iA=()=>null,aA=()=>null,sA=({children:t})=>t||null,cA=(t,e,r)=>{let n=hh(i=>i.size),o=zn(()=>new He.WebGLRenderTarget(typeof t=="number"?t:n.width,typeof e=="number"?e:n.height,typeof t=="object"?t:r),[]);return mh(()=>()=>o.dispose(),[]),o},lA=()=>({}),uA=()=>null;export{ed as AccumulativeShadows,Fd as AdaptiveDpr,Bd as AdaptiveEvents,rd as Backdrop,kd as BakeShadows,of as Billboard,$m as Bounds,bm as Box,Ym as CameraShake,Hm as Capsule,uf as CatmullRomLine,Pi as Center,Sm as Circle,_i as Clone,tA as Cloud,eA as Clouds,Mm as Cone,Li as ContactShadows,sf as CubicBezierLine,_m as Cylinder,Id as Detailed,Bm as Dodecahedron,vf as Edges,zx as Environment,zm as Extrude,If as FirstPersonControls,Qm as Float,iA as GizmoHelper,aA as GizmoViewport,nA as Gltf,mf as GradientTexture,Ff as Grid,Zs as Html,kf as Hud,km as Icosahedron,xs as Instance,Rs as Instances,Du as KeyboardControls,Um as Lathe,ZP as Lightformer,Ut as Line,oc as Loader,Af as MapControls,cm as Merged,um as MeshDistortMaterial,ym as MeshReflectorMaterial,xm as MeshTransmissionMaterial,fm as MeshWobbleMaterial,Fm as Octahedron,Cf as OrbitControls,Tf as OrthographicCamera,xf as Outlines,Ud as PerformanceMonitor,Pf as PerspectiveCamera,Pm as Plane,Md as Point,Df as PointerLockControls,Td as Points,Lm as Polyhedron,Ld as Preload,Pu as PresentationControls,af as QuadraticBezierLine,td as RandomizedLight,cd as Reflector,Gm as Resize,Om as Ring,jm as RoundedBox,El as Scroll,Rl as ScrollControls,Dd as Segment,Cd as Segments,nd as Shadow,Vm as Shape,dd as Sky,wm as SoftShadows,yd as Sparkles,Tm as Sphere,ud as SpotLight,JP as Stage,hd as Stars,jf as Stats,Im as Tetrahedron,Hx as Text,rA as Text3D,Cm as Torus,Dm as TorusKnot,Sf as Trail,sA as TransformControls,Am as Tube,uh as View,uA as Wireframe,Ht as shaderMaterial,Gf as useAnimations,Km as useBounds,Js as useCursor,QP as useEnvironment,cA as useFBO,Gi as useGLTF,oA as useHelper,Iu as useKeyboardControls,lA as useMask,ko as useProgress,$o as useScroll,bi as useTexture,ds as useTrail};
