import*as a from"react";import{createPortal as D}from"react-dom";var F=function(){return F=Object.assign||function(n){for(var t,e=1,i=arguments.length;e<i;e++)for(var r in t=arguments[e])Object.prototype.hasOwnProperty.call(t,r)&&(n[r]=t[r]);return n},F.apply(this,arguments)};var N=function(n,t,e,i,r){return(n-t)*(r-i)/(e-t)+i},_=function(n,t){var e=n+t;return e>360?e-360:e},T=function(){return Math.random()>.5},k=function(n,t){return t===void 0&&(t=2),Math.round(n*Math.pow(10,t))/Math.pow(10,t)},A=[0,0,1],P=[[1,1,0],[1,0,1],[0,1,1],[1,0,0],[0,1,0],A],G=function(n,t,e,i,r,f){var M=Math.round(600*Math.random()+200),y=Math.round(Math.random()*(P.length-1)),m=e-Math.round(1e3*Math.random()),d=Math.random()<.1,h=(function(b){return!P[b].every((function(j,E){return j===A[E]}))&&T()})(y),g=d?k(.25*Math.random(),2):0,x=-1*g,C=g,w=k(Math.abs(N(Math.abs(_(t.degree,90)-180),0,180,-1,1)),4),o=k(.5*Math.random(),4),s=k(Math.random()*i*(T()?1:-1),4),v=k(Math.max(N(Math.abs(t.degree-180),0,180,i,-i),0),4),p="confetti-particle-".concat(f);return{className:p,style:`
      .`.concat(n," .").concat(p,` {
        animation: x-axis-`).concat(f," ").concat(m,"ms forwards cubic-bezier(").concat(g,", ").concat(x,", ").concat(C,", ").concat(w,`);
      }
      .`).concat(n," .").concat(p,` > div {
        width: `).concat(h?r:Math.round(4*Math.random())+r/2,`px;
        height: `).concat(h?r:Math.round(2*Math.random())+r,`px;
        animation: y-axis `).concat(m,"ms forwards cubic-bezier(").concat(o,", ").concat(s,", ").concat(.5,", ").concat(v,`);
      }
      .`).concat(n," .").concat(p,` > div::after {
        background-color: `).concat(t.color,`;
        animation: rotation-`).concat(y," ").concat(M,`ms infinite linear;
        `).concat(h?"border-radius: 50%;":"",`
      }
    `)}},J=function(n){var t=n.particles,e=n.duration,i=n.height,r=n.width,f=n.force,M=n.particleSize,y=Math.random().toString(36).substring(2,8),m="confetti-".concat(y,"-container"),d="confetti-".concat(y,"-screen"),h=`
    .`.concat(m,` {
      width: 0;
      height: 0;
      position: relative;
    }
    .`).concat(d,` {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      overflow: hidden;
      pointer-events: none;
    }
    .`).concat(d,` [class*="confetti-particle"] > div {
      position: absolute;
      left: 0;
      top: 0;
    }
    .`).concat(d,` [class*="confetti-particle"] > div::after {
      content: '';
      display: block;
      width: 100%;
      height: 100%;
    }
  `),g=P.map((function(o,s){return`
    @keyframes rotation-`.concat(s,` {
      50% {
        transform: rotate3d(`).concat(o.map((function(v){return v/2})).join(),`, 180deg);
      }
      100% {
        transform: rotate3d(`).concat(o.join(),`, 360deg);
      }
    }
  `)})).join(`
`),x=(function(o,s,v){var p=typeof s=="string"?s:"".concat(s,"px"),b=o.map((function(j,E){var S=N(Math.abs(_(j,90)-180),0,180,-v/2,v/2);return`
      @keyframes x-axis-`.concat(E,` {
        to {
          transform: translateX(`).concat(S,`px);
        }
      }
    `)})).join(`
`);return`
    @keyframes y-axis {
      to {
        transform: translateY(`.concat(p,`);
      }
    }
    `).concat(b,`
  `)})(t.map((function(o){return o.degree})),i,r),C=t.map((function(o,s){return G(d,o,e,f,M,s)})),w=`
    `.concat(h,`
    `).concat(g,`
    `).concat(x,`
    `).concat(C.map((function(o){return o.style})).join(`
`),`
  `);return{containerClass:m,screenClass:d,particleClasses:C.map((function(o){return o.className})),styles:w}},K=["#FFC700","#FF0000","#2E3191","#41BBC7"],Q=function(n,t){var e,i=360/n;return(e=n,Array.from({length:e},(function(r,f){return f}))).map((function(r){return{color:t[r%t.length],degree:i*r}}))},U=function(n){var t,e=n.particleCount,i=e===void 0?100:e,r=n.duration,f=r===void 0?2200:r,M=n.colors,y=M===void 0?K:M,m=n.particleSize,d=m===void 0?12:m,h=n.force,g=h===void 0?.5:h,x=n.height,C=x===void 0?"120vh":x,w=n.width,o=w===void 0?1e3:w,s=n.portal,v=s===void 0||s,p=n.zIndex,b=n.onComplete,j=(function(c,l){var z={};for(var u in c)Object.prototype.hasOwnProperty.call(c,u)&&l.indexOf(u)<0&&(z[u]=c[u]);if(c!=null&&typeof Object.getOwnPropertySymbols=="function"){var O=0;for(u=Object.getOwnPropertySymbols(c);O<u.length;O++)l.indexOf(u[O])<0&&Object.prototype.propertyIsEnumerable.call(c,u[O])&&(z[u[O]]=c[u[O]])}return z})(n,["particleCount","duration","colors","particleSize","force","height","width","portal","zIndex","onComplete"]),E=a.useState(),S=E[0],H=E[1],B=Q(i,y),I=(function(c){var l=J(c);return{containerClass:l.containerClass,screenClass:l.screenClass,particleClasses:l.particleClasses,styles:l.styles}})({particles:B,duration:f,height:C,width:o,force:g,particleSize:d}),L=I.containerClass,R=I.screenClass,X=I.particleClasses,Y=I.styles,q=a.useCallback((function(c){if(c){var l=c.getBoundingClientRect(),z=l.top,u=l.left;H({top:z,left:u})}}),[]);return a.useEffect((function(){if(typeof b=="function"){var c=setTimeout(b,f);return function(){return clearTimeout(c)}}}),[f,b]),a.createElement("div",F({ref:q,className:L},j),a.createElement("style",{dangerouslySetInnerHTML:{__html:Y}}),S&&a.createElement(a.Fragment,null,(t=a.createElement("div",F({"data-slot":"confetti-explosion-screen",className:R},p?{style:{zIndex:p}}:null),a.createElement("div",{style:{position:"absolute",top:S.top,left:S.left}},B.map((function(c,l){return a.createElement("div",{className:X[l],key:c.degree},a.createElement("div",null))})))),v?D(t,document.body):t)))},V=function(n){return typeof window>"u"||window.location===void 0?null:a.createElement(U,F({},n))};export{V as ConfettiExplosion,V as default};
