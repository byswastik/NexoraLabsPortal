import D,{useEffect as ut,useRef as ft}from"react";function et(){return et=Object.assign?Object.assign.bind():function(o){for(var n=1;n<arguments.length;n++){var a=arguments[n];for(var r in a)Object.prototype.hasOwnProperty.call(a,r)&&(o[r]=a[r])}return o},et.apply(this,arguments)}var T=function(n,a){return n.querySelector(a)},Rt=function(n,a){return n.querySelectorAll(a)},Lt=function(n){n===void 0&&(n={});var a={};return Object.keys(n).forEach(function(r){typeof n[r]<"u"&&(a[r]=n[r])}),a},Tt={alwaysActive:!1,activeOffset:50,shadowOffset:50,shadowScale:1,duration:300,rotate:!0,rotateTouch:!0,rotateXMax:15,rotateYMax:15,rotateXInvert:!1,rotateYInvert:!1,stretchX:0,stretchY:0,stretchZ:0,commonOrigin:!0,shadow:!0,highlight:!0};function ct(o){o===void 0&&(o={});var n=o,a=n.el,r=n.eventsEl,P=o,X=P.isComponent,I,v={__atropos__:!0,params:et({},Tt,{onEnter:null,onLeave:null,onRotate:null},Lt(o||{})),destroyed:!1,isActive:!1},e=v.params,w,b,S,Y,E,h,u,C,p,q,d=[],z,U=function s(){z=requestAnimationFrame(function(){d.forEach(function(t){if(typeof t=="function")t();else{var i=t.element,c=t.prop,f=t.value;i.style[c]=f}}),d.splice(0,d.length),s()})};U();var O=function(t,i){d.push({element:t,prop:"transitionDuration",value:i})},M=function(t,i){d.push({element:t,prop:"transitionTimingFunction",value:i})},x=function(t,i){d.push({element:t,prop:"transform",value:i})},$=function(t,i){d.push({element:t,prop:"opacity",value:i})},J=function(t,i){d.push({element:t,prop:"transformOrigin",value:i})},R=function(t,i,c,f){return t.addEventListener(i,c,f)},L=function(t,i,c,f){return t.removeEventListener(i,c,f)},vt=function(){var t;h=T(a,".atropos-shadow"),h||(h=document.createElement("span"),h.classList.add("atropos-shadow"),t=!0),x(h,"translate3d(0,0,-"+e.shadowOffset+"px) scale("+e.shadowScale+")"),t&&w.appendChild(h)},ht=function(){var t;u=T(a,".atropos-highlight"),u||(u=document.createElement("span"),u.classList.add("atropos-highlight"),t=!0),x(u,"translate3d(0,0,0)"),t&&S.appendChild(u)},W=function(t){var i=t.rotateXPercentage,c=i===void 0?0:i,f=t.rotateYPercentage,l=f===void 0?0:f,m=t.duration,A=t.opacityOnly,j=t.easeOut,k=function(y){if(y.dataset.atroposOpacity&&typeof y.dataset.atroposOpacity=="string")return y.dataset.atroposOpacity.split(";").map(function(N){return parseFloat(N)})};Rt(I,"[data-atropos-offset], [data-atropos-opacity]").forEach(function(g){O(g,m),M(g,j?"ease-out":"");var y=k(g);if(c===0&&l===0)A||x(g,"translate3d(0, 0, 0)"),y&&$(g,y[0]);else{var N=parseFloat(g.dataset.atroposOffset)/100;if(!Number.isNaN(N)&&!A&&x(g,"translate3d("+-l*-N+"%, "+c*-N+"%, 0)"),y){var B=y[0],V=y[1],tt=Math.max(Math.abs(c),Math.abs(l));$(g,B+(V-B)*tt/100)}}})},G=function(t,i){var c=a!==r;if(Y||(Y=a.getBoundingClientRect()),c&&!E&&(E=r.getBoundingClientRect()),typeof t>"u"&&typeof i>"u"){var f=c?E:Y;t=f.left+f.width/2,i=f.top+f.height/2}var l=0,m=0,A=Y,j=A.top,k=A.left,g=A.width,y=A.height,N;if(c){var H=E,it=H.top,st=H.left,wt=H.width,Ot=H.height,Mt=k-st,Ct=j-it,bt=g/2+Mt,Et=y/2+Ct,$t=t-st,Nt=i-it;m=e.rotateYMax*($t-bt)/(wt-g/2)*-1,l=e.rotateXMax*(Nt-Et)/(Ot-y/2),N=t-k+"px "+(i-j)+"px"}else{var B=g/2,V=y/2,tt=t-k,xt=i-j;m=e.rotateYMax*(tt-B)/(g/2)*-1,l=e.rotateXMax*(xt-V)/(y/2)}l=Math.min(Math.max(-l,-e.rotateXMax),e.rotateXMax),e.rotateXInvert&&(l=-l),m=Math.min(Math.max(-m,-e.rotateYMax),e.rotateYMax),e.rotateYInvert&&(m=-m);var F=l/e.rotateXMax*100,K=m/e.rotateYMax*100,Pt=(c?K/100*e.stretchX:0)*(e.rotateYInvert?-1:1),Xt=(c?F/100*e.stretchY:0)*(e.rotateXInvert?-1:1),Yt=c?Math.max(Math.abs(F),Math.abs(K))/100*e.stretchZ:0;x(w,"translate3d("+Pt+"%, "+-Xt+"%, "+-Yt+"px) rotateX("+l+"deg) rotateY("+m+"deg)"),N&&e.commonOrigin&&J(w,N),u&&(O(u,e.duration+"ms"),M(u,"ease-out"),x(u,"translate3d("+-K*.25+"%, "+F*.25+"%, 0)"),$(u,Math.max(Math.abs(F),Math.abs(K))/100)),W({rotateXPercentage:F,rotateYPercentage:K,duration:e.duration+"ms",easeOut:!0}),typeof e.onRotate=="function"&&e.onRotate(l,m)},at=function(){d.push(function(){return a.classList.add("atropos-active")}),O(w,e.duration+"ms"),M(w,"ease-out"),x(b,"translate3d(0,0, "+e.activeOffset+"px)"),O(b,e.duration+"ms"),M(b,"ease-out"),h&&(O(h,e.duration+"ms"),M(h,"ease-out")),v.isActive=!0},Z=function(t){if(C=void 0,!(t.type==="pointerdown"&&t.pointerType==="mouse")&&!(t.type==="pointerenter"&&t.pointerType!=="mouse")){if(t.type==="pointerdown"&&t.preventDefault(),p=t.clientX,q=t.clientY,e.alwaysActive){Y=void 0,E=void 0;return}at(),typeof e.onEnter=="function"&&e.onEnter()}},rt=function(t){C===!1&&t.cancelable&&t.preventDefault()},ot=function(t){if(!(!e.rotate||!v.isActive)){if(t.pointerType!=="mouse"){if(!e.rotateTouch)return;t.preventDefault()}var i=t.clientX,c=t.clientY,f=i-p,l=c-q;if(typeof e.rotateTouch=="string"&&(f!==0||l!==0)&&typeof C>"u"){if(f*f+l*l>=25){var m=Math.atan2(Math.abs(l),Math.abs(f))*180/Math.PI;C=e.rotateTouch==="scroll-y"?m>45:90-m>45}C===!1&&(a.classList.add("atropos-rotate-touch"),t.cancelable&&t.preventDefault())}t.pointerType!=="mouse"&&C||G(i,c)}},_=function(t){if(Y=void 0,E=void 0,!!v.isActive&&!(t&&t.type==="pointerup"&&t.pointerType==="mouse")&&!(t&&t.type==="pointerleave"&&t.pointerType!=="mouse")){if(typeof e.rotateTouch=="string"&&C&&a.classList.remove("atropos-rotate-touch"),e.alwaysActive){G(),typeof e.onRotate=="function"&&e.onRotate(0,0),typeof e.onLeave=="function"&&e.onLeave();return}d.push(function(){return a.classList.remove("atropos-active")}),O(b,e.duration+"ms"),M(b,""),x(b,"translate3d(0,0, 0px)"),h&&(O(h,e.duration+"ms"),M(h,"")),u&&(O(u,e.duration+"ms"),M(u,""),x(u,"translate3d(0, 0, 0)"),$(u,0)),O(w,e.duration+"ms"),M(w,""),x(w,"translate3d(0,0,0) rotateX(0deg) rotateY(0deg)"),W({duration:e.duration+"ms"}),v.isActive=!1,typeof e.onRotate=="function"&&e.onRotate(0,0),typeof e.onLeave=="function"&&e.onLeave()}},nt=function(t){var i=t.target;!r.contains(i)&&i!==r&&v.isActive&&_()},mt=function(){typeof a=="string"&&(a=T(document,a)),a&&(a.__atropos__||(typeof r<"u"?typeof r=="string"&&(r=T(document,r)):r=a,I=X?a.parentNode.host:a,Object.assign(v,{el:a}),w=T(a,".atropos-rotate"),b=T(a,".atropos-scale"),S=T(a,".atropos-inner"),a.__atropos__=v))},gt=function(){mt(),!(!a||!r)&&(e.shadow&&vt(),e.highlight&&ht(),e.rotateTouch&&(typeof e.rotateTouch=="string"?a.classList.add("atropos-rotate-touch-"+e.rotateTouch):a.classList.add("atropos-rotate-touch")),T(I,"[data-atropos-opacity]")&&W({opacityOnly:!0}),R(document,"click",nt),R(r,"pointerdown",Z),R(r,"pointerenter",Z),R(r,"pointermove",ot),R(r,"touchmove",rt),R(r,"pointerleave",_),R(r,"pointerup",_),R(r,"lostpointercapture",_),e.alwaysActive&&(at(),G()))},yt=function(){v.destroyed=!0,cancelAnimationFrame(z),L(document,"click",nt),L(r,"pointerdown",Z),L(r,"pointerenter",Z),L(r,"pointermove",ot),L(r,"touchmove",rt),L(r,"pointerleave",_),L(r,"pointerup",_),L(r,"lostpointercapture",_),delete a.__atropos__};return v.destroy=yt,gt(),v}var _t=["component","children","rootChildren","scaleChildren","rotateChildren","className","scaleClassName","rotateClassName","innerClassName"];function Q(){return Q=Object.assign?Object.assign.bind():function(o){for(var n=1;n<arguments.length;n++){var a=arguments[n];for(var r in a)Object.prototype.hasOwnProperty.call(a,r)&&(o[r]=a[r])}return o},Q.apply(this,arguments)}function At(o,n){if(o==null)return{};var a={},r=Object.keys(o),P,X;for(X=0;X<r.length;X++)P=r[X],!(n.indexOf(P)>=0)&&(a[P]=o[P]);return a}var lt=["eventsEl","alwaysActive","activeOffset","shadowOffset","shadowScale","duration","rotate","rotateTouch","rotateXMax","rotateYMax","rotateXInvert","rotateYInvert","stretchX","stretchY","stretchZ","commonOrigin","shadow","highlight","onEnter","onLeave","onRotate"],Dt=function(n){var a={};return Object.keys(n).forEach(function(r){lt.includes(r)||(a[r]=n[r])}),a},It=function(n){var a={};return Object.keys(n).forEach(function(r){lt.includes(r)&&(a[r]=n[r])}),a};function St(o){var n=o.component,a=n===void 0?"div":n,r=o.children,P=o.rootChildren,X=o.scaleChildren,I=o.rotateChildren,v=o.className,e=v===void 0?"":v,w=o.scaleClassName,b=w===void 0?"":w,S=o.rotateClassName,Y=S===void 0?"":S,E=o.innerClassName,h=E===void 0?"":E,u=At(o,_t),C=ft(null),p=ft(null),q=a,d=function(){for(var M=arguments.length,x=new Array(M),$=0;$<M;$++)x[$]=arguments[$];return x.filter(function(J){return!!J}).join(" ")},z=function(){p.current=ct(Q({el:C.current},It(o)))},U=function(){p.current&&(p.current.destroy(),p.current=null)};return ut(function(){return C.current&&z(),function(){U()}},[]),ut(function(){return p.current&&(p.current.params.onEnter=o.onEnter,p.current.params.onLeave=o.onLeave,p.current.params.onRotate=o.onRotate),function(){p.current&&(p.current.params.onEnter=null,p.current.params.onLeave=null,p.current.params.onRotate=null)}}),D.createElement(q,Q({className:d("atropos",e)},Dt(u),{ref:C}),D.createElement("span",{className:d("atropos-scale",b)},D.createElement("span",{className:d("atropos-rotate",Y)},D.createElement("span",{className:d("atropos-inner",h)},r,(o.highlight||typeof o.highlight>"u")&&D.createElement("span",{className:"atropos-highlight"})),I,(o.shadow||typeof o.shadow>"u")&&D.createElement("span",{className:"atropos-shadow"})),X),P)}var jt=St;var pt=`/**
 * Atropos 2.0.2
 * Touch-friendly 3D parallax hover effects
 * https://atroposjs.com
 *
 * Copyright 2021-2023 
 *
 * Released under the MIT License
 *
 * Released on: July 4, 2023
 */

.atropos {
  position: relative;
  display: block;
  perspective: 1200px;
  transform: translate3d(0, 0, 0);
}
.atropos-rotate-touch,
.atropos-rotate-scroll-x,
.atropos-rotate-scroll-y {
  -webkit-tap-highlight-color: rgba(0, 0, 0, 0);
  -webkit-touch-callout: none;
  -webkit-user-select: none;
     -moz-user-select: none;
          user-select: none;
}
.atropos-rotate-touch-scroll-y {
  touch-action: pan-y;
}
.atropos-rotate-touch-scroll-x {
  touch-action: pan-x;
}
.atropos-rotate-touch {
  touch-action: none;
}
.atropos-scale,
.atropos-rotate {
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition-property: transform;
  display: block;
}
.atropos-shadow,
.atropos-highlight {
  position: absolute;
  pointer-events: none;
  transition-property: transform, opacity;
  display: block;
  opacity: 0;
}
.atropos-shadow {
  z-index: -1;
  background: #000;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  filter: blur(30px);
}
.atropos-highlight {
  left: -50%;
  top: -50%;
  width: 200%;
  height: 200%;
  background-image: radial-gradient(circle at 50%, rgba(255, 255, 255, 0.25), transparent 50%);
  z-index: 0;
}
.atropos-rotate {
  position: relative;
}
.atropos-inner {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  transform-style: preserve-3d;
  transform: translate3d(0, 0, 0);
  display: block;
}
.atropos-active {
  z-index: 1;
}
.atropos-active .atropos-shadow {
  opacity: 1 !important;
}
[data-atropos-offset],
::slotted([data-atropos-offset]) {
  transition-property: transform;
}
[data-atropos-opacity] {
  transition-property: opacity;
}
[data-atropos-offset][data-atropos-opacity],
::slotted([data-atropos-offset][data-atropos-opacity]) {
  transition-property: transform, opacity;
}
`;var dt=document.createElement("style");dt.textContent=pt;document.head.prepend(dt);export{St as Atropos,jt as default};
