function B(){return B=Object.assign?Object.assign.bind():function(h){for(var u=1;u<arguments.length;u++){var a=arguments[u];for(var o in a)Object.prototype.hasOwnProperty.call(a,o)&&(h[o]=a[o])}return h},B.apply(this,arguments)}var T=function(u,a){return u.querySelector(a)},Tt=function(u,a){return u.querySelectorAll(a)},Xt=function(u){u===void 0&&(u={});var a={};return Object.keys(u).forEach(function(o){typeof u[o]<"u"&&(a[o]=u[o])}),a},Yt={alwaysActive:!1,activeOffset:50,shadowOffset:50,shadowScale:1,duration:300,rotate:!0,rotateTouch:!0,rotateXMax:15,rotateYMax:15,rotateXInvert:!1,rotateYInvert:!1,stretchX:0,stretchY:0,stretchZ:0,commonOrigin:!0,shadow:!0,highlight:!0};function Pt(h){h===void 0&&(h={});var u=h,a=u.el,o=u.eventsEl,rt=h,nt=rt.isComponent,q,m={__atropos__:!0,params:B({},Yt,{onEnter:null,onLeave:null,onRotate:null},Xt(h||{})),destroyed:!1,isActive:!1},e=m.params,x,X,H,R,_,v,c,Y,Q,U,y=[],J,it=function n(){J=requestAnimationFrame(function(){y.forEach(function(t){if(typeof t=="function")t();else{var r=t.element,i=t.prop,s=t.value;r.style[i]=s}}),y.splice(0,y.length),n()})};it();var M=function(t,r){y.push({element:t,prop:"transitionDuration",value:r})},w=function(t,r){y.push({element:t,prop:"transitionTimingFunction",value:r})},g=function(t,r){y.push({element:t,prop:"transform",value:r})},k=function(t,r){y.push({element:t,prop:"opacity",value:r})},st=function(t,r){y.push({element:t,prop:"transformOrigin",value:r})},b=function(t,r,i,s){return t.addEventListener(r,i,s)},$=function(t,r,i,s){return t.removeEventListener(r,i,s)},pt=function(){var t;v=T(a,".atropos-shadow"),v||(v=document.createElement("span"),v.classList.add("atropos-shadow"),t=!0),g(v,"translate3d(0,0,-"+e.shadowOffset+"px) scale("+e.shadowScale+")"),t&&x.appendChild(v)},ut=function(){var t;c=T(a,".atropos-highlight"),c||(c=document.createElement("span"),c.classList.add("atropos-highlight"),t=!0),g(c,"translate3d(0,0,0)"),t&&H.appendChild(c)},z=function(t){var r=t.rotateXPercentage,i=r===void 0?0:r,s=t.rotateYPercentage,p=s===void 0?0:s,f=t.duration,L=t.opacityOnly,A=t.easeOut,E=function(d){if(d.dataset.atroposOpacity&&typeof d.dataset.atroposOpacity=="string")return d.dataset.atroposOpacity.split(";").map(function(O){return parseFloat(O)})};Tt(q,"[data-atropos-offset], [data-atropos-opacity]").forEach(function(l){M(l,f),w(l,A?"ease-out":"");var d=E(l);if(i===0&&p===0)L||g(l,"translate3d(0, 0, 0)"),d&&k(l,d[0]);else{var O=parseFloat(l.dataset.atroposOffset)/100;if(!Number.isNaN(O)&&!L&&g(l,"translate3d("+-p*-O+"%, "+i*-O+"%, 0)"),d){var S=d[0],Z=d[1],j=Math.max(Math.abs(i),Math.abs(p));k(l,S+(Z-S)*j/100)}}})},N=function(t,r){var i=a!==o;if(R||(R=a.getBoundingClientRect()),i&&!_&&(_=o.getBoundingClientRect()),typeof t>"u"&&typeof r>"u"){var s=i?_:R;t=s.left+s.width/2,r=s.top+s.height/2}var p=0,f=0,L=R,A=L.top,E=L.left,l=L.width,d=L.height,O;if(i){var F=_,tt=F.top,et=F.left,vt=F.width,ht=F.height,mt=E-et,yt=A-tt,gt=l/2+mt,xt=d/2+yt,Mt=t-et,wt=r-tt;f=e.rotateYMax*(Mt-gt)/(vt-l/2)*-1,p=e.rotateXMax*(wt-xt)/(ht-d/2),O=t-E+"px "+(r-A)+"px"}else{var S=l/2,Z=d/2,j=t-E,dt=r-A;f=e.rotateYMax*(j-S)/(l/2)*-1,p=e.rotateXMax*(dt-Z)/(d/2)}p=Math.min(Math.max(-p,-e.rotateXMax),e.rotateXMax),e.rotateXInvert&&(p=-p),f=Math.min(Math.max(-f,-e.rotateYMax),e.rotateYMax),e.rotateYInvert&&(f=-f);var C=p/e.rotateXMax*100,D=f/e.rotateYMax*100,Ot=(i?D/100*e.stretchX:0)*(e.rotateYInvert?-1:1),bt=(i?C/100*e.stretchY:0)*(e.rotateXInvert?-1:1),$t=i?Math.max(Math.abs(C),Math.abs(D))/100*e.stretchZ:0;g(x,"translate3d("+Ot+"%, "+-bt+"%, "+-$t+"px) rotateX("+p+"deg) rotateY("+f+"deg)"),O&&e.commonOrigin&&st(x,O),c&&(M(c,e.duration+"ms"),w(c,"ease-out"),g(c,"translate3d("+-D*.25+"%, "+C*.25+"%, 0)"),k(c,Math.max(Math.abs(C),Math.abs(D))/100)),z({rotateXPercentage:C,rotateYPercentage:D,duration:e.duration+"ms",easeOut:!0}),typeof e.onRotate=="function"&&e.onRotate(p,f)},G=function(){y.push(function(){return a.classList.add("atropos-active")}),M(x,e.duration+"ms"),w(x,"ease-out"),g(X,"translate3d(0,0, "+e.activeOffset+"px)"),M(X,e.duration+"ms"),w(X,"ease-out"),v&&(M(v,e.duration+"ms"),w(v,"ease-out")),m.isActive=!0},I=function(t){if(Y=void 0,!(t.type==="pointerdown"&&t.pointerType==="mouse")&&!(t.type==="pointerenter"&&t.pointerType!=="mouse")){if(t.type==="pointerdown"&&t.preventDefault(),Q=t.clientX,U=t.clientY,e.alwaysActive){R=void 0,_=void 0;return}G(),typeof e.onEnter=="function"&&e.onEnter()}},K=function(t){Y===!1&&t.cancelable&&t.preventDefault()},V=function(t){if(!(!e.rotate||!m.isActive)){if(t.pointerType!=="mouse"){if(!e.rotateTouch)return;t.preventDefault()}var r=t.clientX,i=t.clientY,s=r-Q,p=i-U;if(typeof e.rotateTouch=="string"&&(s!==0||p!==0)&&typeof Y>"u"){if(s*s+p*p>=25){var f=Math.atan2(Math.abs(p),Math.abs(s))*180/Math.PI;Y=e.rotateTouch==="scroll-y"?f>45:90-f>45}Y===!1&&(a.classList.add("atropos-rotate-touch"),t.cancelable&&t.preventDefault())}t.pointerType!=="mouse"&&Y||N(r,i)}},P=function(t){if(R=void 0,_=void 0,!!m.isActive&&!(t&&t.type==="pointerup"&&t.pointerType==="mouse")&&!(t&&t.type==="pointerleave"&&t.pointerType!=="mouse")){if(typeof e.rotateTouch=="string"&&Y&&a.classList.remove("atropos-rotate-touch"),e.alwaysActive){N(),typeof e.onRotate=="function"&&e.onRotate(0,0),typeof e.onLeave=="function"&&e.onLeave();return}y.push(function(){return a.classList.remove("atropos-active")}),M(X,e.duration+"ms"),w(X,""),g(X,"translate3d(0,0, 0px)"),v&&(M(v,e.duration+"ms"),w(v,"")),c&&(M(c,e.duration+"ms"),w(c,""),g(c,"translate3d(0, 0, 0)"),k(c,0)),M(x,e.duration+"ms"),w(x,""),g(x,"translate3d(0,0,0) rotateX(0deg) rotateY(0deg)"),z({duration:e.duration+"ms"}),m.isActive=!1,typeof e.onRotate=="function"&&e.onRotate(0,0),typeof e.onLeave=="function"&&e.onLeave()}},W=function(t){var r=t.target;!o.contains(r)&&r!==o&&m.isActive&&P()},ct=function(){typeof a=="string"&&(a=T(document,a)),a&&(a.__atropos__||(typeof o<"u"?typeof o=="string"&&(o=T(document,o)):o=a,q=nt?a.parentNode.host:a,Object.assign(m,{el:a}),x=T(a,".atropos-rotate"),X=T(a,".atropos-scale"),H=T(a,".atropos-inner"),a.__atropos__=m))},ft=function(){ct(),!(!a||!o)&&(e.shadow&&pt(),e.highlight&&ut(),e.rotateTouch&&(typeof e.rotateTouch=="string"?a.classList.add("atropos-rotate-touch-"+e.rotateTouch):a.classList.add("atropos-rotate-touch")),T(q,"[data-atropos-opacity]")&&z({opacityOnly:!0}),b(document,"click",W),b(o,"pointerdown",I),b(o,"pointerenter",I),b(o,"pointermove",V),b(o,"touchmove",K),b(o,"pointerleave",P),b(o,"pointerup",P),b(o,"lostpointercapture",P),e.alwaysActive&&(G(),N()))},lt=function(){m.destroyed=!0,cancelAnimationFrame(J),$(document,"click",W),$(o,"pointerdown",I),$(o,"pointerenter",I),$(o,"pointermove",V),$(o,"touchmove",K),$(o,"pointerleave",P),$(o,"pointerup",P),$(o,"lostpointercapture",P),delete a.__atropos__};return m.destroy=lt,ft(),m}var at=`/**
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
`;var ot=document.createElement("style");ot.textContent=at;document.head.prepend(ot);export{Pt as Atropos,Pt as default,Yt as defaults};
