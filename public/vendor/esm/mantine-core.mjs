var xt=function(){return xt=Object.assign||function(t){for(var r,o=1,n=arguments.length;o<n;o++){r=arguments[o];for(var i in r)Object.prototype.hasOwnProperty.call(r,i)&&(t[i]=r[i])}return t},xt.apply(this,arguments)};function Js(e,t){var r={};for(var o in e)Object.prototype.hasOwnProperty.call(e,o)&&t.indexOf(o)<0&&(r[o]=e[o]);if(e!=null&&typeof Object.getOwnPropertySymbols=="function")for(var n=0,o=Object.getOwnPropertySymbols(e);n<o.length;n++)t.indexOf(o[n])<0&&Object.prototype.propertyIsEnumerable.call(e,o[n])&&(r[o[n]]=e[o[n]]);return r}function ph(e,t,r){if(r||arguments.length===2)for(var o=0,n=t.length,i;o<n;o++)(i||!(o in t))&&(i||(i=Array.prototype.slice.call(t,0,o)),i[o]=t[o]);return e.concat(i||Array.prototype.slice.call(t))}import*as ol from"react";import*as lt from"react";var _o="right-scroll-bar-position",So="width-before-scroll-bar",xm="with-scroll-bars-hidden",wm="--removed-body-scroll-bar-size";function Qs(e,t){return typeof e=="function"?e(t):e&&(e.current=t),e}import{useState as Jw}from"react";function uh(e,t){var r=Jw(function(){return{value:e,callback:t,facade:{get current(){return r.value},set current(o){var n=r.value;n!==o&&(r.value=o,r.callback(o,n))}}}})[0];return r.callback=t,r.facade}import*as el from"react";var Qw=typeof window<"u"?el.useLayoutEffect:el.useEffect,fh=new WeakMap;function _m(e,t){var r=uh(t||null,function(o){return e.forEach(function(n){return Qs(n,o)})});return Qw(function(){var o=fh.get(r);if(o){var n=new Set(o),i=new Set(e),a=r.current;n.forEach(function(s){i.has(s)||Qs(s,null)}),i.forEach(function(s){n.has(s)||Qs(s,a)})}fh.set(r,e)},[e]),r}function e1(e){return e}function t1(e,t){t===void 0&&(t=e1);var r=[],o=!1,n={read:function(){if(o)throw new Error("Sidecar: could not `read` from an `assigned` medium. `read` could be used only with `useMedium`.");return r.length?r[r.length-1]:e},useMedium:function(i){var a=t(i,o);return r.push(a),function(){r=r.filter(function(s){return s!==a})}},assignSyncMedium:function(i){for(o=!0;r.length;){var a=r;r=[],a.forEach(i)}r={push:function(s){return i(s)},filter:function(){return r}}},assignMedium:function(i){o=!0;var a=[];if(r.length){var s=r;r=[],s.forEach(i),a=r}var l=function(){var m=a;a=[],m.forEach(i)},c=function(){return Promise.resolve().then(l)};c(),r={push:function(m){a.push(m),c()},filter:function(m){return a=a.filter(m),r}}}};return n}function Sm(e){e===void 0&&(e={});var t=t1(null);return t.options=xt({async:!0,ssr:!1},e),t}import*as hh from"react";var vh=function(e){var t=e.sideCar,r=Js(e,["sideCar"]);if(!t)throw new Error("Sidecar: please provide `sideCar` property to import the right car");var o=t.read();if(!o)throw new Error("Sidecar medium not found");return hh.createElement(o,xt({},r))};vh.isSideCarExport=!0;function Cm(e,t){return e.useMedium(t),vh}var tl=Sm();var km=function(){},Ti=lt.forwardRef(function(e,t){var r=lt.useRef(null),o=lt.useState({onScrollCapture:km,onWheelCapture:km,onTouchMoveCapture:km}),n=o[0],i=o[1],a=e.forwardProps,s=e.children,l=e.className,c=e.removeScrollBar,m=e.enabled,d=e.shards,p=e.sideCar,u=e.noRelative,f=e.noIsolation,h=e.inert,v=e.allowPinchZoom,b=e.as,x=b===void 0?"div":b,y=e.gapMode,w=Js(e,["forwardProps","children","className","removeScrollBar","enabled","shards","sideCar","noRelative","noIsolation","inert","allowPinchZoom","as","gapMode"]),C=p,k=_m([r,t]),R=xt(xt({},w),n);return lt.createElement(lt.Fragment,null,m&&lt.createElement(C,{sideCar:tl,removeScrollBar:c,shards:d,noRelative:u,noIsolation:f,inert:h,setCallbacks:i,allowPinchZoom:!!v,lockRef:r,gapMode:y}),a?lt.cloneElement(lt.Children.only(s),xt(xt({},R),{ref:k})):lt.createElement(x,xt({},R,{className:l,ref:k}),s))});Ti.defaultProps={enabled:!0,removeScrollBar:!0,inert:!1};Ti.classNames={fullWidth:So,zeroRight:_o};import*as Ve from"react";import*as mn from"react";import*as yh from"react";var gh;var bh=function(){if(gh)return gh;if(typeof __webpack_nonce__<"u")return __webpack_nonce__};function r1(){if(!document)return null;var e=document.createElement("style");e.type="text/css";var t=bh();return t&&e.setAttribute("nonce",t),e}function o1(e,t){e.styleSheet?e.styleSheet.cssText=t:e.appendChild(document.createTextNode(t))}function n1(e){var t=document.head||document.getElementsByTagName("head")[0];t.appendChild(e)}var Pm=function(){var e=0,t=null;return{add:function(r){e==0&&(t=r1())&&(o1(t,r),n1(t)),e++},remove:function(){e--,!e&&t&&(t.parentNode&&t.parentNode.removeChild(t),t=null)}}};var Rm=function(){var e=Pm();return function(t,r){yh.useEffect(function(){return e.add(t),function(){e.remove()}},[t&&r])}};var Ni=function(){var e=Rm(),t=function(r){var o=r.styles,n=r.dynamic;return e(o,n),null};return t};var i1={left:0,top:0,right:0,gap:0},zm=function(e){return parseInt(e||"",10)||0},a1=function(e){var t=window.getComputedStyle(document.body),r=t[e==="padding"?"paddingLeft":"marginLeft"],o=t[e==="padding"?"paddingTop":"marginTop"],n=t[e==="padding"?"paddingRight":"marginRight"];return[zm(r),zm(o),zm(n)]},Tm=function(e){if(e===void 0&&(e="margin"),typeof window>"u")return i1;var t=a1(e),r=document.documentElement.clientWidth,o=window.innerWidth;return{left:t[0],top:t[1],right:t[2],gap:Math.max(0,o-r+t[2]-t[0])}};var s1=Ni(),cn="data-scroll-locked",l1=function(e,t,r,o){var n=e.left,i=e.top,a=e.right,s=e.gap;return r===void 0&&(r="margin"),`
  .`.concat(xm,` {
   overflow: hidden `).concat(o,`;
   padding-right: `).concat(s,"px ").concat(o,`;
  }
  body[`).concat(cn,`] {
    overflow: hidden `).concat(o,`;
    overscroll-behavior: contain;
    `).concat([t&&"position: relative ".concat(o,";"),r==="margin"&&`
    padding-left: `.concat(n,`px;
    padding-top: `).concat(i,`px;
    padding-right: `).concat(a,`px;
    margin-left:0;
    margin-top:0;
    margin-right: `).concat(s,"px ").concat(o,`;
    `),r==="padding"&&"padding-right: ".concat(s,"px ").concat(o,";")].filter(Boolean).join(""),`
  }
  
  .`).concat(_o,` {
    right: `).concat(s,"px ").concat(o,`;
  }
  
  .`).concat(So,` {
    margin-right: `).concat(s,"px ").concat(o,`;
  }
  
  .`).concat(_o," .").concat(_o,` {
    right: 0 `).concat(o,`;
  }
  
  .`).concat(So," .").concat(So,` {
    margin-right: 0 `).concat(o,`;
  }
  
  body[`).concat(cn,`] {
    `).concat(wm,": ").concat(s,`px;
  }
`)},xh=function(){var e=parseInt(document.body.getAttribute(cn)||"0",10);return isFinite(e)?e:0},c1=function(){mn.useEffect(function(){return document.body.setAttribute(cn,(xh()+1).toString()),function(){var e=xh()-1;e<=0?document.body.removeAttribute(cn):document.body.setAttribute(cn,e.toString())}},[])},Nm=function(e){var t=e.noRelative,r=e.noImportant,o=e.gapMode,n=o===void 0?"margin":o;c1();var i=mn.useMemo(function(){return Tm(n)},[n]);return mn.createElement(s1,{styles:l1(i,!t,n,r?"":"!important")})};var Im=!1;if(typeof window<"u")try{Ii=Object.defineProperty({},"passive",{get:function(){return Im=!0,!0}}),window.addEventListener("test",Ii,Ii),window.removeEventListener("test",Ii,Ii)}catch{Im=!1}var Ii,Co=Im?{passive:!1}:!1;var m1=function(e){return e.tagName==="TEXTAREA"},wh=function(e,t){if(!(e instanceof Element))return!1;var r=window.getComputedStyle(e);return r[t]!=="hidden"&&!(r.overflowY===r.overflowX&&!m1(e)&&r[t]==="visible")},d1=function(e){return wh(e,"overflowY")},p1=function(e){return wh(e,"overflowX")},Em=function(e,t){var r=t.ownerDocument,o=t;do{typeof ShadowRoot<"u"&&o instanceof ShadowRoot&&(o=o.host);var n=_h(e,o);if(n){var i=Sh(e,o),a=i[1],s=i[2];if(a>s)return!0}o=o.parentNode}while(o&&o!==r.body);return!1},u1=function(e){var t=e.scrollTop,r=e.scrollHeight,o=e.clientHeight;return[t,r,o]},f1=function(e){var t=e.scrollLeft,r=e.scrollWidth,o=e.clientWidth;return[t,r,o]},_h=function(e,t){return e==="v"?d1(t):p1(t)},Sh=function(e,t){return e==="v"?u1(t):f1(t)},h1=function(e,t){return e==="h"&&t==="rtl"?-1:1},Ch=function(e,t,r,o,n){var i=h1(e,window.getComputedStyle(t).direction),a=i*o,s=r.target,l=t.contains(s),c=!1,m=a>0,d=0,p=0;do{if(!s)break;var u=Sh(e,s),f=u[0],h=u[1],v=u[2],b=h-v-i*f;(f||b)&&_h(e,s)&&(d+=b,p+=f);var x=s.parentNode;s=x&&x.nodeType===Node.DOCUMENT_FRAGMENT_NODE?x.host:x}while(!l&&s!==document.body||l&&(t.contains(s)||t===s));return(m&&(n&&Math.abs(d)<1||!n&&a>d)||!m&&(n&&Math.abs(p)<1||!n&&-a>p))&&(c=!0),c};var rl=function(e){return"changedTouches"in e?[e.changedTouches[0].clientX,e.changedTouches[0].clientY]:[0,0]},kh=function(e){return[e.deltaX,e.deltaY]},Ph=function(e){return e&&"current"in e?e.current:e},v1=function(e,t){return e[0]===t[0]&&e[1]===t[1]},g1=function(e){return`
  .block-interactivity-`.concat(e,` {pointer-events: none;}
  .allow-interactivity-`).concat(e,` {pointer-events: all;}
`)},b1=0,dn=[];function Rh(e){var t=Ve.useRef([]),r=Ve.useRef([0,0]),o=Ve.useRef(),n=Ve.useState(b1++)[0],i=Ve.useState(Ni)[0],a=Ve.useRef(e);Ve.useEffect(function(){a.current=e},[e]),Ve.useEffect(function(){if(e.inert){document.body.classList.add("block-interactivity-".concat(n));var h=ph([e.lockRef.current],(e.shards||[]).map(Ph),!0).filter(Boolean);return h.forEach(function(v){return v.classList.add("allow-interactivity-".concat(n))}),function(){document.body.classList.remove("block-interactivity-".concat(n)),h.forEach(function(v){return v.classList.remove("allow-interactivity-".concat(n))})}}},[e.inert,e.lockRef.current,e.shards]);var s=Ve.useCallback(function(h,v){if("touches"in h&&h.touches.length===2||h.type==="wheel"&&h.ctrlKey)return!a.current.allowPinchZoom;var b=rl(h),x=r.current,y="deltaX"in h?h.deltaX:x[0]-b[0],w="deltaY"in h?h.deltaY:x[1]-b[1],C,k=h.target,R=Math.abs(y)>Math.abs(w)?"h":"v";if("touches"in h&&R==="h"&&k.type==="range")return!1;var P=window.getSelection(),A=P&&P.anchorNode,M=A?A===k||A.contains(k):!1;if(M)return!1;var B=Em(R,k);if(!B)return!0;if(B?C=R:(C=R==="v"?"h":"v",B=Em(R,k)),!B)return!1;if(!o.current&&"changedTouches"in h&&(y||w)&&(o.current=C),!C)return!0;var O=o.current||C;return Ch(O,v,h,O==="h"?y:w,!0)},[]),l=Ve.useCallback(function(h){var v=h;if(!(!dn.length||dn[dn.length-1]!==i)){var b="deltaY"in v?kh(v):rl(v),x=t.current.filter(function(C){return C.name===v.type&&(C.target===v.target||v.target===C.shadowParent)&&v1(C.delta,b)})[0];if(x&&x.should){v.cancelable&&v.preventDefault();return}if(!x){var y=(a.current.shards||[]).map(Ph).filter(Boolean).filter(function(C){return C.contains(v.target)}),w=y.length>0?s(v,y[0]):!a.current.noIsolation;w&&v.cancelable&&v.preventDefault()}}},[]),c=Ve.useCallback(function(h,v,b,x){var y={name:h,delta:v,target:b,should:x,shadowParent:y1(b)};t.current.push(y),setTimeout(function(){t.current=t.current.filter(function(w){return w!==y})},1)},[]),m=Ve.useCallback(function(h){r.current=rl(h),o.current=void 0},[]),d=Ve.useCallback(function(h){c(h.type,kh(h),h.target,s(h,e.lockRef.current))},[]),p=Ve.useCallback(function(h){c(h.type,rl(h),h.target,s(h,e.lockRef.current))},[]);Ve.useEffect(function(){return dn.push(i),e.setCallbacks({onScrollCapture:d,onWheelCapture:d,onTouchMoveCapture:p}),document.addEventListener("wheel",l,Co),document.addEventListener("touchmove",l,Co),document.addEventListener("touchstart",m,Co),function(){dn=dn.filter(function(h){return h!==i}),document.removeEventListener("wheel",l,Co),document.removeEventListener("touchmove",l,Co),document.removeEventListener("touchstart",m,Co)}},[]);var u=e.removeScrollBar,f=e.inert;return Ve.createElement(Ve.Fragment,null,f?Ve.createElement(i,{styles:g1(n)}):null,u?Ve.createElement(Nm,{noRelative:e.noRelative,gapMode:e.gapMode}):null)}function y1(e){for(var t=null;e!==null;)e instanceof ShadowRoot&&(t=e.host,e=e.host),e=e.parentNode;return t}var zh=Cm(tl,Rh);var Th=ol.forwardRef(function(e,t){return ol.createElement(Ti,xt({},e,{ref:t,sideCar:zh}))});Th.classNames=Ti.classNames;var to=Th;function Ce(e){return Object.keys(e)}function Am(e){return e&&typeof e=="object"&&!Array.isArray(e)}function ro(e,t){let r={...e},o=t;return Am(e)&&Am(t)&&Object.keys(t).forEach(n=>{Am(o[n])&&n in e?r[n]=ro(r[n],o[n]):r[n]=o[n]}),r}function Mm(e){return e.replace(/[A-Z]/g,t=>`-${t.toLowerCase()}`)}function x1(e){return typeof e!="string"||!e.includes("var(--mantine-scale)")?e:e.match(/^calc\((.*?)\)$/)?.[1].split("*")[0].trim()}function Sr(e){let t=x1(e);return typeof t=="number"?t:typeof t=="string"?t.includes("calc")||t.includes("var")?t:t.includes("px")?Number(t.replace("px","")):t.includes("rem")?Number(t.replace("rem",""))*16:t.includes("em")?Number(t.replace("em",""))*16:Number(t):NaN}function Dm(e){return e==="0rem"?"0rem":`calc(${e} * var(--mantine-scale))`}function Nh(e,{shouldScale:t=!1}={}){function r(o){if(o===0||o==="0")return`0${e}`;if(typeof o=="number"){let n=`${o/16}${e}`;return t?Dm(n):n}if(typeof o=="string"){if(o===""||o.startsWith("calc(")||o.startsWith("clamp(")||o.includes("rgba("))return o;if(o.includes(","))return o.split(",").map(i=>r(i)).join(",");if(o.includes(" "))return o.split(" ").map(i=>r(i)).join(" ");if(o.includes(e))return t?Dm(o):o;let n=o.replace("px","");if(!Number.isNaN(Number(n))){let i=`${Number(n)/16}${e}`;return t?Dm(i):i}}return o}return r}var T=Nh("rem",{shouldScale:!0}),ko=Nh("em");function ct(e){return Object.keys(e).reduce((t,r)=>(e[r]!==void 0&&(t[r]=e[r]),t),{})}function Ei(e){if(typeof e=="number")return!0;if(typeof e=="string"){if(e.startsWith("calc(")||e.startsWith("var(")||e.includes(" ")&&e.trim()!=="")return!0;let t=/^[+-]?[0-9]+(\.[0-9]+)?(px|em|rem|ex|ch|lh|rlh|vw|vh|vmin|vmax|vb|vi|svw|svh|lvw|lvh|dvw|dvh|cm|mm|in|pt|pc|q|cqw|cqh|cqi|cqb|cqmin|cqmax|%)?$/;return e.trim().split(/\s+/).every(o=>t.test(o))}return!1}import{Fragment as w1}from"react";function Ze(e){return Array.isArray(e)||e===null?!1:typeof e=="object"?e.type!==w1:!1}import{jsx as _1}from"react/jsx-runtime";import{createContext as S1,useContext as C1}from"react";function ye(e){let t=S1(null);return[({children:n,value:i})=>_1(t.Provider,{value:i,children:n}),()=>{let n=C1(t);if(n===null)throw new Error(e);return n}]}import{jsx as k1}from"react/jsx-runtime";import{createContext as P1,useContext as R1}from"react";function qe(e=null){let t=P1(e);return[({children:n,value:i})=>k1(t.Provider,{value:i,children:n}),()=>R1(t)]}function Po(e,t){return r=>{if(typeof r!="string"||r.trim().length===0)throw new Error(t);return`${e}-${r}`}}function tr(e,t){let r=e;for(;(r=r.parentElement)&&!r.matches(t););return r}function z1(e,t,r){for(let o=e-1;o>=0;o-=1)if(!t[o].disabled)return o;if(r){for(let o=t.length-1;o>-1;o-=1)if(!t[o].disabled)return o}return e}function T1(e,t,r){for(let o=e+1;o<t.length;o+=1)if(!t[o].disabled)return o;if(r){for(let o=0;o<t.length;o+=1)if(!t[o].disabled)return o}return e}function N1(e,t,r){return tr(e,r)===tr(t,r)}function Ro({parentSelector:e,siblingSelector:t,onKeyDown:r,loop:o=!0,activateOnFocus:n=!1,dir:i="rtl",orientation:a}){return s=>{r?.(s);let l=Array.from(tr(s.currentTarget,e)?.querySelectorAll(t)||[]).filter(f=>N1(s.currentTarget,f,e)),c=l.findIndex(f=>s.currentTarget===f),m=T1(c,l,o),d=z1(c,l,o),p=i==="rtl"?d:m,u=i==="rtl"?m:d;switch(s.key){case"ArrowRight":{a==="horizontal"&&(s.stopPropagation(),s.preventDefault(),l[p].focus(),n&&l[p].click());break}case"ArrowLeft":{a==="horizontal"&&(s.stopPropagation(),s.preventDefault(),l[u].focus(),n&&l[u].click());break}case"ArrowUp":{a==="vertical"&&(s.stopPropagation(),s.preventDefault(),l[d].focus(),n&&l[d].click());break}case"ArrowDown":{a==="vertical"&&(s.stopPropagation(),s.preventDefault(),l[m].focus(),n&&l[m].click());break}case"Home":{s.stopPropagation(),s.preventDefault(),!l[0].disabled&&l[0].focus();break}case"End":{s.stopPropagation(),s.preventDefault();let f=l.length-1;!l[f].disabled&&l[f].focus();break}}}}var I1={app:100,modal:200,popover:300,overlay:400,max:9999};function Ee(e){return I1[e]}var oo=()=>{};function Om(e,t={active:!0}){return typeof e!="function"||!t.active?t.onKeyDown||oo:r=>{r.key==="Escape"&&(e(r),t.onTrigger?.())}}function K(e,t="size",r=!0){if(e!==void 0)return Ei(e)?r?T(e):e:`var(--${t}-${e})`}function xe(e){return K(e,"mantine-spacing")}function ee(e){return e===void 0?"var(--mantine-radius-default)":K(e,"mantine-radius")}function ke(e){return K(e,"mantine-font-size")}function Ai(e){return K(e,"mantine-line-height",!1)}function zo(e){if(e)return K(e,"mantine-shadow",!1)}function je(e,t){return r=>{e?.(r),t?.(r)}}function To(e,t){return e in t?Sr(t[e]):Sr(e)}function rr(e,t){let r=e.map(o=>({value:o,px:To(o,t)}));return r.sort((o,n)=>o.px-n.px),r}function ft(e){return typeof e=="object"&&e!==null?"base"in e?e.base:void 0:e}function Bm(e,t,r){return r?Array.from(tr(r,t)?.querySelectorAll(e)||[]).findIndex(o=>o===r):null}import{useState as E1}from"react";function Fm(){let[e,t]=E1(-1);return[e,{setHovered:t,resetHovered:()=>t(-1)}]}import{useIsomorphicEffect as A1}from"@mantine/hooks";function M1(e,t){window.dispatchEvent(new CustomEvent(e,{detail:t}))}function D1(e){function t(o){let n=Object.keys(o).reduce((i,a)=>(i[`${e}:${a}`]=s=>o[a](s.detail),i),{});A1(()=>(Object.keys(n).forEach(i=>{window.removeEventListener(i,n[i]),window.addEventListener(i,n[i])}),()=>Object.keys(n).forEach(i=>{window.removeEventListener(i,n[i])})),[n])}function r(o){return(...n)=>M1(`${e}:${String(o)}`,n[0])}return[t,r]}function Mi(){return typeof process<"u"&&process.env?"production":"development"}function Di(e){let t=new Map;return(...r)=>{let o=JSON.stringify(r);if(t.has(o))return t.get(o);let n=e(...r);return t.set(o,n),n}}function or(e,t){return t.length===0?e:t.reduce((r,o)=>Math.abs(o-e)<Math.abs(r-e)?o:r)}import Ih from"react";function Cr(e){let t=Ih.version;return typeof Ih.version!="string"||t.startsWith("18.")?e?.ref:e?.props?.ref}function O1(e){return e}function Eh(e){var t,r,o="";if(typeof e=="string"||typeof e=="number")o+=e;else if(typeof e=="object")if(Array.isArray(e)){var n=e.length;for(t=0;t<n;t++)e[t]&&(r=Eh(e[t]))&&(o&&(o+=" "),o+=r)}else for(r in e)e[r]&&(o&&(o+=" "),o+=r);return o}function B1(){for(var e,t,r=0,o="",n=arguments.length;r<n;r++)(e=arguments[r])&&(t=Eh(e))&&(o&&(o+=" "),o+=t);return o}var Se=B1;var F1={};function V1(e){let t={};return e.forEach(r=>{Object.entries(r).forEach(([o,n])=>{t[o]?t[o]=Se(t[o],n):t[o]=n})}),t}function kr({theme:e,classNames:t,props:r,stylesCtx:o}){let i=(Array.isArray(t)?t:[t]).map(a=>typeof a=="function"?a(e,r,o):a||F1);return V1(i)}function no({theme:e,styles:t,props:r,stylesCtx:o}){return(Array.isArray(t)?t:[t]).reduce((i,a)=>typeof a=="function"?{...i,...a(e,r,o)}:{...i,...a},{})}import"react";import"react/jsx-runtime";import"@mantine/hooks";import{createContext as j1,useContext as L1}from"react";var No=j1(null);function Lt(){let e=L1(No);if(!e)throw new Error("[@mantine/core] MantineProvider was not found in tree");return e}function Vm(){return Lt().cssVariablesResolver}function jm(){return Lt().classNamesPrefix}function Pr(){return Lt().getStyleNonce}function Lm(){return Lt().withStaticClasses}function $m(){return Lt().headless}function Hm(){return Lt().stylesTransform?.sx}function Wm(){return Lt().stylesTransform?.styles}function Oi(){return Lt().env||"default"}import"react";import"react/jsx-runtime";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";function $1(e){return/^#?([0-9A-F]{3}){1,2}([0-9A-F]{2})?$/i.test(e)}function H1(e){let t=e.replace("#","");if(t.length===3){let a=t.split("");t=[a[0],a[0],a[1],a[1],a[2],a[2]].join("")}if(t.length===8){let a=parseInt(t.slice(6,8),16)/255;return{r:parseInt(t.slice(0,2),16),g:parseInt(t.slice(2,4),16),b:parseInt(t.slice(4,6),16),a}}let r=parseInt(t,16),o=r>>16&255,n=r>>8&255,i=r&255;return{r:o,g:n,b:i,a:1}}function W1(e){let[t,r,o,n]=e.replace(/[^0-9,./]/g,"").split(/[/,]/).map(Number);return{r:t,g:r,b:o,a:n===void 0?1:n}}function G1(e){let t=/^hsla?\(\s*(\d+)\s*,\s*(\d+%)\s*,\s*(\d+%)\s*(,\s*(0?\.\d+|\d+(\.\d+)?))?\s*\)$/i,r=e.match(t);if(!r)return{r:0,g:0,b:0,a:1};let o=parseInt(r[1],10),n=parseInt(r[2],10)/100,i=parseInt(r[3],10)/100,a=r[5]?parseFloat(r[5]):void 0,s=(1-Math.abs(2*i-1))*n,l=o/60,c=s*(1-Math.abs(l%2-1)),m=i-s/2,d,p,u;return l>=0&&l<1?(d=s,p=c,u=0):l>=1&&l<2?(d=c,p=s,u=0):l>=2&&l<3?(d=0,p=s,u=c):l>=3&&l<4?(d=0,p=c,u=s):l>=4&&l<5?(d=c,p=0,u=s):(d=s,p=0,u=c),{r:Math.round((d+m)*255),g:Math.round((p+m)*255),b:Math.round((u+m)*255),a:a||1}}function Rr(e){return $1(e)?H1(e):e.startsWith("rgb")?W1(e):e.startsWith("hsl")?G1(e):{r:0,g:0,b:0,a:1}}function pn(e,t){if(e.startsWith("var("))return`color-mix(in srgb, ${e}, black ${t*100}%)`;let{r,g:o,b:n,a:i}=Rr(e),a=1-t,s=l=>Math.round(l*a);return`rgba(${s(r)}, ${s(o)}, ${s(n)}, ${i})`}function nr(e,t){return typeof e.primaryShade=="number"?e.primaryShade:t==="dark"?e.primaryShade.dark:e.primaryShade.light}function Gm(e){return e<=.03928?e/12.92:((e+.055)/1.055)**2.4}function K1(e){let t=e.match(/oklch\((.*?)%\s/);return t?parseFloat(t[1]):null}function Ah(e){if(e.startsWith("oklch("))return(K1(e)||0)/100;let{r:t,g:r,b:o}=Rr(e),n=t/255,i=r/255,a=o/255,s=Gm(n),l=Gm(i),c=Gm(a);return .2126*s+.7152*l+.0722*c}function Io(e,t=.179){return e.startsWith("var(")?!1:Ah(e)>t}function Le({color:e,theme:t,colorScheme:r}){if(typeof e!="string")throw new Error(`[@mantine/core] Failed to parse color. Expected color to be a string, instead got ${typeof e}`);if(e==="bright")return{color:e,value:r==="dark"?t.white:t.black,shade:void 0,isThemeColor:!1,isLight:Io(r==="dark"?t.white:t.black,t.luminanceThreshold),variable:"--mantine-color-bright"};if(e==="dimmed")return{color:e,value:r==="dark"?t.colors.dark[2]:t.colors.gray[7],shade:void 0,isThemeColor:!1,isLight:Io(r==="dark"?t.colors.dark[2]:t.colors.gray[6],t.luminanceThreshold),variable:"--mantine-color-dimmed"};if(e==="white"||e==="black")return{color:e,value:e==="white"?t.white:t.black,shade:void 0,isThemeColor:!1,isLight:Io(e==="white"?t.white:t.black,t.luminanceThreshold),variable:`--mantine-color-${e}`};let[o,n]=e.split("."),i=n?Number(n):void 0,a=o in t.colors;if(a){let s=i!==void 0?t.colors[o][i]:t.colors[o][nr(t,r||"light")];return{color:o,value:s,shade:i,isThemeColor:a,isLight:Io(s,t.luminanceThreshold),variable:n?`--mantine-color-${o}-${i}`:`--mantine-color-${o}-filled`}}return{color:e,value:e,isThemeColor:a,isLight:Io(e,t.luminanceThreshold),shade:i,variable:void 0}}function ie(e,t){let r=Le({color:e||t.primaryColor,theme:t});return r.variable?`var(${r.variable})`:e}function un(e,t){let r={from:e?.from||t.defaultGradient.from,to:e?.to||t.defaultGradient.to,deg:e?.deg??t.defaultGradient.deg??0},o=ie(r.from,t),n=ie(r.to,t);return`linear-gradient(${r.deg}deg, ${o} 0%, ${n} 100%)`}function mt(e,t){if(typeof e!="string"||t>1||t<0)return"rgba(0, 0, 0, 1)";if(e.startsWith("var(")){let i=(1-t)*100;return`color-mix(in srgb, ${e}, transparent ${i}%)`}if(e.startsWith("oklch"))return e.includes("/")?e.replace(/\/\s*[\d.]+\s*\)/,`/ ${t})`):e.replace(")",` / ${t})`);let{r,g:o,b:n}=Rr(e);return`rgba(${r}, ${o}, ${n}, ${t})`}var io=mt;var Km=({color:e,theme:t,variant:r,gradient:o,autoContrast:n})=>{let i=Le({color:e,theme:t}),a=typeof n=="boolean"?n:t.autoContrast;if(r==="filled"){let s=a&&i.isLight?"var(--mantine-color-black)":"var(--mantine-color-white)";return i.isThemeColor?i.shade===void 0?{background:`var(--mantine-color-${e}-filled)`,hover:`var(--mantine-color-${e}-filled-hover)`,color:s,border:`${T(1)} solid transparent`}:{background:`var(--mantine-color-${i.color}-${i.shade})`,hover:`var(--mantine-color-${i.color}-${i.shade===9?8:i.shade+1})`,color:s,border:`${T(1)} solid transparent`}:{background:e,hover:pn(e,.1),color:s,border:`${T(1)} solid transparent`}}if(r==="light"){if(i.isThemeColor){if(i.shade===void 0)return{background:`var(--mantine-color-${e}-light)`,hover:`var(--mantine-color-${e}-light-hover)`,color:`var(--mantine-color-${e}-light-color)`,border:`${T(1)} solid transparent`};let s=t.colors[i.color][i.shade];return{background:mt(s,.1),hover:mt(s,.12),color:`var(--mantine-color-${i.color}-${Math.min(i.shade,6)})`,border:`${T(1)} solid transparent`}}return{background:mt(e,.1),hover:mt(e,.12),color:e,border:`${T(1)} solid transparent`}}if(r==="outline")return i.isThemeColor?i.shade===void 0?{background:"transparent",hover:`var(--mantine-color-${e}-outline-hover)`,color:`var(--mantine-color-${e}-outline)`,border:`${T(1)} solid var(--mantine-color-${e}-outline)`}:{background:"transparent",hover:mt(t.colors[i.color][i.shade],.05),color:`var(--mantine-color-${i.color}-${i.shade})`,border:`${T(1)} solid var(--mantine-color-${i.color}-${i.shade})`}:{background:"transparent",hover:mt(e,.05),color:e,border:`${T(1)} solid ${e}`};if(r==="subtle"){if(i.isThemeColor){if(i.shade===void 0)return{background:"transparent",hover:`var(--mantine-color-${e}-light-hover)`,color:`var(--mantine-color-${e}-light-color)`,border:`${T(1)} solid transparent`};let s=t.colors[i.color][i.shade];return{background:"transparent",hover:mt(s,.12),color:`var(--mantine-color-${i.color}-${Math.min(i.shade,6)})`,border:`${T(1)} solid transparent`}}return{background:"transparent",hover:mt(e,.12),color:e,border:`${T(1)} solid transparent`}}return r==="transparent"?i.isThemeColor?i.shade===void 0?{background:"transparent",hover:"transparent",color:`var(--mantine-color-${e}-light-color)`,border:`${T(1)} solid transparent`}:{background:"transparent",hover:"transparent",color:`var(--mantine-color-${i.color}-${Math.min(i.shade,6)})`,border:`${T(1)} solid transparent`}:{background:"transparent",hover:"transparent",color:e,border:`${T(1)} solid transparent`}:r==="white"?i.isThemeColor?i.shade===void 0?{background:"var(--mantine-color-white)",hover:pn(t.white,.01),color:`var(--mantine-color-${e}-filled)`,border:`${T(1)} solid transparent`}:{background:"var(--mantine-color-white)",hover:pn(t.white,.01),color:`var(--mantine-color-${i.color}-${i.shade})`,border:`${T(1)} solid transparent`}:{background:"var(--mantine-color-white)",hover:pn(t.white,.01),color:e,border:`${T(1)} solid transparent`}:r==="gradient"?{background:un(o,t),hover:un(o,t),color:"var(--mantine-color-white)",border:"none"}:r==="default"?{background:"var(--mantine-color-default)",hover:"var(--mantine-color-default-hover)",color:"var(--mantine-color-default-color)",border:`${T(1)} solid var(--mantine-color-default-border)`}:{}};var Mh={dark:["#C9C9C9","#b8b8b8","#828282","#696969","#424242","#3b3b3b","#2e2e2e","#242424","#1f1f1f","#141414"],gray:["#f8f9fa","#f1f3f5","#e9ecef","#dee2e6","#ced4da","#adb5bd","#868e96","#495057","#343a40","#212529"],red:["#fff5f5","#ffe3e3","#ffc9c9","#ffa8a8","#ff8787","#ff6b6b","#fa5252","#f03e3e","#e03131","#c92a2a"],pink:["#fff0f6","#ffdeeb","#fcc2d7","#faa2c1","#f783ac","#f06595","#e64980","#d6336c","#c2255c","#a61e4d"],grape:["#f8f0fc","#f3d9fa","#eebefa","#e599f7","#da77f2","#cc5de8","#be4bdb","#ae3ec9","#9c36b5","#862e9c"],violet:["#f3f0ff","#e5dbff","#d0bfff","#b197fc","#9775fa","#845ef7","#7950f2","#7048e8","#6741d9","#5f3dc4"],indigo:["#edf2ff","#dbe4ff","#bac8ff","#91a7ff","#748ffc","#5c7cfa","#4c6ef5","#4263eb","#3b5bdb","#364fc7"],blue:["#e7f5ff","#d0ebff","#a5d8ff","#74c0fc","#4dabf7","#339af0","#228be6","#1c7ed6","#1971c2","#1864ab"],cyan:["#e3fafc","#c5f6fa","#99e9f2","#66d9e8","#3bc9db","#22b8cf","#15aabf","#1098ad","#0c8599","#0b7285"],teal:["#e6fcf5","#c3fae8","#96f2d7","#63e6be","#38d9a9","#20c997","#12b886","#0ca678","#099268","#087f5b"],green:["#ebfbee","#d3f9d8","#b2f2bb","#8ce99a","#69db7c","#51cf66","#40c057","#37b24d","#2f9e44","#2b8a3e"],lime:["#f4fce3","#e9fac8","#d8f5a2","#c0eb75","#a9e34b","#94d82d","#82c91e","#74b816","#66a80f","#5c940d"],yellow:["#fff9db","#fff3bf","#ffec99","#ffe066","#ffd43b","#fcc419","#fab005","#f59f00","#f08c00","#e67700"],orange:["#fff4e6","#ffe8cc","#ffd8a8","#ffc078","#ffa94d","#ff922b","#fd7e14","#f76707","#e8590c","#d9480f"]};var Dh="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji",fn={scale:1,fontSmoothing:!0,focusRing:"auto",white:"#fff",black:"#000",colors:Mh,primaryShade:{light:6,dark:8},primaryColor:"blue",variantColorResolver:Km,autoContrast:!1,luminanceThreshold:.3,fontFamily:Dh,fontFamilyMonospace:"ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace",respectReducedMotion:!1,cursorType:"default",defaultGradient:{from:"blue",to:"cyan",deg:45},defaultRadius:"sm",activeClassName:"mantine-active",focusClassName:"",headings:{fontFamily:Dh,fontWeight:"700",textWrap:"wrap",sizes:{h1:{fontSize:T(34),lineHeight:"1.3"},h2:{fontSize:T(26),lineHeight:"1.35"},h3:{fontSize:T(22),lineHeight:"1.4"},h4:{fontSize:T(18),lineHeight:"1.45"},h5:{fontSize:T(16),lineHeight:"1.5"},h6:{fontSize:T(14),lineHeight:"1.5"}}},fontSizes:{xs:T(12),sm:T(14),md:T(16),lg:T(18),xl:T(20)},lineHeights:{xs:"1.4",sm:"1.45",md:"1.55",lg:"1.6",xl:"1.65"},radius:{xs:T(2),sm:T(4),md:T(8),lg:T(16),xl:T(32)},spacing:{xs:T(10),sm:T(12),md:T(16),lg:T(20),xl:T(32)},breakpoints:{xs:"36em",sm:"48em",md:"62em",lg:"75em",xl:"88em"},shadows:{xs:`0 ${T(1)} ${T(3)} rgba(0, 0, 0, 0.05), 0 ${T(1)} ${T(2)} rgba(0, 0, 0, 0.1)`,sm:`0 ${T(1)} ${T(3)} rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 ${T(10)} ${T(15)} ${T(-5)}, rgba(0, 0, 0, 0.04) 0 ${T(7)} ${T(7)} ${T(-5)}`,md:`0 ${T(1)} ${T(3)} rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 ${T(20)} ${T(25)} ${T(-5)}, rgba(0, 0, 0, 0.04) 0 ${T(10)} ${T(10)} ${T(-5)}`,lg:`0 ${T(1)} ${T(3)} rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 ${T(28)} ${T(23)} ${T(-7)}, rgba(0, 0, 0, 0.04) 0 ${T(12)} ${T(12)} ${T(-7)}`,xl:`0 ${T(1)} ${T(3)} rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 ${T(36)} ${T(28)} ${T(-7)}, rgba(0, 0, 0, 0.04) 0 ${T(17)} ${T(17)} ${T(-7)}`},other:{},components:{}};import{jsx as Vi,jsxs as i5}from"react/jsx-runtime";function nl(e){return e==="auto"||e==="dark"||e==="light"}function Um({key:e="mantine-color-scheme-value"}={}){let t;return{get:r=>{if(typeof window>"u")return r;try{let o=window.localStorage.getItem(e);return nl(o)?o:r}catch{return r}},set:r=>{try{window.localStorage.setItem(e,r)}catch(o){console.warn("[@mantine/core] Local storage color scheme manager was unable to save color scheme.",o)}},subscribe:r=>{t=o=>{o.storageArea===window.localStorage&&o.key===e&&nl(o.newValue)&&r(o.newValue)},window.addEventListener("storage",t)},unsubscribe:()=>{window.removeEventListener("storage",t)},clear:()=>{window.localStorage.removeItem(e)}}}import{jsx as Z1}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as q1}from"react/jsx-runtime";import{createContext as Y1,useContext as Bh,useMemo as X1}from"react";import"react";import"react/jsx-runtime";import"@mantine/hooks";var U1="[@mantine/core] MantineProvider: Invalid theme.primaryColor, it accepts only key of theme.colors, learn more \u2013 https://mantine.dev/theming/colors/#primary-color",Oh="[@mantine/core] MantineProvider: Invalid theme.primaryShade, it accepts only 0-9 integers or an object { light: 0-9, dark: 0-9 }";function qm(e){return e<0||e>9?!1:parseInt(e.toString(),10)===e}function Ym(e){if(!(e.primaryColor in e.colors))throw new Error(U1);if(typeof e.primaryShade=="object"&&(!qm(e.primaryShade.dark)||!qm(e.primaryShade.light)))throw new Error(Oh);if(typeof e.primaryShade=="number"&&!qm(e.primaryShade))throw new Error(Oh)}function Xm(e,t){if(!t)return Ym(e),e;let r=ro(e,t);return t.fontFamily&&!t.headings?.fontFamily&&(r.headings.fontFamily=t.fontFamily),Ym(r),r}var il=Y1(null),Fh=()=>Bh(il)||fn;function ve(){let e=Bh(il);if(!e)throw new Error("@mantine/core: MantineProvider was not found in component tree, make sure you have it in your app");return e}function Bi({theme:e,children:t,inherit:r=!0}){let o=Fh(),n=X1(()=>Xm(r?o:fn,e),[e,o,r]);return q1(il.Provider,{value:n,children:t})}Bi.displayName="@mantine/core/MantineThemeProvider";function Vh(){let e=ve(),t=Pr(),r=Ce(e.breakpoints).reduce((o,n)=>{let i=e.breakpoints[n].includes("px"),a=Sr(e.breakpoints[n]),s=i?`${a-.1}px`:ko(a-.1),l=i?`${a}px`:ko(a);return`${o}@media (max-width: ${s}) {.mantine-visible-from-${n} {display: none !important;}}@media (min-width: ${l}) {.mantine-hidden-from-${n} {display: none !important;}}`},"");return Z1("style",{"data-mantine-styles":"classes",nonce:t?.(),dangerouslySetInnerHTML:{__html:r}})}import{jsx as Q1}from"react/jsx-runtime";function al(e){return Object.entries(e).map(([t,r])=>`${t}: ${r};`).join("")}function hn(e,t){return(Array.isArray(e)?e:[e]).reduce((o,n)=>`${n}{${o}}`,t)}function Zm(e,t){let r=al(e.variables),o=r?hn(t,r):"",n=al(e.dark),i=al(e.light),a=n?t===":host"?hn(`${t}([data-mantine-color-scheme="dark"])`,n):hn(`${t}[data-mantine-color-scheme="dark"]`,n):"",s=i?t===":host"?hn(`${t}([data-mantine-color-scheme="light"])`,i):hn(`${t}[data-mantine-color-scheme="light"]`,i):"";return`${o}${a}${s}`}import"react";import"react/jsx-runtime";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";function We({color:e,theme:t,autoContrast:r}){return(typeof r=="boolean"?r:t.autoContrast)&&Le({color:e||t.primaryColor,theme:t}).isLight?"var(--mantine-color-black)":"var(--mantine-color-white)"}function sl(e,t){return We({color:e.colors[e.primaryColor][nr(e,t)],theme:e,autoContrast:null})}import"react";import"react/jsx-runtime";import"@mantine/hooks";function vn({theme:e,color:t,colorScheme:r,name:o=t,withColorValues:n=!0}){if(!e.colors[t])return{};if(r==="light"){let s=nr(e,"light"),l={[`--mantine-color-${o}-text`]:`var(--mantine-color-${o}-filled)`,[`--mantine-color-${o}-filled`]:`var(--mantine-color-${o}-${s})`,[`--mantine-color-${o}-filled-hover`]:`var(--mantine-color-${o}-${s===9?8:s+1})`,[`--mantine-color-${o}-light`]:io(e.colors[t][s],.1),[`--mantine-color-${o}-light-hover`]:io(e.colors[t][s],.12),[`--mantine-color-${o}-light-color`]:`var(--mantine-color-${o}-${s})`,[`--mantine-color-${o}-outline`]:`var(--mantine-color-${o}-${s})`,[`--mantine-color-${o}-outline-hover`]:io(e.colors[t][s],.05)};return n?{[`--mantine-color-${o}-0`]:e.colors[t][0],[`--mantine-color-${o}-1`]:e.colors[t][1],[`--mantine-color-${o}-2`]:e.colors[t][2],[`--mantine-color-${o}-3`]:e.colors[t][3],[`--mantine-color-${o}-4`]:e.colors[t][4],[`--mantine-color-${o}-5`]:e.colors[t][5],[`--mantine-color-${o}-6`]:e.colors[t][6],[`--mantine-color-${o}-7`]:e.colors[t][7],[`--mantine-color-${o}-8`]:e.colors[t][8],[`--mantine-color-${o}-9`]:e.colors[t][9],...l}:l}let i=nr(e,"dark"),a={[`--mantine-color-${o}-text`]:`var(--mantine-color-${o}-4)`,[`--mantine-color-${o}-filled`]:`var(--mantine-color-${o}-${i})`,[`--mantine-color-${o}-filled-hover`]:`var(--mantine-color-${o}-${i===9?8:i+1})`,[`--mantine-color-${o}-light`]:io(e.colors[t][Math.max(0,i-2)],.15),[`--mantine-color-${o}-light-hover`]:io(e.colors[t][Math.max(0,i-2)],.2),[`--mantine-color-${o}-light-color`]:`var(--mantine-color-${o}-${Math.max(i-5,0)})`,[`--mantine-color-${o}-outline`]:`var(--mantine-color-${o}-${Math.max(i-4,0)})`,[`--mantine-color-${o}-outline-hover`]:io(e.colors[t][Math.max(i-4,0)],.05)};return n?{[`--mantine-color-${o}-0`]:e.colors[t][0],[`--mantine-color-${o}-1`]:e.colors[t][1],[`--mantine-color-${o}-2`]:e.colors[t][2],[`--mantine-color-${o}-3`]:e.colors[t][3],[`--mantine-color-${o}-4`]:e.colors[t][4],[`--mantine-color-${o}-5`]:e.colors[t][5],[`--mantine-color-${o}-6`]:e.colors[t][6],[`--mantine-color-${o}-7`]:e.colors[t][7],[`--mantine-color-${o}-8`]:e.colors[t][8],[`--mantine-color-${o}-9`]:e.colors[t][9],...a}:a}import"react";import"react/jsx-runtime";import"@mantine/hooks";function Jm(e){return Array.isArray(e)?e:Array(10).fill(e)}function J1(e){let t=Jm(Array.from({length:10}).map((r,o)=>`var(--mantine-color-${e.name}-${o})`));return Object.defineProperty(t,"mantine-virtual-color",{enumerable:!1,writable:!1,configurable:!1,value:!0}),Object.defineProperty(t,"dark",{enumerable:!1,writable:!1,configurable:!1,value:e.dark}),Object.defineProperty(t,"light",{enumerable:!1,writable:!1,configurable:!1,value:e.light}),Object.defineProperty(t,"name",{enumerable:!1,writable:!1,configurable:!1,value:e.name}),t}function Qm(e){return!!e&&typeof e=="object"&&"mantine-virtual-color"in e}function gn(e,t,r){Ce(t).forEach(o=>Object.assign(e,{[`--mantine-${r}-${o}`]:t[o]}))}var Fi=e=>{let t=nr(e,"light"),r=e.defaultRadius in e.radius?e.radius[e.defaultRadius]:T(e.defaultRadius),o={variables:{"--mantine-scale":e.scale.toString(),"--mantine-cursor-type":e.cursorType,"--mantine-color-scheme":"light dark","--mantine-webkit-font-smoothing":e.fontSmoothing?"antialiased":"unset","--mantine-moz-font-smoothing":e.fontSmoothing?"grayscale":"unset","--mantine-color-white":e.white,"--mantine-color-black":e.black,"--mantine-line-height":e.lineHeights.md,"--mantine-font-family":e.fontFamily,"--mantine-font-family-monospace":e.fontFamilyMonospace,"--mantine-font-family-headings":e.headings.fontFamily,"--mantine-heading-font-weight":e.headings.fontWeight,"--mantine-heading-text-wrap":e.headings.textWrap,"--mantine-radius-default":r,"--mantine-primary-color-filled":`var(--mantine-color-${e.primaryColor}-filled)`,"--mantine-primary-color-filled-hover":`var(--mantine-color-${e.primaryColor}-filled-hover)`,"--mantine-primary-color-light":`var(--mantine-color-${e.primaryColor}-light)`,"--mantine-primary-color-light-hover":`var(--mantine-color-${e.primaryColor}-light-hover)`,"--mantine-primary-color-light-color":`var(--mantine-color-${e.primaryColor}-light-color)`},light:{"--mantine-primary-color-contrast":sl(e,"light"),"--mantine-color-bright":"var(--mantine-color-black)","--mantine-color-text":e.black,"--mantine-color-body":e.white,"--mantine-color-error":"var(--mantine-color-red-6)","--mantine-color-placeholder":"var(--mantine-color-gray-5)","--mantine-color-anchor":`var(--mantine-color-${e.primaryColor}-${t})`,"--mantine-color-default":"var(--mantine-color-white)","--mantine-color-default-hover":"var(--mantine-color-gray-0)","--mantine-color-default-color":"var(--mantine-color-black)","--mantine-color-default-border":"var(--mantine-color-gray-4)","--mantine-color-dimmed":"var(--mantine-color-gray-6)"},dark:{"--mantine-primary-color-contrast":sl(e,"dark"),"--mantine-color-bright":"var(--mantine-color-white)","--mantine-color-text":"var(--mantine-color-dark-0)","--mantine-color-body":"var(--mantine-color-dark-7)","--mantine-color-error":"var(--mantine-color-red-8)","--mantine-color-placeholder":"var(--mantine-color-dark-3)","--mantine-color-anchor":`var(--mantine-color-${e.primaryColor}-4)`,"--mantine-color-default":"var(--mantine-color-dark-6)","--mantine-color-default-hover":"var(--mantine-color-dark-5)","--mantine-color-default-color":"var(--mantine-color-white)","--mantine-color-default-border":"var(--mantine-color-dark-4)","--mantine-color-dimmed":"var(--mantine-color-dark-2)"}};gn(o.variables,e.breakpoints,"breakpoint"),gn(o.variables,e.spacing,"spacing"),gn(o.variables,e.fontSizes,"font-size"),gn(o.variables,e.lineHeights,"line-height"),gn(o.variables,e.shadows,"shadow"),gn(o.variables,e.radius,"radius"),e.colors[e.primaryColor].forEach((i,a)=>{o.variables[`--mantine-primary-color-${a}`]=`var(--mantine-color-${e.primaryColor}-${a})`}),Ce(e.colors).forEach(i=>{let a=e.colors[i];if(Qm(a)){Object.assign(o.light,vn({theme:e,name:a.name,color:a.light,colorScheme:"light",withColorValues:!0})),Object.assign(o.dark,vn({theme:e,name:a.name,color:a.dark,colorScheme:"dark",withColorValues:!0}));return}a.forEach((s,l)=>{o.variables[`--mantine-color-${i}-${l}`]=s}),Object.assign(o.light,vn({theme:e,color:i,colorScheme:"light",withColorValues:!1})),Object.assign(o.dark,vn({theme:e,color:i,colorScheme:"dark",withColorValues:!1}))});let n=e.headings.sizes;return Ce(n).forEach(i=>{o.variables[`--mantine-${i}-font-size`]=n[i].fontSize,o.variables[`--mantine-${i}-line-height`]=n[i].lineHeight,o.variables[`--mantine-${i}-font-weight`]=n[i].fontWeight||e.headings.fontWeight}),o};function jh({theme:e,generator:t}){let r=Fi(e),o=t?.(e);return o?ro(r,o):r}import"react";import"react/jsx-runtime";import"@mantine/hooks";var ed=Fi(fn);function Lh(e){let t={variables:{},light:{},dark:{}};return Ce(e.variables).forEach(r=>{ed.variables[r]!==e.variables[r]&&(t.variables[r]=e.variables[r])}),Ce(e.light).forEach(r=>{ed.light[r]!==e.light[r]&&(t.light[r]=e.light[r])}),Ce(e.dark).forEach(r=>{ed.dark[r]!==e.dark[r]&&(t.dark[r]=e.dark[r])}),t}function e5(e){return`
  ${e}[data-mantine-color-scheme="dark"] { --mantine-color-scheme: dark; }
  ${e}[data-mantine-color-scheme="light"] { --mantine-color-scheme: light; }
`}function td({cssVariablesSelector:e,deduplicateCssVariables:t}){let r=ve(),o=Pr(),n=Vm(),i=jh({theme:r,generator:n}),a=e===":root"&&t,s=a?Lh(i):i,l=Zm(s,e);return l?Q1("style",{"data-mantine-styles":!0,nonce:o?.(),dangerouslySetInnerHTML:{__html:`${l}${a?"":e5(e)}`}}):null}td.displayName="@mantine/CssVariables";import"react";import"@mantine/hooks";function $h(){let e=console.error;console.error=(...t)=>{t.length>1&&typeof t[0]=="string"&&t[0].toLowerCase().includes("extra attributes from the server")&&typeof t[1]=="string"&&t[1].toLowerCase().includes("data-mantine-color-scheme")||e(...t)}}import{useRef as t5,useState as r5,useCallback as Hh,useEffect as Wh}from"react";import{useIsomorphicEffect as o5}from"@mantine/hooks";function bn(e,t){let r=typeof window<"u"&&"matchMedia"in window&&window.matchMedia("(prefers-color-scheme: dark)")?.matches,o=e!=="auto"?e:r?"dark":"light";t()?.setAttribute("data-mantine-color-scheme",o)}function rd({manager:e,defaultColorScheme:t,getRootElement:r,forceColorScheme:o}){let n=t5(null),[i,a]=r5(()=>e.get(t)),s=o||i,l=Hh(m=>{o||(bn(m,r),a(m),e.set(m))},[e.set,s,o]),c=Hh(()=>{a(t),bn(t,r),e.clear()},[e.clear,t]);return Wh(()=>(e.subscribe(l),e.unsubscribe),[e.subscribe,e.unsubscribe]),o5(()=>{bn(e.get(t),r)},[]),Wh(()=>{if(o)return bn(o,r),()=>{};o===void 0&&bn(i,r),typeof window<"u"&&"matchMedia"in window&&(n.current=window.matchMedia("(prefers-color-scheme: dark)"));let m=d=>{i==="auto"&&bn(d.matches?"dark":"light",r)};return n.current?.addEventListener("change",m),()=>n.current?.removeEventListener("change",m)},[i,o]),{colorScheme:s,setColorScheme:l,clearColorScheme:c}}import{useIsomorphicEffect as n5}from"@mantine/hooks";function Gh({respectReducedMotion:e,getRootElement:t}){n5(()=>{e&&t()?.setAttribute("data-respect-reduced-motion","true")},[e])}$h();function Kh({theme:e,children:t,getStyleNonce:r,withStaticClasses:o=!0,withGlobalClasses:n=!0,deduplicateCssVariables:i=!0,withCssVariables:a=!0,cssVariablesSelector:s=":root",classNamesPrefix:l="mantine",colorSchemeManager:c=Um(),defaultColorScheme:m="light",getRootElement:d=()=>document.documentElement,cssVariablesResolver:p,forceColorScheme:u,stylesTransform:f,env:h}){let{colorScheme:v,setColorScheme:b,clearColorScheme:x}=rd({defaultColorScheme:m,forceColorScheme:u,manager:c,getRootElement:d});return Gh({respectReducedMotion:e?.respectReducedMotion||!1,getRootElement:d}),Vi(No.Provider,{value:{colorScheme:v,setColorScheme:b,clearColorScheme:x,getRootElement:d,classNamesPrefix:l,getStyleNonce:r,cssVariablesResolver:p,cssVariablesSelector:s,withStaticClasses:o,stylesTransform:f,env:h},children:i5(Bi,{theme:e,children:[a&&Vi(td,{cssVariablesSelector:s,deduplicateCssVariables:i}),n&&Vi(Vh,{}),t]})})}Kh.displayName="@mantine/core/MantineProvider";function Uh({children:e,theme:t}){return Vi(No.Provider,{value:{colorScheme:"auto",setColorScheme:()=>{},clearColorScheme:()=>{},getRootElement:()=>document.documentElement,classNamesPrefix:"mantine",cssVariablesSelector:":root",withStaticClasses:!1,headless:!0},children:Vi(Bi,{theme:t,children:e})})}Uh.displayName="@mantine/core/HeadlessMantineProvider";function Oe({classNames:e,styles:t,props:r,stylesCtx:o}){let n=ve();return{resolvedClassNames:kr({theme:n,classNames:e,props:r,stylesCtx:o||void 0}),resolvedStyles:no({theme:n,styles:t,props:r,stylesCtx:o||void 0})}}var qh={always:"mantine-focus-always",auto:"mantine-focus-auto",never:"mantine-focus-never"};function Yh({theme:e,options:t,unstyled:r}){return Se(t?.focusable&&!r&&(e.focusClassName||qh[e.focusRing]),t?.active&&!r&&e.activeClassName)}import"react";import"react/jsx-runtime";import"@mantine/hooks";function Xh({selector:e,stylesCtx:t,options:r,props:o,theme:n}){return kr({theme:n,classNames:r?.classNames,props:r?.props||o,stylesCtx:t})[e]}function od({selector:e,stylesCtx:t,theme:r,classNames:o,props:n}){return kr({theme:r,classNames:o,props:n,stylesCtx:t})[e]}function Zh({rootSelector:e,selector:t,className:r}){return e===t?r:void 0}function Jh({selector:e,classes:t,unstyled:r}){return r?void 0:t[e]}function Qh({themeName:e,classNamesPrefix:t,selector:r,withStaticClass:o}){return o===!1?[]:e.map(n=>`${t}-${n}-${r}`)}function ev({themeName:e,theme:t,selector:r,props:o,stylesCtx:n}){return e.map(i=>kr({theme:t,classNames:t.components[i]?.classNames,props:o,stylesCtx:n})?.[r])}function tv({options:e,classes:t,selector:r,unstyled:o}){return e?.variant&&!o?t[`${r}--${e.variant}`]:void 0}function rv({theme:e,options:t,themeName:r,selector:o,classNamesPrefix:n,classNames:i,classes:a,unstyled:s,className:l,rootSelector:c,props:m,stylesCtx:d,withStaticClasses:p,headless:u,transformedStyles:f}){return Se(Yh({theme:e,options:t,unstyled:s||u}),ev({theme:e,themeName:r,selector:o,props:m,stylesCtx:d}),tv({options:t,classes:a,selector:o,unstyled:s}),od({selector:o,stylesCtx:d,theme:e,classNames:i,props:m}),od({selector:o,stylesCtx:d,theme:e,classNames:f,props:m}),Xh({selector:o,stylesCtx:d,options:t,props:m,theme:e}),Zh({rootSelector:c,selector:o,className:l}),Jh({selector:o,classes:a,unstyled:s||u}),p&&!u&&Qh({themeName:r,classNamesPrefix:n,selector:o,withStaticClass:t?.withStaticClass}),t?.className)}function ov({theme:e,themeName:t,props:r,stylesCtx:o,selector:n}){return t.map(i=>no({theme:e,styles:e.components[i]?.styles,props:r,stylesCtx:o})[n]).reduce((i,a)=>({...i,...a}),{})}function ll({style:e,theme:t}){return Array.isArray(e)?[...e].reduce((r,o)=>({...r,...ll({style:o,theme:t})}),{}):typeof e=="function"?e(t):e??{}}import"react";import"react/jsx-runtime";import"@mantine/hooks";function nv(e){return e.reduce((t,r)=>(r&&Object.keys(r).forEach(o=>{t[o]={...t[o],...ct(r[o])}}),t),{})}function iv({vars:e,varsResolver:t,theme:r,props:o,stylesCtx:n,selector:i,themeName:a,headless:s}){return nv([s?{}:t?.(r,o,n),...a.map(l=>r.components?.[l]?.vars?.(r,o,n)),e?.(r,o,n)])?.[i]}function av({theme:e,themeName:t,selector:r,options:o,props:n,stylesCtx:i,rootSelector:a,styles:s,style:l,vars:c,varsResolver:m,headless:d,withStylesTransform:p}){return{...!p&&ov({theme:e,themeName:t,props:n,stylesCtx:i,selector:r}),...!p&&no({theme:e,styles:s,props:n,stylesCtx:i})[r],...!p&&no({theme:e,styles:o?.styles,props:o?.props||n,stylesCtx:i})[r],...iv({theme:e,props:n,stylesCtx:i,vars:c,varsResolver:m,selector:r,themeName:t,headless:d}),...a===r?ll({style:l,theme:e}):null,...ll({style:o?.style,theme:e})}}import"react";import"react/jsx-runtime";import"@mantine/hooks";function sv({props:e,stylesCtx:t,themeName:r}){let o=ve(),n=Wm()?.();return{getTransformedStyles:a=>n?[...a.map(l=>n(l,{props:e,theme:o,ctx:t})),...r.map(l=>n(o.components[l]?.styles,{props:e,theme:o,ctx:t}))].filter(Boolean):[],withStylesTransform:!!n}}function I({name:e,classes:t,props:r,stylesCtx:o,className:n,style:i,rootSelector:a="root",unstyled:s,classNames:l,styles:c,vars:m,varsResolver:d}){let p=ve(),u=jm(),f=Lm(),h=$m(),v=(Array.isArray(e)?e:[e]).filter(y=>y),{withStylesTransform:b,getTransformedStyles:x}=sv({props:r,stylesCtx:o,themeName:v});return(y,w)=>({className:rv({theme:p,options:w,themeName:v,selector:y,classNamesPrefix:u,classNames:l,classes:t,unstyled:s,className:n,rootSelector:a,props:r,stylesCtx:o,withStaticClasses:f,headless:h,transformedStyles:x([w?.styles,c])}),style:av({theme:p,themeName:v,selector:y,options:w,props:r,stylesCtx:o,rootSelector:a,styles:c,style:i,vars:m,varsResolver:d,headless:h,withStylesTransform:b})})}function a5(e,t){if(e.startsWith("var("))return`color-mix(in srgb, ${e}, white ${t*100}%)`;let{r,g:o,b:n,a:i}=Rr(e),a=s=>Math.round(s+(255-s)*t);return`rgba(${a(r)}, ${a(o)}, ${a(n)}, ${i})`}function Je(e,t){return typeof e=="boolean"?e:t.autoContrast}import{useRef as nd,useContext as s5,useCallback as l5,useEffect as c5}from"react";import{useColorScheme as m5}from"@mantine/hooks";import"react/jsx-runtime";function lv(e){let t=document.createElement("style");return t.setAttribute("data-mantine-styles","inline"),t.innerHTML="*, *::before, *::after {transition: none !important;}",t.setAttribute("data-mantine-disable-transition","true"),e&&t.setAttribute("nonce",e),document.head.appendChild(t),()=>document.querySelectorAll("[data-mantine-disable-transition]").forEach(o=>o.remove())}function id({keepTransitions:e}={}){let t=nd(oo),r=nd(-1),o=s5(No),n=Pr(),i=nd(n?.());if(!o)throw new Error("[@mantine/core] MantineProvider was not found in tree");let a=d=>{o.setColorScheme(d),t.current=e?()=>{}:lv(i.current),window.clearTimeout(r.current),r.current=window.setTimeout(()=>{t.current?.()},10)},s=()=>{o.clearColorScheme(),t.current=e?()=>{}:lv(i.current),window.clearTimeout(r.current),r.current=window.setTimeout(()=>{t.current?.()},10)},l=m5("light",{getInitialValueInEffect:!1}),c=o.colorScheme==="auto"?l:o.colorScheme,m=l5(()=>a(c==="light"?"dark":"light"),[a,c]);return c5(()=>()=>{t.current?.(),window.clearTimeout(r.current)},[]),{colorScheme:o.colorScheme,setColorScheme:a,clearColorScheme:s,toggleColorScheme:m}}import{useColorScheme as d5}from"@mantine/hooks";function p5(e,t={getInitialValueInEffect:!0}){let r=d5(e,t),{colorScheme:o}=id();return o==="auto"?r:o}import{jsx as u5}from"react/jsx-runtime";var f5=({defaultColorScheme:e,localStorageKey:t,forceColorScheme:r})=>r?`document.documentElement.setAttribute("data-mantine-color-scheme", '${r}');`:`try {
  var _colorScheme = window.localStorage.getItem("${t}");
  var colorScheme = _colorScheme === "light" || _colorScheme === "dark" || _colorScheme === "auto" ? _colorScheme : "${e}";
  var computedColorScheme = colorScheme !== "auto" ? colorScheme : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.setAttribute("data-mantine-color-scheme", computedColorScheme);
} catch (e) {}
`;function h5({defaultColorScheme:e="light",localStorageKey:t="mantine-color-scheme-value",forceColorScheme:r,...o}){let n=["light","dark","auto"].includes(e)?e:"light";return u5("script",{...o,"data-mantine-script":!0,dangerouslySetInnerHTML:{__html:f5({defaultColorScheme:n,localStorageKey:t,forceColorScheme:r})}})}import"react";import"react/jsx-runtime";import"@mantine/hooks";function g(e,t,r){let o=ve(),n=o.components[e]?.defaultProps,i=typeof n=="function"?n(o):n;return{...t,...i,...ct(r)}}function v5(e){return e}import"react";import"react/jsx-runtime";import"@mantine/hooks";function g5(...e){return e.reduce((t,r)=>ro(t,r),{})}import{useMediaQuery as ji}from"@mantine/hooks";var cl=["xs","sm","md","lg","xl"];function b5(e,t){if(!t)return e.base;let r=cl.indexOf(t);for(;r>=0;){if(cl[r]in e)return e[cl[r]];r-=1}return e.base}function y5(e){return e.findLastIndex(t=>t)}function x5(e,t){let r=ve(),o=ji(`(min-width: ${r.breakpoints.xs})`,!1,t),n=ji(`(min-width: ${r.breakpoints.sm})`,!1,t),i=ji(`(min-width: ${r.breakpoints.md})`,!1,t),a=ji(`(min-width: ${r.breakpoints.lg})`,!1,t),s=ji(`(min-width: ${r.breakpoints.xl})`,!1,t),c=y5([o,n,i,a,s]);return b5(e,cl[c])}var w5={suppressHydrationWarning:!0,"data-mantine-color-scheme":"light"};import{jsx as _5}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";function ml(e){return Ce(e).reduce((t,r)=>e[r]!==void 0?`${t}${Mm(r)}:${e[r]};`:t,"").trim()}function ad({selector:e,styles:t,media:r,container:o}){let n=t?ml(t):"",i=Array.isArray(r)?r.map(s=>`@media${s.query}{${e}{${ml(s.styles)}}}`):[],a=Array.isArray(o)?o.map(s=>`@container ${s.query}{${e}{${ml(s.styles)}}}`):[];return`${n?`${e}{${n}}`:""}${i.join("")}${a.join("")}`.trim()}function wt(e){let t=Pr();return _5("style",{"data-mantine-styles":"inline",nonce:t?.(),dangerouslySetInnerHTML:{__html:ad(e)}})}import"react";import"react/jsx-runtime";import"@mantine/hooks";function Qe(e){let{m:t,mx:r,my:o,mt:n,mb:i,ml:a,mr:s,me:l,ms:c,p:m,px:d,py:p,pt:u,pb:f,pl:h,pr:v,pe:b,ps:x,bd:y,bg:w,c:C,opacity:k,ff:R,fz:P,fw:A,lts:M,ta:B,lh:O,fs:j,tt:L,td:$,w:V,miw:F,maw:N,h:z,mih:E,mah:D,bgsz:H,bgp:Z,bgr:ae,bga:X,pos:J,top:se,left:U,bottom:me,right:pe,inset:ue,display:de,flex:ze,hiddenFrom:Me,visibleFrom:be,lightHidden:Fe,darkHidden:q,sx:W,...G}=e;return{styleProps:ct({m:t,mx:r,my:o,mt:n,mb:i,ml:a,mr:s,me:l,ms:c,p:m,px:d,py:p,pt:u,pb:f,pl:h,pr:v,pe:b,ps:x,bd:y,bg:w,c:C,opacity:k,ff:R,fz:P,fw:A,lts:M,ta:B,lh:O,fs:j,tt:L,td:$,w:V,miw:F,maw:N,h:z,mih:E,mah:D,bgsz:H,bgp:Z,bgr:ae,bga:X,pos:J,top:se,left:U,bottom:me,right:pe,inset:ue,display:de,flex:ze,hiddenFrom:Me,visibleFrom:be,lightHidden:Fe,darkHidden:q,sx:W}),rest:G}}var sd={m:{type:"spacing",property:"margin"},mt:{type:"spacing",property:"marginTop"},mb:{type:"spacing",property:"marginBottom"},ml:{type:"spacing",property:"marginLeft"},mr:{type:"spacing",property:"marginRight"},ms:{type:"spacing",property:"marginInlineStart"},me:{type:"spacing",property:"marginInlineEnd"},mx:{type:"spacing",property:"marginInline"},my:{type:"spacing",property:"marginBlock"},p:{type:"spacing",property:"padding"},pt:{type:"spacing",property:"paddingTop"},pb:{type:"spacing",property:"paddingBottom"},pl:{type:"spacing",property:"paddingLeft"},pr:{type:"spacing",property:"paddingRight"},ps:{type:"spacing",property:"paddingInlineStart"},pe:{type:"spacing",property:"paddingInlineEnd"},px:{type:"spacing",property:"paddingInline"},py:{type:"spacing",property:"paddingBlock"},bd:{type:"border",property:"border"},bg:{type:"color",property:"background"},c:{type:"textColor",property:"color"},opacity:{type:"identity",property:"opacity"},ff:{type:"fontFamily",property:"fontFamily"},fz:{type:"fontSize",property:"fontSize"},fw:{type:"identity",property:"fontWeight"},lts:{type:"size",property:"letterSpacing"},ta:{type:"identity",property:"textAlign"},lh:{type:"lineHeight",property:"lineHeight"},fs:{type:"identity",property:"fontStyle"},tt:{type:"identity",property:"textTransform"},td:{type:"identity",property:"textDecoration"},w:{type:"spacing",property:"width"},miw:{type:"spacing",property:"minWidth"},maw:{type:"spacing",property:"maxWidth"},h:{type:"spacing",property:"height"},mih:{type:"spacing",property:"minHeight"},mah:{type:"spacing",property:"maxHeight"},bgsz:{type:"size",property:"backgroundSize"},bgp:{type:"identity",property:"backgroundPosition"},bgr:{type:"identity",property:"backgroundRepeat"},bga:{type:"identity",property:"backgroundAttachment"},pos:{type:"identity",property:"position"},top:{type:"size",property:"top"},left:{type:"size",property:"left"},bottom:{type:"size",property:"bottom"},right:{type:"size",property:"right"},inset:{type:"size",property:"inset"},display:{type:"identity",property:"display"},flex:{type:"identity",property:"flex"}};import"react";import"react/jsx-runtime";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";function Li(e,t){let r=Le({color:e,theme:t});return r.color==="dimmed"?"var(--mantine-color-dimmed)":r.color==="bright"?"var(--mantine-color-bright)":r.variable?`var(${r.variable})`:r.color}function cv(e,t){let r=Le({color:e,theme:t});return r.isThemeColor&&r.shade===void 0?`var(--mantine-color-${r.color}-text)`:Li(e,t)}function mv(e,t){if(typeof e=="number")return T(e);if(typeof e=="string"){let[r,o,...n]=e.split(" ").filter(a=>a.trim()!==""),i=`${T(r)}`;return o&&(i+=` ${o}`),n.length>0&&(i+=` ${Li(n.join(" "),t)}`),i.trim()}return e}var dv={text:"var(--mantine-font-family)",mono:"var(--mantine-font-family-monospace)",monospace:"var(--mantine-font-family-monospace)",heading:"var(--mantine-font-family-headings)",headings:"var(--mantine-font-family-headings)"};function pv(e){return typeof e=="string"&&e in dv?dv[e]:e}import"react";import"react/jsx-runtime";import"@mantine/hooks";var S5=["h1","h2","h3","h4","h5","h6"];function uv(e,t){return typeof e=="string"&&e in t.fontSizes?`var(--mantine-font-size-${e})`:typeof e=="string"&&S5.includes(e)?`var(--mantine-${e}-font-size)`:typeof e=="number"?T(e):typeof e=="string"?T(e):e}function fv(e){return e}var C5=["h1","h2","h3","h4","h5","h6"];function hv(e,t){return typeof e=="string"&&e in t.lineHeights?`var(--mantine-line-height-${e})`:typeof e=="string"&&C5.includes(e)?`var(--mantine-${e}-line-height)`:e}import"react";import"react/jsx-runtime";import"@mantine/hooks";function vv(e){return typeof e=="number"?T(e):e}import"react";import"react/jsx-runtime";import"@mantine/hooks";function gv(e,t){if(typeof e=="number")return T(e);if(typeof e=="string"){let r=e.replace("-","");if(!(r in t.spacing))return T(e);let o=`--mantine-spacing-${r}`;return e.startsWith("-")?`calc(var(${o}) * -1)`:`var(${o})`}return e}var dl={color:Li,textColor:cv,fontSize:uv,spacing:gv,identity:fv,size:vv,lineHeight:hv,fontFamily:pv,border:mv};function bv(e){return e.replace("(min-width: ","").replace("em)","")}function yv({media:e,...t}){let o=Object.keys(e).sort((n,i)=>Number(bv(n))-Number(bv(i))).map(n=>({query:n,styles:e[n]}));return{...t,media:o}}function k5(e){if(typeof e!="object"||e===null)return!1;let t=Object.keys(e);return!(t.length===1&&t[0]==="base")}function P5(e){return typeof e=="object"&&e!==null?"base"in e?e.base:void 0:e}function R5(e){return typeof e=="object"&&e!==null?Ce(e).filter(t=>t!=="base"):[]}function z5(e,t){return typeof e=="object"&&e!==null&&t in e?e[t]:e}function $i({styleProps:e,data:t,theme:r}){return yv(Ce(e).reduce((o,n)=>{if(n==="hiddenFrom"||n==="visibleFrom"||n==="sx")return o;let i=t[n],a=Array.isArray(i.property)?i.property:[i.property],s=P5(e[n]);if(!k5(e[n]))return a.forEach(c=>{o.inlineStyles[c]=dl[i.type](s,r)}),o;o.hasResponsiveStyles=!0;let l=R5(e[n]);return a.forEach(c=>{s&&(o.styles[c]=dl[i.type](s,r)),l.forEach(m=>{let d=`(min-width: ${r.breakpoints[m]})`;o.media[d]={...o.media[d],[c]:dl[i.type](z5(e[n],m),r)}})}),o},{hasResponsiveStyles:!1,styles:{},inlineStyles:{},media:{}}))}import{useId as T5}from"react";function $t(){return`__m__-${T5().replace(/:/g,"")}`}function yn(e,t){return Array.isArray(e)?[...e].reduce((r,o)=>({...r,...yn(o,t)}),{}):typeof e=="function"?e(t):e??{}}import{jsxs as E5,Fragment as A5,jsx as _v}from"react/jsx-runtime";import{forwardRef as M5}from"react";function N5(e){return e}import"@mantine/hooks";function xv(e){return e.startsWith("data-")?e:`data-${e}`}function I5(e){return Object.keys(e).reduce((t,r)=>{let o=e[r];return o===void 0||o===""||o===!1||o===null||(t[xv(r)]=e[r]),t},{})}function ld(e){return e?typeof e=="string"?{[xv(e)]:!0}:Array.isArray(e)?[...e].reduce((t,r)=>({...t,...ld(r)}),{}):I5(e):null}function cd(e,t){return Array.isArray(e)?[...e].reduce((r,o)=>({...r,...cd(o,t)}),{}):typeof e=="function"?e(t):e??{}}function wv({theme:e,style:t,vars:r,styleProps:o}){let n=cd(t,e),i=cd(r,e);return{...n,...i,...o}}var Sv=M5(({component:e,style:t,__vars:r,className:o,variant:n,mod:i,size:a,hiddenFrom:s,visibleFrom:l,lightHidden:c,darkHidden:m,renderRoot:d,__size:p,...u},f)=>{let h=ve(),v=e||"div",{styleProps:b,rest:x}=Qe(u),w=Hm()?.()?.(b.sx),C=$t(),k=$i({styleProps:b,theme:h,data:sd}),R={ref:f,style:wv({theme:h,style:t,vars:r,styleProps:k.inlineStyles}),className:Se(o,w,{[C]:k.hasResponsiveStyles,"mantine-light-hidden":c,"mantine-dark-hidden":m,[`mantine-hidden-from-${s}`]:s,[`mantine-visible-from-${l}`]:l}),"data-variant":n,"data-size":Ei(a)?void 0:a||void 0,size:p,...ld(i),...x};return E5(A5,{children:[k.hasResponsiveStyles&&_v(wt,{selector:`.${C}`,styles:k.styles,media:k.media}),typeof d=="function"?d(R):_v(v,{...R})]})});Sv.displayName="@mantine/core/Box";var S=Sv;import{jsx as Cv}from"react/jsx-runtime";import{forwardRef as md}from"react";function dd(e){return e}function Hi(e){let t=e;return r=>{let o=md((n,i)=>Cv(t,{...r,...n,ref:i}));return o.extend=t.extend,o.displayName=`WithProps(${t.displayName})`,o}}function _(e){let t=md(e);return t.extend=dd,t.withProps=r=>{let o=md((n,i)=>Cv(t,{...r,...n,ref:i}));return o.extend=t.extend,o.displayName=`WithProps(${t.displayName})`,o},t}import{jsx as D5}from"react/jsx-runtime";import{forwardRef as kv}from"react";function we(e){let t=kv(e);return t.withProps=r=>{let o=kv((n,i)=>D5(t,{...r,...n,ref:i}));return o.extend=t.extend,o.displayName=`WithProps(${t.displayName})`,o},t.extend=dd,t}import{jsx as O5}from"react/jsx-runtime";import{createContext as B5,useContext as F5,useState as V5}from"react";import{useIsomorphicEffect as j5}from"@mantine/hooks";var pd=B5({dir:"ltr",toggleDirection:()=>{},setDirection:()=>{}});function $e(){return F5(pd)}function L5({children:e,initialDirection:t="ltr",detectDirection:r=!0}){let[o,n]=V5(t),i=s=>{n(s),document.documentElement.setAttribute("dir",s)},a=()=>i(o==="ltr"?"rtl":"ltr");return j5(()=>{if(r){let s=document.documentElement.getAttribute("dir");(s==="rtl"||s==="ltr")&&i(s)}},[]),O5(pd.Provider,{value:{dir:o,toggleDirection:a,setDirection:i},children:e})}import{jsx as Rv}from"react/jsx-runtime";import{useReducedMotion as Y5}from"@mantine/hooks";import"react";import $5,{useRef as H5,useState as W5}from"react";import{flushSync as G5}from"react-dom";import{useDidUpdate as K5,mergeRefs as U5}from"@mantine/hooks";function q5(e){if(!e||typeof e=="string")return 0;let t=e/36;return Math.round((4+15*t**.25+t/5)*10)}function ud(e){return e?.current?e.current.scrollHeight:"auto"}var Wi=typeof window<"u"&&window.requestAnimationFrame;function Pv({transitionDuration:e,transitionTimingFunction:t="ease",onTransitionEnd:r=()=>{},opened:o}){let n=H5(null),i=0,a={height:0,overflow:"hidden"},[s,l]=W5(o?{}:a),c=f=>{G5(()=>l(f))},m=f=>{c(h=>({...h,...f}))};function d(f){let h=e||q5(f);return{transition:`height ${h}ms ${t}, opacity ${h}ms ${t}`}}K5(()=>{typeof Wi=="function"&&Wi(o?()=>{m({willChange:"height",display:"block",overflow:"hidden"}),Wi(()=>{let f=ud(n);m({...d(f),height:f})})}:()=>{let f=ud(n);m({...d(f),willChange:"height",height:f}),Wi(()=>m({height:i,overflow:"hidden"}))})},[o]);let p=f=>{if(!(f.target!==n.current||f.propertyName!=="height"))if(o){let h=ud(n);h===s.height?c({}):m({height:h}),r()}else s.height===i&&(c(a),r())};function u({style:f={},refKey:h="ref",...v}={}){let b=v[h],x={"aria-hidden":!o,...v,[h]:U5(n,b),onTransitionEnd:p,style:{boxSizing:"border-box",...f,...s}};return $5.version.startsWith("18")?o||(x.inert=""):x.inert=!o,x}return u}var X5={transitionDuration:200,transitionTimingFunction:"ease",animateOpacity:!0},xn=_((e,t)=>{let{children:r,in:o,transitionDuration:n,transitionTimingFunction:i,style:a,onTransitionEnd:s,animateOpacity:l,...c}=g("Collapse",X5,e),m=ve(),d=Y5(),u=(m.respectReducedMotion?d:!1)?0:n,f=Pv({opened:o,transitionDuration:u,transitionTimingFunction:i,onTransitionEnd:s});return u===0?o?Rv(S,{...c,children:r}):null:Rv(S,{...f({style:{opacity:o||!l?1:0,transition:l?`opacity ${u}ms ${i}`:"none",...yn(a,m)},ref:t,...c}),children:r})});xn.displayName="@mantine/core/Collapse";import{jsxs as H_,jsx as Er}from"react/jsx-runtime";import{useState as Fd,useRef as W_,useEffect as G_}from"react";import*as oe from"react";import{useLayoutEffect as T2,useEffect as N2,useRef as I2}from"react";function ul(){return typeof window<"u"}function Ao(e){return zv(e)?(e.nodeName||"").toLowerCase():"#document"}function ot(e){var t;return(e==null||(t=e.ownerDocument)==null?void 0:t.defaultView)||window}function Ht(e){var t;return(t=(zv(e)?e.ownerDocument:e.document)||window.document)==null?void 0:t.documentElement}function zv(e){return ul()?e instanceof Node||e instanceof ot(e).Node:!1}function De(e){return ul()?e instanceof Element||e instanceof ot(e).Element:!1}function _t(e){return ul()?e instanceof HTMLElement||e instanceof ot(e).HTMLElement:!1}function pl(e){return!ul()||typeof ShadowRoot>"u"?!1:e instanceof ShadowRoot||e instanceof ot(e).ShadowRoot}function Gi(e){let{overflow:t,overflowX:r,overflowY:o,display:n}=St(e);return/auto|scroll|overlay|hidden|clip/.test(t+o+r)&&n!=="inline"&&n!=="contents"}function Tv(e){return/^(table|td|th)$/.test(Ao(e))}var fd=[":popover-open",":modal"];function Ki(e){if(typeof e.matches!="function")return!1;for(let t=0;t<fd.length;)try{if(e.matches(fd[t]))return!0;t++}catch{fd.splice(t,1)}return!1}var Z5=/transform|translate|scale|rotate|perspective|filter/,J5=/paint|layout|strict|content/,Eo=e=>!!e&&e!=="none",hd;function fl(e){let t=De(e)?St(e):e;return Eo(t.transform)||Eo(t.translate)||Eo(t.scale)||Eo(t.rotate)||Eo(t.perspective)||!wn()&&(Eo(t.backdropFilter)||Eo(t.filter))||Z5.test(t.willChange||"")||J5.test(t.contain||"")}function Nv(e){let t=ir(e);for(;_t(t)&&!ar(t);){if(fl(t))return t;if(Ki(t))return null;t=ir(t)}return null}function wn(){return hd==null&&(hd=typeof CSS<"u"&&CSS.supports&&CSS.supports("-webkit-backdrop-filter","none")),hd}function ar(e){return/^(html|body|#document)$/.test(Ao(e))}function St(e){return ot(e).getComputedStyle(e)}function hl(e){return De(e)?{scrollLeft:e.scrollLeft,scrollTop:e.scrollTop}:{scrollLeft:e.scrollX,scrollTop:e.scrollY}}function ir(e){if(Ao(e)==="html")return e;let t=e.assignedSlot||e.parentNode||pl(e)&&e.host||Ht(e);return pl(t)?t.host:t}function Iv(e){let t=ir(e);return ar(t)?(e.ownerDocument||e).body||Ht(e):_t(t)&&Gi(t)?t:Iv(t)}function dt(e,t,r){var o;t===void 0&&(t=[]),r===void 0&&(r=!0);let n=Iv(e),i=n===((o=e.ownerDocument)==null?void 0:o.body)||n===Ht(e),a=ot(n);if(i){let s=vl(a);return t.concat(a,a.visualViewport||[],n&&Gi(n)?n:[],s&&r?dt(s):[])}else return t.concat(n,dt(n,[],r))}function vl(e){return e.parent&&Object.getPrototypeOf(e.parent)?e.frameElement:null}function vd(e){let t=e.activeElement;for(;((r=t)==null||(r=r.shadowRoot)==null?void 0:r.activeElement)!=null;){var r;t=t.shadowRoot.activeElement}return t}function _n(e,t){if(!e||!t)return!1;let r=t.getRootNode==null?void 0:t.getRootNode();if(e.contains(t))return!0;if(r&&pl(r)){let o=t;for(;o;){if(e===o)return!0;o=o.parentNode||o.host}}return!1}function gd(){let e=navigator.userAgentData;return e!=null&&e.platform?e.platform:navigator.platform}function bd(){let e=navigator.userAgentData;return e&&Array.isArray(e.brands)?e.brands.map(t=>{let{brand:r,version:o}=t;return r+"/"+o}).join(" "):navigator.userAgent}function Av(e){return Q5()?!1:!Ev()&&e.width===0&&e.height===0||Ev()&&e.width===1&&e.height===1&&e.pressure===0&&e.detail===0&&e.pointerType==="mouse"||e.width<1&&e.height<1&&e.pressure===0&&e.detail===0&&e.pointerType==="touch"}function Mv(){return/apple/i.test(navigator.vendor)}function Ev(){let e=/android/i;return e.test(gd())||e.test(bd())}function Dv(){return gd().toLowerCase().startsWith("mac")&&!navigator.maxTouchPoints}function Q5(){return bd().includes("jsdom/")}function gl(e,t){let r=["mouse","pen"];return t||r.push("",void 0),r.includes(e)}function Ov(e){return"nativeEvent"in e}function Bv(e){return e.matches("html,body")}function ao(e){return e?.ownerDocument||document}function bl(e,t){if(t==null)return!1;if("composedPath"in e)return e.composedPath().includes(t);let r=e;return r.target!=null&&t.contains(r.target)}function Mo(e){return"composedPath"in e?e.composedPath()[0]:e.target}var e2="input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])";function Fv(e){return _t(e)&&e.matches(e2)}var Dt=Math.min,Tt=Math.max,qi=Math.round,Yi=Math.floor,zr=e=>({x:e,y:e}),t2={left:"right",right:"left",bottom:"top",top:"bottom"};function Xi(e,t,r){return Tt(e,Dt(t,r))}function sr(e,t){return typeof e=="function"?e(t):e}function lr(e){return e.split("-")[0]}function Do(e){return e.split("-")[1]}function xl(e){return e==="x"?"y":"x"}function Zi(e){return e==="y"?"height":"width"}function Nt(e){let t=e[0];return t==="t"||t==="b"?"y":"x"}function wl(e){return xl(Nt(e))}function Vv(e,t,r){r===void 0&&(r=!1);let o=Do(e),n=wl(e),i=Zi(n),a=n==="x"?o===(r?"end":"start")?"right":"left":o==="start"?"bottom":"top";return t.reference[i]>t.floating[i]&&(a=Ui(a)),[a,Ui(a)]}function jv(e){let t=Ui(e);return[yl(e),t,yl(t)]}function yl(e){return e.includes("start")?e.replace("start","end"):e.replace("end","start")}function r2(e,t,r){return Nt(e)==="y"?t!==!!r?["left","right"]:["right","left"]:t?["top","bottom"]:["bottom","top"]}function Lv(e,t,r,o){let n=Do(e),i=r2(e,r==="start",o);return n&&(i=i.map(a=>a+"-"+n),t&&(i=i.concat(i.map(yl)))),i}function Ui(e){let t=lr(e);return t2[t]+e.slice(t.length)}function o2(e){var t,r,o,n;return{top:(t=e.top)!=null?t:0,right:(r=e.right)!=null?r:0,bottom:(o=e.bottom)!=null?o:0,left:(n=e.left)!=null?n:0}}function _l(e){return typeof e!="number"?o2(e):{top:e,right:e,bottom:e,left:e}}function so(e){let{x:t,y:r,width:o,height:n}=e;return{width:o,height:n,top:r,left:t,right:t+o,bottom:r+n,x:t,y:r}}import*as Pg from"react-dom";function $v(e,t,r){let{reference:o,floating:n}=e,i=Nt(t),a=wl(t),s=Zi(i),l=Zi(a),c=lr(t),m=Do(t),d=o[l]/2-n[l]/2;return{[i]:c==="top"||c==="left"?o[i]-n[s]:o[i]+o[s],[a]:o[a]+o[l]/2-n[l]/2+(m?d*(m==="end"?1:-1)*(r&&i==="y"?-1:1):0)}}async function Hv(e,t){var r;t===void 0&&(t={});let{x:o,y:n,platform:i,rects:a,elements:s,strategy:l}=e,{boundary:c="clippingAncestors",rootBoundary:m="viewport",elementContext:d="floating",altBoundary:p=!1,padding:u=0}=sr(t,e),f=_l(u),v=s[p?d==="floating"?"reference":"floating":d],b=so(await i.getClippingRect({element:(r=await(i.isElement==null?void 0:i.isElement(v)))==null||r?v:v.contextElement||await(i.getDocumentElement==null?void 0:i.getDocumentElement(s.floating)),boundary:c,rootBoundary:m,strategy:l})),x=d==="floating"?{x:o,y:n,width:a.floating.width,height:a.floating.height}:a.reference,y=await(i.getOffsetParent==null?void 0:i.getOffsetParent(s.floating)),w=so(i.convertOffsetParentRelativeRectToViewportRelativeRect?await i.convertOffsetParentRelativeRectToViewportRelativeRect({elements:s,rect:x,offsetParent:y,strategy:l}):x),C=x.width?w.width/x.width:0,k=x.height?w.height/x.height:0,R=await(i.isElement==null?void 0:i.isElement(y))&&await(i.getScale==null?void 0:i.getScale(y))||{x:C||k||1,y:k||C||1};return{top:(b.top-w.top+f.top)/R.y,bottom:(w.bottom-b.bottom+f.bottom)/R.y,left:(b.left-w.left+f.left)/R.x,right:(w.right-b.right+f.right)/R.x}}var n2=50,Wv=async(e,t,r)=>{let{placement:o="bottom",strategy:n="absolute",middleware:i=[],platform:a}=r,s=a.detectOverflow?a:{...a,detectOverflow:Hv},l=await(a.isRTL==null?void 0:a.isRTL(t)),c=await a.getElementRects({reference:e,floating:t,strategy:n}),{x:m,y:d}=$v(c,o,l),p=o,u=0,f={};for(let h=0;h<i.length;h++){let v=i[h];if(!v)continue;let{name:b,fn:x}=v,{x:y,y:w,data:C,reset:k}=await x({x:m,y:d,initialPlacement:o,placement:p,strategy:n,middlewareData:f,rects:c,platform:s,elements:{reference:e,floating:t}});m=y??m,d=w??d,f[b]={...f[b],...C},k&&u<n2&&(u++,typeof k=="object"&&(k.placement&&(p=k.placement),k.rects&&(c=k.rects===!0?await a.getElementRects({reference:e,floating:t,strategy:n}):k.rects),{x:m,y:d}=$v(c,p,l)),h=-1)}return{x:m,y:d,placement:p,strategy:n,middlewareData:f}},Gv=e=>({name:"arrow",options:e,async fn(t){let{placement:r,rects:o,platform:n,elements:i,middlewareData:a}=t,{element:s,padding:l=0}=sr(e,t)||{};if(s==null)return{};let c=_l(l),m=wl(r),d=Zi(m),p=await n.getDimensions(s),u=m==="y",f=u?"top":"left",h=u?"bottom":"right",v=u?"clientHeight":"clientWidth",b=o.reference[d]+o.reference[m]-t[m]-o.floating[d],x=t[m]-o.reference[m],y=await(n.getOffsetParent==null?void 0:n.getOffsetParent(s)),w=y?y[v]:0;(!w||!await(n.isElement==null?void 0:n.isElement(y)))&&(w=i.floating[v]||o.floating[d]);let C=b/2-x/2,k=w/2-p[d]/2-1,R=Dt(c[f],k),P=Dt(c[h],k),A=w-p[d]-P,M=w/2-p[d]/2+C,B=Xi(R,M,A),O=!a.arrow&&Do(r)!=null&&M!==B&&o.reference[d]/2-(M<R?R:P)-p[d]/2<0,j=O?M<R?M-R:M-A:0;return{[m]:t[m]+j,data:{[m]:B,centerOffset:M-B-j,...O&&{alignmentOffset:j}},reset:O}}});var Kv=function(e){return e===void 0&&(e={}),{name:"flip",options:e,async fn(t){var r,o;let{placement:n,middlewareData:i,rects:a,initialPlacement:s,platform:l,elements:c}=t,{mainAxis:m=!0,crossAxis:d=!0,fallbackPlacements:p,fallbackStrategy:u="bestFit",fallbackAxisSideDirection:f="none",flipAlignment:h=!0,...v}=sr(e,t);if((r=i.arrow)!=null&&r.alignmentOffset)return{};let b=lr(n),x=Nt(s),y=lr(s)===s,w=await(l.isRTL==null?void 0:l.isRTL(c.floating)),C=p||(y||!h?[Ui(s)]:jv(s)),k=f!=="none";!p&&k&&C.push(...Lv(s,h,f,w));let R=[s,...C],P=await l.detectOverflow(t,v),A=[],M=((o=i.flip)==null?void 0:o.overflows)||[];if(m&&A.push(P[b]),d){let L=Vv(n,a,w);A.push(P[L[0]],P[L[1]])}if(M=[...M,{placement:n,overflows:A}],!A.every(L=>L<=0)){var B,O;let L=(((B=i.flip)==null?void 0:B.index)||0)+1,$=R[L];if($&&(!(d==="alignment"?x!==Nt($):!1)||M.every(N=>Nt(N.placement)===x?N.overflows[0]>0:!0)))return{data:{index:L,overflows:M},reset:{placement:$}};let V=(O=M.filter(F=>F.overflows[0]<=0).sort((F,N)=>F.overflows[1]-N.overflows[1])[0])==null?void 0:O.placement;if(!V)if(u==="bestFit"){var j;V=(j=M.filter(F=>{let N=Nt(F.placement);return!k||N===x||N==="y"}).map(F=>[F.placement,F.overflows.reduce((N,z)=>N+(z>0?z:0),0)]).sort((F,N)=>F[1]-N[1])[0])==null?void 0:j[0]}else u==="initialPlacement"&&(V=s);if(n!==V)return{reset:{placement:V}}}return{}}}};function yd(e,t,r,o){return so({x:e,y:t,width:r-e,height:o-t})}function Uv(e){return yd(Dt(...e.map(t=>t.left)),Dt(...e.map(t=>t.top)),Tt(...e.map(t=>t.right)),Tt(...e.map(t=>t.bottom)))}function i2(e){let t=e.slice().sort((n,i)=>n.y-i.y),r=[],o=null;for(let n=0;n<t.length;n++){let i=t[n];!o||i.y-o.y>o.height/2?r.push([i]):r[r.length-1].push(i),o=i}return r.map(Uv)}var qv=function(e){return e===void 0&&(e={}),{name:"inline",options:e,async fn(t){let{placement:r,elements:o,rects:n,platform:i,strategy:a}=t,{padding:s=2,x:l,y:c}=sr(e,t),m=Array.from(await(i.getClientRects==null?void 0:i.getClientRects(o.reference))||[]);if(!m.length)return{};let d=i2(m),p=Uv(m),u=_l(s);function f(){if(d.length===2&&(d[0].left>d[1].right||d[1].left>d[0].right)&&l!=null&&c!=null)return d.find(v=>l>v.left-u.left&&l<v.right+u.right&&c>v.top-u.top&&c<v.bottom+u.bottom)||p;if(d.length>=2){if(Nt(r)==="y"){let w=d[0],C=d[d.length-1],{left:k,right:R}=lr(r)==="top"?w:C;return yd(k,w.top,R,C.bottom)}let v=lr(r)==="left",b=Tt(...d.map(w=>w.right)),x=Dt(...d.map(w=>w.left)),y=d.filter(w=>v?w.left===x:w.right===b);return yd(x,y[0].top,b,y[y.length-1].bottom)}return p}let h=await i.getElementRects({reference:{getBoundingClientRect:f},floating:o.floating,strategy:a});return n.reference.x!==h.reference.x||n.reference.y!==h.reference.y||n.reference.width!==h.reference.width||n.reference.height!==h.reference.height?{reset:{rects:h}}:{}}}},Yv=new Set(["left","top"]);async function a2(e,t){let{placement:r,platform:o,elements:n}=e,i=await(o.isRTL==null?void 0:o.isRTL(n.floating)),a=lr(r),s=Do(r),l=Nt(r)==="y",c=Yv.has(a)?-1:1,m=i&&l?-1:1,d=sr(t,e),p,u=0,f;return typeof d=="number"?p=d:(p=d.mainAxis||0,u=d.crossAxis||0,f=d.alignmentAxis),s&&typeof f=="number"&&(u=s==="end"?f*-1:f),l?{x:u*m,y:p*c}:{x:p*c,y:u*m}}var Xv=function(e){return e===void 0&&(e=0),{name:"offset",options:e,async fn(t){var r,o;let{x:n,y:i,placement:a,middlewareData:s}=t,l=await a2(t,e);return a===((r=s.offset)==null?void 0:r.placement)&&(o=s.arrow)!=null&&o.alignmentOffset?{}:{x:n+l.x,y:i+l.y,data:{...l,placement:a}}}}},Zv=function(e){return e===void 0&&(e={}),{name:"shift",options:e,async fn(t){let{x:r,y:o,placement:n,platform:i}=t,{mainAxis:a=!0,crossAxis:s=!1,limiter:l={fn:b=>{let{x,y}=b;return{x,y}}},...c}=sr(e,t),m=await i.detectOverflow(t,c),d=Nt(n),p=xl(d),u=t[p],f=t[d],h=(b,x)=>Xi(x+m[b==="y"?"top":"left"],x,x-m[b==="y"?"bottom":"right"]);a&&(u=h(p,u)),s&&(f=h(d,f));let v=l.fn({...t,[p]:u,[d]:f});return{...v,data:{x:v.x-r,y:v.y-o,enabled:{[p]:a,[d]:s}}}}}},Jv=function(e){return e===void 0&&(e={}),{options:e,fn(t){let{placement:r,rects:o,middlewareData:n}=t,{offset:i=0,mainAxis:a=!0,crossAxis:s=!0}=sr(e,t),l=Nt(r),c=xl(l),m=t[c],d=t[l],p=sr(i,t),{mainAxis:u=0,crossAxis:f=0}=typeof p=="number"?{mainAxis:p}:p;if(a){let v=c==="y"?"height":"width",b=o.reference[c]-o.floating[v]+u,x=o.reference[c]+o.reference[v]-u;m<b?m=b:m>x&&(m=x)}if(s){var h;let v=c==="y"?"width":"height",b=Yv.has(lr(r)),x=((h=n.offset)==null?void 0:h[l])||0,y=o.reference[l]-o.floating[v]+(b?x:f),w=o.reference[l]+o.reference[v]+(b?-f:x);d<y?d=y:d>w&&(d=w)}return{[c]:m,[l]:d}}}},Qv=function(e){return e===void 0&&(e={}),{name:"size",options:e,async fn(t){let{placement:r,rects:o,platform:n,elements:i}=t,{apply:a=()=>{},...s}=sr(e,t),l=await n.detectOverflow(t,s),c=lr(r),m=Do(r),d=Nt(r)==="y",{width:p,height:u}=o.floating,f,h;d?(f=c,h=m===(await(n.isRTL==null?void 0:n.isRTL(i.floating))?"start":"end")?"left":"right"):(h=c,f=m==="end"?"top":"bottom");let v=u-l.top-l.bottom,b=p-l.left-l.right,x=Dt(u-l[f],v),y=Dt(p-l[h],b),w=t.middlewareData.shift,C=!w,k=x,R=y;w!=null&&w.enabled.x&&(R=b),w!=null&&w.enabled.y&&(k=v),C&&!m&&(d?R=p-2*Tt(l.left,l.right):k=u-2*Tt(l.top,l.bottom)),await a({...t,availableWidth:R,availableHeight:k});let P=await n.getDimensions(i.floating);return p!==P.width||u!==P.height?{reset:{rects:!0}}:{}}}};function rg(e){let t=St(e),r=parseFloat(t.width)||0,o=parseFloat(t.height)||0,n=_t(e),i=n?e.offsetWidth:r,a=n?e.offsetHeight:o,s=qi(r)!==i||qi(o)!==a;return s&&(r=i,o=a),{width:r,height:o,$:s}}function wd(e){return De(e)?e:e.contextElement}function Ji(e){let t=wd(e);if(!_t(t))return zr(1);let r=t.getBoundingClientRect(),{width:o,height:n,$:i}=rg(t),a=(i?qi(r.width):r.width)/o,s=(i?qi(r.height):r.height)/n;return{x:a&&Number.isFinite(a)?a:1,y:s&&Number.isFinite(s)?s:1}}var s2=zr(0);function og(e){let t=ot(e);return!wn()||!t.visualViewport?s2:{x:t.visualViewport.offsetLeft,y:t.visualViewport.offsetTop}}function l2(e,t,r){return t===void 0&&(t=!1),!!r&&t&&r===ot(e)}function Qi(e,t,r,o){t===void 0&&(t=!1),r===void 0&&(r=!1);let n=e.getBoundingClientRect(),i=wd(e),a=t&&(!o||De(o))?Ji(o||e):zr(1),s=l2(i,r,o)?og(i):zr(0),l=(n.left+s.x)/a.x,c=(n.top+s.y)/a.y,m=n.width/a.x,d=n.height/a.y;if(i&&o){let p=ot(i),u=De(o)?ot(o):o,f=p,h=vl(f);for(;h&&u!==f;){let v=Ji(h),b=h.getBoundingClientRect(),x=St(h),y=b.left+(h.clientLeft+parseFloat(x.paddingLeft))*v.x,w=b.top+(h.clientTop+parseFloat(x.paddingTop))*v.y;l*=v.x,c*=v.y,m*=v.x,d*=v.y,l+=y,c+=w,f=ot(h),h=vl(f)}}return so({width:m,height:d,x:l,y:c})}function Sl(e){return e.currentCSSZoom||1}function Cl(e,t){return t===void 0&&(t=e.getBoundingClientRect()),t.left+e.scrollLeft}function ng(e,t){let r=e.getBoundingClientRect(),o=r.left+t.scrollLeft-Cl(e,r),n=r.top+t.scrollTop;return{x:o,y:n}}function c2(e){let{elements:t,rect:r,offsetParent:o,strategy:n}=e,i=n==="fixed",a=Ht(o);if(o===a)return r;let s={scrollLeft:0,scrollTop:0},l=zr(1),c=0,m=0,d=_t(o);if((d||!i)&&((Ao(o)!=="body"||Gi(a))&&(s=hl(o)),d)){let u=Qi(o);l=Ji(o),c=u.x+o.clientLeft*l.x,m=u.y+o.clientTop*l.y}let p=!d&&!i?ng(a,s):zr(0);return!De(o)&&t&&(l=zr(Sl(t.floating))),{width:r.width*l.x,height:r.height*l.y,x:r.x*l.x-s.scrollLeft*(d?l.x:1)+c+p.x,y:r.y*l.y-s.scrollTop*(d?l.y:1)+m+p.y}}function m2(e){return e.getClientRects?Array.from(e.getClientRects()):[]}function d2(e){let t=hl(e),r=e.ownerDocument.body||e,o=Tt(e.scrollWidth,e.clientWidth,r.scrollWidth,r.clientWidth),n=Tt(e.scrollHeight,e.clientHeight,r.scrollHeight,r.clientHeight),i=-t.scrollLeft+Cl(e),a=-t.scrollTop;return St(r).direction==="rtl"&&(i+=Tt(e.clientWidth,r.clientWidth)-o),{width:o,height:n,x:i,y:a}}var p2=25;function u2(e,t,r){r===void 0&&(r="viewport");let o=r==="layoutViewport",n=ot(e),i=Ht(e),a=n.visualViewport,s=i.clientWidth,l=i.clientHeight,c=0,m=0;if(a){let f=!wn()||t==="fixed";o?f||(c=-a.offsetLeft,m=-a.offsetTop):(s=a.width,l=a.height,f&&(c=a.offsetLeft,m=a.offsetTop))}let d=i.getBoundingClientRect(),p=Cl(i,d),u=n.document.compatMode==="BackCompat"?s-i.clientWidth:i.clientWidth-i.offsetWidth*Sl(i);if(p<=0&&u>0&&u/Sl(i.ownerDocument.body||i)<=p2){let f=St(i).scrollbarGutter;f&&f!=="auto"&&(s-=u)}return{width:s,height:l,x:c,y:m}}function f2(e,t){let r=Qi(e,!0,t==="fixed"),o=r.top+e.clientTop,n=r.left+e.clientLeft,i=Ji(e),a=e.clientWidth*i.x,s=e.clientHeight*i.y,l=n*i.x,c=o*i.y;return{width:a,height:s,x:l,y:c}}function eg(e,t,r){let o;if(t==="viewport"||t==="layoutViewport")o=u2(e,r,t);else if(t==="document")o=d2(Ht(e));else if(De(t))o=f2(t,r);else{let n=og(e);o={x:t.x-n.x,y:t.y-n.y,width:t.width,height:t.height}}return so(o)}function h2(e,t){let r=t.get(e);if(r)return r;let o=dt(e,[],!1).filter(s=>De(s)&&!ar(s)),n=null,i=St(e).position==="fixed",a=i?ir(e):e;for(;De(a)&&!ar(a);){let s=St(a),l=fl(a),c=n?n.position:i?"fixed":"";if(!l&&(c==="fixed"||c==="absolute"&&s.position==="static")?o=o.filter(d=>d!==a):n=s,Ki(a)){let d=dt(a,[],!1);o=o.filter(p=>!d.includes(p));break}a=ir(a)}return t.set(e,o),o}function v2(e){let{element:t,boundary:r,rootBoundary:o,strategy:n}=e,a=[...r==="clippingAncestors"?Ki(t)?[]:h2(t,this._c):[].concat(r),o],s=eg(t,a[0],n),l=s.top,c=s.right,m=s.bottom,d=s.left;for(let p=1;p<a.length;p++){let u=eg(t,a[p],n);l=Tt(u.top,l),c=Dt(u.right,c),m=Dt(u.bottom,m),d=Tt(u.left,d)}return{width:c-d,height:m-l,x:d,y:l}}function g2(e){let{width:t,height:r}=rg(e);return{width:t,height:r}}function b2(e,t,r,o){let n=_t(t),i=Ht(t),a=r==="fixed",s=Qi(e,!0,a,t),l={scrollLeft:0,scrollTop:0},c=0,m=0;if((n||!a)&&((Ao(t)!=="body"||Gi(i))&&(l=hl(t)),n)){let u=Qi(t,!0,a,t);c=u.x+t.clientLeft,m=u.y+t.clientTop}n||(c=Cl(i));let d=!n&&!a?ng(i,l):zr(0),p=De(t)?1:Sl(o);return{x:(s.left+l.scrollLeft-c-d.x)/p,y:(s.top+l.scrollTop-m-d.y)/p,width:s.width/p,height:s.height/p}}function xd(e){return St(e).position==="static"}function tg(e,t){if(!_t(e)||St(e).position==="fixed")return null;if(t)return t(e);let r=e.offsetParent;return Ht(e)===r&&(r=r.ownerDocument.body),r}function ig(e,t){let r=ot(e);if(Ki(e))return r;if(!_t(e)){let n=ir(e);for(;n&&!ar(n);){if(De(n)&&!xd(n))return n;n=ir(n)}return r}let o=tg(e,t);for(;o&&Tv(o)&&xd(o);)o=tg(o,t);return o&&ar(o)&&xd(o)&&!fl(o)?r:o||Nv(e)||r}var y2=async function(e){let t=this.getOffsetParent||ig,r=this.getDimensions,o=await r(e.floating);return{reference:b2(e.reference,await t(e.floating),e.strategy,e.floating),floating:{x:0,y:0,width:o.width,height:o.height}}};function x2(e){return St(e).direction==="rtl"}var _d={convertOffsetParentRelativeRectToViewportRelativeRect:c2,getDocumentElement:Ht,getClippingRect:v2,getOffsetParent:ig,getElementRects:y2,getClientRects:m2,getDimensions:g2,getScale:Ji,isElement:De,isRTL:x2};function ag(e,t){return e.x===t.x&&e.y===t.y&&e.width===t.width&&e.height===t.height}function w2(e,t,r){let o=null,n,i=Ht(e);function a(){var m;clearTimeout(n),(m=o)==null||m.disconnect(),o=null}function s(m,d){m===void 0&&(m=!1),d===void 0&&(d=1),a();let p=e.getBoundingClientRect(),{left:u,top:f,width:h,height:v}=p;if(m||t(),!h||!v)return;let b=Yi(f),x=Yi(i.clientWidth-(u+h)),y=Yi(i.clientHeight-(f+v)),w=Yi(u),k={rootMargin:-b+"px "+-x+"px "+-y+"px "+-w+"px",threshold:Xi(0,d,1)||1},R=!0;function P(A){let M=A[0].intersectionRatio;if(!ag(p,e.getBoundingClientRect()))return s();if(M!==d){if(!R)return s();M?s(!1,M):n=setTimeout(()=>{s(!1,1e-7)},1e3)}R=!1}try{o=new IntersectionObserver(P,{...k,root:i.ownerDocument})}catch{o=new IntersectionObserver(P,k)}o.observe(e)}let l=ot(e),c=()=>s(r);return l.addEventListener("resize",c),s(!0),()=>{l.removeEventListener("resize",c),a()}}function kl(e,t,r,o){o===void 0&&(o={});let{ancestorScroll:n=!0,ancestorResize:i=!0,elementResize:a=typeof ResizeObserver=="function",layoutShift:s=typeof IntersectionObserver=="function",animationFrame:l=!1}=o,c=wd(e),m=n||i?[...c?dt(c):[],...t?dt(t):[]]:[];m.forEach(C=>{n&&C.addEventListener("scroll",r),i&&C.addEventListener("resize",r)});let d=c&&s?w2(c,r,i):null,p=-1,u=null,f=-1,h=-1,v=!1;a&&(u=new ResizeObserver(C=>{let k=!1,R=!1;C.forEach(P=>{let{target:A,contentRect:M}=P;if(A!==t){k=!0,R=!0;return}v&&(v=!1,k=!0);let{width:B,height:O}=M;(B!==f||O!==h)&&(k=!0),f=B,h=O}),k&&(u&&t&&(u.unobserve(t),cancelAnimationFrame(p),p=requestAnimationFrame(()=>{var P;(P=u)==null||P.observe(t)}),v=R),r())}),c&&!l&&u.observe(c),t&&u.observe(t));let b,x=null,y=!1;l&&w();function w(){let C=Qi(e);x&&!ag(x,C)&&r(),x=C,y||(b=requestAnimationFrame(w))}return r(),()=>{var C;m.forEach(k=>{n&&k.removeEventListener("scroll",r),i&&k.removeEventListener("resize",r)}),d?.(),(C=u)==null||C.disconnect(),u=null,l&&(y=!0,cancelAnimationFrame(b))}}var sg=Xv;var lg=Zv,cg=Kv,mg=Qv;var dg=Gv,pg=qv,ug=Jv,Pl=(e,t,r)=>{let o=new Map,n=r??{},i={..._d,...n.platform,_c:o};return Wv(e,t,{...n,platform:i})};import*as Xe from"react";import{useLayoutEffect as _2}from"react";import*as gg from"react-dom";var S2=typeof document<"u",C2=function(){},Rl=S2?_2:C2;function zl(e,t){if(e===t)return!0;if(typeof e!=typeof t)return!1;if(typeof e=="function"&&e.toString()===t.toString())return!0;let r,o,n;if(e&&t&&typeof e=="object"){if(Array.isArray(e)){if(r=e.length,r!==t.length)return!1;for(o=r;o--!==0;)if(!zl(e[o],t[o]))return!1;return!0}if(n=Object.keys(e),r=n.length,r!==Object.keys(t).length)return!1;for(o=r;o--!==0;)if(!{}.hasOwnProperty.call(t,n[o]))return!1;for(o=r;o--!==0;){let i=n[o];if(!(i==="_owner"&&e.$$typeof)&&!zl(e[i],t[i]))return!1}return!0}return e!==e&&t!==t}function bg(e){return typeof window>"u"?1:(e.ownerDocument.defaultView||window).devicePixelRatio||1}function fg(e,t){let r=bg(e);return Math.round(t*r)/r}var k2={...Xe},P2=k2.useInsertionEffect||(e=>e());function hg(e){let t=Xe.useRef(e);return P2(()=>{t.current=e}),t}function yg(e){e===void 0&&(e={});let{placement:t="bottom",strategy:r="absolute",middleware:o=[],platform:n,elements:{reference:i,floating:a}={},transform:s=!0,whileElementsMounted:l,open:c}=e,[m,d]=Xe.useState({x:0,y:0,strategy:r,placement:t,middlewareData:{},isPositioned:!1}),[p,u]=Xe.useState(o);zl(p,o)||u(o);let[f,h]=Xe.useState(null),[v,b]=Xe.useState(null),x=Xe.useCallback(N=>{N!==k.current&&(k.current=N,h(N))},[]),y=Xe.useCallback(N=>{N!==R.current&&(R.current=N,b(N))},[]),w=i||f,C=a||v,k=Xe.useRef(null),R=Xe.useRef(null),P=Xe.useRef(m),A=l!=null,M=hg(l),B=hg({placement:t,strategy:r,middleware:p,...n&&{platform:n},open:c}),O=Xe.useCallback(()=>{!k.current||!R.current||Pl(k.current,R.current,B.current).then(N=>{let z={...N,isPositioned:B.current.open!==!1};j.current&&!zl(P.current,z)&&(P.current=z,gg.flushSync(()=>{d(z)}))})},[B]);Rl(()=>{c===!1&&P.current.isPositioned&&(P.current.isPositioned=!1,d(N=>({...N,isPositioned:!1})))},[c]);let j=Xe.useRef(!1);Rl(()=>(j.current=!0,()=>{j.current=!1}),[]);let L=Xe.useRef(!1);Rl(()=>{if(w&&(k.current=w),C&&(R.current=C),w&&C){if(L.current=!0,M.current)return M.current(w,C,O);O()}},[w,C,O,M,A]),Rl(()=>{w&&C&&!L.current&&O(),L.current=!1},[w,C,O,A,t,r,p]);let $=Xe.useMemo(()=>({reference:k,floating:R,setReference:x,setFloating:y}),[x,y]),V=Xe.useMemo(()=>({reference:w,floating:C}),[w,C]),F=Xe.useMemo(()=>{let N={position:r,left:0,top:0};if(!V.floating)return N;let z=fg(V.floating,m.x),E=fg(V.floating,m.y);return s?{...N,transform:"translate("+z+"px, "+E+"px)",...bg(V.floating)>=1.5&&{willChange:"transform"}}:{position:r,left:z,top:E}},[r,s,V.floating,m.x,m.y]);return Xe.useMemo(()=>({...m,update:O,refs:$,elements:V,floatingStyles:F}),[m,O,$,V,F])}function R2(e){return{}.hasOwnProperty.call(e,"current")}var z2=e=>({name:"arrow",options:e,fn(t){let{element:r,padding:o}=typeof e=="function"?e(t):e,n=r&&R2(r)?r.current:r;return n?dg({element:n,padding:o}).fn(t):{}}}),Oo=e=>(t,r)=>({...e(t),options:[t,r]}),Sn=Oo(sg),Bo=Oo(lg),Tl=Oo(ug),Fo=Oo(cg),Sd=Oo(mg);var lo=Oo(pg),ea=Oo(z2);function Rg(e){return oe.useMemo(()=>e.every(t=>t==null)?null:t=>{e.forEach(r=>{typeof r=="function"?r(t):r!=null&&(r.current=t)})},e)}var zg={...oe},E2=zg.useInsertionEffect,A2=E2||(e=>e());function Tr(e){let t=oe.useRef(()=>{});return A2(()=>{t.current=e}),oe.useCallback(function(){for(var r=arguments.length,o=new Array(r),n=0;n<r;n++)o[n]=arguments[n];return t.current==null?void 0:t.current(...o)},[])}var M2="ArrowUp",D2="ArrowDown",O2="ArrowLeft",B2="ArrowRight";var cr=typeof document<"u"?T2:N2;var F2=[O2,B2],V2=[M2,D2],VV=[...F2,...V2];var xg=!1,j2=0,wg=()=>"floating-ui-"+Math.random().toString(36).slice(2,6)+j2++;function L2(){let[e,t]=oe.useState(()=>xg?wg():void 0);return cr(()=>{e==null&&t(wg())},[]),oe.useEffect(()=>{xg=!0},[]),e}var $2=zg.useId,Tg=$2||L2;function H2(){let e=new Map;return{emit(t,r){var o;(o=e.get(t))==null||o.forEach(n=>n(r))},on(t,r){e.set(t,[...e.get(t)||[],r])},off(t,r){var o;e.set(t,((o=e.get(t))==null?void 0:o.filter(n=>n!==r))||[])}}}var W2=oe.createContext(null),G2=oe.createContext(null),zd=()=>{var e;return((e=oe.useContext(W2))==null?void 0:e.id)||null},Td=()=>oe.useContext(G2);function Nd(e){return"data-floating-ui-"+e}function Cd(e){let t=I2(e);return cr(()=>{t.current=e}),t}var _g=Nd("safe-polygon");function Nl(e,t,r){return r&&!gl(r)?0:typeof e=="number"?e:e?.[t]}function Ng(e,t){t===void 0&&(t={});let{open:r,onOpenChange:o,dataRef:n,events:i,elements:a}=e,{enabled:s=!0,delay:l=0,handleClose:c=null,mouseOnly:m=!1,restMs:d=0,move:p=!0}=t,u=Td(),f=zd(),h=Cd(c),v=Cd(l),b=Cd(r),x=oe.useRef(),y=oe.useRef(-1),w=oe.useRef(),C=oe.useRef(-1),k=oe.useRef(!0),R=oe.useRef(!1),P=oe.useRef(()=>{}),A=oe.useRef(!1),M=oe.useCallback(()=>{var F;let N=(F=n.current.openEvent)==null?void 0:F.type;return N?.includes("mouse")&&N!=="mousedown"},[n]);oe.useEffect(()=>{if(!s)return;function F(N){let{open:z}=N;z||(clearTimeout(y.current),clearTimeout(C.current),k.current=!0,A.current=!1)}return i.on("openchange",F),()=>{i.off("openchange",F)}},[s,i]),oe.useEffect(()=>{if(!s||!h.current||!r)return;function F(z){M()&&o(!1,z,"hover")}let N=ao(a.floating).documentElement;return N.addEventListener("mouseleave",F),()=>{N.removeEventListener("mouseleave",F)}},[a.floating,r,o,s,h,M]);let B=oe.useCallback(function(F,N,z){N===void 0&&(N=!0),z===void 0&&(z="hover");let E=Nl(v.current,"close",x.current);E&&!w.current?(clearTimeout(y.current),y.current=window.setTimeout(()=>o(!1,F,z),E)):N&&(clearTimeout(y.current),o(!1,F,z))},[v,o]),O=Tr(()=>{P.current(),w.current=void 0}),j=Tr(()=>{if(R.current){let F=ao(a.floating).body;F.style.pointerEvents="",F.removeAttribute(_g),R.current=!1}}),L=Tr(()=>n.current.openEvent?["click","mousedown"].includes(n.current.openEvent.type):!1);oe.useEffect(()=>{if(!s)return;function F(D){if(clearTimeout(y.current),k.current=!1,m&&!gl(x.current)||d>0&&!Nl(v.current,"open"))return;let H=Nl(v.current,"open",x.current);H?y.current=window.setTimeout(()=>{b.current||o(!0,D,"hover")},H):r||o(!0,D,"hover")}function N(D){if(L())return;P.current();let H=ao(a.floating);if(clearTimeout(C.current),A.current=!1,h.current&&n.current.floatingContext){r||clearTimeout(y.current),w.current=h.current({...n.current.floatingContext,tree:u,x:D.clientX,y:D.clientY,onClose(){j(),O(),L()||B(D,!0,"safe-polygon")}});let ae=w.current;H.addEventListener("mousemove",ae),P.current=()=>{H.removeEventListener("mousemove",ae)};return}(x.current!=="touch"||!_n(a.floating,D.relatedTarget))&&B(D)}function z(D){L()||n.current.floatingContext&&(h.current==null||h.current({...n.current.floatingContext,tree:u,x:D.clientX,y:D.clientY,onClose(){j(),O(),L()||B(D)}})(D))}if(De(a.domReference)){var E;let D=a.domReference;return r&&D.addEventListener("mouseleave",z),(E=a.floating)==null||E.addEventListener("mouseleave",z),p&&D.addEventListener("mousemove",F,{once:!0}),D.addEventListener("mouseenter",F),D.addEventListener("mouseleave",N),()=>{var H;r&&D.removeEventListener("mouseleave",z),(H=a.floating)==null||H.removeEventListener("mouseleave",z),p&&D.removeEventListener("mousemove",F),D.removeEventListener("mouseenter",F),D.removeEventListener("mouseleave",N)}}},[a,s,e,m,d,p,B,O,j,o,r,b,u,v,h,n,L]),cr(()=>{var F;if(s&&r&&(F=h.current)!=null&&F.__options.blockPointerEvents&&M()){R.current=!0;let z=a.floating;if(De(a.domReference)&&z){var N;let E=ao(a.floating).body;E.setAttribute(_g,"");let D=a.domReference,H=u==null||(N=u.nodesRef.current.find(Z=>Z.id===f))==null||(N=N.context)==null?void 0:N.elements.floating;return H&&(H.style.pointerEvents=""),E.style.pointerEvents="none",D.style.pointerEvents="auto",z.style.pointerEvents="auto",()=>{E.style.pointerEvents="",D.style.pointerEvents="",z.style.pointerEvents=""}}}},[s,r,f,a,u,h,M]),cr(()=>{r||(x.current=void 0,A.current=!1,O(),j())},[r,O,j]),oe.useEffect(()=>()=>{O(),clearTimeout(y.current),clearTimeout(C.current),j()},[s,a.domReference,O,j]);let $=oe.useMemo(()=>{function F(N){x.current=N.pointerType}return{onPointerDown:F,onPointerEnter:F,onMouseMove(N){let{nativeEvent:z}=N;function E(){!k.current&&!b.current&&o(!0,z,"hover")}m&&!gl(x.current)||r||d===0||A.current&&N.movementX**2+N.movementY**2<2||(clearTimeout(C.current),x.current==="touch"?E():(A.current=!0,C.current=window.setTimeout(E,d)))}}},[m,o,r,b,d]),V=oe.useMemo(()=>({onMouseEnter(){clearTimeout(y.current)},onMouseLeave(F){L()||B(F.nativeEvent,!1)}}),[B,L]);return oe.useMemo(()=>s?{reference:$,floating:V}:{},[s,$,V])}var Rd=()=>{},Ig=oe.createContext({delay:0,initialDelay:0,timeoutMs:0,currentId:null,setCurrentId:Rd,setState:Rd,isInstantPhase:!1}),K2=()=>oe.useContext(Ig);function Eg(e){let{children:t,delay:r,timeoutMs:o=0}=e,[n,i]=oe.useReducer((l,c)=>({...l,...c}),{delay:r,timeoutMs:o,initialDelay:r,currentId:null,isInstantPhase:!1}),a=oe.useRef(null),s=oe.useCallback(l=>{i({currentId:l})},[]);return cr(()=>{n.currentId?a.current===null?a.current=n.currentId:n.isInstantPhase||i({isInstantPhase:!0}):(n.isInstantPhase&&i({isInstantPhase:!1}),a.current=null)},[n.currentId,n.isInstantPhase]),oe.createElement(Ig.Provider,{value:oe.useMemo(()=>({...n,setState:i,setCurrentId:s}),[n,s])},t)}function Ag(e,t){t===void 0&&(t={});let{open:r,onOpenChange:o,floatingId:n}=e,{id:i,enabled:a=!0}=t,s=i??n,l=K2(),{currentId:c,setCurrentId:m,initialDelay:d,setState:p,timeoutMs:u}=l;return cr(()=>{a&&c&&(p({delay:{open:1,close:Nl(d,"close")}}),c!==s&&o(!1))},[a,s,o,p,c,d]),cr(()=>{function f(){o(!1),p({delay:d,currentId:null})}if(a&&c&&!r&&c===s){if(u){let h=window.setTimeout(f,u);return()=>{clearTimeout(h)}}f()}},[a,r,p,c,s,o,d,u]),cr(()=>{a&&(m===Rd||!r||m(s))},[a,r,m,s]),l}function kd(e,t){let r=e.filter(n=>{var i;return n.parentId===t&&((i=n.context)==null?void 0:i.open)}),o=r;for(;o.length;)o=e.filter(n=>{var i;return(i=o)==null?void 0:i.some(a=>{var s;return n.parentId===a.id&&((s=n.context)==null?void 0:s.open)})}),r=r.concat(o);return r}var U2="data-floating-ui-focusable";var q2={pointerdown:"onPointerDown",mousedown:"onMouseDown",click:"onClick"},Y2={pointerdown:"onPointerDownCapture",mousedown:"onMouseDownCapture",click:"onClickCapture"},Sg=e=>{var t,r;return{escapeKey:typeof e=="boolean"?e:(t=e?.escapeKey)!=null?t:!1,outsidePress:typeof e=="boolean"?e:(r=e?.outsidePress)!=null?r:!0}};function Mg(e,t){t===void 0&&(t={});let{open:r,onOpenChange:o,elements:n,dataRef:i}=e,{enabled:a=!0,escapeKey:s=!0,outsidePress:l=!0,outsidePressEvent:c="pointerdown",referencePress:m=!1,referencePressEvent:d="pointerdown",ancestorScroll:p=!1,bubbles:u,capture:f}=t,h=Td(),v=Tr(typeof l=="function"?l:()=>!1),b=typeof l=="function"?v:l,x=oe.useRef(!1),y=oe.useRef(!1),{escapeKey:w,outsidePress:C}=Sg(u),{escapeKey:k,outsidePress:R}=Sg(f),P=oe.useRef(!1),A=Tr($=>{var V;if(!r||!a||!s||$.key!=="Escape"||P.current)return;let F=(V=i.current.floatingContext)==null?void 0:V.nodeId,N=h?kd(h.nodesRef.current,F):[];if(!w&&($.stopPropagation(),N.length>0)){let z=!0;if(N.forEach(E=>{var D;if((D=E.context)!=null&&D.open&&!E.context.dataRef.current.__escapeKeyBubbles){z=!1;return}}),!z)return}o(!1,Ov($)?$.nativeEvent:$,"escape-key")}),M=Tr($=>{var V;let F=()=>{var N;A($),(N=Mo($))==null||N.removeEventListener("keydown",F)};(V=Mo($))==null||V.addEventListener("keydown",F)}),B=Tr($=>{var V;let F=x.current;x.current=!1;let N=y.current;if(y.current=!1,c==="click"&&N||F||typeof b=="function"&&!b($))return;let z=Mo($),E="["+Nd("inert")+"]",D=ao(n.floating).querySelectorAll(E),H=De(z)?z:null;for(;H&&!ar(H);){let J=ir(H);if(ar(J)||!De(J))break;H=J}if(D.length&&De(z)&&!Bv(z)&&!_n(z,n.floating)&&Array.from(D).every(J=>!_n(H,J)))return;if(_t(z)&&L){let J=z.clientWidth>0&&z.scrollWidth>z.clientWidth,se=z.clientHeight>0&&z.scrollHeight>z.clientHeight,U=se&&$.offsetX>z.clientWidth;if(se&&St(z).direction==="rtl"&&(U=$.offsetX<=z.offsetWidth-z.clientWidth),U||J&&$.offsetY>z.clientHeight)return}let Z=(V=i.current.floatingContext)==null?void 0:V.nodeId,ae=h&&kd(h.nodesRef.current,Z).some(J=>{var se;return bl($,(se=J.context)==null?void 0:se.elements.floating)});if(bl($,n.floating)||bl($,n.domReference)||ae)return;let X=h?kd(h.nodesRef.current,Z):[];if(X.length>0){let J=!0;if(X.forEach(se=>{var U;if((U=se.context)!=null&&U.open&&!se.context.dataRef.current.__outsidePressBubbles){J=!1;return}}),!J)return}o(!1,$,"outside-press")}),O=Tr($=>{var V;let F=()=>{var N;B($),(N=Mo($))==null||N.removeEventListener(c,F)};(V=Mo($))==null||V.addEventListener(c,F)});oe.useEffect(()=>{if(!r||!a)return;i.current.__escapeKeyBubbles=w,i.current.__outsidePressBubbles=C;let $=-1;function V(D){o(!1,D,"ancestor-scroll")}function F(){window.clearTimeout($),P.current=!0}function N(){$=window.setTimeout(()=>{P.current=!1},wn()?5:0)}let z=ao(n.floating);s&&(z.addEventListener("keydown",k?M:A,k),z.addEventListener("compositionstart",F),z.addEventListener("compositionend",N)),b&&z.addEventListener(c,R?O:B,R);let E=[];return p&&(De(n.domReference)&&(E=dt(n.domReference)),De(n.floating)&&(E=E.concat(dt(n.floating))),!De(n.reference)&&n.reference&&n.reference.contextElement&&(E=E.concat(dt(n.reference.contextElement)))),E=E.filter(D=>{var H;return D!==((H=z.defaultView)==null?void 0:H.visualViewport)}),E.forEach(D=>{D.addEventListener("scroll",V,{passive:!0})}),()=>{s&&(z.removeEventListener("keydown",k?M:A,k),z.removeEventListener("compositionstart",F),z.removeEventListener("compositionend",N)),b&&z.removeEventListener(c,R?O:B,R),E.forEach(D=>{D.removeEventListener("scroll",V)}),window.clearTimeout($)}},[i,n,s,b,c,r,o,p,a,w,C,A,k,M,B,R,O]),oe.useEffect(()=>{x.current=!1},[b,c]);let j=oe.useMemo(()=>({onKeyDown:A,[q2[d]]:$=>{m&&o(!1,$.nativeEvent,"reference-press")}}),[A,o,m,d]),L=oe.useMemo(()=>({onKeyDown:A,onMouseDown(){y.current=!0},onMouseUp(){y.current=!0},[Y2[c]]:()=>{x.current=!0}}),[A,c]);return oe.useMemo(()=>a?{reference:j,floating:L}:{},[a,j,L])}function X2(e){let{open:t=!1,onOpenChange:r,elements:o}=e,n=Tg(),i=oe.useRef({}),[a]=oe.useState(()=>H2()),s=zd()!=null,[l,c]=oe.useState(o.reference),m=Tr((u,f,h)=>{i.current.openEvent=u?f:void 0,a.emit("openchange",{open:u,event:f,reason:h,nested:s}),r?.(u,f,h)}),d=oe.useMemo(()=>({setPositionReference:c}),[]),p=oe.useMemo(()=>({reference:l||o.reference||null,floating:o.floating||null,domReference:o.reference}),[l,o.reference,o.floating]);return oe.useMemo(()=>({dataRef:i,open:t,onOpenChange:m,elements:p,events:a,floatingId:n,refs:d}),[t,m,p,a,n,d])}function Cn(e){e===void 0&&(e={});let{nodeId:t}=e,r=X2({...e,elements:{reference:null,floating:null,...e.elements}}),o=e.rootContext||r,n=o.elements,[i,a]=oe.useState(null),[s,l]=oe.useState(null),m=n?.domReference||i,d=oe.useRef(null),p=Td();cr(()=>{m&&(d.current=m)},[m]);let u=yg({...e,elements:{...n,...s&&{reference:s}}}),f=oe.useCallback(y=>{let w=De(y)?{getBoundingClientRect:()=>y.getBoundingClientRect(),contextElement:y}:y;l(w),u.refs.setReference(w)},[u.refs]),h=oe.useCallback(y=>{(De(y)||y===null)&&(d.current=y,a(y)),(De(u.refs.reference.current)||u.refs.reference.current===null||y!==null&&!De(y))&&u.refs.setReference(y)},[u.refs]),v=oe.useMemo(()=>({...u.refs,setReference:h,setPositionReference:f,domReference:d}),[u.refs,h,f]),b=oe.useMemo(()=>({...u.elements,domReference:m}),[u.elements,m]),x=oe.useMemo(()=>({...u,...o,refs:v,elements:b,nodeId:t}),[u,v,b,t,o]);return cr(()=>{o.dataRef.current.floatingContext=x;let y=p?.nodesRef.current.find(w=>w.id===t);y&&(y.context=x)}),oe.useMemo(()=>({...u,context:x,refs:v,elements:b}),[u,v,b,x])}function Dg(e,t){t===void 0&&(t={});let{open:r,onOpenChange:o,events:n,dataRef:i,elements:a}=e,{enabled:s=!0,visibleOnly:l=!0}=t,c=oe.useRef(!1),m=oe.useRef(),d=oe.useRef(!0);oe.useEffect(()=>{if(!s)return;let u=ot(a.domReference);function f(){!r&&_t(a.domReference)&&a.domReference===vd(ao(a.domReference))&&(c.current=!0)}function h(){d.current=!0}return u.addEventListener("blur",f),u.addEventListener("keydown",h,!0),()=>{u.removeEventListener("blur",f),u.removeEventListener("keydown",h,!0)}},[a.domReference,r,s]),oe.useEffect(()=>{if(!s)return;function u(f){let{reason:h}=f;(h==="reference-press"||h==="escape-key")&&(c.current=!0)}return n.on("openchange",u),()=>{n.off("openchange",u)}},[n,s]),oe.useEffect(()=>()=>{clearTimeout(m.current)},[]);let p=oe.useMemo(()=>({onPointerDown(u){Av(u.nativeEvent)||(d.current=!1)},onMouseLeave(){c.current=!1},onFocus(u){if(c.current)return;let f=Mo(u.nativeEvent);if(l&&De(f))try{if(Mv()&&Dv())throw Error();if(!f.matches(":focus-visible"))return}catch{if(!d.current&&!Fv(f))return}o(!0,u.nativeEvent,"focus")},onBlur(u){c.current=!1;let f=u.relatedTarget,h=u.nativeEvent,v=De(f)&&f.hasAttribute(Nd("focus-guard"))&&f.getAttribute("data-type")==="outside";m.current=window.setTimeout(()=>{var b;let x=vd(a.domReference?a.domReference.ownerDocument:document);!f&&x===a.domReference||_n((b=i.current.floatingContext)==null?void 0:b.refs.floating.current,x)||_n(a.domReference,x)||v||o(!1,h,"focus")})}}),[i,a.domReference,o,l]);return oe.useMemo(()=>s?{reference:p}:{},[s,p])}var Cg="active",kg="selected";function Pd(e,t,r){let o=new Map,n=r==="item",i=e;if(n&&e){let{[Cg]:a,[kg]:s,...l}=e;i=l}return{...r==="floating"&&{tabIndex:-1,[U2]:""},...i,...t.map(a=>{let s=a?a[r]:null;return typeof s=="function"?e?s(e):null:s}).concat(e).reduce((a,s)=>(s&&Object.entries(s).forEach(l=>{let[c,m]=l;if(!(n&&[Cg,kg].includes(c)))if(c.indexOf("on")===0){if(o.has(c)||o.set(c,[]),typeof m=="function"){var d;(d=o.get(c))==null||d.push(m),a[c]=function(){for(var p,u=arguments.length,f=new Array(u),h=0;h<u;h++)f[h]=arguments[h];return(p=o.get(c))==null?void 0:p.map(v=>v(...f)).find(v=>v!==void 0)}}}else a[c]=m}),a),{})}}function Og(e){e===void 0&&(e=[]);let t=e.map(s=>s?.reference),r=e.map(s=>s?.floating),o=e.map(s=>s?.item),n=oe.useCallback(s=>Pd(s,e,"reference"),t),i=oe.useCallback(s=>Pd(s,e,"floating"),r),a=oe.useCallback(s=>Pd(s,e,"item"),o);return oe.useMemo(()=>({getReferenceProps:n,getFloatingProps:i,getItemProps:a}),[n,i,a])}var Z2=new Map([["select","listbox"],["combobox","listbox"],["label",!1]]);function Bg(e,t){var r;t===void 0&&(t={});let{open:o,floatingId:n}=e,{enabled:i=!0,role:a="dialog"}=t,s=(r=Z2.get(a))!=null?r:a,l=Tg(),m=zd()!=null,d=oe.useMemo(()=>s==="tooltip"||a==="label"?{["aria-"+(a==="label"?"labelledby":"describedby")]:o?n:void 0}:{"aria-expanded":o?"true":"false","aria-haspopup":s==="alertdialog"?"dialog":s,"aria-controls":o?n:void 0,...s==="listbox"&&{role:"combobox"},...s==="menu"&&{id:l},...s==="menu"&&m&&{role:"menuitem"},...a==="select"&&{"aria-autocomplete":"none"},...a==="combobox"&&{"aria-autocomplete":"list"}},[s,n,m,o,l,a]),p=oe.useMemo(()=>{let f={id:n,...s&&{role:s}};return s==="tooltip"||a==="label"?f:{...f,...s==="menu"&&{"aria-labelledby":l}}},[s,n,l,a]),u=oe.useCallback(f=>{let{active:h,selected:v}=f,b={role:"option",...h&&{id:n+"-option"}};switch(a){case"select":return{...b,"aria-selected":h&&v};case"combobox":return{...b,...h&&{"aria-selected":!0}}}return{}},[n,a]);return oe.useMemo(()=>i?{reference:d,floating:p,item:u}:{},[i,d,p,u])}import"@mantine/hooks";import{jsx as jg}from"react/jsx-runtime";import{forwardRef as Lg,useState as Vg}from"react";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Fg,Ye]=ye("ScrollArea.Root component was not found in tree");import{useCallbackRef as J2,useIsomorphicEffect as Q2}from"@mantine/hooks";function Nr(e,t){let r=J2(t);Q2(()=>{let o=0;if(e){let n=new ResizeObserver(()=>{cancelAnimationFrame(o),o=window.requestAnimationFrame(r)});return n.observe(e),()=>{window.cancelAnimationFrame(o),n.unobserve(e)}}},[e,r])}var e_=Lg((e,t)=>{let{style:r,...o}=e,n=Ye(),[i,a]=Vg(0),[s,l]=Vg(0),c=!!(i&&s);return Nr(n.scrollbarX,()=>{let m=n.scrollbarX?.offsetHeight||0;n.onCornerHeightChange(m),l(m)}),Nr(n.scrollbarY,()=>{let m=n.scrollbarY?.offsetWidth||0;n.onCornerWidthChange(m),a(m)}),c?jg("div",{...o,ref:t,style:{...r,width:i,height:s}}):null}),$g=Lg((e,t)=>{let r=Ye(),o=!!(r.scrollbarX&&r.scrollbarY);return r.type!=="scroll"&&o?jg(e_,{...e,ref:t}):null});import{jsx as Hg}from"react/jsx-runtime";import{forwardRef as t_,useState as Ir}from"react";import{useMergedRef as r_}from"@mantine/hooks";var o_={scrollHideDelay:1e3,type:"hover"},Id=t_((e,t)=>{let r=g("ScrollAreaRoot",o_,e),{type:o,scrollHideDelay:n,scrollbars:i,...a}=r,[s,l]=Ir(null),[c,m]=Ir(null),[d,p]=Ir(null),[u,f]=Ir(null),[h,v]=Ir(null),[b,x]=Ir(0),[y,w]=Ir(0),[C,k]=Ir(!1),[R,P]=Ir(!1),A=r_(t,M=>l(M));return Hg(Fg,{value:{type:o,scrollHideDelay:n,scrollArea:s,viewport:c,onViewportChange:m,content:d,onContentChange:p,scrollbarX:u,onScrollbarXChange:f,scrollbarXEnabled:C,onScrollbarXEnabledChange:k,scrollbarY:h,onScrollbarYChange:v,scrollbarYEnabled:R,onScrollbarYEnabledChange:P,onCornerWidthChange:x,onCornerHeightChange:w},children:Hg(S,{...a,ref:A,__vars:{"--sa-corner-width":i!=="xy"?"0px":`${b}px`,"--sa-corner-height":i!=="xy"?"0px":`${y}px`}})})});Id.displayName="@mantine/core/ScrollAreaRoot";import{jsx as Dl}from"react/jsx-runtime";import{forwardRef as D_,useEffect as O_}from"react";import{jsx as S_}from"react/jsx-runtime";import{forwardRef as C_,useState as k_}from"react";import{useDebouncedCallback as P_}from"@mantine/hooks";import{jsx as Yg}from"react/jsx-runtime";import{forwardRef as w_,useRef as Xg,useState as __}from"react";import"@mantine/hooks";function Il(e,t){let r=e/t;return Number.isNaN(r)?0:r}function co(e){let t=Il(e.viewport,e.content),r=e.scrollbar.paddingStart+e.scrollbar.paddingEnd,o=(e.scrollbar.size-r)*t;return Math.max(o,18)}function El(e,t){return r=>{if(e[0]===e[1]||t[0]===t[1])return t[0];let o=(t[1]-t[0])/(e[1]-e[0]);return t[0]+o*(r-e[0])}}function n_(e,[t,r]){return Math.min(r,Math.max(t,e))}function Ed(e,t,r="ltr"){let o=co(t),n=t.scrollbar.paddingStart+t.scrollbar.paddingEnd,i=t.scrollbar.size-n,a=t.content-t.viewport,s=i-o,l=r==="ltr"?[0,a]:[a*-1,0],c=n_(e,l);return El([0,a],[0,s])(c)}function Wg(e,t,r,o="ltr"){let n=co(r),i=n/2,a=t||i,s=n-a,l=r.scrollbar.paddingStart+a,c=r.scrollbar.size-r.scrollbar.paddingEnd-s,m=r.content-r.viewport,d=o==="ltr"?[0,m]:[m*-1,0];return El([l,c],d)(e)}import{jsx as c_}from"react/jsx-runtime";import{forwardRef as m_,useState as d_,useRef as p_,useEffect as u_}from"react";import{useMergedRef as f_}from"@mantine/hooks";function Al(e,t){return e>0&&e<t}function Wt(e){return e?parseInt(e,10):0}import{jsx as Kg}from"react/jsx-runtime";import{forwardRef as i_,useState as a_,useRef as Ug,useEffect as qg}from"react";import{useMergedRef as s_,useCallbackRef as ta,useDebouncedCallback as l_}from"@mantine/hooks";function mr(e,t,{checkForDefaultPrevented:r=!0}={}){return o=>{e?.(o),(r===!1||!o.defaultPrevented)&&t?.(o)}}import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Gg,Ad]=ye("ScrollAreaScrollbar was not found in tree");var Ml=i_((e,t)=>{let{sizes:r,hasThumb:o,onThumbChange:n,onThumbPointerUp:i,onThumbPointerDown:a,onThumbPositionChange:s,onDragScroll:l,onWheelScroll:c,onResize:m,...d}=e,p=Ye(),[u,f]=a_(null),h=s_(t,P=>f(P)),v=Ug(null),b=Ug(""),{viewport:x}=p,y=r.content-r.viewport,w=ta(c),C=ta(s),k=l_(m,10),R=P=>{if(v.current){let A=P.clientX-v.current.left,M=P.clientY-v.current.top;l({x:A,y:M})}};return qg(()=>{let P=A=>{let M=A.target;u?.contains(M)&&w(A,y)};return document.addEventListener("wheel",P,{passive:!1}),()=>document.removeEventListener("wheel",P,{passive:!1})},[x,u,y,w]),qg(C,[r,C]),Nr(u,k),Nr(p.content,k),Kg(Gg,{value:{scrollbar:u,hasThumb:o,onThumbChange:ta(n),onThumbPointerUp:ta(i),onThumbPositionChange:C,onThumbPointerDown:ta(a)},children:Kg("div",{...d,ref:h,"data-mantine-scrollbar":!0,style:{position:"absolute",...d.style},onPointerDown:mr(e.onPointerDown,P=>{P.preventDefault(),P.button===0&&(P.target.setPointerCapture(P.pointerId),v.current=u.getBoundingClientRect(),b.current=document.body.style.webkitUserSelect,document.body.style.webkitUserSelect="none",R(P))}),onPointerMove:mr(e.onPointerMove,R),onPointerUp:mr(e.onPointerUp,P=>{let A=P.target;A.hasPointerCapture(P.pointerId)&&(P.preventDefault(),A.releasePointerCapture(P.pointerId))}),onLostPointerCapture:()=>{document.body.style.webkitUserSelect=b.current,v.current=null}})})});var Md=m_((e,t)=>{let{sizes:r,onSizesChange:o,style:n,...i}=e,a=Ye(),[s,l]=d_(),c=p_(null),m=f_(t,c,a.onScrollbarXChange);return u_(()=>{c.current&&l(getComputedStyle(c.current))},[c]),c_(Ml,{"data-orientation":"horizontal",...i,ref:m,sizes:r,style:{...n,"--sa-thumb-width":`${co(r)}px`},onThumbPointerDown:d=>e.onThumbPointerDown(d.x),onDragScroll:d=>e.onDragScroll(d.x),onWheelScroll:(d,p)=>{if(a.viewport){let u=a.viewport.scrollLeft+d.deltaX;e.onWheelScroll(u),Al(u,p)&&d.preventDefault()}},onResize:()=>{c.current&&a.viewport&&s&&o({content:a.viewport.scrollWidth,viewport:a.viewport.offsetWidth,scrollbar:{size:c.current.clientWidth,paddingStart:Wt(s.paddingLeft),paddingEnd:Wt(s.paddingRight)}})}})});Md.displayName="@mantine/core/ScrollAreaScrollbarX";import{jsx as h_}from"react/jsx-runtime";import{forwardRef as v_,useState as g_,useRef as b_,useEffect as y_}from"react";import{useMergedRef as x_}from"@mantine/hooks";var Dd=v_((e,t)=>{let{sizes:r,onSizesChange:o,style:n,...i}=e,a=Ye(),[s,l]=g_(),c=b_(null),m=x_(t,c,a.onScrollbarYChange);return y_(()=>{c.current&&l(window.getComputedStyle(c.current))},[]),h_(Ml,{...i,"data-orientation":"vertical",ref:m,sizes:r,style:{"--sa-thumb-height":`${co(r)}px`,...n},onThumbPointerDown:d=>e.onThumbPointerDown(d.y),onDragScroll:d=>e.onDragScroll(d.y),onWheelScroll:(d,p)=>{if(a.viewport){let u=a.viewport.scrollTop+d.deltaY;e.onWheelScroll(u),Al(u,p)&&d.preventDefault()}},onResize:()=>{c.current&&a.viewport&&s&&o({content:a.viewport.scrollHeight,viewport:a.viewport.offsetHeight,scrollbar:{size:c.current.clientHeight,paddingStart:Wt(s.paddingTop),paddingEnd:Wt(s.paddingBottom)}})}})});Dd.displayName="@mantine/core/ScrollAreaScrollbarY";var Vo=w_((e,t)=>{let{orientation:r="vertical",...o}=e,{dir:n}=$e(),i=Ye(),a=Xg(null),s=Xg(0),[l,c]=__({content:0,viewport:0,scrollbar:{size:0,paddingStart:0,paddingEnd:0}}),m=Il(l.viewport,l.content),d={...o,sizes:l,onSizesChange:c,hasThumb:m>0&&m<1,onThumbChange:u=>{a.current=u},onThumbPointerUp:()=>{s.current=0},onThumbPointerDown:u=>{s.current=u}},p=(u,f)=>Wg(u,s.current,l,f);return r==="horizontal"?Yg(Md,{...d,ref:t,onThumbPositionChange:()=>{if(i.viewport&&a.current){let u=i.viewport.scrollLeft,f=Ed(u,l,n);a.current.style.transform=`translate3d(${f}px, 0, 0)`}},onWheelScroll:u=>{i.viewport&&(i.viewport.scrollLeft=u)},onDragScroll:u=>{i.viewport&&(i.viewport.scrollLeft=p(u,n))}}):r==="vertical"?Yg(Dd,{...d,ref:t,onThumbPositionChange:()=>{if(i.viewport&&a.current){let u=i.viewport.scrollTop,f=Ed(u,l);l.scrollbar.size===0?a.current.style.setProperty("--thumb-opacity","0"):a.current.style.setProperty("--thumb-opacity","1"),a.current.style.transform=`translate3d(0, ${f}px, 0)`}},onWheelScroll:u=>{i.viewport&&(i.viewport.scrollTop=u)},onDragScroll:u=>{i.viewport&&(i.viewport.scrollTop=p(u))}}):null});Vo.displayName="@mantine/core/ScrollAreaScrollbarVisible";var ra=C_((e,t)=>{let r=Ye(),{forceMount:o,...n}=e,[i,a]=k_(!1),s=e.orientation==="horizontal",l=P_(()=>{if(r.viewport){let c=r.viewport.offsetWidth<r.viewport.scrollWidth,m=r.viewport.offsetHeight<r.viewport.scrollHeight;a(s?c:m)}},10);return Nr(r.viewport,l),Nr(r.content,l),o||i?S_(Vo,{"data-state":i?"visible":"hidden",...n,ref:t}):null});ra.displayName="@mantine/core/ScrollAreaScrollbarAuto";import{jsx as R_}from"react/jsx-runtime";import{forwardRef as z_,useState as T_,useEffect as N_}from"react";var Od=z_((e,t)=>{let{forceMount:r,...o}=e,n=Ye(),[i,a]=T_(!1);return N_(()=>{let{scrollArea:s}=n,l=0;if(s){let c=()=>{window.clearTimeout(l),a(!0)},m=()=>{l=window.setTimeout(()=>a(!1),n.scrollHideDelay)};return s.addEventListener("pointerenter",c),s.addEventListener("pointerleave",m),()=>{window.clearTimeout(l),s.removeEventListener("pointerenter",c),s.removeEventListener("pointerleave",m)}}},[n.scrollArea,n.scrollHideDelay]),r||i?R_(ra,{"data-state":i?"visible":"hidden",...o,ref:t}):null});Od.displayName="@mantine/core/ScrollAreaScrollbarHover";import{jsx as I_}from"react/jsx-runtime";import{forwardRef as E_,useState as A_,useEffect as Zg}from"react";import{useDebouncedCallback as M_}from"@mantine/hooks";var Jg=E_((e,t)=>{let{forceMount:r,...o}=e,n=Ye(),i=e.orientation==="horizontal",[a,s]=A_("hidden"),l=M_(()=>s("idle"),100);return Zg(()=>{if(a==="idle"){let c=window.setTimeout(()=>s("hidden"),n.scrollHideDelay);return()=>window.clearTimeout(c)}},[a,n.scrollHideDelay]),Zg(()=>{let{viewport:c}=n,m=i?"scrollLeft":"scrollTop";if(c){let d=c[m],p=()=>{let u=c[m];d!==u&&(s("scrolling"),l()),d=u};return c.addEventListener("scroll",p),()=>c.removeEventListener("scroll",p)}},[n.viewport,i,l]),r||a!=="hidden"?I_(Vo,{"data-state":a==="hidden"?"hidden":"visible",...o,ref:t,onPointerEnter:mr(e.onPointerEnter,()=>s("interacting")),onPointerLeave:mr(e.onPointerLeave,()=>s("idle"))}):null});var Ol=D_((e,t)=>{let{forceMount:r,...o}=e,n=Ye(),{onScrollbarXEnabledChange:i,onScrollbarYEnabledChange:a}=n,s=e.orientation==="horizontal";return O_(()=>(s?i(!0):a(!0),()=>{s?i(!1):a(!1)}),[s,i,a]),n.type==="hover"?Dl(Od,{...o,ref:t,forceMount:r}):n.type==="scroll"?Dl(Jg,{...o,ref:t,forceMount:r}):n.type==="auto"?Dl(ra,{...o,ref:t,forceMount:r}):n.type==="always"?Dl(Vo,{...o,ref:t}):null});Ol.displayName="@mantine/core/ScrollAreaScrollbar";import{jsx as eb}from"react/jsx-runtime";import{forwardRef as tb,useRef as B_,useEffect as F_}from"react";import{useMergedRef as V_,useDebouncedCallback as j_}from"@mantine/hooks";function Qg(e,t=()=>{}){let r={left:e.scrollLeft,top:e.scrollTop},o=0;return(function n(){let i={left:e.scrollLeft,top:e.scrollTop},a=r.left!==i.left,s=r.top!==i.top;(a||s)&&t(),r=i,o=window.requestAnimationFrame(n)})(),()=>window.cancelAnimationFrame(o)}var rb=tb((e,t)=>{let{style:r,...o}=e,n=Ye(),i=Ad(),{onThumbPositionChange:a}=i,s=V_(t,m=>i.onThumbChange(m)),l=B_(void 0),c=j_(()=>{l.current&&(l.current(),l.current=void 0)},100);return F_(()=>{let{viewport:m}=n;if(m){let d=()=>{if(c(),!l.current){let p=Qg(m,a);l.current=p,a()}};return a(),m.addEventListener("scroll",d),()=>m.removeEventListener("scroll",d)}},[n.viewport,c,a]),eb("div",{"data-state":i.hasThumb?"visible":"hidden",...o,ref:s,style:{width:"var(--sa-thumb-width)",height:"var(--sa-thumb-height)",...r},onPointerDownCapture:mr(e.onPointerDownCapture,m=>{let p=m.target.getBoundingClientRect(),u=m.clientX-p.left,f=m.clientY-p.top;i.onThumbPointerDown({x:u,y:f})}),onPointerUp:mr(e.onPointerUp,i.onThumbPointerUp)})});rb.displayName="@mantine/core/ScrollAreaThumb";var Bl=tb((e,t)=>{let{forceMount:r,...o}=e,n=Ad();return r||n.hasThumb?eb(rb,{ref:t,...o}):null});Bl.displayName="@mantine/core/ScrollAreaThumb";import{jsx as ob}from"react/jsx-runtime";import{forwardRef as L_}from"react";import{useMergedRef as $_}from"@mantine/hooks";var Bd=L_(({children:e,style:t,...r},o)=>{let n=Ye(),i=$_(o,n.onViewportChange);return ob(S,{...r,ref:i,style:{overflowX:n.scrollbarXEnabled?"scroll":"hidden",overflowY:n.scrollbarYEnabled?"scroll":"hidden",...t},children:ob("div",{style:{minWidth:"100%"},ref:n.onContentChange,children:e})})});Bd.displayName="@mantine/core/ScrollAreaViewport";var Fl={root:"m_d57069b5",viewport:"m_c0783ff9",viewportInner:"m_f8f631dd",scrollbar:"m_c44ba933",thumb:"m_d8b5e363",corner:"m_21657268"};var nb={scrollHideDelay:1e3,type:"hover",scrollbars:"xy"},K_=(e,{scrollbarSize:t,overscrollBehavior:r})=>({root:{"--scrollarea-scrollbar-size":T(t),"--scrollarea-over-scroll-behavior":r}}),It=_((e,t)=>{let r=g("ScrollArea",nb,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,scrollbarSize:l,vars:c,type:m,scrollHideDelay:d,viewportProps:p,viewportRef:u,onScrollPositionChange:f,children:h,offsetScrollbars:v,scrollbars:b,onBottomReached:x,onTopReached:y,overscrollBehavior:w,...C}=r,[k,R]=Fd(!1),[P,A]=Fd(!1),[M,B]=Fd(!1),O=I({name:"ScrollArea",props:r,classes:Fl,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:c,varsResolver:K_}),j=W_(null),L=Rg([u,j]);return G_(()=>{if(!j.current||v!=="present")return;let $=j.current,V=new ResizeObserver(()=>{let{scrollHeight:F,clientHeight:N,scrollWidth:z,clientWidth:E}=$;A(F>N),B(z>E)});return V.observe($),()=>V.disconnect()},[j,v]),H_(Id,{type:m==="never"?"always":m,scrollHideDelay:d,ref:t,scrollbars:b,...O("root"),...C,children:[Er(Bd,{...p,...O("viewport",{style:p?.style}),ref:L,"data-offset-scrollbars":v===!0?"xy":v||void 0,"data-scrollbars":b||void 0,"data-horizontal-hidden":v==="present"&&!M?"true":void 0,"data-vertical-hidden":v==="present"&&!P?"true":void 0,onScroll:$=>{p?.onScroll?.($),f?.({x:$.currentTarget.scrollLeft,y:$.currentTarget.scrollTop});let{scrollTop:V,scrollHeight:F,clientHeight:N}=$.currentTarget;V-(F-N)>=-.6&&x?.(),V===0&&y?.()},children:h}),(b==="xy"||b==="x")&&Er(Ol,{...O("scrollbar"),orientation:"horizontal","data-hidden":m==="never"||v==="present"&&!M?!0:void 0,forceMount:!0,onMouseEnter:()=>R(!0),onMouseLeave:()=>R(!1),children:Er(Bl,{...O("thumb")})}),(b==="xy"||b==="y")&&Er(Ol,{...O("scrollbar"),orientation:"vertical","data-hidden":m==="never"||v==="present"&&!P?!0:void 0,forceMount:!0,onMouseEnter:()=>R(!0),onMouseLeave:()=>R(!1),children:Er(Bl,{...O("thumb")})}),Er($g,{...O("corner"),"data-hovered":k||void 0,"data-hidden":m==="never"||void 0})]})});It.displayName="@mantine/core/ScrollArea";var Vl=_((e,t)=>{let{children:r,classNames:o,styles:n,scrollbarSize:i,scrollHideDelay:a,type:s,dir:l,offsetScrollbars:c,viewportRef:m,onScrollPositionChange:d,unstyled:p,variant:u,viewportProps:f,scrollbars:h,style:v,vars:b,onBottomReached:x,onTopReached:y,...w}=g("ScrollAreaAutosize",nb,e);return Er(S,{...w,ref:t,style:[{display:"flex",overflow:"auto"},v],children:Er(S,{style:{display:"flex",flexDirection:"column",flex:1},children:Er(It,{classNames:o,styles:n,scrollHideDelay:a,scrollbarSize:i,type:s,dir:l,offsetScrollbars:c,viewportRef:m,onScrollPositionChange:d,unstyled:p,variant:u,viewportProps:f,vars:b,scrollbars:h,onBottomReached:x,onTopReached:y,children:r})})})});It.classes=Fl;Vl.displayName="@mantine/core/ScrollAreaAutosize";Vl.classes=Fl;It.Autosize=Vl;import{jsx as U_}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Vd={root:"m_87cf2631"};var q_={__staticSelector:"UnstyledButton"},Ie=we((e,t)=>{let r=g("UnstyledButton",q_,e),{className:o,component:n="button",__staticSelector:i,unstyled:a,classNames:s,styles:l,style:c,...m}=r,d=I({name:i,props:r,classes:Vd,className:o,style:c,classNames:s,styles:l,unstyled:a});return U_(S,{...d("root",{focusable:!0}),component:n,ref:t,type:n==="button"?"button":void 0,...m})});Ie.classes=Vd;Ie.displayName="@mantine/core/UnstyledButton";import{jsx as Y_}from"react/jsx-runtime";import"react";import"@mantine/hooks";var jd={root:"m_515a97f8"};var X_={},oa=_((e,t)=>{let r=g("VisuallyHidden",X_,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,...c}=r,m=I({name:"VisuallyHidden",classes:jd,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s});return Y_(S,{component:"span",ref:t,...m("root"),...c})});oa.classes=jd;oa.displayName="@mantine/core/VisuallyHidden";import{jsx as Z_}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Ld={root:"m_1b7284a3"};var J_={},Q_=(e,{radius:t,shadow:r})=>({root:{"--paper-radius":t===void 0?void 0:ee(t),"--paper-shadow":zo(r)}}),Ar=we((e,t)=>{let r=g("Paper",J_,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,withBorder:l,vars:c,radius:m,shadow:d,variant:p,mod:u,...f}=r,h=I({name:"Paper",props:r,classes:Ld,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:c,varsResolver:Q_});return Z_(S,{ref:t,mod:[{"data-with-border":l},u],...h("root"),variant:p,...f})});Ar.classes=Ld;Ar.displayName="@mantine/core/Paper";import{jsxs as BS,jsx as Kd}from"react/jsx-runtime";import{useRef as FS,useState as yb,useCallback as Gl}from"react";import{useId as VS,useClickOutside as jS}from"@mantine/hooks";function na(e,t){if(e==="rtl"&&(t.includes("right")||t.includes("left"))){let[r,o]=t.split("-"),n=r==="right"?"left":"right";return o===void 0?n:`${n}-${o}`}return t}import{jsx as tS}from"react/jsx-runtime";import{forwardRef as rS}from"react";import"@mantine/hooks";function ib(e,t,r,o){return e==="center"||o==="center"?{top:t}:e==="end"?{bottom:r}:e==="start"?{top:r}:{}}function ab(e,t,r,o,n){return e==="center"||o==="center"?{left:t}:e==="end"?{[n==="ltr"?"right":"left"]:r}:e==="start"?{[n==="ltr"?"left":"right"]:r}:{}}var eS={bottom:"borderTopLeftRadius",left:"borderTopRightRadius",right:"borderBottomLeftRadius",top:"borderBottomRightRadius"};function sb({position:e,arrowSize:t,arrowOffset:r,arrowRadius:o,arrowPosition:n,arrowX:i,arrowY:a,dir:s}){let[l,c="center"]=e.split("-"),m={width:t,height:t,transform:"rotate(45deg)",position:"absolute",[eS[l]]:o},d=-t/2;return l==="left"?{...m,...ib(c,a,r,n),right:d,borderLeftColor:"transparent",borderBottomColor:"transparent",clipPath:"polygon(100% 0, 0 0, 100% 100%)"}:l==="right"?{...m,...ib(c,a,r,n),left:d,borderRightColor:"transparent",borderTopColor:"transparent",clipPath:"polygon(0 100%, 0 0, 100% 100%)"}:l==="top"?{...m,...ab(c,i,r,n,s),bottom:d,borderTopColor:"transparent",borderLeftColor:"transparent",clipPath:"polygon(0 100%, 100% 100%, 100% 0)"}:l==="bottom"?{...m,...ab(c,i,r,n,s),top:d,borderBottomColor:"transparent",borderRightColor:"transparent",clipPath:"polygon(0 100%, 0 0, 100% 0)"}:{}}var kn=rS(({position:e,arrowSize:t,arrowOffset:r,arrowRadius:o,arrowPosition:n,visible:i,arrowX:a,arrowY:s,style:l,...c},m)=>{let{dir:d}=$e();return i?tS("div",{...c,ref:m,style:{...l,...sb({position:e,arrowSize:t,arrowOffset:r,arrowRadius:o,arrowPosition:n,dir:d,arrowX:a,arrowY:s})}}):null});kn.displayName="@mantine/core/FloatingArrow";import{jsx as oS}from"react/jsx-runtime";import"react";import"@mantine/hooks";var $d={root:"m_9814e45f"};var nS={zIndex:Ee("modal")},iS=(e,{gradient:t,color:r,backgroundOpacity:o,blur:n,radius:i,zIndex:a})=>({root:{"--overlay-bg":t||(r!==void 0||o!==void 0)&&mt(r||"#000",o??.6)||void 0,"--overlay-filter":n?`blur(${T(n)})`:void 0,"--overlay-radius":i===void 0?void 0:ee(i),"--overlay-z-index":a?.toString()}}),dr=we((e,t)=>{let r=g("Overlay",nS,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,fixed:c,center:m,children:d,radius:p,zIndex:u,gradient:f,blur:h,color:v,backgroundOpacity:b,mod:x,...y}=r,w=I({name:"Overlay",props:r,classes:$d,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:iS});return oS(S,{ref:t,...w("root"),mod:[{center:m,fixed:c},x],...y,children:d})});dr.classes=$d;dr.displayName="@mantine/core/Overlay";import{jsx as aS,Fragment as sS}from"react/jsx-runtime";import{useState as lS,useRef as cS}from"react";import{createPortal as mS}from"react-dom";import{useIsomorphicEffect as dS,assignRef as pS}from"@mantine/hooks";function Hd(e){let t=document.createElement("div");return t.setAttribute("data-portal","true"),typeof e.className=="string"&&t.classList.add(...e.className.split(" ").filter(Boolean)),typeof e.style=="object"&&Object.assign(t.style,e.style),typeof e.id=="string"&&t.setAttribute("id",e.id),t}function uS({target:e,reuseTargetNode:t,...r}){if(e)return typeof e=="string"?document.querySelector(e)||Hd(r):e;if(t){let o=document.querySelector("[data-mantine-shared-portal-node]");if(o)return o;let n=Hd(r);return n.setAttribute("data-mantine-shared-portal-node","true"),document.body.appendChild(n),n}return Hd(r)}var fS={},jl=_((e,t)=>{let{children:r,target:o,reuseTargetNode:n,...i}=g("Portal",fS,e),[a,s]=lS(!1),l=cS(null);return dS(()=>(s(!0),l.current=uS({target:o,reuseTargetNode:n,...i}),pS(t,l.current),!o&&!n&&l.current&&document.body.appendChild(l.current),()=>{!o&&!n&&l.current&&document.body.removeChild(l.current)}),[o]),!a||!l.current?null:mS(aS(sS,{children:r}),l.current)});jl.displayName="@mantine/core/Portal";import{jsx as lb,Fragment as hS}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Ct=_(({withinPortal:e=!0,children:t,...r},o)=>Oi()==="test"||!e?lb(hS,{children:t}):lb(jl,{ref:o,...r,children:t}));Ct.displayName="@mantine/core/OptionalPortal";import{jsx as ub,Fragment as fb}from"react/jsx-runtime";import"react";import"@mantine/hooks";var ia=e=>({in:{opacity:1,transform:"scale(1)"},out:{opacity:0,transform:`scale(.9) translateY(${e==="bottom"?10:-10}px)`},transitionProperty:"transform, opacity"}),Pn={fade:{in:{opacity:1},out:{opacity:0},transitionProperty:"opacity"},"fade-up":{in:{opacity:1,transform:"translateY(0)"},out:{opacity:0,transform:"translateY(30px)"},transitionProperty:"opacity, transform"},"fade-down":{in:{opacity:1,transform:"translateY(0)"},out:{opacity:0,transform:"translateY(-30px)"},transitionProperty:"opacity, transform"},"fade-left":{in:{opacity:1,transform:"translateX(0)"},out:{opacity:0,transform:"translateX(30px)"},transitionProperty:"opacity, transform"},"fade-right":{in:{opacity:1,transform:"translateX(0)"},out:{opacity:0,transform:"translateX(-30px)"},transitionProperty:"opacity, transform"},scale:{in:{opacity:1,transform:"scale(1)"},out:{opacity:0,transform:"scale(0)"},common:{transformOrigin:"top"},transitionProperty:"transform, opacity"},"scale-y":{in:{opacity:1,transform:"scaleY(1)"},out:{opacity:0,transform:"scaleY(0)"},common:{transformOrigin:"top"},transitionProperty:"transform, opacity"},"scale-x":{in:{opacity:1,transform:"scaleX(1)"},out:{opacity:0,transform:"scaleX(0)"},common:{transformOrigin:"left"},transitionProperty:"transform, opacity"},"skew-up":{in:{opacity:1,transform:"translateY(0) skew(0deg, 0deg)"},out:{opacity:0,transform:"translateY(-20px) skew(-10deg, -5deg)"},common:{transformOrigin:"top"},transitionProperty:"transform, opacity"},"skew-down":{in:{opacity:1,transform:"translateY(0) skew(0deg, 0deg)"},out:{opacity:0,transform:"translateY(20px) skew(-10deg, -5deg)"},common:{transformOrigin:"bottom"},transitionProperty:"transform, opacity"},"rotate-left":{in:{opacity:1,transform:"translateY(0) rotate(0deg)"},out:{opacity:0,transform:"translateY(20px) rotate(-5deg)"},common:{transformOrigin:"bottom"},transitionProperty:"transform, opacity"},"rotate-right":{in:{opacity:1,transform:"translateY(0) rotate(0deg)"},out:{opacity:0,transform:"translateY(20px) rotate(5deg)"},common:{transformOrigin:"top"},transitionProperty:"transform, opacity"},"slide-down":{in:{opacity:1,transform:"translateY(0)"},out:{opacity:0,transform:"translateY(-100%)"},common:{transformOrigin:"top"},transitionProperty:"transform, opacity"},"slide-up":{in:{opacity:1,transform:"translateY(0)"},out:{opacity:0,transform:"translateY(100%)"},common:{transformOrigin:"bottom"},transitionProperty:"transform, opacity"},"slide-left":{in:{opacity:1,transform:"translateX(0)"},out:{opacity:0,transform:"translateX(100%)"},common:{transformOrigin:"left"},transitionProperty:"transform, opacity"},"slide-right":{in:{opacity:1,transform:"translateX(0)"},out:{opacity:0,transform:"translateX(-100%)"},common:{transformOrigin:"right"},transitionProperty:"transform, opacity"},pop:{...ia("bottom"),common:{transformOrigin:"center center"}},"pop-bottom-left":{...ia("bottom"),common:{transformOrigin:"bottom left"}},"pop-bottom-right":{...ia("bottom"),common:{transformOrigin:"bottom right"}},"pop-top-left":{...ia("top"),common:{transformOrigin:"top left"}},"pop-top-right":{...ia("top"),common:{transformOrigin:"top right"}}};var cb={entering:"in",entered:"in",exiting:"out",exited:"out","pre-exiting":"out","pre-entering":"out"};function mb({transition:e,state:t,duration:r,timingFunction:o}){let n={WebkitBackfaceVisibility:"hidden",willChange:"transform, opacity",transitionDuration:`${r}ms`,transitionTimingFunction:o};return typeof e=="string"?e in Pn?{transitionProperty:Pn[e].transitionProperty,...n,...Pn[e].common,...Pn[e][cb[t]]}:{}:{transitionProperty:e.transitionProperty,...n,...e.common,...e[cb[t]]}}import{useState as db,useRef as Wd,useEffect as vS}from"react";import gS from"react-dom";import{useReducedMotion as bS,useDidUpdate as yS}from"@mantine/hooks";import"react/jsx-runtime";function pb({duration:e,exitDuration:t,timingFunction:r,mounted:o,onEnter:n,onExit:i,onEntered:a,onExited:s,enterDelay:l,exitDelay:c}){let m=ve(),d=bS(),p=m.respectReducedMotion?d:!1,[u,f]=db(p?0:e),[h,v]=db(o?"entered":"exited"),b=Wd(-1),x=Wd(-1),y=Wd(-1);function w(){window.clearTimeout(b.current),window.clearTimeout(x.current),cancelAnimationFrame(y.current)}let C=R=>{w();let P=R?n:i,A=R?a:s,M=p?0:R?e:t;f(M),M===0?(typeof P=="function"&&P(),typeof A=="function"&&A(),v(R?"entered":"exited")):y.current=requestAnimationFrame(()=>{gS.flushSync(()=>{v(R?"pre-entering":"pre-exiting")}),y.current=requestAnimationFrame(()=>{typeof P=="function"&&P(),v(R?"entering":"exiting"),b.current=window.setTimeout(()=>{typeof A=="function"&&A(),v(R?"entered":"exited")},M)})})},k=R=>{if(w(),typeof(R?l:c)!="number"){C(R);return}x.current=window.setTimeout(()=>{C(R)},R?l:c)};return yS(()=>{k(o)},[o]),vS(()=>()=>{w()},[]),{transitionDuration:u,transitionStatus:h,transitionTimingFunction:r||"ease"}}function Ge({keepMounted:e,transition:t="fade",duration:r=250,exitDuration:o=r,mounted:n,children:i,timingFunction:a="ease",onExit:s,onEntered:l,onEnter:c,onExited:m,enterDelay:d,exitDelay:p}){let u=Oi(),{transitionDuration:f,transitionStatus:h,transitionTimingFunction:v}=pb({mounted:n,exitDuration:o,duration:r,timingFunction:a,onExit:s,onEntered:l,onEnter:c,onExited:m,enterDelay:d,exitDelay:p});return f===0||u==="test"?n?ub(fb,{children:i({})}):e?i({display:"none"}):null:h==="exited"?e?i({display:"none"}):null:ub(fb,{children:i(mb({transition:t,duration:f,state:h,timingFunction:v}))})}Ge.displayName="@mantine/core/Transition";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[hb,Ll]=ye("Popover component was not found in the tree");import{jsx as Hl,jsxs as CS}from"react/jsx-runtime";import{useFocusReturn as kS,useMergedRef as PS}from"@mantine/hooks";import"react";import{jsx as xS}from"react/jsx-runtime";import{cloneElement as wS}from"react";import{useFocusTrap as _S,useMergedRef as SS}from"@mantine/hooks";function jo({children:e,active:t=!0,refProp:r="ref",innerRef:o}){let n=_S(t),i=SS(n,o);return Ze(e)?wS(e,{[r]:i}):e}function Gd(e){return xS(oa,{tabIndex:-1,"data-autofocus":!0,...e})}jo.displayName="@mantine/core/FocusTrap";Gd.displayName="@mantine/core/FocusTrapInitialFocus";jo.InitialFocus=Gd;var $l={dropdown:"m_38a85659",arrow:"m_a31dc6c1",overlay:"m_3d7bc908"};var RS={},aa=_((e,t)=>{let r=g("PopoverDropdown",RS,e),{className:o,style:n,vars:i,children:a,onKeyDownCapture:s,variant:l,classNames:c,styles:m,...d}=r,p=Ll(),u=kS({opened:p.opened,shouldReturnFocus:p.returnFocus}),f=p.withRoles?{"aria-labelledby":p.getTargetId(),id:p.getDropdownId(),role:"dialog",tabIndex:-1}:{},h=PS(t,p.floating);return p.disabled?null:Hl(Ct,{...p.portalProps,withinPortal:p.withinPortal,children:Hl(Ge,{mounted:p.opened,...p.transitionProps,transition:p.transitionProps?.transition||"fade",duration:p.transitionProps?.duration??150,keepMounted:p.keepMounted,exitDuration:typeof p.transitionProps?.exitDuration=="number"?p.transitionProps.exitDuration:p.transitionProps?.duration,children:v=>Hl(jo,{active:p.trapFocus&&p.opened,innerRef:h,children:CS(S,{...f,...d,variant:l,onKeyDownCapture:Om(()=>{p.onClose?.(),p.onDismiss?.()},{active:p.closeOnEscape,onTrigger:u,onKeyDown:s}),"data-position":p.placement,"data-fixed":p.floatingStrategy==="fixed"||void 0,...p.getStyles("dropdown",{className:o,props:r,classNames:c,styles:m,style:[{...v,zIndex:p.zIndex,top:p.y??0,left:p.x??0,width:p.width==="target"?void 0:T(p.width)},p.resolvedStyles.dropdown,m?.dropdown,n]}),children:[a,Hl(kn,{ref:p.arrowRef,arrowX:p.arrowX,arrowY:p.arrowY,visible:p.withArrow,position:p.placement,arrowSize:p.arrowSize,arrowRadius:p.arrowRadius,arrowOffset:p.arrowOffset,arrowPosition:p.arrowPosition,...p.getStyles("arrow",{props:r,classNames:c,styles:m})})]})})})})});aa.classes=$l;aa.displayName="@mantine/core/PopoverDropdown";import{cloneElement as zS}from"react";import{useMergedRef as TS}from"@mantine/hooks";import"react/jsx-runtime";var NS={refProp:"ref",popupType:"dialog"},Wl=_((e,t)=>{let{children:r,refProp:o,popupType:n,...i}=g("PopoverTarget",NS,e);if(!Ze(r))throw new Error("Popover.Target component children should be an element or a component that accepts ref. Fragments, strings, numbers and other primitive values are not supported");let a=i,s=Ll(),l=TS(s.reference,Cr(r),t),c=s.withRoles?{"aria-haspopup":n,"aria-expanded":s.opened,"aria-controls":s.getDropdownId(),id:s.getTargetId()}:{};return zS(r,{...a,...c,...s.targetProps,className:Se(s.targetProps.className,a.className,r.props.className),[o]:l,...s.controlled?null:{onClick:s.onToggle}})});Wl.displayName="@mantine/core/PopoverTarget";import{useRef as AS}from"react";import{useUncontrolled as MS,useDidUpdate as gb}from"@mantine/hooks";import{useState as IS,useEffect as ES}from"react";import{useDidUpdate as vb}from"@mantine/hooks";function sa({opened:e,floating:t,position:r,positionDependencies:o}){let[n,i]=IS(0);ES(()=>{if(t.refs.reference.current&&t.refs.floating.current&&e)return kl(t.refs.reference.current,t.refs.floating.current,t.update)},[t.refs.reference.current,t.refs.floating.current,e,n,r]),vb(()=>{t.update()},o),vb(()=>{i(a=>a+1)},[e])}function DS(e){if(e===void 0)return{shift:!0,flip:!0};let t={...e};return e.shift===void 0&&(t.shift=!0),e.flip===void 0&&(t.flip=!0),t}function OS(e,t){let r=DS(e.middlewares),o=[Sn(e.offset)];return r.shift&&o.push(Bo(typeof r.shift=="boolean"?{limiter:Tl(),padding:5}:{limiter:Tl(),padding:5,...r.shift})),r.flip&&o.push(typeof r.flip=="boolean"?Fo():Fo(r.flip)),r.inline&&o.push(typeof r.inline=="boolean"?lo():lo(r.inline)),o.push(ea({element:e.arrowRef,padding:e.arrowOffset})),(r.size||e.width==="target")&&o.push(Sd({...typeof r.size=="boolean"?{}:r.size,apply({rects:n,availableWidth:i,availableHeight:a,...s}){let c=t().refs.floating.current?.style??{};r.size&&(typeof r.size=="object"&&r.size.apply?r.size.apply({rects:n,availableWidth:i,availableHeight:a,...s}):Object.assign(c,{maxWidth:`${i}px`,maxHeight:`${a}px`})),e.width==="target"&&Object.assign(c,{width:`${n.reference.width}px`})}})),o}function bb(e){let[t,r]=MS({value:e.opened,defaultValue:e.defaultOpened,finalValue:!1,onChange:e.onChange}),o=AS(t),n=()=>{t&&!e.disabled&&r(!1)},i=()=>!e.disabled&&r(!t),a=Cn({strategy:e.strategy,placement:e.position,middleware:OS(e,()=>a)});return sa({opened:t,position:e.position,positionDependencies:e.positionDependencies||[],floating:a}),gb(()=>{e.onPositionChange?.(a.placement)},[a.placement]),gb(()=>{t!==o.current&&(t?e.onOpen?.():e.onClose?.()),o.current=t},[t,e.onClose,e.onOpen]),{floating:a,controlled:typeof e.opened=="boolean",opened:t,onClose:n,onToggle:i}}var LS={position:"bottom",offset:8,positionDependencies:[],transitionProps:{transition:"fade",duration:150},middlewares:{flip:!0,shift:!0,inline:!1},arrowSize:7,arrowOffset:5,arrowRadius:0,arrowPosition:"side",closeOnClickOutside:!0,withinPortal:!0,closeOnEscape:!0,trapFocus:!1,withRoles:!0,returnFocus:!1,withOverlay:!1,clickOutsideEvents:["mousedown","touchstart"],zIndex:Ee("popover"),__staticSelector:"Popover",width:"max-content"},$S=(e,{radius:t,shadow:r})=>({dropdown:{"--popover-radius":t===void 0?void 0:ee(t),"--popover-shadow":zo(r)}});function Ae(e){let t=g("Popover",LS,e),{children:r,position:o,offset:n,onPositionChange:i,positionDependencies:a,opened:s,transitionProps:l,onExitTransitionEnd:c,onEnterTransitionEnd:m,width:d,middlewares:p,withArrow:u,arrowSize:f,arrowOffset:h,arrowRadius:v,arrowPosition:b,unstyled:x,classNames:y,styles:w,closeOnClickOutside:C,withinPortal:k,portalProps:R,closeOnEscape:P,clickOutsideEvents:A,trapFocus:M,onClose:B,onDismiss:O,onOpen:j,onChange:L,zIndex:$,radius:V,shadow:F,id:N,defaultOpened:z,__staticSelector:E,withRoles:D,disabled:H,returnFocus:Z,variant:ae,keepMounted:X,vars:J,floatingStrategy:se,withOverlay:U,overlayProps:me,...pe}=t,ue=I({name:E,props:t,classes:$l,classNames:y,styles:w,unstyled:x,rootSelector:"dropdown",vars:J,varsResolver:$S}),{resolvedStyles:de}=Oe({classNames:y,styles:w,props:t}),ze=FS(null),[Me,be]=yb(null),[Fe,q]=yb(null),{dir:W}=$e(),G=VS(N),ne=bb({middlewares:p,width:d,position:na(W,o),offset:typeof n=="number"?n+(u?f/2:0):n,arrowRef:ze,arrowOffset:h,onPositionChange:i,positionDependencies:a,opened:s,defaultOpened:z,onChange:L,onOpen:j,onClose:B,onDismiss:O,strategy:se,disabled:H});jS(()=>{C&&(ne.onClose(),O?.())},A,[Me,Fe]);let te=Gl(Y=>{be(Y),ne.floating.refs.setReference(Y)},[ne.floating.refs.setReference]),re=Gl(Y=>{q(Y),ne.floating.refs.setFloating(Y)},[ne.floating.refs.setFloating]),he=Gl(()=>{l?.onExited?.(),c?.()},[l?.onExited,c]),Q=Gl(()=>{l?.onEntered?.(),m?.()},[l?.onEntered,m]);return BS(hb,{value:{returnFocus:Z,disabled:H,controlled:ne.controlled,reference:te,floating:re,x:ne.floating.x,y:ne.floating.y,arrowX:ne.floating?.middlewareData?.arrow?.x,arrowY:ne.floating?.middlewareData?.arrow?.y,opened:ne.opened,arrowRef:ze,transitionProps:{...l,onExited:he,onEntered:Q},width:d,withArrow:u,arrowSize:f,arrowOffset:h,arrowRadius:v,arrowPosition:b,placement:ne.floating.placement,trapFocus:M,withinPortal:k,portalProps:R,zIndex:$,radius:V,shadow:F,closeOnEscape:P,onDismiss:O,onClose:ne.onClose,onToggle:ne.onToggle,getTargetId:()=>`${G}-target`,getDropdownId:()=>`${G}-dropdown`,withRoles:D,targetProps:pe,__staticSelector:E,classNames:y,styles:w,unstyled:x,variant:ae,keepMounted:X,getStyles:ue,resolvedStyles:de,floatingStrategy:se},children:[r,U&&Kd(Ge,{transition:"fade",mounted:ne.opened,duration:l?.duration||250,exitDuration:l?.exitDuration||250,children:Y=>Kd(Ct,{withinPortal:k,children:Kd(dr,{...me,...ue("overlay",{className:me?.className,style:[Y,me?.style]})})})})]})}Ae.Target=Wl;Ae.Dropdown=aa;Ae.displayName="@mantine/core/Popover";Ae.extend=e=>e;import{jsxs as tC,jsx as Kl}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as xb}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsxs as HS,jsx as Ud}from"react/jsx-runtime";import{forwardRef as WS}from"react";import"@mantine/hooks";var ht={root:"m_5ae2e3c",barsLoader:"m_7a2bd4cd",bar:"m_870bb79","bars-loader-animation":"m_5d2b3b9d",dotsLoader:"m_4e3f22d7",dot:"m_870c4af","loader-dots-animation":"m_aac34a1",ovalLoader:"m_b34414df","oval-loader-animation":"m_f8e89c4b"};var qd=WS(({className:e,...t},r)=>HS(S,{component:"span",className:Se(ht.barsLoader,e),...t,ref:r,children:[Ud("span",{className:ht.bar}),Ud("span",{className:ht.bar}),Ud("span",{className:ht.bar})]}));qd.displayName="@mantine/core/Bars";import{jsxs as GS,jsx as Yd}from"react/jsx-runtime";import{forwardRef as KS}from"react";import"@mantine/hooks";var Xd=KS(({className:e,...t},r)=>GS(S,{component:"span",className:Se(ht.dotsLoader,e),...t,ref:r,children:[Yd("span",{className:ht.dot}),Yd("span",{className:ht.dot}),Yd("span",{className:ht.dot})]}));Xd.displayName="@mantine/core/Dots";import{jsx as US}from"react/jsx-runtime";import{forwardRef as qS}from"react";import"@mantine/hooks";var Zd=qS(({className:e,...t},r)=>US(S,{component:"span",className:Se(ht.ovalLoader,e),...t,ref:r}));Zd.displayName="@mantine/core/Oval";var Jd={bars:qd,oval:Zd,dots:Xd},YS={loaders:Jd,type:"oval"},XS=(e,{size:t,color:r})=>({root:{"--loader-size":K(t,"loader-size"),"--loader-color":r?ie(r,e):void 0}}),vt=_((e,t)=>{let r=g("Loader",YS,e),{size:o,color:n,type:i,vars:a,className:s,style:l,classNames:c,styles:m,unstyled:d,loaders:p,variant:u,children:f,...h}=r,v=I({name:"Loader",props:r,classes:ht,className:s,style:l,classNames:c,styles:m,unstyled:d,vars:a,varsResolver:XS});return f?xb(S,{...v("root"),ref:t,...h,children:f}):xb(S,{...v("root"),ref:t,component:p[i],variant:u,size:o,...h})});vt.defaultLoaders=Jd;vt.classes=ht;vt.displayName="@mantine/core/Loader";import{jsx as ZS}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Mr={root:"m_8d3f4000",icon:"m_8d3afb97",loader:"m_302b9fb1",group:"m_1a0f1b21",groupSection:"m_437b6484"};var wb={orientation:"horizontal"},JS=(e,{borderWidth:t})=>({group:{"--ai-border-width":T(t)}}),la=_((e,t)=>{let r=g("ActionIconGroup",wb,e),{className:o,style:n,classNames:i,styles:a,unstyled:s,orientation:l,vars:c,borderWidth:m,variant:d,mod:p,...u}=g("ActionIconGroup",wb,e),f=I({name:"ActionIconGroup",props:r,classes:Mr,className:o,style:n,classNames:i,styles:a,unstyled:s,vars:c,varsResolver:JS,rootSelector:"group"});return ZS(S,{...f("group"),ref:t,variant:d,mod:[{"data-orientation":l},p],role:"group",...u})});la.classes=Mr;la.displayName="@mantine/core/ActionIconGroup";import{jsx as QS}from"react/jsx-runtime";import"react";import"@mantine/hooks";var _b={},eC=(e,{radius:t,color:r,gradient:o,variant:n,autoContrast:i,size:a})=>{let s=e.variantColorResolver({color:r||e.primaryColor,theme:e,gradient:o,variant:n||"filled",autoContrast:i});return{groupSection:{"--section-height":K(a,"section-height"),"--section-padding-x":K(a,"section-padding-x"),"--section-fz":ke(a),"--section-radius":t===void 0?void 0:ee(t),"--section-bg":r||n?s.background:void 0,"--section-color":s.color,"--section-bd":r||n?s.border:void 0}}},ca=_((e,t)=>{let r=g("ActionIconGroupSection",_b,e),{className:o,style:n,classNames:i,styles:a,unstyled:s,vars:l,variant:c,gradient:m,radius:d,autoContrast:p,...u}=g("ActionIconGroupSection",_b,e),f=I({name:"ActionIconGroupSection",props:r,classes:Mr,className:o,style:n,classNames:i,styles:a,unstyled:s,vars:l,varsResolver:eC,rootSelector:"groupSection"});return QS(S,{...f("groupSection"),ref:t,variant:c,...u})});ca.classes=Mr;ca.displayName="@mantine/core/ActionIconGroupSection";var rC={},oC=(e,{size:t,radius:r,variant:o,gradient:n,color:i,autoContrast:a})=>{let s=e.variantColorResolver({color:i||e.primaryColor,theme:e,gradient:n,variant:o||"filled",autoContrast:a});return{root:{"--ai-size":K(t,"ai-size"),"--ai-radius":r===void 0?void 0:ee(r),"--ai-bg":i||o?s.background:void 0,"--ai-hover":i||o?s.hover:void 0,"--ai-hover-color":i||o?s.hoverColor:void 0,"--ai-color":s.color,"--ai-bd":i||o?s.border:void 0}}},Dr=we((e,t)=>{let r=g("ActionIcon",rC,e),{className:o,unstyled:n,variant:i,classNames:a,styles:s,style:l,loading:c,loaderProps:m,size:d,color:p,radius:u,__staticSelector:f,gradient:h,vars:v,children:b,disabled:x,"data-disabled":y,autoContrast:w,mod:C,...k}=r,R=I({name:["ActionIcon",f],props:r,className:o,style:l,classes:Mr,classNames:a,styles:s,unstyled:n,vars:v,varsResolver:oC});return tC(Ie,{...R("root",{active:!x&&!c&&!y}),...k,unstyled:n,variant:i,size:d,disabled:x||c,ref:t,mod:[{loading:c,disabled:x||y},C],children:[Kl(Ge,{mounted:!!c,transition:"slide-down",duration:150,children:P=>Kl(S,{component:"span",...R("loader",{style:P}),"aria-hidden":!0,children:Kl(vt,{color:"var(--ai-color)",size:"calc(var(--ai-size) * 0.55)",...m})})}),Kl(S,{component:"span",mod:{loading:c},...R("icon"),children:b})]})});Dr.classes=Mr;Dr.displayName="@mantine/core/ActionIcon";Dr.Group=la;Dr.GroupSection=ca;import{jsx as Sb}from"react/jsx-runtime";import{forwardRef as nC}from"react";var Ul=nC(({size:e="var(--cb-icon-size, 70%)",style:t,...r},o)=>Sb("svg",{viewBox:"0 0 15 15",fill:"none",xmlns:"http://www.w3.org/2000/svg",style:{...t,width:e,height:e},ref:o,...r,children:Sb("path",{d:"M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z",fill:"currentColor",fillRule:"evenodd",clipRule:"evenodd"})}));Ul.displayName="@mantine/core/CloseIcon";import{jsxs as iC,jsx as aC}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Qd={root:"m_86a44da5","root--subtle":"m_220c80f2"};var sC={variant:"subtle"},lC=(e,{size:t,radius:r,iconSize:o})=>({root:{"--cb-size":K(t,"cb-size"),"--cb-radius":r===void 0?void 0:ee(r),"--cb-icon-size":T(o)}}),nt=we((e,t)=>{let r=g("CloseButton",sC,e),{iconSize:o,children:n,vars:i,radius:a,className:s,classNames:l,style:c,styles:m,unstyled:d,"data-disabled":p,disabled:u,variant:f,icon:h,mod:v,__staticSelector:b,...x}=r,y=I({name:b||"CloseButton",props:r,className:s,style:c,classes:Qd,classNames:l,styles:m,unstyled:d,vars:i,varsResolver:lC});return iC(Ie,{ref:t,...x,unstyled:d,variant:f,disabled:u,mod:[{disabled:u||p},v],...y("root",{variant:f,active:!u&&!p}),children:[h||aC(Ul,{}),n]})});nt.classes=Qd;nt.displayName="@mantine/core/CloseButton";import{jsx as mC}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{Children as cC}from"react";function Cb(e){return cC.toArray(e).filter(Boolean)}var ep={root:"m_4081bf90"};var dC={preventGrowOverflow:!0,gap:"md",align:"center",justify:"flex-start",wrap:"wrap"},pC=(e,{grow:t,preventGrowOverflow:r,gap:o,align:n,justify:i,wrap:a},{childWidth:s})=>({root:{"--group-child-width":t&&r?s:void 0,"--group-gap":xe(o),"--group-align":n,"--group-justify":i,"--group-wrap":a}}),Lo=_((e,t)=>{let r=g("Group",dC,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,children:l,gap:c,align:m,justify:d,wrap:p,grow:u,preventGrowOverflow:f,vars:h,variant:v,__size:b,mod:x,...y}=r,w=Cb(l),C=w.length,k=xe(c??"md"),P={childWidth:`calc(${100/C}% - (${k} - ${k} / ${C}))`},A=I({name:"Group",props:r,stylesCtx:P,className:n,style:i,classes:ep,classNames:o,styles:a,unstyled:s,vars:h,varsResolver:pC});return mC(S,{...A("root"),ref:t,variant:v,mod:[{grow:u},x],size:b,...y,children:w})});Lo.classes=ep;Lo.displayName="@mantine/core/Group";import{jsx as ql}from"react/jsx-runtime";import{forwardRef as xC}from"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[kb,tt]=ye("ModalBase component was not found in tree");import{useState as Rb}from"react";import{useId as gC,useWindowEvent as bC,useFocusReturn as yC}from"@mantine/hooks";import{useState as uC,useRef as fC,useEffect as hC}from"react";import{useReducedMotion as vC}from"@mantine/hooks";function Pb({opened:e,transitionDuration:t}){let[r,o]=uC(e),n=fC(-1),a=vC()?0:t;return hC(()=>(e?(o(!0),window.clearTimeout(n.current)):a===0?o(!1):n.current=window.setTimeout(()=>o(!1),a),()=>window.clearTimeout(n.current)),[e,a]),r}function zb({id:e,transitionProps:t,opened:r,trapFocus:o,closeOnEscape:n,onClose:i,returnFocus:a}){let s=gC(e),[l,c]=Rb(!1),[m,d]=Rb(!1),p=typeof t?.duration=="number"?t?.duration:200,u=Pb({opened:r,transitionDuration:p});return bC("keydown",f=>{f.key==="Escape"&&n&&!f.isComposing&&r&&f.target?.getAttribute("data-mantine-stop-propagation")!=="true"&&i()},{capture:!0}),yC({opened:r,shouldReturnFocus:o&&a}),{_id:s,titleMounted:l,bodyMounted:m,shouldLockScroll:u,setTitleMounted:c,setBodyMounted:d}}var Rn=xC(({keepMounted:e,opened:t,onClose:r,id:o,transitionProps:n,onExitTransitionEnd:i,onEnterTransitionEnd:a,trapFocus:s,closeOnEscape:l,returnFocus:c,closeOnClickOutside:m,withinPortal:d,portalProps:p,lockScroll:u,children:f,zIndex:h,shadow:v,padding:b,__vars:x,unstyled:y,removeScrollProps:w,...C},k)=>{let{_id:R,titleMounted:P,bodyMounted:A,shouldLockScroll:M,setTitleMounted:B,setBodyMounted:O}=zb({id:o,transitionProps:n,opened:t,trapFocus:s,closeOnEscape:l,onClose:r,returnFocus:c}),{key:j,...L}=w||{};return ql(Ct,{...p,withinPortal:d,children:ql(kb,{value:{opened:t,onClose:r,closeOnClickOutside:m,onExitTransitionEnd:i,onEnterTransitionEnd:a,transitionProps:{...n,keepMounted:e},getTitleId:()=>`${R}-title`,getBodyId:()=>`${R}-body`,titleMounted:P,bodyMounted:A,setTitleMounted:B,setBodyMounted:O,trapFocus:s,closeOnEscape:l,zIndex:h,unstyled:y},children:ql(to,{enabled:M&&u,...L,children:ql(S,{ref:k,...C,__vars:{...x,"--mb-z-index":(h||Ee("modal")).toString(),"--mb-shadow":zo(v),"--mb-padding":xe(b)},children:f})},j)})})});Rn.displayName="@mantine/core/ModalBase";import{jsx as _C}from"react/jsx-runtime";import{forwardRef as SC}from"react";import"@mantine/hooks";import{useEffect as wC}from"react";function Tb(){let e=tt();return wC(()=>(e.setBodyMounted(!0),()=>e.setBodyMounted(!1)),[]),e.getBodyId()}var Gt={title:"m_615af6c9",header:"m_b5489c3c",inner:"m_60c222c7",content:"m_fd1ab0aa",close:"m_606cb269",body:"m_5df29311"};var zn=SC(({className:e,...t},r)=>{let o=Tb(),n=tt();return _C(S,{ref:r,...t,id:o,className:Se({[Gt.body]:!n.unstyled},e)})});zn.displayName="@mantine/core/ModalBaseBody";import{jsx as CC}from"react/jsx-runtime";import{forwardRef as kC}from"react";var Tn=kC(({className:e,onClick:t,...r},o)=>{let n=tt();return CC(nt,{ref:o,...r,onClick:i=>{n.onClose(),t?.(i)},className:Se({[Gt.close]:!n.unstyled},e),unstyled:n.unstyled})});Tn.displayName="@mantine/core/ModalBaseCloseButton";import{jsx as Yl}from"react/jsx-runtime";import{forwardRef as PC}from"react";var Nn=PC(({transitionProps:e,className:t,innerProps:r,onKeyDown:o,style:n,...i},a)=>{let s=tt();return Yl(Ge,{mounted:s.opened,transition:"pop",...s.transitionProps,onExited:()=>{s.onExitTransitionEnd?.(),s.transitionProps?.onExited?.()},onEntered:()=>{s.onEnterTransitionEnd?.(),s.transitionProps?.onEntered?.()},...e,children:l=>Yl("div",{...r,className:Se({[Gt.inner]:!s.unstyled},r.className),children:Yl(jo,{active:s.opened&&s.trapFocus,innerRef:a,children:Yl(Ar,{...i,component:"section",role:"dialog",tabIndex:-1,"aria-modal":!0,"aria-describedby":s.bodyMounted?s.getBodyId():void 0,"aria-labelledby":s.titleMounted?s.getTitleId():void 0,style:[n,l],className:Se({[Gt.content]:!s.unstyled},t),unstyled:s.unstyled,children:i.children})})})})});Nn.displayName="@mantine/core/ModalBaseContent";import{jsx as RC}from"react/jsx-runtime";import{forwardRef as zC}from"react";import"@mantine/hooks";var In=zC(({className:e,...t},r)=>{let o=tt();return RC(S,{component:"header",ref:r,className:Se({[Gt.header]:!o.unstyled},e),...t})});In.displayName="@mantine/core/ModalBaseHeader";import{jsx as Ib}from"react/jsx-runtime";import{forwardRef as NC}from"react";var TC={duration:200,timingFunction:"ease",transition:"fade"};function Nb(e){let t=tt();return{...TC,...t.transitionProps,...e}}var En=NC(({onClick:e,transitionProps:t,style:r,visible:o,...n},i)=>{let a=tt(),s=Nb(t);return Ib(Ge,{mounted:o!==void 0?o:a.opened,...s,transition:"fade",children:l=>Ib(dr,{ref:i,fixed:!0,style:[r,l],zIndex:a.zIndex,unstyled:a.unstyled,onClick:c=>{e?.(c),a.closeOnClickOutside&&a.onClose()},...n})})});En.displayName="@mantine/core/ModalBaseOverlay";import{jsx as EC}from"react/jsx-runtime";import{forwardRef as AC}from"react";import"@mantine/hooks";import{useEffect as IC}from"react";function Eb(){let e=tt();return IC(()=>(e.setTitleMounted(!0),()=>e.setTitleMounted(!1)),[]),e.getTitleId()}var An=AC(({className:e,...t},r)=>{let o=Eb(),n=tt();return EC(S,{component:"h2",ref:r,className:Se({[Gt.title]:!n.unstyled},e),...t,id:o})});An.displayName="@mantine/core/ModalBaseTitle";import{jsx as MC,Fragment as DC}from"react/jsx-runtime";function ma({children:e}){return MC(DC,{children:e})}import{jsx as Zl,jsxs as JC}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Ab,Mb]=qe({size:"sm"});import{jsx as OC}from"react/jsx-runtime";import"react";import"@mantine/hooks";var BC={},Xl=_((e,t)=>{let r=g("InputClearButton",BC,e),{size:o,variant:n,vars:i,classNames:a,styles:s,...l}=r,c=Mb(),{resolvedClassNames:m,resolvedStyles:d}=Oe({classNames:a,styles:s,props:r});return OC(nt,{variant:n||"transparent",ref:t,size:o||c?.size||"sm",classNames:m,styles:d,__staticSelector:"InputClearButton",...l})});Xl.displayName="@mantine/core/InputClearButton";import{jsx as FC}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Db,Et]=qe({offsetBottom:!1,offsetTop:!1,describedBy:void 0,getStyles:null,inputId:void 0,labelId:void 0});var rt={wrapper:"m_6c018570",input:"m_8fb7ebe7",section:"m_82577fc2",placeholder:"m_88bacfd0",root:"m_46b77525",label:"m_8fdc1311",required:"m_78a94662",error:"m_8f816625",description:"m_fe47ce59"};var Ob={},VC=(e,{size:t})=>({description:{"--input-description-size":t===void 0?void 0:`calc(${ke(t)} - ${T(2)})`}}),$o=_((e,t)=>{let r=g("InputDescription",Ob,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,size:c,__staticSelector:m,__inheritStyles:d=!0,variant:p,...u}=g("InputDescription",Ob,r),f=Et(),h=I({name:["InputWrapper",m],props:r,classes:rt,className:n,style:i,classNames:o,styles:a,unstyled:s,rootSelector:"description",vars:l,varsResolver:VC}),v=d&&f?.getStyles||h;return FC(S,{component:"p",ref:t,variant:p,size:c,...v("description",f?.getStyles?{className:n,style:i}:void 0),...u})});$o.classes=rt;$o.displayName="@mantine/core/InputDescription";import{jsx as jC}from"react/jsx-runtime";import"react";import"@mantine/hooks";var LC={},$C=(e,{size:t})=>({error:{"--input-error-size":t===void 0?void 0:`calc(${ke(t)} - ${T(2)})`}}),Ho=_((e,t)=>{let r=g("InputError",LC,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,size:c,__staticSelector:m,__inheritStyles:d=!0,variant:p,...u}=r,f=I({name:["InputWrapper",m],props:r,classes:rt,className:n,style:i,classNames:o,styles:a,unstyled:s,rootSelector:"error",vars:l,varsResolver:$C}),h=Et(),v=d&&h?.getStyles||f;return jC(S,{component:"p",ref:t,variant:p,size:c,...v("error",h?.getStyles?{className:n,style:i}:void 0),...u})});Ho.classes=rt;Ho.displayName="@mantine/core/InputError";import{jsxs as HC,jsx as WC}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Bb={labelElement:"label"},GC=(e,{size:t})=>({label:{"--input-label-size":ke(t),"--input-asterisk-color":void 0}}),Wo=_((e,t)=>{let r=g("InputLabel",Bb,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,labelElement:c,size:m,required:d,htmlFor:p,onMouseDown:u,children:f,__staticSelector:h,variant:v,mod:b,...x}=g("InputLabel",Bb,r),y=I({name:["InputWrapper",h],props:r,classes:rt,className:n,style:i,classNames:o,styles:a,unstyled:s,rootSelector:"label",vars:l,varsResolver:GC}),w=Et(),C=w?.getStyles||y;return HC(S,{...C("label",w?.getStyles?{className:n,style:i}:void 0),component:c,variant:v,size:m,ref:t,htmlFor:c==="label"?p:void 0,mod:[{required:d},b],onMouseDown:k=>{u?.(k),!k.defaultPrevented&&k.detail>1&&k.preventDefault()},...x,children:[f,d&&WC("span",{...C("required"),"aria-hidden":!0,children:" *"})]})});Wo.classes=rt;Wo.displayName="@mantine/core/InputLabel";import{jsx as KC}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Fb={},da=_((e,t)=>{let r=g("InputPlaceholder",Fb,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,__staticSelector:c,variant:m,error:d,mod:p,...u}=g("InputPlaceholder",Fb,r),f=I({name:["InputPlaceholder",c],props:r,classes:rt,className:n,style:i,classNames:o,styles:a,unstyled:s,rootSelector:"placeholder"});return KC(S,{...f("placeholder"),mod:[{error:!!d},p],component:"span",variant:m,ref:t,...u})});da.classes=rt;da.displayName="@mantine/core/InputPlaceholder";import{jsx as pa}from"react/jsx-runtime";import{Fragment as UC,createElement as qC}from"react";import{useId as YC}from"@mantine/hooks";function Vb(e,{hasDescription:t,hasError:r}){let o=e.findIndex(l=>l==="input"),n=e.slice(0,o),i=e.slice(o+1),a=t&&n.includes("description")||r&&n.includes("error");return{offsetBottom:t&&i.includes("description")||r&&i.includes("error"),offsetTop:a}}var XC={labelElement:"label",inputContainer:e=>e,inputWrapperOrder:["label","description","input","error"]},ZC=(e,{size:t})=>({label:{"--input-label-size":ke(t),"--input-asterisk-color":void 0},error:{"--input-error-size":t===void 0?void 0:`calc(${ke(t)} - ${T(2)})`},description:{"--input-description-size":t===void 0?void 0:`calc(${ke(t)} - ${T(2)})`}}),ua=_((e,t)=>{let r=g("InputWrapper",XC,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,size:c,variant:m,__staticSelector:d,inputContainer:p,inputWrapperOrder:u,label:f,error:h,description:v,labelProps:b,descriptionProps:x,errorProps:y,labelElement:w,children:C,withAsterisk:k,id:R,required:P,__stylesApiProps:A,mod:M,...B}=r,O=I({name:["InputWrapper",d],props:A||r,classes:rt,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:ZC}),j={size:c,variant:m,__staticSelector:d},L=YC(R),$=typeof k=="boolean"?k:P,V=y?.id||`${L}-error`,F=x?.id||`${L}-description`,N=L,z=!!h&&typeof h!="boolean",E=!!v,D=`${z?V:""} ${E?F:""}`,H=D.trim().length>0?D.trim():void 0,Z=b?.id||`${L}-label`,ae=f&&pa(Wo,{labelElement:w,id:Z,htmlFor:N,required:$,...j,...b,children:f},"label"),X=E&&pa($o,{...x,...j,size:x?.size||j.size,id:x?.id||F,children:v},"description"),J=pa(UC,{children:p(C)},"input"),se=z&&qC(Ho,{...y,...j,size:y?.size||j.size,key:"error",id:y?.id||V},h),U=u.map(me=>{switch(me){case"label":return ae;case"input":return J;case"description":return X;case"error":return se;default:return null}});return pa(Db,{value:{getStyles:O,describedBy:H,inputId:N,labelId:Z,...Vb(u,{hasDescription:E,hasError:z})},children:pa(S,{ref:t,variant:m,size:c,mod:[{error:!!h},M],...O("root"),...B,children:U})})});ua.classes=rt;ua.displayName="@mantine/core/InputWrapper";var QC={variant:"default",leftSectionPointerEvents:"none",rightSectionPointerEvents:"none",withAria:!0,withErrorStyles:!0},ek=(e,t,r)=>({wrapper:{"--input-margin-top":r.offsetTop?"calc(var(--mantine-spacing-xs) / 2)":void 0,"--input-margin-bottom":r.offsetBottom?"calc(var(--mantine-spacing-xs) / 2)":void 0,"--input-height":K(t.size,"input-height"),"--input-fz":ke(t.size),"--input-radius":t.radius===void 0?void 0:ee(t.radius),"--input-left-section-width":t.leftSectionWidth!==void 0?T(t.leftSectionWidth):void 0,"--input-right-section-width":t.rightSectionWidth!==void 0?T(t.rightSectionWidth):void 0,"--input-padding-y":t.multiline?K(t.size,"input-padding-y"):void 0,"--input-left-section-pointer-events":t.leftSectionPointerEvents,"--input-right-section-pointer-events":t.rightSectionPointerEvents}}),Pe=we((e,t)=>{let r=g("Input",QC,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,required:l,__staticSelector:c,__stylesApiProps:m,size:d,wrapperProps:p,error:u,disabled:f,leftSection:h,leftSectionProps:v,leftSectionWidth:b,rightSection:x,rightSectionProps:y,rightSectionWidth:w,rightSectionPointerEvents:C,leftSectionPointerEvents:k,variant:R,vars:P,pointer:A,multiline:M,radius:B,id:O,withAria:j,withErrorStyles:L,mod:$,inputSize:V,__clearSection:F,__clearable:N,__defaultRightSection:z,...E}=r,{styleProps:D,rest:H}=Qe(E),Z=Et(),ae={offsetBottom:Z?.offsetBottom,offsetTop:Z?.offsetTop},X=I({name:["Input",c],props:m||r,classes:rt,className:n,style:i,classNames:o,styles:a,unstyled:s,stylesCtx:ae,rootSelector:"wrapper",vars:P,varsResolver:ek}),J=j?{required:l,disabled:f,"aria-invalid":!!u,"aria-describedby":Z?.describedBy,id:Z?.inputId||O}:{},se=x||N&&F||z;return Zl(Ab,{value:{size:d||"sm"},children:JC(S,{...X("wrapper"),...D,...p,mod:[{error:!!u&&L,pointer:A,disabled:f,multiline:M,"data-with-right-section":!!se,"data-with-left-section":!!h},$],variant:R,size:d,children:[h&&Zl("div",{...v,"data-position":"left",...X("section",{className:v?.className,style:v?.style}),children:h}),Zl(S,{component:"input",...H,...J,ref:t,required:l,mod:{disabled:f,error:!!u&&L},variant:R,__size:V,...X("input")}),se&&Zl("div",{...y,"data-position":"right",...X("section",{className:y?.className,style:y?.style}),children:se})]})})});Pe.classes=rt;Pe.Wrapper=ua;Pe.Label=Wo;Pe.Error=Ho;Pe.Description=$o;Pe.Placeholder=da;Pe.ClearButton=Xl;Pe.displayName="@mantine/core/Input";import"react";import"react/jsx-runtime";import"@mantine/hooks";function fa(e,t,r){let o=g(e,t,r),{label:n,description:i,error:a,required:s,classNames:l,styles:c,className:m,unstyled:d,__staticSelector:p,__stylesApiProps:u,errorProps:f,labelProps:h,descriptionProps:v,wrapperProps:b,id:x,size:y,style:w,inputContainer:C,inputWrapperOrder:k,withAsterisk:R,variant:P,vars:A,mod:M,...B}=o,{styleProps:O,rest:j}=Qe(B),L={label:n,description:i,error:a,required:s,classNames:l,className:m,__staticSelector:p,__stylesApiProps:u||o,errorProps:f,labelProps:h,descriptionProps:v,unstyled:d,styles:c,size:y,style:w,inputContainer:C,inputWrapperOrder:k,withAsterisk:R,variant:P,id:x,mod:M,...b};return{...j,classNames:l,styles:c,unstyled:d,wrapperProps:{...L,...O},inputProps:{required:s,classNames:l,styles:c,unstyled:d,size:y,__staticSelector:p,__stylesApiProps:u||o,error:a,variant:P,id:x}}}import{jsx as jb}from"react/jsx-runtime";import"react";import"@mantine/hooks";var tk={__staticSelector:"InputBase",withAria:!0},Re=we((e,t)=>{let{inputProps:r,wrapperProps:o,...n}=fa("InputBase",tk,e);return jb(Pe.Wrapper,{...o,children:jb(Pe,{...r,...n,ref:t})})});Re.classes={...Pe.classes,...Pe.Wrapper.classes};Re.displayName="@mantine/core/InputBase";var tp={gap:{type:"spacing",property:"gap"},rowGap:{type:"spacing",property:"rowGap"},columnGap:{type:"spacing",property:"columnGap"},align:{type:"identity",property:"alignItems"},justify:{type:"identity",property:"justifyContent"},wrap:{type:"identity",property:"flexWrap"},direction:{type:"identity",property:"flexDirection"}};import{jsxs as rk,Fragment as ok,jsx as Lb}from"react/jsx-runtime";import"react";import"@mantine/hooks";var rp={root:"m_8bffd616"};var nk={},op=we((e,t)=>{let r=g("Flex",nk,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,gap:c,rowGap:m,columnGap:d,align:p,justify:u,wrap:f,direction:h,...v}=r,b=I({name:"Flex",classes:rp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l}),x=ve(),y=$t(),w=$i({styleProps:{gap:c,rowGap:m,columnGap:d,align:p,justify:u,wrap:f,direction:h},theme:x,data:tp});return rk(ok,{children:[w.hasResponsiveStyles&&Lb(wt,{selector:`.${y}`,styles:w.styles,media:w.media}),Lb(S,{ref:t,...b("root",{className:y,style:ct(w.inlineStyles)}),...v})]})});op.classes=rp;op.displayName="@mantine/core/Flex";import{jsx as lk}from"react/jsx-runtime";import{useRef as ck}from"react";import{useMergedRef as mk}from"@mantine/hooks";import{useRef as np,useState as $b,useEffect as Hb}from"react";import{useTimeout as ik,useMutationObserver as ak}from"@mantine/hooks";import"react/jsx-runtime";function sk(e,t){if(!t||!e)return!1;let r=t.parentNode;for(;r!=null;){if(r===e)return!0;r=r.parentNode}return!1}function Wb({target:e,parent:t,ref:r,displayAfterTransitionEnd:o}){let n=np(-1),[i,a]=$b(!1),[s,l]=$b(typeof o=="boolean"?o:!1),c=()=>{if(!e||!t||!r.current)return;let u=e.getBoundingClientRect(),f=t.getBoundingClientRect(),h=window.getComputedStyle(e),v=window.getComputedStyle(t),b=Wt(h.borderTopWidth)+Wt(v.borderTopWidth),x=Wt(h.borderLeftWidth)+Wt(v.borderLeftWidth),y={top:u.top-f.top-b,left:u.left-f.left-x,width:u.width,height:u.height};r.current.style.transform=`translateY(${y.top}px) translateX(${y.left}px)`,r.current.style.width=`${y.width}px`,r.current.style.height=`${y.height}px`},m=()=>{window.clearTimeout(n.current),r.current&&(r.current.style.transitionDuration="0ms"),c(),n.current=window.setTimeout(()=>{r.current&&(r.current.style.transitionDuration="")},30)},d=np(null),p=np(null);return Hb(()=>{if(c(),e)return d.current=new ResizeObserver(m),d.current.observe(e),t&&(p.current=new ResizeObserver(m),p.current.observe(t)),()=>{d.current?.disconnect(),p.current?.disconnect()}},[t,e]),Hb(()=>{if(t){let u=f=>{sk(f.target,t)&&(m(),l(!1))};return t.addEventListener("transitionend",u),()=>{t.removeEventListener("transitionend",u)}}},[t]),ik(()=>{Mi()!=="test"&&a(!0)},20,{autoInvoke:!0}),ak(u=>{u.forEach(f=>{f.type==="attributes"&&f.attributeName==="dir"&&m()})},{attributes:!0,attributeFilter:["dir"]},()=>document.documentElement),{initialized:i,hidden:s}}var ip={root:"m_96b553a6"};var dk={},pk=(e,{transitionDuration:t})=>({root:{"--transition-duration":typeof t=="number"?`${t}ms`:t}}),ha=_((e,t)=>{let r=g("FloatingIndicator",dk,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,target:c,parent:m,transitionDuration:d,mod:p,displayAfterTransitionEnd:u,...f}=r,h=I({name:"FloatingIndicator",classes:ip,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:pk}),v=ck(null),{initialized:b,hidden:x}=Wb({target:c,parent:m,ref:v,displayAfterTransitionEnd:u}),y=mk(t,v);return!c||!m?null:lk(S,{ref:y,mod:[{initialized:b,hidden:x},p],...h("root"),...f})});ha.displayName="@mantine/core/FloatingIndicator";ha.classes=ip;import{jsx as ap}from"react/jsx-runtime";import{useId as gk,useUncontrolled as bk}from"@mantine/hooks";import"react";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Gb,Mn]=ye("Accordion component was not found in the tree");import{jsx as Kb}from"react/jsx-runtime";import"react";import"@mantine/hooks";function Go({style:e,size:t=16,...r}){return Kb("svg",{viewBox:"0 0 15 15",fill:"none",xmlns:"http://www.w3.org/2000/svg",style:{...e,width:T(t),height:T(t),display:"block"},...r,children:Kb("path",{d:"M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z",fill:"currentColor",fillRule:"evenodd",clipRule:"evenodd"})})}Go.displayName="@mantine/core/AccordionChevron";import{jsxs as uk,jsx as Ql}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Ub,Jl]=ye("Accordion.Item component was not found in the tree");var Or={root:"m_9bdbb667",panel:"m_df78851f",content:"m_4ba554d4",itemTitle:"m_8fa820a0",control:"m_4ba585b8","control--default":"m_6939a5e9","control--contained":"m_4271d21b",label:"m_df3ffa0f",chevron:"m_3f35ae96",icon:"m_9bd771fe",item:"m_9bd7b098","item--default":"m_fe19b709","item--contained":"m_1f921b3b","item--filled":"m_2cdf939a","item--separated":"m_9f59b069"};var fk={},va=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,chevron:s,icon:l,onClick:c,onKeyDown:m,children:d,disabled:p,mod:u,...f}=g("AccordionControl",fk,e),{value:h}=Jl(),v=Mn(),b=v.isItemActive(h),x=typeof v.order=="number",y=`h${v.order}`,w=uk(Ie,{...f,...v.getStyles("control",{className:o,classNames:r,style:n,styles:i,variant:v.variant}),unstyled:v.unstyled,mod:["accordion-control",{active:b,"chevron-position":v.chevronPosition,disabled:p},u],ref:t,onClick:C=>{c?.(C),v.onChange(h)},type:"button",disabled:p,"aria-expanded":b,"aria-controls":v.getRegionId(h),id:v.getControlId(h),onKeyDown:Ro({siblingSelector:"[data-accordion-control]",parentSelector:"[data-accordion]",activateOnFocus:!1,loop:v.loop,orientation:"vertical",onKeyDown:m}),children:[Ql(S,{component:"span",mod:{rotate:!v.disableChevronRotation&&b,position:v.chevronPosition},...v.getStyles("chevron",{classNames:r,styles:i}),children:s||v.chevron}),Ql("span",{...v.getStyles("label",{classNames:r,styles:i}),children:d}),l&&Ql(S,{component:"span",mod:{"chevron-position":v.chevronPosition},...v.getStyles("icon",{classNames:r,styles:i}),children:l})]});return x?Ql(y,{...v.getStyles("itemTitle",{classNames:r,styles:i}),children:w}):w});va.displayName="@mantine/core/AccordionControl";va.classes=Or;import{jsx as qb}from"react/jsx-runtime";import"react";import"@mantine/hooks";var hk={},ga=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,value:s,mod:l,...c}=g("AccordionItem",hk,e),m=Mn();return qb(Ub,{value:{value:s},children:qb(S,{ref:t,mod:[{active:m.isItemActive(s)},l],...m.getStyles("item",{className:o,classNames:r,styles:i,style:n,variant:m.variant}),...c})})});ga.displayName="@mantine/core/AccordionItem";ga.classes=Or;import{jsx as Yb}from"react/jsx-runtime";import"react";import"@mantine/hooks";var vk={},ba=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,children:s,...l}=g("AccordionPanel",vk,e),{value:c}=Jl(),m=Mn();return Yb(xn,{ref:t,...m.getStyles("panel",{className:o,classNames:r,style:n,styles:i}),...l,in:m.isItemActive(c),transitionDuration:m.transitionDuration??200,role:"region",id:m.getRegionId(c),"aria-labelledby":m.getControlId(c),children:Yb("div",{...m.getStyles("content",{classNames:r,styles:i}),children:s})})});ba.displayName="@mantine/core/AccordionPanel";ba.classes=Or;var yk={multiple:!1,disableChevronRotation:!1,chevronPosition:"right",variant:"default",chevron:ap(Go,{})},xk=(e,{transitionDuration:t,chevronSize:r,radius:o})=>({root:{"--accordion-transition-duration":t===void 0?void 0:`${t}ms`,"--accordion-chevron-size":r===void 0?void 0:T(r),"--accordion-radius":o===void 0?void 0:ee(o)}});function pr(e){let t=g("Accordion",yk,e),{classNames:r,className:o,style:n,styles:i,unstyled:a,vars:s,children:l,multiple:c,value:m,defaultValue:d,onChange:p,id:u,loop:f,transitionDuration:h,disableChevronRotation:v,chevronPosition:b,chevronSize:x,order:y,chevron:w,variant:C,radius:k,...R}=t,P=gk(u),[A,M]=bk({value:m,defaultValue:d,finalValue:c?[]:null,onChange:p}),B=L=>Array.isArray(A)?A.includes(L):L===A,O=L=>{let $=Array.isArray(A)?A.includes(L)?A.filter(V=>V!==L):[...A,L]:L===A?null:L;M($)},j=I({name:"Accordion",classes:Or,props:t,className:o,style:n,classNames:r,styles:i,unstyled:a,vars:s,varsResolver:xk});return ap(Gb,{value:{isItemActive:B,onChange:O,getControlId:Po(`${P}-control`,"Accordion.Item component was rendered with invalid value or without value"),getRegionId:Po(`${P}-panel`,"Accordion.Item component was rendered with invalid value or without value"),transitionDuration:h,disableChevronRotation:v,chevronPosition:b,order:y,chevron:w,loop:f,getStyles:j,variant:C,unstyled:a},children:ap(S,{...j("root"),id:P,...R,variant:C,"data-accordion":!0,children:l})})}var wk=e=>e;pr.extend=wk;pr.withProps=Hi(pr);pr.classes=Or;pr.displayName="@mantine/core/Accordion";pr.Item=ga;pr.Panel=ba;pr.Control=va;pr.Chevron=Go;import{jsx as Xb}from"react/jsx-runtime";import"react";import"@mantine/hooks";var sp={root:"m_7f854edf"};var _k={position:{bottom:0,right:0},zIndex:Ee("modal"),withinPortal:!0},Sk=(e,{zIndex:t,position:r})=>({root:{"--affix-z-index":t?.toString(),"--affix-top":xe(r?.top),"--affix-left":xe(r?.left),"--affix-bottom":xe(r?.bottom),"--affix-right":xe(r?.right)}}),ya=_((e,t)=>{let r=g("Affix",_k,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,portalProps:c,zIndex:m,withinPortal:d,position:p,...u}=r,f=I({name:"Affix",classes:sp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:Sk});return Xb(Ct,{...c,withinPortal:d,children:Xb(S,{ref:t,...f("root"),...u})})});ya.classes=sp;ya.displayName="@mantine/core/Affix";import{jsx as Dn,jsxs as Zb}from"react/jsx-runtime";import{useId as Ck}from"@mantine/hooks";import"react";var lp={root:"m_66836ed3",wrapper:"m_a5d60502",body:"m_667c2793",title:"m_6a03f287",label:"m_698f4f23",icon:"m_667f2a6a",message:"m_7fa78076",closeButton:"m_87f54839"};var kk={},Pk=(e,{radius:t,color:r,variant:o,autoContrast:n})=>{let i=e.variantColorResolver({color:r||e.primaryColor,theme:e,variant:o||"light",autoContrast:n});return{root:{"--alert-radius":t===void 0?void 0:ee(t),"--alert-bg":r||o?i.background:void 0,"--alert-color":i.color,"--alert-bd":r||o?i.border:void 0}}},cp=_((e,t)=>{let r=g("Alert",kk,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,radius:c,color:m,title:d,children:p,id:u,icon:f,withCloseButton:h,onClose:v,closeButtonLabel:b,variant:x,autoContrast:y,...w}=r,C=I({name:"Alert",classes:lp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:Pk}),k=Ck(u),R=d&&`${k}-title`||void 0,P=`${k}-body`;return Dn(S,{id:k,...C("root",{variant:x}),variant:x,ref:t,...w,role:"alert","aria-describedby":P,"aria-labelledby":R,children:Zb("div",{...C("wrapper"),children:[f&&Dn("div",{...C("icon"),children:f}),Zb("div",{...C("body"),children:[d&&Dn("div",{...C("title"),"data-with-close-button":h||void 0,children:Dn("span",{id:R,...C("label"),children:d})}),p&&Dn("div",{id:P,...C("message"),"data-variant":x,children:p})]}),h&&Dn(nt,{...C("closeButton"),onClick:v,variant:"transparent",size:16,iconSize:16,"aria-label":b,unstyled:s})]})})});cp.classes=lp;cp.displayName="@mantine/core/Alert";import{jsx as Ik}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as Rk}from"react/jsx-runtime";import"react";import"@mantine/hooks";var mp={root:"m_b6d8b162"};function zk(e){if(e==="start")return"start";if(e==="end"||e)return"end"}var Tk={inherit:!1},Nk=(e,{variant:t,lineClamp:r,gradient:o,size:n,color:i})=>({root:{"--text-fz":ke(n),"--text-lh":Ai(n),"--text-gradient":t==="gradient"?un(o,e):void 0,"--text-line-clamp":typeof r=="number"?r.toString():void 0,"--text-color":i?ie(i,e):void 0}}),mo=we((e,t)=>{let r=g("Text",Tk,e),{lineClamp:o,truncate:n,inline:i,inherit:a,gradient:s,span:l,__staticSelector:c,vars:m,className:d,style:p,classNames:u,styles:f,unstyled:h,variant:v,mod:b,size:x,...y}=r,w=I({name:["Text",c],props:r,classes:mp,className:d,style:p,classNames:u,styles:f,unstyled:h,vars:m,varsResolver:Nk});return Rk(S,{...w("root",{focusable:!0}),ref:t,component:l?"span":"p",variant:v,mod:[{"data-truncate":zk(n),"data-line-clamp":typeof o=="number","data-inline":i,"data-inherit":a},b],size:x,...y})});mo.classes=mp;mo.displayName="@mantine/core/Text";var dp={root:"m_849cf0da"};var Ek={underline:"hover"},xa=we((e,t)=>{let{underline:r,className:o,unstyled:n,mod:i,...a}=g("Anchor",Ek,e);return Ik(mo,{component:"a",ref:t,className:Se({[dp.root]:!n},o),...a,mod:[{underline:r},i],__staticSelector:"Anchor",unstyled:n})});xa.classes=dp;xa.displayName="@mantine/core/Anchor";import{jsxs as Ak,jsx as ec}from"react/jsx-runtime";import{createElement as Mk}from"react";import{useUncontrolled as Dk,useRadialMove as Ok,useMergedRef as Bk,normalizeRadialValue as Jb}from"@mantine/hooks";var pp={root:"m_48204f9b",marks:"m_bb9cdbad",mark:"m_481dd586",thumb:"m_bc02ba3d",label:"m_bb8e875b"};var Fk={step:1,withLabel:!0},Vk=(e,{size:t,thumbSize:r})=>({root:{"--slider-size":T(t),"--thumb-size":T(r)}}),up=_((e,t)=>{let r=g("AngleSlider",Fk,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,step:c,value:m,defaultValue:d,onChange:p,onMouseDown:u,withLabel:f,marks:h,thumbSize:v,restrictToMarks:b,formatLabel:x,onChangeEnd:y,disabled:w,onTouchStart:C,name:k,hiddenInputProps:R,"aria-label":P,tabIndex:A,onScrubStart:M,onScrubEnd:B,...O}=r,[j,L]=Dk({value:m,defaultValue:d,finalValue:0,onChange:p}),$=E=>{if(V.current){let D=b&&Array.isArray(h)?or(E,h.map(H=>H.value)):E;L(D)}},{ref:V}=Ok($,{step:c,onChangeEnd:y,onScrubStart:M,onScrubEnd:B}),F=I({name:"AngleSlider",classes:pp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:Vk}),N=E=>{if(w)return;let D=j;if((E.key==="ArrowLeft"||E.key==="ArrowDown")&&(D=Jb(j-c,c)),(E.key==="ArrowRight"||E.key==="ArrowUp")&&(D=Jb(j+c,c)),E.key==="Home"&&(D=0),E.key==="End"&&(D=359),b&&Array.isArray(h)){let H=h.map(ae=>ae.value),Z=H.indexOf(j);Z!==-1?E.key==="ArrowLeft"||E.key==="ArrowDown"?D=H[Math.max(0,Z-1)]:E.key==="ArrowRight"||E.key==="ArrowUp"?D=H[Math.min(H.length-1,Z+1)]:D=or(D,H):D=or(D,H)}L(D),y?.(D)},z=h?.map((E,D)=>Mk("div",{...F("mark",{style:{"--angle":`${E.value}deg`}}),"data-label":E.label||void 0,key:D}));return Ak(S,{ref:Bk(t,V),...F("root",{focusable:!0}),...O,children:[z&&z.length>0&&ec("div",{...F("marks"),children:z}),f&&ec("div",{...F("label"),children:typeof x=="function"?x(j):j}),ec("div",{tabIndex:A??(w?-1:0),role:"slider","aria-valuemax":360,"aria-valuemin":0,"aria-valuenow":j,onKeyDown:N,"aria-label":P,...F("thumb",{style:{transform:`rotate(${j}deg)`}})}),ec("input",{type:"hidden",name:k,value:j,...R})]})});up.displayName="@mantine/core/AngleSlider";up.classes=pp;import{jsxs as r3,jsx as m0}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Qb,Ot]=ye("AppShell was not found in tree");import{jsx as jk}from"react/jsx-runtime";import"react";import"@mantine/hooks";var gt={root:"m_89ab340",navbar:"m_45252eee",aside:"m_9cdde9a",header:"m_3b16f56b",main:"m_8983817",footer:"m_3840c879",section:"m_6dcfc7c7"};var Lk={},wa=_((e,t)=>{let r=g("AppShellAside",Lk,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,withBorder:c,zIndex:m,mod:d,...p}=r,u=Ot();return u.disabled?null:jk(S,{component:"aside",ref:t,mod:[{"with-border":c??u.withBorder},d],...u.getStyles("aside",{className:n,classNames:o,styles:a,style:i}),...p,__vars:{"--app-shell-aside-z-index":`calc(${m??u.zIndex} + 1)`}})});wa.classes=gt;wa.displayName="@mantine/core/AppShellAside";import{jsx as $k}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Hk={},_a=_((e,t)=>{let r=g("AppShellFooter",Hk,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,withBorder:c,zIndex:m,mod:d,...p}=r,u=Ot();return u.disabled?null:$k(S,{component:"footer",ref:t,mod:[{"with-border":c??u.withBorder},d],...u.getStyles("footer",{className:Se({[to.classNames.zeroRight]:u.offsetScrollbars},n),classNames:o,styles:a,style:i}),...p,__vars:{"--app-shell-footer-z-index":(m??u.zIndex)?.toString()}})});_a.classes=gt;_a.displayName="@mantine/core/AppShellFooter";import{jsx as Wk}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Gk={},Sa=_((e,t)=>{let r=g("AppShellHeader",Gk,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,withBorder:c,zIndex:m,mod:d,...p}=r,u=Ot();return u.disabled?null:Wk(S,{component:"header",ref:t,mod:[{"with-border":c??u.withBorder},d],...u.getStyles("header",{className:Se({[to.classNames.zeroRight]:u.offsetScrollbars},n),classNames:o,styles:a,style:i}),...p,__vars:{"--app-shell-header-z-index":(m??u.zIndex)?.toString()}})});Sa.classes=gt;Sa.displayName="@mantine/core/AppShellHeader";import{jsx as Kk}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Uk={},Ca=_((e,t)=>{let r=g("AppShellMain",Uk,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Ot();return Kk(S,{component:"main",ref:t,...c.getStyles("main",{className:n,style:i,classNames:o,styles:a}),...l})});Ca.classes=gt;Ca.displayName="@mantine/core/AppShellMain";import{jsx as qk}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";function ur(e){return typeof e=="object"?e.base:e}function fr(e){let t=typeof e=="object"&&e!==null&&typeof e.base<"u"&&Object.keys(e).length===1;return typeof e=="number"||typeof e=="string"||t}function hr(e){return!(typeof e!="object"||e===null||Object.keys(e).length===1&&"base"in e)}function e0({baseStyles:e,minMediaStyles:t,maxMediaStyles:r,aside:o,theme:n}){let i=o?.width,a="translateX(var(--app-shell-aside-width))",s="translateX(calc(var(--app-shell-aside-width) * -1))";if(o?.breakpoint&&!o?.collapsed?.mobile&&(r[o?.breakpoint]=r[o?.breakpoint]||{},r[o?.breakpoint]["--app-shell-aside-width"]="100%",r[o?.breakpoint]["--app-shell-aside-offset"]="0px"),fr(i)){let l=T(ur(i));e["--app-shell-aside-width"]=l,e["--app-shell-aside-offset"]=l}if(hr(i)&&(typeof i.base<"u"&&(e["--app-shell-aside-width"]=T(i.base),e["--app-shell-aside-offset"]=T(i.base)),Ce(i).forEach(l=>{l!=="base"&&(t[l]=t[l]||{},t[l]["--app-shell-aside-width"]=T(i[l]),t[l]["--app-shell-aside-offset"]=T(i[l]))})),o?.collapsed?.desktop){let l=o.breakpoint;t[l]=t[l]||{},t[l]["--app-shell-aside-transform"]=a,t[l]["--app-shell-aside-transform-rtl"]=s,t[l]["--app-shell-aside-offset"]="0px !important"}if(o?.collapsed?.mobile){let l=To(o.breakpoint,n.breakpoints)-.1;r[l]=r[l]||{},r[l]["--app-shell-aside-width"]="100%",r[l]["--app-shell-aside-offset"]="0px",r[l]["--app-shell-aside-transform"]=a,r[l]["--app-shell-aside-transform-rtl"]=s}}import"react";import"react/jsx-runtime";import"@mantine/hooks";function t0({baseStyles:e,minMediaStyles:t,footer:r}){let o=r?.height,n="translateY(var(--app-shell-footer-height))",i=r?.offset??!0;if(fr(o)){let a=T(ur(o));e["--app-shell-footer-height"]=a,i&&(e["--app-shell-footer-offset"]=a)}hr(o)&&(typeof o.base<"u"&&(e["--app-shell-footer-height"]=T(o.base),i&&(e["--app-shell-footer-offset"]=T(o.base))),Ce(o).forEach(a=>{a!=="base"&&(t[a]=t[a]||{},t[a]["--app-shell-footer-height"]=T(o[a]),i&&(t[a]["--app-shell-footer-offset"]=T(o[a])))})),r?.collapsed&&(e["--app-shell-footer-transform"]=n,e["--app-shell-footer-offset"]="0px !important")}import"react";import"react/jsx-runtime";import"@mantine/hooks";function r0({baseStyles:e,minMediaStyles:t,header:r}){let o=r?.height,n="translateY(calc(var(--app-shell-header-height) * -1))",i=r?.offset??!0;if(fr(o)){let a=T(ur(o));e["--app-shell-header-height"]=a,i&&(e["--app-shell-header-offset"]=a)}hr(o)&&(typeof o.base<"u"&&(e["--app-shell-header-height"]=T(o.base),i&&(e["--app-shell-header-offset"]=T(o.base))),Ce(o).forEach(a=>{a!=="base"&&(t[a]=t[a]||{},t[a]["--app-shell-header-height"]=T(o[a]),i&&(t[a]["--app-shell-header-offset"]=T(o[a])))})),r?.collapsed&&(e["--app-shell-header-transform"]=n,e["--app-shell-header-offset"]="0px !important")}import"react";import"react/jsx-runtime";import"@mantine/hooks";function o0({baseStyles:e,minMediaStyles:t,maxMediaStyles:r,navbar:o,theme:n}){let i=o?.width,a="translateX(calc(var(--app-shell-navbar-width) * -1))",s="translateX(var(--app-shell-navbar-width))";if(o?.breakpoint&&!o?.collapsed?.mobile&&(r[o?.breakpoint]=r[o?.breakpoint]||{},r[o?.breakpoint]["--app-shell-navbar-width"]="100%",r[o?.breakpoint]["--app-shell-navbar-offset"]="0px"),fr(i)){let l=T(ur(i));e["--app-shell-navbar-width"]=l,e["--app-shell-navbar-offset"]=l}if(hr(i)&&(typeof i.base<"u"&&(e["--app-shell-navbar-width"]=T(i.base),e["--app-shell-navbar-offset"]=T(i.base)),Ce(i).forEach(l=>{l!=="base"&&(t[l]=t[l]||{},t[l]["--app-shell-navbar-width"]=T(i[l]),t[l]["--app-shell-navbar-offset"]=T(i[l]))})),o?.collapsed?.desktop){let l=o.breakpoint;t[l]=t[l]||{},t[l]["--app-shell-navbar-transform"]=a,t[l]["--app-shell-navbar-transform-rtl"]=s,t[l]["--app-shell-navbar-offset"]="0px !important"}if(o?.collapsed?.mobile){let l=To(o.breakpoint,n.breakpoints)-.1;r[l]=r[l]||{},r[l]["--app-shell-navbar-width"]="100%",r[l]["--app-shell-navbar-offset"]="0px",r[l]["--app-shell-navbar-transform"]=a,r[l]["--app-shell-navbar-transform-rtl"]=s}}import"react";import"react/jsx-runtime";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";function tc(e){return Number(e)===0?"0px":xe(e)}function n0({padding:e,baseStyles:t,minMediaStyles:r}){fr(e)&&(t["--app-shell-padding"]=tc(ur(e))),hr(e)&&(e.base&&(t["--app-shell-padding"]=tc(e.base)),Ce(e).forEach(o=>{o!=="base"&&(r[o]=r[o]||{},r[o]["--app-shell-padding"]=tc(e[o]))}))}function i0({navbar:e,header:t,footer:r,aside:o,padding:n,theme:i}){let a={},s={},l={};o0({baseStyles:l,minMediaStyles:a,maxMediaStyles:s,navbar:e,theme:i}),e0({baseStyles:l,minMediaStyles:a,maxMediaStyles:s,aside:o,theme:i}),r0({baseStyles:l,minMediaStyles:a,header:t}),t0({baseStyles:l,minMediaStyles:a,footer:r}),n0({baseStyles:l,minMediaStyles:a,padding:n});let c=rr(Ce(a),i.breakpoints).map(p=>({query:`(min-width: ${ko(p.px)})`,styles:a[p.value]})),m=rr(Ce(s),i.breakpoints).map(p=>({query:`(max-width: ${ko(p.px)})`,styles:s[p.value]})),d=[...c,...m];return{baseStyles:l,media:d}}function a0({navbar:e,header:t,aside:r,footer:o,padding:n}){let i=ve(),a=Lt(),{media:s,baseStyles:l}=i0({navbar:e,header:t,footer:o,aside:r,padding:n,theme:i});return qk(wt,{media:s,styles:l,selector:a.cssVariablesSelector})}import{jsx as Yk}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Xk={},ka=_((e,t)=>{let r=g("AppShellNavbar",Xk,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,withBorder:c,zIndex:m,mod:d,...p}=r,u=Ot();return u.disabled?null:Yk(S,{component:"nav",ref:t,mod:[{"with-border":c??u.withBorder},d],...u.getStyles("navbar",{className:n,classNames:o,styles:a,style:i}),...p,__vars:{"--app-shell-navbar-z-index":`calc(${m??u.zIndex} + 1)`}})});ka.classes=gt;ka.displayName="@mantine/core/AppShellNavbar";import{jsx as Zk}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Jk={},Pa=we((e,t)=>{let r=g("AppShellSection",Jk,e),{classNames:o,className:n,style:i,styles:a,vars:s,grow:l,mod:c,...m}=r,d=Ot();return Zk(S,{ref:t,mod:[{grow:l},c],...d.getStyles("section",{className:n,style:i,classNames:o,styles:a}),...m})});Pa.classes=gt;Pa.displayName="@mantine/core/AppShellSection";import{useState as Qk,useRef as s0,startTransition as l0}from"react";import{useWindowEvent as e3,useIsomorphicEffect as t3}from"@mantine/hooks";function c0({transitionDuration:e,disabled:t}){let[r,o]=Qk(!0),n=s0(-1),i=s0(-1);return e3("resize",()=>{o(!0),clearTimeout(n.current),n.current=window.setTimeout(()=>l0(()=>{o(!1)}),200)}),t3(()=>{o(!0),clearTimeout(i.current),i.current=window.setTimeout(()=>l0(()=>{o(!1)}),e||0)},[t,e]),r}var o3={withBorder:!0,padding:0,transitionDuration:200,transitionTimingFunction:"ease",zIndex:Ee("app")},n3=(e,{transitionDuration:t,transitionTimingFunction:r})=>({root:{"--app-shell-transition-duration":`${t}ms`,"--app-shell-transition-timing-function":r}}),Br=_((e,t)=>{let r=g("AppShell",o3,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,navbar:c,withBorder:m,padding:d,transitionDuration:p,transitionTimingFunction:u,header:f,zIndex:h,layout:v,disabled:b,aside:x,footer:y,offsetScrollbars:w=v!=="alt",mod:C,...k}=r,R=I({name:"AppShell",classes:gt,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:n3}),P=c0({disabled:b,transitionDuration:p});return r3(Qb,{value:{getStyles:R,withBorder:m,zIndex:h,disabled:b,offsetScrollbars:w},children:[m0(a0,{navbar:c,header:f,aside:x,footer:y,padding:d}),m0(S,{ref:t,...R("root"),mod:[{resizing:P,layout:v,disabled:b},C],...k})]})});Br.classes=gt;Br.displayName="@mantine/core/AppShell";Br.Navbar=ka;Br.Header=Sa;Br.Main=Ca;Br.Aside=wa;Br.Footer=_a;Br.Section=Pa;import{jsx as i3}from"react/jsx-runtime";import"react";import"@mantine/hooks";var fp={root:"m_71ac47fc"};var a3={},s3=(e,{ratio:t})=>({root:{"--ar-ratio":t?.toString()}}),hp=_((e,t)=>{let r=g("AspectRatio",a3,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,ratio:c,...m}=r,d=I({name:"AspectRatio",classes:fp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:s3});return i3(S,{ref:t,...d("root"),...m})});hp.classes=fp;hp.displayName="@mantine/core/AspectRatio";import{jsx as dc,jsxs as f6}from"react/jsx-runtime";import{useEffect as h6}from"react";import{useId as v6,useUncontrolled as g6}from"@mantine/hooks";function d0(e){return typeof e=="string"?{value:e,label:e}:"value"in e&&!("label"in e)?{value:e.value,label:e.value,disabled:e.disabled}:typeof e=="number"?{value:e.toString(),label:e.toString()}:"group"in e?{group:e.group,items:e.items.map(t=>d0(t))}:e}function Kt(e){return e?e.map(t=>d0(t)):[]}function vr(e){return e.reduce((t,r)=>"group"in r?{...t,...vr(r.items)}:(t[r.value]=r,t),{})}function p0(e){return e.reduce((t,r)=>"group"in r?{...t,...p0(r.items)}:(t[r.label]=r,t),{})}import{jsx as u0}from"react/jsx-runtime";import"react";import"@mantine/hooks";var He={dropdown:"m_88b62a41",search:"m_985517d8",options:"m_b2821a6e",option:"m_92253aa5",empty:"m_2530cd1d",header:"m_858f94bd",footer:"m_82b967cb",group:"m_254f3e4f",groupLabel:"m_2bb2e9e5",chevron:"m_2943220b",optionsDropdownOption:"m_390b5f4",optionsDropdownCheckIcon:"m_8ee53fc2"};var l3={error:null},c3=(e,{size:t,color:r})=>({chevron:{"--combobox-chevron-size":K(t,"combobox-chevron-size"),"--combobox-chevron-color":r?ie(r,e):void 0}}),Ko=_((e,t)=>{let r=g("ComboboxChevron",l3,e),{size:o,error:n,style:i,className:a,classNames:s,styles:l,unstyled:c,vars:m,mod:d,...p}=r,u=I({name:"ComboboxChevron",classes:He,props:r,style:i,className:a,classNames:s,styles:l,unstyled:c,vars:m,varsResolver:c3,rootSelector:"chevron"});return u0(S,{component:"svg",...p,...u("chevron"),size:o,viewBox:"0 0 15 15",fill:"none",xmlns:"http://www.w3.org/2000/svg",mod:["combobox-chevron",{error:n},d],ref:t,children:u0("path",{d:"M4.93179 5.43179C4.75605 5.60753 4.75605 5.89245 4.93179 6.06819C5.10753 6.24392 5.39245 6.24392 5.56819 6.06819L7.49999 4.13638L9.43179 6.06819C9.60753 6.24392 9.89245 6.24392 10.0682 6.06819C10.2439 5.89245 10.2439 5.60753 10.0682 5.43179L7.81819 3.18179C7.73379 3.0974 7.61933 3.04999 7.49999 3.04999C7.38064 3.04999 7.26618 3.0974 7.18179 3.18179L4.93179 5.43179ZM10.0682 9.56819C10.2439 9.39245 10.2439 9.10753 10.0682 8.93179C9.89245 8.75606 9.60753 8.75606 9.43179 8.93179L7.49999 10.8636L5.56819 8.93179C5.39245 8.75606 5.10753 8.75606 4.93179 8.93179C4.75605 9.10753 4.75605 9.39245 4.93179 9.56819L7.18179 11.8182C7.35753 11.9939 7.64245 11.9939 7.81819 11.8182L10.0682 9.56819Z",fill:"currentColor",fillRule:"evenodd",clipRule:"evenodd"})})});Ko.classes=He;Ko.displayName="@mantine/core/ComboboxChevron";import{jsx as b0}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[f0,Ke]=ye("Combobox component was not found in tree");import{jsx as m3}from"react/jsx-runtime";import{forwardRef as d3}from"react";import"@mantine/hooks";var rc=d3(({size:e,onMouseDown:t,onClick:r,onClear:o,...n},i)=>m3(Pe.ClearButton,{ref:i,tabIndex:-1,"aria-hidden":!0,...n,onMouseDown:a=>{a.preventDefault(),t?.(a)},onClick:a=>{o(),r?.(a)}}));rc.displayName="@mantine/core/ComboboxClearButton";import{jsx as p3}from"react/jsx-runtime";import"react";import"@mantine/hooks";var u3={},Ra=_((e,t)=>{let{classNames:r,styles:o,className:n,style:i,hidden:a,...s}=g("ComboboxDropdown",u3,e),l=Ke();return p3(Ae.Dropdown,{...s,ref:t,role:"presentation","data-hidden":a||void 0,...l.getStyles("dropdown",{className:n,style:i,classNames:r,styles:o})})});Ra.classes=He;Ra.displayName="@mantine/core/ComboboxDropdown";import{jsx as f3}from"react/jsx-runtime";import"react";import"@mantine/hooks";var h3={refProp:"ref"},oc=_((e,t)=>{let{children:r,refProp:o}=g("ComboboxDropdownTarget",h3,e);if(Ke(),!Ze(r))throw new Error("Combobox.DropdownTarget component children should be an element or a component that accepts ref. Fragments, strings, numbers and other primitive values are not supported");return f3(Ae.Target,{ref:t,refProp:o,children:r})});oc.displayName="@mantine/core/ComboboxDropdownTarget";import{jsx as v3}from"react/jsx-runtime";import"react";import"@mantine/hooks";var g3={},za=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,...s}=g("ComboboxEmpty",g3,e),l=Ke();return v3(S,{ref:t,...l.getStyles("empty",{className:o,classNames:r,styles:i,style:n}),...s})});za.classes=He;za.displayName="@mantine/core/ComboboxEmpty";import{cloneElement as y3}from"react";import{useMergedRef as x3}from"@mantine/hooks";import"react/jsx-runtime";import{useState as b3}from"react";function Uo({onKeyDown:e,withKeyboardNavigation:t,withAriaAttributes:r,withExpandedAttribute:o,targetType:n,autoComplete:i}){let a=Ke(),[s,l]=b3(null),c=d=>{if(e?.(d),!a.readOnly&&t){if(d.nativeEvent.isComposing)return;if(d.nativeEvent.code==="ArrowDown"&&(d.preventDefault(),a.store.dropdownOpened?l(a.store.selectNextOption()):(a.store.openDropdown("keyboard"),l(a.store.selectActiveOption()),a.store.updateSelectedOptionIndex("selected",{scrollIntoView:!0}))),d.nativeEvent.code==="ArrowUp"&&(d.preventDefault(),a.store.dropdownOpened?l(a.store.selectPreviousOption()):(a.store.openDropdown("keyboard"),l(a.store.selectActiveOption()),a.store.updateSelectedOptionIndex("selected",{scrollIntoView:!0}))),d.nativeEvent.code==="Enter"||d.nativeEvent.code==="NumpadEnter"){if(d.nativeEvent.keyCode===229)return;let p=a.store.getSelectedOptionIndex();a.store.dropdownOpened&&p!==-1?(d.preventDefault(),a.store.clickSelectedOption()):n==="button"&&(d.preventDefault(),a.store.openDropdown("keyboard"))}d.key==="Escape"&&a.store.closeDropdown("keyboard"),d.nativeEvent.code==="Space"&&n==="button"&&(d.preventDefault(),a.store.toggleDropdown("keyboard"))}};return{...r?{"aria-haspopup":"listbox","aria-expanded":o&&!!(a.store.listId&&a.store.dropdownOpened)||void 0,"aria-controls":a.store.dropdownOpened?a.store.listId:void 0,"aria-activedescendant":a.store.dropdownOpened&&s||void 0,autoComplete:i,"data-expanded":a.store.dropdownOpened||void 0,"data-mantine-stop-propagation":a.store.dropdownOpened||void 0}:{},onKeyDown:c}}var w3={refProp:"ref",targetType:"input",withKeyboardNavigation:!0,withAriaAttributes:!0,withExpandedAttribute:!1,autoComplete:"off"},nc=_((e,t)=>{let{children:r,refProp:o,withKeyboardNavigation:n,withAriaAttributes:i,withExpandedAttribute:a,targetType:s,autoComplete:l,...c}=g("ComboboxEventsTarget",w3,e);if(!Ze(r))throw new Error("Combobox.EventsTarget component children should be an element or a component that accepts ref. Fragments, strings, numbers and other primitive values are not supported");let m=Ke(),d=Uo({targetType:s,withAriaAttributes:i,withKeyboardNavigation:n,withExpandedAttribute:a,onKeyDown:r.props.onKeyDown,autoComplete:l});return y3(r,{...d,...c,[o]:x3(t,m.store.targetRef,Cr(r))})});nc.displayName="@mantine/core/ComboboxEventsTarget";import{jsx as _3}from"react/jsx-runtime";import"react";import"@mantine/hooks";var S3={},Ta=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,...s}=g("ComboboxFooter",S3,e),l=Ke();return _3(S,{ref:t,...l.getStyles("footer",{className:o,classNames:r,style:n,styles:i}),...s,onMouseDown:c=>{c.preventDefault()}})});Ta.classes=He;Ta.displayName="@mantine/core/ComboboxFooter";import{jsxs as C3,jsx as k3}from"react/jsx-runtime";import"react";import"@mantine/hooks";var P3={},Na=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,children:s,label:l,...c}=g("ComboboxGroup",P3,e),m=Ke();return C3(S,{ref:t,...m.getStyles("group",{className:o,classNames:r,style:n,styles:i}),...c,children:[l&&k3("div",{...m.getStyles("groupLabel",{classNames:r,styles:i}),children:l}),s]})});Na.classes=He;Na.displayName="@mantine/core/ComboboxGroup";import{jsx as R3}from"react/jsx-runtime";import"react";import"@mantine/hooks";var z3={},Ia=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,...s}=g("ComboboxHeader",z3,e),l=Ke();return R3(S,{ref:t,...l.getStyles("header",{className:o,classNames:r,style:n,styles:i}),...s,onMouseDown:c=>{c.preventDefault()}})});Ia.classes=He;Ia.displayName="@mantine/core/ComboboxHeader";import{jsx as T3}from"react/jsx-runtime";function ic({value:e,valuesDivider:t=",",...r}){return T3("input",{type:"hidden",value:Array.isArray(e)?e.join(t):e||"",...r})}ic.displayName="@mantine/core/ComboboxHiddenInput";import{jsx as N3}from"react/jsx-runtime";import{useId as I3}from"react";import"@mantine/hooks";var E3={},Ea=_((e,t)=>{let r=g("ComboboxOption",E3,e),{classNames:o,className:n,style:i,styles:a,vars:s,onClick:l,id:c,active:m,onMouseDown:d,onMouseOver:p,disabled:u,selected:f,mod:h,...v}=r,b=Ke(),x=I3(),y=c||x;return N3(S,{...b.getStyles("option",{className:n,classNames:o,styles:a,style:i}),...v,ref:t,id:y,mod:["combobox-option",{"combobox-active":m,"combobox-disabled":u,"combobox-selected":f},h],role:"option",onClick:w=>{u?w.preventDefault():(b.onOptionSubmit?.(r.value,r),l?.(w))},onMouseDown:w=>{w.preventDefault(),d?.(w)},onMouseOver:w=>{b.resetSelectionOnOptionHover&&b.store.resetSelectedOption(),p?.(w)}})});Ea.classes=He;Ea.displayName="@mantine/core/ComboboxOption";import{jsx as A3}from"react/jsx-runtime";import{useEffect as M3}from"react";import{useId as D3}from"@mantine/hooks";var O3={},Aa=_((e,t)=>{let r=g("ComboboxOptions",O3,e),{classNames:o,className:n,style:i,styles:a,id:s,onMouseDown:l,labelledBy:c,...m}=r,d=Ke(),p=D3(s);return M3(()=>{d.store.setListId(p)},[p]),A3(S,{ref:t,...d.getStyles("options",{className:n,style:i,classNames:o,styles:a}),...m,id:p,role:"listbox","aria-labelledby":c,onMouseDown:u=>{u.preventDefault(),l?.(u)}})});Aa.classes=He;Aa.displayName="@mantine/core/ComboboxOptions";import{jsx as B3}from"react/jsx-runtime";import{useMergedRef as F3}from"@mantine/hooks";import"react";var V3={withAriaAttributes:!0,withKeyboardNavigation:!0},Ma=_((e,t)=>{let r=g("ComboboxSearch",V3,e),{classNames:o,styles:n,unstyled:i,vars:a,withAriaAttributes:s,onKeyDown:l,withKeyboardNavigation:c,size:m,...d}=r,p=Ke(),u=p.getStyles("search"),f=Uo({targetType:"input",withAriaAttributes:s,withKeyboardNavigation:c,withExpandedAttribute:!1,onKeyDown:l,autoComplete:"off"});return B3(Pe,{ref:F3(t,p.store.searchRef),classNames:[{input:u.className},o],styles:[{input:u.style},n],size:m||p.size,...f,...d,__staticSelector:"Combobox"})});Ma.classes=He;Ma.displayName="@mantine/core/ComboboxSearch";import{jsx as j3}from"react/jsx-runtime";import{cloneElement as L3}from"react";import{useMergedRef as $3}from"@mantine/hooks";var H3={refProp:"ref",targetType:"input",withKeyboardNavigation:!0,withAriaAttributes:!0,withExpandedAttribute:!1,autoComplete:"off"},ac=_((e,t)=>{let{children:r,refProp:o,withKeyboardNavigation:n,withAriaAttributes:i,withExpandedAttribute:a,targetType:s,autoComplete:l,...c}=g("ComboboxTarget",H3,e);if(!Ze(r))throw new Error("Combobox.Target component children should be an element or a component that accepts ref. Fragments, strings, numbers and other primitive values are not supported");let m=Ke(),d=Uo({targetType:s,withAriaAttributes:i,withKeyboardNavigation:n,withExpandedAttribute:a,onKeyDown:r.props.onKeyDown,autoComplete:l}),p=L3(r,{...d,...c});return j3(Ae.Target,{ref:$3(t,m.store.targetRef),children:p})});ac.displayName="@mantine/core/ComboboxTarget";import{useRef as qo,useCallback as pt,useEffect as W3}from"react";import{useUncontrolled as G3}from"@mantine/hooks";function h0(e,t,r){for(let o=e-1;o>=0;o-=1)if(!t[o].hasAttribute("data-combobox-disabled"))return o;if(r){for(let o=t.length-1;o>-1;o-=1)if(!t[o].hasAttribute("data-combobox-disabled"))return o}return e}function v0(e,t,r){for(let o=e+1;o<t.length;o+=1)if(!t[o].hasAttribute("data-combobox-disabled"))return o;if(r){for(let o=0;o<t.length;o+=1)if(!t[o].hasAttribute("data-combobox-disabled"))return o}return e}function g0(e){for(let t=0;t<e.length;t+=1)if(!e[t].hasAttribute("data-combobox-disabled"))return t;return-1}function Ut({defaultOpened:e,opened:t,onOpenedChange:r,onDropdownClose:o,onDropdownOpen:n,loop:i=!0,scrollBehavior:a="instant"}={}){let[s,l]=G3({value:t,defaultValue:e,finalValue:!1,onChange:r}),c=qo(null),m=qo(-1),d=qo(null),p=qo(null),u=qo(-1),f=qo(-1),h=qo(-1),v=pt((V="unknown")=>{s||(l(!0),n?.(V))},[l,n,s]),b=pt((V="unknown")=>{s&&(l(!1),o?.(V))},[l,o,s]),x=pt((V="unknown")=>{s?b(V):v(V)},[b,v,s]),y=pt(()=>{let V=document.querySelector(`#${c.current} [data-combobox-selected]`);V?.removeAttribute("data-combobox-selected"),V?.removeAttribute("aria-selected")},[]),w=pt(V=>{let N=document.getElementById(c.current)?.querySelectorAll("[data-combobox-option]");if(!N)return null;let z=V>=N.length?0:V<0?N.length-1:V;return m.current=z,N?.[z]&&!N[z].hasAttribute("data-combobox-disabled")?(y(),N[z].setAttribute("data-combobox-selected","true"),N[z].setAttribute("aria-selected","true"),N[z].scrollIntoView({block:"nearest",behavior:a}),N[z].id):null},[a,y]),C=pt(()=>{let V=document.querySelector(`#${c.current} [data-combobox-active]`);if(V){let F=document.querySelectorAll(`#${c.current} [data-combobox-option]`),N=Array.from(F).findIndex(z=>z===V);return w(N)}return w(0)},[w]),k=pt(()=>w(v0(m.current,document.querySelectorAll(`#${c.current} [data-combobox-option]`),i)),[w,i]),R=pt(()=>w(h0(m.current,document.querySelectorAll(`#${c.current} [data-combobox-option]`),i)),[w,i]),P=pt(()=>w(g0(document.querySelectorAll(`#${c.current} [data-combobox-option]`))),[w]),A=pt((V="selected",F)=>{h.current=window.setTimeout(()=>{let N=document.querySelectorAll(`#${c.current} [data-combobox-option]`),z=Array.from(N).findIndex(E=>E.hasAttribute(`data-combobox-${V}`));m.current=z,F?.scrollIntoView&&N[z]?.scrollIntoView({block:"nearest",behavior:a})},0)},[]),M=pt(()=>{m.current=-1,y()},[y]),B=pt(()=>{document.querySelectorAll(`#${c.current} [data-combobox-option]`)?.[m.current]?.click()},[]),O=pt(V=>{c.current=V},[]),j=pt(()=>{u.current=window.setTimeout(()=>d.current.focus(),0)},[]),L=pt(()=>{f.current=window.setTimeout(()=>p.current.focus(),0)},[]),$=pt(()=>m.current,[]);return W3(()=>()=>{window.clearTimeout(u.current),window.clearTimeout(f.current),window.clearTimeout(h.current)},[]),{dropdownOpened:s,openDropdown:v,closeDropdown:b,toggleDropdown:x,selectedOptionIndex:m.current,getSelectedOptionIndex:$,selectOption:w,selectFirstOption:P,selectActiveOption:C,selectNextOption:k,selectPreviousOption:R,resetSelectedOption:M,updateSelectedOptionIndex:A,listId:c.current,setListId:O,clickSelectedOption:B,searchRef:d,focusSearchInput:j,targetRef:p,focusTarget:L}}var K3={keepMounted:!0,withinPortal:!0,resetSelectionOnOptionHover:!1,width:"target",transitionProps:{transition:"fade",duration:0}},U3=(e,{size:t,dropdownPadding:r})=>({options:{"--combobox-option-fz":ke(t),"--combobox-option-padding":K(t,"combobox-option-padding")},dropdown:{"--combobox-padding":r===void 0?void 0:T(r),"--combobox-option-fz":ke(t),"--combobox-option-padding":K(t,"combobox-option-padding")}});function ge(e){let t=g("Combobox",K3,e),{classNames:r,styles:o,unstyled:n,children:i,store:a,vars:s,onOptionSubmit:l,onClose:c,size:m,dropdownPadding:d,resetSelectionOnOptionHover:p,__staticSelector:u,readOnly:f,...h}=t,v=Ut(),b=a||v,x=I({name:u||"Combobox",classes:He,props:t,classNames:r,styles:o,unstyled:n,vars:s,varsResolver:U3}),y=()=>{c?.(),b.closeDropdown()};return b0(f0,{value:{getStyles:x,store:b,onOptionSubmit:l,size:m,resetSelectionOnOptionHover:p,readOnly:f},children:b0(Ae,{opened:b.dropdownOpened,...h,onChange:w=>!w&&y(),withRoles:!1,unstyled:n,children:i})})}var q3=e=>e;ge.extend=q3;ge.classes=He;ge.displayName="@mantine/core/Combobox";ge.Target=ac;ge.Dropdown=Ra;ge.Options=Aa;ge.Option=Ea;ge.Search=Ma;ge.Empty=za;ge.Chevron=Ko;ge.Footer=Ta;ge.Header=Ia;ge.EventsTarget=nc;ge.DropdownTarget=oc;ge.Group=Na;ge.ClearButton=rc;ge.HiddenInput=ic;import{jsx as Fr,jsxs as R0,Fragment as p6}from"react/jsx-runtime";import{jsx as _p,jsxs as a6}from"react/jsx-runtime";import{useRef as s6,useEffect as l6}from"react";import{useId as c6}from"@mantine/hooks";import{jsx as sc,jsxs as y0}from"react/jsx-runtime";import{forwardRef as Y3}from"react";import"@mantine/hooks";var vp={root:"m_5f75b09e",body:"m_5f6e695e",labelWrapper:"m_d3ea56bb",label:"m_8ee546b8",description:"m_328f68c0",error:"m_8e8a99cc"};var lc=vp,Yo=Y3(({__staticSelector:e,__stylesApiProps:t,className:r,classNames:o,styles:n,unstyled:i,children:a,label:s,description:l,id:c,disabled:m,error:d,size:p,labelPosition:u="left",bodyElement:f="div",labelElement:h="label",variant:v,style:b,vars:x,mod:y,...w},C)=>{let k=I({name:e,props:t,className:r,style:b,classes:vp,classNames:o,styles:n,unstyled:i});return sc(S,{...k("root"),ref:C,__vars:{"--label-fz":ke(p),"--label-lh":K(p,"label-lh")},mod:[{"label-position":u},y],variant:v,size:p,...w,children:y0(S,{component:f,htmlFor:f==="label"?c:void 0,...k("body"),children:[a,y0("div",{...k("labelWrapper"),"data-disabled":m||void 0,children:[s&&sc(S,{component:h,htmlFor:h==="label"?c:void 0,...k("label"),"data-disabled":m||void 0,children:s}),l&&sc(Pe.Description,{size:p,__inheritStyles:!1,...k("description"),children:l}),d&&typeof d!="boolean"&&sc(Pe.Error,{size:p,__inheritStyles:!1,...k("error"),children:d})]})]})})});Yo.displayName="@mantine/core/InlineInput";import{jsx as S0}from"react/jsx-runtime";import{useUncontrolled as J3}from"@mantine/hooks";import"react";import{createContext as X3,useContext as Z3}from"react";var x0=X3(null),w0=x0.Provider,Da=()=>Z3(x0);import"react";import"react/jsx-runtime";import"@mantine/hooks";var[_0,gp]=qe();var bp={card:"m_26775b0a"};var Q3={withBorder:!0},e6=(e,{radius:t})=>({card:{"--card-radius":ee(t)}}),Oa=_((e,t)=>{let r=g("CheckboxCard",Q3,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,checked:c,mod:m,withBorder:d,value:p,onClick:u,defaultChecked:f,onChange:h,...v}=r,b=I({name:"CheckboxCard",classes:bp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:e6,rootSelector:"card"}),x=Da(),y=typeof c=="boolean"?c:x?x.value.includes(p||""):void 0,[w,C]=J3({value:y,defaultValue:f,finalValue:!1,onChange:h});return S0(_0,{value:{checked:w},children:S0(Ie,{ref:t,mod:[{"with-border":d,checked:w},m],...b("card"),...v,role:"checkbox","aria-checked":w,onClick:k=>{u?.(k),x?.onChange(p||""),C(!w)}})})});Oa.displayName="@mantine/core/CheckboxCard";Oa.classes=bp;import{jsx as yp}from"react/jsx-runtime";import{useUncontrolled as r6}from"@mantine/hooks";import"react";import{jsx as C0,Fragment as t6}from"react/jsx-runtime";import"react";import"@mantine/hooks";function On({children:e,role:t}){let r=Et();return r?C0("div",{role:t,"aria-labelledby":r.labelId,"aria-describedby":r.describedBy,children:e}):C0(t6,{children:e})}var o6={},Ba=_((e,t)=>{let{value:r,defaultValue:o,onChange:n,size:i,wrapperProps:a,children:s,readOnly:l,...c}=g("CheckboxGroup",o6,e),[m,d]=r6({value:r,defaultValue:o,finalValue:[],onChange:n});return yp(w0,{value:{value:m,onChange:u=>{let f=typeof u=="string"?u:u.currentTarget.value;!l&&d(m.includes(f)?m.filter(h=>h!==f):[...m,f])},size:i},children:yp(Pe.Wrapper,{size:i,ref:t,...a,...c,labelElement:"div",__staticSelector:"CheckboxGroup",children:yp(On,{role:"group",children:s})})})});Ba.classes=Pe.Wrapper.classes;Ba.displayName="@mantine/core/CheckboxGroup";import{jsx as k0}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as Fa}from"react/jsx-runtime";import"react";import"@mantine/hooks";function po({size:e,style:t,...r}){let o=e!==void 0?{width:T(e),height:T(e),...t}:t;return Fa("svg",{viewBox:"0 0 10 7",fill:"none",xmlns:"http://www.w3.org/2000/svg",style:o,"aria-hidden":!0,...r,children:Fa("path",{d:"M4 4.586L1.707 2.293A1 1 0 1 0 .293 3.707l3 3a.997.997 0 0 0 1.414 0l5-5A1 1 0 1 0 8.293.293L4 4.586z",fill:"currentColor",fillRule:"evenodd",clipRule:"evenodd"})})}function cc({indeterminate:e,...t}){return e?Fa("svg",{xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 32 6","aria-hidden":!0,...t,children:Fa("rect",{width:"32",height:"6",fill:"currentColor",rx:"3"})}):Fa(po,{...t})}var xp={indicator:"m_5e5256ee",icon:"m_1b1c543a","indicator--outline":"m_76e20374"};var n6={icon:cc},i6=(e,{radius:t,color:r,size:o,iconColor:n,variant:i,autoContrast:a})=>{let s=Le({color:r||e.primaryColor,theme:e}),l=s.isThemeColor&&s.shade===void 0?`var(--mantine-color-${s.color}-outline)`:s.color;return{indicator:{"--checkbox-size":K(o,"checkbox-size"),"--checkbox-radius":t===void 0?void 0:ee(t),"--checkbox-color":i==="outline"?l:ie(r,e),"--checkbox-icon-color":n?ie(n,e):Je(a,e)?We({color:r,theme:e,autoContrast:a}):void 0}}},Va=_((e,t)=>{let r=g("CheckboxIndicator",n6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,icon:c,indeterminate:m,radius:d,color:p,iconColor:u,autoContrast:f,checked:h,mod:v,variant:b,disabled:x,...y}=r,w=c,C=I({name:"CheckboxIndicator",classes:xp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:i6,rootSelector:"indicator"}),k=gp(),R=typeof h=="boolean"||typeof m=="boolean"?h||m:k?.checked||!1;return k0(S,{ref:t,...C("indicator",{variant:b}),variant:b,mod:[{checked:R,disabled:x},v],...y,children:k0(w,{indeterminate:m,...C("icon")})})});Va.displayName="@mantine/core/CheckboxIndicator";Va.classes=xp;var wp={root:"m_bf2d988c",inner:"m_26062bec",input:"m_26063560",icon:"m_bf295423","input--outline":"m_215c4542"};var m6={labelPosition:"right",icon:cc},d6=(e,{radius:t,color:r,size:o,iconColor:n,variant:i,autoContrast:a})=>{let s=Le({color:r||e.primaryColor,theme:e}),l=s.isThemeColor&&s.shade===void 0?`var(--mantine-color-${s.color}-outline)`:s.color;return{root:{"--checkbox-size":K(o,"checkbox-size"),"--checkbox-radius":t===void 0?void 0:ee(t),"--checkbox-color":i==="outline"?l:ie(r,e),"--checkbox-icon-color":n?ie(n,e):Je(a,e)?We({color:r,theme:e,autoContrast:a}):void 0}}},Bn=_((e,t)=>{let r=g("Checkbox",m6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,color:c,label:m,id:d,size:p,radius:u,wrapperProps:f,checked:h,labelPosition:v,description:b,error:x,disabled:y,variant:w,indeterminate:C,icon:k,rootRef:R,iconColor:P,onChange:A,autoContrast:M,mod:B,...O}=r,j=Da(),L=p||j?.size,$=k,V=I({name:"Checkbox",props:r,classes:wp,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:d6}),{styleProps:F,rest:N}=Qe(O),z=c6(d),E=j?{checked:j.value.includes(N.value),onChange:Z=>{j.onChange(Z),A?.(Z)}}:{},D=s6(null),H=t||D;return l6(()=>{H&&"current"in H&&H.current&&(H.current.indeterminate=C||!1)},[C,H]),_p(Yo,{...V("root"),__staticSelector:"Checkbox",__stylesApiProps:r,id:z,size:L,labelPosition:v,label:m,description:b,error:x,disabled:y,classNames:o,styles:a,unstyled:s,"data-checked":E.checked||h||void 0,variant:w,ref:R,mod:B,...F,...f,children:a6(S,{...V("inner"),mod:{"data-label-position":v},children:[_p(S,{component:"input",id:z,ref:H,checked:h,disabled:y,mod:{error:!!x,indeterminate:C},...V("input",{focusable:!0,variant:w}),onChange:A,...N,...E,type:"checkbox"}),_p($,{indeterminate:C,...V("icon")})]})})});Bn.classes={...wp,...lc};Bn.displayName="@mantine/core/Checkbox";Bn.Group=Ba;Bn.Indicator=Va;Bn.Card=Oa;function At(e){return"group"in e}function mc({options:e,search:t,limit:r}){let o=t.trim().toLowerCase(),n=[];for(let i=0;i<e.length;i+=1){let a=e[i];if(n.length===r)return n;At(a)&&n.push({group:a.group,items:mc({options:a.items,search:t,limit:r-n.length})}),At(a)||a.label.toLowerCase().includes(o)&&n.push(a)}return n}function P0(e){if(e.length===0)return!0;for(let t of e)if(!("group"in t)||t.items.length>0)return!1;return!0}function Sp(e,t=new Set){if(Array.isArray(e))for(let r of e)if(At(r))Sp(r.items,t);else{if(typeof r.value>"u")throw new Error("[@mantine/core] Each option must have value property");if(typeof r.value!="string")throw new Error(`[@mantine/core] Option value must be a string, other data formats are not supported, got ${typeof r.value}`);if(t.has(r.value))throw new Error(`[@mantine/core] Duplicate options are not supported. Option with value "${r.value}" was provided more than once`);t.add(r.value)}}function u6(e,t){return Array.isArray(e)?e.includes(t):e===t}function z0({data:e,withCheckIcon:t,value:r,checkIconPosition:o,unstyled:n,renderOption:i}){if(!At(e)){let s=u6(r,e.value),l=t&&s&&Fr(po,{className:He.optionsDropdownCheckIcon}),c=R0(p6,{children:[o==="left"&&l,Fr("span",{children:e.label}),o==="right"&&l]});return Fr(ge.Option,{value:e.value,disabled:e.disabled,className:Se({[He.optionsDropdownOption]:!n}),"data-reverse":o==="right"||void 0,"data-checked":s||void 0,"aria-selected":s,active:s,children:typeof i=="function"?i({option:e,checked:s}):c})}let a=e.items.map(s=>Fr(z0,{data:s,value:r,unstyled:n,withCheckIcon:t,checkIconPosition:o,renderOption:i},s.value));return Fr(ge.Group,{label:e.group,children:a})}function Vr({data:e,hidden:t,hiddenWhenEmpty:r,filter:o,search:n,limit:i,maxDropdownHeight:a,withScrollArea:s=!0,filterOptions:l=!0,withCheckIcon:c=!1,value:m,checkIconPosition:d,nothingFoundMessage:p,unstyled:u,labelId:f,renderOption:h,scrollAreaProps:v,"aria-label":b}){Sp(e);let y=typeof n=="string"?(o||mc)({options:e,search:l?n:"",limit:i??1/0}):e,w=P0(y),C=y.map(k=>Fr(z0,{data:k,withCheckIcon:c,value:m,checkIconPosition:d,unstyled:u,renderOption:h},At(k)?k.group:k.value));return Fr(ge.Dropdown,{hidden:t||r&&w,"data-composed":!0,children:R0(ge.Options,{labelledBy:f,"aria-label":b,children:[s?Fr(It.Autosize,{mah:a??220,type:"scroll",scrollbarSize:"var(--combobox-padding)",offsetScrollbars:"y",...v,children:C}):C,w&&p&&Fr(ge.Empty,{children:p})]})})}var b6={},Cp=_((e,t)=>{let r=g("Autocomplete",b6,e),{classNames:o,styles:n,unstyled:i,vars:a,dropdownOpened:s,defaultDropdownOpened:l,onDropdownClose:c,onDropdownOpen:m,onFocus:d,onBlur:p,onClick:u,onChange:f,data:h,value:v,defaultValue:b,selectFirstOptionOnChange:x,onOptionSubmit:y,comboboxProps:w,readOnly:C,disabled:k,filter:R,limit:P,withScrollArea:A,maxDropdownHeight:M,size:B,id:O,renderOption:j,autoComplete:L,scrollAreaProps:$,onClear:V,clearButtonProps:F,error:N,clearable:z,rightSection:E,...D}=r,H=v6(O),Z=Kt(h),ae=vr(Z),[X,J]=g6({value:v,defaultValue:b,finalValue:"",onChange:f}),se=Ut({opened:s,defaultOpened:l,onDropdownOpen:m,onDropdownClose:()=>{c?.(),se.resetSelectedOption()}}),U=de=>{J(de),se.resetSelectedOption()},{resolvedClassNames:me,resolvedStyles:pe}=Oe({props:r,styles:n,classNames:o});h6(()=>{x&&se.selectFirstOption()},[x,X]);let ue=dc(ge.ClearButton,{...F,onClear:()=>{U(""),V?.()}});return f6(ge,{store:se,__staticSelector:"Autocomplete",classNames:me,styles:pe,unstyled:i,readOnly:C,onOptionSubmit:de=>{y?.(de),U(ae[de].label),se.closeDropdown()},size:B,...w,children:[dc(ge.Target,{autoComplete:L,children:dc(Re,{ref:t,...D,size:B,__staticSelector:"Autocomplete",__clearSection:ue,__clearable:z&&!!X&&!k&&!C,rightSection:E,disabled:k,readOnly:C,value:X,error:N,onChange:de=>{U(de.currentTarget.value),se.openDropdown(),x&&se.selectFirstOption()},onFocus:de=>{se.openDropdown(),d?.(de)},onBlur:de=>{se.closeDropdown(),p?.(de)},onClick:de=>{se.openDropdown(),u?.(de)},classNames:me,styles:pe,unstyled:i,id:H})}),dc(Vr,{data:Z,hidden:C||k,filter:R,search:X,limit:P,hiddenWhenEmpty:!0,withScrollArea:A,maxDropdownHeight:M,unstyled:i,labelId:D.label?`${H}-label`:void 0,"aria-label":D.label?void 0:D["aria-label"],renderOption:j,scrollAreaProps:$})]})});Cp.classes={...Re.classes,...ge.classes};Cp.displayName="@mantine/core/Autocomplete";import{jsx as pc}from"react/jsx-runtime";import{useState as k6,useEffect as P6}from"react";import"@mantine/hooks";import{jsx as E0}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{createContext as y6,useContext as x6}from"react";var T0=y6(null),N0=T0.Provider;function I0(){return{withinGroup:!!x6(T0)}}var Fn={group:"m_11def92b",root:"m_f85678b6",image:"m_11f8ac07",placeholder:"m_104cd71f"};var w6={},_6=(e,{spacing:t})=>({group:{"--ag-spacing":xe(t)}}),ja=_((e,t)=>{let r=g("AvatarGroup",w6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,spacing:c,...m}=r,d=I({name:"AvatarGroup",classes:Fn,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:_6,rootSelector:"group"});return E0(N0,{value:!0,children:E0(S,{ref:t,...d("group"),...m})})});ja.classes=Fn;ja.displayName="@mantine/core/AvatarGroup";import{jsx as A0}from"react/jsx-runtime";function M0(e){return A0("svg",{...e,"data-avatar-placeholder-icon":!0,viewBox:"0 0 15 15",fill:"none",xmlns:"http://www.w3.org/2000/svg",children:A0("path",{d:"M0.877014 7.49988C0.877014 3.84219 3.84216 0.877045 7.49985 0.877045C11.1575 0.877045 14.1227 3.84219 14.1227 7.49988C14.1227 11.1575 11.1575 14.1227 7.49985 14.1227C3.84216 14.1227 0.877014 11.1575 0.877014 7.49988ZM7.49985 1.82704C4.36683 1.82704 1.82701 4.36686 1.82701 7.49988C1.82701 8.97196 2.38774 10.3131 3.30727 11.3213C4.19074 9.94119 5.73818 9.02499 7.50023 9.02499C9.26206 9.02499 10.8093 9.94097 11.6929 11.3208C12.6121 10.3127 13.1727 8.97172 13.1727 7.49988C13.1727 4.36686 10.6328 1.82704 7.49985 1.82704ZM10.9818 11.9787C10.2839 10.7795 8.9857 9.97499 7.50023 9.97499C6.01458 9.97499 4.71624 10.7797 4.01845 11.9791C4.97952 12.7272 6.18765 13.1727 7.49985 13.1727C8.81227 13.1727 10.0206 12.727 10.9818 11.9787ZM5.14999 6.50487C5.14999 5.207 6.20212 4.15487 7.49999 4.15487C8.79786 4.15487 9.84999 5.207 9.84999 6.50487C9.84999 7.80274 8.79786 8.85487 7.49999 8.85487C6.20212 8.85487 5.14999 7.80274 5.14999 6.50487ZM7.49999 5.10487C6.72679 5.10487 6.09999 5.73167 6.09999 6.50487C6.09999 7.27807 6.72679 7.90487 7.49999 7.90487C8.27319 7.90487 8.89999 7.27807 8.89999 6.50487C8.89999 5.73167 8.27319 5.10487 7.49999 5.10487Z",fill:"currentColor",fillRule:"evenodd",clipRule:"evenodd"})})}function S6(e){let t=0;for(let r=0;r<e.length;r+=1){let o=e.charCodeAt(r);t=(t<<5)-t+o,t|=0}return t}var C6=["blue","cyan","grape","green","indigo","lime","orange","pink","red","teal","violet"];function D0(e,t=C6){let r=S6(e),o=Math.abs(r)%t.length;return t[o]}function O0(e,t=2){let r=e.split(" ");return r.length===1?e.slice(0,t).toUpperCase():r.map(o=>o[0]).slice(0,t).join("").toUpperCase()}var R6={},z6=(e,{size:t,radius:r,variant:o,gradient:n,color:i,autoContrast:a,name:s,allowedInitialsColors:l})=>{let c=i==="initials"&&typeof s=="string"?D0(s,l):i,m=e.variantColorResolver({color:c||"gray",theme:e,gradient:n,variant:o||"light",autoContrast:a});return{root:{"--avatar-size":K(t,"avatar-size"),"--avatar-radius":r===void 0?void 0:ee(r),"--avatar-bg":c||o?m.background:void 0,"--avatar-color":c||o?m.color:void 0,"--avatar-bd":c||o?m.border:void 0}}},uc=we((e,t)=>{let r=g("Avatar",R6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,src:c,alt:m,radius:d,color:p,gradient:u,imageProps:f,children:h,autoContrast:v,mod:b,name:x,allowedInitialsColors:y,...w}=r,C=I0(),[k,R]=k6(!c),P=I({name:"Avatar",props:r,classes:Fn,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:z6});return P6(()=>R(!c),[c]),pc(S,{...P("root"),mod:[{"within-group":C.withinGroup},b],ref:t,...w,children:k?pc("span",{...P("placeholder"),title:m,children:h||typeof x=="string"&&O0(x)||pc(M0,{})}):pc("img",{...f,...P("image"),src:c,alt:m,onError:A=>{R(!0),f?.onError?.(A)}})})});uc.classes=Fn;uc.displayName="@mantine/core/Avatar";uc.Group=ja;import{jsx as T6}from"react/jsx-runtime";import"react";import"@mantine/hooks";var kp={root:"m_2ce0de02"};var N6={},I6=(e,{radius:t})=>({root:{"--bi-radius":t===void 0?void 0:ee(t)}}),Pp=we((e,t)=>{let r=g("BackgroundImage",N6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,radius:c,src:m,variant:d,...p}=r,u=I({name:"BackgroundImage",props:r,classes:kp,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:I6});return T6(S,{ref:t,variant:d,...u("root",{style:{backgroundImage:`url(${m})`}}),...p})});Pp.classes=kp;Pp.displayName="@mantine/core/BackgroundImage";import{jsxs as E6,jsx as zp}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Rp={root:"m_347db0ec","root--dot":"m_fbd81e3d",label:"m_5add502a",section:"m_91fdda9b"};var A6={},M6=(e,{radius:t,color:r,gradient:o,variant:n,size:i,autoContrast:a})=>{let s=e.variantColorResolver({color:r||e.primaryColor,theme:e,gradient:o,variant:n||"filled",autoContrast:a});return{root:{"--badge-height":K(i,"badge-height"),"--badge-padding-x":K(i,"badge-padding-x"),"--badge-fz":K(i,"badge-fz"),"--badge-radius":t===void 0?void 0:ee(t),"--badge-bg":r||n?s.background:void 0,"--badge-color":r||n?s.color:void 0,"--badge-bd":r||n?s.border:void 0,"--badge-dot-color":n==="dot"?ie(r,e):void 0}}},Tp=we((e,t)=>{let r=g("Badge",A6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,radius:c,color:m,gradient:d,leftSection:p,rightSection:u,children:f,variant:h,fullWidth:v,autoContrast:b,circle:x,mod:y,...w}=r,C=I({name:"Badge",props:r,classes:Rp,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:M6});return E6(S,{variant:h,mod:[{block:v,circle:x,"with-right-section":!!u,"with-left-section":!!p},y],...C("root",{variant:h}),ref:t,...w,children:[p&&zp("span",{...C("section"),"data-position":"left",children:p}),zp("span",{...C("label"),children:f}),u&&zp("span",{...C("section"),"data-position":"right",children:u})]})});Tp.classes=Rp;Tp.displayName="@mantine/core/Badge";import{jsxs as D6,jsx as B0}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Np={root:"m_ddec01c0",icon:"m_dde7bd57",cite:"m_dde51a35"};var O6={iconSize:48},B6=(e,{color:t,iconSize:r,radius:o})=>{let n=Le({color:t||e.primaryColor,theme:e,colorScheme:"dark"}),i=Le({color:t||e.primaryColor,theme:e,colorScheme:"light"});return{root:{"--bq-bg-light":mt(i.value,.07),"--bq-bg-dark":mt(n.value,.06),"--bq-bd":ie(t,e),"--bq-icon-size":T(r),"--bq-radius":ee(o)}}},Ip=_((e,t)=>{let r=g("Blockquote",O6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,children:c,icon:m,iconSize:d,cite:p,...u}=r,f=I({name:"Blockquote",classes:Np,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:B6});return D6(S,{component:"blockquote",ref:t,...f("root"),...u,children:[m&&B0("span",{...f("icon"),children:m}),c,p&&B0("cite",{...f("cite"),children:p})]})});Ip.classes=Np;Ip.displayName="@mantine/core/Blockquote";import{jsx as F6}from"react/jsx-runtime";import{Children as V6,cloneElement as j6,createElement as F0}from"react";import"@mantine/hooks";var Ep={root:"m_8b3717df",breadcrumb:"m_f678d540",separator:"m_3b8f2208"};var L6={separator:"/"},$6=(e,{separatorMargin:t})=>({root:{"--bc-separator-margin":xe(t)}}),Ap=_((e,t)=>{let r=g("Breadcrumbs",L6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,children:c,separator:m,separatorMargin:d,...p}=r,u=I({name:"Breadcrumbs",classes:Ep,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:$6}),f=V6.toArray(c).reduce((h,v,b,x)=>{let y=Ze(v)?j6(v,{...u("breadcrumb",{className:v.props?.className}),key:b}):F0("div",{...u("breadcrumb"),key:b},v);return h.push(y),b!==x.length-1&&h.push(F0(S,{...u("separator"),key:`separator-${b}`},m)),h},[]);return F6(S,{ref:t,...u("root"),...p,children:f})});Ap.classes=Ep;Ap.displayName="@mantine/core/Breadcrumbs";import{jsxs as H6,jsx as W6}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Mp={root:"m_fea6bf1a",burger:"m_d4fb9cad"};var G6={},K6=(e,{color:t,size:r,lineSize:o,transitionDuration:n,transitionTimingFunction:i})=>({root:{"--burger-color":t?ie(t,e):void 0,"--burger-size":K(r,"burger-size"),"--burger-line-size":o?T(o):void 0,"--burger-transition-duration":n===void 0?void 0:`${n}ms`,"--burger-transition-timing-function":i}}),Dp=_((e,t)=>{let r=g("Burger",G6,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,opened:c,children:m,transitionDuration:d,transitionTimingFunction:p,lineSize:u,...f}=r,h=I({name:"Burger",classes:Mp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:K6});return H6(Ie,{...h("root"),ref:t,...f,children:[W6(S,{mod:["reduce-motion",{opened:c}],...h("burger")}),m]})});Dp.classes=Mp;Dp.displayName="@mantine/core/Burger";import{jsxs as L0,jsx as Vn}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as U6}from"react/jsx-runtime";import"react";import"@mantine/hooks";var jr={root:"m_77c9d27d",inner:"m_80f1301b",label:"m_811560b9",section:"m_a74036a",loader:"m_a25b86ee",group:"m_80d6d844",groupSection:"m_70be2a01"};var V0={orientation:"horizontal"},q6=(e,{borderWidth:t})=>({group:{"--button-border-width":T(t)}}),La=_((e,t)=>{let r=g("ButtonGroup",V0,e),{className:o,style:n,classNames:i,styles:a,unstyled:s,orientation:l,vars:c,borderWidth:m,variant:d,mod:p,...u}=g("ButtonGroup",V0,e),f=I({name:"ButtonGroup",props:r,classes:jr,className:o,style:n,classNames:i,styles:a,unstyled:s,vars:c,varsResolver:q6,rootSelector:"group"});return U6(S,{...f("group"),ref:t,variant:d,mod:[{"data-orientation":l},p],role:"group",...u})});La.classes=jr;La.displayName="@mantine/core/ButtonGroup";import{jsx as Y6}from"react/jsx-runtime";import"react";import"@mantine/hooks";var j0={},X6=(e,{radius:t,color:r,gradient:o,variant:n,autoContrast:i,size:a})=>{let s=e.variantColorResolver({color:r||e.primaryColor,theme:e,gradient:o,variant:n||"filled",autoContrast:i});return{groupSection:{"--section-height":K(a,"section-height"),"--section-padding-x":K(a,"section-padding-x"),"--section-fz":a?.includes("compact")?ke(a.replace("compact-","")):ke(a),"--section-radius":t===void 0?void 0:ee(t),"--section-bg":r||n?s.background:void 0,"--section-color":s.color,"--section-bd":r||n?s.border:void 0}}},$a=_((e,t)=>{let r=g("ButtonGroupSection",j0,e),{className:o,style:n,classNames:i,styles:a,unstyled:s,vars:l,variant:c,gradient:m,radius:d,autoContrast:p,...u}=g("ButtonGroupSection",j0,e),f=I({name:"ButtonGroupSection",props:r,classes:jr,className:o,style:n,classNames:i,styles:a,unstyled:s,vars:l,varsResolver:X6,rootSelector:"groupSection"});return Y6(S,{...f("groupSection"),ref:t,variant:c,...u})});$a.classes=jr;$a.displayName="@mantine/core/ButtonGroupSection";var Z6={in:{opacity:1,transform:`translate(-50%, calc(-50% + ${T(1)}))`},out:{opacity:0,transform:"translate(-50%, -200%)"},common:{transformOrigin:"center"},transitionProperty:"transform, opacity"},J6={},Q6=(e,{radius:t,color:r,gradient:o,variant:n,size:i,justify:a,autoContrast:s})=>{let l=e.variantColorResolver({color:r||e.primaryColor,theme:e,gradient:o,variant:n||"filled",autoContrast:s});return{root:{"--button-justify":a,"--button-height":K(i,"button-height"),"--button-padding-x":K(i,"button-padding-x"),"--button-fz":i?.includes("compact")?ke(i.replace("compact-","")):ke(i),"--button-radius":t===void 0?void 0:ee(t),"--button-bg":r||n?l.background:void 0,"--button-hover":r||n?l.hover:void 0,"--button-color":l.color,"--button-bd":r||n?l.border:void 0,"--button-hover-color":r||n?l.hoverColor:void 0}}},Ha=we((e,t)=>{let r=g("Button",J6,e),{style:o,vars:n,className:i,color:a,disabled:s,children:l,leftSection:c,rightSection:m,fullWidth:d,variant:p,radius:u,loading:f,loaderProps:h,gradient:v,classNames:b,styles:x,unstyled:y,"data-disabled":w,autoContrast:C,mod:k,...R}=r,P=I({name:"Button",props:r,classes:jr,className:i,style:o,classNames:b,styles:x,unstyled:y,vars:n,varsResolver:Q6}),A=!!c,M=!!m;return L0(Ie,{ref:t,...P("root",{active:!s&&!f&&!w}),unstyled:y,variant:p,disabled:s||f,mod:[{disabled:s||w,loading:f,block:d,"with-left-section":A,"with-right-section":M},k],...R,children:[Vn(Ge,{mounted:!!f,transition:Z6,duration:150,children:B=>Vn(S,{component:"span",...P("loader",{style:B}),"aria-hidden":!0,children:Vn(vt,{color:"var(--button-color)",size:"calc(var(--button-height) / 1.8)",...h})})}),L0("span",{...P("inner"),children:[c&&Vn(S,{component:"span",...P("section"),mod:{position:"left"},children:c}),Vn(S,{component:"span",mod:{loading:f},...P("label"),children:l}),m&&Vn(S,{component:"span",...P("section"),mod:{position:"right"},children:m})]})]})});Ha.classes=jr;Ha.displayName="@mantine/core/Button";Ha.Group=La;Ha.GroupSection=$a;import{jsx as W0}from"react/jsx-runtime";import{Children as rP,cloneElement as oP}from"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[$0,H0]=ye("Card component was not found in tree");import{jsx as eP}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Wa={root:"m_e615b15f",section:"m_599a2148"};var tP={},jn=we((e,t)=>{let r=g("CardSection",tP,e),{classNames:o,className:n,style:i,styles:a,vars:s,withBorder:l,inheritPadding:c,mod:m,...d}=r,p=H0();return eP(S,{ref:t,mod:[{"with-border":l,"inherit-padding":c},m],...p.getStyles("section",{className:n,style:i,styles:a,classNames:o}),...d})});jn.classes=Wa;jn.displayName="@mantine/core/CardSection";var nP={},iP=(e,{padding:t})=>({root:{"--card-padding":xe(t)}}),fc=we((e,t)=>{let r=g("Card",nP,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,children:c,padding:m,...d}=r,p=I({name:"Card",props:r,classes:Wa,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:iP}),u=rP.toArray(c),f=u.map((h,v)=>typeof h=="object"&&h&&"type"in h&&h.type===jn?oP(h,{"data-first-section":v===0||void 0,"data-last-section":v===u.length-1||void 0}):h);return W0($0,{value:{getStyles:p},children:W0(Ar,{ref:t,unstyled:s,...p("root"),...d,children:f})})});fc.classes=Wa;fc.displayName="@mantine/core/Card";fc.Section=jn;import{jsx as aP}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Op={root:"m_4451eb3a"};var sP={},Bp=we((e,t)=>{let r=g("Center",sP,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,inline:c,mod:m,...d}=r,p=I({name:"Center",props:r,classes:Op,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l});return aP(S,{ref:t,mod:[{inline:c},m],...p("root"),...d})});Bp.classes=Op;Bp.displayName="@mantine/core/Center";import{jsxs as U0,jsx as vc}from"react/jsx-runtime";import{useId as dP,useUncontrolled as pP}from"@mantine/hooks";import"react";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[G0,K0]=qe();import{jsx as lP}from"react/jsx-runtime";import{useUncontrolled as cP}from"@mantine/hooks";import"react";var mP={};function hc(e){let{value:t,defaultValue:r,onChange:o,multiple:n,children:i}=g("ChipGroup",mP,e),[a,s]=cP({value:t,defaultValue:r,finalValue:n?[]:null,onChange:o});return lP(G0,{value:{isChipSelected:m=>Array.isArray(a)?a.includes(m):m===a,onChange:m=>{let d=m.currentTarget.value;Array.isArray(a)?s(a.includes(d)?a.filter(p=>p!==d):[...a,d]):s(d)},multiple:n},children:i})}hc.displayName="@mantine/core/ChipGroup";var Fp={root:"m_f59ffda3",label:"m_be049a53","label--outline":"m_3904c1af","label--filled":"m_fa109255","label--light":"m_f7e165c3",iconWrapper:"m_9ac86df9",checkIcon:"m_d6d72580",input:"m_bde07329"};var uP={type:"checkbox"},fP=(e,{size:t,radius:r,variant:o,color:n,autoContrast:i})=>{let a=e.variantColorResolver({color:n||e.primaryColor,theme:e,variant:o||"filled",autoContrast:i});return{root:{"--chip-fz":ke(t),"--chip-size":K(t,"chip-size"),"--chip-radius":r===void 0?void 0:ee(r),"--chip-checked-padding":K(t,"chip-checked-padding"),"--chip-padding":K(t,"chip-padding"),"--chip-icon-size":K(t,"chip-icon-size"),"--chip-bg":n||o?a.background:void 0,"--chip-hover":n||o?a.hover:void 0,"--chip-color":n||o?a.color:void 0,"--chip-bd":n||o?a.border:void 0,"--chip-spacing":K(t,"chip-spacing")}}},gc=_((e,t)=>{let r=g("Chip",uP,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,id:c,checked:m,defaultChecked:d,onChange:p,value:u,wrapperProps:f,type:h,disabled:v,children:b,size:x,variant:y,icon:w,rootRef:C,autoContrast:k,mod:R,...P}=r,A=I({name:"Chip",classes:Fp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:fP}),M=K0(),B=dP(c),{styleProps:O,rest:j}=Qe(P),[L,$]=pP({value:m,defaultValue:d,finalValue:!1,onChange:p}),V=M?{checked:M.isChipSelected(u),onChange:N=>{M.onChange(N),p?.(N.currentTarget.checked)},type:M.multiple?"checkbox":"radio"}:{},F=V.checked||L;return U0(S,{size:x,variant:y,ref:C,mod:R,...A("root"),...O,...f,children:[vc("input",{type:h,...A("input"),checked:F,onChange:N=>$(N.currentTarget.checked),id:B,disabled:v,ref:t,value:u,...V,...j}),U0("label",{htmlFor:B,"data-checked":F||void 0,"data-disabled":v||void 0,...A("label",{variant:y||"filled"}),children:[F&&vc("span",{...A("iconWrapper"),children:w||vc(po,{...A("checkIcon")})}),vc("span",{children:b})]})]})});gc.classes=Fp;gc.displayName="@mantine/core/Chip";gc.Group=hc;import{jsx as hP}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Vp={root:"m_b183c0a2"};var vP={},gP=(e,{color:t})=>({root:{"--code-bg":t?ie(t,e):void 0}}),jp=_((e,t)=>{let r=g("Code",vP,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,color:c,block:m,variant:d,mod:p,...u}=r,f=I({name:"Code",props:r,classes:Vp,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:gP});return hP(S,{component:m?"pre":"code",variant:d,ref:t,mod:[{block:m},p],...f("root"),...u,dir:"ltr"})});jp.classes=Vp;jp.displayName="@mantine/core/Code";import{jsx as $n,jsxs as Sc,Fragment as eR}from"react/jsx-runtime";import{useRef as Cc,useState as tR}from"react";import{useUncontrolled as rR,useDidUpdate as oy}from"@mantine/hooks";import{jsxs as bP,jsx as bc}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Lp={root:"m_de3d2490",colorOverlay:"m_862f3d1b",shadowOverlay:"m_98ae7f22",alphaOverlay:"m_95709ac0",childrenOverlay:"m_93e74e3"};var q0={withShadow:!0},yP=(e,{radius:t,size:r})=>({root:{"--cs-radius":t===void 0?void 0:ee(t),"--cs-size":T(r)}}),Lr=we((e,t)=>{let r=g("ColorSwatch",q0,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,color:c,size:m,radius:d,withShadow:p,children:u,variant:f,...h}=g("ColorSwatch",q0,r),v=I({name:"ColorSwatch",props:r,classes:Lp,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:yP});return bP(S,{ref:t,variant:f,size:m,...v("root",{focusable:!0}),...h,children:[bc("span",{...v("alphaOverlay")}),p&&bc("span",{...v("shadowOverlay")}),bc("span",{...v("colorOverlay",{style:{backgroundColor:c}})}),bc("span",{...v("childrenOverlay"),children:u})]})});Lr.classes=Lp;Lr.displayName="@mantine/core/ColorSwatch";import{jsx as VP}from"react/jsx-runtime";import{forwardRef as jP}from"react";import"@mantine/hooks";import{jsxs as _P,jsx as SP}from"react/jsx-runtime";import{useState as CP,useRef as kP,createElement as PP}from"react";import{useMove as RP,useDidUpdate as zP,useMergedRef as TP,clampUseMovePosition as NP}from"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Y0,Ln]=qe(null);import{jsx as xP}from"react/jsx-runtime";import{forwardRef as wP}from"react";import"@mantine/hooks";var Ga=wP(({position:e,...t},r)=>xP(S,{ref:r,__vars:{"--thumb-y-offset":`${e.y*100}%`,"--thumb-x-offset":`${e.x*100}%`},...t}));Ga.displayName="@mantine/core/ColorPickerThumb";var Ka={wrapper:"m_fee9c77",preview:"m_9dddfbac",body:"m_bffecc3e",sliders:"m_3283bb96",thumb:"m_40d572ba",swatch:"m_d8ee6fd8",swatches:"m_5711e686",saturation:"m_202a296e",saturationOverlay:"m_11b3db02",slider:"m_d856d47d",sliderOverlay:"m_8f327113"};var IP={},Ua=_((e,t)=>{let r=g("ColorSlider",IP,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,onChange:c,onChangeEnd:m,maxValue:d,round:p,size:u="md",focusable:f=!0,value:h,overlays:v,thumbColor:b="transparent",onScrubStart:x,onScrubEnd:y,__staticSelector:w="ColorPicker",...C}=r,k=I({name:w,classes:Ka,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s}),P=Ln()?.getStyles||k,A=ve(),[M,B]=CP({y:0,x:h/d}),O=kP(M),j=N=>p?Math.round(N*d):N*d,{ref:L}=RP(({x:N,y:z})=>{O.current={x:N,y:z},c?.(j(N))},{onScrubEnd:()=>{let{x:N}=O.current;m?.(j(N)),y?.()},onScrubStart:x});zP(()=>{B({y:0,x:h/d})},[h]);let $=(N,z)=>{N.preventDefault();let E=NP(z);c?.(j(E.x)),m?.(j(E.x))},V=N=>{switch(N.key){case"ArrowRight":{$(N,{x:M.x+.05,y:M.y});break}case"ArrowLeft":{$(N,{x:M.x-.05,y:M.y});break}}},F=v.map((N,z)=>PP("div",{...P("sliderOverlay"),style:N,key:z}));return _P(S,{...C,ref:TP(L,t),...P("slider"),role:"slider","aria-valuenow":h,"aria-valuemax":d,"aria-valuemin":0,tabIndex:f?0:-1,onKeyDown:V,"data-focus-ring":A.focusRing,__vars:{"--cp-thumb-size":`var(--cp-thumb-size-${u})`},children:[F,SP(Ga,{position:M,...P("thumb",{style:{top:T(1),background:b}})})]})});Ua.displayName="@mantine/core/ColorSlider";function kt(e,t=0,r=10**t){return Math.round(r*e)/r}function EP({h:e,s:t,l:r,a:o}){let n=t*((r<50?r:100-r)/100);return{h:e,s:n>0?2*n/(r+n)*100:0,v:r+n,a:o}}var AP={grad:360/400,turn:360,rad:360/(Math.PI*2)};function MP(e,t="deg"){return Number(e)*(AP[t]||1)}var DP=/hsla?\(?\s*(-?\d*\.?\d+)(deg|rad|grad|turn)?[,\s]+(-?\d*\.?\d+)%?[,\s]+(-?\d*\.?\d+)%?,?\s*[/\s]*(-?\d*\.?\d+)?(%)?\s*\)?/i;function X0(e){let t=DP.exec(e);return t?EP({h:MP(t[1],t[2]),s:Number(t[3]),l:Number(t[4]),a:t[5]===void 0?1:Number(t[5])/(t[6]?100:1)}):{h:0,s:0,v:0,a:1}}function $p({r:e,g:t,b:r,a:o}){let n=Math.max(e,t,r),i=n-Math.min(e,t,r),a=i?n===e?(t-r)/i:n===t?2+(r-e)/i:4+(e-t)/i:0;return{h:kt(60*(a<0?a+6:a),3),s:kt(n?i/n*100:0,3),v:kt(n/255*100,3),a:o}}function Hp(e){let t=e[0]==="#"?e.slice(1):e;return t.length===3?$p({r:parseInt(t[0]+t[0],16),g:parseInt(t[1]+t[1],16),b:parseInt(t[2]+t[2],16),a:1}):$p({r:parseInt(t.slice(0,2),16),g:parseInt(t.slice(2,4),16),b:parseInt(t.slice(4,6),16),a:1})}function OP(e){let t=e[0]==="#"?e.slice(1):e,r=a=>kt(parseInt(a,16)/255,3);if(t.length===4){let a=t.slice(0,3),s=r(t[3]+t[3]);return{...Hp(a),a:s}}let o=t.slice(0,6),n=r(t.slice(6,8));return{...Hp(o),a:n}}var BP=/rgba?\(?\s*(-?\d*\.?\d+)(%)?[,\s]+(-?\d*\.?\d+)(%)?[,\s]+(-?\d*\.?\d+)(%)?,?\s*[/\s]*(-?\d*\.?\d+)?(%)?\s*\)?/i;function Z0(e){let t=BP.exec(e);return t?$p({r:Number(t[1])/(t[2]?100/255:1),g:Number(t[3])/(t[4]?100/255:1),b:Number(t[5])/(t[6]?100/255:1),a:t[7]===void 0?1:Number(t[7])/(t[8]?100:1)}):{h:0,s:0,v:0,a:1}}var J0={hex:/^#?([0-9A-F]{3}){1,2}$/i,hexa:/^#?([0-9A-F]{4}){1,2}$/i,rgb:/^rgb\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)$/i,rgba:/^rgba\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+(?:\.\d+)?))?\)$/i,hsl:/hsl\(\s*(\d+)\s*,\s*(\d+(?:\.\d+)?%)\s*,\s*(\d+(?:\.\d+)?%)\)/i,hsla:/^hsla\((\d+),\s*([\d.]+)%,\s*([\d.]+)%,\s*(\d*(?:\.\d+)?)\)$/i},FP={hex:Hp,hexa:OP,rgb:Z0,rgba:Z0,hsl:X0,hsla:X0};function uo(e){for(let[,t]of Object.entries(J0))if(t.test(e))return!0;return!1}function gr(e){if(typeof e!="string")return{h:0,s:0,v:0,a:1};if(e==="transparent")return{h:0,s:0,v:0,a:0};let t=e.trim();for(let[r,o]of Object.entries(J0))if(o.test(t))return FP[r](t);return{h:0,s:0,v:0,a:1}}var LP={},yc=jP((e,t)=>{let{value:r,onChange:o,onChangeEnd:n,color:i,...a}=g("AlphaSlider",LP,e);return VP(Ua,{...a,ref:t,value:r,onChange:s=>o?.(kt(s,2)),onChangeEnd:s=>n?.(kt(s,2)),maxValue:1,round:!1,"data-alpha":!0,overlays:[{backgroundImage:"linear-gradient(45deg, var(--slider-checkers) 25%, transparent 25%), linear-gradient(-45deg, var(--slider-checkers) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--slider-checkers) 75%), linear-gradient(-45deg, var(--mantine-color-body) 75%, var(--slider-checkers) 75%)",backgroundSize:`${T(8)} ${T(8)}`,backgroundPosition:`0 0, 0 ${T(4)}, ${T(4)} ${T(-4)}, ${T(-4)} 0`},{backgroundImage:`linear-gradient(90deg, transparent, ${i})`},{boxShadow:`rgba(0, 0, 0, .1) 0 0 0 ${T(1)} inset, rgb(0, 0, 0, .15) 0 0 ${T(4)} inset`}]})});yc.displayName="@mantine/core/AlphaSlider";function ty({h:e,s:t,v:r,a:o}){let n=e/360*6,i=t/100,a=r/100,s=Math.floor(n),l=a*(1-i),c=a*(1-(n-s)*i),m=a*(1-(1-n+s)*i),d=s%6;return{r:kt([a,c,l,l,m,a][d]*255),g:kt([m,a,a,c,l,l][d]*255),b:kt([l,l,m,a,a,c][d]*255),a:kt(o,2)}}function Q0(e,t){let{r,g:o,b:n,a:i}=ty(e);return t?`rgba(${r}, ${o}, ${n}, ${kt(i,2)})`:`rgb(${r}, ${o}, ${n})`}function ey({h:e,s:t,v:r,a:o},n){let i=(200-t)*r/100,a={h:Math.round(e),s:Math.round(i>0&&i<200?t*r/100/(i<=100?i:200-i)*100:0),l:Math.round(i/2)};return n?`hsla(${a.h}, ${a.s}%, ${a.l}%, ${kt(o,2)})`:`hsl(${a.h}, ${a.s}%, ${a.l}%)`}function xc(e){let t=e.toString(16);return t.length<2?`0${t}`:t}function ry(e){let{r:t,g:r,b:o}=ty(e);return`#${xc(t)}${xc(r)}${xc(o)}`}function $P(e){let t=Math.round(e.a*255);return`${ry(e)}${xc(t)}`}var Wp={hex:ry,hexa:e=>$P(e),rgb:e=>Q0(e,!1),rgba:e=>Q0(e,!0),hsl:e=>ey(e,!1),hsla:e=>ey(e,!0)};function bt(e,t){return t?e in Wp?Wp[e](t):Wp.hex(t):"#000000"}import{jsx as HP}from"react/jsx-runtime";import{forwardRef as WP}from"react";import"@mantine/hooks";var wc=WP((e,t)=>{let{value:r,onChange:o,onChangeEnd:n,color:i,...a}=g("HueSlider",{},e);return HP(Ua,{...a,ref:t,value:r,onChange:o,onChangeEnd:n,maxValue:360,thumbColor:`hsl(${r}, 100%, 50%)`,round:!0,"data-hue":!0,overlays:[{backgroundImage:"linear-gradient(to right,hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),hsl(170,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),hsl(360,100%,50%))"},{boxShadow:`rgba(0, 0, 0, .1) 0 0 0 ${T(1)} inset, rgb(0, 0, 0, .15) 0 0 ${T(4)} inset`}]})});wc.displayName="@mantine/core/HueSlider";import{jsxs as GP,jsx as _c}from"react/jsx-runtime";import{useState as KP,useRef as UP,useEffect as qP}from"react";import{useMove as YP,clampUseMovePosition as XP}from"@mantine/hooks";function Gp({className:e,onChange:t,onChangeEnd:r,value:o,saturationLabel:n,focusable:i=!0,size:a,color:s,onScrubStart:l,onScrubEnd:c,...m}){let{getStyles:d}=Ln(),[p,u]=KP({x:o.s/100,y:1-o.v/100}),f=UP(p),{ref:h}=YP(({x,y})=>{f.current={x,y},t({s:Math.round(x*100),v:Math.round((1-y)*100)})},{onScrubEnd:()=>{let{x,y}=f.current;r({s:Math.round(x*100),v:Math.round((1-y)*100)}),c?.()},onScrubStart:l});qP(()=>{u({x:o.s/100,y:1-o.v/100})},[o.s,o.v]);let v=(x,y)=>{x.preventDefault();let w=XP(y);t({s:Math.round(w.x*100),v:Math.round((1-w.y)*100)}),r({s:Math.round(w.x*100),v:Math.round((1-w.y)*100)})},b=x=>{switch(x.key){case"ArrowUp":{v(x,{y:p.y-.05,x:p.x});break}case"ArrowDown":{v(x,{y:p.y+.05,x:p.x});break}case"ArrowRight":{v(x,{x:p.x+.05,y:p.y});break}case"ArrowLeft":{v(x,{x:p.x-.05,y:p.y});break}}};return GP(S,{...d("saturation"),ref:h,...m,role:"slider","aria-label":n,"aria-valuenow":p.x,"aria-valuetext":bt("rgba",o),tabIndex:i?0:-1,onKeyDown:b,children:[_c("div",{...d("saturationOverlay",{style:{backgroundColor:`hsl(${o.h}, 100%, 50%)`}})}),_c("div",{...d("saturationOverlay",{style:{backgroundImage:"linear-gradient(90deg, #fff, transparent)"}})}),_c("div",{...d("saturationOverlay",{style:{backgroundImage:"linear-gradient(0deg, #000, transparent)"}})}),_c(Ga,{position:p,...d("thumb",{style:{backgroundColor:s}})})]})}Gp.displayName="@mantine/core/Saturation";import{jsx as ZP}from"react/jsx-runtime";import{forwardRef as JP,createElement as QP}from"react";import"@mantine/hooks";var Kp=JP(({className:e,datatype:t,setValue:r,onChangeEnd:o,size:n,focusable:i,data:a,swatchesPerRow:s,...l},c)=>{let m=Ln(),d=a.map((p,u)=>QP(Lr,{...m.getStyles("swatch"),unstyled:m.unstyled,component:"button",type:"button",color:p,key:u,radius:"sm",onClick:()=>{r(p),o?.(p)},"aria-label":p,tabIndex:i?0:-1,"data-swatch":!0}));return ZP(S,{...m.getStyles("swatches"),ref:c,...l,children:d})});Kp.displayName="@mantine/core/Swatches";var oR={swatchesPerRow:7,withPicker:!0,focusable:!0,size:"md",__staticSelector:"ColorPicker"},nR=(e,{size:t,swatchesPerRow:r})=>({wrapper:{"--cp-preview-size":K(t,"cp-preview-size"),"--cp-width":K(t,"cp-width"),"--cp-body-spacing":xe(t),"--cp-swatch-size":`${100/r}%`,"--cp-thumb-size":K(t,"cp-thumb-size"),"--cp-saturation-height":K(t,"cp-saturation-height")}}),qa=_((e,t)=>{let r=g("ColorPicker",oR,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,format:c,value:m,defaultValue:d,onChange:p,onChangeEnd:u,withPicker:f,size:h,saturationLabel:v,hueLabel:b,alphaLabel:x,focusable:y,swatches:w,swatchesPerRow:C,fullWidth:k,onColorSwatchClick:R,__staticSelector:P,mod:A,...M}=r,B=I({name:P,props:r,classes:Ka,className:n,style:i,classNames:o,styles:a,unstyled:s,rootSelector:"wrapper",vars:l,varsResolver:nR}),O=Cc(c),j=Cc(""),L=Cc(-1),$=Cc(!1),V=c==="hexa"||c==="rgba"||c==="hsla",[F,N,z]=rR({value:m,defaultValue:d,finalValue:"#FFFFFF",onChange:p}),[E,D]=tR(gr(F)),H=()=>{window.clearTimeout(L.current),$.current=!0},Z=()=>{window.clearTimeout(L.current),L.current=window.setTimeout(()=>{$.current=!1},200)},ae=X=>{D(J=>{let se={...J,...X};return j.current=bt(O.current,se),se}),N(j.current)};return oy(()=>{uo(m)&&!$.current&&D(gr(m))},[m]),oy(()=>{O.current=c,N(bt(c,E))},[c]),$n(Y0,{value:{getStyles:B,unstyled:s},children:Sc(S,{ref:t,...B("wrapper"),size:h,mod:[{"full-width":k},A],...M,children:[f&&Sc(eR,{children:[$n(Gp,{value:E,onChange:ae,onChangeEnd:({s:X,v:J})=>u?.(bt(O.current,{...E,s:X,v:J})),color:F,size:h,focusable:y,saturationLabel:v,onScrubStart:H,onScrubEnd:Z}),Sc("div",{...B("body"),children:[Sc("div",{...B("sliders"),children:[$n(wc,{value:E.h,onChange:X=>ae({h:X}),onChangeEnd:X=>u?.(bt(O.current,{...E,h:X})),size:h,focusable:y,"aria-label":b,onScrubStart:H,onScrubEnd:Z}),V&&$n(yc,{value:E.a,onChange:X=>ae({a:X}),onChangeEnd:X=>{u?.(bt(O.current,{...E,a:X}))},size:h,color:bt("hex",E),focusable:y,"aria-label":x,onScrubStart:H,onScrubEnd:Z})]}),V&&$n(Lr,{color:F,radius:"sm",size:"var(--cp-preview-size)",...B("preview")})]})]}),Array.isArray(w)&&$n(Kp,{data:w,swatchesPerRow:C,focusable:y,setValue:N,onChangeEnd:X=>{let J=bt(c,gr(X));R?.(J),u?.(J),z||D(gr(X))}})]})})});qa.classes=Ka;qa.displayName="@mantine/core/ColorPicker";import{jsx as fo,jsxs as aR}from"react/jsx-runtime";import{useState as iy,useEffect as sR}from"react";import{useUncontrolled as lR,useEyeDropper as cR,useDidUpdate as mR}from"@mantine/hooks";import{jsxs as iR,jsx as Up}from"react/jsx-runtime";function ny({style:e,...t}){return iR("svg",{xmlns:"http://www.w3.org/2000/svg",style:{width:"var(--ci-eye-dropper-icon-size)",height:"var(--ci-eye-dropper-icon-size)",...e},viewBox:"0 0 24 24",strokeWidth:"1.5",stroke:"currentColor",fill:"none",strokeLinecap:"round",strokeLinejoin:"round",...t,children:[Up("path",{stroke:"none",d:"M0 0h24v24H0z",fill:"none"}),Up("path",{d:"M11 7l6 6"}),Up("path",{d:"M4 16l11.7 -11.7a1 1 0 0 1 1.4 0l2.6 2.6a1 1 0 0 1 0 1.4l-11.7 11.7h-4v-4z"})]})}var qp={eyeDropperIcon:"m_b077c2bc",colorPreview:"m_c5ccdcab",dropdown:"m_5ece2cd7"};var ay={format:"hex",fixOnBlur:!0,withPreview:!0,swatchesPerRow:7,withPicker:!0,popoverProps:{transitionProps:{transition:"fade",duration:0}},withEyeDropper:!0},dR=(e,{size:t})=>({eyeDropperIcon:{"--ci-eye-dropper-icon-size":K(t,"ci-eye-dropper-icon-size")},colorPreview:{"--ci-preview-size":K(t,"ci-preview-size")}}),Yp=_((e,t)=>{let r=g("ColorInput",ay,e),{classNames:o,styles:n,unstyled:i,disallowInput:a,fixOnBlur:s,popoverProps:l,withPreview:c,withEyeDropper:m,eyeDropperIcon:d,closeOnColorSwatchClick:p,eyeDropperButtonProps:u,value:f,defaultValue:h,onChange:v,onChangeEnd:b,onClick:x,onFocus:y,onBlur:w,inputProps:C,format:k,wrapperProps:R,readOnly:P,withPicker:A,swatches:M,disabled:B,leftSection:O,rightSection:j,swatchesPerRow:L,...$}=fa("ColorInput",ay,e),V=I({name:"ColorInput",props:r,classes:qp,classNames:o,styles:n,unstyled:i,rootSelector:"wrapper",vars:r.vars,varsResolver:dR}),{resolvedClassNames:F,resolvedStyles:N}=Oe({classNames:o,styles:n,props:r}),[z,E]=iy(!1),[D,H]=iy(""),[Z,ae]=lR({value:f,defaultValue:h,finalValue:"",onChange:v}),{supported:X,open:J}=cR(),se=fo(Dr,{...u,...V("eyeDropperButton",{className:u?.className,style:u?.style}),variant:"subtle",color:"gray",size:C.size,unstyled:i,onClick:()=>J().then(ue=>{if(ue?.sRGBHex){let de=bt(k,gr(ue.sRGBHex));ae(de),b?.(de)}}).catch(()=>{}),children:d||fo(ny,{...V("eyeDropperIcon")})}),U=ue=>{y?.(ue),E(!0)},me=ue=>{s&&ae(D),w?.(ue),E(!1)},pe=ue=>{x?.(ue),E(!0)};return sR(()=>{(uo(Z)||Z.trim()==="")&&H(Z)},[Z]),mR(()=>{uo(Z)&&ae(bt(k,gr(Z)))},[k]),fo(Pe.Wrapper,{...R,classNames:F,styles:N,__staticSelector:"ColorInput",children:aR(Ae,{__staticSelector:"ColorInput",position:"bottom-start",offset:5,opened:z,...l,classNames:F,styles:N,unstyled:i,withRoles:!1,disabled:P||A===!1&&(!Array.isArray(M)||M.length===0),children:[fo(Ae.Target,{children:fo(Pe,{autoComplete:"off",...$,...C,classNames:F,styles:N,disabled:B,ref:t,__staticSelector:"ColorInput",onFocus:U,onBlur:me,onClick:pe,spellCheck:!1,value:Z,onChange:ue=>{let de=ue.currentTarget.value;ae(de),uo(de)&&b?.(bt(k,gr(de)))},leftSection:O||(c?fo(Lr,{color:uo(Z)?Z:"#fff",size:"var(--ci-preview-size)",...V("colorPreview")}):null),readOnly:a||P,pointer:a,unstyled:i,rightSection:j||(m&&!B&&!P&&X?se:null)})}),fo(Ae.Dropdown,{onMouseDown:ue=>ue.preventDefault(),className:qp.dropdown,children:fo(qa,{__staticSelector:"ColorInput",value:Z,onChange:ae,onChangeEnd:b,format:k,swatches:M,swatchesPerRow:L,withPicker:A,size:C.size,focusable:!1,unstyled:i,styles:N,classNames:F,onColorSwatchClick:()=>p&&E(!1)})})]})})});Yp.classes=Re.classes;Yp.displayName="@mantine/core/ColorInput";import{useRef as Ya,useEffect as pR,useCallback as uR}from"react";import{useUncontrolled as fR}from"@mantine/hooks";function sy({currentIndex:e,isOptionDisabled:t,totalOptionsCount:r,loop:o}){for(let n=e-1;n>=0;n-=1)if(!t(n))return n;if(o){for(let n=r-1;n>-1;n-=1)if(!t(n))return n}return e}function ly({currentIndex:e,isOptionDisabled:t,totalOptionsCount:r,loop:o}){for(let n=e+1;n<r;n+=1)if(!t(n))return n;if(o){for(let n=0;n<r;n+=1)if(!t(n))return n}return e}function cy({totalOptionsCount:e,isOptionDisabled:t}){for(let r=0;r<e;r+=1)if(!t(r))return r;return-1}function hR({defaultOpened:e,opened:t,onOpenedChange:r,onDropdownClose:o,onDropdownOpen:n,loop:i=!0,totalOptionsCount:a,isOptionDisabled:s=()=>!1,getOptionId:l,selectedOptionIndex:c,setSelectedOptionIndex:m,activeOptionIndex:d,onSelectedOptionSubmit:p}={totalOptionsCount:0,getOptionId:()=>null,selectedOptionIndex:1,setSelectedOptionIndex:()=>{},onSelectedOptionSubmit:()=>{}}){let[u,f]=fR({value:t,defaultValue:e,finalValue:!1,onChange:r}),h=Ya(null),v=Ya(null),b=Ya(null),x=Ya(-1),y=Ya(-1),w=()=>{u||(f(!0),n?.())},C=()=>{u&&(f(!1),o?.())},k=()=>{u?C():w()},R=N=>{let z=N>=a?0:N<0?a-1:N;return m(z),l(z)},P=()=>R(d??0),A=()=>R(ly({currentIndex:c,isOptionDisabled:s,totalOptionsCount:a,loop:i})),M=()=>R(sy({currentIndex:c,isOptionDisabled:s,totalOptionsCount:a,loop:i})),B=()=>R(cy({isOptionDisabled:s,totalOptionsCount:a})),O=()=>{m(-1)},j=()=>{p?.(c)},L=N=>{h.current=N},$=()=>{x.current=window.setTimeout(()=>v.current.focus(),0)},V=()=>{y.current=window.setTimeout(()=>b.current.focus(),0)};pR(()=>()=>{window.clearTimeout(x.current),window.clearTimeout(y.current)},[]);let F=uR(()=>c,[]);return{dropdownOpened:u,openDropdown:w,closeDropdown:C,toggleDropdown:k,selectedOptionIndex:c,getSelectedOptionIndex:F,selectOption:R,selectFirstOption:B,selectActiveOption:P,selectNextOption:A,selectPreviousOption:M,resetSelectedOption:O,updateSelectedOptionIndex:()=>{},listId:h.current,setListId:L,clickSelectedOption:j,searchRef:v,focusSearchInput:$,targetRef:b,focusTarget:V}}import{jsx as vR}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Xp={root:"m_7485cace"};var gR={},bR=(e,{size:t,fluid:r})=>({root:{"--container-size":r?void 0:K(t,"container-size")}}),Zp=_((e,t)=>{let r=g("Container",gR,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,fluid:c,mod:m,...d}=r,p=I({name:"Container",classes:Xp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:bR});return vR(S,{ref:t,mod:[{fluid:c},m],...p("root"),...d})});Zp.classes=Xp;Zp.displayName="@mantine/core/Container";import{jsx as yR,Fragment as xR}from"react/jsx-runtime";import{useClipboard as wR}from"@mantine/hooks";import"react";var _R={timeout:1e3};function my(e){let{children:t,timeout:r,value:o,...n}=g("CopyButton",_R,e),i=wR({timeout:r});return yR(xR,{children:t({copy:()=>i.copy(o),copied:i.copied,...n})})}my.displayName="@mantine/core/CopyButton";import{jsx as Qp,jsxs as SR}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Jp={root:"m_e2125a27",closeButton:"m_5abab665"};var CR={shadow:"md",p:"md",withBorder:!1,transitionProps:{transition:"pop-top-right",duration:200},position:{bottom:30,right:30}},kR=(e,{size:t})=>({root:{"--dialog-size":K(t,"dialog-size")}}),eu=_((e,t)=>{let r=g("Dialog",CR,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,zIndex:c,position:m,keepMounted:d,opened:p,transitionProps:u,withCloseButton:f,withinPortal:h,children:v,onClose:b,portalProps:x,...y}=r,w=I({name:"Dialog",classes:Jp,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:kR});return Qp(ya,{zIndex:c,position:m,ref:t,withinPortal:h,portalProps:x,unstyled:s,children:Qp(Ge,{keepMounted:d,mounted:p,...u,children:C=>SR(Ar,{unstyled:s,...w("root",{style:C}),...y,children:[f&&Qp(nt,{onClick:b,unstyled:s,...w("closeButton")}),v]})})})});eu.classes=Jp;eu.displayName="@mantine/core/Dialog";import{jsx as dy}from"react/jsx-runtime";import"react";import"@mantine/hooks";var tu={root:"m_3eebeb36",label:"m_9e365f20"};var PR={orientation:"horizontal"},RR=(e,{color:t,variant:r,size:o})=>({root:{"--divider-color":t?ie(t,e):void 0,"--divider-border-style":r,"--divider-size":K(o,"divider-size")}}),ru=_((e,t)=>{let r=g("Divider",PR,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,color:c,orientation:m,label:d,labelPosition:p,mod:u,...f}=r,h=I({name:"Divider",classes:tu,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:RR});return dy(S,{ref:t,mod:[{orientation:m,"with-label":!!d},u],...h("root"),...f,role:"separator",children:d&&dy(S,{component:"span",mod:{position:p},...h("label"),children:d})})});ru.classes=tu;ru.displayName="@mantine/core/Divider";import{jsxs as nu,jsx as Pc}from"react/jsx-runtime";import{useEffect as UR}from"react";import"@mantine/hooks";import{jsx as zR}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[py,Bt]=ye("Drawer component was not found in tree");var it={root:"m_f11b401e",header:"m_5a7c2c9",content:"m_b8a05bbd",inner:"m_31cd769a"};var TR={},Hn=_((e,t)=>{let r=g("DrawerBody",TR,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Bt();return zR(zn,{ref:t,...c.getStyles("body",{classNames:o,style:i,styles:a,className:n}),...l})});Hn.classes=it;Hn.displayName="@mantine/core/DrawerBody";import{jsx as NR}from"react/jsx-runtime";import"react";import"@mantine/hooks";var IR={},Wn=_((e,t)=>{let r=g("DrawerCloseButton",IR,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Bt();return NR(Tn,{ref:t,...c.getStyles("close",{classNames:o,style:i,styles:a,className:n}),...l})});Wn.classes=it;Wn.displayName="@mantine/core/DrawerCloseButton";import{jsx as uy}from"react/jsx-runtime";import"react";import"@mantine/hooks";var ER={},Gn=_((e,t)=>{let r=g("DrawerContent",ER,e),{classNames:o,className:n,style:i,styles:a,vars:s,children:l,radius:c,__hidden:m,...d}=r,p=Bt(),u=p.scrollAreaComponent||ma;return uy(Nn,{...p.getStyles("content",{className:n,style:i,styles:a,classNames:o}),innerProps:p.getStyles("inner",{className:n,style:i,styles:a,classNames:o}),ref:t,...d,radius:c||p.radius||0,"data-hidden":m||void 0,children:uy(u,{style:{height:"calc(100vh - var(--drawer-offset) * 2)"},children:l})})});Gn.classes=it;Gn.displayName="@mantine/core/DrawerContent";import{jsx as AR}from"react/jsx-runtime";import"react";import"@mantine/hooks";var MR={},Kn=_((e,t)=>{let r=g("DrawerHeader",MR,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Bt();return AR(In,{ref:t,...c.getStyles("header",{classNames:o,style:i,styles:a,className:n}),...l})});Kn.classes=it;Kn.displayName="@mantine/core/DrawerHeader";import{jsx as DR}from"react/jsx-runtime";import"react";import"@mantine/hooks";var OR={},Un=_((e,t)=>{let r=g("DrawerOverlay",OR,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Bt();return DR(En,{ref:t,...c.getStyles("overlay",{classNames:o,style:i,styles:a,className:n}),...l})});Un.classes=it;Un.displayName="@mantine/core/DrawerOverlay";import{jsx as fy}from"react/jsx-runtime";import"react";import"@mantine/hooks";function BR(e){switch(e){case"top":return"flex-start";case"bottom":return"flex-end";default:return}}function FR(e){if(e==="top"||e==="bottom")return"0 0 calc(100% - var(--drawer-offset, 0rem) * 2)"}var VR={top:"slide-down",bottom:"slide-up",left:"slide-right",right:"slide-left"},jR={top:"slide-down",bottom:"slide-up",right:"slide-right",left:"slide-left"},LR={closeOnClickOutside:!0,withinPortal:!0,lockScroll:!0,trapFocus:!0,returnFocus:!0,closeOnEscape:!0,keepMounted:!1,zIndex:Ee("modal"),position:"left"},$R=(e,{position:t,size:r,offset:o})=>({root:{"--drawer-size":K(r,"drawer-size"),"--drawer-flex":FR(t),"--drawer-height":t==="left"||t==="right"?void 0:"var(--drawer-size)","--drawer-align":BR(t),"--drawer-justify":t==="right"?"flex-end":void 0,"--drawer-offset":T(o)}}),qn=_((e,t)=>{let r=g("DrawerRoot",LR,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,scrollAreaComponent:c,position:m,transitionProps:d,radius:p,...u}=r,{dir:f}=$e(),h=I({name:"Drawer",classes:it,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:$R}),v=(f==="rtl"?jR:VR)[m];return fy(py,{value:{scrollAreaComponent:c,getStyles:h,radius:p},children:fy(Rn,{ref:t,...h("root"),transitionProps:{transition:v,...d},"data-offset-scrollbars":c===It.Autosize||void 0,unstyled:s,...u})})});qn.classes=it;qn.displayName="@mantine/core/DrawerRoot";import{jsx as HR}from"react/jsx-runtime";import{useState as hy}from"react";import"@mantine/hooks";var[WR,ou]=qe();function kc({children:e}){let[t,r]=hy([]),[o,n]=hy(Ee("modal"));return HR(WR,{value:{stack:t,addModal:(i,a)=>{r(s=>[...new Set([...s,i])]),n(s=>typeof a=="number"&&typeof s=="number"?Math.max(s,a):s)},removeModal:i=>r(a=>a.filter(s=>s!==i)),getZIndex:i=>`calc(${o} + ${t.indexOf(i)} + 1)`,currentId:t[t.length-1],maxZIndex:o},children:e})}kc.displayName="@mantine/core/DrawerStack";import{jsx as GR}from"react/jsx-runtime";import"react";import"@mantine/hooks";var KR={},Yn=_((e,t)=>{let r=g("DrawerTitle",KR,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Bt();return GR(An,{ref:t,...c.getStyles("title",{classNames:o,style:i,styles:a,className:n}),...l})});Yn.classes=it;Yn.displayName="@mantine/core/DrawerTitle";var qR={closeOnClickOutside:!0,withinPortal:!0,lockScroll:!0,trapFocus:!0,returnFocus:!0,closeOnEscape:!0,keepMounted:!1,zIndex:Ee("modal"),withOverlay:!0,withCloseButton:!0},qt=_((e,t)=>{let{title:r,withOverlay:o,overlayProps:n,withCloseButton:i,closeButtonProps:a,children:s,opened:l,stackId:c,zIndex:m,...d}=g("Drawer",qR,e),p=ou(),u=!!r||i,f=p&&c?{closeOnEscape:p.currentId===c,trapFocus:p.currentId===c,zIndex:p.getZIndex(c)}:{},h=o===!1?!1:c&&p?p.currentId===c:l;return UR(()=>{p&&c&&(l?p.addModal(c,m||Ee("modal")):p.removeModal(c))},[l,c,m]),nu(qn,{ref:t,opened:l,zIndex:p&&c?p.getZIndex(c):m,...d,...f,children:[o&&Pc(Un,{visible:h,transitionProps:p&&c?{duration:0}:void 0,...n}),nu(Gn,{__hidden:p&&c&&l?c!==p.currentId:!1,children:[u&&nu(Kn,{children:[r&&Pc(Yn,{children:r}),i&&Pc(Wn,{...a})]}),Pc(Hn,{children:s})]})]})});qt.classes=it;qt.displayName="@mantine/core/Drawer";qt.Root=qn;qt.Overlay=Un;qt.Content=Gn;qt.Body=Hn;qt.Header=Kn;qt.Title=Yn;qt.CloseButton=Wn;qt.Stack=kc;import{jsxs as YR,jsx as XR}from"react/jsx-runtime";import"react";import"@mantine/hooks";var iu={root:"m_e9408a47","root--default":"m_84c9523a","root--filled":"m_ef274e49","root--unstyled":"m_eda993d3",legend:"m_90794832","legend--unstyled":"m_74ca27fe"};var ZR={variant:"default"},JR=(e,{radius:t})=>({root:{"--fieldset-radius":t===void 0?void 0:ee(t)}}),au=_((e,t)=>{let r=g("Fieldset",ZR,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,legend:c,variant:m,children:d,...p}=r,u=I({name:"Fieldset",classes:iu,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:JR});return YR(S,{component:"fieldset",ref:t,variant:m,...u("root",{variant:m}),...p,children:[c&&XR("legend",{...u("legend",{variant:m}),children:c}),d]})});au.classes=iu;au.displayName="@mantine/core/Fieldset";import{jsxs as QR,Fragment as e4,jsx as t4}from"react/jsx-runtime";import{forwardRef as r4,useRef as o4}from"react";import{assignRef as n4,useMergedRef as i4}from"@mantine/hooks";var a4={multiple:!1},Rc=r4((e,t)=>{let{onChange:r,children:o,multiple:n,accept:i,name:a,form:s,resetRef:l,disabled:c,capture:m,inputProps:d,...p}=g("FileButton",a4,e),u=o4(null),f=()=>{!c&&u.current?.click()},h=b=>{r(n?Array.from(b.currentTarget.files):b.currentTarget.files[0]||null)};return n4(l,()=>{u.current&&(u.current.value="")}),QR(e4,{children:[t4("input",{style:{display:"none"},type:"file",accept:i,multiple:n,onChange:h,ref:i4(t,u),name:a,form:s,capture:m,...d}),o({onClick:f,...p})]})});Rc.displayName="@mantine/core/FileButton";import{jsx as Xn}from"react/jsx-runtime";import{useRef as s4,useEffect as l4}from"react";import{useUncontrolled as c4,useMergedRef as m4}from"@mantine/hooks";var d4=({value:e})=>Xn("div",{style:{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:Array.isArray(e)?e.map(t=>t.name).join(", "):e?.name}),p4={valueComponent:d4},su=_((e,t)=>{let r=g("FileInput",p4,e),{unstyled:o,vars:n,onChange:i,value:a,defaultValue:s,multiple:l,accept:c,name:m,form:d,valueComponent:p,clearable:u,clearButtonProps:f,readOnly:h,capture:v,fileInputProps:b,rightSection:x,size:y,placeholder:w,component:C,resetRef:k,classNames:R,styles:P,...A}=r,M=s4(null),{resolvedClassNames:B,resolvedStyles:O}=Oe({classNames:R,styles:P,props:r}),[j,L]=c4({value:a,defaultValue:s,onChange:i,finalValue:l?[]:null}),$=Array.isArray(j)?j.length!==0:j!==null,V=x||(u&&$&&!h?Xn(nt,{...f,variant:"subtle",onClick:()=>L(l?[]:null),size:y,unstyled:o}):null);l4(()=>{(Array.isArray(j)&&j.length===0||j===null)&&M.current?.()},[j]);let F=p;return Xn(Rc,{onChange:L,multiple:l,accept:c,name:m,form:d,resetRef:m4(M,k),disabled:h,capture:v,inputProps:b,children:N=>Xn(Re,{component:C||"button",ref:t,rightSection:V,...N,...A,__staticSelector:"FileInput",multiline:!0,type:"button",pointer:!0,__stylesApiProps:r,unstyled:o,size:y,classNames:R,styles:P,children:$?Xn(F,{value:j}):Xn(Pe.Placeholder,{__staticSelector:"FileInput",classNames:B,styles:O,children:w})})})});su.classes=Re.classes;su.displayName="@mantine/core/FileInput";var u4=su;import{useRef as vy,useEffect as f4}from"react";function Xa({open:e,close:t,openDelay:r,closeDelay:o}){let n=vy(-1),i=vy(-1),a=()=>{window.clearTimeout(n.current),window.clearTimeout(i.current)},s=()=>{a(),r===0||r===void 0?e():n.current=window.setTimeout(e,r)},l=()=>{a(),o===0||o===void 0?t():i.current=window.setTimeout(t,o)};return f4(()=>a,[]),{openDropdown:s,closeDropdown:l}}import{jsxs as _y,jsx as Xo}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[lu,zc]=ye("Grid component was not found in tree");import{jsxs as v4,Fragment as g4,jsx as wy}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as h4}from"react/jsx-runtime";import"react";import"@mantine/hooks";var cu=(e,t)=>e==="content"?"auto":e==="auto"?"0rem":e?`${100/(t/e)}%`:void 0,gy=(e,t,r)=>r||e==="auto"?"100%":e==="content"?"unset":cu(e,t),by=(e,t)=>{if(e)return e==="auto"||t?"1":"auto"},yy=(e,t)=>e===0?"0":e?`${100/(t/e)}%`:void 0;function xy({span:e,order:t,offset:r,selector:o}){let n=ve(),i=zc(),a=i.breakpoints||n.breakpoints,l=ft(e)===void 0?12:ft(e),c=ct({"--col-order":ft(t)?.toString(),"--col-flex-grow":by(l,i.grow),"--col-flex-basis":cu(l,i.columns),"--col-width":l==="content"?"auto":void 0,"--col-max-width":gy(l,i.columns,i.grow),"--col-offset":yy(ft(r),i.columns)}),m=Ce(a).reduce((u,f)=>(u[f]||(u[f]={}),typeof t=="object"&&t[f]!==void 0&&(u[f]["--col-order"]=t[f]?.toString()),typeof e=="object"&&e[f]!==void 0&&(u[f]["--col-flex-grow"]=by(e[f],i.grow),u[f]["--col-flex-basis"]=cu(e[f],i.columns),u[f]["--col-width"]=e[f]==="content"?"auto":void 0,u[f]["--col-max-width"]=gy(e[f],i.columns,i.grow)),typeof r=="object"&&r[f]!==void 0&&(u[f]["--col-offset"]=yy(r[f],i.columns)),u),{}),p=rr(Ce(m),a).filter(u=>Ce(m[u.value]).length>0).map(u=>({query:i.type==="container"?`mantine-grid (min-width: ${a[u.value]})`:`(min-width: ${a[u.value]})`,styles:m[u.value]}));return h4(wt,{styles:c,media:i.type==="container"?void 0:p,container:i.type==="container"?p:void 0,selector:o})}var Za={container:"m_8478a6da",root:"m_410352e9",inner:"m_dee7bd2f",col:"m_96bdd299"};var b4={span:12},Ja=_((e,t)=>{let r=g("GridCol",b4,e),{classNames:o,className:n,style:i,styles:a,vars:s,span:l,order:c,offset:m,...d}=r,p=zc(),u=$t();return v4(g4,{children:[wy(xy,{selector:`.${u}`,span:l,order:c,offset:m}),wy(S,{ref:t,...p.getStyles("col",{className:Se(n,u),style:i,classNames:o,styles:a}),...d})]})});Ja.classes=Za;Ja.displayName="@mantine/core/GridCol";import{jsx as y4}from"react/jsx-runtime";import"react";import"@mantine/hooks";function mu({gutter:e,selector:t,breakpoints:r,type:o}){let n=ve(),i=r||n.breakpoints,a=ct({"--grid-gutter":xe(ft(e))}),s=Ce(i).reduce((m,d)=>(m[d]||(m[d]={}),typeof e=="object"&&e[d]!==void 0&&(m[d]["--grid-gutter"]=xe(e[d])),m),{}),c=rr(Ce(s),i).filter(m=>Ce(s[m.value]).length>0).map(m=>({query:o==="container"?`mantine-grid (min-width: ${i[m.value]})`:`(min-width: ${i[m.value]})`,styles:s[m.value]}));return y4(wt,{styles:a,media:o==="container"?void 0:c,container:o==="container"?c:void 0,selector:t})}var x4={gutter:"md",grow:!1,columns:12},w4=(e,{justify:t,align:r,overflow:o})=>({root:{"--grid-justify":t,"--grid-align":r,"--grid-overflow":o}}),Tc=_((e,t)=>{let r=g("Grid",x4,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,grow:c,gutter:m,columns:d,align:p,justify:u,children:f,breakpoints:h,type:v,...b}=r,x=I({name:"Grid",classes:Za,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:w4}),y=$t();return v==="container"&&h?_y(lu,{value:{getStyles:x,grow:c,columns:d||12,breakpoints:h,type:v},children:[Xo(mu,{selector:`.${y}`,...r}),Xo("div",{...x("container"),children:Xo(S,{ref:t,...x("root",{className:y}),...b,children:Xo("div",{...x("inner"),children:f})})})]}):_y(lu,{value:{getStyles:x,grow:c,columns:d||12,breakpoints:h,type:v},children:[Xo(mu,{selector:`.${y}`,...r}),Xo(S,{ref:t,...x("root",{className:y}),...b,children:Xo("div",{...x("inner"),children:f})})]})});Tc.classes=Za;Tc.displayName="@mantine/core/Grid";Tc.Col=Ja;import{jsx as uu}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as _4}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";function du({color:e,theme:t,defaultShade:r}){let o=Le({color:e,theme:t});return o.isThemeColor?o.shade===void 0?`var(--mantine-color-${o.color}-${r})`:`var(${o.variable})`:e}var pu={root:"m_bcb3f3c2"};var S4={color:"yellow"},C4=(e,{color:t})=>({root:{"--mark-bg-dark":du({color:t,theme:e,defaultShade:5}),"--mark-bg-light":du({color:t,theme:e,defaultShade:2})}}),Qa=_((e,t)=>{let r=g("Mark",S4,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,color:c,variant:m,...d}=r,p=I({name:"Mark",props:r,className:n,style:i,classes:pu,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:C4});return _4(S,{component:"mark",ref:t,variant:m,...p("root"),...d})});Qa.classes=pu;Qa.displayName="@mantine/core/Mark";function Sy(e){return e.replace(/[-[\]{}()*+?.,\\^$|#]/g,"\\$&")}function Cy(e,t){if(t==null)return[{chunk:e,highlighted:!1}];let r=Array.isArray(t)?t.map(Sy):Sy(t);if(!(Array.isArray(r)?r.filter(s=>s.trim().length>0).length>0:r.trim()!==""))return[{chunk:e,highlighted:!1}];let n=typeof r=="string"?r.trim():r.filter(s=>s.trim().length!==0).map(s=>s.trim()).sort((s,l)=>l.length-s.length).join("|"),i=new RegExp(`(${n})`,"gi");return e.split(i).map(s=>({chunk:s,highlighted:i.test(s)})).filter(({chunk:s})=>s)}var k4={},fu=we((e,t)=>{let{unstyled:r,children:o,highlight:n,highlightStyles:i,color:a,...s}=g("Highlight",k4,e),l=Cy(o,n);return uu(mo,{unstyled:r,ref:t,...s,__staticSelector:"Highlight",children:l.map(({chunk:c,highlighted:m},d)=>m?uu(Qa,{unstyled:r,color:a,style:i,"data-highlight":c,children:c},d):uu("span",{children:c},d))})});fu.classes=mo.classes;fu.displayName="@mantine/core/Highlight";import{jsx as Py}from"react/jsx-runtime";import{useDisclosure as E4}from"@mantine/hooks";import"react";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[ky,Nc]=ye("HoverCard component was not found in the tree");import{jsx as P4}from"react/jsx-runtime";import"react";import"@mantine/hooks";var R4={};function Ic(e){let{children:t,onMouseEnter:r,onMouseLeave:o,...n}=g("HoverCardDropdown",R4,e),i=Nc(),a=je(r,i.openDropdown),s=je(o,i.closeDropdown);return P4(Ae.Dropdown,{onMouseEnter:a,onMouseLeave:s,...n,children:t})}Ic.displayName="@mantine/core/HoverCardDropdown";import{jsx as z4}from"react/jsx-runtime";import{forwardRef as T4,cloneElement as N4}from"react";import"@mantine/hooks";var I4={refProp:"ref"},Ec=T4((e,t)=>{let{children:r,refProp:o,eventPropsWrapperName:n,...i}=g("HoverCardTarget",I4,e);if(!Ze(r))throw new Error("HoverCard.Target component children should be an element or a component that accepts ref. Fragments, strings, numbers and other primitive values are not supported");let a=Nc(),s=je(r.props.onMouseEnter,a.openDropdown),l=je(r.props.onMouseLeave,a.closeDropdown),c={onMouseEnter:s,onMouseLeave:l};return z4(Ae.Target,{refProp:o,ref:t,...i,children:N4(r,n?{[n]:c}:c)})});Ec.displayName="@mantine/core/HoverCardTarget";var A4={openDelay:0,closeDelay:150,initiallyOpened:!1};function es(e){let{children:t,onOpen:r,onClose:o,openDelay:n,closeDelay:i,initiallyOpened:a,...s}=g("HoverCard",A4,e),[l,{open:c,close:m}]=E4(a,{onClose:o,onOpen:r}),{openDropdown:d,closeDropdown:p}=Xa({open:c,close:m,openDelay:n,closeDelay:i});return Py(ky,{value:{openDropdown:d,closeDropdown:p},children:Py(Ae,{...s,opened:l,__staticSelector:"HoverCard",children:t})})}es.displayName="@mantine/core/HoverCard";es.Target=Ec;es.Dropdown=Ic;es.extend=e=>e;import{jsx as Ry}from"react/jsx-runtime";import{useState as M4,useEffect as D4}from"react";import"@mantine/hooks";var hu={root:"m_9e117634"};var O4={},B4=(e,{radius:t,fit:r})=>({root:{"--image-radius":t===void 0?void 0:ee(t),"--image-object-fit":r}}),vu=we((e,t)=>{let r=g("Image",O4,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,onError:c,src:m,radius:d,fit:p,fallbackSrc:u,mod:f,...h}=r,[v,b]=M4(!m);D4(()=>b(!m),[m]);let x=I({name:"Image",classes:hu,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:B4});return v&&u?Ry(S,{component:"img",ref:t,src:u,...x("root"),onError:c,mod:["fallback",f],...h}):Ry(S,{component:"img",ref:t,...x("root"),src:m,onError:y=>{c?.(y),b(!0)},mod:f,...h})});vu.classes=hu;vu.displayName="@mantine/core/Image";import{jsxs as F4,jsx as V4}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";function zy(e="top-end",t=0){let r={"--indicator-top":void 0,"--indicator-bottom":void 0,"--indicator-left":void 0,"--indicator-right":void 0,"--indicator-translate-x":void 0,"--indicator-translate-y":void 0},o=T(t),[n,i]=e.split("-");return n==="top"&&(r["--indicator-top"]=o,r["--indicator-translate-y"]="-50%"),n==="middle"&&(r["--indicator-top"]="50%",r["--indicator-translate-y"]="-50%"),n==="bottom"&&(r["--indicator-bottom"]=o,r["--indicator-translate-y"]="50%"),i==="start"&&(r["--indicator-left"]=o,r["--indicator-translate-x"]="-50%"),i==="center"&&(r["--indicator-left"]="50%",r["--indicator-translate-x"]="-50%"),i==="end"&&(r["--indicator-right"]=o,r["--indicator-translate-x"]="50%"),r}var gu={root:"m_e5262200",indicator:"m_760d1fb1",processing:"m_885901b1"};var j4={position:"top-end",offset:0,inline:!1,withBorder:!1,disabled:!1,processing:!1},L4=(e,{color:t,position:r,offset:o,size:n,radius:i,zIndex:a,autoContrast:s})=>({root:{"--indicator-color":t?ie(t,e):void 0,"--indicator-text-color":Je(s,e)?We({color:t,theme:e,autoContrast:s}):void 0,"--indicator-size":T(n),"--indicator-radius":i===void 0?void 0:ee(i),"--indicator-z-index":a?.toString(),...zy(r,o)}}),bu=_((e,t)=>{let r=g("Indicator",j4,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,children:c,position:m,offset:d,inline:p,label:u,radius:f,color:h,withBorder:v,disabled:b,processing:x,zIndex:y,autoContrast:w,mod:C,...k}=r,R=I({name:"Indicator",classes:gu,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:L4});return F4(S,{ref:t,...R("root"),mod:[{inline:p},C],...k,children:[!b&&V4(S,{mod:{"with-label":!!u,"with-border":v,processing:x},...R("indicator"),children:u}),c]})});bu.classes=gu;bu.displayName="@mantine/core/Indicator";import{jsx as n7}from"react/jsx-runtime";import{useState as i7}from"react";import{useUncontrolled as a7}from"@mantine/hooks";import{jsx as r7}from"react/jsx-runtime";function Ac(){return Ac=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var r=arguments[t];for(var o in r)({}).hasOwnProperty.call(r,o)&&(e[o]=r[o])}return e},Ac.apply(null,arguments)}function Ty(e,t){if(e==null)return{};var r={};for(var o in e)if({}.hasOwnProperty.call(e,o)){if(t.indexOf(o)!==-1)continue;r[o]=e[o]}return r}import*as Yt from"react";import H4 from"react";import{useLayoutEffect as $4}from"react";var Ny=$4;var Iy=function(t){var r=H4.useRef(t);return Ny(function(){r.current=t}),r};import Ey from"react";var Ay=function(t,r){if(typeof t=="function"){t(r);return}t.current=r},My=function(t,r){var o=Ey.useRef();return Ey.useCallback(function(n){t.current=n,o.current&&Ay(o.current,null),o.current=r,r&&Ay(r,n)},[r])};var Dy={"min-height":"0","max-height":"none",height:"0",visibility:"hidden",overflow:"hidden",position:"absolute","z-index":"-1000",top:"0",right:"0",display:"block"},W4=function(t){Object.keys(Dy).forEach(function(r){t.style.setProperty(r,Dy[r],"important")})},Oy=W4,yt=null,By=function(t,r){var o=t.scrollHeight;return r.sizingStyle.boxSizing==="border-box"?o+r.borderSize:o-r.paddingSize};function G4(e,t,r,o){r===void 0&&(r=1),o===void 0&&(o=1/0),yt||(yt=document.createElement("textarea"),yt.setAttribute("tabindex","-1"),yt.setAttribute("aria-hidden","true"),Oy(yt)),yt.parentNode===null&&document.body.appendChild(yt);var n=e.paddingSize,i=e.borderSize,a=e.sizingStyle,s=a.boxSizing;Object.keys(a).forEach(function(p){var u=p;yt.style[u]=a[u]}),Oy(yt),yt.value=t;var l=By(yt,e);yt.value=t,l=By(yt,e),yt.value="x";var c=yt.scrollHeight-n,m=c*r;s==="border-box"&&(m=m+n+i),l=Math.max(m,l);var d=c*o;return s==="border-box"&&(d=d+n+i),l=Math.min(d,l),[l,c]}var Fy=function(){},K4=function(t,r){return t.reduce(function(o,n){return o[n]=r[n],o},{})},U4=["borderBottomWidth","borderLeftWidth","borderRightWidth","borderTopWidth","boxSizing","fontFamily","fontSize","fontStyle","fontWeight","letterSpacing","lineHeight","paddingBottom","paddingLeft","paddingRight","paddingTop","tabSize","textIndent","textRendering","textTransform","width","wordBreak","wordSpacing","scrollbarGutter"],q4=!!document.documentElement.currentStyle,Y4=function(t){var r=window.getComputedStyle(t);if(r===null)return null;var o=K4(U4,r),n=o.boxSizing;if(n==="")return null;q4&&n==="border-box"&&(o.width=parseFloat(o.width)+parseFloat(o.borderRightWidth)+parseFloat(o.borderLeftWidth)+parseFloat(o.paddingRight)+parseFloat(o.paddingLeft)+"px");var i=parseFloat(o.paddingBottom)+parseFloat(o.paddingTop),a=parseFloat(o.borderBottomWidth)+parseFloat(o.borderTopWidth);return{sizingStyle:o,paddingSize:i,borderSize:a}},X4=Y4;function yu(e,t,r){var o=Iy(r);Yt.useLayoutEffect(function(){var n=function(a){return o.current(a)};if(e)return e.addEventListener(t,n),function(){return e.removeEventListener(t,n)}},[])}var Z4=function(t,r){yu(document.body,"reset",function(o){t.current.form===o.target&&r(o)})},J4=function(t){yu(window,"resize",t)},Q4=function(t){yu(document.fonts,"loadingdone",t)},e7=["cacheMeasurements","maxRows","minRows","onChange","onHeightChange"],t7=function(t,r){var o=t.cacheMeasurements,n=t.maxRows,i=t.minRows,a=t.onChange,s=a===void 0?Fy:a,l=t.onHeightChange,c=l===void 0?Fy:l,m=Ty(t,e7),d=m.value!==void 0,p=Yt.useRef(null),u=My(p,r),f=Yt.useRef(0),h=Yt.useRef(),v=function(){var y=p.current,w=o&&h.current?h.current:X4(y);if(w){h.current=w;var C=G4(w,y.value||y.placeholder||"x",i,n),k=C[0],R=C[1];f.current!==k&&(f.current=k,y.style.setProperty("height",k+"px","important"),c(k,{rowHeight:R}))}},b=function(y){d||v(),s(y)};return Yt.useLayoutEffect(v),Z4(p,function(){if(!d){var x=p.current.value;requestAnimationFrame(function(){var y=p.current;y&&x!==y.value&&v()})}}),J4(v),Q4(v),Yt.createElement("textarea",Ac({},m,{onChange:b,ref:u}))},Vy=Yt.forwardRef(t7);import"react";import"@mantine/hooks";var o7={},ts=_((e,t)=>{let{autosize:r,maxRows:o,minRows:n,__staticSelector:i,resize:a,...s}=g("Textarea",o7,e),l=r&&Mi()!=="test";return r7(Re,{component:l?Vy:"textarea",ref:t,...s,__staticSelector:i||"Textarea",multiline:!0,"data-no-overflow":r&&o===void 0||void 0,__vars:{"--input-resize":a},...l?{maxRows:o,minRows:n}:{}})});ts.classes=Re.classes;ts.displayName="@mantine/core/Textarea";function xu(e,t){if(typeof e=="string"&&e.trim().length===0)return!0;try{return t(e),!0}catch{return!1}}var s7={serialize:JSON.stringify,deserialize:JSON.parse},wu=_((e,t)=>{let{value:r,defaultValue:o,onChange:n,formatOnBlur:i,validationError:a,serialize:s,deserialize:l,onFocus:c,onBlur:m,readOnly:d,error:p,...u}=g("JsonInput",s7,e),[f,h]=a7({value:r,defaultValue:o,finalValue:"",onChange:n}),[v,b]=i7(xu(f,l));return n7(ts,{value:f,onChange:w=>h(w.currentTarget.value),onFocus:w=>{c?.(w),b(!0)},onBlur:w=>{typeof m=="function"&&m(w);let C=xu(w.currentTarget.value,l);i&&!d&&C&&w.currentTarget.value.trim()!==""&&h(s(l(w.currentTarget.value),null,2)),b(C)},ref:t,readOnly:d,...u,autoComplete:"off",__staticSelector:"JsonInput",error:v?p:a||!0,"data-monospace":!0})});wu.classes=Re.classes;wu.displayName="@mantine/core/JsonInput";import{jsx as l7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var _u={root:"m_dc6f14e2"};var c7={},m7=(e,{size:t})=>({root:{"--kbd-fz":K(t,"kbd-fz"),"--kbd-padding":K(t,"kbd-padding")}}),Su=_((e,t)=>{let r=g("Kbd",c7,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,...c}=r,m=I({name:"Kbd",classes:_u,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:m7});return l7(S,{component:"kbd",ref:t,...m("root"),...c})});Su.classes=_u;Su.displayName="@mantine/core/Kbd";import{jsx as $y}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[jy,Ly]=ye("List component was not found in tree");import{jsx as Cu,jsxs as d7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var rs={root:"m_abbac491",item:"m_abb6bec2",itemWrapper:"m_75cd9f71",itemIcon:"m_60f83e5b"};var p7={},os=_((e,t)=>{let r=g("ListItem",p7,e),{classNames:o,className:n,style:i,styles:a,vars:s,icon:l,children:c,mod:m,...d}=r,p=Ly(),u=l||p.icon,f={classNames:o,styles:a};return Cu(S,{...p.getStyles("item",{...f,className:n,style:i}),component:"li",mod:[{"with-icon":!!u,centered:p.center},m],ref:t,...d,children:d7("div",{...p.getStyles("itemWrapper",f),children:[u&&Cu("span",{...p.getStyles("itemIcon",f),children:u}),Cu("span",{...p.getStyles("itemLabel",f),children:c})]})})});os.classes=rs;os.displayName="@mantine/core/ListItem";var u7={type:"unordered"},f7=(e,{size:t,spacing:r})=>({root:{"--list-fz":ke(t),"--list-lh":Ai(t),"--list-spacing":xe(r)}}),Mc=_((e,t)=>{let r=g("List",u7,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,children:c,type:m,withPadding:d,icon:p,spacing:u,center:f,listStyleType:h,mod:v,...b}=r,x=I({name:"List",classes:rs,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:f7});return $y(jy,{value:{center:f,icon:p,getStyles:x},children:$y(S,{...x("root",{style:{listStyleType:h}}),component:m==="unordered"?"ul":"ol",mod:[{"with-padding":d},v],ref:t,...b,children:c})})});Mc.classes=rs;Mc.displayName="@mantine/core/List";Mc.Item=os;import{jsx as Dc,jsxs as h7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var ku={root:"m_6e45937b",loader:"m_e8eb006c",overlay:"m_df587f17"};var Hy={transitionProps:{transition:"fade",duration:0},overlayProps:{backgroundOpacity:.75},zIndex:Ee("overlay")},v7=(e,{zIndex:t})=>({root:{"--lo-z-index":t?.toString()}}),Pu=_((e,t)=>{let r=g("LoadingOverlay",Hy,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,transitionProps:c,loaderProps:m,overlayProps:d,visible:p,zIndex:u,...f}=r,h=ve(),v=I({name:"LoadingOverlay",classes:ku,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:v7}),b={...Hy.overlayProps,...d};return Dc(Ge,{transition:"fade",...c,mounted:!!p,children:x=>h7(S,{...v("root",{style:x}),ref:t,...f,children:[Dc(vt,{...v("loader"),unstyled:s,...m}),Dc(dr,{...b,...v("overlay"),darkHidden:!0,unstyled:s,color:d?.color||h.white}),Dc(dr,{...b,...v("overlay"),lightHidden:!0,unstyled:s,color:d?.color||h.colors.dark[5]})]})})});Pu.classes=ku;Pu.displayName="@mantine/core/LoadingOverlay";import{jsx as Gy}from"react/jsx-runtime";import{useState as M7}from"react";import{useUncontrolled as D7,useDidUpdate as O7}from"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Wy,br]=ye("Menu component was not found in the tree");import{jsx as g7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Xt={dropdown:"m_dc9b7c9f",label:"m_9bfac126",divider:"m_efdf90cb",item:"m_99ac2aa1",itemLabel:"m_5476e0d3",itemSection:"m_8b75e504"};var b7={},ns=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,...s}=g("MenuDivider",b7,e),l=br();return g7(S,{ref:t,...l.getStyles("divider",{className:o,style:n,styles:i,classNames:r}),...s})});ns.classes=Xt;ns.displayName="@mantine/core/MenuDivider";import{jsxs as y7,jsx as x7}from"react/jsx-runtime";import{useRef as w7}from"react";import{useMergedRef as _7}from"@mantine/hooks";var S7={},is=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,onMouseEnter:s,onMouseLeave:l,onKeyDown:c,children:m,...d}=g("MenuDropdown",S7,e),p=w7(null),u=br(),f=je(c,b=>{(b.key==="ArrowUp"||b.key==="ArrowDown")&&(b.preventDefault(),p.current?.querySelectorAll("[data-menu-item]:not(:disabled)")[0]?.focus())}),h=je(s,()=>(u.trigger==="hover"||u.trigger==="click-hover")&&u.openDropdown()),v=je(l,()=>(u.trigger==="hover"||u.trigger==="click-hover")&&u.closeDropdown());return y7(Ae.Dropdown,{...d,onMouseEnter:h,onMouseLeave:v,role:"menu","aria-orientation":"vertical",ref:_7(t,p),...u.getStyles("dropdown",{className:o,style:n,styles:i,classNames:r,withStaticClass:!1}),tabIndex:-1,"data-menu-dropdown":!0,onKeyDown:f,children:[u.withInitialFocusPlaceholder&&x7("div",{tabIndex:-1,"data-autofocus":!0,"data-mantine-stop-propagation":!0,style:{outline:0}}),m]})});is.classes=Xt;is.displayName="@mantine/core/MenuDropdown";import{jsxs as C7,jsx as Ru}from"react/jsx-runtime";import{useRef as k7}from"react";import{useMergedRef as P7}from"@mantine/hooks";var R7={},as=we((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,color:s,closeMenuOnClick:l,leftSection:c,rightSection:m,children:d,disabled:p,"data-disabled":u,...f}=g("MenuItem",R7,e),h=br(),v=ve(),{dir:b}=$e(),x=k7(null),y=h.getItemIndex(x.current),w=f,C=je(w.onMouseLeave,()=>h.setHovered(-1)),k=je(w.onMouseEnter,()=>h.setHovered(h.getItemIndex(x.current))),R=je(w.onClick,()=>{u||(typeof l=="boolean"?l&&h.closeDropdownImmediately():h.closeOnItemClick&&h.closeDropdownImmediately())}),P=je(w.onFocus,()=>h.setHovered(h.getItemIndex(x.current))),A=s?v.variantColorResolver({color:s,theme:v,variant:"light"}):void 0,M=s?Le({color:s,theme:v}):null;return C7(Ie,{...f,unstyled:h.unstyled,tabIndex:h.menuItemTabIndex,onFocus:P,...h.getStyles("item",{className:o,style:n,styles:i,classNames:r}),ref:P7(x,t),role:"menuitem",disabled:p,"data-menu-item":!0,"data-disabled":p||u||void 0,"data-hovered":h.hovered===y?!0:void 0,"data-mantine-stop-propagation":!0,onMouseEnter:k,onMouseLeave:C,onClick:R,onKeyDown:Ro({siblingSelector:"[data-menu-item]:not([data-disabled])",parentSelector:"[data-menu-dropdown]",activateOnFocus:!1,loop:h.loop,dir:b,orientation:"vertical",onKeyDown:w.onKeyDown}),__vars:{"--menu-item-color":M?.isThemeColor&&M?.shade===void 0?`var(--mantine-color-${M.color}-6)`:A?.color,"--menu-item-hover":A?.hover},children:[c&&Ru("div",{...h.getStyles("itemSection",{styles:i,classNames:r}),"data-position":"left",children:c}),d&&Ru("div",{...h.getStyles("itemLabel",{styles:i,classNames:r}),children:d}),m&&Ru("div",{...h.getStyles("itemSection",{styles:i,classNames:r}),"data-position":"right",children:m})]})});as.classes=Xt;as.displayName="@mantine/core/MenuItem";import{jsx as z7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var T7={},ss=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,...s}=g("MenuLabel",T7,e),l=br();return z7(S,{ref:t,...l.getStyles("label",{className:o,style:n,styles:i,classNames:r}),...s})});ss.classes=Xt;ss.displayName="@mantine/core/MenuLabel";import{jsx as N7}from"react/jsx-runtime";import{forwardRef as I7,cloneElement as E7}from"react";import"@mantine/hooks";var A7={refProp:"ref"},Oc=I7((e,t)=>{let{children:r,refProp:o,...n}=g("MenuTarget",A7,e);if(!Ze(r))throw new Error("Menu.Target component children should be an element or a component that accepts ref. Fragments, strings, numbers and other primitive values are not supported");let i=br(),a=r.props,s=je(a.onClick,()=>{i.trigger==="click"?i.toggleDropdown():i.trigger==="click-hover"&&(i.setOpenedViaClick(!0),i.opened||i.openDropdown())}),l=je(a.onMouseEnter,()=>(i.trigger==="hover"||i.trigger==="click-hover")&&i.openDropdown()),c=je(a.onMouseLeave,()=>{(i.trigger==="hover"||i.trigger==="click-hover"&&!i.openedViaClick)&&i.closeDropdown()});return N7(Ae.Target,{refProp:o,popupType:"menu",ref:t,...n,children:E7(r,{onClick:s,onMouseEnter:l,onMouseLeave:c,"data-expanded":i.opened?!0:void 0})})});Oc.displayName="@mantine/core/MenuTarget";var B7={trapFocus:!0,closeOnItemClick:!0,withInitialFocusPlaceholder:!0,clickOutsideEvents:["mousedown","touchstart","keydown"],loop:!0,trigger:"click",openDelay:0,closeDelay:100,menuItemTabIndex:-1};function Zt(e){let t=g("Menu",B7,e),{children:r,onOpen:o,onClose:n,opened:i,defaultOpened:a,trapFocus:s,onChange:l,closeOnItemClick:c,loop:m,closeOnEscape:d,trigger:p,openDelay:u,closeDelay:f,classNames:h,styles:v,unstyled:b,variant:x,vars:y,menuItemTabIndex:w,keepMounted:C,withInitialFocusPlaceholder:k,...R}=t,P=I({name:"Menu",classes:Xt,props:t,classNames:h,styles:v,unstyled:b}),[A,{setHovered:M,resetHovered:B}]=Fm(),[O,j]=D7({value:i,defaultValue:a,finalValue:!1,onChange:l}),[L,$]=M7(!1),V=()=>{j(!1),$(!1),O&&n?.()},F=()=>{j(!0),!O&&o?.()},N=()=>{O?V():F()},{openDropdown:z,closeDropdown:E}=Xa({open:F,close:V,closeDelay:f,openDelay:u}),D=ae=>Bm("[data-menu-item]","[data-menu-dropdown]",ae),{resolvedClassNames:H,resolvedStyles:Z}=Oe({classNames:h,styles:v,props:t});return O7(()=>{B()},[O]),Gy(Wy,{value:{getStyles:P,opened:O,toggleDropdown:N,getItemIndex:D,hovered:A,setHovered:M,openedViaClick:L,setOpenedViaClick:$,closeOnItemClick:c,closeDropdown:p==="click"?V:E,openDropdown:p==="click"?F:z,closeDropdownImmediately:V,loop:m,trigger:p,unstyled:b,menuItemTabIndex:w,withInitialFocusPlaceholder:k},children:Gy(Ae,{...R,opened:O,onChange:N,defaultOpened:a,trapFocus:C?!1:s,closeOnEscape:d,__staticSelector:"Menu",classNames:H,styles:Z,unstyled:b,variant:x,keepMounted:C,children:r})})}Zt.extend=e=>e;Zt.withProps=Hi(Zt);Zt.classes=Xt;Zt.displayName="@mantine/core/Menu";Zt.Item=as;Zt.Label=ss;Zt.Dropdown=is;Zt.Target=Oc;Zt.Divider=ns;import{jsxs as Tu,jsx as Fc}from"react/jsx-runtime";import{useEffect as Q7}from"react";import"@mantine/hooks";import{jsx as F7}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Ky,Ft]=ye("Modal component was not found in tree");var at={root:"m_9df02822",content:"m_54c44539",inner:"m_1f958f16",header:"m_d0e2b9cd"};var V7={},Zn=_((e,t)=>{let r=g("ModalBody",V7,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Ft();return F7(zn,{ref:t,...c.getStyles("body",{classNames:o,style:i,styles:a,className:n}),...l})});Zn.classes=at;Zn.displayName="@mantine/core/ModalBody";import{jsx as j7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var L7={},Jn=_((e,t)=>{let r=g("ModalCloseButton",L7,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Ft();return j7(Tn,{ref:t,...c.getStyles("close",{classNames:o,style:i,styles:a,className:n}),...l})});Jn.classes=at;Jn.displayName="@mantine/core/ModalCloseButton";import{jsx as Uy}from"react/jsx-runtime";import"react";import"@mantine/hooks";var $7={},Qn=_((e,t)=>{let r=g("ModalContent",$7,e),{classNames:o,className:n,style:i,styles:a,vars:s,children:l,__hidden:c,...m}=r,d=Ft(),p=d.scrollAreaComponent||ma;return Uy(Nn,{...d.getStyles("content",{className:n,style:i,styles:a,classNames:o}),innerProps:d.getStyles("inner",{className:n,style:i,styles:a,classNames:o}),"data-full-screen":d.fullScreen||void 0,"data-modal-content":!0,"data-hidden":c||void 0,ref:t,...m,children:Uy(p,{style:{maxHeight:d.fullScreen?"100dvh":`calc(100dvh - (${T(d.yOffset)} * 2))`},children:l})})});Qn.classes=at;Qn.displayName="@mantine/core/ModalContent";import{jsx as H7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var W7={},ei=_((e,t)=>{let r=g("ModalHeader",W7,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Ft();return H7(In,{ref:t,...c.getStyles("header",{classNames:o,style:i,styles:a,className:n}),...l})});ei.classes=at;ei.displayName="@mantine/core/ModalHeader";import{jsx as G7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var K7={},ti=_((e,t)=>{let r=g("ModalOverlay",K7,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Ft();return G7(En,{ref:t,...c.getStyles("overlay",{classNames:o,style:i,styles:a,className:n}),...l})});ti.classes=at;ti.displayName="@mantine/core/ModalOverlay";import{jsx as qy}from"react/jsx-runtime";import"react";import"@mantine/hooks";var U7={__staticSelector:"Modal",closeOnClickOutside:!0,withinPortal:!0,lockScroll:!0,trapFocus:!0,returnFocus:!0,closeOnEscape:!0,keepMounted:!1,zIndex:Ee("modal"),transitionProps:{duration:200,transition:"fade-down"},yOffset:"5dvh"},q7=(e,{radius:t,size:r,yOffset:o,xOffset:n})=>({root:{"--modal-radius":t===void 0?void 0:ee(t),"--modal-size":K(r,"modal-size"),"--modal-y-offset":T(o),"--modal-x-offset":T(n)}}),ri=_((e,t)=>{let r=g("ModalRoot",U7,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,yOffset:c,scrollAreaComponent:m,radius:d,fullScreen:p,centered:u,xOffset:f,__staticSelector:h,...v}=r,b=I({name:h,classes:at,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:q7});return qy(Ky,{value:{yOffset:c,scrollAreaComponent:m,getStyles:b,fullScreen:p},children:qy(Rn,{ref:t,...b("root"),"data-full-screen":p||void 0,"data-centered":u||void 0,"data-offset-scrollbars":m===It.Autosize||void 0,unstyled:s,...v})})});ri.classes=at;ri.displayName="@mantine/core/ModalRoot";import{jsx as Y7}from"react/jsx-runtime";import{useState as Yy}from"react";import"@mantine/hooks";var[X7,zu]=qe();function Bc({children:e}){let[t,r]=Yy([]),[o,n]=Yy(Ee("modal"));return Y7(X7,{value:{stack:t,addModal:(i,a)=>{r(s=>[...new Set([...s,i])]),n(s=>typeof a=="number"&&typeof s=="number"?Math.max(s,a):s)},removeModal:i=>r(a=>a.filter(s=>s!==i)),getZIndex:i=>`calc(${o} + ${t.indexOf(i)} + 1)`,currentId:t[t.length-1],maxZIndex:o},children:e})}Bc.displayName="@mantine/core/ModalStack";import{jsx as Z7}from"react/jsx-runtime";import"react";import"@mantine/hooks";var J7={},oi=_((e,t)=>{let r=g("ModalTitle",J7,e),{classNames:o,className:n,style:i,styles:a,vars:s,...l}=r,c=Ft();return Z7(An,{ref:t,...c.getStyles("title",{classNames:o,style:i,styles:a,className:n}),...l})});oi.classes=at;oi.displayName="@mantine/core/ModalTitle";var e8={closeOnClickOutside:!0,withinPortal:!0,lockScroll:!0,trapFocus:!0,returnFocus:!0,closeOnEscape:!0,keepMounted:!1,zIndex:Ee("modal"),transitionProps:{duration:200,transition:"fade-down"},withOverlay:!0,withCloseButton:!0},Jt=_((e,t)=>{let{title:r,withOverlay:o,overlayProps:n,withCloseButton:i,closeButtonProps:a,children:s,radius:l,opened:c,stackId:m,zIndex:d,...p}=g("Modal",e8,e),u=zu(),f=!!r||i,h=u&&m?{closeOnEscape:u.currentId===m,trapFocus:u.currentId===m,zIndex:u.getZIndex(m)}:{},v=o===!1?!1:m&&u?u.currentId===m:c;return Q7(()=>{u&&m&&(c?u.addModal(m,d||Ee("modal")):u.removeModal(m))},[c,m,d]),Tu(ri,{ref:t,radius:l,opened:c,zIndex:u&&m?u.getZIndex(m):d,...p,...h,children:[o&&Fc(ti,{visible:v,transitionProps:u&&m?{duration:0}:void 0,...n}),Tu(Qn,{radius:l,__hidden:u&&m&&c?m!==u.currentId:!1,children:[f&&Tu(ei,{children:[r&&Fc(oi,{children:r}),i&&Fc(Jn,{...a})]}),Fc(Zn,{children:s})]})]})});Jt.classes=at;Jt.displayName="@mantine/core/Modal";Jt.Root=ri;Jt.Overlay=ti;Jt.Content=Qn;Jt.Body=Zn;Jt.Header=ei;Jt.Title=oi;Jt.CloseButton=Jn;Jt.Stack=Bc;import{useState as t8,useCallback as ls}from"react";function Xy(e){let t=e.reduce((c,m)=>({...c,[m]:!1}),{}),[r,o]=t8(t),n=ls(c=>{o(m=>({...m,[c]:!0}))},[]),i=ls(c=>o(m=>({...m,[c]:!1})),[]),a=ls(c=>o(m=>({...m,[c]:!m[c]})),[]),s=ls(()=>o(t),[]),l=ls(c=>({opened:r[c],onClose:()=>i(c),stackId:c}),[r]);return{state:r,open:n,close:i,closeAll:s,toggle:a,register:l}}var r8=Xy;import{jsx as Hr,jsxs as Iu,Fragment as u8}from"react/jsx-runtime";import{useEffect as f8}from"react";import{useId as h8,useUncontrolled as nx}from"@mantine/hooks";import{jsxs as i8,jsx as tx}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Zy,ni]=qe();import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Jy,Qy]=qe();import{jsx as ex}from"react/jsx-runtime";import"react";import"@mantine/hooks";var ii={root:"m_7cda1cd6","root--default":"m_44da308b","root--contrast":"m_e3a01f8",label:"m_1e0e6180",remove:"m_ae386778",group:"m_1dcfd90b"};var o8={},n8=(e,{gap:t},{size:r})=>({group:{"--pg-gap":t!==void 0?K(t):K(r,"pg-gap")}}),cs=_((e,t)=>{let r=g("PillGroup",o8,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,size:c,disabled:m,...d}=r,u=ni()?.size||c||void 0,f=I({name:"PillGroup",classes:ii,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:n8,stylesCtx:{size:u},rootSelector:"group"});return ex(Jy,{value:{size:u,disabled:m},children:ex(S,{ref:t,size:u,...f("group"),...d})})});cs.classes=ii;cs.displayName="@mantine/core/PillGroup";var a8={variant:"default"},s8=(e,{radius:t},{size:r})=>({root:{"--pill-fz":K(r,"pill-fz"),"--pill-height":K(r,"pill-height"),"--pill-radius":t===void 0?void 0:ee(t)}}),yr=_((e,t)=>{let r=g("Pill",a8,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,variant:c,children:m,withRemoveButton:d,onRemove:p,removeButtonProps:u,radius:f,size:h,disabled:v,mod:b,...x}=r,y=Qy(),w=ni(),C=h||y?.size||void 0,k=w?.variant==="filled"?"contrast":c||"default",R=I({name:"Pill",classes:ii,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:s8,stylesCtx:{size:C}});return i8(S,{component:"span",ref:t,variant:k,size:C,...R("root",{variant:k}),mod:[{"with-remove":d&&!v,disabled:v||y?.disabled},b],...x,children:[tx("span",{...R("label"),children:m}),d&&tx(nt,{variant:"transparent",radius:f,tabIndex:-1,"aria-hidden":!0,unstyled:s,...u,...R("remove",{className:u?.className,style:u?.style}),onMouseDown:P=>{P.preventDefault(),P.stopPropagation(),u?.onMouseDown?.(P)},onClick:P=>{P.stopPropagation(),p?.(),u?.onClick?.(P)}})]})});yr.classes=ii;yr.displayName="@mantine/core/Pill";yr.Group=cs;import{jsx as rx}from"react/jsx-runtime";import{useRef as d8}from"react";import"@mantine/hooks";import{jsx as l8}from"react/jsx-runtime";import{useMergedRef as c8}from"@mantine/hooks";import"react";var Nu={field:"m_45c4369d"};var m8={type:"visible"},ms=_((e,t)=>{let r=g("PillsInputField",m8,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,type:c,disabled:m,id:d,pointer:p,mod:u,...f}=r,h=ni(),v=Et(),b=I({name:"PillsInputField",classes:Nu,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,rootSelector:"field"}),x=m||h?.disabled;return l8(S,{component:"input",ref:c8(t,h?.fieldRef),"data-type":c,disabled:x,mod:[{disabled:x,pointer:p},u],...b("field"),...f,id:v?.inputId||d,"aria-invalid":h?.hasError,"aria-describedby":v?.describedBy,type:"text",onMouseDown:y=>!p&&y.stopPropagation()})});ms.classes=Nu;ms.displayName="@mantine/core/PillsInputField";var p8={},$r=_((e,t)=>{let r=g("PillsInput",p8,e),{children:o,onMouseDown:n,onClick:i,size:a,disabled:s,__staticSelector:l,error:c,variant:m,...d}=r,p=d8(null);return rx(Zy,{value:{fieldRef:p,size:a,disabled:s,hasError:!!c,variant:m},children:rx(Re,{size:a,error:c,variant:m,component:"div",ref:t,onMouseDown:u=>{u.preventDefault(),n?.(u),p.current?.focus()},onClick:u=>{u.preventDefault(),u.currentTarget.closest("fieldset")?.disabled||(p.current?.focus(),i?.(u))},...d,multiline:!0,disabled:s,__staticSelector:l||"PillsInput",withAria:!1,children:o})})});$r.displayName="@mantine/core/PillsInput";$r.Field=ms;import"react/jsx-runtime";import"react";import"@mantine/hooks";function ox({data:e,value:t}){let r=t.map(n=>n.trim().toLowerCase());return e.reduce((n,i)=>(At(i)?n.push({group:i.group,items:i.items.filter(a=>r.indexOf(a.value.toLowerCase().trim())===-1)}):r.indexOf(i.value.toLowerCase().trim())===-1&&n.push(i),n),[])}var v8={maxValues:1/0,withCheckIcon:!0,checkIconPosition:"left",hiddenInputValuesDivider:","},Eu=_((e,t)=>{let r=g("MultiSelect",v8,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,size:c,value:m,defaultValue:d,onChange:p,onKeyDown:u,variant:f,data:h,dropdownOpened:v,defaultDropdownOpened:b,onDropdownOpen:x,onDropdownClose:y,selectFirstOptionOnChange:w,onOptionSubmit:C,comboboxProps:k,filter:R,limit:P,withScrollArea:A,maxDropdownHeight:M,searchValue:B,defaultSearchValue:O,onSearchChange:j,readOnly:L,disabled:$,onFocus:V,onBlur:F,radius:N,rightSection:z,rightSectionWidth:E,rightSectionPointerEvents:D,rightSectionProps:H,leftSection:Z,leftSectionWidth:ae,leftSectionPointerEvents:X,leftSectionProps:J,inputContainer:se,inputWrapperOrder:U,withAsterisk:me,labelProps:pe,descriptionProps:ue,errorProps:de,wrapperProps:ze,description:Me,label:be,error:Fe,maxValues:q,searchable:W,nothingFoundMessage:G,withCheckIcon:ne,checkIconPosition:te,hidePickedOptions:re,withErrorStyles:he,name:Q,form:Y,id:le,clearable:Ne,clearButtonProps:fe,hiddenInputProps:_e,placeholder:Be,hiddenInputValuesDivider:st,required:wr,mod:_r,renderOption:Zr,onRemove:et,onClear:Jr,scrollAreaProps:Qr,chevronColor:Ci,...ki}=r,Pi=h8(le),ln=Kt(h),eo=vr(ln),Ue=Ut({opened:v,defaultOpened:b,onDropdownOpen:x,onDropdownClose:()=>{y?.(),Ue.resetSelectedOption()}}),{styleProps:fm,rest:{type:Zw,autoComplete:hm,...vm}}=Qe(ki),[Te,zt]=nx({value:m,defaultValue:d,finalValue:[],onChange:p}),[Mt,gm]=nx({value:B,defaultValue:O,finalValue:"",onChange:j}),jt=ce=>{gm(ce),Ue.resetSelectedOption()},wo=I({name:"MultiSelect",classes:{},props:r,classNames:o,styles:a,unstyled:s}),{resolvedClassNames:Ri,resolvedStyles:zi}=Oe({props:r,styles:a,classNames:o}),Ys=ce=>{u?.(ce),ce.key===" "&&!W&&(ce.preventDefault(),Ue.toggleDropdown()),ce.key==="Backspace"&&Mt.length===0&&Te.length>0&&(et?.(Te[Te.length-1]),zt(Te.slice(0,Te.length-1)))},bm=Te.map((ce,ut)=>Hr(yr,{withRemoveButton:!L&&!eo[ce]?.disabled,onRemove:()=>{zt(Te.filter(er=>ce!==er)),et?.(ce)},unstyled:s,disabled:$,...wo("pill"),children:eo[ce]?.label||ce},`${ce}-${ut}`));f8(()=>{w&&Ue.selectFirstOption()},[w,Mt]);let Xs=Hr(ge.ClearButton,{...fe,onClear:()=>{Jr?.(),zt([]),jt("")}}),ym=ox({data:ln,value:Te}),Zs=Ne&&Te.length>0&&!$&&!L;return Iu(u8,{children:[Iu(ge,{store:Ue,classNames:Ri,styles:zi,unstyled:s,size:c,readOnly:L,__staticSelector:"MultiSelect",onOptionSubmit:ce=>{C?.(ce),jt(""),Ue.updateSelectedOptionIndex("selected"),Te.includes(eo[ce].value)?(zt(Te.filter(ut=>ut!==eo[ce].value)),et?.(eo[ce].value)):Te.length<q&&zt([...Te,eo[ce].value])},...k,children:[Hr(ge.DropdownTarget,{children:Hr($r,{...fm,__staticSelector:"MultiSelect",classNames:Ri,styles:zi,unstyled:s,size:c,className:n,style:i,variant:f,disabled:$,radius:N,__defaultRightSection:Hr(ge.Chevron,{size:c,error:Fe,unstyled:s,color:Ci}),__clearSection:Xs,__clearable:Zs,rightSection:z,rightSectionPointerEvents:D||(Xs?"all":"none"),rightSectionWidth:E,rightSectionProps:H,leftSection:Z,leftSectionWidth:ae,leftSectionPointerEvents:X,leftSectionProps:J,inputContainer:se,inputWrapperOrder:U,withAsterisk:me,labelProps:pe,descriptionProps:ue,errorProps:de,wrapperProps:ze,description:Me,label:be,error:Fe,withErrorStyles:he,__stylesApiProps:{...r,rightSectionPointerEvents:D||(Zs?"all":"none"),multiline:!0},pointer:!W,onClick:()=>W?Ue.openDropdown():Ue.toggleDropdown(),"data-expanded":Ue.dropdownOpened||void 0,id:Pi,required:wr,mod:_r,children:Iu(yr.Group,{disabled:$,unstyled:s,...wo("pillsList"),children:[bm,Hr(ge.EventsTarget,{autoComplete:hm,children:Hr($r.Field,{...vm,ref:t,id:Pi,placeholder:Be,type:!W&&!Be?"hidden":"visible",...wo("inputField"),unstyled:s,onFocus:ce=>{V?.(ce),W&&Ue.openDropdown()},onBlur:ce=>{F?.(ce),Ue.closeDropdown(),jt("")},onKeyDown:Ys,value:Mt,onChange:ce=>{jt(ce.currentTarget.value),W&&Ue.openDropdown(),w&&Ue.selectFirstOption()},disabled:$,readOnly:L||!W,pointer:!W})})]})})}),Hr(Vr,{data:re?ym:ln,hidden:L||$,filter:R,search:Mt,limit:P,hiddenWhenEmpty:!G,withScrollArea:A,maxDropdownHeight:M,filterOptions:W,value:Te,checkIconPosition:te,withCheckIcon:ne,nothingFoundMessage:G,unstyled:s,labelId:be?`${Pi}-label`:void 0,"aria-label":be?void 0:ki["aria-label"],renderOption:Zr,scrollAreaProps:Qr})]}),Hr(ge.HiddenInput,{name:Q,valuesDivider:st,value:Te,form:Y,disabled:$,..._e})]})});Eu.classes={...Re.classes,...ge.classes};Eu.displayName="@mantine/core/MultiSelect";import{jsx as Mu}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as Au}from"react/jsx-runtime";function g8(e){return"group"in e}function Vc({data:e}){if(g8(e)){let n=e.items.map(i=>Au(Vc,{data:i},i.value));return Au("optgroup",{label:e.group,children:n})}let{value:t,label:r,...o}=e;return Au("option",{value:e.value,...o,children:e.label},e.value)}Vc.displayName="@mantine/core/NativeSelectOption";var b8={rightSectionPointerEvents:"none"},Du=_((e,t)=>{let{data:r,children:o,size:n,error:i,rightSection:a,unstyled:s,...l}=g("NativeSelect",b8,e),c=Kt(r).map((m,d)=>Mu(Vc,{data:m},d));return Mu(Re,{component:"select",ref:t,...l,__staticSelector:"NativeSelect",size:n,pointer:!0,error:i,unstyled:s,rightSection:a||Mu(Ko,{size:n,error:i,unstyled:s}),children:o||c})});Du.classes=Re.classes;Du.displayName="@mantine/core/NativeSelect";import{jsxs as Bu,Fragment as y8,jsx as Zo}from"react/jsx-runtime";import{useUncontrolled as x8}from"@mantine/hooks";import"react";var Ou={root:"m_f0824112",description:"m_57492dcc",section:"m_690090b5",label:"m_1f6ac4c4",body:"m_f07af9d2",children:"m_e17b862f",chevron:"m_1fd8a00b"};var w8={},_8=(e,{variant:t,color:r,childrenOffset:o,autoContrast:n})=>{let i=e.variantColorResolver({color:r||e.primaryColor,theme:e,variant:t||"light",autoContrast:n});return{root:{"--nl-bg":r||t?i.background:void 0,"--nl-hover":r||t?i.hover:void 0,"--nl-color":r||t?i.color:void 0},children:{"--nl-offset":xe(o)}}},Fu=we((e,t)=>{let r=g("NavLink",w8,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,opened:c,defaultOpened:m,onChange:d,children:p,onClick:u,active:f,disabled:h,leftSection:v,rightSection:b,label:x,description:y,disableRightSectionRotation:w,noWrap:C,childrenOffset:k,onKeyDown:R,autoContrast:P,mod:A,...M}=r,B=I({name:"NavLink",props:r,classes:Ou,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:_8}),[O,j]=x8({value:c,defaultValue:m,finalValue:!1,onChange:d}),L=!!p,$=V=>{u?.(V),L&&(V.preventDefault(),j(!O))};return Bu(y8,{children:[Bu(Ie,{...B("root"),component:"a",ref:t,onClick:$,onKeyDown:V=>{R?.(V),V.nativeEvent.code==="Space"&&L&&(V.preventDefault(),j(!O))},unstyled:s,mod:[{disabled:h,active:f,expanded:O},A],...M,children:[v&&Zo(S,{component:"span",...B("section"),mod:{position:"left"},children:v}),Bu(S,{...B("body"),mod:{"no-wrap":C},children:[Zo(S,{component:"span",...B("label"),children:x}),Zo(S,{component:"span",mod:{active:f},...B("description"),children:y})]}),(L||b!==void 0)&&Zo(S,{...B("section"),component:"span",mod:{rotate:O&&!w,position:"right"},children:L?b!==void 0?b:Zo(Go,{...B("chevron")}):b})]}),L&&Zo(xn,{in:O,...B("collapse"),children:Zo("div",{...B("children"),children:p})})]})});Fu.classes=Ou;Fu.displayName="@mantine/core/NavLink";import{jsxs as ix,jsx as ds}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Vu={root:"m_a513464",icon:"m_a4ceffb",loader:"m_b0920b15",body:"m_a49ed24",title:"m_3feedf16",description:"m_3d733a3a",closeButton:"m_919a4d88"};var S8={withCloseButton:!0},C8=(e,{radius:t,color:r})=>({root:{"--notification-radius":t===void 0?void 0:ee(t),"--notification-color":r?ie(r,e):void 0}}),ju=_((e,t)=>{let r=g("Notification",S8,e),{className:o,color:n,radius:i,loading:a,withCloseButton:s,withBorder:l,title:c,icon:m,children:d,onClose:p,closeButtonProps:u,classNames:f,style:h,styles:v,unstyled:b,variant:x,vars:y,mod:w,loaderProps:C,role:k,...R}=r,P=I({name:"Notification",classes:Vu,props:r,className:o,style:h,classNames:f,styles:v,unstyled:b,vars:y,varsResolver:C8});return ix(S,{...P("root"),mod:[{"data-with-icon":!!m||a,"data-with-border":l},w],ref:t,variant:x,role:k||"alert",...R,children:[m&&!a&&ds("div",{...P("icon"),children:m}),a&&ds(vt,{size:28,color:n,...C,...P("loader")}),ix("div",{...P("body"),children:[c&&ds("div",{...P("title"),children:c}),ds(S,{...P("description"),mod:{"data-with-title":!!c},children:d})]}),s&&ds(nt,{iconSize:16,color:"gray",...u,unstyled:b,onClick:p,...P("closeButton")})]})});ju.classes=Vu;ju.displayName="@mantine/core/Notification";import{jsx as Y8}from"react/jsx-runtime";import ai,{useState as dx,useMemo as k8,useEffect as jc,useRef as si,useLayoutEffect as P8}from"react";function px(e,t){var r={};for(var o in e)Object.prototype.hasOwnProperty.call(e,o)&&t.indexOf(o)<0&&(r[o]=e[o]);if(e!=null&&typeof Object.getOwnPropertySymbols=="function")for(var n=0,o=Object.getOwnPropertySymbols(e);n<o.length;n++)t.indexOf(o[n])<0&&Object.prototype.propertyIsEnumerable.call(e,o[n])&&(r[o[n]]=e[o[n]]);return r}var li;(function(e){e.event="event",e.props="prop"})(li||(li={}));function ho(){}function R8(e){var t,r=void 0;return function(){for(var o=[],n=arguments.length;n--;)o[n]=arguments[n];return t&&o.length===t.length&&o.every(function(i,a){return i===t[a]})||(t=o,r=e.apply(void 0,o)),r}}function ps(e){return!!(e||"").match(/\d/)}function vo(e){return e==null}function z8(e){return typeof e=="number"&&isNaN(e)}function ux(e){return vo(e)||z8(e)||typeof e=="number"&&!isFinite(e)}function fx(e){return e.replace(/[-[\]/{}()*+?.\\^$|]/g,"\\$&")}function T8(e){switch(e){case"lakh":return/(\d+?)(?=(\d\d)+(\d)(?!\d))(\.\d+)?/g;case"wan":return/(\d)(?=(\d{4})+(?!\d))/g;default:return/(\d)(?=(\d{3})+(?!\d))/g}}function N8(e,t,r){var o=T8(r),n=e.search(/[1-9]/);return n=n===-1?e.length:n,e.substring(0,n)+e.substring(n,e.length).replace(o,"$1"+t)}function ax(e){var t=si(e);t.current=e;var r=si(function(){for(var o=[],n=arguments.length;n--;)o[n]=arguments[n];return t.current.apply(t,o)});return r.current}function $u(e,t){t===void 0&&(t=!0);var r=e[0]==="-",o=r&&t;e=e.replace("-","");var n=e.split("."),i=n[0],a=n[1]||"";return{beforeDecimal:i,afterDecimal:a,hasNegation:r,addNegation:o}}function I8(e){if(!e)return e;var t=e[0]==="-";t&&(e=e.substring(1,e.length));var r=e.split("."),o=r[0].replace(/^0+/,"")||"0",n=r[1]||"";return(t?"-":"")+o+(n?"."+n:"")}function hx(e,t,r){for(var o="",n=r?"0":"",i=0;i<=t-1;i++)o+=e[i]||n;return o}function sx(e,t){return Array(t+1).join(e)}function vx(e){var t=e+"",r=t[0]==="-"?"-":"";r&&(t=t.substring(1));var o=t.split(/[eE]/g),n=o[0],i=o[1];if(i=Number(i),!i)return r+n;n=n.replace(".","");var a=1+i,s=n.length;return a<0?n="0."+sx("0",Math.abs(a))+n:a>=s?n=n+sx("0",a-s):n=(n.substring(0,a)||"0")+"."+n.substring(a),r+n}function lx(e,t,r){if(["","-"].indexOf(e)!==-1)return e;var o=(e.indexOf(".")!==-1||r)&&t,n=$u(e),i=n.beforeDecimal,a=n.afterDecimal,s=n.hasNegation,l=parseFloat("0."+(a||"0")),c=a.length<=t?"0."+a:l.toFixed(t),m=c.split("."),d=i;i&&Number(m[0])&&(d=i.split("").reverse().reduce(function(h,v,b){return h.length>b?(Number(h[0])+Number(v)).toString()+h.substring(1,h.length):v+h},m[0]));var p=hx(m[1]||"",t,r),u=s?"-":"",f=o?".":"";return""+u+d+f+p}function Jo(e,t){if(e.value=e.value,e!==null){if(e.createTextRange){var r=e.createTextRange();return r.move("character",t),r.select(),!0}return e.selectionStart||e.selectionStart===0?(e.focus(),e.setSelectionRange(t,t),!0):(e.focus(),!1)}}var gx=R8(function(e,t){for(var r=0,o=0,n=e.length,i=t.length;e[r]===t[r]&&r<n;)r++;for(;e[n-1-o]===t[i-1-o]&&i-o>r&&n-o>r;)o++;return{from:{start:r,end:n-o},to:{start:r,end:i-o}}}),E8=function(e,t){var r=Math.min(e.selectionStart,t);return{from:{start:r,end:e.selectionEnd},to:{start:r,end:t}}};function A8(e,t,r){return Math.min(Math.max(e,t),r)}function Lu(e){return Math.max(e.selectionStart,e.selectionEnd)}function M8(){return typeof navigator<"u"&&!(navigator.platform&&/iPhone|iPod/.test(navigator.platform))}function D8(e){return{from:{start:0,end:0},to:{start:0,end:e.length},lastValue:""}}function O8(e){var t=e.currentValue,r=e.formattedValue,o=e.currentValueIndex,n=e.formattedValueIndex;return t[o]===r[n]}function B8(e,t,r,o,n,i,a){a===void 0&&(a=O8);var s=n.findIndex(function(w){return w}),l=e.slice(0,s);!t&&!r.startsWith(l)&&(t=l,r=l+r,o=o+l.length);for(var c=r.length,m=e.length,d={},p=new Array(c),u=0;u<c;u++){p[u]=-1;for(var f=0,h=m;f<h;f++){var v=a({currentValue:r,lastValue:t,formattedValue:e,currentValueIndex:u,formattedValueIndex:f});if(v&&d[f]!==!0){p[u]=f,d[f]=!0;break}}}for(var b=o;b<c&&(p[b]===-1||!i(r[b]));)b++;var x=b===c||p[b]===-1?m:p[b];for(b=o-1;b>0&&p[b]===-1;)b--;var y=b===-1||p[b]===-1?0:p[b]+1;return y>x?x:o-y<x-o?y:x}function cx(e,t,r,o){var n=e.length;if(t=A8(t,0,n),o==="left"){for(;t>=0&&!r[t];)t--;t===-1&&(t=r.indexOf(!0))}else{for(;t<=n&&!r[t];)t++;t>n&&(t=r.lastIndexOf(!0))}return t===-1&&(t=n),t}function F8(e){for(var t=Array.from({length:e.length+1}).map(function(){return!0}),r=0,o=t.length;r<o;r++)t[r]=!!(ps(e[r])||ps(e[r-1]));return t}function bx(e,t,r,o,n,i){i===void 0&&(i=ho);var a=ax(function(f,h){var v,b;return ux(f)?(b="",v=""):typeof f=="number"||h?(b=typeof f=="number"?vx(f):f,v=o(b)):(b=n(f,void 0),v=o(b)),{formattedValue:v,numAsString:b}}),s=dx(function(){return a(vo(e)?t:e,r)}),l=s[0],c=s[1],m=ax(function(f,h){f.formattedValue!==l.formattedValue&&c({formattedValue:f.formattedValue,numAsString:f.value}),i(f,h)}),d=e,p=r;vo(e)&&(d=l.numAsString,p=!0);var u=a(d,p);return k8(function(){c(u)},[u.formattedValue]),jc(function(){if(!vo(t)&&vo(e)&&l.formattedValue!==""){var f=parseFloat(l.numAsString);m({formattedValue:l.formattedValue,value:l.numAsString,floatValue:isNaN(f)?void 0:f},{event:void 0,source:li.props})}},[]),[l,m]}function V8(e){return e.replace(/[^0-9]/g,"")}function j8(e){return e}function L8(e){var t=e.type;t===void 0&&(t="text");var r=e.displayType;r===void 0&&(r="input");var o=e.customInput,n=e.renderText,i=e.getInputRef,a=e.format;a===void 0&&(a=j8);var s=e.removeFormatting;s===void 0&&(s=V8);var l=e.defaultValue,c=e.valueIsNumericString,m=e.onValueChange,d=e.isAllowed,p=e.onChange;p===void 0&&(p=ho);var u=e.onKeyDown;u===void 0&&(u=ho);var f=e.onMouseUp;f===void 0&&(f=ho);var h=e.onFocus;h===void 0&&(h=ho);var v=e.onBlur;v===void 0&&(v=ho);var b=e.value,x=e.getCaretBoundary;x===void 0&&(x=F8);var y=e.isValidInputCharacter;y===void 0&&(y=ps);var w=e.isCharacterSame,C=px(e,["type","displayType","customInput","renderText","getInputRef","format","removeFormatting","defaultValue","valueIsNumericString","onValueChange","isAllowed","onChange","onKeyDown","onMouseUp","onFocus","onBlur","value","getCaretBoundary","isValidInputCharacter","isCharacterSame"]),k=bx(b,l,!!c,a,s,m),R=k[0],P=R.formattedValue,A=R.numAsString,M=k[1],B=si(),O=si({formattedValue:P,numAsString:A}),j=function(q,W){O.current={formattedValue:q.formattedValue,numAsString:q.value},M(q,W)},L=dx(!1),$=L[0],V=L[1],F=si(null),N=si({setCaretTimeout:null,focusTimeout:null});jc(function(){return V(!0),function(){clearTimeout(N.current.setCaretTimeout),clearTimeout(N.current.focusTimeout)}},[]);var z=a,E=function(q,W){var G=parseFloat(W);return{formattedValue:q,value:W,floatValue:isNaN(G)?void 0:G}},D=function(q,W,G){q.selectionStart===0&&q.selectionEnd===q.value.length||(Jo(q,W),N.current.setCaretTimeout=setTimeout(function(){q.value===G&&q.selectionStart!==W&&Jo(q,W)},0))},H=function(q,W,G){return cx(q,W,x(q),G)},Z=function(q,W,G){var ne=x(W),te=B8(W,P,q,G,ne,y,w);return te=cx(W,te,ne),te},ae=function(q){var W=q.formattedValue;W===void 0&&(W="");var G=q.input,ne=q.source,te=q.event,re=q.numAsString,he;if(G){var Q=q.inputValue||G.value,Y=Lu(G);G.value=W,he=Z(Q,W,Y),he!==void 0&&D(G,he,W)}W!==P&&j(E(W,re),{event:te,source:ne})};jc(function(){var q=O.current,W=q.formattedValue,G=q.numAsString;(P!==W||A!==G)&&j(E(P,A),{event:void 0,source:li.props})},[P,A]);var X=F.current?Lu(F.current):void 0,J=typeof window<"u"?P8:jc;J(function(){var q=F.current;if(P!==O.current.formattedValue&&q){var W=Z(O.current.formattedValue,P,X);q.value=P,D(q,W,P)}},[P]);var se=function(q,W,G){var ne=W.target,te=B.current?E8(B.current,ne.selectionEnd):gx(P,q),re=Object.assign(Object.assign({},te),{lastValue:P}),he=s(q,re),Q=z(he);if(he=s(Q,void 0),d&&!d(E(Q,he))){var Y=W.target,le=Lu(Y),Ne=Z(q,P,le);return Y.value=P,D(Y,Ne,P),!1}return ae({formattedValue:Q,numAsString:he,inputValue:q,event:W,source:G,input:W.target}),!0},U=function(q,W){W===void 0&&(W=0);var G=q.selectionStart,ne=q.selectionEnd;B.current={selectionStart:G,selectionEnd:ne+W}},me=function(q){var W=q.target,G=W.value,ne=se(G,q,li.event);ne&&p(q),B.current=void 0},pe=function(q){var W=q.target,G=q.key,ne=W.selectionStart,te=W.selectionEnd,re=W.value;re===void 0&&(re="");var he;G==="ArrowLeft"||G==="Backspace"?he=Math.max(ne-1,0):G==="ArrowRight"?he=Math.min(ne+1,re.length):G==="Delete"&&(he=ne);var Q=0;G==="Delete"&&ne===te&&(Q=1);var Y=G==="ArrowLeft"||G==="ArrowRight";if(he===void 0||ne!==te&&!Y){u(q),U(W,Q);return}var le=he;if(Y){var Ne=G==="ArrowLeft"?"left":"right";le=H(re,he,Ne),le!==he&&q.preventDefault()}else G==="Delete"&&!y(re[he])?le=H(re,he,"right"):G==="Backspace"&&!y(re[he])&&(le=H(re,he,"left"));le!==he&&D(W,le,re),u(q),U(W,Q)},ue=function(q){var W=q.target,G=function(){var ne=W.selectionStart,te=W.selectionEnd,re=W.value;if(re===void 0&&(re=""),ne===te){var he=H(re,ne);he!==ne&&D(W,he,re)}};G(),requestAnimationFrame(function(){G()}),f(q),U(W)},de=function(q){q.persist&&q.persist();var W=q.target,G=q.currentTarget;F.current=W,N.current.focusTimeout=setTimeout(function(){var ne=W.selectionStart,te=W.selectionEnd,re=W.value;re===void 0&&(re="");var he=H(re,ne);he!==ne&&!(ne===0&&te===re.length)&&D(W,he,re),h(Object.assign(Object.assign({},q),{currentTarget:G}))},0)},ze=function(q){F.current=null,clearTimeout(N.current.focusTimeout),clearTimeout(N.current.setCaretTimeout),v(q)},Me=$&&M8()?"numeric":void 0,be=Object.assign({inputMode:Me},C,{type:t,value:P,onChange:me,onKeyDown:pe,onMouseUp:ue,onFocus:de,onBlur:ze});if(r==="text")return n?ai.createElement(ai.Fragment,null,n(P,C)||null):ai.createElement("span",Object.assign({},C,{ref:i}),P);if(o){var Fe=o;return ai.createElement(Fe,Object.assign({},be,{ref:i}))}return ai.createElement("input",Object.assign({},be,{ref:i}))}function mx(e,t){var r=t.decimalScale,o=t.fixedDecimalScale,n=t.prefix;n===void 0&&(n="");var i=t.suffix;i===void 0&&(i="");var a=t.allowNegative,s=t.thousandsGroupStyle;if(s===void 0&&(s="thousand"),e===""||e==="-")return e;var l=Lc(t),c=l.thousandSeparator,m=l.decimalSeparator,d=r!==0&&e.indexOf(".")!==-1||r&&o,p=$u(e,a),u=p.beforeDecimal,f=p.afterDecimal,h=p.addNegation;return r!==void 0&&(f=hx(f,r,!!o)),c&&(u=N8(u,c,s)),n&&(u=n+u),i&&(f=f+i),h&&(u="-"+u),e=u+(d&&m||"")+f,e}function Lc(e){var t=e.decimalSeparator;t===void 0&&(t=".");var r=e.thousandSeparator,o=e.allowedDecimalSeparators;return r===!0&&(r=","),o||(o=[t,"."]),{decimalSeparator:t,thousandSeparator:r,allowedDecimalSeparators:o}}function $8(e,t){e===void 0&&(e="");var r=new RegExp("(-)"),o=new RegExp("(-)(.)*(-)"),n=r.test(e),i=o.test(e);return e=e.replace(/-/g,""),n&&!i&&t&&(e="-"+e),e}function H8(e,t){return new RegExp("(^-)|[0-9]|"+fx(e),t?"g":void 0)}function W8(e,t,r){return e===""?!0:!t?.match(/\d/)&&!r?.match(/\d/)&&typeof e=="string"&&!isNaN(Number(e))}function G8(e,t,r){var o;t===void 0&&(t=D8(e));var n=r.allowNegative,i=r.prefix;i===void 0&&(i="");var a=r.suffix;a===void 0&&(a="");var s=r.decimalScale,l=t.from,c=t.to,m=c.start,d=c.end,p=Lc(r),u=p.allowedDecimalSeparators,f=p.decimalSeparator,h=e[d]===f;if(ps(e)&&(e===i||e===a)&&t.lastValue==="")return e;if(d-m===1&&u.indexOf(e[m])!==-1){var v=s===0?"":f;e=e.substring(0,m)+v+e.substring(m+1,e.length)}var b=function(F,N,z){var E=!1,D=!1;i.startsWith("-")?E=!1:F.startsWith("--")?(E=!1,D=!0):a.startsWith("-")&&F.length===a.length?E=!1:F[0]==="-"&&(E=!0);var H=E?1:0;return D&&(H=2),H&&(F=F.substring(H),N-=H,z-=H),{value:F,start:N,end:z,hasNegation:E}},x=b(e,m,d),y=x.hasNegation;o=x,e=o.value,m=o.start,d=o.end;var w=b(t.lastValue,l.start,l.end),C=w.start,k=w.end,R=w.value,P=e.substring(m,d);e.length&&R.length&&(C>R.length-a.length||k<i.length)&&!(P&&a.startsWith(P))&&(e=R);var A=0;e.startsWith(i)?A+=i.length:m<i.length&&(A=m),e=e.substring(A),d-=A;var M=e.length,B=e.length-a.length;e.endsWith(a)?M=B:(d>B||d>e.length-a.length)&&(M=d),e=e.substring(0,M),e=$8(y?"-"+e:e,n),e=(e.match(H8(f,!0))||[]).join("");var O=e.indexOf(f);e=e.replace(new RegExp(fx(f),"g"),function(F,N){return N===O?".":""});var j=$u(e,n),L=j.beforeDecimal,$=j.afterDecimal,V=j.addNegation;return c.end-c.start<l.end-l.start&&L===""&&h&&!parseFloat($)&&(e=V?"-":""),e}function K8(e,t){var r=t.prefix;r===void 0&&(r="");var o=t.suffix;o===void 0&&(o="");var n=Array.from({length:e.length+1}).map(function(){return!0}),i=e[0]==="-";n.fill(!1,0,Math.min(r.length+(i?1:0),e.length));var a=e.length;return n.fill(!1,a-o.length+1,a+1),n}function U8(e){var t=Lc(e),r=t.thousandSeparator,o=t.decimalSeparator,n=e.prefix;n===void 0&&(n="");var i=e.allowNegative;if(i===void 0&&(i=!0),r===o)throw new Error(`
        Decimal separator can't be same as thousand separator.
        thousandSeparator: `+r+` (thousandSeparator = {true} is same as thousandSeparator = ",")
        decimalSeparator: `+o+` (default value for decimalSeparator is .)
     `);return n.startsWith("-")&&i&&(console.error(`
      Prefix can't start with '-' when allowNegative is true.
      prefix: `+n+`
      allowNegative: `+i+`
    `),i=!1),Object.assign(Object.assign({},e),{allowNegative:i})}function q8(e){e=U8(e);var t=e.decimalSeparator,r=e.allowedDecimalSeparators,o=e.thousandsGroupStyle,n=e.suffix,i=e.allowNegative,a=e.allowLeadingZeros,s=e.onKeyDown;s===void 0&&(s=ho);var l=e.onBlur;l===void 0&&(l=ho);var c=e.thousandSeparator,m=e.decimalScale,d=e.fixedDecimalScale,p=e.prefix;p===void 0&&(p="");var u=e.defaultValue,f=e.value,h=e.valueIsNumericString,v=e.onValueChange,b=px(e,["decimalSeparator","allowedDecimalSeparators","thousandsGroupStyle","suffix","allowNegative","allowLeadingZeros","onKeyDown","onBlur","thousandSeparator","decimalScale","fixedDecimalScale","prefix","defaultValue","value","valueIsNumericString","onValueChange"]),x=Lc(e),y=x.decimalSeparator,w=x.allowedDecimalSeparators,C=function(z){return mx(z,e)},k=function(z,E){return G8(z,E,e)},R=vo(f)?u:f,P=h??W8(R,p,n);vo(f)?vo(u)||(P=P||typeof u=="number"):P=P||typeof f=="number";var A=function(z){return ux(z)?z:(typeof z=="number"&&(z=vx(z)),P&&typeof m=="number"?lx(z,m,!!d):z)},M=bx(A(f),A(u),!!P,C,k,v),B=M[0],O=B.numAsString,j=B.formattedValue,L=M[1],$=function(z){var E=z.target,D=z.key,H=E.selectionStart,Z=E.selectionEnd,ae=E.value;if(ae===void 0&&(ae=""),(D==="Backspace"||D==="Delete")&&Z<p.length&&ae!=="-"){z.preventDefault();return}if(H!==Z){s(z);return}D==="Backspace"&&ae[0]==="-"&&H===p.length+1&&i&&Jo(E,1),m&&d&&(D==="Backspace"&&ae[H-1]===y?(Jo(E,H-1),z.preventDefault()):D==="Delete"&&ae[H]===y&&z.preventDefault()),w?.includes(D)&&ae[H]===y&&Jo(E,H+1);var X=c===!0?",":c;D==="Backspace"&&ae[H-1]===X&&Jo(E,H-1),D==="Delete"&&ae[H]===X&&Jo(E,H+1),s(z)},V=function(z){var E=O;if(E.match(/\d/g)||(E=""),a||(E=I8(E)),d&&m&&(E=lx(E,m,d)),E!==O){var D=mx(E,e);L({formattedValue:D,value:E,floatValue:parseFloat(E)},{event:z,source:li.event})}l(z)},F=function(z){return z===y?!0:ps(z)},N=function(z){var E=z.currentValue,D=z.lastValue,H=z.formattedValue,Z=z.currentValueIndex,ae=z.formattedValueIndex,X=E[Z],J=H[ae],se=gx(D,E),U=se.to,me=function(pe){return k(pe).indexOf(".")+p.length};return f===0&&d&&m&&E[U.start]===y&&me(E)<Z&&me(H)>ae?!1:Z>=U.start&&Z<U.end&&w&&w.includes(X)&&J===y?!0:X===J};return Object.assign(Object.assign({},b),{value:j,valueIsNumericString:!1,isValidInputCharacter:F,isCharacterSame:N,onValueChange:L,format:C,removeFormatting:k,getCaretBoundary:function(z){return K8(z,e)},onKeyDown:$,onBlur:V})}function $c(e){var t=q8(e);return ai.createElement(L8,Object.assign({},t))}import"react";import"@mantine/hooks";var X8={};function Hu(e){let t=g("NumberFormatter",X8,e),{value:r,defaultValue:o,...n}=t;return r===void 0?null:Y8($c,{displayType:"text",value:r,...n})}var Z8=e=>e;Hu.extend=Z8;Hu.displayName="@mantine/core/NumberFormatter";import{jsxs as J8,jsx as us}from"react/jsx-runtime";import{useRef as fs}from"react";import{useUncontrolled as Q8,clamp as Wc,assignRef as e9,useMergedRef as t9}from"@mantine/hooks";import{jsx as yx}from"react/jsx-runtime";function Wu({direction:e,style:t,...r}){return yx("svg",{style:{width:"var(--ni-chevron-size)",height:"var(--ni-chevron-size)",transform:e==="up"?"rotate(180deg)":void 0,...t},viewBox:"0 0 15 15",fill:"none",xmlns:"http://www.w3.org/2000/svg",...r,children:yx("path",{d:"M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z",fill:"currentColor",fillRule:"evenodd",clipRule:"evenodd"})})}var Hc={root:"m_e2f5cd4e",controls:"m_95e17d22",control:"m_80b4b171"};var r9=/^(0\.0*|-0(\.0*)?)$/,o9=/^-?0\d+(\.\d+)?\.?$/;function Ku(e){return typeof e=="string"&&e!==""&&!Number.isNaN(Number(e))}function Gu(e){return typeof e=="number"?e<Number.MAX_SAFE_INTEGER:e===""||Ku(e)&&Number(e)<Number.MAX_SAFE_INTEGER}function n9(e){return e.toString().replace(".","").length}function i9(e,t){return(typeof e=="number"?e<Number.MAX_SAFE_INTEGER:!Number.isNaN(Number(e)))&&!Number.isNaN(e)&&n9(t)<14&&t!==""}function xx(e,t,r){if(e===void 0)return!0;let o=t===void 0||e>=t,n=r===void 0||e<=r;return o&&n}var a9={step:1,clampBehavior:"blur",allowDecimal:!0,allowNegative:!0,withKeyboardEvents:!0,allowLeadingZeros:!0,trimLeadingZeroesOnBlur:!0,startValue:0},s9=(e,{size:t})=>({controls:{"--ni-chevron-size":K(t,"ni-chevron-size")}});function l9(e,t,r){let o=e.toString().replace(/^0+/,""),n=parseFloat(o);return Number.isNaN(n)?o:n>Number.MAX_SAFE_INTEGER?t!==void 0?String(t):o:Wc(n,r,t)}var Uu=_((e,t)=>{let r=g("NumberInput",a9,e),{className:o,classNames:n,styles:i,unstyled:a,vars:s,onChange:l,onValueChange:c,value:m,defaultValue:d,max:p,min:u,step:f,hideControls:h,rightSection:v,isAllowed:b,clampBehavior:x,onBlur:y,allowDecimal:w,decimalScale:C,onKeyDown:k,onKeyDownCapture:R,handlersRef:P,startValue:A,disabled:M,rightSectionPointerEvents:B,allowNegative:O,readOnly:j,size:L,rightSectionWidth:$,stepHoldInterval:V,stepHoldDelay:F,allowLeadingZeros:N,withKeyboardEvents:z,trimLeadingZeroesOnBlur:E,...D}=r,H=I({name:"NumberInput",classes:Hc,props:r,classNames:n,styles:i,unstyled:a,vars:s,varsResolver:s9}),{resolvedClassNames:Z,resolvedStyles:ae}=Oe({classNames:n,styles:i,props:r}),[X,J]=Q8({value:m,defaultValue:d,finalValue:"",onChange:l}),se=F!==void 0&&V!==void 0,U=fs(null),me=fs(null),pe=fs(0),ue=(Q,Y)=>{Y.source==="event"&&J(i9(Q.floatValue,Q.value)&&!r9.test(Q.value)&&!(N&&o9.test(Q.value))?Q.floatValue:Q.value),c?.(Q,Y)},de=Q=>{let Y=String(Q).match(/(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/);return Y?Math.max(0,(Y[1]?Y[1].length:0)-(Y[2]?+Y[2]:0)):0},ze=Q=>{U.current&&typeof Q<"u"&&U.current.setSelectionRange(Q,Q)},Me=fs(oo);Me.current=()=>{if(!Gu(X))return;let Q,Y=de(X),le=de(f),Ne=Math.max(Y,le),fe=10**Ne;if(!Ku(X)&&(typeof X!="number"||Number.isNaN(X)))Q=Wc(A,u,p);else if(p!==void 0){let Be=(Math.round(Number(X)*fe)+Math.round(f*fe))/fe;Q=Be<=p?Be:p}else Q=(Math.round(Number(X)*fe)+Math.round(f*fe))/fe;let _e=Q.toFixed(Ne);J(parseFloat(_e)),c?.({floatValue:parseFloat(_e),formattedValue:_e,value:_e},{source:"increment"}),setTimeout(()=>ze(U.current?.value.length),0)};let be=fs(oo);be.current=()=>{if(!Gu(X))return;let Q,Y=u!==void 0?u:O?Number.MIN_SAFE_INTEGER:0,le=de(X),Ne=de(f),fe=Math.max(le,Ne),_e=10**fe;if(!Ku(X)&&typeof X!="number"||Number.isNaN(X))Q=Wc(A,Y,p);else{let st=(Math.round(Number(X)*_e)-Math.round(f*_e))/_e;Q=Y!==void 0&&st<Y?Y:st}let Be=Q.toFixed(fe);J(parseFloat(Be)),c?.({floatValue:parseFloat(Be),formattedValue:Be,value:Be},{source:"decrement"}),setTimeout(()=>ze(U.current?.value.length),0)};let Fe=Q=>{k?.(Q),!(j||!z)&&(Q.key==="ArrowUp"&&(Q.preventDefault(),Me.current()),Q.key==="ArrowDown"&&(Q.preventDefault(),be.current()))},q=Q=>{if(R?.(Q),Q.key==="Backspace"){let Y=U.current;Y.selectionStart===0&&Y.selectionStart===Y.selectionEnd&&(Q.preventDefault(),window.setTimeout(()=>ze(0),0))}},W=Q=>{let Y=X;x==="blur"&&typeof Y=="number"&&(Y=Wc(Y,u,p)),E&&typeof Y=="string"&&de(Y)<15&&(Y=l9(Y,p,u)),X!==Y&&J(Y),y?.(Q)};e9(P,{increment:Me.current,decrement:be.current});let G=Q=>{Q?Me.current():be.current(),pe.current+=1},ne=Q=>{if(G(Q),se){let Y=typeof V=="number"?V:V(pe.current);me.current=window.setTimeout(()=>ne(Q),Y)}},te=(Q,Y)=>{Q.preventDefault(),U.current?.focus(),G(Y),se&&(me.current=window.setTimeout(()=>ne(Y),F))},re=()=>{me.current&&window.clearTimeout(me.current),me.current=null,pe.current=0},he=J8("div",{...H("controls"),children:[us(Ie,{...H("control"),tabIndex:-1,"aria-hidden":!0,disabled:M||typeof X=="number"&&p!==void 0&&X>=p,mod:{direction:"up"},onMouseDown:Q=>Q.preventDefault(),onPointerDown:Q=>{te(Q,!0)},onPointerUp:re,onPointerLeave:re,children:us(Wu,{direction:"up"})}),us(Ie,{...H("control"),tabIndex:-1,"aria-hidden":!0,disabled:M||typeof X=="number"&&u!==void 0&&X<=u,mod:{direction:"down"},onMouseDown:Q=>Q.preventDefault(),onPointerDown:Q=>{te(Q,!1)},onPointerUp:re,onPointerLeave:re,children:us(Wu,{direction:"down"})})]});return us(Re,{component:$c,allowNegative:O,className:Se(Hc.root,o),size:L,...D,readOnly:j,disabled:M,value:X,getInputRef:t9(t,U),onValueChange:ue,rightSection:h||j||!Gu(X)?v:v||he,classNames:Z,styles:ae,unstyled:a,__staticSelector:"NumberInput",decimalScale:w?C:0,onKeyDown:Fe,onKeyDownCapture:q,rightSectionPointerEvents:B??(M?"none":void 0),rightSectionWidth:$??`var(--ni-right-section-width-${L||"sm"})`,allowLeadingZeros:N,onBlur:W,isAllowed:Q=>x==="strict"?b?b(Q)&&xx(Q.floatValue,u,p):xx(Q.floatValue,u,p):b?b(Q):!0})});Uu.classes={...Re.classes,...Hc};Uu.displayName="@mantine/core/NumberInput";import{jsx as mi,jsxs as g9}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as c9}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[wx,go]=ye("Pagination.Root component was not found in tree");var Wr={root:"m_4addd315",control:"m_326d024a",dots:"m_4ad7767d"};var m9={withPadding:!0},Gr=_((e,t)=>{let r=g("PaginationControl",m9,e),{classNames:o,className:n,style:i,styles:a,vars:s,active:l,disabled:c,withPadding:m,mod:d,...p}=r,u=go(),f=c||u.disabled;return c9(Ie,{ref:t,disabled:f,mod:[{active:l,disabled:f,"with-padding":m},d],...u.getStyles("control",{className:n,style:i,classNames:o,styles:a,active:!f}),...p})});Gr.classes=Wr;Gr.displayName="@mantine/core/PaginationControl";import{jsx as Rx}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as Qo}from"react/jsx-runtime";function hs({style:e,children:t,path:r,...o}){return Qo("svg",{viewBox:"0 0 16 16",xmlns:"http://www.w3.org/2000/svg",style:{width:"calc(var(--pagination-control-size) / 1.8)",height:"calc(var(--pagination-control-size) / 1.8)",...e},...o,children:Qo("path",{d:r,fill:"currentColor"})})}var _x=e=>Qo(hs,{...e,path:"M8.781 8l-3.3-3.3.943-.943L10.667 8l-4.243 4.243-.943-.943 3.3-3.3z"}),Sx=e=>Qo(hs,{...e,path:"M7.219 8l3.3 3.3-.943.943L5.333 8l4.243-4.243.943.943-3.3 3.3z"}),Cx=e=>Qo(hs,{...e,path:"M6.85355 3.85355C7.04882 3.65829 7.04882 3.34171 6.85355 3.14645C6.65829 2.95118 6.34171 2.95118 6.14645 3.14645L2.14645 7.14645C1.95118 7.34171 1.95118 7.65829 2.14645 7.85355L6.14645 11.8536C6.34171 12.0488 6.65829 12.0488 6.85355 11.8536C7.04882 11.6583 7.04882 11.3417 6.85355 11.1464L3.20711 7.5L6.85355 3.85355ZM12.8536 3.85355C13.0488 3.65829 13.0488 3.34171 12.8536 3.14645C12.6583 2.95118 12.3417 2.95118 12.1464 3.14645L8.14645 7.14645C7.95118 7.34171 7.95118 7.65829 8.14645 7.85355L12.1464 11.8536C12.3417 12.0488 12.6583 12.0488 12.8536 11.8536C13.0488 11.6583 13.0488 11.3417 12.8536 11.1464L9.20711 7.5L12.8536 3.85355Z"}),kx=e=>Qo(hs,{...e,path:"M2.14645 11.1464C1.95118 11.3417 1.95118 11.6583 2.14645 11.8536C2.34171 12.0488 2.65829 12.0488 2.85355 11.8536L6.85355 7.85355C7.04882 7.65829 7.04882 7.34171 6.85355 7.14645L2.85355 3.14645C2.65829 2.95118 2.34171 2.95118 2.14645 3.14645C1.95118 3.34171 1.95118 3.65829 2.14645 3.85355L5.79289 7.5L2.14645 11.1464ZM8.14645 11.1464C7.95118 11.3417 7.95118 11.6583 8.14645 11.8536C8.34171 12.0488 8.65829 12.0488 8.85355 11.8536L12.8536 7.85355C13.0488 7.65829 13.0488 7.34171 12.8536 7.14645L8.85355 3.14645C8.65829 2.95118 8.34171 2.95118 8.14645 3.14645C7.95118 3.34171 7.95118 3.65829 8.14645 3.85355L11.7929 7.5L8.14645 11.1464Z"}),Px=e=>Qo(hs,{...e,path:"M2 8c0-.733.6-1.333 1.333-1.333.734 0 1.334.6 1.334 1.333s-.6 1.333-1.334 1.333C2.6 9.333 2 8.733 2 8zm9.333 0c0-.733.6-1.333 1.334-1.333C13.4 6.667 14 7.267 14 8s-.6 1.333-1.333 1.333c-.734 0-1.334-.6-1.334-1.333zM6.667 8c0-.733.6-1.333 1.333-1.333s1.333.6 1.333 1.333S8.733 9.333 8 9.333 6.667 8.733 6.667 8z"});var d9={icon:Px},en=_((e,t)=>{let r=g("PaginationDots",d9,e),{classNames:o,className:n,style:i,styles:a,vars:s,icon:l,...c}=r,m=go(),d=l;return Rx(S,{ref:t,...m.getStyles("dots",{className:n,style:i,styles:a,classNames:o}),...c,children:Rx(d,{style:{width:"calc(var(--pagination-control-size) / 1.8)",height:"calc(var(--pagination-control-size) / 1.8)"}})})});en.classes=Wr;en.displayName="@mantine/core/PaginationDots";import{jsx as zx}from"react/jsx-runtime";import{forwardRef as p9}from"react";import"@mantine/hooks";function Gc({icon:e,name:t,action:r,type:o}){let n={icon:e},i=p9((a,s)=>{let{icon:l,...c}=g(t,n,a),m=l,d=go(),p=o==="next"?d.active===d.total:d.active===1;return zx(Gr,{disabled:d.disabled||p,ref:s,onClick:d[r],withPadding:!1,...c,children:zx(m,{className:"mantine-rotate-rtl",style:{width:"calc(var(--pagination-control-size) / 1.8)",height:"calc(var(--pagination-control-size) / 1.8)"}})})});return i.displayName=`@mantine/core/${t}`,i}var Kc=Gc({icon:_x,name:"PaginationNext",action:"onNext",type:"next"}),Uc=Gc({icon:Sx,name:"PaginationPrevious",action:"onPrevious",type:"previous"}),qc=Gc({icon:Cx,name:"PaginationFirst",action:"onFirst",type:"previous"}),Yc=Gc({icon:kx,name:"PaginationLast",action:"onLast",type:"next"});import{jsx as qu,Fragment as u9}from"react/jsx-runtime";function vs({dotsIcon:e}){let t=go(),r=t.range.map((o,n)=>o==="dots"?qu(en,{icon:e},n):qu(Gr,{active:o===t.active,"aria-current":o===t.active?"page":void 0,onClick:()=>t.onChange(o),disabled:t.disabled,...t.getItemProps?.(o),children:t.getItemProps?.(o)?.children??o},n));return qu(u9,{children:r})}vs.displayName="@mantine/core/PaginationItems";import{jsx as Tx}from"react/jsx-runtime";import{usePagination as f9}from"@mantine/hooks";import"react";var h9={siblings:1,boundaries:1},v9=(e,{size:t,radius:r,color:o,autoContrast:n})=>({root:{"--pagination-control-radius":r===void 0?void 0:ee(r),"--pagination-control-size":K(t,"pagination-control-size"),"--pagination-control-fz":ke(t),"--pagination-active-bg":o?ie(o,e):void 0,"--pagination-active-color":Je(n,e)?We({color:o,theme:e,autoContrast:n}):void 0}}),ci=_((e,t)=>{let r=g("PaginationRoot",h9,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,total:c,value:m,defaultValue:d,onChange:p,disabled:u,siblings:f,boundaries:h,color:v,radius:b,onNextPage:x,onPreviousPage:y,onFirstPage:w,onLastPage:C,getItemProps:k,autoContrast:R,...P}=r,A=I({name:"Pagination",classes:Wr,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:v9}),{range:M,setPage:B,next:O,previous:j,active:L,first:$,last:V}=f9({page:m,initialPage:d,onChange:p,total:c,siblings:f,boundaries:h}),F=je(x,O),N=je(y,j),z=je(w,$),E=je(C,V);return Tx(wx,{value:{total:c,range:M,active:L,disabled:u,getItemProps:k,onChange:B,onNext:F,onPrevious:N,onFirst:z,onLast:E,getStyles:A},children:Tx(S,{ref:t,...A("root"),...P})})});ci.classes=Wr;ci.displayName="@mantine/core/PaginationRoot";var b9={withControls:!0,withPages:!0,siblings:1,boundaries:1,gap:8},Qt=_((e,t)=>{let r=g("Pagination",b9,e),{withEdges:o,withControls:n,getControlProps:i,nextIcon:a,previousIcon:s,lastIcon:l,firstIcon:c,dotsIcon:m,total:d,gap:p,hideWithOnePage:u,withPages:f,...h}=r;return d<=0||u&&d===1?null:mi(ci,{ref:t,total:d,...h,children:g9(Lo,{gap:p,children:[o&&mi(qc,{icon:c,...i?.("first")}),n&&mi(Uc,{icon:s,...i?.("previous")}),f&&mi(vs,{dotsIcon:m}),n&&mi(Kc,{icon:a,...i?.("next")}),o&&mi(Yc,{icon:l,...i?.("last")})]})})});Qt.classes=Wr;Qt.displayName="@mantine/core/Pagination";Qt.Root=ci;Qt.Control=Gr;Qt.Dots=en;Qt.First=qc;Qt.Last=Yc;Qt.Next=Kc;Qt.Previous=Uc;Qt.Items=vs;import{jsx as gs}from"react/jsx-runtime";import{useId as y9,useUncontrolled as x9}from"@mantine/hooks";import"react";import{jsx as Nx}from"react/jsx-runtime";var Ix=({reveal:e})=>Nx("svg",{viewBox:"0 0 15 15",fill:"none",xmlns:"http://www.w3.org/2000/svg",style:{width:"var(--psi-icon-size)",height:"var(--psi-icon-size)"},children:Nx("path",{d:e?"M13.3536 2.35355C13.5488 2.15829 13.5488 1.84171 13.3536 1.64645C13.1583 1.45118 12.8417 1.45118 12.6464 1.64645L10.6828 3.61012C9.70652 3.21671 8.63759 3 7.5 3C4.30786 3 1.65639 4.70638 0.0760002 7.23501C-0.0253338 7.39715 -0.0253334 7.60288 0.0760014 7.76501C0.902945 9.08812 2.02314 10.1861 3.36061 10.9323L1.64645 12.6464C1.45118 12.8417 1.45118 13.1583 1.64645 13.3536C1.84171 13.5488 2.15829 13.5488 2.35355 13.3536L4.31723 11.3899C5.29348 11.7833 6.36241 12 7.5 12C10.6921 12 13.3436 10.2936 14.924 7.76501C15.0253 7.60288 15.0253 7.39715 14.924 7.23501C14.0971 5.9119 12.9769 4.81391 11.6394 4.06771L13.3536 2.35355ZM9.90428 4.38861C9.15332 4.1361 8.34759 4 7.5 4C4.80285 4 2.52952 5.37816 1.09622 7.50001C1.87284 8.6497 2.89609 9.58106 4.09974 10.1931L9.90428 4.38861ZM5.09572 10.6114L10.9003 4.80685C12.1039 5.41894 13.1272 6.35031 13.9038 7.50001C12.4705 9.62183 10.1971 11 7.5 11C6.65241 11 5.84668 10.8639 5.09572 10.6114Z":"M7.5 11C4.80285 11 2.52952 9.62184 1.09622 7.50001C2.52952 5.37816 4.80285 4 7.5 4C10.1971 4 12.4705 5.37816 13.9038 7.50001C12.4705 9.62183 10.1971 11 7.5 11ZM7.5 3C4.30786 3 1.65639 4.70638 0.0760002 7.23501C-0.0253338 7.39715 -0.0253334 7.60288 0.0760014 7.76501C1.65639 10.2936 4.30786 12 7.5 12C10.6921 12 13.3436 10.2936 14.924 7.76501C15.0253 7.60288 15.0253 7.39715 14.924 7.23501C13.3436 4.70638 10.6921 3 7.5 3ZM7.5 9.5C8.60457 9.5 9.5 8.60457 9.5 7.5C9.5 6.39543 8.60457 5.5 7.5 5.5C6.39543 5.5 5.5 6.39543 5.5 7.5C5.5 8.60457 6.39543 9.5 7.5 9.5Z",fill:"currentColor",fillRule:"evenodd",clipRule:"evenodd"})});var Xc={root:"m_f61ca620",input:"m_ccf8da4c",innerInput:"m_f2d85dd2",visibilityToggle:"m_b1072d44"};var w9={visibilityToggleIcon:Ix},_9=(e,{size:t})=>({root:{"--psi-icon-size":K(t,"psi-icon-size"),"--psi-button-size":K(t,"psi-button-size")}}),Yu=_((e,t)=>{let r=g("PasswordInput",w9,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,required:c,error:m,leftSection:d,disabled:p,id:u,variant:f,inputContainer:h,description:v,label:b,size:x,errorProps:y,descriptionProps:w,labelProps:C,withAsterisk:k,inputWrapperOrder:R,wrapperProps:P,radius:A,rightSection:M,rightSectionWidth:B,rightSectionPointerEvents:O,leftSectionWidth:j,visible:L,defaultVisible:$,onVisibilityChange:V,visibilityToggleIcon:F,visibilityToggleButtonProps:N,rightSectionProps:z,leftSectionProps:E,leftSectionPointerEvents:D,withErrorStyles:H,mod:Z,...ae}=r,X=y9(u),[J,se]=x9({value:L,defaultValue:$,finalValue:!1,onChange:V}),U=()=>se(!J),me=I({name:"PasswordInput",classes:Xc,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:_9}),{resolvedClassNames:pe,resolvedStyles:ue}=Oe({classNames:o,styles:a,props:r}),{styleProps:de,rest:ze}=Qe(ae),Me=F,be=y?.id||`${X}-error`,Fe=w?.id||`${X}-description`,G=`${!!m&&typeof m!="boolean"?be:""} ${!!v?Fe:""}`,ne=G.trim().length>0?G.trim():void 0,te=gs(Dr,{...me("visibilityToggle"),disabled:p,radius:A,"aria-hidden":!N,tabIndex:-1,...N,variant:N?.variant??"subtle",color:"gray",unstyled:s,onTouchEnd:re=>{re.preventDefault(),N?.onTouchEnd?.(re),U()},onMouseDown:re=>{re.preventDefault(),N?.onMouseDown?.(re),U()},onKeyDown:re=>{N?.onKeyDown?.(re),re.key===" "&&(re.preventDefault(),U())},children:gs(Me,{reveal:J})});return gs(Pe.Wrapper,{required:c,id:X,label:b,error:m,description:v,size:x,classNames:pe,styles:ue,__staticSelector:"PasswordInput",unstyled:s,withAsterisk:k,inputWrapperOrder:R,inputContainer:h,variant:f,labelProps:{...C,htmlFor:X},descriptionProps:{...w,id:Fe},errorProps:{...y,id:be},mod:Z,...me("root"),...de,...P,children:gs(Pe,{component:"div",error:m,leftSection:d,size:x,classNames:{...pe,input:Se(Xc.input,pe.input)},styles:ue,radius:A,disabled:p,__staticSelector:"PasswordInput",rightSectionWidth:B,rightSection:M??te,variant:f,unstyled:s,leftSectionWidth:j,rightSectionPointerEvents:O||"all",rightSectionProps:z,leftSectionProps:E,leftSectionPointerEvents:D,withAria:!1,withErrorStyles:H,children:gs("input",{required:c,"data-invalid":!!m||void 0,"data-with-left-section":!!d||void 0,...me("innerInput"),disabled:p,id:X,ref:t,...ze,"aria-describedby":ne,autoComplete:ze.autoComplete||"off",type:J?"text":"password"})})})});Yu.classes={...Re.classes,...Xc};Yu.displayName="@mantine/core/PasswordInput";import{jsxs as S9,Fragment as C9,jsx as Ex}from"react/jsx-runtime";import{useState as k9,useRef as P9,useEffect as Zc,createElement as R9}from"react";import{useId as z9,useUncontrolled as T9,assignRef as N9}from"@mantine/hooks";function tn(e,t){if(e<1)return[];let r=new Array(e).fill("");if(t){let o=t.trim().split("");for(let n=0;n<Math.min(e,o.length);n+=1)r[n]=o[n]===" "?"":o[n]}return r}var Xu={root:"m_f1cb205a",pinInput:"m_cb288ead"};var Ax={number:/^[0-9]+$/,alphanumeric:/^[a-zA-Z0-9]+$/i},Mx={gap:"sm",length:4,manageFocus:!0,oneTimeCode:!0,placeholder:"\u25CB",type:"alphanumeric",ariaLabel:"PinInput"},I9=(e,{size:t})=>({root:{"--pin-input-size":K(t??Mx.size,"pin-input-size")}}),Zu=_((e,t)=>{let{name:r,form:o,className:n,value:i,defaultValue:a,variant:s,gap:l,style:c,size:m,classNames:d,styles:p,unstyled:u,length:f,onChange:h,onComplete:v,manageFocus:b,autoFocus:x,error:y,radius:w,disabled:C,oneTimeCode:k,placeholder:R,type:P,mask:A,readOnly:M,inputType:B,inputMode:O,ariaLabel:j,vars:L,id:$,hiddenInputProps:V,rootRef:F,getInputProps:N,...z}=g("PinInput",Mx,e),E=z9($),D=I({name:"PinInput",classes:Xu,props:e,className:n,style:c,classNames:d,styles:p,unstyled:u,vars:L,varsResolver:I9}),{resolvedClassNames:H,resolvedStyles:Z}=Oe({classNames:d,styles:p,props:e}),[ae,X]=k9(-1),[J,se]=T9({value:i?tn(f??0,i):void 0,defaultValue:a?.split("").slice(0,f??0),finalValue:tn(f??0,""),onChange:typeof h=="function"?W=>{h(W.join("").trim())}:void 0}),U=J.join("").trim(),me=P9([]),pe=W=>(P instanceof RegExp?P:P&&P in Ax?Ax[P]:null)?.test(W),ue=(W,G,ne)=>{if(!b){ne?.preventDefault();return}if(W==="next"){let te=G+1;te<(f??0)&&(ne?.preventDefault(),me.current[te].focus())}if(W==="prev"){let te=G-1;te>-1&&(ne?.preventDefault(),me.current[te].focus())}},de=(W,G)=>{let ne=[...J];ne[G]=W,se(ne)},ze=(W,G)=>{let ne=W.target.value,te=ne.length===2?ne.split("")[ne.length-1]:ne,re=pe(te);te.length<2?re?(de(te,G),ue("next",G)):de("",G):re&&se(tn(f??0,ne))},Me=(W,G)=>{let{ctrlKey:ne,metaKey:te,key:re,shiftKey:he,target:Q}=W,Y=Q.value;O==="numeric"&&(re==="Backspace"||re==="Tab"||re==="Control"||re==="Delete"||ne&&re==="v"||te&&re==="v"||!Number.isNaN(Number(re))||W.preventDefault()),re==="ArrowLeft"||he&&re==="Tab"?ue("prev",G,W):re==="ArrowRight"||re==="Tab"||re===" "?ue("next",G,W):re==="Delete"?de("",G):re==="Backspace"?G!==0&&(de("",G),f===G+1?W.target.value===""&&ue("prev",G,W):ue("prev",G,W)):Y.length>0&&re===J[G]&&ue("next",G,W)},be=(W,G)=>{W.target.select(),X(G)},Fe=()=>{X(-1)},q=W=>{W.preventDefault();let G=W.clipboardData.getData("text/plain").replace(/[\n\r\s]+/g,"");if(pe(G.trim())){let te=tn(f??0,G);se(te),ue("next",te.length-2)}};return Zc(()=>{U.length===f&&v?.(U)},[f,U]),Zc(()=>{f!==J.length&&se(tn(f??0,J.join("")))},[f,J]),Zc(()=>{i===""&&se(tn(f??0,i))},[i]),Zc(()=>{C&&X(-1)},[C]),S9(C9,{children:[Ex(Lo,{...z,...D("root"),ref:F,role:"group",id:E,gap:l,unstyled:u,wrap:"nowrap",variant:s,__size:m,dir:"ltr",children:J.map((W,G)=>R9(Pe,{component:"input",...D("pinInput",{style:{"--input-padding":"0","--input-text-align":"center"}}),classNames:H,styles:Z,size:m,__staticSelector:"PinInput",id:`${E}-${G+1}`,key:`${E}-${G}`,inputMode:O||(P==="number"?"numeric":"text"),onChange:ne=>ze(ne,G),onKeyDown:ne=>Me(ne,G),onFocus:ne=>be(ne,G),onBlur:Fe,onPaste:q,type:B||(A?"password":P==="number"?"tel":"text"),radius:w,error:y,variant:s,disabled:C,ref:ne=>{G===0&&N9(t,ne),me.current[G]=ne},autoComplete:k?"one-time-code":"off",placeholder:ae===G?"":R,value:W,autoFocus:x&&G===0,unstyled:u,"aria-label":j,readOnly:M,...N?.(G)}))}),Ex("input",{type:"hidden",name:r,form:o,value:U,...V})]})});Zu.classes={...Xu,...Re.classes};Zu.displayName="@mantine/core/PinInput";import{jsx as Bx}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as E9}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Dx,Jc]=ye("Progress.Root component was not found in tree");var Kr={root:"m_db6d6462",section:"m_2242eb65","stripes-animation":"m_81a374bd",label:"m_91e40b74"};var A9={},bs=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,...s}=g("ProgressLabel",A9,e),l=Jc();return E9(S,{ref:t,...l.getStyles("label",{className:o,style:n,classNames:r,styles:i}),...s})});bs.classes=Kr;bs.displayName="@mantine/core/ProgressLabel";import{jsx as Ox}from"react/jsx-runtime";import"react";import"@mantine/hooks";var M9={},D9=(e,{size:t,radius:r,transitionDuration:o})=>({root:{"--progress-size":K(t,"progress-size"),"--progress-radius":r===void 0?void 0:ee(r),"--progress-transition-duration":typeof o=="number"?`${o}ms`:void 0}}),di=_((e,t)=>{let r=g("ProgressRoot",M9,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,autoContrast:c,transitionDuration:m,...d}=r,p=I({name:"Progress",classes:Kr,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:D9});return Ox(Dx,{value:{getStyles:p,autoContrast:c},children:Ox(S,{ref:t,...p("root"),...d})})});di.classes=Kr;di.displayName="@mantine/core/ProgressRoot";import{jsx as O9}from"react/jsx-runtime";import"react";import"@mantine/hooks";var B9={withAria:!0},pi=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,value:s,withAria:l,color:c,striped:m,animated:d,mod:p,...u}=g("ProgressSection",B9,e),f=Jc(),h=ve(),v=l?{role:"progressbar","aria-valuemax":100,"aria-valuemin":0,"aria-valuenow":s,"aria-valuetext":`${s}%`}:{};return O9(S,{ref:t,...f.getStyles("section",{className:o,classNames:r,styles:i,style:n}),...u,...v,mod:[{striped:m||d,animated:d},p],__vars:{"--progress-section-width":`${s}%`,"--progress-section-color":ie(c,h),"--progress-label-color":Je(f.autoContrast,h)?We({color:c,theme:h,autoContrast:f.autoContrast}):void 0}})});pi.classes=Kr;pi.displayName="@mantine/core/ProgressSection";var F9={},ui=_((e,t)=>{let r=g("Progress",F9,e),{value:o,classNames:n,styles:i,vars:a,color:s,striped:l,animated:c,"aria-label":m,...d}=r,{resolvedClassNames:p,resolvedStyles:u}=Oe({classNames:n,styles:i,props:r});return Bx(di,{ref:t,classNames:p,styles:u,vars:a,...d,children:Bx(pi,{value:o,color:s,striped:l,animated:c,"aria-label":m})})});ui.classes=Kr;ui.displayName="@mantine/core/Progress";ui.Section=pi;ui.Root=di;ui.Label=bs;import{jsx as of,jsxs as K9}from"react/jsx-runtime";import{useId as U9}from"@mantine/hooks";import"react";import{jsx as jx}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Fx,Qc]=qe();import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Vx,Ju]=qe();var Qu={card:"m_9dc8ae12"};var V9={withBorder:!0},j9=(e,{radius:t})=>({card:{"--card-radius":ee(t)}}),ys=_((e,t)=>{let r=g("RadioCard",V9,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,checked:c,mod:m,withBorder:d,value:p,onClick:u,name:f,onKeyDown:h,...v}=r,b=I({name:"RadioCard",classes:Qu,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:j9,rootSelector:"card"}),{dir:x}=$e(),y=Qc(),w=typeof c=="boolean"?c:y?.value===p||!1,C=f||y?.name,k=R=>{if(h?.(R),["ArrowDown","ArrowUp","ArrowLeft","ArrowRight"].includes(R.nativeEvent.code)){R.preventDefault();let P=Array.from(document.querySelectorAll(`[role="radio"][name="${C||"__mantine"}"]`)),A=P.findIndex(O=>O===R.target),M=A+1>=P.length?0:A+1,B=A-1<0?P.length-1:A-1;R.nativeEvent.code==="ArrowDown"&&(P[M].focus(),P[M].click()),R.nativeEvent.code==="ArrowUp"&&(P[B].focus(),P[B].click()),R.nativeEvent.code==="ArrowLeft"&&(P[x==="ltr"?B:M].focus(),P[x==="ltr"?B:M].click()),R.nativeEvent.code==="ArrowRight"&&(P[x==="ltr"?M:B].focus(),P[x==="ltr"?M:B].click())}};return jx(Vx,{value:{checked:w},children:jx(Ie,{ref:t,mod:[{"with-border":d,checked:w},m],...b("card"),...v,role:"radio","aria-checked":w,name:C,onClick:R=>{u?.(R),y?.onChange(p||"")},onKeyDown:k})})});ys.displayName="@mantine/core/RadioCard";ys.classes=Qu;import{jsx as ef}from"react/jsx-runtime";import{useId as L9,useUncontrolled as $9}from"@mantine/hooks";import"react";var H9={},xs=_((e,t)=>{let{value:r,defaultValue:o,onChange:n,size:i,wrapperProps:a,children:s,name:l,readOnly:c,...m}=g("RadioGroup",H9,e),d=L9(l),[p,u]=$9({value:r,defaultValue:o,finalValue:"",onChange:n});return ef(Fx,{value:{value:p,onChange:h=>!c&&u(typeof h=="string"?h:h.currentTarget.value),size:i,name:d},children:ef(Pe.Wrapper,{size:i,ref:t,...a,...m,labelElement:"div",__staticSelector:"RadioGroup",children:ef(On,{role:"radiogroup",children:s})})})});xs.classes=Pe.Wrapper.classes;xs.displayName="@mantine/core/RadioGroup";import{jsx as Lx}from"react/jsx-runtime";import"react";import"@mantine/hooks";function ws({size:e,style:t,...r}){return Lx("svg",{xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 5 5",style:{width:T(e),height:T(e),...t},"aria-hidden":!0,...r,children:Lx("circle",{cx:"2.5",cy:"2.5",r:"2.5",fill:"currentColor"})})}import{jsx as $x}from"react/jsx-runtime";import"react";import"@mantine/hooks";var tf={indicator:"m_717d7ff6",icon:"m_3e4da632","indicator--outline":"m_2980836c"};var W9={icon:ws},G9=(e,{radius:t,color:r,size:o,iconColor:n,variant:i,autoContrast:a})=>{let s=Le({color:r||e.primaryColor,theme:e}),l=s.isThemeColor&&s.shade===void 0?`var(--mantine-color-${s.color}-outline)`:s.color;return{indicator:{"--radio-size":K(o,"radio-size"),"--radio-radius":t===void 0?void 0:ee(t),"--radio-color":i==="outline"?l:ie(r,e),"--radio-icon-size":K(o,"radio-icon-size"),"--radio-icon-color":n?ie(n,e):Je(a,e)?We({color:r,theme:e,autoContrast:a}):void 0}}},_s=_((e,t)=>{let r=g("RadioIndicator",W9,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,icon:c,radius:m,color:d,iconColor:p,autoContrast:u,checked:f,mod:h,variant:v,disabled:b,...x}=r,y=c,w=I({name:"RadioIndicator",classes:tf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:G9,rootSelector:"indicator"}),C=Ju(),k=typeof f=="boolean"?f:C?.checked||!1;return $x(S,{ref:t,...w("indicator",{variant:v}),variant:v,mod:[{checked:k,disabled:b},h],...x,children:$x(y,{...w("icon")})})});_s.displayName="@mantine/core/RadioIndicator";_s.classes=tf;var rf={root:"m_f3f1af94",inner:"m_89c4f5e4",icon:"m_f3ed6b2b",radio:"m_8a3dbb89","radio--outline":"m_1bfe9d39"};var q9={labelPosition:"right"},Y9=(e,{size:t,radius:r,color:o,iconColor:n,variant:i,autoContrast:a})=>{let s=Le({color:o||e.primaryColor,theme:e}),l=s.isThemeColor&&s.shade===void 0?`var(--mantine-color-${s.color}-outline)`:s.color;return{root:{"--radio-size":K(t,"radio-size"),"--radio-radius":r===void 0?void 0:ee(r),"--radio-color":i==="outline"?l:ie(o,e),"--radio-icon-color":n?ie(n,e):Je(a,e)?We({color:o,theme:e,autoContrast:a}):void 0,"--radio-icon-size":K(t,"radio-icon-size")}}},fi=_((e,t)=>{let r=g("Radio",q9,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,id:c,size:m,label:d,labelPosition:p,description:u,error:f,radius:h,color:v,variant:b,disabled:x,wrapperProps:y,icon:w=ws,rootRef:C,iconColor:k,onChange:R,mod:P,...A}=r,M=I({name:"Radio",classes:rf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:Y9}),B=Qc(),O=B?.size??m,j=r.size?m:O,{styleProps:L,rest:$}=Qe(A),V=U9(c),F=B?{checked:B.value===$.value,name:$.name??B.name,onChange:N=>{B.onChange(N),R?.(N)}}:{};return of(Yo,{...M("root"),__staticSelector:"Radio",__stylesApiProps:r,id:V,size:j,labelPosition:p,label:d,description:u,error:f,disabled:x,classNames:o,styles:a,unstyled:s,"data-checked":F.checked||void 0,variant:b,ref:C,mod:P,...L,...y,children:K9(S,{...M("inner"),mod:{"label-position":p},children:[of(S,{...M("radio",{focusable:!0,variant:b}),onChange:R,...$,...F,component:"input",mod:{error:!!f},ref:t,id:V,disabled:x,type:"radio"}),of(w,{...M("icon"),"aria-hidden":!0})]})})});fi.classes=rf;fi.displayName="@mantine/core/Radio";fi.Group=xs;fi.Card=ys;fi.Indicator=_s;import{jsx as rm}from"react/jsx-runtime";import{useRef as Q9,useState as Gx}from"react";import{useId as Kx,useUncontrolled as ez,useMergedRef as tz,clamp as rz}from"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Hx,em]=ye("Rating was not found in tree");import{jsxs as Z9,Fragment as J9,jsx as Ss}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as X9}from"react/jsx-runtime";import{jsx as Wx}from"react/jsx-runtime";function nf(e){let{width:t,height:r,style:o,...n}=e;return Wx("svg",{viewBox:"0 0 24 24",strokeLinecap:"round",strokeLinejoin:"round",fill:"none",xmlns:"http://www.w3.org/2000/svg",style:{width:t,height:r,...o},...n,children:Wx("path",{d:"M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"})})}nf.displayName="@mantine/core/StarIcon";function tm({type:e}){let t=em();return X9(nf,{...t.getStyles("starSymbol"),"data-filled":e==="full"||void 0})}tm.displayName="@mantine/core/StarSymbol";function af({getSymbolLabel:e,emptyIcon:t,fullIcon:r,full:o,active:n,value:i,readOnly:a,fractionValue:s,color:l,id:c,onBlur:m,onChange:d,onInputChange:p,style:u,...f}){let h=em(),v=typeof r=="function"?r(i):r,b=typeof t=="function"?t(i):t,{dir:x}=$e();return Z9(J9,{children:[!a&&Ss("input",{...h.getStyles("input"),onKeyDown:y=>y.key===" "&&d(i),id:c,type:"radio","data-active":n||void 0,"aria-label":e?.(i),value:i,onBlur:m,onChange:p,...f}),Ss(S,{component:a?"div":"label",...h.getStyles("label"),"data-read-only":a||void 0,htmlFor:c,onClick:()=>d(i),__vars:{"--rating-item-z-index":(s===1?void 0:n?2:0)?.toString()},children:Ss(S,{...h.getStyles("symbolBody"),__vars:{"--rating-symbol-clip-path":s===1?void 0:x==="ltr"?`inset(0 ${n?100-s*100:100}% 0 0)`:`inset(0 0 0 ${n?100-s*100:100}% )`},children:o?v||Ss(tm,{type:"full"}):b||Ss(tm,{type:"empty"})})})]})}af.displayName="@mantine/core/RatingItem";var sf={root:"m_f8d312f2",symbolGroup:"m_61734bb7",starSymbol:"m_5662a89a",input:"m_211007ba",label:"m_21342ee4",symbolBody:"m_fae05d6a"};function lf(e,t){let r=Math.round(e/t)*t,o=`${t}`.split(".")[1]?.length||0;return Number(r.toFixed(o))}var oz={size:"sm",getSymbolLabel:e=>`${e}`,count:5,fractions:1,color:"yellow"},nz=(e,{size:t,color:r})=>({root:{"--rating-size":K(t,"rating-size"),"--rating-color":ie(r,e)}}),cf=_((e,t)=>{let r=g("Rating",oz,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,name:c,id:m,value:d,defaultValue:p,onChange:u,fractions:f,count:h,onMouseEnter:v,readOnly:b,onMouseMove:x,onHover:y,onMouseLeave:w,onTouchStart:C,onTouchEnd:k,size:R,variant:P,getSymbolLabel:A,color:M,emptySymbol:B,fullSymbol:O,highlightSelectedOnly:j,...L}=r,$=I({name:"Rating",classes:sf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:nz}),{dir:V}=$e(),F=Kx(c),N=Kx(m),z=Q9(null),[E,D]=ez({value:d,defaultValue:p,finalValue:0,onChange:u}),[H,Z]=Gx(-1),[ae,X]=Gx(!0),J=Math.floor(f),se=Math.floor(h),U=1/J,me=lf(E,U),pe=H!==-1?H:me,ue=te=>{let{left:re,right:he,width:Q}=z.current.getBoundingClientRect(),Y=Q/se,Ne=(V==="rtl"?he-te:te-re)/Y;return rz(lf(Ne+U/2,U),U,se)},de=te=>{v?.(te),!b&&X(!1)},ze=te=>{if(x?.(te),b)return;let re=ue(te.clientX);Z(re),re!==H&&y?.(re)},Me=te=>{w?.(te),!b&&(Z(-1),X(!0),H!==-1&&y?.(-1))},be=te=>{let{touches:re}=te;if(re.length===1){if(!b){let he=re[0];D(ue(he.clientX))}C?.(te)}},Fe=te=>{te.preventDefault(),k?.(te)},q=()=>ae&&Z(-1),W=te=>{b||Z(typeof te=="number"?te:parseFloat(te.target.value))},G=te=>{b||D(typeof te=="number"?te:parseFloat(te.target.value))},ne=Array(se).fill(0).map((te,re)=>{let he=re+1,Q=Array.from(new Array(re===0?J+1:J)),Y=!b&&Math.ceil(H)===he;return rm("div",{"data-active":Y||void 0,...$("symbolGroup"),children:Q.map((le,Ne)=>{let fe=U*(re===0?Ne:Ne+1),_e=lf(he-1+fe,U);return rm(af,{getSymbolLabel:A,emptyIcon:B,fullIcon:O,full:j?_e===pe:_e<=pe,active:_e===pe,checked:_e===me,readOnly:b,fractionValue:fe,value:_e,name:F,onChange:G,onBlur:q,onInputChange:W,id:`${N}-${re}-${Ne}`},`${he}-${_e}`)})},he)});return rm(Hx,{value:{getStyles:$},children:rm(S,{ref:tz(z,t),...$("root"),onMouseMove:ze,onMouseEnter:de,onMouseLeave:Me,onTouchStart:be,onTouchEnd:Fe,variant:P,size:R,id:N,...L,children:ne})})});cf.classes=sf;cf.displayName="@mantine/core/Rating";import{jsxs as Nz,jsx as iw}from"react/jsx-runtime";import{createElement as Iz}from"react";import"@mantine/hooks";import{jsx as ow}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsxs as ew,Fragment as kz,jsx as df}from"react/jsx-runtime";import{useRef as Pz,cloneElement as Rz}from"react";import{useMergedRef as zz}from"@mantine/hooks";var iz={duration:100,transition:"fade"};function mf(e,t){return{...iz,...t,...e}}import{jsxs as mz,Fragment as dz,jsx as qx}from"react/jsx-runtime";import{cloneElement as pz}from"react";import{useMergedRef as uz}from"@mantine/hooks";import{useState as az,useRef as sz,useCallback as lz,useEffect as cz}from"react";function Ux({offset:e,position:t,defaultOpened:r}){let[o,n]=az(r),i=sz(null),{x:a,y:s,elements:l,refs:c,update:m,placement:d}=Cn({placement:t,middleware:[Bo({crossAxis:!0,padding:5,rootBoundary:"document"})]}),p=d.includes("right")?e:t.includes("left")?e*-1:0,u=d.includes("bottom")?e:t.includes("top")?e*-1:0,f=lz(({clientX:h,clientY:v})=>{c.setPositionReference({getBoundingClientRect(){return{width:0,height:0,x:h,y:v,left:h+p,top:v+u,right:h,bottom:v}}})},[l.reference]);return cz(()=>{if(c.floating.current){let h=i.current;h.addEventListener("mousemove",f);let v=dt(c.floating.current);return v.forEach(b=>{b.addEventListener("scroll",m)}),()=>{h.removeEventListener("mousemove",f),v.forEach(b=>{b.removeEventListener("scroll",m)})}}},[l.reference,c.floating.current,m,f,o]),{handleMouseMove:f,x:a,y:s,opened:o,setOpened:n,boundaryRef:i,floating:c.setFloating}}var hi={tooltip:"m_1b3c8819",arrow:"m_f898399f"};var fz={refProp:"ref",withinPortal:!0,offset:10,defaultOpened:!1,position:"right",zIndex:Ee("popover")},hz=(e,{radius:t,color:r})=>({tooltip:{"--tooltip-radius":t===void 0?void 0:ee(t),"--tooltip-bg":r?ie(r,e):void 0,"--tooltip-color":r?"var(--mantine-color-white)":void 0}}),Cs=_((e,t)=>{let r=g("TooltipFloating",fz,e),{children:o,refProp:n,withinPortal:i,style:a,className:s,classNames:l,styles:c,unstyled:m,radius:d,color:p,label:u,offset:f,position:h,multiline:v,zIndex:b,disabled:x,defaultOpened:y,variant:w,vars:C,portalProps:k,...R}=r,P=ve(),A=I({name:"TooltipFloating",props:r,classes:hi,className:s,style:a,classNames:l,styles:c,unstyled:m,rootSelector:"tooltip",vars:C,varsResolver:hz}),{handleMouseMove:M,x:B,y:O,opened:j,boundaryRef:L,floating:$,setOpened:V}=Ux({offset:f,position:h,defaultOpened:y});if(!Ze(o))throw new Error("[@mantine/core] Tooltip.Floating component children should be an element or a component that accepts ref, fragments, strings, numbers and other primitive values are not supported");let F=uz(L,Cr(o),t),N=o.props,z=D=>{N.onMouseEnter?.(D),M(D),V(!0)},E=D=>{N.onMouseLeave?.(D),V(!1)};return mz(dz,{children:[qx(Ct,{...k,withinPortal:i,children:qx(S,{...R,...A("tooltip",{style:{...yn(a,P),zIndex:b,display:!x&&j?"block":"none",top:(O&&Math.round(O))??"",left:(B&&Math.round(B))??""}}),variant:w,ref:$,mod:{multiline:v},children:u})}),pz(o,{...N,[n]:F,onMouseEnter:z,onMouseLeave:E})]})});Cs.classes=hi;Cs.displayName="@mantine/core/TooltipFloating";import{jsx as Jx}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{createContext as vz,useContext as gz}from"react";var Yx=vz(!1),Xx=Yx.Provider,Zx=()=>gz(Yx);var bz={openDelay:0,closeDelay:0};function ks(e){let{openDelay:t,closeDelay:r,children:o}=g("TooltipGroup",bz,e);return Jx(Xx,{value:!0,children:Jx(Eg,{delay:{open:t,close:r},children:o})})}ks.displayName="@mantine/core/TooltipGroup";ks.extend=e=>e;import{useState as yz,useCallback as xz}from"react";import{useId as wz,useDidUpdate as _z}from"@mantine/hooks";function Sz(e){if(e===void 0)return{shift:!0,flip:!0};let t={...e};return e.shift===void 0&&(t.shift=!0),e.flip===void 0&&(t.flip=!0),t}function Cz(e){let t=Sz(e.middlewares),r=[Sn(e.offset)];return t.shift&&r.push(Bo(typeof t.shift=="boolean"?{padding:8}:{padding:8,...t.shift})),t.flip&&r.push(typeof t.flip=="boolean"?Fo():Fo(t.flip)),r.push(ea({element:e.arrowRef,padding:e.arrowOffset})),t.inline?r.push(typeof t.inline=="boolean"?lo():lo(t.inline)):e.inline&&r.push(lo()),r}function Qx(e){let[t,r]=yz(e.defaultOpened),n=typeof e.opened=="boolean"?e.opened:t,i=Zx(),a=wz(),s=xz(k=>{r(k),k&&x(a)},[a]),{x:l,y:c,context:m,refs:d,update:p,placement:u,middlewareData:{arrow:{x:f,y:h}={}}}=Cn({strategy:e.strategy,placement:e.position,open:n,onOpenChange:s,middleware:Cz(e)}),{delay:v,currentId:b,setCurrentId:x}=Ag(m,{id:a}),{getReferenceProps:y,getFloatingProps:w}=Og([Ng(m,{enabled:e.events?.hover,delay:i?v:{open:e.openDelay,close:e.closeDelay},mouseOnly:!e.events?.touch}),Dg(m,{enabled:e.events?.focus,visibleOnly:!0}),Bg(m,{role:"tooltip"}),Mg(m,{enabled:typeof e.opened>"u"})]);sa({opened:n,position:e.position,positionDependencies:e.positionDependencies,floating:{refs:d,update:p}}),_z(()=>{e.onPositionChange?.(u)},[u]);let C=n&&b&&b!==a;return{x:l,y:c,arrowX:f,arrowY:h,reference:d.setReference,floating:d.setFloating,getFloatingProps:w,getReferenceProps:y,isGroupPhase:C,opened:n,placement:u}}var tw={position:"top",refProp:"ref",withinPortal:!0,inline:!1,defaultOpened:!1,arrowSize:4,arrowOffset:5,arrowRadius:0,arrowPosition:"side",offset:5,transitionProps:{duration:100,transition:"fade"},events:{hover:!0,focus:!1,touch:!1},zIndex:Ee("popover"),positionDependencies:[],middlewares:{flip:!0,shift:!0,inline:!1}},Tz=(e,{radius:t,color:r})=>({tooltip:{"--tooltip-radius":t===void 0?void 0:ee(t),"--tooltip-bg":r?ie(r,e):void 0,"--tooltip-color":r?"var(--mantine-color-white)":void 0}}),rn=_((e,t)=>{let r=g("Tooltip",tw,e),{children:o,position:n,refProp:i,label:a,openDelay:s,closeDelay:l,onPositionChange:c,opened:m,defaultOpened:d,withinPortal:p,radius:u,color:f,classNames:h,styles:v,unstyled:b,style:x,className:y,withArrow:w,arrowSize:C,arrowOffset:k,arrowRadius:R,arrowPosition:P,offset:A,transitionProps:M,multiline:B,events:O,zIndex:j,disabled:L,positionDependencies:$,onClick:V,onMouseEnter:F,onMouseLeave:N,inline:z,variant:E,keepMounted:D,vars:H,portalProps:Z,mod:ae,floatingStrategy:X,middlewares:J,...se}=g("Tooltip",tw,r),{dir:U}=$e(),me=Pz(null),pe=Qx({position:na(U,n),closeDelay:l,openDelay:s,onPositionChange:c,opened:m,defaultOpened:d,events:O,arrowRef:me,arrowOffset:k,offset:typeof A=="number"?A+(w?C/2:0):A,positionDependencies:[...$,o],inline:z,strategy:X,middlewares:J}),ue=I({name:"Tooltip",props:r,classes:hi,className:y,style:x,classNames:h,styles:v,unstyled:b,rootSelector:"tooltip",vars:H,varsResolver:Tz});if(!Ze(o))throw new Error("[@mantine/core] Tooltip component children should be an element or a component that accepts ref, fragments, strings, numbers and other primitive values are not supported");let de=zz(pe.reference,Cr(o),t),ze=mf(M,{duration:100,transition:"fade"}),Me=o.props;return ew(kz,{children:[df(Ct,{...Z,withinPortal:p,children:df(Ge,{...ze,keepMounted:D,mounted:!L&&!!pe.opened,duration:pe.isGroupPhase?10:ze.duration,children:be=>ew(S,{...se,"data-fixed":X==="fixed"||void 0,variant:E,mod:[{multiline:B},ae],...pe.getFloatingProps({ref:pe.floating,className:ue("tooltip").className,style:{...ue("tooltip").style,...be,zIndex:j,top:pe.y??0,left:pe.x??0}}),children:[a,df(kn,{ref:me,arrowX:pe.arrowX,arrowY:pe.arrowY,visible:w,position:pe.placement,arrowSize:C,arrowOffset:k,arrowRadius:R,arrowPosition:P,...ue("arrow")})]})})}),Rz(o,pe.getReferenceProps({onClick:V,onMouseEnter:F,onMouseLeave:N,onMouseMove:r.onMouseMove,onPointerDown:r.onPointerDown,onPointerEnter:r.onPointerEnter,className:Se(y,Me.className),...Me,[i]:de}))]})});rn.classes=hi;rn.displayName="@mantine/core/Tooltip";rn.Floating=Cs;rn.Group=ks;function rw({size:e,thickness:t,sum:r,value:o,root:n,offset:i}){let a=(e*.9-t*2)/2,s=Math.PI*a*2/100,l=n||o===void 0?`${(100-r)*s}, ${r*s}`:`${o*s}, ${(100-o)*s}`;return{strokeWidth:Number.isNaN(t)?12:t,cx:e/2||0,cy:e/2||0,r:a||0,transform:n?`scale(1, -1) translate(0, -${e})`:void 0,strokeDasharray:l,strokeDashoffset:n?0:i||0}}function pf({size:e,value:t,offset:r,sum:o,thickness:n,root:i,color:a,lineRoundCaps:s,tooltip:l,getStyles:c,display:m,...d}){let p=ve();return ow(rn.Floating,{disabled:!l,label:l,children:ow(S,{component:"circle",...d,...c("curve"),__vars:{"--curve-color":a?ie(a,p):void 0},fill:"none",strokeLinecap:s?"round":"butt",...rw({sum:o,size:e,thickness:n,value:t,offset:r,root:i})})})}pf.displayName="@mantine/core/Curve";function nw({size:e,thickness:t,sections:r,renderRoundedLineCaps:o,rootColor:n}){let i=r.reduce((m,d)=>m+d.value,0),a=Math.PI*((e*.9-t*2)/2)*2,s=a,l=[],c=[];for(let m=0;m<r.length;m+=1)l.push({sum:i,offset:s,data:r[m],root:!1}),s-=r[m].value/100*a;if(l.push({sum:i,offset:s,data:{color:n},root:!0}),c.push({...l[l.length-1],lineRoundCaps:!1}),l.length>2){c.push({...l[0],lineRoundCaps:o}),c.push({...l[l.length-2],lineRoundCaps:o});for(let m=1;m<=l.length-3;m+=1)c.push({...l[m],lineRoundCaps:!1})}else c.push({...l[0],lineRoundCaps:o});return c}var uf={root:"m_b32e4812",svg:"m_d43b5134",curve:"m_b1ca1fbf",label:"m_b23f9dc4"};function Ez(e,t){return Math.min(e||12,(t||120)/4)}var Az={size:120,thickness:12},Mz=(e,{size:t,thickness:r,transitionDuration:o})=>({root:{"--rp-size":T(t),"--rp-label-offset":T(r*2),"--rp-transition-duration":o?`${o}ms`:void 0}}),ff=_((e,t)=>{let r=g("RingProgress",Az,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,label:c,sections:m,size:d,thickness:p,roundCaps:u,rootColor:f,transitionDuration:h,...v}=r,b=I({name:"RingProgress",classes:uf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:Mz}),x=Ez(p,d),y=nw({size:d,thickness:x,sections:m,renderRoundedLineCaps:u,rootColor:f}).map(({data:w,sum:C,root:k,lineRoundCaps:R,offset:P},A)=>Iz(pf,{...w,key:A,size:d,thickness:x,sum:C,offset:P,color:w?.color,root:k,lineRoundCaps:R,getStyles:b}));return Nz(S,{...b("root"),size:d,ref:t,...v,children:[iw("svg",{...b("svg"),children:y}),c&&iw("div",{...b("label"),children:c})]})});ff.classes=uf;ff.displayName="@mantine/core/RingProgress";import{jsx as aw,jsxs as Dz}from"react/jsx-runtime";import{useState as vf,createElement as gf}from"react";import{useMounted as Oz,randomId as sw,useUncontrolled as Bz,useId as Fz,useMergedRef as Vz,useShallowEffect as jz}from"@mantine/hooks";var hf={root:"m_cf365364",indicator:"m_9e182ccd",label:"m_1738fcb2",input:"m_1714d588",control:"m_69686b9b",innerLabel:"m_78882f40"};var Lz={withItemsBorders:!0},$z=(e,{radius:t,color:r,transitionDuration:o,size:n,transitionTimingFunction:i})=>({root:{"--sc-radius":t===void 0?void 0:ee(t),"--sc-color":r?ie(r,e):void 0,"--sc-shadow":r?void 0:"var(--mantine-shadow-xs)","--sc-transition-duration":o===void 0?void 0:`${o}ms`,"--sc-transition-timing-function":i,"--sc-padding":K(n,"sc-padding"),"--sc-font-size":ke(n)}}),bf=_((e,t)=>{let r=g("SegmentedControl",Lz,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,data:c,value:m,defaultValue:d,onChange:p,size:u,name:f,disabled:h,readOnly:v,fullWidth:b,orientation:x,radius:y,color:w,transitionDuration:C,transitionTimingFunction:k,variant:R,autoContrast:P,withItemsBorders:A,mod:M,...B}=r,O=I({name:"SegmentedControl",props:r,classes:hf,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:$z}),j=ve(),L=c.map(U=>typeof U=="string"?{label:U,value:U}:U),$=Oz(),[V,F]=vf(sw()),[N,z]=vf(null),[E,D]=vf({}),H=(U,me)=>{E[me]=U,D(E)},[Z,ae]=Bz({value:m,defaultValue:d,finalValue:Array.isArray(c)?L.find(U=>!U.disabled)?.value??c[0]?.value??null:null,onChange:p}),X=Fz(f),J=L.map(U=>gf(S,{...O("control"),mod:{active:Z===U.value,orientation:x},key:U.value},gf("input",{...O("input"),disabled:h||U.disabled,type:"radio",name:X,value:U.value,id:`${X}-${U.value}`,checked:Z===U.value,onChange:()=>!v&&ae(U.value),"data-focus-ring":j.focusRing,key:`${U.value}-input`}),gf(S,{component:"label",...O("label"),mod:{active:Z===U.value&&!(h||U.disabled),disabled:h||U.disabled,"read-only":v},htmlFor:`${X}-${U.value}`,ref:me=>H(me,U.value),__vars:{"--sc-label-color":w!==void 0?We({color:w,theme:j,autoContrast:P}):void 0},key:`${U.value}-label`},aw("span",{...O("innerLabel"),children:U.label})))),se=Vz(t,U=>z(U));return jz(()=>{F(sw())},[c.length]),c.length===0?null:Dz(S,{...O("root"),variant:R,size:u,ref:se,mod:[{"full-width":b,orientation:x,initialized:$,"with-items-borders":A},M],...B,role:"radiogroup","data-disabled":h,children:[typeof Z=="string"&&aw(ha,{target:E[Z],parent:N,component:"span",transitionDuration:"var(--sc-transition-duration)",...O("indicator")},V),J]})});bf.classes=hf;bf.displayName="@mantine/core/SegmentedControl";import{jsx as vi,jsxs as lw,Fragment as Hz}from"react/jsx-runtime";import{useMemo as cw,useEffect as yf}from"react";import{useId as Wz,useUncontrolled as mw,usePrevious as Gz}from"@mantine/hooks";var Kz={searchable:!1,withCheckIcon:!0,allowDeselect:!0,checkIconPosition:"left"},xf=_((e,t)=>{let r=g("Select",Kz,e),{classNames:o,styles:n,unstyled:i,vars:a,dropdownOpened:s,defaultDropdownOpened:l,onDropdownClose:c,onDropdownOpen:m,onFocus:d,onBlur:p,onClick:u,onChange:f,data:h,value:v,defaultValue:b,selectFirstOptionOnChange:x,onOptionSubmit:y,comboboxProps:w,readOnly:C,disabled:k,filter:R,limit:P,withScrollArea:A,maxDropdownHeight:M,size:B,searchable:O,rightSection:j,checkIconPosition:L,withCheckIcon:$,nothingFoundMessage:V,name:F,form:N,searchValue:z,defaultSearchValue:E,onSearchChange:D,allowDeselect:H,error:Z,rightSectionPointerEvents:ae,id:X,clearable:J,clearButtonProps:se,hiddenInputProps:U,renderOption:me,onClear:pe,autoComplete:ue,scrollAreaProps:de,__defaultRightSection:ze,__clearSection:Me,__clearable:be,chevronColor:Fe,...q}=r,W=cw(()=>Kt(h),[h]),G=cw(()=>vr(W),[W]),ne=Wz(X),[te,re,he]=mw({value:v,defaultValue:b,finalValue:null,onChange:f}),Q=typeof te=="string"?G[te]:void 0,Y=Gz(Q),[le,Ne,fe]=mw({value:z,defaultValue:E,finalValue:Q?Q.label:"",onChange:D}),_e=Ut({opened:s,defaultOpened:l,onDropdownOpen:()=>{m?.(),_e.updateSelectedOptionIndex("active",{scrollIntoView:!0})},onDropdownClose:()=>{c?.(),_e.resetSelectedOption()}}),Be=et=>{Ne(et),_e.resetSelectedOption()},{resolvedClassNames:st,resolvedStyles:wr}=Oe({props:r,styles:n,classNames:o});yf(()=>{x&&_e.selectFirstOption()},[x,le]),yf(()=>{v===null&&Be(""),typeof v=="string"&&Q&&(Y?.value!==Q.value||Y?.label!==Q.label)&&Be(Q.label)},[v,Q]),yf(()=>{!he&&!fe&&Be(typeof te=="string"&&G[te]?.label||"")},[h,te]);let _r=vi(ge.ClearButton,{...se,onClear:()=>{re(null,null),Be(""),pe?.()}}),Zr=J&&!!te&&!k&&!C;return lw(Hz,{children:[lw(ge,{store:_e,__staticSelector:"Select",classNames:st,styles:wr,unstyled:i,readOnly:C,onOptionSubmit:et=>{y?.(et);let Jr=H&&G[et].value===te?null:G[et],Qr=Jr?Jr.value:null;Qr!==te&&re(Qr,Jr),!he&&Be(typeof Qr=="string"&&Jr?.label||""),_e.closeDropdown()},size:B,...w,children:[vi(ge.Target,{targetType:O?"input":"button",autoComplete:ue,children:vi(Re,{id:ne,ref:t,__defaultRightSection:vi(ge.Chevron,{size:B,error:Z,unstyled:i,color:Fe}),__clearSection:_r,__clearable:Zr,rightSection:j,rightSectionPointerEvents:ae||(Zr?"all":"none"),...q,size:B,__staticSelector:"Select",disabled:k,readOnly:C||!O,value:le,onChange:et=>{Be(et.currentTarget.value),_e.openDropdown(),x&&_e.selectFirstOption()},onFocus:et=>{O&&_e.openDropdown(),d?.(et)},onBlur:et=>{O&&_e.closeDropdown(),Be(te!=null&&G[te]?.label||""),p?.(et)},onClick:et=>{O?_e.openDropdown():_e.toggleDropdown(),u?.(et)},classNames:st,styles:wr,unstyled:i,pointer:!O,error:Z})}),vi(Vr,{data:W,hidden:C||k,filter:R,search:le,limit:P,hiddenWhenEmpty:!V,withScrollArea:A,maxDropdownHeight:M,filterOptions:O&&Q?.label!==le,value:te,checkIconPosition:L,withCheckIcon:$,nothingFoundMessage:V,unstyled:i,labelId:q.label?`${ne}-label`:void 0,"aria-label":q.label?void 0:q["aria-label"],renderOption:me,scrollAreaProps:de})]}),vi(ge.HiddenInput,{value:te,name:F,form:N,disabled:k,...U})]})});xf.classes={...Re.classes,...ge.classes};xf.displayName="@mantine/core/Select";import{jsxs as dw,jsx as _f}from"react/jsx-runtime";import{clamp as Uz}from"@mantine/hooks";import"react";var wf={root:"m_fa528724",svg:"m_62e9e7e2",filledSegment:"m_c573fb6f",label:"m_4fa340f2"};var qz={size:200,thickness:12,orientation:"up",fillDirection:"left-to-right",labelPosition:"bottom"};function Yz({orientation:e,fillDirection:t}){if(e==="down")return t==="right-to-left"?"rotate(180deg) rotateY(180deg)":"rotate(180deg)";if(t==="left-to-right")return"rotateY(180deg)"}var Xz=(e,{filledSegmentColor:t,emptySegmentColor:r,orientation:o,fillDirection:n,transitionDuration:i,thickness:a})=>({root:{"--scp-filled-segment-color":t?ie(t,e):void 0,"--scp-empty-segment-color":r?ie(r,e):void 0,"--scp-rotation":Yz({orientation:o,fillDirection:n}),"--scp-transition-duration":i?`${i}ms`:void 0,"--scp-thickness":T(a)}}),Sf=_((e,t)=>{let r=g("SemiCircleProgress",qz,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,size:c,thickness:m,value:d,orientation:p,fillDirection:u,filledSegmentColor:f,emptySegmentColor:h,transitionDuration:v,label:b,labelPosition:x,...y}=r,w=I({name:"SemiCircleProgress",classes:wf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:Xz}),C=c/2,k=(c-2*m)/2,R=Math.PI*k,P=Uz(d,0,100)*(R/100);return dw(S,{ref:t,size:c,...w("root"),...y,children:[b&&_f("p",{...w("label"),"data-position":x,"data-orientation":p,children:b}),dw("svg",{width:c,height:c/2,...w("svg"),children:[_f("circle",{cx:C,cy:C,r:k,fill:"none",stroke:"var(--scp-empty-segment-color)",strokeWidth:m,strokeDasharray:R,...w("emptySegment",{style:{strokeDashoffset:R}})}),_f("circle",{cx:C,cy:C,r:k,fill:"none",stroke:"var(--scp-filled-segment-color)",strokeWidth:m,strokeDasharray:R,...w("filledSegment",{style:{strokeDashoffset:P}})})]})]})});Sf.displayName="@mantine/core/SemiCircleProgress";Sf.classes=wf;import{jsxs as hw,Fragment as vw,jsx as Ps}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as pw}from"react/jsx-runtime";import"react";import"@mantine/hooks";function uw({spacing:e,verticalSpacing:t,cols:r,selector:o}){let n=ve(),i=t===void 0?e:t,a=ct({"--sg-spacing-x":xe(ft(e)),"--sg-spacing-y":xe(ft(i)),"--sg-cols":ft(r)?.toString()}),s=Ce(n.breakpoints).reduce((m,d)=>(m[d]||(m[d]={}),typeof e=="object"&&e[d]!==void 0&&(m[d]["--sg-spacing-x"]=xe(e[d])),typeof i=="object"&&i[d]!==void 0&&(m[d]["--sg-spacing-y"]=xe(i[d])),typeof r=="object"&&r[d]!==void 0&&(m[d]["--sg-cols"]=r[d]),m),{}),c=rr(Ce(s),n.breakpoints).filter(m=>Ce(s[m.value]).length>0).map(m=>({query:`(min-width: ${n.breakpoints[m.value]})`,styles:s[m.value]}));return pw(wt,{styles:a,media:c,selector:o})}function Cf(e){return typeof e=="object"&&e!==null?Ce(e):[]}function Zz(e){return e.sort((t,r)=>Sr(t)-Sr(r))}function Jz({spacing:e,verticalSpacing:t,cols:r}){let o=Array.from(new Set([...Cf(e),...Cf(t),...Cf(r)]));return Zz(o)}function fw({spacing:e,verticalSpacing:t,cols:r,selector:o}){let n=t===void 0?e:t,i=ct({"--sg-spacing-x":xe(ft(e)),"--sg-spacing-y":xe(ft(n)),"--sg-cols":ft(r)?.toString()}),a=Jz({spacing:e,verticalSpacing:t,cols:r}),s=a.reduce((c,m)=>(c[m]||(c[m]={}),typeof e=="object"&&e[m]!==void 0&&(c[m]["--sg-spacing-x"]=xe(e[m])),typeof n=="object"&&n[m]!==void 0&&(c[m]["--sg-spacing-y"]=xe(n[m])),typeof r=="object"&&r[m]!==void 0&&(c[m]["--sg-cols"]=r[m]),c),{}),l=a.map(c=>({query:`simple-grid (min-width: ${c})`,styles:s[c]}));return pw(wt,{styles:i,container:l,selector:o})}var kf={container:"m_925c2d2c",root:"m_2415a157"};var Qz={cols:1,spacing:"md",type:"media"},Pf=_((e,t)=>{let r=g("SimpleGrid",Qz,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,cols:c,verticalSpacing:m,spacing:d,type:p,...u}=r,f=I({name:"SimpleGrid",classes:kf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l}),h=$t();return p==="container"?hw(vw,{children:[Ps(fw,{...r,selector:`.${h}`}),Ps("div",{...f("container"),children:Ps(S,{ref:t,...f("root",{className:h}),...u})})]}):hw(vw,{children:[Ps(uw,{...r,selector:`.${h}`}),Ps(S,{ref:t,...f("root",{className:h}),...u})]})});Pf.classes=kf;Pf.displayName="@mantine/core/SimpleGrid";import{jsx as eT}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Rf={root:"m_18320242","skeleton-fade":"m_299c329c"};var tT={visible:!0,animate:!0},rT=(e,{width:t,height:r,radius:o,circle:n})=>({root:{"--skeleton-height":T(r),"--skeleton-width":n?T(r):T(t),"--skeleton-radius":n?"1000px":o===void 0?void 0:ee(o)}}),zf=_((e,t)=>{let r=g("Skeleton",tT,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,width:c,height:m,circle:d,visible:p,radius:u,animate:f,mod:h,...v}=r,b=I({name:"Skeleton",classes:Rf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:rT});return eT(S,{ref:t,...b("root"),mod:[{visible:p,animate:f},h],...v})});zf.classes=Rf;zf.displayName="@mantine/core/Skeleton";import{jsx as im,jsxs as mT}from"react/jsx-runtime";import{useState as dT,useRef as am,useEffect as pT,useCallback as Ef}from"react";import{useUncontrolled as uT,clamp as Af,useMove as fT,useMergedRef as hT}from"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[om,bo]=ye("SliderProvider was not found in tree");import{jsx as oT}from"react/jsx-runtime";import{forwardRef as nT}from"react";import"@mantine/hooks";var Rs=nT(({size:e,disabled:t,variant:r,color:o,thumbSize:n,radius:i,...a},s)=>{let{getStyles:l}=bo();return oT(S,{tabIndex:-1,variant:r,size:e,ref:s,...l("root"),...a})});Rs.displayName="@mantine/core/SliderRoot";import{jsxs as iT,jsx as gw}from"react/jsx-runtime";import{forwardRef as aT,useState as sT}from"react";import"@mantine/hooks";var gi=aT(({max:e,min:t,value:r,position:o,label:n,dragging:i,onMouseDown:a,onKeyDownCapture:s,labelTransitionProps:l,labelAlwaysOn:c,thumbLabel:m,onFocus:d,onBlur:p,showLabelOnHover:u,isHovered:f,children:h=null,disabled:v},b)=>{let{getStyles:x}=bo(),[y,w]=sT(!1),C=c||i||y||u&&f;return iT(S,{tabIndex:0,role:"slider","aria-label":m,"aria-valuemax":e,"aria-valuemin":t,"aria-valuenow":r,ref:b,__vars:{"--slider-thumb-offset":`${o}%`},...x("thumb",{focusable:!0}),mod:{dragging:i,disabled:v},onFocus:k=>{w(!0),typeof d=="function"&&d(k)},onBlur:k=>{w(!1),typeof p=="function"&&p(k)},onTouchStart:a,onMouseDown:a,onKeyDownCapture:s,onClick:k=>k.stopPropagation(),children:[h,gw(Ge,{mounted:n!=null&&!!C,transition:"fade",duration:0,...l,children:k=>gw("div",{...x("label",{style:k}),children:n})})]})});gi.displayName="@mantine/core/SliderThumb";import{jsx as If,jsxs as cT}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as Tf}from"react/jsx-runtime";import{createElement as lT}from"react";import"@mantine/hooks";function on({value:e,min:t,max:r}){let o=(e-t)/(r-t)*100;return Math.min(Math.max(o,0),100)}function bw({mark:e,offset:t,value:r,inverted:o=!1}){return o?typeof t=="number"&&e.value<=t||e.value>=r:typeof t=="number"?e.value>=t&&e.value<=r:e.value<=r}function Nf({marks:e,min:t,max:r,disabled:o,value:n,offset:i,inverted:a}){let{getStyles:s}=bo();if(!e)return null;let l=e.map((c,m)=>lT(S,{...s("markWrapper"),__vars:{"--mark-offset":`${on({value:c.value,min:t,max:r})}%`},key:m},Tf(S,{...s("mark"),mod:{filled:bw({mark:c,value:n,offset:i,inverted:a}),disabled:o}}),c.label&&Tf("div",{...s("markLabel"),children:c.label})));return Tf("div",{children:l})}Nf.displayName="@mantine/core/SliderMarks";function zs({filled:e,children:t,offset:r,disabled:o,marksOffset:n,inverted:i,containerProps:a,...s}){let{getStyles:l}=bo();return If(S,{...l("trackContainer"),mod:{disabled:o},...a,children:cT(S,{...l("track"),mod:{inverted:i,disabled:o},children:[If(S,{mod:{inverted:i,disabled:o},__vars:{"--slider-bar-width":`calc(${e}% + var(--slider-size))`,"--slider-bar-offset":`calc(${r}% - var(--slider-size))`},...l("bar")}),t,If(Nf,{...s,offset:n,disabled:o,inverted:i})]})})}zs.displayName="@mantine/core/SliderTrack";function Ts({value:e,containerWidth:t,min:r,max:o,step:n,precision:i}){let s=(t?Math.min(Math.max(e,0),t)/t:e)*(o-r),l=(s!==0?Math.round(s/n)*n:0)+r,c=Math.max(l,r);return i!==void 0?Number(c.toFixed(i)):c}function Pt(e,t){return parseFloat(e.toFixed(t))}function nm(e){if(!e)return 0;let t=e.toString().split(".");return t.length>1?t[1].length:0}function Ur(e,t){let o=[...t].sort((n,i)=>n.value-i.value).find(n=>n.value>e);return o?o.value:e}function qr(e,t){let o=[...t].sort((n,i)=>i.value-n.value).find(n=>n.value<e);return o?o.value:e}function Ns(e){let t=[...e].sort((r,o)=>r.value-o.value);return t.length>0?t[0].value:0}function Is(e){let t=[...e].sort((r,o)=>r.value-o.value);return t.length>0?t[t.length-1].value:100}var bi={root:"m_dd36362e",label:"m_c9357328",thumb:"m_c9a9a60a",trackContainer:"m_a8645c2",track:"m_c9ade57f",bar:"m_38aeed47",markWrapper:"m_b7b0423a",mark:"m_dd33bc19",markLabel:"m_68c77a5b"};var vT={radius:"xl",min:0,max:100,step:1,marks:[],label:e=>e,labelTransitionProps:{transition:"fade",duration:0},labelAlwaysOn:!1,thumbLabel:"",showLabelOnHover:!0,disabled:!1,scale:e=>e},gT=(e,{size:t,color:r,thumbSize:o,radius:n})=>({root:{"--slider-size":K(t,"slider-size"),"--slider-color":r?ie(r,e):void 0,"--slider-radius":n===void 0?void 0:ee(n),"--slider-thumb-size":o!==void 0?T(o):"calc(var(--slider-size) * 2)"}}),Mf=_((e,t)=>{let r=g("Slider",vT,e),{classNames:o,styles:n,value:i,onChange:a,onChangeEnd:s,size:l,min:c,max:m,step:d,precision:p,defaultValue:u,name:f,marks:h,label:v,labelTransitionProps:b,labelAlwaysOn:x,thumbLabel:y,showLabelOnHover:w,thumbChildren:C,disabled:k,unstyled:R,scale:P,inverted:A,className:M,style:B,vars:O,hiddenInputProps:j,restrictToMarks:L,thumbProps:$,...V}=r,F=I({name:"Slider",props:r,classes:bi,classNames:o,className:M,styles:n,style:B,vars:O,varsResolver:gT,unstyled:R}),{dir:N}=$e(),[z,E]=dT(!1),[D,H]=uT({value:typeof i=="number"?Af(i,c,m):i,defaultValue:typeof u=="number"?Af(u,c,m):u,finalValue:Af(0,c,m),onChange:a}),Z=am(D),ae=am(s);pT(()=>{ae.current=s},[s]);let X=am(null),J=am(null),se=on({value:D,min:c,max:m}),U=P(D),me=typeof v=="function"?v(U):v,pe=p??nm(d),ue=Ef(({x:q})=>{if(!k){let W=Ts({value:q,min:c,max:m,step:d,precision:pe});H(L&&h?.length?or(W,h.map(G=>G.value)):W),Z.current=W}},[k,c,m,d,pe,H,h,L]),de=Ef(()=>{if(!k&&ae.current){let q=L&&h?.length?or(Z.current,h.map(W=>W.value)):Z.current;ae.current(q)}},[k,h,L]),{ref:ze,active:Me}=fT(ue,{onScrubEnd:de},N),be=Ef(q=>{!k&&ae.current&&ae.current(q)},[k]),Fe=q=>{if(!k)switch(q.key){case"ArrowUp":{if(q.preventDefault(),J.current?.focus(),L&&h){let G=Ur(D,h);H(G),be(G);break}let W=Pt(Math.min(Math.max(D+d,c),m),pe);H(W),be(W);break}case"ArrowRight":{if(q.preventDefault(),J.current?.focus(),L&&h){let G=N==="rtl"?qr(D,h):Ur(D,h);H(G),be(G);break}let W=Pt(Math.min(Math.max(N==="rtl"?D-d:D+d,c),m),pe);H(W),be(W);break}case"ArrowDown":{if(q.preventDefault(),J.current?.focus(),L&&h){let G=qr(D,h);H(G),be(G);break}let W=Pt(Math.min(Math.max(D-d,c),m),pe);H(W),be(W);break}case"ArrowLeft":{if(q.preventDefault(),J.current?.focus(),L&&h){let G=N==="rtl"?Ur(D,h):qr(D,h);H(G),be(G);break}let W=Pt(Math.min(Math.max(N==="rtl"?D+d:D-d,c),m),pe);H(W),be(W);break}case"Home":{if(q.preventDefault(),J.current?.focus(),L&&h){H(Ns(h)),be(Ns(h));break}H(c),be(c);break}case"End":{if(q.preventDefault(),J.current?.focus(),L&&h){H(Is(h)),be(Is(h));break}H(m),be(m);break}}};return im(om,{value:{getStyles:F},children:mT(Rs,{...V,ref:hT(t,X),onKeyDownCapture:Fe,onMouseDownCapture:()=>X.current?.focus(),size:l,disabled:k,children:[im(zs,{inverted:A,offset:0,filled:se,marks:h,min:c,max:m,value:U,disabled:k,containerProps:{ref:ze,onMouseEnter:w?()=>E(!0):void 0,onMouseLeave:w?()=>E(!1):void 0},children:im(gi,{max:m,min:c,value:U,position:se,dragging:Me,label:me,ref:J,labelTransitionProps:b,labelAlwaysOn:x,thumbLabel:y,showLabelOnHover:w,isHovered:z,disabled:k,...$,children:C})}),im("input",{type:"hidden",name:f,value:U,...j})]})})});Mf.classes=bi;Mf.displayName="@mantine/core/Slider";import{jsx as Es,jsxs as xw}from"react/jsx-runtime";import{useState as ww,useRef as sm,useEffect as bT}from"react";import{useUncontrolled as yT,useMove as xT,useMergedRef as wT}from"@mantine/hooks";function yw(e){return"TouchEvent"in window&&e instanceof window.TouchEvent?e.touches[0].clientX:e.clientX}var _T=(e,{size:t,color:r,thumbSize:o,radius:n})=>({root:{"--slider-size":K(t,"slider-size"),"--slider-color":r?ie(r,e):void 0,"--slider-radius":n===void 0?void 0:ee(n),"--slider-thumb-size":o!==void 0?T(o):"calc(var(--slider-size) * 2)"}}),ST={min:0,max:100,minRange:10,step:1,marks:[],label:e=>e,labelTransitionProps:{transition:"fade",duration:0},labelAlwaysOn:!1,showLabelOnHover:!0,disabled:!1,scale:e=>e},Df=_((e,t)=>{let r=g("RangeSlider",ST,e),{classNames:o,styles:n,value:i,onChange:a,onChangeEnd:s,size:l,min:c,max:m,minRange:d,maxRange:p,step:u,precision:f,defaultValue:h,name:v,marks:b,label:x,labelTransitionProps:y,labelAlwaysOn:w,thumbFromLabel:C,thumbToLabel:k,showLabelOnHover:R,thumbChildren:P,disabled:A,unstyled:M,scale:B,inverted:O,className:j,style:L,vars:$,hiddenInputProps:V,restrictToMarks:F,thumbProps:N,...z}=r,E=I({name:"Slider",props:r,classes:bi,classNames:o,className:j,styles:n,style:L,vars:$,varsResolver:_T,unstyled:M}),{dir:D}=$e(),[H,Z]=ww(-1),[ae,X]=ww(!1),[J,se]=yT({value:i,defaultValue:h,finalValue:[c,m],onChange:a}),U=sm(J),me=sm([]),pe=sm(null),ue=sm(void 0),de=[on({value:J[0],min:c,max:m}),on({value:J[1],min:c,max:m})],ze=f??nm(u),Me=Y=>{se(Y),U.current=Y};bT(()=>{Array.isArray(i)&&(U.current=i)},Array.isArray(i)?[i[0],i[1]]:[null,null]);let be=(Y,le,Ne)=>{if(le===-1)return;let fe=[...U.current];if(F&&b){let _e=or(Y,b.map(Zr=>Zr.value)),Be=fe[le];fe[le]=_e;let st=le===0?1:0,wr=Is(b),_r=Ns(b);_e===wr&&fe[st]===wr||_e===_r&&fe[st]===_r?fe[le]=Be:_e===fe[st]&&(Be>fe[st]?fe[st]=qr(_e,b):fe[st]=Ur(_e,b))}else fe[le]=Y,le===0&&(Y>fe[1]-(d-1e-9)&&(fe[1]=Math.min(Y+d,m)),Y>(m-(d-1e-9)||c)&&(fe[le]=U.current[le]),fe[1]-Y>p&&(fe[1]=Y+p)),le===1&&(Y<fe[0]+d&&(fe[0]=Math.max(Y-d,c)),Y<fe[0]+d&&(fe[le]=U.current[le]),Y-fe[0]>p&&(fe[0]=Y-p));if(fe[0]=Pt(fe[0],ze),fe[1]=Pt(fe[1],ze),fe[0]>fe[1]){let _e=fe[0];fe[0]=fe[1],fe[1]=_e}Me(fe),Ne&&s?.(U.current)},Fe=Y=>{if(!A){let le=Ts({value:Y,min:c,max:m,step:u,precision:ze});be(le,ue.current,!1)}},{ref:q,active:W}=xT(({x:Y})=>Fe(Y),{onScrubEnd:()=>!A&&s?.(U.current)},D);function G(Y){ue.current=Y}let ne=Y=>{q.current.focus();let le=q.current.getBoundingClientRect(),Ne=yw(Y.nativeEvent),fe=Ts({value:Ne-le.left,max:m,min:c,step:u,containerWidth:le.width}),_e=Math.abs(J[0]-fe)>Math.abs(J[1]-fe)?1:0,Be=D==="ltr"?_e:_e===1?0:1;ue.current=Be},te=()=>H!==1&&H!==0?(Z(0),0):H,re=Y=>{if(!A)switch(Y.key){case"ArrowUp":{Y.preventDefault();let le=te();me.current[le].focus();let Ne=F&&b?Ur(U.current[le],b):Math.min(Math.max(U.current[le]+u,c),m);be(Pt(Ne,ze),le,!0);break}case"ArrowRight":{Y.preventDefault();let le=te();me.current[le].focus();let Ne=F&&b?(D==="rtl"?qr:Ur)(U.current[le],b):Math.min(Math.max(D==="rtl"?U.current[le]-u:U.current[le]+u,c),m);be(Pt(Ne,ze),le,!0);break}case"ArrowDown":{Y.preventDefault();let le=te();me.current[le].focus();let Ne=F&&b?qr(U.current[le],b):Math.min(Math.max(U.current[le]-u,c),m);be(Pt(Ne,ze),le,!0);break}case"ArrowLeft":{Y.preventDefault();let le=te();me.current[le].focus();let Ne=F&&b?(D==="rtl"?Ur:qr)(U.current[le],b):Math.min(Math.max(D==="rtl"?U.current[le]+u:U.current[le]-u,c),m);be(Pt(Ne,ze),le,!0);break}}},he={max:m,min:c,size:l,labelTransitionProps:y,labelAlwaysOn:w,onBlur:()=>Z(-1)},Q=Array.isArray(P);return Es(om,{value:{getStyles:E},children:xw(Rs,{...z,size:l,ref:wT(t,pe),disabled:A,onMouseDownCapture:()=>pe.current?.focus(),onKeyDownCapture:()=>{me.current[0]?.parentElement?.contains(document.activeElement)||me.current[0]?.focus()},children:[xw(zs,{offset:de[0],marksOffset:J[0],filled:de[1]-de[0],marks:b,inverted:O,min:c,max:m,value:J[1],disabled:A,containerProps:{ref:q,onMouseEnter:R?()=>X(!0):void 0,onMouseLeave:R?()=>X(!1):void 0,onTouchStartCapture:ne,onTouchEndCapture:()=>{ue.current=-1},onMouseDownCapture:ne,onMouseUpCapture:()=>{ue.current=-1},onKeyDownCapture:re},children:[Es(gi,{...he,value:B(J[0]),position:de[0],dragging:W,label:typeof x=="function"?x(Pt(B(J[0]),ze)):x,ref:Y=>{me.current[0]=Y},thumbLabel:C,onMouseDown:()=>G(0),onFocus:()=>Z(0),showLabelOnHover:R,isHovered:ae,disabled:A,...N?.(0),children:Q?P[0]:P}),Es(gi,{...he,thumbLabel:k,value:B(J[1]),position:de[1],dragging:W,label:typeof x=="function"?x(Pt(B(J[1]),ze)):x,ref:Y=>{me.current[1]=Y},onMouseDown:()=>G(1),onFocus:()=>Z(1),showLabelOnHover:R,isHovered:ae,disabled:A,...N?.(1),children:Q?P[1]:P})]}),Es("input",{type:"hidden",name:`${v}_from`,value:J[0],...V}),Es("input",{type:"hidden",name:`${v}_to`,value:J[1],...V})]})})});Df.classes=bi;Df.displayName="@mantine/core/RangeSlider";import{jsx as CT}from"react/jsx-runtime";import"react";import"@mantine/hooks";var kT={},_w=_((e,t)=>{let{w:r,h:o,miw:n,mih:i,...a}=g("Space",kT,e);return CT(S,{ref:t,...a,w:r,miw:n??r,h:o,mih:i??o})});_w.displayName="@mantine/core/Space";import{jsxs as PT,jsx as Bf}from"react/jsx-runtime";import{useId as RT,useUncontrolled as zT,useElementSize as TT}from"@mantine/hooks";import"react";var Of={root:"m_559cce2d",content:"m_b912df4e",control:"m_b9131032"};var NT={maxHeight:100,initialState:!1},IT=(e,{transitionDuration:t})=>({root:{"--spoiler-transition-duration":t!==void 0?`${t}ms`:void 0}}),Ff=_((e,t)=>{let r=g("Spoiler",NT,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,initialState:c,maxHeight:m,hideLabel:d,showLabel:p,children:u,controlRef:f,transitionDuration:h,id:v,expanded:b,onExpandedChange:x,...y}=r,w=I({name:"Spoiler",classes:Of,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:IT}),C=RT(v),k=`${C}-region`,[R,P]=zT({value:b,defaultValue:c,finalValue:!1,onChange:x}),{ref:A,height:M}=TT(),B=R?d:p,O=B!==null&&m<M;return PT(S,{...w("root"),id:C,ref:t,"data-has-spoiler":O||void 0,...y,children:[O&&Bf(xa,{component:"button",type:"button",ref:f,onClick:()=>P(!R),"aria-expanded":R,"aria-controls":k,...w("control"),children:B}),Bf("div",{...w("content",{style:{maxHeight:R?M?T(M):void 0:T(m)}}),"data-reduce-motion":!0,role:"region",id:k,children:Bf("div",{ref:A,children:u})})]})});Ff.classes=Of;Ff.displayName="@mantine/core/Spoiler";import{jsx as ET}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Vf={root:"m_6d731127"};var AT={gap:"md",align:"stretch",justify:"flex-start"},MT=(e,{gap:t,align:r,justify:o})=>({root:{"--stack-gap":xe(t),"--stack-align":r,"--stack-justify":o}}),jf=_((e,t)=>{let r=g("Stack",AT,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,align:c,justify:m,gap:d,variant:p,...u}=r,f=I({name:"Stack",props:r,classes:Vf,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:MT});return ET(S,{ref:t,...f("root"),variant:p,...u})});jf.classes=Vf;jf.displayName="@mantine/core/Stack";import{jsx as Lf,jsxs as OT}from"react/jsx-runtime";import{Children as BT,cloneElement as FT,createElement as VT}from"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Sw,Cw]=ye("Stepper component was not found in tree");var yi=()=>null;yi.displayName="@mantine/core/StepperCompleted";import{jsxs as lm,jsx as Yr}from"react/jsx-runtime";import"react";import"@mantine/hooks";var As={root:"m_cbb4ea7e",steps:"m_aaf89d0b",separator:"m_2a371ac9",content:"m_78da155d",step:"m_cbb57068","step--horizontal":"m_f56b1e2c","step--vertical":"m_833edb7e",verticalSeparator:"m_6496b3f3",stepWrapper:"m_818e70b",stepIcon:"m_1959ad01",stepCompletedIcon:"m_a79331dc",stepBody:"m_1956aa2a",stepLabel:"m_12051f6c",stepDescription:"m_164eea74"};var cm=(e,t)=>typeof e=="function"?Yr(e,{step:t||0}):e,DT={withIcon:!0,allowStepClick:!0,iconPosition:"left"},Ms=_((e,t)=>{let{classNames:r,className:o,style:n,styles:i,vars:a,step:s,state:l,color:c,icon:m,completedIcon:d,progressIcon:p,label:u,description:f,withIcon:h,iconSize:v,loading:b,allowStepClick:x,allowStepSelect:y,iconPosition:w,orientation:C,mod:k,...R}=g("StepperStep",DT,e),P=Cw(),A=ve(),M={classNames:r,styles:i},B=l==="stepCompleted"?null:l==="stepProgress"?p:m,O={"data-progress":l==="stepProgress"||void 0,"data-completed":l==="stepCompleted"||void 0};return lm(Ie,{...P.getStyles("step",{className:o,style:n,variant:P.orientation,...M}),mod:[{"icon-position":w||P.iconPosition,"allow-click":x},k],ref:t,...O,...R,__vars:{"--step-color":c?ie(c,A):void 0},tabIndex:x?0:-1,children:[h&&lm("span",{...P.getStyles("stepWrapper",M),children:[lm("span",{...P.getStyles("stepIcon",M),...O,children:[Yr(Ge,{mounted:l==="stepCompleted",transition:"pop",duration:200,children:j=>Yr("span",{...P.getStyles("stepCompletedIcon",{style:j,...M}),children:b?Yr(vt,{color:"var(--mantine-color-white)",size:"calc(var(--stepper-icon-size) / 2)",...P.getStyles("stepLoader",M)}):cm(d,s)||Yr(po,{size:"60%"})})}),l!=="stepCompleted"?b?Yr(vt,{...P.getStyles("stepLoader",M),size:"calc(var(--stepper-icon-size) / 2)",color:c}):cm(B||m,s):null]}),C==="vertical"&&Yr("span",{...P.getStyles("verticalSeparator",M),"data-active":l==="stepCompleted"||void 0})]}),(u||f)&&lm("span",{...P.getStyles("stepBody",M),"data-orientation":P.orientation,"data-icon-position":w||P.iconPosition,children:[u&&Yr("span",{...P.getStyles("stepLabel",M),children:cm(u,s)}),f&&Yr("span",{...P.getStyles("stepDescription",M),children:cm(f,s)})]})]})});Ms.classes=As;Ms.displayName="@mantine/core/StepperStep";var jT={orientation:"horizontal",iconPosition:"left",allowNextStepsSelect:!0,wrap:!0},LT=(e,{color:t,iconSize:r,size:o,contentPadding:n,radius:i,autoContrast:a})=>({root:{"--stepper-color":t?ie(t,e):void 0,"--stepper-icon-color":Je(a,e)?We({color:t,theme:e,autoContrast:a}):void 0,"--stepper-icon-size":r===void 0?K(o,"stepper-icon-size"):T(r),"--stepper-content-padding":xe(n),"--stepper-radius":i===void 0?void 0:ee(i),"--stepper-fz":ke(o),"--stepper-spacing":xe(o)}}),Ds=_((e,t)=>{let r=g("Stepper",jT,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,children:c,onStepClick:m,active:d,icon:p,completedIcon:u,progressIcon:f,color:h,iconSize:v,contentPadding:b,orientation:x,iconPosition:y,size:w,radius:C,allowNextStepsSelect:k,wrap:R,autoContrast:P,...A}=r,M=I({name:"Stepper",classes:As,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:LT}),B=BT.toArray(c),O=B.filter(N=>N.type!==yi),j=B.find(N=>N.type===yi),L=O.reduce((N,z,E)=>{let D=d===E?"stepProgress":d>E?"stepCompleted":"stepInactive",Z=typeof m!="function"?!1:typeof z.props.allowStepSelect=="boolean"?z.props.allowStepSelect:D==="stepCompleted"||k;return N.push(FT(z,{icon:z.props.icon||p||E+1,key:E,step:E,state:D,onClick:()=>Z&&m?.(E),allowStepClick:Z,completedIcon:z.props.completedIcon||u,progressIcon:z.props.progressIcon||f,color:z.props.color||h,iconSize:v,iconPosition:z.props.iconPosition||y,orientation:x})),x==="horizontal"&&E!==O.length-1&&N.push(VT("div",{...M("separator"),"data-active":E<d||void 0,"data-orientation":x,key:`separator-${E}`})),N},[]),$=O[d]?.props?.children,V=j?.props?.children,F=d>O.length-1?V:$;return Lf(Sw,{value:{getStyles:M,orientation:x,iconPosition:y},children:OT(S,{...M("root"),ref:t,size:w,...A,children:[Lf(S,{...M("steps"),mod:{orientation:x,"icon-position":y,wrap:R&&x!=="vertical"},children:L}),F&&Lf("div",{...M("content"),children:F})]})})});Ds.classes=As;Ds.displayName="@mantine/core/Stepper";Ds.Completed=yi;Ds.Step=Ms;import{jsxs as zw,jsx as Wf}from"react/jsx-runtime";import{useId as KT,useUncontrolled as UT}from"@mantine/hooks";import"react";import{createContext as $T,useContext as HT}from"react";var kw=$T(null),Pw=kw.Provider,Rw=()=>HT(kw);import{jsx as $f}from"react/jsx-runtime";import{useUncontrolled as WT}from"@mantine/hooks";import"react";var GT={},Os=_((e,t)=>{let{value:r,defaultValue:o,onChange:n,size:i,wrapperProps:a,children:s,readOnly:l,...c}=g("SwitchGroup",GT,e),[m,d]=WT({value:r,defaultValue:o,finalValue:[],onChange:n});return $f(Pw,{value:{value:m,onChange:u=>{let f=u.currentTarget.value;!l&&d(m.includes(f)?m.filter(h=>h!==f):[...m,f])},size:i},children:$f(Pe.Wrapper,{size:i,ref:t,...a,...c,labelElement:"div",__staticSelector:"SwitchGroup",children:$f(On,{role:"group",children:s})})})});Os.classes=Pe.Wrapper.classes;Os.displayName="@mantine/core/SwitchGroup";var Hf={root:"m_5f93f3bb",input:"m_926b4011",track:"m_9307d992",thumb:"m_93039a1d",trackLabel:"m_8277e082"};var qT={labelPosition:"right"},YT=(e,{radius:t,color:r,size:o})=>({root:{"--switch-radius":t===void 0?void 0:ee(t),"--switch-height":K(o,"switch-height"),"--switch-width":K(o,"switch-width"),"--switch-thumb-size":K(o,"switch-thumb-size"),"--switch-label-font-size":K(o,"switch-label-font-size"),"--switch-track-label-padding":K(o,"switch-track-label-padding"),"--switch-color":r?ie(r,e):void 0}}),mm=_((e,t)=>{let r=g("Switch",qT,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,color:c,label:m,offLabel:d,onLabel:p,id:u,size:f,radius:h,wrapperProps:v,thumbIcon:b,checked:x,defaultChecked:y,onChange:w,labelPosition:C,description:k,error:R,disabled:P,variant:A,rootRef:M,mod:B,...O}=r,j=Rw(),L=f||j?.size,$=I({name:"Switch",props:r,classes:Hf,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:YT}),{styleProps:V,rest:F}=Qe(O),N=KT(u),z=j?{checked:j.value.includes(F.value),onChange:j.onChange}:{},[E,D]=UT({value:z.checked??x,defaultValue:y,finalValue:!1});return zw(Yo,{...$("root"),__staticSelector:"Switch",__stylesApiProps:r,id:N,size:L,labelPosition:C,label:m,description:k,error:R,disabled:P,bodyElement:"label",labelElement:"span",classNames:o,styles:a,unstyled:s,"data-checked":z.checked||x||void 0,variant:A,ref:M,mod:B,...V,...v,children:[Wf("input",{...F,disabled:P,checked:E,"data-checked":z.checked||x||void 0,onChange:H=>{j?z.onChange?.(H):w?.(H),D(H.currentTarget.checked)},id:N,ref:t,type:"checkbox",role:"switch",...$("input")}),zw(S,{"aria-hidden":"true",component:"span",mod:{error:R,"label-position":C,"without-labels":!p&&!d},...$("track"),children:[Wf(S,{component:"span",mod:"reduce-motion",...$("thumb"),children:b}),Wf("span",{...$("trackLabel"),children:E?p:d})]})]})});mm.classes={...Hf,...lc};mm.displayName="@mantine/core/Switch";mm.Group=Os;import{jsx as Gf}from"react/jsx-runtime";import"react";import"@mantine/hooks";import{jsx as XT}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Tw,Nw]=ye("Table component was not found in the tree");var yo={table:"m_b23fa0ef",th:"m_4e7aa4f3",tr:"m_4e7aa4fd",td:"m_4e7aa4ef",tbody:"m_b2404537",thead:"m_b242d975",caption:"m_9e5a3ac7",scrollContainer:"m_a100c15",scrollContainerInner:"m_62259741"};function ZT(e,t){if(!t)return;let r={};return t.columnBorder&&e.withColumnBorders&&(r["data-with-column-border"]=!0),t.rowBorder&&e.withRowBorders&&(r["data-with-row-border"]=!0),t.striped&&e.striped&&(r["data-striped"]=e.striped),t.highlightOnHover&&e.highlightOnHover&&(r["data-hover"]=!0),t.captionSide&&e.captionSide&&(r["data-side"]=e.captionSide),t.stickyHeader&&e.stickyHeader&&(r["data-sticky"]=!0),r}function nn(e,t){let r=`Table${e.charAt(0).toUpperCase()}${e.slice(1)}`,o=_((n,i)=>{let a=g(r,{},n),{classNames:s,className:l,style:c,styles:m,...d}=a,p=Nw();return XT(S,{component:e,ref:i,...ZT(p,t),...p.getStyles(e,{className:l,classNames:s,style:c,styles:m,props:a}),...d})});return o.displayName=`@mantine/core/${r}`,o.classes=yo,o}var xi=nn("th",{columnBorder:!0}),Bs=nn("td",{columnBorder:!0}),an=nn("tr",{rowBorder:!0,striped:!0,highlightOnHover:!0}),Fs=nn("thead",{stickyHeader:!0}),Vs=nn("tbody"),js=nn("tfoot"),Ls=nn("caption",{captionSide:!0});import{jsxs as JT,Fragment as QT,jsx as xr}from"react/jsx-runtime";function dm({data:e}){return JT(QT,{children:[e.caption&&xr(Ls,{children:e.caption}),e.head&&xr(Fs,{children:xr(an,{children:e.head.map((t,r)=>xr(xi,{children:t},r))})}),e.body&&xr(Vs,{children:e.body.map((t,r)=>xr(an,{children:t.map((o,n)=>xr(Bs,{children:o},n))},r))}),e.foot&&xr(js,{children:xr(an,{children:e.foot.map((t,r)=>xr(xi,{children:t},r))})})]})}dm.displayName="@mantine/core/TableDataRenderer";import{jsx as Iw}from"react/jsx-runtime";import"react";import"@mantine/hooks";var eN={type:"scrollarea"},tN=(e,{minWidth:t,maxHeight:r,type:o})=>({scrollContainer:{"--table-min-width":T(t),"--table-max-height":T(r),"--table-overflow":o==="native"?"auto":void 0}}),$s=_((e,t)=>{let r=g("TableScrollContainer",eN,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,children:c,minWidth:m,maxHeight:d,type:p,scrollAreaProps:u,...f}=r,h=I({name:"TableScrollContainer",classes:yo,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:tN,rootSelector:"scrollContainer"});return Iw(S,{component:p==="scrollarea"?It:"div",...p==="scrollarea"?d?{offsetScrollbars:"xy",...u}:{offsetScrollbars:"x",...u}:{},ref:t,...h("scrollContainer"),...f,children:Iw("div",{...h("scrollContainerInner"),children:c})})});$s.classes=yo;$s.displayName="@mantine/core/TableScrollContainer";var rN={withRowBorders:!0,verticalSpacing:7},oN=(e,{layout:t,captionSide:r,horizontalSpacing:o,verticalSpacing:n,borderColor:i,stripedColor:a,highlightOnHoverColor:s,striped:l,highlightOnHover:c,stickyHeaderOffset:m,stickyHeader:d})=>({table:{"--table-layout":t,"--table-caption-side":r,"--table-horizontal-spacing":xe(o),"--table-vertical-spacing":xe(n),"--table-border-color":i?ie(i,e):void 0,"--table-striped-color":l&&a?ie(a,e):void 0,"--table-highlight-on-hover-color":c&&s?ie(s,e):void 0,"--table-sticky-header-offset":d?T(m):void 0}}),Vt=_((e,t)=>{let r=g("Table",rN,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,horizontalSpacing:c,verticalSpacing:m,captionSide:d,stripedColor:p,highlightOnHoverColor:u,striped:f,highlightOnHover:h,withColumnBorders:v,withRowBorders:b,withTableBorder:x,borderColor:y,layout:w,variant:C,data:k,children:R,stickyHeader:P,stickyHeaderOffset:A,mod:M,tabularNums:B,...O}=r,j=I({name:"Table",props:r,className:n,style:i,classes:yo,classNames:o,styles:a,unstyled:s,rootSelector:"table",vars:l,varsResolver:oN});return Gf(Tw,{value:{getStyles:j,stickyHeader:P,striped:f===!0?"odd":f||void 0,highlightOnHover:h,withColumnBorders:v,withRowBorders:b,captionSide:d||"bottom"},children:Gf(S,{component:"table",variant:C,ref:t,mod:[{"data-with-table-border":x,"data-tabular-nums":B},M],...j("table"),...O,children:R||!!k&&Gf(dm,{data:k})})})});Vt.classes=yo;Vt.displayName="@mantine/core/Table";Vt.Td=Bs;Vt.Th=xi;Vt.Tr=an;Vt.Thead=Fs;Vt.Tbody=Vs;Vt.Tfoot=js;Vt.Caption=Ls;Vt.ScrollContainer=$s;Vt.DataRenderer=dm;import{jsx as Ew}from"react/jsx-runtime";import{useId as nN,useScrollSpy as iN,assignRef as aN}from"@mantine/hooks";import"react";var Kf={root:"m_bcaa9990",control:"m_375a65ef"};var sN={getControlProps:({data:e})=>({children:e.value})},lN=(e,{color:t,size:r,variant:o,autoContrast:n,depthOffset:i,radius:a})=>{let s=e.variantColorResolver({color:t||e.primaryColor,theme:e,variant:o||"filled",autoContrast:n});return{root:{"--toc-bg":o!=="none"?s.background:void 0,"--toc-color":o!=="none"?s.color:void 0,"--toc-size":ke(r),"--toc-depth-offset":T(i),"--toc-radius":ee(a)}}},Uf=_((e,t)=>{let r=g("TableOfContents",sN,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,color:c,autoContrast:m,scrollSpyOptions:d,initialData:p,getControlProps:u,minDepthToOffset:f,depthOffset:h,variant:v,radius:b,reinitializeRef:x,...y}=r,w=I({name:"TableOfContents",classes:Kf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:lN}),C=nN(),k=iN(d);aN(x,k.reinitialize);let P=(k.initialized?k.data:p||[]).map((A,M)=>{let B=u?.({active:M===k.active,data:{...A,getNode:A.getNode||(()=>{})}});return Ew(Ie,{__vars:{"--depth-offset":`${A.depth-(f||1)}`},"data-active":M===k.active||void 0,variant:v,...B,...w("control",{className:B?.className,style:B?.style})},A.id||`${C}-${M}`)});return Ew(S,{ref:t,variant:v,...w("root"),...y,children:P})});Uf.displayName="@mantine/core/TableOfContents";Uf.classes=Kf;import{jsx as Mw}from"react/jsx-runtime";import{useId as hN,useUncontrolled as vN}from"@mantine/hooks";import"react";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Aw,wi]=ye("Tabs component was not found in the tree");import{jsx as cN}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Xr={root:"m_89d60db1","list--default":"m_576c9d4",list:"m_89d33d6d",panel:"m_b0c91715",tab:"m_4ec4dce6",tabSection:"m_fc420b1f","tab--default":"m_539e827b","list--outline":"m_6772fbd5","tab--outline":"m_b59ab47c","tab--pills":"m_c3381914"};var mN={},Hs=_((e,t)=>{let r=g("TabsList",mN,e),{children:o,className:n,grow:i,justify:a,classNames:s,styles:l,style:c,mod:m,...d}=r,p=wi();return cN(S,{...d,...p.getStyles("list",{className:n,style:c,classNames:s,styles:l,props:r,variant:p.variant}),ref:t,role:"tablist",variant:p.variant,mod:[{grow:i,orientation:p.orientation,placement:p.orientation==="vertical"&&p.placement,inverted:p.inverted},m],"aria-orientation":p.orientation,__vars:{"--tabs-justify":a},children:o})});Hs.classes=Xr;Hs.displayName="@mantine/core/TabsList";import{jsx as dN}from"react/jsx-runtime";import"react";import"@mantine/hooks";var pN={},Ws=_((e,t)=>{let r=g("TabsPanel",pN,e),{children:o,className:n,value:i,classNames:a,styles:s,style:l,mod:c,keepMounted:m,...d}=r,p=wi(),u=p.value===i,f=p.keepMounted||m||u?o:null;return dN(S,{...d,...p.getStyles("panel",{className:n,classNames:a,styles:s,style:[l,u?void 0:{display:"none"}],props:r}),ref:t,mod:[{orientation:p.orientation},c],role:"tabpanel",id:p.getPanelId(i),"aria-labelledby":p.getTabId(i),children:f})});Ws.classes=Xr;Ws.displayName="@mantine/core/TabsPanel";import{jsxs as uN,jsx as qf}from"react/jsx-runtime";import"react";import"@mantine/hooks";var fN={},Gs=_((e,t)=>{let r=g("TabsTab",fN,e),{className:o,children:n,rightSection:i,leftSection:a,value:s,onClick:l,onKeyDown:c,disabled:m,color:d,style:p,classNames:u,styles:f,vars:h,mod:v,tabIndex:b,...x}=r,y=ve(),{dir:w}=$e(),C=wi(),k=s===C.value,R=A=>{C.onChange(C.allowTabDeactivation&&s===C.value?null:s),l?.(A)},P={classNames:u,styles:f,props:r};return uN(Ie,{...x,...C.getStyles("tab",{className:o,style:p,variant:C.variant,...P}),disabled:m,unstyled:C.unstyled,variant:C.variant,mod:[{active:k,disabled:m,orientation:C.orientation,inverted:C.inverted,placement:C.orientation==="vertical"&&C.placement},v],ref:t,role:"tab",id:C.getTabId(s),"aria-selected":k,tabIndex:b!==void 0?b:k||C.value===null?0:-1,"aria-controls":C.getPanelId(s),onClick:R,__vars:{"--tabs-color":d?ie(d,y):void 0},onKeyDown:Ro({siblingSelector:'[role="tab"]',parentSelector:'[role="tablist"]',activateOnFocus:C.activateTabWithKeyboard,loop:C.loop,orientation:C.orientation||"horizontal",dir:w,onKeyDown:c}),children:[a&&qf("span",{...C.getStyles("tabSection",P),"data-position":"left",children:a}),n&&qf("span",{...C.getStyles("tabLabel",P),children:n}),i&&qf("span",{...C.getStyles("tabSection",P),"data-position":"right",children:i})]})});Gs.classes=Xr;Gs.displayName="@mantine/core/TabsTab";var Dw="Tabs.Tab or Tabs.Panel component was rendered with invalid value or without value",gN={keepMounted:!0,orientation:"horizontal",loop:!0,activateTabWithKeyboard:!0,allowTabDeactivation:!1,unstyled:!1,inverted:!1,variant:"default",placement:"left"},bN=(e,{radius:t,color:r,autoContrast:o})=>({root:{"--tabs-radius":ee(t),"--tabs-color":ie(r,e),"--tabs-text-color":Je(o,e)?We({color:r,theme:e,autoContrast:o}):void 0}}),_i=_((e,t)=>{let r=g("Tabs",gN,e),{defaultValue:o,value:n,onChange:i,orientation:a,children:s,loop:l,id:c,activateTabWithKeyboard:m,allowTabDeactivation:d,variant:p,color:u,radius:f,inverted:h,placement:v,keepMounted:b,classNames:x,styles:y,unstyled:w,className:C,style:k,vars:R,autoContrast:P,mod:A,...M}=r,B=hN(c),[O,j]=vN({value:n,defaultValue:o,finalValue:null,onChange:i}),L=I({name:"Tabs",props:r,classes:Xr,className:C,style:k,classNames:x,styles:y,unstyled:w,vars:R,varsResolver:bN});return Mw(Aw,{value:{placement:v,value:O,orientation:a,id:B,loop:l,activateTabWithKeyboard:m,getTabId:Po(`${B}-tab`,Dw),getPanelId:Po(`${B}-panel`,Dw),onChange:j,allowTabDeactivation:d,variant:p,color:u,radius:f,inverted:h,keepMounted:b,unstyled:w,getStyles:L},children:Mw(S,{ref:t,id:B,variant:p,mod:[{orientation:a,inverted:a==="horizontal"&&h,placement:a==="vertical"&&v},A],...L("root"),...M,children:s})})});_i.classes=Xr;_i.displayName="@mantine/core/Tabs";_i.Tab=Gs;_i.Panel=Ws;_i.List=Hs;import{jsx as xo,jsxs as Xf,Fragment as xN}from"react/jsx-runtime";import{useRef as wN,useEffect as _N}from"react";import{useId as SN,useMergedRef as CN,useUncontrolled as Bw}from"@mantine/hooks";import"react/jsx-runtime";import"react";import"@mantine/hooks";function Ow({data:e,value:t}){let r=t.map(n=>n.trim().toLowerCase());return e.reduce((n,i)=>(At(i)?n.push({group:i.group,items:i.items.filter(a=>r.indexOf(a.label.toLowerCase().trim())===-1)}):r.indexOf(i.label.toLowerCase().trim())===-1&&n.push(i),n),[])}function yN(e,t){return e?t.split(new RegExp(`[${e.join("")}]`)).map(r=>r.trim()).filter(r=>r!==""):[t]}function Yf({splitChars:e,allowDuplicates:t,maxTags:r,value:o,currentTags:n}){let i=yN(e,o),a=t?[...n,...i]:[...new Set([...n,...i])];return r?a.slice(0,r):a}var kN={maxTags:1/0,allowDuplicates:!1,acceptValueOnBlur:!0,splitChars:[","],hiddenInputValuesDivider:","},Zf=_((e,t)=>{let r=g("TagsInput",kN,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,size:c,value:m,defaultValue:d,onChange:p,onKeyDown:u,maxTags:f,allowDuplicates:h,onDuplicate:v,variant:b,data:x,dropdownOpened:y,defaultDropdownOpened:w,onDropdownOpen:C,onDropdownClose:k,selectFirstOptionOnChange:R,onOptionSubmit:P,comboboxProps:A,filter:M,limit:B,withScrollArea:O,maxDropdownHeight:j,searchValue:L,defaultSearchValue:$,onSearchChange:V,readOnly:F,disabled:N,splitChars:z,onFocus:E,onBlur:D,onPaste:H,radius:Z,rightSection:ae,rightSectionWidth:X,rightSectionPointerEvents:J,rightSectionProps:se,leftSection:U,leftSectionWidth:me,leftSectionPointerEvents:pe,leftSectionProps:ue,inputContainer:de,inputWrapperOrder:ze,withAsterisk:Me,required:be,labelProps:Fe,descriptionProps:q,errorProps:W,wrapperProps:G,description:ne,label:te,error:re,withErrorStyles:he,name:Q,form:Y,id:le,clearable:Ne,clearButtonProps:fe,hiddenInputProps:_e,hiddenInputValuesDivider:Be,mod:st,renderOption:wr,onRemove:_r,onClear:Zr,scrollAreaProps:et,acceptValueOnBlur:Jr,...Qr}=r,Ci=SN(le),ki=Kt(x),Pi=vr(ki),ln=wN(null),eo=CN(ln,t),Ue=Ut({opened:y,defaultOpened:w,onDropdownOpen:C,onDropdownClose:()=>{k?.(),Ue.resetSelectedOption()}}),{styleProps:fm,rest:{type:Zw,autoComplete:hm,...vm}}=Qe(Qr),[Te,zt]=Bw({value:m,defaultValue:d,finalValue:[],onChange:p}),[Mt,gm]=Bw({value:L,defaultValue:$,finalValue:"",onChange:V}),jt=ce=>{gm(ce),Ue.resetSelectedOption()},wo=I({name:"TagsInput",classes:{},props:r,classNames:o,styles:a,unstyled:s}),{resolvedClassNames:Ri,resolvedStyles:zi}=Oe({props:r,styles:a,classNames:o}),Ys=ce=>{let ut=Te.some(er=>er.toLowerCase()===ce.toLowerCase());ut&&v?.(ce),(!ut||ut&&h)&&Te.length<f&&(P?.(ce),jt(""),ce.length>0&&zt([...Te,ce]))},bm=ce=>{if(u?.(ce),ce.isPropagationStopped())return;let ut=Mt.trim(),{length:er}=ut;if(z.includes(ce.key)&&er>0&&(zt(Yf({splitChars:z,allowDuplicates:h,maxTags:f,value:Mt,currentTags:Te})),jt(""),ce.preventDefault()),ce.key==="Enter"&&er>0&&!ce.nativeEvent.isComposing){if(ce.preventDefault(),!!document.querySelector(`#${Ue.listId} [data-combobox-option][data-combobox-selected]`))return;Ys(ut)}ce.key==="Backspace"&&er===0&&Te.length>0&&!ce.nativeEvent.isComposing&&(_r?.(Te[Te.length-1]),zt(Te.slice(0,Te.length-1)))},Xs=ce=>{if(H?.(ce),ce.preventDefault(),ce.clipboardData){let ut=ce.clipboardData.getData("text/plain");zt(Yf({splitChars:z,allowDuplicates:h,maxTags:f,value:`${Mt}${ut}`,currentTags:Te})),jt("")}},ym=Te.map((ce,ut)=>xo(yr,{withRemoveButton:!F,onRemove:()=>{let er=Te.slice();er.splice(ut,1),zt(er),_r?.(ce)},unstyled:s,disabled:N,...wo("pill"),children:ce},`${ce}-${ut}`));_N(()=>{R&&Ue.selectFirstOption()},[R,Te,Mt]);let Zs=xo(ge.ClearButton,{...fe,onClear:()=>{zt([]),jt(""),ln.current?.focus(),Ue.openDropdown(),Zr?.()}});return Xf(xN,{children:[Xf(ge,{store:Ue,classNames:Ri,styles:zi,unstyled:s,size:c,readOnly:F,__staticSelector:"TagsInput",onOptionSubmit:ce=>{P?.(ce),jt(""),Te.length<f&&zt([...Te,Pi[ce].label]),Ue.resetSelectedOption()},...A,children:[xo(ge.DropdownTarget,{children:xo($r,{...fm,__staticSelector:"TagsInput",classNames:Ri,styles:zi,unstyled:s,size:c,className:n,style:i,variant:b,disabled:N,radius:Z,rightSection:ae,__clearSection:Zs,__clearable:Ne&&Te.length>0&&!N&&!F,rightSectionWidth:X,rightSectionPointerEvents:J,rightSectionProps:se,leftSection:U,leftSectionWidth:me,leftSectionPointerEvents:pe,leftSectionProps:ue,inputContainer:de,inputWrapperOrder:ze,withAsterisk:Me,required:be,labelProps:Fe,descriptionProps:q,errorProps:W,wrapperProps:G,description:ne,label:te,error:re,withErrorStyles:he,__stylesApiProps:{...r,multiline:!0},id:Ci,mod:st,children:Xf(yr.Group,{disabled:N,unstyled:s,...wo("pillsList"),children:[ym,xo(ge.EventsTarget,{autoComplete:hm,children:xo($r.Field,{...vm,ref:eo,...wo("inputField"),unstyled:s,onKeyDown:bm,onFocus:ce=>{E?.(ce),Ue.openDropdown()},onBlur:ce=>{D?.(ce),Jr&&Ys(Mt),Ue.closeDropdown()},onPaste:Xs,value:Mt,onChange:ce=>jt(ce.currentTarget.value),required:be&&Te.length===0,disabled:N,readOnly:F,id:Ci})})]})})}),xo(Vr,{data:Ow({data:ki,value:Te}),hidden:F||N,filter:M,search:Mt,limit:B,hiddenWhenEmpty:!0,withScrollArea:O,maxDropdownHeight:j,unstyled:s,labelId:te?`${Ci}-label`:void 0,"aria-label":te?void 0:Qr["aria-label"],renderOption:wr,scrollAreaProps:et})]}),xo(ge.HiddenInput,{name:Q,form:Y,value:Te,valuesDivider:Be,disabled:N,..._e})]})});Zf.classes={...Re.classes,...ge.classes};Zf.displayName="@mantine/core/TagsInput";import{jsx as PN}from"react/jsx-runtime";import"react";import"@mantine/hooks";var RN={},Jf=_((e,t)=>{let r=g("TextInput",RN,e);return PN(Re,{component:"input",ref:t,...r,__staticSelector:"TextInput"})});Jf.classes=Re.classes;Jf.displayName="@mantine/core/TextInput";import{jsx as zN}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Qf={root:"m_7341320d"};var TN={},NN=(e,{size:t,radius:r,variant:o,gradient:n,color:i,autoContrast:a})=>{let s=e.variantColorResolver({color:i||e.primaryColor,theme:e,gradient:n,variant:o||"filled",autoContrast:a});return{root:{"--ti-size":K(t,"ti-size"),"--ti-radius":r===void 0?void 0:ee(r),"--ti-bg":i||o?s.background:void 0,"--ti-color":i||o?s.color:void 0,"--ti-bd":i||o?s.border:void 0}}},eh=_((e,t)=>{let r=g("ThemeIcon",TN,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,autoContrast:c,...m}=r,d=I({name:"ThemeIcon",classes:Qf,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:NN});return zN(S,{ref:t,...d("root"),...m})});eh.classes=Qf;eh.displayName="@mantine/core/ThemeIcon";import{jsx as Lw}from"react/jsx-runtime";import{Children as EN,cloneElement as AN}from"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var[Fw,Vw]=ye("Timeline component was not found in tree");import{jsxs as jw,jsx as th}from"react/jsx-runtime";import"react";import"@mantine/hooks";var Ks={root:"m_43657ece",itemTitle:"m_2ebe8099",item:"m_436178ff",itemBullet:"m_8affcee1",itemBody:"m_540e8f41"};var IN={},Us=_((e,t)=>{let r=g("TimelineItem",IN,e),{classNames:o,className:n,style:i,styles:a,vars:s,__active:l,__align:c,__lineActive:m,__vars:d,bullet:p,radius:u,color:f,lineVariant:h,children:v,title:b,mod:x,...y}=r,w=Vw(),C=ve(),k={classNames:o,styles:a};return jw(S,{...w.getStyles("item",{...k,className:n,style:i}),mod:[{"line-active":m,active:l},x],ref:t,__vars:{"--tli-radius":u?ee(u):void 0,"--tli-color":f?ie(f,C):void 0,"--tli-border-style":h||void 0},...y,children:[th(S,{...w.getStyles("itemBullet",k),mod:{"with-child":!!p,align:c,active:l},children:p}),jw("div",{...w.getStyles("itemBody",k),children:[b&&th("div",{...w.getStyles("itemTitle",k),children:b}),th("div",{...w.getStyles("itemContent",k),children:v})]})]})});Us.classes=Ks;Us.displayName="@mantine/core/TimelineItem";var MN={active:-1,align:"left",reverseActive:!1},DN=(e,{bulletSize:t,lineWidth:r,radius:o,color:n,autoContrast:i})=>({root:{"--tl-bullet-size":T(t),"--tl-line-width":T(r),"--tl-radius":o===void 0?void 0:ee(o),"--tl-color":n?ie(n,e):void 0,"--tl-icon-color":Je(i,e)?We({color:n,theme:e,autoContrast:i}):void 0}}),pm=_((e,t)=>{let r=g("Timeline",MN,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,children:c,active:m,color:d,radius:p,bulletSize:u,align:f,lineWidth:h,reverseActive:v,mod:b,autoContrast:x,...y}=r,w=I({name:"Timeline",classes:Ks,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:DN}),C=EN.toArray(c),k=C.map((R,P)=>AN(R,{unstyled:s,__align:f,__active:R.props?.active||(v?m>=C.length-P-1:m>=P),__lineActive:R.props?.lineActive||(v?m>=C.length-P-1:m-1>=P)}));return Lw(Fw,{value:{getStyles:w},children:Lw(S,{...w("root"),mod:[{align:f},b],ref:t,...y,children:k})})});pm.classes=Ks;pm.displayName="@mantine/core/Timeline";pm.Item=Us;import{jsx as FN}from"react/jsx-runtime";import"react";import"@mantine/hooks";import"react";import"react/jsx-runtime";import"@mantine/hooks";var ON=["h1","h2","h3","h4","h5","h6"],BN=["xs","sm","md","lg","xl"];function $w(e,t){let r=t!==void 0?t:`h${e}`;return ON.includes(r)?{fontSize:`var(--mantine-${r}-font-size)`,fontWeight:`var(--mantine-${r}-font-weight)`,lineHeight:`var(--mantine-${r}-line-height)`}:BN.includes(r)?{fontSize:`var(--mantine-font-size-${r})`,fontWeight:`var(--mantine-h${e}-font-weight)`,lineHeight:`var(--mantine-h${e}-line-height)`}:{fontSize:T(r),fontWeight:`var(--mantine-h${e}-font-weight)`,lineHeight:`var(--mantine-h${e}-line-height)`}}var rh={root:"m_8a5d1357"};var VN={order:1},jN=(e,{order:t,size:r,lineClamp:o,textWrap:n})=>{let i=$w(t,r);return{root:{"--title-fw":i.fontWeight,"--title-lh":i.lineHeight,"--title-fz":i.fontSize,"--title-line-clamp":typeof o=="number"?o.toString():void 0,"--title-text-wrap":n}}},oh=_((e,t)=>{let r=g("Title",VN,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,order:l,vars:c,size:m,variant:d,lineClamp:p,textWrap:u,mod:f,...h}=r,v=I({name:"Title",props:r,classes:rh,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:c,varsResolver:jN});return[1,2,3,4,5,6].includes(l)?FN(S,{...v("root"),component:`h${l}`,variant:d,ref:t,mod:[{order:l,"data-line-clamp":typeof p=="number"},f],size:m,...h}):null});oh.classes=rh;oh.displayName="@mantine/core/Title";import{jsx as Uw}from"react/jsx-runtime";import{useMemo as UN,useEffect as qN}from"react";import{useClickOutside as YN,useMergedRef as XN}from"@mantine/hooks";import{jsx as nh,jsxs as LN}from"react/jsx-runtime";import{useRef as $N}from"react";import"@mantine/hooks";function Hw(e,t,r){if(!e||!t)return[];let o=r.indexOf(e),n=r.indexOf(t),i=Math.min(o,n),a=Math.max(o,n);return r.slice(i,a+1)}function um({node:e,getStyles:t,rootIndex:r,controller:o,expandOnClick:n,selectOnClick:i,isSubtree:a,level:s=1,renderNode:l,flatValues:c,allowRangeSelection:m,expandOnSpace:d,checkOnSpace:p}){let u=$N(null),f=(e.children||[]).map(y=>nh(um,{node:y,flatValues:c,getStyles:t,rootIndex:void 0,level:s+1,controller:o,expandOnClick:n,isSubtree:!0,renderNode:l,selectOnClick:i,allowRangeSelection:m,expandOnSpace:d,checkOnSpace:p},y.value)),h=y=>{if(y.nativeEvent.code==="ArrowRight"&&(y.stopPropagation(),y.preventDefault(),o.expandedState[e.value]?y.currentTarget.querySelector("[role=treeitem]")?.focus():o.expand(e.value)),y.nativeEvent.code==="ArrowLeft"&&(y.stopPropagation(),y.preventDefault(),o.expandedState[e.value]&&(e.children||[]).length>0?o.collapse(e.value):a&&tr(y.currentTarget,"[role=treeitem]")?.focus()),y.nativeEvent.code==="ArrowDown"||y.nativeEvent.code==="ArrowUp"){let w=tr(y.currentTarget,"[data-tree-root]");if(!w)return;y.stopPropagation(),y.preventDefault();let C=Array.from(w.querySelectorAll("[role=treeitem]")),k=C.indexOf(y.currentTarget);if(k===-1)return;let R=y.nativeEvent.code==="ArrowDown"?k+1:k-1;if(C[R]?.focus(),y.shiftKey){let P=C[R];P&&o.setSelectedState(Hw(o.anchorNode,P.dataset.value,c))}}y.nativeEvent.code==="Space"&&(d&&(y.stopPropagation(),y.preventDefault(),o.toggleExpanded(e.value)),p&&(y.stopPropagation(),y.preventDefault(),o.isNodeChecked(e.value)?o.uncheckNode(e.value):o.checkNode(e.value)))},v=y=>{y.stopPropagation(),m&&y.shiftKey&&o.anchorNode?(o.setSelectedState(Hw(o.anchorNode,e.value,c)),u.current?.focus()):(n&&o.toggleExpanded(e.value),i&&o.select(e.value),u.current?.focus())},b=o.selectedState.includes(e.value),x={...t("label"),onClick:v,"data-selected":b||void 0,"data-value":e.value,"data-hovered":o.hoveredNode===e.value||void 0};return LN("li",{...t("node",{style:{"--label-offset":`calc(var(--level-offset) * ${s-1})`}}),role:"treeitem","aria-selected":b,"data-value":e.value,"data-selected":b||void 0,"data-hovered":o.hoveredNode===e.value||void 0,"data-level":s,tabIndex:r===0?0:-1,onKeyDown:h,ref:u,onMouseOver:y=>{y.stopPropagation(),o.setHoveredNode(e.value)},onMouseLeave:y=>{y.stopPropagation(),o.setHoveredNode(null)},children:[typeof l=="function"?l({node:e,level:s,selected:b,tree:o,expanded:o.expandedState[e.value]||!1,hasChildren:Array.isArray(e.children)&&e.children.length>0,elementProps:x}):nh("div",{...x,children:e.label}),o.expandedState[e.value]&&f.length>0&&nh("ul",{role:"group",...t("subtree"),"data-level":s,children:f})]})}um.displayName="@mantine/core/TreeNode";import{useState as Si,useCallback as Rt}from"react";function sn(e,t,r=[]){let o=[];for(let n of e)if(Array.isArray(n.children)&&n.children.length>0){let i=sn(n.children,t,r);if(i.currentTreeChecked.length===n.children.length){let a=i.currentTreeChecked.every(l=>l.checked),s={checked:a,indeterminate:!a,value:n.value,hasChildren:!0};o.push(s),r.push(s)}else if(i.currentTreeChecked.length>0){let a={checked:!1,indeterminate:!0,value:n.value,hasChildren:!0};o.push(a),r.push(a)}}else if(t.includes(n.value)){let i={checked:!0,indeterminate:!1,value:n.value,hasChildren:!1};o.push(i),r.push(i)}return{result:r,currentTreeChecked:o}}function Ww(e,t){for(let r of t){if(r.value===e)return r;if(Array.isArray(r.children)){let o=Ww(e,r.children);if(o)return o}}return null}function qs(e,t,r=[]){let o=Ww(e,t);return o?!Array.isArray(o.children)||o.children.length===0?[o.value]:(o.children.forEach(n=>{Array.isArray(n.children)&&n.children.length>0?qs(n.value,t,r):r.push(n.value)}),r):r}function ih(e){return e.reduce((t,r)=>(Array.isArray(r.children)&&r.children.length>0?t.push(...ih(r.children)):t.push(r.value),t),[])}import"react";import"react/jsx-runtime";import"@mantine/hooks";function HN(e,t,r){return r.length===0?!1:r.includes(e)?!0:sn(t,r).result.some(n=>n.value===e&&n.checked)}var Gw=Di(HN);import"react";import"react/jsx-runtime";import"@mantine/hooks";function WN(e,t,r){return r.length===0?!1:sn(t,r).result.some(n=>n.value===e&&n.indeterminate)}var Kw=Di(WN);function ah(e,t,r,o={}){return t.forEach(n=>{o[n.value]=n.value in e?e[n.value]:n.value===r,Array.isArray(n.children)&&ah(e,n.children,r,o)}),o}function GN(e,t){let r=ah({},e,[]);return t==="*"?Object.keys(r).reduce((o,n)=>({...o,[n]:!0}),{}):(t.forEach(o=>{r[o]=!0}),r)}function KN(e,t){let r=[];return e.forEach(o=>r.push(...qs(o,t))),Array.from(new Set(r))}function sh({initialSelectedState:e=[],initialCheckedState:t=[],initialExpandedState:r={},multiple:o=!1,onNodeCollapse:n,onNodeExpand:i}={}){let[a,s]=Si([]),[l,c]=Si(r),[m,d]=Si(e),[p,u]=Si(t),[f,h]=Si(null),[v,b]=Si(null),x=Rt(z=>{c(E=>ah(E,z,m)),u(E=>KN(E,z)),s(z)},[m,p]),y=Rt(z=>{c(E=>{let D={...E,[z]:!E[z]};return D[z]?i?.(z):n?.(z),D})},[n,i]),w=Rt(z=>{c(E=>(E[z]!==!1&&n?.(z),{...E,[z]:!1}))},[n]),C=Rt(z=>{c(E=>(E[z]!==!0&&i?.(z),{...E,[z]:!0}))},[i]),k=Rt(()=>{c(z=>{let E={...z};return Object.keys(E).forEach(D=>{E[D]=!0}),E})},[]),R=Rt(()=>{c(z=>{let E={...z};return Object.keys(E).forEach(D=>{E[D]=!1}),E})},[]),P=Rt(z=>d(E=>o?E.includes(z)?(h(null),E.filter(D=>D!==z)):(h(z),[...E,z]):E.includes(z)?(h(null),[]):(h(z),[z])),[]),A=Rt(z=>{h(z),d(E=>o?E.includes(z)?E:[...E,z]:[z])},[]),M=Rt(z=>{f===z&&h(null),d(E=>E.filter(D=>D!==z))},[]),B=Rt(()=>{d([]),h(null)},[]),O=Rt(z=>{let E=qs(z,a);u(D=>Array.from(new Set([...D,...E])))},[a]),j=Rt(z=>{let E=qs(z,a);u(D=>D.filter(H=>!E.includes(H)))},[a]),L=Rt(()=>{u(()=>ih(a))},[a]),$=Rt(()=>{u([])},[]);return{multiple:o,expandedState:l,selectedState:m,checkedState:p,anchorNode:f,initialize:x,toggleExpanded:y,collapse:w,expand:C,expandAllNodes:k,collapseAllNodes:R,setExpandedState:c,checkNode:O,uncheckNode:j,checkAllNodes:L,uncheckAllNodes:$,setCheckedState:u,toggleSelected:P,select:A,deselect:M,clearSelected:B,setSelectedState:d,hoveredNode:v,setHoveredNode:b,getCheckedNodes:()=>sn(a,p).result,isNodeChecked:z=>Gw(z,a,p),isNodeIndeterminate:z=>Kw(z,a,p)}}var lh={root:"m_f698e191",subtree:"m_75f3ecf",node:"m_f6970eb1",label:"m_dc283425"};function qw(e){return e.reduce((t,r)=>(t.push(r.value),r.children&&t.push(...qw(r.children)),t),[])}var ZN={expandOnClick:!0,allowRangeSelection:!0,expandOnSpace:!0},JN=(e,{levelOffset:t})=>({root:{"--level-offset":xe(t)}}),ch=_((e,t)=>{let r=g("Tree",ZN,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,vars:l,data:c,expandOnClick:m,tree:d,renderNode:p,selectOnClick:u,clearSelectionOnOutsideClick:f,allowRangeSelection:h,expandOnSpace:v,levelOffset:b,checkOnSpace:x,...y}=r,w=sh(),C=d||w,k=I({name:"Tree",classes:lh,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s,vars:l,varsResolver:JN}),R=YN(()=>f&&C.clearSelected()),P=XN(t,R),A=UN(()=>qw(c),[c]);qN(()=>{C.initialize(c)},[c]);let M=c.map((B,O)=>Uw(um,{node:B,getStyles:k,rootIndex:O,expandOnClick:m,selectOnClick:u,controller:C,renderNode:p,flatValues:A,allowRangeSelection:h,expandOnSpace:v,checkOnSpace:x},B.value));return Uw(S,{component:"ul",ref:P,...k("root"),...y,role:"tree","aria-multiselectable":C.multiple,"data-tree-root":!0,children:M})});ch.displayName="@mantine/core/Tree";ch.classes=lh;import{jsx as QN}from"react/jsx-runtime";import"react";import"@mantine/hooks";var mh={root:"m_d6493fad"};var eI={},dh=_((e,t)=>{let r=g("TypographyStylesProvider",eI,e),{classNames:o,className:n,style:i,styles:a,unstyled:s,...l}=r,c=I({name:"TypographyStylesProvider",classes:mh,props:r,className:n,style:i,classNames:o,styles:a,unstyled:s});return QN(S,{ref:t,...c("root"),...l})});dh.classes=mh;dh.displayName="@mantine/core/TypographyStylesProvider";var Yw=`/* ----- CSS reset ----- */
*,
*::before,
*::after {
  box-sizing: border-box;
}

input,
button,
textarea,
select {
  font: inherit;
}

button,
select {
  text-transform: none;
}

/* ----- Global styles ----- */
body {
  margin: 0;
  font-family: var(--mantine-font-family);
  font-size: var(--mantine-font-size-md);
  line-height: var(--mantine-line-height);
  background-color: var(--mantine-color-body);
  color: var(--mantine-color-text);

  -webkit-font-smoothing: var(--mantine-webkit-font-smoothing);
  -moz-osx-font-smoothing: var(--mantine-moz-font-smoothing);
}
@media screen and (max-device-width: 31.25em) {
body {
    -webkit-text-size-adjust: 100%
}
  }

@media (prefers-reduced-motion: reduce) {
    [data-respect-reduced-motion] [data-reduce-motion] {
      transition: none;
      animation: none;
    }
  }

[data-mantine-color-scheme='light'] .mantine-light-hidden {
    display: none;
}

[data-mantine-color-scheme='dark'] .mantine-dark-hidden {
    display: none;
}

.mantine-focus-auto:focus-visible {
    outline: 2px solid var(--mantine-primary-color-filled);
    outline-offset: calc(0.125rem * var(--mantine-scale));
  }

.mantine-focus-always:focus {
    outline: 2px solid var(--mantine-primary-color-filled);
    outline-offset: calc(0.125rem * var(--mantine-scale));
  }

.mantine-focus-never:focus {
    outline: none;
  }

.mantine-active:active {
    transform: translateY(calc(0.0625rem * var(--mantine-scale)));
  }

fieldset:disabled .mantine-active:active {
    transform: none;
  }

:where([dir="rtl"]) .mantine-rotate-rtl {
    transform: rotate(180deg);
}

/* ----- Default CSS variables ----- */

:root {
  color-scheme: var(--mantine-color-scheme);

  --mantine-z-index-app: 100;
  --mantine-z-index-modal: 200;
  --mantine-z-index-popover: 300;
  --mantine-z-index-overlay: 400;
  --mantine-z-index-max: 9999;

  --mantine-scale: 1;
  --mantine-cursor-type: default;
  --mantine-webkit-font-smoothing: antialiased;
  --mantine-color-scheme: light dark;
  --mantine-moz-font-smoothing: grayscale;
  --mantine-color-white: #fff;
  --mantine-color-black: #000;
  --mantine-line-height: 1.55;
  --mantine-font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial,
    sans-serif, Apple Color Emoji, Segoe UI Emoji;
  --mantine-font-family-monospace: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
    Liberation Mono, Courier New, monospace;
  --mantine-font-family-headings: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica,
    Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji;
  --mantine-heading-font-weight: 700;
  --mantine-radius-default: calc(0.25rem * var(--mantine-scale));
  --mantine-primary-color-0: var(--mantine-color-blue-0);
  --mantine-primary-color-1: var(--mantine-color-blue-1);
  --mantine-primary-color-2: var(--mantine-color-blue-2);
  --mantine-primary-color-3: var(--mantine-color-blue-3);
  --mantine-primary-color-4: var(--mantine-color-blue-4);
  --mantine-primary-color-5: var(--mantine-color-blue-5);
  --mantine-primary-color-6: var(--mantine-color-blue-6);
  --mantine-primary-color-7: var(--mantine-color-blue-7);
  --mantine-primary-color-8: var(--mantine-color-blue-8);
  --mantine-primary-color-9: var(--mantine-color-blue-9);
  --mantine-primary-color-filled: var(--mantine-color-blue-filled);
  --mantine-primary-color-filled-hover: var(--mantine-color-blue-filled-hover);
  --mantine-primary-color-light: var(--mantine-color-blue-light);
  --mantine-primary-color-light-hover: var(--mantine-color-blue-light-hover);
  --mantine-primary-color-light-color: var(--mantine-color-blue-light-color);
  --mantine-breakpoint-xs: 36em;
  --mantine-breakpoint-sm: 48em;
  --mantine-breakpoint-md: 62em;
  --mantine-breakpoint-lg: 75em;
  --mantine-breakpoint-xl: 88em;
  --mantine-spacing-xs: calc(0.625rem * var(--mantine-scale));
  --mantine-spacing-sm: calc(0.75rem * var(--mantine-scale));
  --mantine-spacing-md: calc(1rem * var(--mantine-scale));
  --mantine-spacing-lg: calc(1.25rem * var(--mantine-scale));
  --mantine-spacing-xl: calc(2rem * var(--mantine-scale));
  --mantine-font-size-xs: calc(0.75rem * var(--mantine-scale));
  --mantine-font-size-sm: calc(0.875rem * var(--mantine-scale));
  --mantine-font-size-md: calc(1rem * var(--mantine-scale));
  --mantine-font-size-lg: calc(1.125rem * var(--mantine-scale));
  --mantine-font-size-xl: calc(1.25rem * var(--mantine-scale));
  --mantine-line-height-xs: 1.4;
  --mantine-line-height-sm: 1.45;
  --mantine-line-height-md: 1.55;
  --mantine-line-height-lg: 1.6;
  --mantine-line-height-xl: 1.65;
  --mantine-shadow-xs: 0 calc(0.0625rem * var(--mantine-scale))
      calc(0.1875rem * var(--mantine-scale)) rgba(0, 0, 0, 0.05),
    0 calc(0.0625rem * var(--mantine-scale)) calc(0.125rem * var(--mantine-scale))
      rgba(0, 0, 0, 0.1);
  --mantine-shadow-sm: 0 calc(0.0625rem * var(--mantine-scale))
      calc(0.1875rem * var(--mantine-scale)) rgba(0, 0, 0, 0.05),
    rgba(0, 0, 0, 0.05) 0 calc(0.625rem * var(--mantine-scale))
      calc(0.9375rem * var(--mantine-scale)) calc(-0.3125rem * var(--mantine-scale)),
    rgba(0, 0, 0, 0.04) 0 calc(0.4375rem * var(--mantine-scale))
      calc(0.4375rem * var(--mantine-scale)) calc(-0.3125rem * var(--mantine-scale));
  --mantine-shadow-md: 0 calc(0.0625rem * var(--mantine-scale))
      calc(0.1875rem * var(--mantine-scale)) rgba(0, 0, 0, 0.05),
    rgba(0, 0, 0, 0.05) 0 calc(1.25rem * var(--mantine-scale))
      calc(1.5625rem * var(--mantine-scale)) calc(-0.3125rem * var(--mantine-scale)),
    rgba(0, 0, 0, 0.04) 0 calc(0.625rem * var(--mantine-scale))
      calc(0.625rem * var(--mantine-scale)) calc(-0.3125rem * var(--mantine-scale));
  --mantine-shadow-lg: 0 calc(0.0625rem * var(--mantine-scale))
      calc(0.1875rem * var(--mantine-scale)) rgba(0, 0, 0, 0.05),
    rgba(0, 0, 0, 0.05) 0 calc(1.75rem * var(--mantine-scale))
      calc(1.4375rem * var(--mantine-scale)) calc(-0.4375rem * var(--mantine-scale)),
    rgba(0, 0, 0, 0.04) 0 calc(0.75rem * var(--mantine-scale)) calc(0.75rem * var(--mantine-scale))
      calc(-0.4375rem * var(--mantine-scale));
  --mantine-shadow-xl: 0 calc(0.0625rem * var(--mantine-scale))
      calc(0.1875rem * var(--mantine-scale)) rgba(0, 0, 0, 0.05),
    rgba(0, 0, 0, 0.05) 0 calc(2.25rem * var(--mantine-scale)) calc(1.75rem * var(--mantine-scale))
      calc(-0.4375rem * var(--mantine-scale)),
    rgba(0, 0, 0, 0.04) 0 calc(1.0625rem * var(--mantine-scale))
      calc(1.0625rem * var(--mantine-scale)) calc(-0.4375rem * var(--mantine-scale));
  --mantine-radius-xs: calc(0.125rem * var(--mantine-scale));
  --mantine-radius-sm: calc(0.25rem * var(--mantine-scale));
  --mantine-radius-md: calc(0.5rem * var(--mantine-scale));
  --mantine-radius-lg: calc(1rem * var(--mantine-scale));
  --mantine-radius-xl: calc(2rem * var(--mantine-scale));
  --mantine-color-dark-0: #c9c9c9;
  --mantine-color-dark-1: #b8b8b8;
  --mantine-color-dark-2: #828282;
  --mantine-color-dark-3: #696969;
  --mantine-color-dark-4: #424242;
  --mantine-color-dark-5: #3b3b3b;
  --mantine-color-dark-6: #2e2e2e;
  --mantine-color-dark-7: #242424;
  --mantine-color-dark-8: #1f1f1f;
  --mantine-color-dark-9: #141414;
  --mantine-color-gray-0: #f8f9fa;
  --mantine-color-gray-1: #f1f3f5;
  --mantine-color-gray-2: #e9ecef;
  --mantine-color-gray-3: #dee2e6;
  --mantine-color-gray-4: #ced4da;
  --mantine-color-gray-5: #adb5bd;
  --mantine-color-gray-6: #868e96;
  --mantine-color-gray-7: #495057;
  --mantine-color-gray-8: #343a40;
  --mantine-color-gray-9: #212529;
  --mantine-color-red-0: #fff5f5;
  --mantine-color-red-1: #ffe3e3;
  --mantine-color-red-2: #ffc9c9;
  --mantine-color-red-3: #ffa8a8;
  --mantine-color-red-4: #ff8787;
  --mantine-color-red-5: #ff6b6b;
  --mantine-color-red-6: #fa5252;
  --mantine-color-red-7: #f03e3e;
  --mantine-color-red-8: #e03131;
  --mantine-color-red-9: #c92a2a;
  --mantine-color-pink-0: #fff0f6;
  --mantine-color-pink-1: #ffdeeb;
  --mantine-color-pink-2: #fcc2d7;
  --mantine-color-pink-3: #faa2c1;
  --mantine-color-pink-4: #f783ac;
  --mantine-color-pink-5: #f06595;
  --mantine-color-pink-6: #e64980;
  --mantine-color-pink-7: #d6336c;
  --mantine-color-pink-8: #c2255c;
  --mantine-color-pink-9: #a61e4d;
  --mantine-color-grape-0: #f8f0fc;
  --mantine-color-grape-1: #f3d9fa;
  --mantine-color-grape-2: #eebefa;
  --mantine-color-grape-3: #e599f7;
  --mantine-color-grape-4: #da77f2;
  --mantine-color-grape-5: #cc5de8;
  --mantine-color-grape-6: #be4bdb;
  --mantine-color-grape-7: #ae3ec9;
  --mantine-color-grape-8: #9c36b5;
  --mantine-color-grape-9: #862e9c;
  --mantine-color-violet-0: #f3f0ff;
  --mantine-color-violet-1: #e5dbff;
  --mantine-color-violet-2: #d0bfff;
  --mantine-color-violet-3: #b197fc;
  --mantine-color-violet-4: #9775fa;
  --mantine-color-violet-5: #845ef7;
  --mantine-color-violet-6: #7950f2;
  --mantine-color-violet-7: #7048e8;
  --mantine-color-violet-8: #6741d9;
  --mantine-color-violet-9: #5f3dc4;
  --mantine-color-indigo-0: #edf2ff;
  --mantine-color-indigo-1: #dbe4ff;
  --mantine-color-indigo-2: #bac8ff;
  --mantine-color-indigo-3: #91a7ff;
  --mantine-color-indigo-4: #748ffc;
  --mantine-color-indigo-5: #5c7cfa;
  --mantine-color-indigo-6: #4c6ef5;
  --mantine-color-indigo-7: #4263eb;
  --mantine-color-indigo-8: #3b5bdb;
  --mantine-color-indigo-9: #364fc7;
  --mantine-color-blue-0: #e7f5ff;
  --mantine-color-blue-1: #d0ebff;
  --mantine-color-blue-2: #a5d8ff;
  --mantine-color-blue-3: #74c0fc;
  --mantine-color-blue-4: #4dabf7;
  --mantine-color-blue-5: #339af0;
  --mantine-color-blue-6: #228be6;
  --mantine-color-blue-7: #1c7ed6;
  --mantine-color-blue-8: #1971c2;
  --mantine-color-blue-9: #1864ab;
  --mantine-color-cyan-0: #e3fafc;
  --mantine-color-cyan-1: #c5f6fa;
  --mantine-color-cyan-2: #99e9f2;
  --mantine-color-cyan-3: #66d9e8;
  --mantine-color-cyan-4: #3bc9db;
  --mantine-color-cyan-5: #22b8cf;
  --mantine-color-cyan-6: #15aabf;
  --mantine-color-cyan-7: #1098ad;
  --mantine-color-cyan-8: #0c8599;
  --mantine-color-cyan-9: #0b7285;
  --mantine-color-teal-0: #e6fcf5;
  --mantine-color-teal-1: #c3fae8;
  --mantine-color-teal-2: #96f2d7;
  --mantine-color-teal-3: #63e6be;
  --mantine-color-teal-4: #38d9a9;
  --mantine-color-teal-5: #20c997;
  --mantine-color-teal-6: #12b886;
  --mantine-color-teal-7: #0ca678;
  --mantine-color-teal-8: #099268;
  --mantine-color-teal-9: #087f5b;
  --mantine-color-green-0: #ebfbee;
  --mantine-color-green-1: #d3f9d8;
  --mantine-color-green-2: #b2f2bb;
  --mantine-color-green-3: #8ce99a;
  --mantine-color-green-4: #69db7c;
  --mantine-color-green-5: #51cf66;
  --mantine-color-green-6: #40c057;
  --mantine-color-green-7: #37b24d;
  --mantine-color-green-8: #2f9e44;
  --mantine-color-green-9: #2b8a3e;
  --mantine-color-lime-0: #f4fce3;
  --mantine-color-lime-1: #e9fac8;
  --mantine-color-lime-2: #d8f5a2;
  --mantine-color-lime-3: #c0eb75;
  --mantine-color-lime-4: #a9e34b;
  --mantine-color-lime-5: #94d82d;
  --mantine-color-lime-6: #82c91e;
  --mantine-color-lime-7: #74b816;
  --mantine-color-lime-8: #66a80f;
  --mantine-color-lime-9: #5c940d;
  --mantine-color-yellow-0: #fff9db;
  --mantine-color-yellow-1: #fff3bf;
  --mantine-color-yellow-2: #ffec99;
  --mantine-color-yellow-3: #ffe066;
  --mantine-color-yellow-4: #ffd43b;
  --mantine-color-yellow-5: #fcc419;
  --mantine-color-yellow-6: #fab005;
  --mantine-color-yellow-7: #f59f00;
  --mantine-color-yellow-8: #f08c00;
  --mantine-color-yellow-9: #e67700;
  --mantine-color-orange-0: #fff4e6;
  --mantine-color-orange-1: #ffe8cc;
  --mantine-color-orange-2: #ffd8a8;
  --mantine-color-orange-3: #ffc078;
  --mantine-color-orange-4: #ffa94d;
  --mantine-color-orange-5: #ff922b;
  --mantine-color-orange-6: #fd7e14;
  --mantine-color-orange-7: #f76707;
  --mantine-color-orange-8: #e8590c;
  --mantine-color-orange-9: #d9480f;
  --mantine-h1-font-size: calc(2.125rem * var(--mantine-scale));
  --mantine-h1-line-height: 1.3;
  --mantine-h1-font-weight: 700;
  --mantine-h2-font-size: calc(1.625rem * var(--mantine-scale));
  --mantine-h2-line-height: 1.35;
  --mantine-h2-font-weight: 700;
  --mantine-h3-font-size: calc(1.375rem * var(--mantine-scale));
  --mantine-h3-line-height: 1.4;
  --mantine-h3-font-weight: 700;
  --mantine-h4-font-size: calc(1.125rem * var(--mantine-scale));
  --mantine-h4-line-height: 1.45;
  --mantine-h4-font-weight: 700;
  --mantine-h5-font-size: calc(1rem * var(--mantine-scale));
  --mantine-h5-line-height: 1.5;
  --mantine-h5-font-weight: 700;
  --mantine-h6-font-size: calc(0.875rem * var(--mantine-scale));
  --mantine-h6-line-height: 1.5;
  --mantine-h6-font-weight: 700;
}

:root[data-mantine-color-scheme='dark'] {
  --mantine-color-scheme: dark;
  --mantine-primary-color-contrast: var(--mantine-color-white);
  --mantine-color-bright: var(--mantine-color-white);
  --mantine-color-text: var(--mantine-color-dark-0);
  --mantine-color-body: var(--mantine-color-dark-7);
  --mantine-color-error: var(--mantine-color-red-8);
  --mantine-color-placeholder: var(--mantine-color-dark-3);
  --mantine-color-anchor: var(--mantine-color-blue-4);
  --mantine-color-default: var(--mantine-color-dark-6);
  --mantine-color-default-hover: var(--mantine-color-dark-5);
  --mantine-color-default-color: var(--mantine-color-white);
  --mantine-color-default-border: var(--mantine-color-dark-4);
  --mantine-color-dimmed: var(--mantine-color-dark-2);
  --mantine-color-dark-text: var(--mantine-color-dark-4);
  --mantine-color-dark-filled: var(--mantine-color-dark-8);
  --mantine-color-dark-filled-hover: var(--mantine-color-dark-7);
  --mantine-color-dark-light: rgba(36, 36, 36, 0.15);
  --mantine-color-dark-light-hover: rgba(36, 36, 36, 0.2);
  --mantine-color-dark-light-color: var(--mantine-color-dark-3);
  --mantine-color-dark-outline: var(--mantine-color-dark-4);
  --mantine-color-dark-outline-hover: rgba(36, 36, 36, 0.05);
  --mantine-color-gray-text: var(--mantine-color-gray-4);
  --mantine-color-gray-filled: var(--mantine-color-gray-8);
  --mantine-color-gray-filled-hover: var(--mantine-color-gray-9);
  --mantine-color-gray-light: rgba(134, 142, 150, 0.15);
  --mantine-color-gray-light-hover: rgba(134, 142, 150, 0.2);
  --mantine-color-gray-light-color: var(--mantine-color-gray-3);
  --mantine-color-gray-outline: var(--mantine-color-gray-4);
  --mantine-color-gray-outline-hover: rgba(206, 212, 218, 0.05);
  --mantine-color-red-text: var(--mantine-color-red-4);
  --mantine-color-red-filled: var(--mantine-color-red-8);
  --mantine-color-red-filled-hover: var(--mantine-color-red-9);
  --mantine-color-red-light: rgba(250, 82, 82, 0.15);
  --mantine-color-red-light-hover: rgba(250, 82, 82, 0.2);
  --mantine-color-red-light-color: var(--mantine-color-red-3);
  --mantine-color-red-outline: var(--mantine-color-red-4);
  --mantine-color-red-outline-hover: rgba(255, 135, 135, 0.05);
  --mantine-color-pink-text: var(--mantine-color-pink-4);
  --mantine-color-pink-filled: var(--mantine-color-pink-8);
  --mantine-color-pink-filled-hover: var(--mantine-color-pink-9);
  --mantine-color-pink-light: rgba(230, 73, 128, 0.15);
  --mantine-color-pink-light-hover: rgba(230, 73, 128, 0.2);
  --mantine-color-pink-light-color: var(--mantine-color-pink-3);
  --mantine-color-pink-outline: var(--mantine-color-pink-4);
  --mantine-color-pink-outline-hover: rgba(247, 131, 172, 0.05);
  --mantine-color-grape-text: var(--mantine-color-grape-4);
  --mantine-color-grape-filled: var(--mantine-color-grape-8);
  --mantine-color-grape-filled-hover: var(--mantine-color-grape-9);
  --mantine-color-grape-light: rgba(190, 75, 219, 0.15);
  --mantine-color-grape-light-hover: rgba(190, 75, 219, 0.2);
  --mantine-color-grape-light-color: var(--mantine-color-grape-3);
  --mantine-color-grape-outline: var(--mantine-color-grape-4);
  --mantine-color-grape-outline-hover: rgba(218, 119, 242, 0.05);
  --mantine-color-violet-text: var(--mantine-color-violet-4);
  --mantine-color-violet-filled: var(--mantine-color-violet-8);
  --mantine-color-violet-filled-hover: var(--mantine-color-violet-9);
  --mantine-color-violet-light: rgba(121, 80, 242, 0.15);
  --mantine-color-violet-light-hover: rgba(121, 80, 242, 0.2);
  --mantine-color-violet-light-color: var(--mantine-color-violet-3);
  --mantine-color-violet-outline: var(--mantine-color-violet-4);
  --mantine-color-violet-outline-hover: rgba(151, 117, 250, 0.05);
  --mantine-color-indigo-text: var(--mantine-color-indigo-4);
  --mantine-color-indigo-filled: var(--mantine-color-indigo-8);
  --mantine-color-indigo-filled-hover: var(--mantine-color-indigo-9);
  --mantine-color-indigo-light: rgba(76, 110, 245, 0.15);
  --mantine-color-indigo-light-hover: rgba(76, 110, 245, 0.2);
  --mantine-color-indigo-light-color: var(--mantine-color-indigo-3);
  --mantine-color-indigo-outline: var(--mantine-color-indigo-4);
  --mantine-color-indigo-outline-hover: rgba(116, 143, 252, 0.05);
  --mantine-color-blue-text: var(--mantine-color-blue-4);
  --mantine-color-blue-filled: var(--mantine-color-blue-8);
  --mantine-color-blue-filled-hover: var(--mantine-color-blue-9);
  --mantine-color-blue-light: rgba(34, 139, 230, 0.15);
  --mantine-color-blue-light-hover: rgba(34, 139, 230, 0.2);
  --mantine-color-blue-light-color: var(--mantine-color-blue-3);
  --mantine-color-blue-outline: var(--mantine-color-blue-4);
  --mantine-color-blue-outline-hover: rgba(77, 171, 247, 0.05);
  --mantine-color-cyan-text: var(--mantine-color-cyan-4);
  --mantine-color-cyan-filled: var(--mantine-color-cyan-8);
  --mantine-color-cyan-filled-hover: var(--mantine-color-cyan-9);
  --mantine-color-cyan-light: rgba(21, 170, 191, 0.15);
  --mantine-color-cyan-light-hover: rgba(21, 170, 191, 0.2);
  --mantine-color-cyan-light-color: var(--mantine-color-cyan-3);
  --mantine-color-cyan-outline: var(--mantine-color-cyan-4);
  --mantine-color-cyan-outline-hover: rgba(59, 201, 219, 0.05);
  --mantine-color-teal-text: var(--mantine-color-teal-4);
  --mantine-color-teal-filled: var(--mantine-color-teal-8);
  --mantine-color-teal-filled-hover: var(--mantine-color-teal-9);
  --mantine-color-teal-light: rgba(18, 184, 134, 0.15);
  --mantine-color-teal-light-hover: rgba(18, 184, 134, 0.2);
  --mantine-color-teal-light-color: var(--mantine-color-teal-3);
  --mantine-color-teal-outline: var(--mantine-color-teal-4);
  --mantine-color-teal-outline-hover: rgba(56, 217, 169, 0.05);
  --mantine-color-green-text: var(--mantine-color-green-4);
  --mantine-color-green-filled: var(--mantine-color-green-8);
  --mantine-color-green-filled-hover: var(--mantine-color-green-9);
  --mantine-color-green-light: rgba(64, 192, 87, 0.15);
  --mantine-color-green-light-hover: rgba(64, 192, 87, 0.2);
  --mantine-color-green-light-color: var(--mantine-color-green-3);
  --mantine-color-green-outline: var(--mantine-color-green-4);
  --mantine-color-green-outline-hover: rgba(105, 219, 124, 0.05);
  --mantine-color-lime-text: var(--mantine-color-lime-4);
  --mantine-color-lime-filled: var(--mantine-color-lime-8);
  --mantine-color-lime-filled-hover: var(--mantine-color-lime-9);
  --mantine-color-lime-light: rgba(130, 201, 30, 0.15);
  --mantine-color-lime-light-hover: rgba(130, 201, 30, 0.2);
  --mantine-color-lime-light-color: var(--mantine-color-lime-3);
  --mantine-color-lime-outline: var(--mantine-color-lime-4);
  --mantine-color-lime-outline-hover: rgba(169, 227, 75, 0.05);
  --mantine-color-yellow-text: var(--mantine-color-yellow-4);
  --mantine-color-yellow-filled: var(--mantine-color-yellow-8);
  --mantine-color-yellow-filled-hover: var(--mantine-color-yellow-9);
  --mantine-color-yellow-light: rgba(250, 176, 5, 0.15);
  --mantine-color-yellow-light-hover: rgba(250, 176, 5, 0.2);
  --mantine-color-yellow-light-color: var(--mantine-color-yellow-3);
  --mantine-color-yellow-outline: var(--mantine-color-yellow-4);
  --mantine-color-yellow-outline-hover: rgba(255, 212, 59, 0.05);
  --mantine-color-orange-text: var(--mantine-color-orange-4);
  --mantine-color-orange-filled: var(--mantine-color-orange-8);
  --mantine-color-orange-filled-hover: var(--mantine-color-orange-9);
  --mantine-color-orange-light: rgba(253, 126, 20, 0.15);
  --mantine-color-orange-light-hover: rgba(253, 126, 20, 0.2);
  --mantine-color-orange-light-color: var(--mantine-color-orange-3);
  --mantine-color-orange-outline: var(--mantine-color-orange-4);
  --mantine-color-orange-outline-hover: rgba(255, 169, 77, 0.05);
}

:root[data-mantine-color-scheme='light'] {
  --mantine-color-scheme: light;
  --mantine-color-bright: var(--mantine-color-black);
  --mantine-color-text: var(--mantine-color-black);
  --mantine-color-body: var(--mantine-color-white);
  --mantine-primary-color-contrast: var(--mantine-color-white);
  --mantine-color-error: var(--mantine-color-red-6);
  --mantine-color-placeholder: var(--mantine-color-gray-5);
  --mantine-color-anchor: var(--mantine-primary-color-filled);
  --mantine-color-default: var(--mantine-color-white);
  --mantine-color-default-hover: var(--mantine-color-gray-0);
  --mantine-color-default-color: var(--mantine-color-gray-9);
  --mantine-color-default-border: var(--mantine-color-gray-4);
  --mantine-color-dimmed: var(--mantine-color-gray-6);
  --mantine-color-dark-text: var(--mantine-color-dark-filled);
  --mantine-color-dark-filled: var(--mantine-color-dark-6);
  --mantine-color-dark-filled-hover: var(--mantine-color-dark-7);
  --mantine-color-dark-light: rgba(56, 56, 56, 0.1);
  --mantine-color-dark-light-hover: rgba(56, 56, 56, 0.12);
  --mantine-color-dark-light-color: var(--mantine-color-dark-6);
  --mantine-color-dark-outline: var(--mantine-color-dark-6);
  --mantine-color-dark-outline-hover: rgba(56, 56, 56, 0.05);
  --mantine-color-gray-text: var(--mantine-color-gray-filled);
  --mantine-color-gray-filled: var(--mantine-color-gray-6);
  --mantine-color-gray-filled-hover: var(--mantine-color-gray-7);
  --mantine-color-gray-light: rgba(134, 142, 150, 0.1);
  --mantine-color-gray-light-hover: rgba(134, 142, 150, 0.12);
  --mantine-color-gray-light-color: var(--mantine-color-gray-6);
  --mantine-color-gray-outline: var(--mantine-color-gray-6);
  --mantine-color-gray-outline-hover: rgba(134, 142, 150, 0.05);
  --mantine-color-red-text: var(--mantine-color-red-filled);
  --mantine-color-red-filled: var(--mantine-color-red-6);
  --mantine-color-red-filled-hover: var(--mantine-color-red-7);
  --mantine-color-red-light: rgba(250, 82, 82, 0.1);
  --mantine-color-red-light-hover: rgba(250, 82, 82, 0.12);
  --mantine-color-red-light-color: var(--mantine-color-red-6);
  --mantine-color-red-outline: var(--mantine-color-red-6);
  --mantine-color-red-outline-hover: rgba(250, 82, 82, 0.05);
  --mantine-color-pink-text: var(--mantine-color-pink-filled);
  --mantine-color-pink-filled: var(--mantine-color-pink-6);
  --mantine-color-pink-filled-hover: var(--mantine-color-pink-7);
  --mantine-color-pink-light: rgba(230, 73, 128, 0.1);
  --mantine-color-pink-light-hover: rgba(230, 73, 128, 0.12);
  --mantine-color-pink-light-color: var(--mantine-color-pink-6);
  --mantine-color-pink-outline: var(--mantine-color-pink-6);
  --mantine-color-pink-outline-hover: rgba(230, 73, 128, 0.05);
  --mantine-color-grape-text: var(--mantine-color-grape-filled);
  --mantine-color-grape-filled: var(--mantine-color-grape-6);
  --mantine-color-grape-filled-hover: var(--mantine-color-grape-7);
  --mantine-color-grape-light: rgba(190, 75, 219, 0.1);
  --mantine-color-grape-light-hover: rgba(190, 75, 219, 0.12);
  --mantine-color-grape-light-color: var(--mantine-color-grape-6);
  --mantine-color-grape-outline: var(--mantine-color-grape-6);
  --mantine-color-grape-outline-hover: rgba(190, 75, 219, 0.05);
  --mantine-color-violet-text: var(--mantine-color-violet-filled);
  --mantine-color-violet-filled: var(--mantine-color-violet-6);
  --mantine-color-violet-filled-hover: var(--mantine-color-violet-7);
  --mantine-color-violet-light: rgba(121, 80, 242, 0.1);
  --mantine-color-violet-light-hover: rgba(121, 80, 242, 0.12);
  --mantine-color-violet-light-color: var(--mantine-color-violet-6);
  --mantine-color-violet-outline: var(--mantine-color-violet-6);
  --mantine-color-violet-outline-hover: rgba(121, 80, 242, 0.05);
  --mantine-color-indigo-text: var(--mantine-color-indigo-filled);
  --mantine-color-indigo-filled: var(--mantine-color-indigo-6);
  --mantine-color-indigo-filled-hover: var(--mantine-color-indigo-7);
  --mantine-color-indigo-light: rgba(76, 110, 245, 0.1);
  --mantine-color-indigo-light-hover: rgba(76, 110, 245, 0.12);
  --mantine-color-indigo-light-color: var(--mantine-color-indigo-6);
  --mantine-color-indigo-outline: var(--mantine-color-indigo-6);
  --mantine-color-indigo-outline-hover: rgba(76, 110, 245, 0.05);
  --mantine-color-blue-text: var(--mantine-color-blue-filled);
  --mantine-color-blue-filled: var(--mantine-color-blue-6);
  --mantine-color-blue-filled-hover: var(--mantine-color-blue-7);
  --mantine-color-blue-light: rgba(34, 139, 230, 0.1);
  --mantine-color-blue-light-hover: rgba(34, 139, 230, 0.12);
  --mantine-color-blue-light-color: var(--mantine-color-blue-6);
  --mantine-color-blue-outline: var(--mantine-color-blue-6);
  --mantine-color-blue-outline-hover: rgba(34, 139, 230, 0.05);
  --mantine-color-cyan-text: var(--mantine-color-cyan-filled);
  --mantine-color-cyan-filled: var(--mantine-color-cyan-6);
  --mantine-color-cyan-filled-hover: var(--mantine-color-cyan-7);
  --mantine-color-cyan-light: rgba(21, 170, 191, 0.1);
  --mantine-color-cyan-light-hover: rgba(21, 170, 191, 0.12);
  --mantine-color-cyan-light-color: var(--mantine-color-cyan-6);
  --mantine-color-cyan-outline: var(--mantine-color-cyan-6);
  --mantine-color-cyan-outline-hover: rgba(21, 170, 191, 0.05);
  --mantine-color-teal-text: var(--mantine-color-teal-filled);
  --mantine-color-teal-filled: var(--mantine-color-teal-6);
  --mantine-color-teal-filled-hover: var(--mantine-color-teal-7);
  --mantine-color-teal-light: rgba(18, 184, 134, 0.1);
  --mantine-color-teal-light-hover: rgba(18, 184, 134, 0.12);
  --mantine-color-teal-light-color: var(--mantine-color-teal-6);
  --mantine-color-teal-outline: var(--mantine-color-teal-6);
  --mantine-color-teal-outline-hover: rgba(18, 184, 134, 0.05);
  --mantine-color-green-text: var(--mantine-color-green-filled);
  --mantine-color-green-filled: var(--mantine-color-green-6);
  --mantine-color-green-filled-hover: var(--mantine-color-green-7);
  --mantine-color-green-light: rgba(64, 192, 87, 0.1);
  --mantine-color-green-light-hover: rgba(64, 192, 87, 0.12);
  --mantine-color-green-light-color: var(--mantine-color-green-6);
  --mantine-color-green-outline: var(--mantine-color-green-6);
  --mantine-color-green-outline-hover: rgba(64, 192, 87, 0.05);
  --mantine-color-lime-text: var(--mantine-color-lime-filled);
  --mantine-color-lime-filled: var(--mantine-color-lime-6);
  --mantine-color-lime-filled-hover: var(--mantine-color-lime-7);
  --mantine-color-lime-light: rgba(130, 201, 30, 0.1);
  --mantine-color-lime-light-hover: rgba(130, 201, 30, 0.12);
  --mantine-color-lime-light-color: var(--mantine-color-lime-6);
  --mantine-color-lime-outline: var(--mantine-color-lime-6);
  --mantine-color-lime-outline-hover: rgba(130, 201, 30, 0.05);
  --mantine-color-yellow-text: var(--mantine-color-yellow-filled);
  --mantine-color-yellow-filled: var(--mantine-color-yellow-6);
  --mantine-color-yellow-filled-hover: var(--mantine-color-yellow-7);
  --mantine-color-yellow-light: rgba(250, 176, 5, 0.1);
  --mantine-color-yellow-light-hover: rgba(250, 176, 5, 0.12);
  --mantine-color-yellow-light-color: var(--mantine-color-yellow-6);
  --mantine-color-yellow-outline: var(--mantine-color-yellow-6);
  --mantine-color-yellow-outline-hover: rgba(250, 176, 5, 0.05);
  --mantine-color-orange-text: var(--mantine-color-orange-filled);
  --mantine-color-orange-filled: var(--mantine-color-orange-6);
  --mantine-color-orange-filled-hover: var(--mantine-color-orange-7);
  --mantine-color-orange-light: rgba(253, 126, 20, 0.1);
  --mantine-color-orange-light-hover: rgba(253, 126, 20, 0.12);
  --mantine-color-orange-light-color: var(--mantine-color-orange-6);
  --mantine-color-orange-outline: var(--mantine-color-orange-6);
  --mantine-color-orange-outline-hover: rgba(253, 126, 20, 0.05);
}

.m_d57069b5 {
  --scrollarea-scrollbar-size: calc(0.75rem * var(--mantine-scale));

  position: relative;
  overflow: hidden;
}

.m_c0783ff9 {
  scrollbar-width: none;
  overscroll-behavior: var(--scrollarea-over-scroll-behavior);
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
  width: 100%;
  height: 100%;
}

.m_c0783ff9::-webkit-scrollbar {
    display: none;
  }

.m_c0783ff9:where([data-scrollbars='xy'], [data-scrollbars='y']):where(
        [data-offset-scrollbars='xy'],
        [data-offset-scrollbars='y'],
        [data-offset-scrollbars='present']
      ):where([data-vertical-hidden]) {
        padding-inline-end: 0;
        padding-inline-start: 0;
      }

.m_c0783ff9:where([data-scrollbars='xy'], [data-scrollbars='y']):where(
        [data-offset-scrollbars='xy'],
        [data-offset-scrollbars='y'],
        [data-offset-scrollbars='present']
      ):not([data-vertical-hidden]) {
        padding-inline-end: var(--scrollarea-scrollbar-size);
        padding-inline-start: unset;
      }

.m_c0783ff9:where([data-scrollbars='xy'], [data-scrollbars='x']):where(
        [data-offset-scrollbars='xy'],
        [data-offset-scrollbars='x'],
        [data-offset-scrollbars='present']
      ):where([data-horizontal-hidden]) {
        padding-bottom: 0;
      }

.m_c0783ff9:where([data-scrollbars='xy'], [data-scrollbars='x']):where(
        [data-offset-scrollbars='xy'],
        [data-offset-scrollbars='x'],
        [data-offset-scrollbars='present']
      ):not([data-horizontal-hidden]) {
        padding-bottom: var(--scrollarea-scrollbar-size);
      }

.m_f8f631dd {
  min-width: 100%;
  display: table;
}

.m_c44ba933 {
  user-select: none;
  touch-action: none;
  box-sizing: border-box;
  transition:
    background-color 150ms ease,
    opacity 150ms ease;

  padding: calc(var(--scrollarea-scrollbar-size) / 5);
  display: flex;
  background-color: transparent;
  flex-direction: row;
}

@media (hover: hover) {
    :where([data-mantine-color-scheme='light']) .m_c44ba933:hover {
      background-color: var(--mantine-color-gray-0);
  }

      :where([data-mantine-color-scheme='light']) .m_c44ba933:hover > .m_d8b5e363 {
        background-color: rgba(0, 0, 0, 0.5);
      }

    :where([data-mantine-color-scheme='dark']) .m_c44ba933:hover {
      background-color: var(--mantine-color-dark-8);
  }

      :where([data-mantine-color-scheme='dark']) .m_c44ba933:hover > .m_d8b5e363 {
        background-color: rgba(255, 255, 255, 0.5);
      }
}

@media (hover: none) {
    :where([data-mantine-color-scheme='light']) .m_c44ba933:active {
      background-color: var(--mantine-color-gray-0);
  }

      :where([data-mantine-color-scheme='light']) .m_c44ba933:active > .m_d8b5e363 {
        background-color: rgba(0, 0, 0, 0.5);
      }

    :where([data-mantine-color-scheme='dark']) .m_c44ba933:active {
      background-color: var(--mantine-color-dark-8);
  }

      :where([data-mantine-color-scheme='dark']) .m_c44ba933:active > .m_d8b5e363 {
        background-color: rgba(255, 255, 255, 0.5);
      }
}

.m_c44ba933:where([data-hidden], [data-state='hidden']) {
    display: none;
  }

.m_c44ba933:where([data-orientation='vertical']) {
    width: var(--scrollarea-scrollbar-size);
    top: 0;
    bottom: var(--sa-corner-width);
    inset-inline-end: 0;
  }

.m_c44ba933:where([data-orientation='horizontal']) {
    height: var(--scrollarea-scrollbar-size);
    flex-direction: column;
    bottom: 0;
    inset-inline-start: 0;
    inset-inline-end: var(--sa-corner-width);
  }

.m_d8b5e363 {
  flex: 1;
  border-radius: var(--scrollarea-scrollbar-size);
  position: relative;
  transition: background-color 150ms ease;
  overflow: hidden;
  opacity: var(--thumb-opacity);
}

.m_d8b5e363::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 100%;
    height: 100%;
    min-width: calc(2.75rem * var(--mantine-scale));
    min-height: calc(2.75rem * var(--mantine-scale));
  }

:where([data-mantine-color-scheme='light']) .m_d8b5e363 {
    background-color: rgba(0, 0, 0, 0.4);
}

:where([data-mantine-color-scheme='dark']) .m_d8b5e363 {
    background-color: rgba(255, 255, 255, 0.4);
}

.m_21657268 {
  position: absolute;
  opacity: 0;
  transition: opacity 150ms ease;
  display: block;
  inset-inline-end: 0;
  bottom: 0;
}

:where([data-mantine-color-scheme='light']) .m_21657268 {
    background-color: var(--mantine-color-gray-0);
}

:where([data-mantine-color-scheme='dark']) .m_21657268 {
    background-color: var(--mantine-color-dark-8);
}

.m_21657268:where([data-hovered]) {
    opacity: 1;
  }

.m_21657268:where([data-hidden]) {
    display: none;
  }

.m_87cf2631 {
  background-color: transparent;
  cursor: pointer;
  border: 0;
  padding: 0;
  appearance: none;
  font-size: var(--mantine-font-size-md);
  text-align: left;
  text-decoration: none;
  color: inherit;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

  :where([dir="rtl"]) .m_87cf2631 {
    text-align: right;
}

.m_515a97f8 {
  border: 0;
  clip: rect(0 0 0 0);
  height: calc(0.0625rem * var(--mantine-scale));
  width: calc(0.0625rem * var(--mantine-scale));
  margin: calc(-0.0625rem * var(--mantine-scale));
  overflow: hidden;
  padding: 0;
  position: absolute;
  white-space: nowrap;
}

.m_1b7284a3 {
  --paper-radius: var(--mantine-radius-default);

  outline: 0;
  -webkit-tap-highlight-color: transparent;
  display: block;
  touch-action: manipulation;
  text-decoration: none;
  border-radius: var(--paper-radius);
  box-shadow: var(--paper-shadow);
  background-color: var(--mantine-color-body);
}

  [data-mantine-color-scheme='light'] .m_1b7284a3 {
    --paper-border-color: var(--mantine-color-gray-3);
}

  [data-mantine-color-scheme='dark'] .m_1b7284a3 {
    --paper-border-color: var(--mantine-color-dark-4);
}

  .m_1b7284a3:where([data-with-border]) {
    border: calc(0.0625rem * var(--mantine-scale)) solid var(--paper-border-color);
  }

.m_9814e45f {
  inset: 0;
  position: absolute;
  background: var(--overlay-bg, rgba(0, 0, 0, 0.6));
  -webkit-backdrop-filter: var(--overlay-filter);
  backdrop-filter: var(--overlay-filter);
  border-radius: var(--overlay-radius, 0);
  z-index: var(--overlay-z-index);
}

  .m_9814e45f:where([data-fixed]) {
    position: fixed;
  }

  .m_9814e45f:where([data-center]) {
    display: flex;
    align-items: center;
    justify-content: center;
  }

.m_38a85659 {
  position: absolute;
  border: 1px solid var(--popover-border-color);
  padding: var(--mantine-spacing-sm) var(--mantine-spacing-md);
  box-shadow: var(--popover-shadow, none);
  border-radius: var(--popover-radius, var(--mantine-radius-default));
}

  .m_38a85659:where([data-fixed]) {
    position: fixed;
  }

  .m_38a85659:focus {
    outline: none;
  }

  :where([data-mantine-color-scheme='light']) .m_38a85659 {
    --popover-border-color: var(--mantine-color-gray-2);
    background-color: var(--mantine-color-white);
}

  :where([data-mantine-color-scheme='dark']) .m_38a85659 {
    --popover-border-color: var(--mantine-color-dark-4);
    background-color: var(--mantine-color-dark-6);
}

.m_a31dc6c1 {
  background-color: inherit;
  border: 1px solid var(--popover-border-color);
  z-index: 1;
}

.m_3d7bc908 {
  position: fixed;
  inset: 0;
}

.m_5ae2e3c {
  --loader-size-xs: calc(1.125rem * var(--mantine-scale));
  --loader-size-sm: calc(1.375rem * var(--mantine-scale));
  --loader-size-md: calc(2.25rem * var(--mantine-scale));
  --loader-size-lg: calc(2.75rem * var(--mantine-scale));
  --loader-size-xl: calc(3.625rem * var(--mantine-scale));
  --loader-size: var(--loader-size-md);
  --loader-color: var(--mantine-primary-color-filled);
}

/* ----- Bars loader ----- */
@keyframes m_5d2b3b9d {
  0% {
    transform: scale(0.6);
    opacity: 0;
  }

  50%,
  100% {
    transform: scale(1);
  }
}

.m_7a2bd4cd {
  position: relative;
  width: var(--loader-size);
  height: var(--loader-size);
  display: flex;
  gap: calc(var(--loader-size) / 5);
}

.m_870bb79 {
  flex: 1;
  background: var(--loader-color);
  animation: m_5d2b3b9d 1.2s cubic-bezier(0, 0.5, 0.5, 1) infinite;
  border-radius: calc(0.125rem * var(--mantine-scale));
}

.m_870bb79:nth-of-type(1) {
    animation-delay: -240ms;
  }

.m_870bb79:nth-of-type(2) {
    animation-delay: -120ms;
  }

.m_870bb79:nth-of-type(3) {
    animation-delay: 0;
  }

/* ----- Dots loader ----- */
@keyframes m_aac34a1 {
  0%,
  100% {
    transform: scale(1);
    opacity: 1;
  }

  50% {
    transform: scale(0.6);
    opacity: 0.5;
  }
}

.m_4e3f22d7 {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: calc(var(--loader-size) / 10);
  position: relative;
  width: var(--loader-size);
  height: var(--loader-size);
}

.m_870c4af {
  width: calc(var(--loader-size) / 3 - var(--loader-size) / 15);
  height: calc(var(--loader-size) / 3 - var(--loader-size) / 15);
  border-radius: 50%;
  background: var(--loader-color);
  animation: m_aac34a1 0.8s infinite linear;
}

.m_870c4af:nth-child(2) {
    animation-delay: 0.4s;
  }

/* ----- Oval loader ----- */
@keyframes m_f8e89c4b {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}

.m_b34414df {
  display: inline-block;
  width: var(--loader-size);
  height: var(--loader-size);
}

.m_b34414df::after {
    content: '';
    display: block;
    width: var(--loader-size);
    height: var(--loader-size);
    border-radius: calc(625rem * var(--mantine-scale));
    border-width: calc(var(--loader-size) / 8);
    border-style: solid;
    border-color: var(--loader-color) var(--loader-color) var(--loader-color) transparent;
    animation: m_f8e89c4b 1.2s linear infinite;
  }

.m_8d3f4000 {
  --ai-size-xs: calc(1.125rem * var(--mantine-scale));
  --ai-size-sm: calc(1.375rem * var(--mantine-scale));
  --ai-size-md: calc(1.75rem * var(--mantine-scale));
  --ai-size-lg: calc(2.125rem * var(--mantine-scale));
  --ai-size-xl: calc(2.75rem * var(--mantine-scale));

  --ai-size-input-xs: calc(1.875rem * var(--mantine-scale));
  --ai-size-input-sm: calc(2.25rem * var(--mantine-scale));
  --ai-size-input-md: calc(2.625rem * var(--mantine-scale));
  --ai-size-input-lg: calc(3.125rem * var(--mantine-scale));
  --ai-size-input-xl: calc(3.75rem * var(--mantine-scale));

  --ai-size: var(--ai-size-md);
  --ai-color: var(--mantine-color-white);

  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  user-select: none;
  overflow: hidden;

  width: var(--ai-size);
  height: var(--ai-size);
  min-width: var(--ai-size);
  min-height: var(--ai-size);
  border-radius: var(--ai-radius, var(--mantine-radius-default));
  background: var(--ai-bg, var(--mantine-primary-color-filled));
  color: var(--ai-color, var(--mantine-color-white));
  border: var(--ai-bd, calc(0.0625rem * var(--mantine-scale)) solid transparent);
  cursor: pointer;
}

  @media (hover: hover) {
    .m_8d3f4000:hover:where(:not([data-loading], :disabled, [data-disabled])) {
      background-color: var(--ai-hover, var(--mantine-primary-color-filled-hover));
      color: var(--ai-hover-color, var(--ai-color));
    }
}

  @media (hover: none) {
    .m_8d3f4000:active:where(:not([data-loading], :disabled, [data-disabled])) {
      background-color: var(--ai-hover, var(--mantine-primary-color-filled-hover));
      color: var(--ai-hover-color, var(--ai-color));
    }
}

  .m_8d3f4000[data-loading] {
    cursor: not-allowed;
  }

  .m_8d3f4000[data-loading] .m_8d3afb97 {
      opacity: 0;
      transform: translateY(100%);
    }

  .m_8d3f4000:where(:disabled:not([data-loading]), [data-disabled]:not([data-loading])) {
    cursor: not-allowed;
    border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  }

  :where([data-mantine-color-scheme='light']) .m_8d3f4000:where(:disabled:not([data-loading]), [data-disabled]:not([data-loading])) {
      background-color: var(--mantine-color-gray-1);
      color: var(--mantine-color-gray-5);
}

  :where([data-mantine-color-scheme='dark']) .m_8d3f4000:where(:disabled:not([data-loading]), [data-disabled]:not([data-loading])) {
      background-color: var(--mantine-color-dark-6);
      color: var(--mantine-color-dark-3);
}

  .m_8d3f4000:where(:disabled:not([data-loading]), [data-disabled]:not([data-loading])):active {
      transform: none;
    }

.m_302b9fb1 {
  inset: calc(-0.0625rem * var(--mantine-scale));
  position: absolute;
  border-radius: var(--ai-radius, var(--mantine-radius-default));
  display: flex;
  align-items: center;
  justify-content: center;
}

:where([data-mantine-color-scheme='light']) .m_302b9fb1 {
    background-color: rgba(255, 255, 255, 0.15);
}

:where([data-mantine-color-scheme='dark']) .m_302b9fb1 {
    background-color: rgba(0, 0, 0, 0.15);
}

.m_1a0f1b21 {
  --ai-border-width: calc(0.0625rem * var(--mantine-scale));
  display: flex;
}

.m_1a0f1b21 :where(*):focus {
      position: relative;
      z-index: 1;
    }

.m_1a0f1b21[data-orientation='horizontal'] {
    flex-direction: row;
  }

.m_1a0f1b21[data-orientation='horizontal'] .m_8d3f4000:not(:only-child):first-child, .m_1a0f1b21[data-orientation='horizontal'] .m_437b6484:not(:only-child):first-child {
        border-end-end-radius: 0;
        border-start-end-radius: 0;
        border-inline-end-width: calc(var(--ai-border-width) / 2);
      }

.m_1a0f1b21[data-orientation='horizontal'] .m_8d3f4000:not(:only-child):last-child, .m_1a0f1b21[data-orientation='horizontal'] .m_437b6484:not(:only-child):last-child {
        border-end-start-radius: 0;
        border-start-start-radius: 0;
        border-inline-start-width: calc(var(--ai-border-width) / 2);
      }

.m_1a0f1b21[data-orientation='horizontal'] .m_8d3f4000:not(:only-child):not(:first-child):not(:last-child), .m_1a0f1b21[data-orientation='horizontal'] .m_437b6484:not(:only-child):not(:first-child):not(:last-child) {
        border-radius: 0;
        border-inline-width: calc(var(--ai-border-width) / 2);
      }

.m_1a0f1b21[data-orientation='vertical'] {
    flex-direction: column;
  }

.m_1a0f1b21[data-orientation='vertical'] .m_8d3f4000:not(:only-child):first-child, .m_1a0f1b21[data-orientation='vertical'] .m_437b6484:not(:only-child):first-child {
        border-end-start-radius: 0;
        border-end-end-radius: 0;
        border-bottom-width: calc(var(--ai-border-width) / 2);
      }

.m_1a0f1b21[data-orientation='vertical'] .m_8d3f4000:not(:only-child):last-child, .m_1a0f1b21[data-orientation='vertical'] .m_437b6484:not(:only-child):last-child {
        border-start-start-radius: 0;
        border-start-end-radius: 0;
        border-top-width: calc(var(--ai-border-width) / 2);
      }

.m_1a0f1b21[data-orientation='vertical'] .m_8d3f4000:not(:only-child):not(:first-child):not(:last-child), .m_1a0f1b21[data-orientation='vertical'] .m_437b6484:not(:only-child):not(:first-child):not(:last-child) {
        border-radius: 0;
        border-bottom-width: calc(var(--ai-border-width) / 2);
        border-top-width: calc(var(--ai-border-width) / 2);
      }

.m_8d3afb97 {
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    transform 150ms ease,
    opacity 100ms ease;
  width: 100%;
  height: 100%;
}

.m_437b6484 {
  --section-height-xs: calc(1.125rem * var(--mantine-scale));
  --section-height-sm: calc(1.375rem * var(--mantine-scale));
  --section-height-md: calc(1.75rem * var(--mantine-scale));
  --section-height-lg: calc(2.125rem * var(--mantine-scale));
  --section-height-xl: calc(2.75rem * var(--mantine-scale));

  --section-height-input-xs: calc(1.875rem * var(--mantine-scale));
  --section-height-input-sm: calc(2.25rem * var(--mantine-scale));
  --section-height-input-md: calc(2.625rem * var(--mantine-scale));
  --section-height-input-lg: calc(3.125rem * var(--mantine-scale));
  --section-height-input-xl: calc(3.75rem * var(--mantine-scale));

  --section-padding-x-xs: calc(0.375rem * var(--mantine-scale));
  --section-padding-x-sm: calc(0.5rem * var(--mantine-scale));
  --section-padding-x-md: calc(0.625rem * var(--mantine-scale));
  --section-padding-x-lg: calc(0.75rem * var(--mantine-scale));
  --section-padding-x-xl: calc(1rem * var(--mantine-scale));

  --section-height: var(--section-height-sm);
  --section-padding-x: var(--section-padding-x-sm);
  --section-color: var(--mantine-color-white);

  font-weight: 600;
  width: auto;
  border-radius: var(--section-radius, var(--mantine-radius-default));
  font-size: var(--section-fz, var(--mantine-font-size-sm));
  background: var(--section-bg, var(--mantine-primary-color-filled));
  border: var(--section-bd, calc(0.0625rem * var(--mantine-scale)) solid transparent);
  color: var(--section-color, var(--mantine-color-white));
  height: var(--section-height, var(--section-height-sm));
  padding-inline: var(--section-padding-x, var(--section-padding-x-sm));
  vertical-align: middle;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.m_86a44da5 {
  --cb-size-xs: calc(1.125rem * var(--mantine-scale));
  --cb-size-sm: calc(1.375rem * var(--mantine-scale));
  --cb-size-md: calc(1.75rem * var(--mantine-scale));
  --cb-size-lg: calc(2.125rem * var(--mantine-scale));
  --cb-size-xl: calc(2.75rem * var(--mantine-scale));

  --cb-size: var(--cb-size-md);
  --cb-icon-size: 70%;
  --cb-radius: var(--mantine-radius-default);

  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  user-select: none;

  width: var(--cb-size);
  height: var(--cb-size);
  min-width: var(--cb-size);
  min-height: var(--cb-size);
  border-radius: var(--cb-radius);
}

  :where([data-mantine-color-scheme='light']) .m_86a44da5 {
    color: var(--mantine-color-gray-7);
}

  :where([data-mantine-color-scheme='dark']) .m_86a44da5 {
    color: var(--mantine-color-dark-1);
}

  .m_86a44da5[data-disabled],
  .m_86a44da5:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

@media (hover: hover) {
    :where([data-mantine-color-scheme='light']) .m_220c80f2:where(:not([data-disabled], :disabled)):hover {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_220c80f2:where(:not([data-disabled], :disabled)):hover {
      background-color: var(--mantine-color-dark-6);
  }
}

@media (hover: none) {
    :where([data-mantine-color-scheme='light']) .m_220c80f2:where(:not([data-disabled], :disabled)):active {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_220c80f2:where(:not([data-disabled], :disabled)):active {
      background-color: var(--mantine-color-dark-6);
  }
}

.m_4081bf90 {
  display: flex;
  flex-direction: row;
  flex-wrap: var(--group-wrap, wrap);
  justify-content: var(--group-justify, flex-start);
  align-items: var(--group-align, center);
  gap: var(--group-gap, var(--mantine-spacing-md));
}

  .m_4081bf90:where([data-grow]) > * {
      flex-grow: 1;
      max-width: var(--group-child-width);
    }

.m_615af6c9 {
  line-height: 1;
  padding: 0;
  margin: 0;
  font-weight: 400;
  font-size: var(--mantine-font-size-md);
}

.m_b5489c3c {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--mb-padding, var(--mantine-spacing-md));
  padding-inline-end: calc(var(--mb-padding, var(--mantine-spacing-md)) - calc(0.3125rem * var(--mantine-scale)));
  position: sticky;
  top: 0;
  background-color: var(--mantine-color-body);
  z-index: 1000;
  min-height: calc(3.75rem * var(--mantine-scale));
  transition: padding-inline-end 100ms;
}

.m_60c222c7 {
  position: fixed;
  width: 100%;
  top: 0;
  bottom: 0;
  z-index: var(--mb-z-index);
  pointer-events: none;
}

.m_fd1ab0aa {
  pointer-events: all;
  box-shadow: var(--mb-shadow, var(--mantine-shadow-xl));
}

.m_fd1ab0aa [data-mantine-scrollbar] {
    z-index: 1001;
  }

[data-offset-scrollbars] .m_fd1ab0aa:has([data-mantine-scrollbar]) .m_b5489c3c {
    padding-inline-end: calc(var(--mb-padding, var(--mantine-spacing-md)) + calc(0.3125rem * var(--mantine-scale)));
  }

.m_606cb269 {
  margin-inline-start: auto;
}

.m_5df29311 {
  padding: var(--mb-padding, var(--mantine-spacing-md));
  padding-top: var(--mb-padding, var(--mantine-spacing-md));
}

.m_5df29311:where(:not(:only-child)) {
    padding-top: 0;
  }

.m_6c018570 {
  position: relative;
  margin-top: var(--input-margin-top, 0rem);
  margin-bottom: var(--input-margin-bottom, 0rem);

  --input-height-xs: calc(1.875rem * var(--mantine-scale));
  --input-height-sm: calc(2.25rem * var(--mantine-scale));
  --input-height-md: calc(2.625rem * var(--mantine-scale));
  --input-height-lg: calc(3.125rem * var(--mantine-scale));
  --input-height-xl: calc(3.75rem * var(--mantine-scale));

  --input-padding-y-xs: calc(0.3125rem * var(--mantine-scale));
  --input-padding-y-sm: calc(0.375rem * var(--mantine-scale));
  --input-padding-y-md: calc(0.5rem * var(--mantine-scale));
  --input-padding-y-lg: calc(0.625rem * var(--mantine-scale));
  --input-padding-y-xl: calc(0.8125rem * var(--mantine-scale));

  --input-height: var(--input-height-sm);
  --input-radius: var(--mantine-radius-default);

  --input-cursor: text;
  --input-text-align: left;
  --input-line-height: calc(var(--input-height) - calc(0.125rem * var(--mantine-scale)));
  --input-padding: calc(var(--input-height) / 3);
  --input-padding-inline-start: var(--input-padding);
  --input-padding-inline-end: var(--input-padding);
  --input-placeholder-color: var(--mantine-color-placeholder);
  --input-color: var(--mantine-color-text);

  --input-left-section-size: var(--input-left-section-width, calc(var(--input-height) - calc(0.125rem * var(--mantine-scale))));

  --input-right-section-size: var(
    --input-right-section-width,
    calc(var(--input-height) - calc(0.125rem * var(--mantine-scale)))
  );

  --input-size: var(--input-height);

  --section-y: calc(0.0625rem * var(--mantine-scale));
  --left-section-start: calc(0.0625rem * var(--mantine-scale));
  --left-section-border-radius: var(--input-radius) 0 0 var(--input-radius);

  --right-section-end: calc(0.0625rem * var(--mantine-scale));
  --right-section-border-radius: 0 var(--input-radius) var(--input-radius) 0;
}

  .m_6c018570[data-variant='unstyled'] {
    --input-padding: 0;
    --input-padding-y: 0;
    --input-padding-inline-start: 0;
    --input-padding-inline-end: 0;
  }

  .m_6c018570[data-pointer] {
    --input-cursor: pointer;
  }

  .m_6c018570[data-multiline] {
    --input-padding-y-xs: calc(0.28125rem * var(--mantine-scale));
    --input-padding-y-sm: calc(0.34375rem * var(--mantine-scale));
    --input-padding-y-md: calc(0.4375rem * var(--mantine-scale));
    --input-padding-y-lg: calc(0.59375rem * var(--mantine-scale));
    --input-padding-y-xl: calc(0.8125rem * var(--mantine-scale));

    --input-size: auto;
    --input-line-height: var(--mantine-line-height);
    --input-padding-y: var(--input-padding-y-sm);
  }

  .m_6c018570[data-with-left-section] {
    --input-padding-inline-start: var(--input-left-section-size);
  }

  .m_6c018570[data-with-right-section] {
    --input-padding-inline-end: var(--input-right-section-size);
  }

  [data-mantine-color-scheme='light'] .m_6c018570 {
    --input-disabled-bg: var(--mantine-color-gray-1);
    --input-disabled-color: var(--mantine-color-gray-6);
}

  [data-mantine-color-scheme='light'] .m_6c018570[data-variant='default'] {
      --input-bd: var(--mantine-color-gray-4);
      --input-bg: var(--mantine-color-white);
      --input-bd-focus: var(--mantine-primary-color-filled);
    }

  [data-mantine-color-scheme='light'] .m_6c018570[data-variant='filled'] {
      --input-bd: transparent;
      --input-bg: var(--mantine-color-gray-1);
      --input-bd-focus: var(--mantine-primary-color-filled);
    }

  [data-mantine-color-scheme='light'] .m_6c018570[data-variant='unstyled'] {
      --input-bd: transparent;
      --input-bg: transparent;
      --input-bd-focus: transparent;
    }

  [data-mantine-color-scheme='dark'] .m_6c018570 {
    --input-disabled-bg: var(--mantine-color-dark-6);
    --input-disabled-color: var(--mantine-color-dark-2);
}

  [data-mantine-color-scheme='dark'] .m_6c018570[data-variant='default'] {
      --input-bd: var(--mantine-color-dark-4);
      --input-bg: var(--mantine-color-dark-6);
      --input-bd-focus: var(--mantine-primary-color-filled);
    }

  [data-mantine-color-scheme='dark'] .m_6c018570[data-variant='filled'] {
      --input-bd: transparent;
      --input-bg: var(--mantine-color-dark-5);
      --input-bd-focus: var(--mantine-primary-color-filled);
    }

  [data-mantine-color-scheme='dark'] .m_6c018570[data-variant='unstyled'] {
      --input-bd: transparent;
      --input-bg: transparent;
      --input-bd-focus: transparent;
    }

  [data-mantine-color-scheme] .m_6c018570[data-error]:not([data-variant='unstyled']) {
      --input-bd: var(--mantine-color-error);
    }

  [data-mantine-color-scheme] .m_6c018570[data-error] {

    --input-color: var(--mantine-color-error);
    --input-placeholder-color: var(--mantine-color-error);
    --input-section-color: var(--mantine-color-error);
}

  :where([dir="rtl"]) .m_6c018570 {
    --input-text-align: right;
    --left-section-border-radius: 0 var(--input-radius) var(--input-radius) 0;
    --right-section-border-radius: var(--input-radius) 0 0 var(--input-radius);
}

.m_8fb7ebe7 {
  -webkit-tap-highlight-color: transparent;
  appearance: none;
  resize: var(--input-resize, none);
  display: block;
  width: 100%;
  transition: border-color 100ms ease;

  text-align: var(--input-text-align);
  color: var(--input-color);
  border: calc(0.0625rem * var(--mantine-scale)) solid var(--input-bd);
  background-color: var(--input-bg);
  font-family: var(--input-font-family, var(--mantine-font-family));
  height: var(--input-size);
  min-height: var(--input-height);
  line-height: var(--input-line-height);
  font-size: var(--input-fz, var(--input-fz, var(--mantine-font-size-sm)));
  border-radius: var(--input-radius);
  padding-inline-start: var(--input-padding-inline-start);
  padding-inline-end: var(--input-padding-inline-end);
  padding-top: var(--input-padding-y, 0rem);
  padding-bottom: var(--input-padding-y, 0rem);
  cursor: var(--input-cursor);
  overflow: var(--input-overflow);
}

/* Used as data attribute in Textarea component, does not have associated prop on the Input component */

.m_8fb7ebe7[data-no-overflow] {
    --input-overflow: hidden;
  }

/* Used as data attribute in JsonInput component, does not have associated prop on the Input component */

.m_8fb7ebe7[data-monospace] {
    --input-font-family: var(--mantine-font-family-monospace);
    --input-fz: calc(var(--input-fz, var(--mantine-font-size-sm)) - calc(0.125rem * var(--mantine-scale)));
  }

.m_8fb7ebe7:focus,
  .m_8fb7ebe7:focus-within {
    outline: none;
    --input-bd: var(--input-bd-focus);
  }

[data-error] .m_8fb7ebe7:focus, [data-error] .m_8fb7ebe7:focus-within {
      --input-bd: var(--mantine-color-error);
    }

.m_8fb7ebe7::placeholder {
    color: var(--input-placeholder-color);
    opacity: 1;
  }

.m_8fb7ebe7::-webkit-inner-spin-button,
  .m_8fb7ebe7::-webkit-outer-spin-button,
  .m_8fb7ebe7::-webkit-search-decoration,
  .m_8fb7ebe7::-webkit-search-cancel-button,
  .m_8fb7ebe7::-webkit-search-results-button,
  .m_8fb7ebe7::-webkit-search-results-decoration {
    appearance: none;
  }

.m_8fb7ebe7[type='number'] {
    -moz-appearance: textfield;
  }

.m_8fb7ebe7:disabled,
  .m_8fb7ebe7[data-disabled] {
    cursor: not-allowed;
    opacity: 0.6;
    background-color: var(--input-disabled-bg);
    color: var(--input-disabled-color);
  }

/* Required to be a separate selector to work in Firefox, can be merged with &:disabled once :has is supported */

.m_8fb7ebe7:has(input:disabled) {
    cursor: not-allowed;
    opacity: 0.6;
    background-color: var(--input-disabled-bg);
    color: var(--input-disabled-color);
  }

.m_82577fc2 {
  pointer-events: var(--section-pointer-events);
  position: absolute;
  z-index: 1;
  inset-inline-start: var(--section-start);
  inset-inline-end: var(--section-end);
  bottom: var(--section-y);
  top: var(--section-y);
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--section-size);
  border-radius: var(--section-border-radius);
  color: var(--input-section-color, var(--mantine-color-dimmed));
}

.m_82577fc2[data-position='right'] {
    --section-pointer-events: var(--input-right-section-pointer-events);
    --section-end: var(--right-section-end);
    --section-size: var(--input-right-section-size);
    --section-border-radius: var(--right-section-border-radius);
  }

.m_82577fc2[data-position='left'] {
    --section-pointer-events: var(--input-left-section-pointer-events);
    --section-start: var(--left-section-start);
    --section-size: var(--input-left-section-size);
    --section-border-radius: var(--left-section-border-radius);
  }

/* ----- Input.Placeholder ----- */
.m_88bacfd0 {
  color: var(--input-placeholder-color, var(--mantine-color-placeholder));
}
[data-error] .m_88bacfd0 {
    --input-placeholder-color: var(--input-color, var(--mantine-color-placeholder));
  }

/* ----- Input.Wrapper ----- */
.m_46b77525 {
  line-height: var(--mantine-line-height);
}

.m_8fdc1311 {
  display: inline-block;
  font-weight: 500;
  word-break: break-word;
  cursor: default;
  -webkit-tap-highlight-color: transparent;
  font-size: var(--input-label-size, var(--mantine-font-size-sm));
}

.m_78a94662 {
  color: var(--input-asterisk-color, var(--mantine-color-error));
}

.m_8f816625,
.m_fe47ce59 {
  word-wrap: break-word;
  line-height: 1.2;
  display: block;
  margin: 0;
  padding: 0;
}

.m_8f816625 {
  color: var(--mantine-color-error);
  font-size: var(--input-error-size, calc(var(--mantine-font-size-sm) - calc(0.125rem * var(--mantine-scale))));
}

.m_fe47ce59 {
  color: var(--mantine-color-dimmed);
  font-size: var(--input-description-size, calc(var(--mantine-font-size-sm) - calc(0.125rem * var(--mantine-scale))));
}

.m_8bffd616 {
  display: flex;
}

.m_96b553a6 {
  --transition-duration: 150ms;

  top: 0;
  left: 0;
  position: absolute;
  z-index: 0;
  transition-property: transform, width, height;
  transition-timing-function: ease;
  transition-duration: 0ms;
}

  .m_96b553a6:where([data-initialized]) {
    transition-duration: var(--transition-duration);
  }

  .m_96b553a6:where([data-hidden]) {
    background-color: red;
    display: none;
  }

.m_9bdbb667 {
  --accordion-radius: var(--mantine-radius-default);
}

.m_df78851f {
  word-break: break-word;
}

.m_4ba554d4 {
  padding: var(--mantine-spacing-md);
  padding-top: calc(var(--mantine-spacing-xs) / 2);
}

.m_8fa820a0 {
  margin: 0;
  padding: 0;
}

.m_4ba585b8 {
  width: 100%;
  display: flex;
  align-items: center;
  flex-direction: row-reverse;
  padding-inline: var(--mantine-spacing-md);
  opacity: 1;
  cursor: pointer;
  background-color: transparent;
}

.m_4ba585b8:where([data-chevron-position='left']) {
    flex-direction: row;
    padding-inline-start: 0;
  }

:where([data-mantine-color-scheme='light']) .m_4ba585b8 {
    color: var(--mantine-color-black);
}

:where([data-mantine-color-scheme='dark']) .m_4ba585b8 {
    color: var(--mantine-color-dark-0);
}

.m_4ba585b8:where(:disabled, [data-disabled]) {
    opacity: 0.4;
    cursor: not-allowed;
  }

@media (hover: hover) {
      :where([data-mantine-color-scheme='light']) .m_6939a5e9:where(:not(:disabled, [data-disabled])):hover, :where([data-mantine-color-scheme='light']) .m_4271d21b:where(:not(:disabled, [data-disabled])):hover {
        background-color: var(--mantine-color-gray-0);
  }

      :where([data-mantine-color-scheme='dark']) .m_6939a5e9:where(:not(:disabled, [data-disabled])):hover, :where([data-mantine-color-scheme='dark']) .m_4271d21b:where(:not(:disabled, [data-disabled])):hover {
        background-color: var(--mantine-color-dark-6);
  }
}

@media (hover: none) {
      :where([data-mantine-color-scheme='light']) .m_6939a5e9:where(:not(:disabled, [data-disabled])):active, :where([data-mantine-color-scheme='light']) .m_4271d21b:where(:not(:disabled, [data-disabled])):active {
        background-color: var(--mantine-color-gray-0);
  }

      :where([data-mantine-color-scheme='dark']) .m_6939a5e9:where(:not(:disabled, [data-disabled])):active, :where([data-mantine-color-scheme='dark']) .m_4271d21b:where(:not(:disabled, [data-disabled])):active {
        background-color: var(--mantine-color-dark-6);
  }
}

.m_df3ffa0f {
  color: inherit;
  font-weight: 400;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-top: var(--mantine-spacing-sm);
  padding-bottom: var(--mantine-spacing-sm);
}

.m_3f35ae96 {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  transition: transform var(--accordion-transition-duration, 200ms) ease;
  width: var(--accordion-chevron-size, calc(0.9375rem * var(--mantine-scale)));
  min-width: var(--accordion-chevron-size, calc(0.9375rem * var(--mantine-scale)));
  transform: rotate(0deg);
}

.m_3f35ae96:where([data-rotate]) {
    transform: rotate(180deg);
  }

.m_3f35ae96:where([data-position='left']) {
    margin-inline-end: var(--mantine-spacing-md);
    margin-inline-start: var(--mantine-spacing-md);
  }

.m_9bd771fe {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-inline-end: var(--mantine-spacing-sm);
}

.m_9bd771fe:where([data-chevron-position='left']) {
    margin-inline-end: 0;
    margin-inline-start: var(--mantine-spacing-lg);
  }

:where([data-mantine-color-scheme='light']) .m_9bd7b098 {
    --item-border-color: var(--mantine-color-gray-3);
    --item-filled-color: var(--mantine-color-gray-0);
}

:where([data-mantine-color-scheme='dark']) .m_9bd7b098 {
    --item-border-color: var(--mantine-color-dark-4);
    --item-filled-color: var(--mantine-color-dark-6);
}

.m_fe19b709 {
  border-bottom: 1px solid var(--item-border-color);
}

.m_1f921b3b {
  border: 1px solid var(--item-border-color);
  transition: background-color 150ms ease;
}

.m_1f921b3b:where([data-active]) {
    background-color: var(--item-filled-color);
  }

.m_1f921b3b:first-of-type {
    border-start-start-radius: var(--accordion-radius);
    border-start-end-radius: var(--accordion-radius);
  }

.m_1f921b3b:first-of-type > [data-accordion-control] {
      border-start-start-radius: var(--accordion-radius);
      border-start-end-radius: var(--accordion-radius);
    }

.m_1f921b3b:last-of-type {
    border-end-start-radius: var(--accordion-radius);
    border-end-end-radius: var(--accordion-radius);
  }

.m_1f921b3b:last-of-type > [data-accordion-control] {
      border-end-start-radius: var(--accordion-radius);
      border-end-end-radius: var(--accordion-radius);
    }

.m_1f921b3b + .m_1f921b3b {
    border-top: 0;
  }

.m_2cdf939a {
  border-radius: var(--accordion-radius);
}

.m_2cdf939a:where([data-active]) {
    background-color: var(--item-filled-color);
  }

.m_9f59b069 {
  background-color: var(--item-filled-color);
  border-radius: var(--accordion-radius);
  border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  transition: background-color 150ms ease;
}

.m_9f59b069[data-active] {
    border-color: var(--item-border-color);
  }

:where([data-mantine-color-scheme='light']) .m_9f59b069[data-active] {
      background-color: var(--mantine-color-white);
}

:where([data-mantine-color-scheme='dark']) .m_9f59b069[data-active] {
      background-color: var(--mantine-color-dark-7);
}

.m_9f59b069 + .m_9f59b069 {
    margin-top: var(--mantine-spacing-md);
  }

.m_7f854edf {
  position: fixed;
  z-index: var(--affix-z-index);
  inset-inline-start: var(--affix-left);
  inset-inline-end: var(--affix-right);
  top: var(--affix-top);
  bottom: var(--affix-bottom);
}

.m_66836ed3 {
  --alert-radius: var(--mantine-radius-default);
  --alert-bg: var(--mantine-primary-color-light);
  --alert-bd: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  --alert-color: var(--mantine-primary-color-light-color);

  padding: var(--mantine-spacing-md) var(--mantine-spacing-md);
  border-radius: var(--alert-radius);
  position: relative;
  overflow: hidden;
  background-color: var(--alert-bg);
  border: var(--alert-bd);
  color: var(--alert-color);
}

.m_a5d60502 {
  display: flex;
}

.m_667c2793 {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--mantine-spacing-xs);
}

.m_6a03f287 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--mantine-font-size-sm);
  font-weight: 700;
}

.m_6a03f287:where([data-with-close-button]) {
    padding-inline-end: var(--mantine-spacing-md);
  }

.m_698f4f23 {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}

.m_667f2a6a {
  line-height: 1;
  width: calc(1.25rem * var(--mantine-scale));
  height: calc(1.25rem * var(--mantine-scale));
  display: flex;
  align-items: center;
  justify-content: flex-start;
  margin-inline-end: var(--mantine-spacing-md);
  margin-top: calc(0.0625rem * var(--mantine-scale));
}

.m_7fa78076 {
  text-overflow: ellipsis;
  overflow: hidden;
  font-size: var(--mantine-font-size-sm);
}

:where([data-mantine-color-scheme='light']) .m_7fa78076 {
    color: var(--mantine-color-black);
}

:where([data-mantine-color-scheme='dark']) .m_7fa78076 {
    color: var(--mantine-color-white);
}

.m_7fa78076:where([data-variant='filled']) {
    color: var(--alert-color);
  }

.m_7fa78076:where([data-variant='white']) {
    color: var(--mantine-color-black);
  }

.m_87f54839 {
  width: calc(1.25rem * var(--mantine-scale));
  height: calc(1.25rem * var(--mantine-scale));
  color: var(--alert-color);
}

.m_b6d8b162 {
  -webkit-tap-highlight-color: transparent;
  text-decoration: none;
  font-size: var(--text-fz, var(--mantine-font-size-md));
  line-height: var(--text-lh, var(--mantine-line-height-md));
  font-weight: normal;
  margin: 0;
  padding: 0;
  color: var(--text-color);
}

  .m_b6d8b162:where([data-truncate]) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .m_b6d8b162:where([data-truncate='start']) {
    direction: rtl;
    text-align: right;
  }

  :where([dir="rtl"]) .m_b6d8b162:where([data-truncate='start']) {
      direction: ltr;
      text-align: left;
}

  .m_b6d8b162:where([data-variant='gradient']) {
    background-image: var(--text-gradient);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .m_b6d8b162:where([data-line-clamp]) {
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: var(--text-line-clamp);
    -webkit-box-orient: vertical;
  }

  .m_b6d8b162:where([data-inherit]) {
    line-height: inherit;
    font-weight: inherit;
    font-size: inherit;
  }

  .m_b6d8b162:where([data-inline]) {
    line-height: 1;
  }

.m_849cf0da {
  color: var(--mantine-color-anchor);
  text-decoration: none;
  appearance: none;
  border: none;
  display: inline;
  padding: 0;
  margin: 0;
  background-color: transparent;
  cursor: pointer;
}

  @media (hover: hover) {

  .m_849cf0da:where([data-underline='hover']):hover {
      text-decoration: underline;
  }
}

  @media (hover: none) {

  .m_849cf0da:where([data-underline='hover']):active {
      text-decoration: underline;
  }
}

  .m_849cf0da:where([data-underline='not-hover']) {
    text-decoration: underline;
  }

  @media (hover: hover) {

  .m_849cf0da:where([data-underline='not-hover']):hover {
      text-decoration: none;
  }
}

  @media (hover: none) {

  .m_849cf0da:where([data-underline='not-hover']):active {
      text-decoration: none;
  }
}

  .m_849cf0da:where([data-underline='always']) {
    text-decoration: underline;
  }

  .m_849cf0da:where([data-variant='gradient']),
    .m_849cf0da:where([data-variant='gradient']):hover {
      text-decoration: none;
    }

  .m_849cf0da:where([data-line-clamp]) {
    display: -webkit-box;
  }

.m_48204f9b {
  width: var(--slider-size);
  height: var(--slider-size);
  position: relative;
  border-radius: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}

  .m_48204f9b:focus-within {
    outline: 2px solid var(--mantine-primary-color-filled);
    outline-offset: calc(0.125rem * var(--mantine-scale));
  }

  .m_48204f9b {

  --slider-size: calc(3.75rem * var(--mantine-scale));
  --thumb-size: calc(var(--slider-size) / 5);
}

  :where([data-mantine-color-scheme='light']) .m_48204f9b {
    background-color: var(--mantine-color-gray-1);
}

  :where([data-mantine-color-scheme='dark']) .m_48204f9b {
    background-color: var(--mantine-color-dark-5);
}

.m_bb9cdbad {
  position: absolute;
  inset: calc(0.0625rem * var(--mantine-scale));
  border-radius: var(--slider-size);
  pointer-events: none;
}

.m_481dd586 {
  width: calc(0.125rem * var(--mantine-scale));
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(50% - 1px);
  transform: rotate(var(--angle));
}

.m_481dd586::before {
    content: '';
    position: absolute;
    top: calc(var(--thumb-size) / 3);
    left: calc(0.03125rem * var(--mantine-scale));
    width: calc(0.0625rem * var(--mantine-scale));
    height: calc(var(--thumb-size) / 1.5);
    transform: translate(-50%, -50%);
  }

:where([data-mantine-color-scheme='light']) .m_481dd586::before {
      background-color: var(--mantine-color-gray-4);
}

:where([data-mantine-color-scheme='dark']) .m_481dd586::before {
      background-color: var(--mantine-color-dark-3);
}

.m_481dd586[data-label]::after {
    min-width: calc(1.125rem * var(--mantine-scale));
    text-align: center;
    content: attr(data-label);
    position: absolute;
    top: calc(-1.5rem * var(--mantine-scale));
    left: calc(-0.4375rem * var(--mantine-scale));
    transform: rotate(calc(360deg - var(--angle)));
    font-size: var(--mantine-font-size-xs);
  }

.m_bc02ba3d {
  position: absolute;
  inset-block: 0;
  inset-inline-start: calc(50% - 1.5px);
  inset-inline-end: 0;
  height: 100%;
  width: calc(0.1875rem * var(--mantine-scale));
  outline: none;
  pointer-events: none;
}

.m_bc02ba3d::before {
    content: '';
    position: absolute;
    right: 0;
    top: 0;
    height: min(var(--thumb-size), calc(var(--slider-size) / 2));
    width: calc(0.1875rem * var(--mantine-scale));
  }

:where([data-mantine-color-scheme='light']) .m_bc02ba3d::before {
      background-color: var(--mantine-color-gray-7);
}

:where([data-mantine-color-scheme='dark']) .m_bc02ba3d::before {
      background-color: var(--mantine-color-dark-1);
}

.m_bb8e875b {
  font-size: var(--mantine-font-size-xs);
}

.m_89ab340[data-resizing] {
    --app-shell-transition-duration: 0ms !important;
  }
  .m_89ab340[data-disabled] {
    --app-shell-header-offset: 0rem !important;
    --app-shell-navbar-offset: 0rem !important;
    --app-shell-aside-offset: 0rem !important;
    --app-shell-footer-offset: 0rem !important;
  }
  [data-mantine-color-scheme='light'] .m_89ab340 {
    --app-shell-border-color: var(--mantine-color-gray-3);
}
  [data-mantine-color-scheme='dark'] .m_89ab340 {
    --app-shell-border-color: var(--mantine-color-dark-4);
}

.m_45252eee,
.m_9cdde9a,
.m_3b16f56b,
.m_8983817,
.m_3840c879 {
  transition-duration: var(--app-shell-transition-duration);
  transition-timing-function: var(--app-shell-transition-timing-function);
}

.m_45252eee,
.m_9cdde9a {
  position: fixed;
  display: flex;
  flex-direction: column;
  top: var(--app-shell-header-offset, 0rem);
  height: calc(
    100dvh - var(--app-shell-header-offset, 0rem) - var(--app-shell-footer-offset, 0rem)
  );
  background-color: var(--mantine-color-body);
  transition-property: transform, top, height;
}

:where([data-layout='alt']) .m_45252eee, :where([data-layout='alt']) .m_9cdde9a {
    top: 0rem;
    height: 100dvh;
  }

.m_45252eee {
  inset-inline-start: 0;
  width: var(--app-shell-navbar-width);
  transition-property: transform, top, height;
  transform: var(--app-shell-navbar-transform);
  z-index: var(--app-shell-navbar-z-index);
}

:where([dir="rtl"]) .m_45252eee {
    transform: var(--app-shell-navbar-transform-rtl);
}

.m_45252eee:where([data-with-border]) {
    border-inline-end: 1px solid var(--app-shell-border-color);
  }

.m_9cdde9a {
  inset-inline-end: 0;
  width: var(--app-shell-aside-width);
  transform: var(--app-shell-aside-transform);
  z-index: var(--app-shell-aside-z-index);
}

:where([dir="rtl"]) .m_9cdde9a {
    transform: var(--app-shell-aside-transform-rtl);
}

.m_9cdde9a:where([data-with-border]) {
    border-inline-start: 1px solid var(--app-shell-border-color);
  }

.m_8983817 {
  padding-inline-start: calc(var(--app-shell-navbar-offset, 0rem) + var(--app-shell-padding));
  padding-inline-end: calc(var(--app-shell-aside-offset, 0rem) + var(--app-shell-padding));
  padding-top: calc(var(--app-shell-header-offset, 0rem) + var(--app-shell-padding));
  padding-bottom: calc(var(--app-shell-footer-offset, 0rem) + var(--app-shell-padding));
  min-height: 100dvh;
  transition-property: padding;
}

.m_3b16f56b,
.m_3840c879 {
  position: fixed;
  inset-inline: 0;
  transition-property: transform, left, right;
  background-color: var(--mantine-color-body);
}

:where([data-layout='alt']) .m_3b16f56b, :where([data-layout='alt']) .m_3840c879 {
    inset-inline-start: var(--app-shell-navbar-offset, 0rem);
    inset-inline-end: var(--app-shell-aside-offset, 0rem);
  }

.m_3b16f56b {
  top: 0;
  height: var(--app-shell-header-height);
  background-color: var(--mantine-color-body);
  transform: var(--app-shell-header-transform);
  z-index: var(--app-shell-header-z-index);
}

.m_3b16f56b:where([data-with-border]) {
    border-bottom: 1px solid var(--app-shell-border-color);
  }

.m_3840c879 {
  bottom: 0;
  height: calc(var(--app-shell-footer-height) + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  transform: var(--app-shell-footer-transform);
  z-index: var(--app-shell-footer-z-index);
}

.m_3840c879:where([data-with-border]) {
    border-top: 1px solid var(--app-shell-border-color);
  }

.m_6dcfc7c7 {
  flex-grow: 0;
}

.m_6dcfc7c7:where([data-grow]) {
    flex-grow: 1;
  }

.m_71ac47fc {
  --ar-ratio: 1;
  max-width: 100%;
}

  .m_71ac47fc > :where(*:not(style)) {
    aspect-ratio: var(--ar-ratio);
    width: 100%;
  }

  .m_71ac47fc > :where(img, video) {
    object-fit: cover;
  }

.m_88b62a41 {
  --combobox-padding: calc(0.25rem * var(--mantine-scale));
  padding: var(--combobox-padding);
}

  .m_88b62a41:has([data-mantine-scrollbar]) .m_985517d8 {
      max-width: calc(100% + var(--combobox-padding));
    }

  .m_88b62a41[data-composed] {
    padding-inline-end: 0;
  }

  .m_88b62a41[data-hidden] {
    display: none;
  }

/* Variables must be both on dropdown and options to support usage of Combobox.Options without Combobox.Dropdown */
.m_88b62a41,
.m_b2821a6e {
  --combobox-option-padding-xs: calc(0.25rem * var(--mantine-scale)) calc(0.5rem * var(--mantine-scale));
  --combobox-option-padding-sm: calc(0.375rem * var(--mantine-scale)) calc(0.625rem * var(--mantine-scale));
  --combobox-option-padding-md: calc(0.5rem * var(--mantine-scale)) calc(0.75rem * var(--mantine-scale));
  --combobox-option-padding-lg: calc(0.625rem * var(--mantine-scale)) calc(1rem * var(--mantine-scale));
  --combobox-option-padding-xl: calc(0.875rem * var(--mantine-scale)) calc(1.25rem * var(--mantine-scale));
  --combobox-option-padding: var(--combobox-option-padding-sm);
}

.m_92253aa5 {
  padding: var(--combobox-option-padding);
  font-size: var(--combobox-option-fz, var(--mantine-font-size-sm));
  border-radius: var(--mantine-radius-default);
  background-color: transparent;
  color: inherit;
  cursor: pointer;
  word-break: break-word;
}

.m_92253aa5:where([data-combobox-selected]) {
    background-color: var(--mantine-primary-color-filled);
    color: var(--mantine-color-white);
  }

.m_92253aa5:where([data-combobox-disabled]) {
    cursor: not-allowed;
    opacity: 0.35;
  }

@media (hover: hover) {
      :where([data-mantine-color-scheme='light']) .m_92253aa5:hover:where(:not([data-combobox-selected], [data-combobox-disabled])) {
        background-color: var(--mantine-color-gray-0);
  }

      :where([data-mantine-color-scheme='dark']) .m_92253aa5:hover:where(:not([data-combobox-selected], [data-combobox-disabled])) {
        background-color: var(--mantine-color-dark-7);
  }
}

@media (hover: none) {
      :where([data-mantine-color-scheme='light']) .m_92253aa5:active:where(:not([data-combobox-selected], [data-combobox-disabled])) {
        background-color: var(--mantine-color-gray-0);
  }

      :where([data-mantine-color-scheme='dark']) .m_92253aa5:active:where(:not([data-combobox-selected], [data-combobox-disabled])) {
        background-color: var(--mantine-color-dark-7);
  }
}

.m_985517d8 {
  margin-inline: calc(var(--combobox-padding) * -1);
  margin-top: calc(var(--combobox-padding) * -1);
  width: calc(100% + var(--combobox-padding) * 2);
  border-top-width: 0;
  border-inline-width: 0;
  border-end-start-radius: 0;
  border-end-end-radius: 0;
  margin-bottom: var(--combobox-padding);
  position: relative;
}

:where([data-mantine-color-scheme='light']) .m_985517d8, :where([data-mantine-color-scheme='light']) .m_985517d8:focus {
      border-color: var(--mantine-color-gray-2);
}

:where([data-mantine-color-scheme='dark']) .m_985517d8, :where([data-mantine-color-scheme='dark']) .m_985517d8:focus {
      border-color: var(--mantine-color-dark-4);
}

:where([data-mantine-color-scheme='light']) .m_985517d8 {
    background-color: var(--mantine-color-white);
}

:where([data-mantine-color-scheme='dark']) .m_985517d8 {
    background-color: var(--mantine-color-dark-7);
}

.m_2530cd1d {
  font-size: var(--combobox-option-fz, var(--mantine-font-size-sm));
  text-align: center;
  padding: var(--combobox-option-padding);
  color: var(--mantine-color-dimmed);
}

.m_858f94bd,
.m_82b967cb {
  font-size: var(--combobox-option-fz, var(--mantine-font-size-sm));
  border: 0 solid transparent;
  margin-inline: calc(var(--combobox-padding) * -1);
  padding: var(--combobox-option-padding);
}

:where([data-mantine-color-scheme='light']) .m_858f94bd, :where([data-mantine-color-scheme='light']) .m_82b967cb {
    border-color: var(--mantine-color-gray-2);
}

:where([data-mantine-color-scheme='dark']) .m_858f94bd, :where([data-mantine-color-scheme='dark']) .m_82b967cb {
    border-color: var(--mantine-color-dark-4);
}

.m_82b967cb {
  border-top-width: calc(0.0625rem * var(--mantine-scale));
  margin-top: var(--combobox-padding);
  margin-bottom: calc(var(--combobox-padding) * -1);
}

.m_858f94bd {
  border-bottom-width: calc(0.0625rem * var(--mantine-scale));
  margin-bottom: var(--combobox-padding);
  margin-top: calc(var(--combobox-padding) * -1);
}

.m_254f3e4f:has(.m_2bb2e9e5:only-child) {
    display: none;
  }

.m_2bb2e9e5 {
  color: var(--mantine-color-dimmed);
  font-size: calc(var(--combobox-option-fz, var(--mantine-font-size-sm)) * 0.85);
  padding: var(--combobox-option-padding);
  font-weight: 500;
  position: relative;
  display: flex;
  align-items: center;
}

.m_2bb2e9e5::after {
    content: '';
    flex: 1;
    inset-inline: 0;
    height: calc(0.0625rem * var(--mantine-scale));
    margin-inline-start: var(--mantine-spacing-xs);
  }

:where([data-mantine-color-scheme='light']) .m_2bb2e9e5::after {
      background-color: var(--mantine-color-gray-2);
}

:where([data-mantine-color-scheme='dark']) .m_2bb2e9e5::after {
      background-color: var(--mantine-color-dark-4);
}

.m_2bb2e9e5:only-child {
    display: none;
  }

/* ------- Combobox.Chevron ------- */
.m_2943220b {
  --combobox-chevron-size-xs: calc(0.875rem * var(--mantine-scale));
  --combobox-chevron-size-sm: calc(1.125rem * var(--mantine-scale));
  --combobox-chevron-size-md: calc(1.25rem * var(--mantine-scale));
  --combobox-chevron-size-lg: calc(1.5rem * var(--mantine-scale));
  --combobox-chevron-size-xl: calc(1.75rem * var(--mantine-scale));
  --combobox-chevron-size: var(--combobox-chevron-size-sm);
}
:where([data-mantine-color-scheme='light']) .m_2943220b {
    --_combobox-chevron-color: var(--combobox-chevron-color, var(--mantine-color-gray-6));
}
:where([data-mantine-color-scheme='dark']) .m_2943220b {
    --_combobox-chevron-color: var(--combobox-chevron-color, var(--mantine-color-dark-3));
}
.m_2943220b {

  width: var(--combobox-chevron-size);
  height: var(--combobox-chevron-size);
  color: var(--_combobox-chevron-color);
}
.m_2943220b:where([data-error]) {
    color: var(--combobox-chevron-color, var(--mantine-color-error));
  }

/* ------- OptionsDropdown ------- */
.m_390b5f4 {
  display: flex;
  align-items: center;
  gap: calc(0.5rem * var(--mantine-scale));
}
.m_390b5f4:where([data-reverse]) {
    justify-content: space-between;
  }

.m_8ee53fc2 {
  opacity: 0.4;
  width: 0.8em;
  min-width: 0.8em;
  height: 0.8em;
}

:where([data-combobox-selected]) .m_8ee53fc2 {
    opacity: 1;
  }

.m_5f75b09e {
  --label-lh-xs: calc(1rem * var(--mantine-scale));
  --label-lh-sm: calc(1.25rem * var(--mantine-scale));
  --label-lh-md: calc(1.5rem * var(--mantine-scale));
  --label-lh-lg: calc(1.875rem * var(--mantine-scale));
  --label-lh-xl: calc(2.25rem * var(--mantine-scale));
  --label-lh: var(--label-lh-sm);
}

  .m_5f75b09e[data-label-position='left'] {
    --label-order: 1;
    --label-offset-end: var(--mantine-spacing-sm);
    --label-offset-start: 0;
  }

  .m_5f75b09e[data-label-position='right'] {
    --label-order: 2;
    --label-offset-end: 0;
    --label-offset-start: var(--mantine-spacing-sm);
  }

.m_5f6e695e {
  display: flex;
}

.m_d3ea56bb {
  --label-cursor: var(--mantine-cursor-type);

  -webkit-tap-highlight-color: transparent;
  display: inline-flex;
  flex-direction: column;
  font-size: var(--label-fz, var(--mantine-font-size-sm));
  line-height: var(--label-lh);
  cursor: var(--label-cursor);
  order: var(--label-order);
}

fieldset:disabled .m_d3ea56bb,
  .m_d3ea56bb[data-disabled] {
    --label-cursor: not-allowed;
  }

.m_8ee546b8 {
  cursor: var(--label-cursor);
  color: inherit;
  padding-inline-start: var(--label-offset-start);
  padding-inline-end: var(--label-offset-end);
}

:where([data-mantine-color-scheme='light']) fieldset:disabled .m_8ee546b8, :where([data-mantine-color-scheme='light']) .m_8ee546b8:where([data-disabled]) {
      color: var(--mantine-color-gray-5);
}

:where([data-mantine-color-scheme='dark']) fieldset:disabled .m_8ee546b8, :where([data-mantine-color-scheme='dark']) .m_8ee546b8:where([data-disabled]) {
      color: var(--mantine-color-dark-3);
}

.m_328f68c0 {
  margin-top: calc(var(--mantine-spacing-xs) / 2);
  padding-inline-start: var(--label-offset-start);
  padding-inline-end: var(--label-offset-end);
}

.m_8e8a99cc {
  margin-top: calc(var(--mantine-spacing-xs) / 2);
  padding-inline-start: var(--label-offset-start);
  padding-inline-end: var(--label-offset-end);
}

.m_26775b0a {
  --card-radius: var(--mantine-radius-default);

  display: block;
  width: 100%;
  border-radius: var(--card-radius);
  cursor: pointer;
}

  .m_26775b0a :where(*) {
    cursor: inherit;
  }

  .m_26775b0a:where([data-with-border]) {
    border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  }

  :where([data-mantine-color-scheme='light']) .m_26775b0a:where([data-with-border]) {
      border-color: var(--mantine-color-gray-3);
}

  :where([data-mantine-color-scheme='dark']) .m_26775b0a:where([data-with-border]) {
      border-color: var(--mantine-color-dark-4);
}

.m_5e5256ee {
  --checkbox-size-xs: calc(1rem * var(--mantine-scale));
  --checkbox-size-sm: calc(1.25rem * var(--mantine-scale));
  --checkbox-size-md: calc(1.5rem * var(--mantine-scale));
  --checkbox-size-lg: calc(1.875rem * var(--mantine-scale));
  --checkbox-size-xl: calc(2.25rem * var(--mantine-scale));

  --checkbox-size: var(--checkbox-size-sm);
  --checkbox-color: var(--mantine-primary-color-filled);
  --checkbox-icon-color: var(--mantine-color-white);

  position: relative;
  border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  width: var(--checkbox-size);
  min-width: var(--checkbox-size);
  height: var(--checkbox-size);
  min-height: var(--checkbox-size);
  border-radius: var(--checkbox-radius, var(--mantine-radius-default));
  transition:
    border-color 100ms ease,
    background-color 100ms ease;
  cursor: var(--mantine-cursor-type);
  -webkit-tap-highlight-color: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
}

  :where([data-mantine-color-scheme='light']) .m_5e5256ee {
    background-color: var(--mantine-color-white);
    border-color: var(--mantine-color-gray-4);
}

  :where([data-mantine-color-scheme='dark']) .m_5e5256ee {
    background-color: var(--mantine-color-dark-6);
    border-color: var(--mantine-color-dark-4);
}

  .m_5e5256ee[data-indeterminate],
  .m_5e5256ee[data-checked] {
    background-color: var(--checkbox-color);
    border-color: var(--checkbox-color);
  }

  .m_5e5256ee[data-indeterminate] > .m_1b1c543a, .m_5e5256ee[data-checked] > .m_1b1c543a {
      opacity: 1;
      transform: none;
      color: var(--checkbox-icon-color);
    }

  .m_5e5256ee[data-disabled] {
    cursor: not-allowed;
  }

  :where([data-mantine-color-scheme='light']) .m_5e5256ee[data-disabled] {
      background-color: var(--mantine-color-gray-2);
      border-color: var(--mantine-color-gray-3);
}

  :where([data-mantine-color-scheme='dark']) .m_5e5256ee[data-disabled] {
      background-color: var(--mantine-color-dark-6);
      border-color: var(--mantine-color-dark-6);
}

  [data-mantine-color-scheme='light'] .m_5e5256ee[data-disabled][data-checked] > .m_1b1c543a {
        color: var(--mantine-color-gray-5);
}

  [data-mantine-color-scheme='dark'] .m_5e5256ee[data-disabled][data-checked] > .m_1b1c543a {
        color: var(--mantine-color-dark-3);
}

.m_76e20374[data-indeterminate]:not([data-disabled]),
  .m_76e20374[data-checked]:not([data-disabled]) {
    background-color: transparent;
    border-color: var(--checkbox-color);
  }

.m_76e20374[data-indeterminate]:not([data-disabled]) > .m_1b1c543a, .m_76e20374[data-checked]:not([data-disabled]) > .m_1b1c543a {
      color: var(--checkbox-color);
      opacity: 1;
      transform: none;
    }

.m_1b1c543a {
  display: block;
  width: 60%;
  color: transparent;
  pointer-events: none;
  transform: translateY(calc(0.3125rem * var(--mantine-scale))) scale(0.5);
  opacity: 1;
  transition:
    transform 100ms ease,
    opacity 100ms ease;
}

.m_bf2d988c {
  --checkbox-size-xs: calc(1rem * var(--mantine-scale));
  --checkbox-size-sm: calc(1.25rem * var(--mantine-scale));
  --checkbox-size-md: calc(1.5rem * var(--mantine-scale));
  --checkbox-size-lg: calc(1.875rem * var(--mantine-scale));
  --checkbox-size-xl: calc(2.25rem * var(--mantine-scale));

  --checkbox-size: var(--checkbox-size-sm);
  --checkbox-color: var(--mantine-primary-color-filled);
  --checkbox-icon-color: var(--mantine-color-white);
}

.m_26062bec {
  position: relative;
  width: var(--checkbox-size);
  height: var(--checkbox-size);
  order: 1;
}

.m_26062bec:where([data-label-position='left']) {
    order: 2;
  }

.m_26063560 {
  appearance: none;
  border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  width: var(--checkbox-size);
  height: var(--checkbox-size);
  border-radius: var(--checkbox-radius, var(--mantine-radius-default));
  padding: 0;
  display: block;
  margin: 0;
  transition:
    border-color 100ms ease,
    background-color 100ms ease;
  cursor: var(--mantine-cursor-type);
  -webkit-tap-highlight-color: transparent;
}

:where([data-mantine-color-scheme='light']) .m_26063560 {
    background-color: var(--mantine-color-white);
    border-color: var(--mantine-color-gray-4);
}

:where([data-mantine-color-scheme='dark']) .m_26063560 {
    background-color: var(--mantine-color-dark-6);
    border-color: var(--mantine-color-dark-4);
}

.m_26063560:where([data-error]) {
    border-color: var(--mantine-color-error);
  }

.m_26063560[data-indeterminate],
  .m_26063560:checked {
    background-color: var(--checkbox-color);
    border-color: var(--checkbox-color);
  }

.m_26063560[data-indeterminate] + .m_bf295423, .m_26063560:checked + .m_bf295423 {
      opacity: 1;
      transform: none;
    }

.m_26063560:disabled {
    cursor: not-allowed;
  }

:where([data-mantine-color-scheme='light']) .m_26063560:disabled {
      background-color: var(--mantine-color-gray-2);
      border-color: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_26063560:disabled {
      background-color: var(--mantine-color-dark-6);
      border-color: var(--mantine-color-dark-6);
}

[data-mantine-color-scheme='light'] .m_26063560:disabled + .m_bf295423 {
        color: var(--mantine-color-gray-5);
}

[data-mantine-color-scheme='dark'] .m_26063560:disabled + .m_bf295423 {
        color: var(--mantine-color-dark-3);
}

.m_215c4542 + .m_bf295423 {
    color: var(--checkbox-color);
  }

.m_215c4542[data-indeterminate]:not(:disabled),
  .m_215c4542:checked:not(:disabled) {
    background-color: transparent;
    border-color: var(--checkbox-color);
  }

.m_215c4542[data-indeterminate]:not(:disabled) + .m_bf295423, .m_215c4542:checked:not(:disabled) + .m_bf295423 {
      color: var(--checkbox-color);
      opacity: 1;
      transform: none;
    }

.m_bf295423 {
  position: absolute;
  inset: 0;
  width: 60%;
  margin: auto;
  color: var(--checkbox-icon-color);
  pointer-events: none;
  transform: translateY(calc(0.3125rem * var(--mantine-scale))) scale(0.5);
  opacity: 0;
  transition:
    transform 100ms ease,
    opacity 100ms ease;
}

/* Avatar.Group root element */
.m_11def92b {
  --ag-spacing: var(--mantine-spacing-sm);
  --ag-offset: calc(var(--ag-spacing) * -1);

  display: flex;
  padding-inline-start: var(--ag-spacing);
}

/* Avatar root element */
.m_f85678b6 {
  --avatar-size-xs: calc(1rem * var(--mantine-scale));
  --avatar-size-sm: calc(1.625rem * var(--mantine-scale));
  --avatar-size-md: calc(2.375rem * var(--mantine-scale));
  --avatar-size-lg: calc(3.5rem * var(--mantine-scale));
  --avatar-size-xl: calc(5.25rem * var(--mantine-scale));

  --avatar-size: var(--avatar-size-md);
  --avatar-radius: calc(62.5rem * var(--mantine-scale));
  --avatar-bg: var(--mantine-color-gray-light);
  --avatar-bd: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  --avatar-color: var(--mantine-color-gray-light-color);
  --avatar-placeholder-fz: calc(var(--avatar-size) / 2.5);

  -webkit-tap-highlight-color: transparent;
  position: relative;
  display: block;
  user-select: none;
  overflow: hidden;
  border-radius: var(--avatar-radius);
  text-decoration: none;
  padding: 0;
  width: var(--avatar-size);
  height: var(--avatar-size);
  min-width: var(--avatar-size);
}
.m_f85678b6:where([data-within-group]) {
    margin-inline-start: var(--ag-offset);
    border: 2px solid var(--mantine-color-body);
    background: var(--mantine-color-body);
  }

.m_11f8ac07 {
  object-fit: cover;
  width: 100%;
  height: 100%;
  display: block;
}

.m_104cd71f {
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  user-select: none;
  border-radius: var(--avatar-radius);
  font-size: var(--avatar-placeholder-fz);
  background: var(--avatar-bg);
  border: var(--avatar-bd);
  color: var(--avatar-color);
}

.m_104cd71f > [data-avatar-placeholder-icon] {
    width: 70%;
    height: 70%;
  }

.m_2ce0de02 {
  background-size: cover;
  background-position: center;
  display: block;
  width: 100%;
  border: 0;
  text-decoration: none;
  border-radius: var(--bi-radius, 0);
}

.m_347db0ec {
  --badge-height-xs: calc(1rem * var(--mantine-scale));
  --badge-height-sm: calc(1.125rem * var(--mantine-scale));
  --badge-height-md: calc(1.25rem * var(--mantine-scale));
  --badge-height-lg: calc(1.625rem * var(--mantine-scale));
  --badge-height-xl: calc(2rem * var(--mantine-scale));

  --badge-fz-xs: calc(0.5625rem * var(--mantine-scale));
  --badge-fz-sm: calc(0.625rem * var(--mantine-scale));
  --badge-fz-md: calc(0.6875rem * var(--mantine-scale));
  --badge-fz-lg: calc(0.8125rem * var(--mantine-scale));
  --badge-fz-xl: calc(1rem * var(--mantine-scale));

  --badge-padding-x-xs: calc(0.375rem * var(--mantine-scale));
  --badge-padding-x-sm: calc(0.5rem * var(--mantine-scale));
  --badge-padding-x-md: calc(0.625rem * var(--mantine-scale));
  --badge-padding-x-lg: calc(0.75rem * var(--mantine-scale));
  --badge-padding-x-xl: calc(1rem * var(--mantine-scale));

  --badge-height: var(--badge-height-md);
  --badge-fz: var(--badge-fz-md);
  --badge-padding-x: var(--badge-padding-x-md);
  --badge-radius: calc(62.5rem * var(--mantine-scale));
  --badge-lh: calc(var(--badge-height) - calc(0.125rem * var(--mantine-scale)));
  --badge-color: var(--mantine-color-white);
  --badge-bg: var(--mantine-primary-color-filled);
  --badge-border-width: calc(0.0625rem * var(--mantine-scale));
  --badge-bd: var(--badge-border-width) solid transparent;

  -webkit-tap-highlight-color: transparent;
  font-size: var(--badge-fz);
  border-radius: var(--badge-radius);
  height: var(--badge-height);
  line-height: var(--badge-lh);
  text-decoration: none;
  padding: 0 var(--badge-padding-x);
  display: inline-grid;
  align-items: center;
  justify-content: center;
  width: fit-content;
  text-transform: uppercase;
  font-weight: 700;
  letter-spacing: calc(0.015625rem * var(--mantine-scale));
  cursor: default;
  text-overflow: ellipsis;
  overflow: hidden;
  color: var(--badge-color);
  background: var(--badge-bg);
  border: var(--badge-bd);
}

  .m_347db0ec:where([data-with-left-section], [data-variant='dot']) {
    grid-template-columns: auto 1fr;
  }

  .m_347db0ec:where([data-with-right-section]) {
    grid-template-columns: 1fr auto;
  }

  .m_347db0ec:where(
      [data-with-left-section][data-with-right-section],
      [data-variant='dot'][data-with-right-section]
    ) {
    grid-template-columns: auto 1fr auto;
  }

  .m_347db0ec:where([data-block]) {
    display: flex;
    width: 100%;
  }

  .m_347db0ec:where([data-circle]) {
    padding-inline: calc(0.125rem * var(--mantine-scale));
    display: flex;
    width: var(--badge-height);
  }

.m_fbd81e3d {
  --badge-dot-size: calc(var(--badge-height) / 3.4);
}

:where([data-mantine-color-scheme='light']) .m_fbd81e3d {
    background-color: var(--mantine-color-white);
    border-color: var(--mantine-color-gray-4);
    color: var(--mantine-color-black);
}

:where([data-mantine-color-scheme='dark']) .m_fbd81e3d {
    background-color: var(--mantine-color-dark-5);
    border-color: var(--mantine-color-dark-5);
    color: var(--mantine-color-white);
}

.m_fbd81e3d::before {
    content: '';
    display: block;
    width: var(--badge-dot-size);
    height: var(--badge-dot-size);
    border-radius: var(--badge-dot-size);
    background-color: var(--badge-dot-color);
    margin-inline-end: var(--badge-dot-size);
  }

.m_5add502a {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
  cursor: inherit;
}

.m_91fdda9b {
  --badge-section-margin: calc(var(--mantine-spacing-xs) / 2);

  display: inline-flex;
  justify-content: center;
  align-items: center;
  max-height: calc(var(--badge-height) - var(--badge-border-width) * 2);
}

.m_91fdda9b:where([data-position='left']) {
    margin-inline-end: var(--badge-section-margin);
  }

.m_91fdda9b:where([data-position='right']) {
    margin-inline-start: var(--badge-section-margin);
  }

.m_ddec01c0 {
  --blockquote-border: 3px solid var(--bq-bd);

  position: relative;
  margin: 0;
  border-inline-start: var(--blockquote-border);
  border-start-end-radius: var(--bq-radius);
  border-end-end-radius: var(--bq-radius);
  padding: var(--mantine-spacing-xl) calc(2.375rem * var(--mantine-scale));
}

  :where([data-mantine-color-scheme='light']) .m_ddec01c0 {
    background-color: var(--bq-bg-light);
}

  :where([data-mantine-color-scheme='dark']) .m_ddec01c0 {
    background-color: var(--bq-bg-dark);
}

.m_dde7bd57 {
  --blockquote-icon-offset: calc(var(--bq-icon-size) / -2);

  position: absolute;
  color: var(--bq-bd);
  background-color: var(--mantine-color-body);
  display: flex;
  align-items: center;
  justify-content: center;
  top: var(--blockquote-icon-offset);
  inset-inline-start: var(--blockquote-icon-offset);
  width: var(--bq-icon-size);
  height: var(--bq-icon-size);
  border-radius: var(--bq-icon-size);
}

.m_dde51a35 {
  display: block;
  margin-top: var(--mantine-spacing-md);
  opacity: 0.6;
  font-size: 85%;
}

.m_8b3717df {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.m_f678d540 {
  line-height: 1;
  white-space: nowrap;
  -webkit-tap-highlight-color: transparent;
}

.m_3b8f2208 {
  margin-inline: var(--bc-separator-margin, var(--mantine-spacing-xs));
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

:where([data-mantine-color-scheme='light']) .m_3b8f2208 {
    color: var(--mantine-color-gray-7);
}

:where([data-mantine-color-scheme='dark']) .m_3b8f2208 {
    color: var(--mantine-color-dark-2);
}

.m_fea6bf1a {
  --burger-size-xs: calc(0.75rem * var(--mantine-scale));
  --burger-size-sm: calc(1.125rem * var(--mantine-scale));
  --burger-size-md: calc(1.5rem * var(--mantine-scale));
  --burger-size-lg: calc(2.125rem * var(--mantine-scale));
  --burger-size-xl: calc(2.625rem * var(--mantine-scale));

  --burger-size: var(--burger-size-md);
  --burger-line-size: calc(var(--burger-size) / 12);

  width: calc(var(--burger-size) + var(--mantine-spacing-xs));
  height: calc(var(--burger-size) + var(--mantine-spacing-xs));
  padding: calc(var(--mantine-spacing-xs) / 2);
  cursor: pointer;
}

  :where([data-mantine-color-scheme='light']) .m_fea6bf1a {
    --burger-color: var(--mantine-color-black);
}

  :where([data-mantine-color-scheme='dark']) .m_fea6bf1a {
    --burger-color: var(--mantine-color-white);
}

.m_d4fb9cad {
  position: relative;
  user-select: none;
}

.m_d4fb9cad,
  .m_d4fb9cad::before,
  .m_d4fb9cad::after {
    display: block;
    width: var(--burger-size);
    height: var(--burger-line-size);
    background-color: var(--burger-color);
    outline: calc(0.0625rem * var(--mantine-scale)) solid transparent;
    transition-property: background-color, transform;
    transition-duration: var(--burger-transition-duration, 300ms);
    transition-timing-function: var(--burger-transition-timing-function, ease);
  }

.m_d4fb9cad::before,
  .m_d4fb9cad::after {
    position: absolute;
    content: '';
    inset-inline-start: 0;
  }

.m_d4fb9cad::before {
    top: calc(var(--burger-size) / -3);
  }

.m_d4fb9cad::after {
    top: calc(var(--burger-size) / 3);
  }

.m_d4fb9cad[data-opened] {
    background-color: transparent;
  }

.m_d4fb9cad[data-opened]::before {
      transform: translateY(calc(var(--burger-size) / 3)) rotate(45deg);
    }

.m_d4fb9cad[data-opened]::after {
      transform: translateY(calc(var(--burger-size) / -3)) rotate(-45deg);
    }

.m_77c9d27d {
  --button-height-xs: calc(1.875rem * var(--mantine-scale));
  --button-height-sm: calc(2.25rem * var(--mantine-scale));
  --button-height-md: calc(2.625rem * var(--mantine-scale));
  --button-height-lg: calc(3.125rem * var(--mantine-scale));
  --button-height-xl: calc(3.75rem * var(--mantine-scale));

  --button-height-compact-xs: calc(1.375rem * var(--mantine-scale));
  --button-height-compact-sm: calc(1.625rem * var(--mantine-scale));
  --button-height-compact-md: calc(1.875rem * var(--mantine-scale));
  --button-height-compact-lg: calc(2.125rem * var(--mantine-scale));
  --button-height-compact-xl: calc(2.5rem * var(--mantine-scale));

  --button-padding-x-xs: calc(0.875rem * var(--mantine-scale));
  --button-padding-x-sm: calc(1.125rem * var(--mantine-scale));
  --button-padding-x-md: calc(1.375rem * var(--mantine-scale));
  --button-padding-x-lg: calc(1.625rem * var(--mantine-scale));
  --button-padding-x-xl: calc(2rem * var(--mantine-scale));

  --button-padding-x-compact-xs: calc(0.4375rem * var(--mantine-scale));
  --button-padding-x-compact-sm: calc(0.5rem * var(--mantine-scale));
  --button-padding-x-compact-md: calc(0.625rem * var(--mantine-scale));
  --button-padding-x-compact-lg: calc(0.75rem * var(--mantine-scale));
  --button-padding-x-compact-xl: calc(0.875rem * var(--mantine-scale));

  --button-height: var(--button-height-sm);
  --button-padding-x: var(--button-padding-x-sm);
  --button-color: var(--mantine-color-white);

  user-select: none;
  font-weight: 600;
  position: relative;
  line-height: 1;
  text-align: center;
  overflow: hidden;

  width: auto;
  cursor: pointer;
  display: inline-block;
  border-radius: var(--button-radius, var(--mantine-radius-default));
  font-size: var(--button-fz, var(--mantine-font-size-sm));
  background: var(--button-bg, var(--mantine-primary-color-filled));
  border: var(--button-bd, calc(0.0625rem * var(--mantine-scale)) solid transparent);
  color: var(--button-color, var(--mantine-color-white));
  height: var(--button-height, var(--button-height-sm));
  padding-inline: var(--button-padding-x, var(--button-padding-x-sm));
  vertical-align: middle;
}

  .m_77c9d27d:where([data-block]) {
    display: block;
    width: 100%;
  }

  .m_77c9d27d:where([data-with-left-section]) {
    padding-inline-start: calc(var(--button-padding-x) / 1.5);
  }

  .m_77c9d27d:where([data-with-right-section]) {
    padding-inline-end: calc(var(--button-padding-x) / 1.5);
  }

  .m_77c9d27d:where(:disabled:not([data-loading]), [data-disabled]:not([data-loading])) {
    cursor: not-allowed;
    border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
    transform: none;
  }

  :where([data-mantine-color-scheme='light']) .m_77c9d27d:where(:disabled:not([data-loading]), [data-disabled]:not([data-loading])) {
      color: var(--mantine-color-gray-5);
      background: var(--mantine-color-gray-1);
}

  :where([data-mantine-color-scheme='dark']) .m_77c9d27d:where(:disabled:not([data-loading]), [data-disabled]:not([data-loading])) {
      color: var(--mantine-color-dark-3);
      background: var(--mantine-color-dark-6);
}

  .m_77c9d27d::before {
    content: '';
    pointer-events: none;
    position: absolute;
    inset: calc(-0.0625rem * var(--mantine-scale));
    border-radius: var(--button-radius, var(--mantine-radius-default));
    transform: translateY(-100%);
    opacity: 0;
    filter: blur(12px);
    transition:
      transform 150ms ease,
      opacity 100ms ease;
  }

  :where([data-mantine-color-scheme='light']) .m_77c9d27d::before {
      background-color: rgba(255, 255, 255, 0.15);
}

  :where([data-mantine-color-scheme='dark']) .m_77c9d27d::before {
      background-color: rgba(0, 0, 0, 0.15);
}

  .m_77c9d27d:where([data-loading]) {
    cursor: not-allowed;
    transform: none;
  }

  .m_77c9d27d:where([data-loading])::before {
      transform: translateY(0);
      opacity: 1;
    }

  .m_77c9d27d:where([data-loading]) .m_80f1301b {
      opacity: 0;
      transform: translateY(100%);
    }

  @media (hover: hover) {
    .m_77c9d27d:hover:where(:not([data-loading], :disabled, [data-disabled])) {
      background-color: var(--button-hover, var(--mantine-primary-color-filled-hover));
      color: var(--button-hover-color, var(--button-color));
    }
}

  @media (hover: none) {
    .m_77c9d27d:active:where(:not([data-loading], :disabled, [data-disabled])) {
      background-color: var(--button-hover, var(--mantine-primary-color-filled-hover));
      color: var(--button-hover-color, var(--button-color));
    }
}

.m_80f1301b {
  display: flex;
  align-items: center;
  justify-content: var(--button-justify, center);
  height: 100%;
  overflow: visible;
  transition:
    transform 150ms ease,
    opacity 100ms ease;
}

.m_811560b9 {
  white-space: nowrap;
  height: 100%;
  overflow: hidden;
  display: flex;
  align-items: center;
  opacity: 1;
}

.m_811560b9:where([data-loading]) {
    opacity: 0.2;
  }

.m_a74036a {
  display: flex;
  align-items: center;
}

.m_a74036a:where([data-position='left']) {
    margin-inline-end: var(--mantine-spacing-xs);
  }

.m_a74036a:where([data-position='right']) {
    margin-inline-start: var(--mantine-spacing-xs);
  }

.m_a25b86ee {
  position: absolute;
  left: 50%;
  top: 50%;
}

.m_80d6d844 {
  --button-border-width: calc(0.0625rem * var(--mantine-scale));
  display: flex;
}

.m_80d6d844 :where(.m_77c9d27d):focus {
      position: relative;
      z-index: 1;
    }

.m_80d6d844[data-orientation='horizontal'] {
    flex-direction: row;
  }

.m_80d6d844[data-orientation='horizontal'] .m_77c9d27d:not(:only-child):first-child, .m_80d6d844[data-orientation='horizontal'] .m_70be2a01:not(:only-child):first-child {
        border-end-end-radius: 0;
        border-start-end-radius: 0;
        border-inline-end-width: calc(var(--button-border-width) / 2);
      }

.m_80d6d844[data-orientation='horizontal'] .m_77c9d27d:not(:only-child):last-child, .m_80d6d844[data-orientation='horizontal'] .m_70be2a01:not(:only-child):last-child {
        border-end-start-radius: 0;
        border-start-start-radius: 0;
        border-inline-start-width: calc(var(--button-border-width) / 2);
      }

.m_80d6d844[data-orientation='horizontal'] .m_77c9d27d:not(:only-child):not(:first-child):not(:last-child), .m_80d6d844[data-orientation='horizontal'] .m_70be2a01:not(:only-child):not(:first-child):not(:last-child) {
        border-radius: 0;
        border-inline-width: calc(var(--button-border-width) / 2);
      }

.m_80d6d844[data-orientation='vertical'] {
    flex-direction: column;
  }

.m_80d6d844[data-orientation='vertical'] .m_77c9d27d:not(:only-child):first-child, .m_80d6d844[data-orientation='vertical'] .m_70be2a01:not(:only-child):first-child {
        border-end-start-radius: 0;
        border-end-end-radius: 0;
        border-bottom-width: calc(var(--button-border-width) / 2);
      }

.m_80d6d844[data-orientation='vertical'] .m_77c9d27d:not(:only-child):last-child, .m_80d6d844[data-orientation='vertical'] .m_70be2a01:not(:only-child):last-child {
        border-start-start-radius: 0;
        border-start-end-radius: 0;
        border-top-width: calc(var(--button-border-width) / 2);
      }

.m_80d6d844[data-orientation='vertical'] .m_77c9d27d:not(:only-child):not(:first-child):not(:last-child), .m_80d6d844[data-orientation='vertical'] .m_70be2a01:not(:only-child):not(:first-child):not(:last-child) {
        border-radius: 0;
        border-bottom-width: calc(var(--button-border-width) / 2);
        border-top-width: calc(var(--button-border-width) / 2);
      }

.m_70be2a01 {
  --section-height-xs: calc(1.875rem * var(--mantine-scale));
  --section-height-sm: calc(2.25rem * var(--mantine-scale));
  --section-height-md: calc(2.625rem * var(--mantine-scale));
  --section-height-lg: calc(3.125rem * var(--mantine-scale));
  --section-height-xl: calc(3.75rem * var(--mantine-scale));

  --section-height-compact-xs: calc(1.375rem * var(--mantine-scale));
  --section-height-compact-sm: calc(1.625rem * var(--mantine-scale));
  --section-height-compact-md: calc(1.875rem * var(--mantine-scale));
  --section-height-compact-lg: calc(2.125rem * var(--mantine-scale));
  --section-height-compact-xl: calc(2.5rem * var(--mantine-scale));

  --section-padding-x-xs: calc(0.875rem * var(--mantine-scale));
  --section-padding-x-sm: calc(1.125rem * var(--mantine-scale));
  --section-padding-x-md: calc(1.375rem * var(--mantine-scale));
  --section-padding-x-lg: calc(1.625rem * var(--mantine-scale));
  --section-padding-x-xl: calc(2rem * var(--mantine-scale));

  --section-padding-x-compact-xs: calc(0.4375rem * var(--mantine-scale));
  --section-padding-x-compact-sm: calc(0.5rem * var(--mantine-scale));
  --section-padding-x-compact-md: calc(0.625rem * var(--mantine-scale));
  --section-padding-x-compact-lg: calc(0.75rem * var(--mantine-scale));
  --section-padding-x-compact-xl: calc(0.875rem * var(--mantine-scale));

  --section-height: var(--section-height-sm);
  --section-padding-x: var(--section-padding-x-sm);
  --section-color: var(--mantine-color-white);

  font-weight: 600;
  width: auto;
  border-radius: var(--section-radius, var(--mantine-radius-default));
  font-size: var(--section-fz, var(--mantine-font-size-sm));
  background: var(--section-bg, var(--mantine-primary-color-filled));
  border: var(--section-bd, calc(0.0625rem * var(--mantine-scale)) solid transparent);
  color: var(--section-color, var(--mantine-color-white));
  height: var(--section-height, var(--section-height-sm));
  padding-inline: var(--section-padding-x, var(--section-padding-x-sm));
  vertical-align: middle;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.m_e615b15f {
  --card-padding: var(--mantine-spacing-md);

  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: var(--card-padding);
  color: var(--mantine-color-text);
}

  :where([data-mantine-color-scheme='light']) .m_e615b15f {
    background-color: var(--mantine-color-white);
}

  :where([data-mantine-color-scheme='dark']) .m_e615b15f {
    background-color: var(--mantine-color-dark-6);
}

.m_599a2148 {
  display: block;
  margin-inline: calc(var(--card-padding) * -1);
}

.m_599a2148:where(:first-child) {
    margin-top: calc(var(--card-padding) * -1);
    border-top: none !important;
  }

.m_599a2148:where(:last-child) {
    margin-bottom: calc(var(--card-padding) * -1);
    border-bottom: none !important;
  }

.m_599a2148:where([data-inherit-padding]) {
    padding-inline: var(--card-padding);
  }

.m_599a2148:where([data-with-border]) {
    border-top: calc(0.0625rem * var(--mantine-scale)) solid;
    border-bottom: calc(0.0625rem * var(--mantine-scale)) solid;
  }

:where([data-mantine-color-scheme='light']) .m_599a2148 {
    border-color: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_599a2148 {
    border-color: var(--mantine-color-dark-4);
}

.m_599a2148 + .m_599a2148 {
    border-top: none !important;
  }

.m_4451eb3a {
  display: flex;
  align-items: center;
  justify-content: center;
}

  .m_4451eb3a:where([data-inline]) {
    display: inline-flex;
  }

.m_f59ffda3 {
  --chip-size-xs: calc(1.4375rem * var(--mantine-scale));
  --chip-size-sm: calc(1.75rem * var(--mantine-scale));
  --chip-size-md: calc(2rem * var(--mantine-scale));
  --chip-size-lg: calc(2.25rem * var(--mantine-scale));
  --chip-size-xl: calc(2.5rem * var(--mantine-scale));

  --chip-icon-size-xs: calc(0.625rem * var(--mantine-scale));
  --chip-icon-size-sm: calc(0.75rem * var(--mantine-scale));
  --chip-icon-size-md: calc(0.875rem * var(--mantine-scale));
  --chip-icon-size-lg: calc(1rem * var(--mantine-scale));
  --chip-icon-size-xl: calc(1.125rem * var(--mantine-scale));

  --chip-padding-xs: calc(1rem * var(--mantine-scale));
  --chip-padding-sm: calc(1.25rem * var(--mantine-scale));
  --chip-padding-md: calc(1.5rem * var(--mantine-scale));
  --chip-padding-lg: calc(1.75rem * var(--mantine-scale));
  --chip-padding-xl: calc(2rem * var(--mantine-scale));

  --chip-checked-padding-xs: calc(0.46875rem * var(--mantine-scale));
  --chip-checked-padding-sm: calc(0.625rem * var(--mantine-scale));
  --chip-checked-padding-md: calc(0.73125rem * var(--mantine-scale));
  --chip-checked-padding-lg: calc(0.84375rem * var(--mantine-scale));
  --chip-checked-padding-xl: calc(0.98125rem * var(--mantine-scale));

  --chip-spacing-xs: calc(0.625rem * var(--mantine-scale));
  --chip-spacing-sm: calc(0.75rem * var(--mantine-scale));
  --chip-spacing-md: calc(1rem * var(--mantine-scale));
  --chip-spacing-lg: calc(1.25rem * var(--mantine-scale));
  --chip-spacing-xl: calc(1.375rem * var(--mantine-scale));

  --chip-size: var(--chip-size-sm);
  --chip-icon-size: var(--chip-icon-size-sm);
  --chip-padding: var(--chip-padding-sm);
  --chip-spacing: var(--chip-spacing-sm);
  --chip-checked-padding: var(--chip-checked-padding-sm);
  --chip-bg: var(--mantine-primary-color-filled);
  --chip-hover: var(--mantine-primary-color-filled-hover);
  --chip-color: var(--mantine-color-white);
  --chip-bd: calc(0.0625rem * var(--mantine-scale)) solid transparent;
}

.m_be049a53 {
  display: inline-flex;
  align-items: center;
  user-select: none;
  border-radius: var(--chip-radius, 1000rem);
  height: var(--chip-size);
  font-size: var(--chip-fz, var(--mantine-font-size-sm));
  line-height: calc(var(--chip-size) - calc(0.125rem * var(--mantine-scale)));
  padding-inline: var(--chip-padding);
  cursor: pointer;
  white-space: nowrap;
  -webkit-tap-highlight-color: transparent;
  border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  color: var(--mantine-color-text);
}

.m_be049a53:where([data-checked]) {
    padding: var(--chip-checked-padding);
  }

.m_be049a53:where([data-disabled]) {
    cursor: not-allowed;
  }

:where([data-mantine-color-scheme='light']) .m_be049a53:where([data-disabled]) {
      background-color: var(--mantine-color-gray-2);
      color: var(--mantine-color-gray-5);
}

:where([data-mantine-color-scheme='dark']) .m_be049a53:where([data-disabled]) {
      background-color: var(--mantine-color-dark-6);
      color: var(--mantine-color-dark-3);
}

:where([data-mantine-color-scheme='light']) .m_3904c1af:not([data-disabled]) {
    background-color: var(--mantine-color-white);
    border: 1px solid var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_3904c1af:not([data-disabled]) {
    background-color: var(--mantine-color-dark-6);
    border: 1px solid var(--mantine-color-dark-4);
}

@media (hover: hover) {
    :where([data-mantine-color-scheme='light']) .m_3904c1af:not([data-disabled]):hover {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_3904c1af:not([data-disabled]):hover {
      background-color: var(--mantine-color-dark-5);
  }
}

@media (hover: none) {
    :where([data-mantine-color-scheme='light']) .m_3904c1af:not([data-disabled]):active {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_3904c1af:not([data-disabled]):active {
      background-color: var(--mantine-color-dark-5);
  }
}

.m_3904c1af:not([data-disabled]):where([data-checked]) {
    --chip-icon-color: var(--chip-color);
    border: var(--chip-bd);
  }

@media (hover: hover) {

  .m_3904c1af:not([data-disabled]):where([data-checked]):hover {
      background-color: var(--chip-hover);
  }
}

@media (hover: none) {

  .m_3904c1af:not([data-disabled]):where([data-checked]):active {
      background-color: var(--chip-hover);
  }
}

.m_fa109255:not([data-disabled]),
.m_f7e165c3:not([data-disabled]) {
  border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  color: var(--mantine-color-text);
}

:where([data-mantine-color-scheme='light']) .m_fa109255:not([data-disabled]), :where([data-mantine-color-scheme='light']) .m_f7e165c3:not([data-disabled]) {
    background-color: var(--mantine-color-gray-1);
}

:where([data-mantine-color-scheme='dark']) .m_fa109255:not([data-disabled]), :where([data-mantine-color-scheme='dark']) .m_f7e165c3:not([data-disabled]) {
    background-color: var(--mantine-color-dark-5);
}

@media (hover: hover) {
    :where([data-mantine-color-scheme='light']) .m_fa109255:not([data-disabled]):hover, :where([data-mantine-color-scheme='light']) .m_f7e165c3:not([data-disabled]):hover {
      background-color: var(--mantine-color-gray-2);
  }

    :where([data-mantine-color-scheme='dark']) .m_fa109255:not([data-disabled]):hover, :where([data-mantine-color-scheme='dark']) .m_f7e165c3:not([data-disabled]):hover {
      background-color: var(--mantine-color-dark-4);
  }
}

@media (hover: none) {
    :where([data-mantine-color-scheme='light']) .m_fa109255:not([data-disabled]):active, :where([data-mantine-color-scheme='light']) .m_f7e165c3:not([data-disabled]):active {
      background-color: var(--mantine-color-gray-2);
  }

    :where([data-mantine-color-scheme='dark']) .m_fa109255:not([data-disabled]):active, :where([data-mantine-color-scheme='dark']) .m_f7e165c3:not([data-disabled]):active {
      background-color: var(--mantine-color-dark-4);
  }
}

.m_fa109255:not([data-disabled]):where([data-checked]), .m_f7e165c3:not([data-disabled]):where([data-checked]) {
    --chip-icon-color: var(--chip-color);
    color: var(--chip-color);
    background-color: var(--chip-bg);
  }

@media (hover: hover) {

  .m_fa109255:not([data-disabled]):where([data-checked]):hover, .m_f7e165c3:not([data-disabled]):where([data-checked]):hover {
      background-color: var(--chip-hover);
  }
}

@media (hover: none) {

  .m_fa109255:not([data-disabled]):where([data-checked]):active, .m_f7e165c3:not([data-disabled]):where([data-checked]):active {
      background-color: var(--chip-hover);
  }
}

.m_9ac86df9 {
  width: calc(var(--chip-icon-size) + (var(--chip-spacing) / 1.5));
  max-width: calc(var(--chip-icon-size) + (var(--chip-spacing) / 1.5));
  height: var(--chip-icon-size);
  display: flex;
  align-items: center;
  overflow: hidden;
}

.m_d6d72580 {
  width: var(--chip-icon-size);
  height: var(--chip-icon-size);
  display: block;
  color: var(--chip-icon-color, inherit);
}

.m_bde07329 {
  width: 0;
  height: 0;
  padding: 0;
  opacity: 0;
  margin: 0;
}

.m_bde07329:focus-visible + .m_be049a53 {
    outline: 2px solid var(--mantine-primary-color-filled);
    outline-offset: calc(0.125rem * var(--mantine-scale));
  }

.m_b183c0a2 {
  font-family: var(--mantine-font-family-monospace);
  line-height: var(--mantine-line-height);
  padding: 2px calc(var(--mantine-spacing-xs) / 2);
  border-radius: var(--mantine-radius-sm);
  font-size: var(--mantine-font-size-xs);
  margin: 0;
  overflow: auto;
}

  :where([data-mantine-color-scheme='light']) .m_b183c0a2 {
    background-color: var(--code-bg, var(--mantine-color-gray-1));
    color: var(--mantine-color-black);
}

  :where([data-mantine-color-scheme='dark']) .m_b183c0a2 {
    background-color: var(--code-bg, var(--mantine-color-dark-5));
    color: var(--mantine-color-white);
}

  .m_b183c0a2[data-block] {
    padding: var(--mantine-spacing-xs);
  }

.m_de3d2490 {
  --cs-size: calc(1.75rem * var(--mantine-scale));
  --cs-radius: calc(62.5rem * var(--mantine-scale));

  -webkit-tap-highlight-color: transparent;
  border: none;
  appearance: none;
  display: block;
  line-height: 1;
  position: relative;
  width: var(--cs-size);
  height: var(--cs-size);
  min-width: var(--cs-size);
  min-height: var(--cs-size);
  border-radius: var(--cs-radius);
  color: inherit;
  text-decoration: none;
}

  [data-mantine-color-scheme='light'] .m_de3d2490 {
    --alpha-overlay-color: var(--mantine-color-gray-3);
    --alpha-overlay-bg: var(--mantine-color-white);
}

  [data-mantine-color-scheme='dark'] .m_de3d2490 {
    --alpha-overlay-color: var(--mantine-color-dark-4);
    --alpha-overlay-bg: var(--mantine-color-dark-7);
}

.m_862f3d1b {
  position: absolute;
  inset: 0;
  border-radius: var(--cs-radius);
}

.m_98ae7f22 {
  position: absolute;
  inset: 0;
  border-radius: var(--cs-radius);
  z-index: 1;
  box-shadow:
    rgba(0, 0, 0, 0.1) 0 0 0 calc(0.0625rem * var(--mantine-scale)) inset,
    rgb(0, 0, 0, 0.15) 0 0 calc(0.25rem * var(--mantine-scale)) inset;
}

.m_95709ac0 {
  position: absolute;
  inset: 0;
  border-radius: var(--cs-radius);
  background-size: calc(0.5rem * var(--mantine-scale)) calc(0.5rem * var(--mantine-scale));
  background-position:
    0 0,
    0 calc(0.25rem * var(--mantine-scale)),
    calc(0.25rem * var(--mantine-scale)) calc(-0.25rem * var(--mantine-scale)),
    calc(-0.25rem * var(--mantine-scale)) 0;
  background-image: linear-gradient(45deg, var(--alpha-overlay-color) 25%, transparent 25%),
    linear-gradient(-45deg, var(--alpha-overlay-color) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, var(--alpha-overlay-color) 75%),
    linear-gradient(-45deg, var(--alpha-overlay-bg) 75%, var(--alpha-overlay-color) 75%);
}

.m_93e74e3 {
  position: absolute;
  inset: 0;
  border-radius: var(--cs-radius);
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
}

.m_fee9c77 {
  --cp-width-xs: calc(11.25rem * var(--mantine-scale));
  --cp-width-sm: calc(12.5rem * var(--mantine-scale));
  --cp-width-md: calc(15rem * var(--mantine-scale));
  --cp-width-lg: calc(17.5rem * var(--mantine-scale));
  --cp-width-xl: calc(20rem * var(--mantine-scale));

  --cp-preview-size-xs: calc(1.625rem * var(--mantine-scale));
  --cp-preview-size-sm: calc(2.125rem * var(--mantine-scale));
  --cp-preview-size-md: calc(2.625rem * var(--mantine-scale));
  --cp-preview-size-lg: calc(3.125rem * var(--mantine-scale));
  --cp-preview-size-xl: calc(3.375rem * var(--mantine-scale));

  --cp-thumb-size-xs: calc(0.5rem * var(--mantine-scale));
  --cp-thumb-size-sm: calc(0.75rem * var(--mantine-scale));
  --cp-thumb-size-md: calc(1rem * var(--mantine-scale));
  --cp-thumb-size-lg: calc(1.25rem * var(--mantine-scale));
  --cp-thumb-size-xl: calc(1.375rem * var(--mantine-scale));

  --cp-saturation-height-xs: calc(6.25rem * var(--mantine-scale));
  --cp-saturation-height-sm: calc(6.875rem * var(--mantine-scale));
  --cp-saturation-height-md: calc(7.5rem * var(--mantine-scale));
  --cp-saturation-height-lg: calc(8.75rem * var(--mantine-scale));
  --cp-saturation-height-xl: calc(10rem * var(--mantine-scale));

  --cp-preview-size: var(--cp-preview-size-sm);
  --cp-thumb-size: var(--cp-thumb-size-sm);
  --cp-saturation-height: var(--cp-saturation-height-sm);
  --cp-width: var(--cp-width-sm);
  --cp-body-spacing: var(--mantine-spacing-sm);

  width: var(--cp-width);
  padding: calc(0.0625rem * var(--mantine-scale));
}

  .m_fee9c77:where([data-full-width]) {
    width: 100%;
  }

.m_9dddfbac {
  width: var(--cp-preview-size);
  height: var(--cp-preview-size);
}

.m_bffecc3e {
  display: flex;
  padding-top: calc(var(--cp-body-spacing) / 2);
}

.m_3283bb96 {
  flex: 1;
}

.m_3283bb96:not(:only-child) {
    margin-inline-end: var(--mantine-spacing-xs);
  }

.m_40d572ba {
  overflow: hidden;
  position: absolute;
  box-shadow: 0 0 1px rgba(0, 0, 0, 0.6);
  border: 2px solid var(--mantine-color-white);
  width: var(--cp-thumb-size);
  height: var(--cp-thumb-size);
  border-radius: var(--cp-thumb-size);
  left: calc(var(--thumb-x-offset) - var(--cp-thumb-size) / 2);
  top: calc(var(--thumb-y-offset) - var(--cp-thumb-size) / 2);
}

.m_d8ee6fd8 {
  height: unset !important;
  width: unset !important;
  min-width: 0 !important;
  min-height: 0 !important;
  margin: calc(0.125rem * var(--mantine-scale));
  cursor: pointer;
  padding-bottom: calc(var(--cp-swatch-size) - calc(0.25rem * var(--mantine-scale)));
  flex: 0 0 calc(var(--cp-swatch-size) - calc(0.25rem * var(--mantine-scale)));
}

.m_5711e686 {
  margin-top: calc(0.3125rem * var(--mantine-scale));
  margin-inline: calc(-0.125rem * var(--mantine-scale));
  display: flex;
  flex-wrap: wrap;
}

.m_202a296e {
  --cp-thumb-size-xs: calc(0.5rem * var(--mantine-scale));
  --cp-thumb-size-sm: calc(0.75rem * var(--mantine-scale));
  --cp-thumb-size-md: calc(1rem * var(--mantine-scale));
  --cp-thumb-size-lg: calc(1.25rem * var(--mantine-scale));
  --cp-thumb-size-xl: calc(1.375rem * var(--mantine-scale));

  -webkit-tap-highlight-color: transparent;
  position: relative;
  height: var(--cp-saturation-height);
  border-radius: var(--mantine-radius-sm);
  margin: calc(var(--cp-thumb-size) / 2);
}

.m_202a296e:where([data-focus-ring='auto']):focus:focus-visible .m_40d572ba {
        outline: 2px solid var(--mantine-color-blue-filled);
      }

.m_202a296e:where([data-focus-ring='always']):focus .m_40d572ba {
        outline: 2px solid var(--mantine-color-blue-filled);
      }

.m_11b3db02 {
  position: absolute;
  border-radius: var(--mantine-radius-sm);
  inset: calc(var(--cp-thumb-size) * -1 / 2 - calc(0.0625rem * var(--mantine-scale)));
}

.m_d856d47d {
  --cp-thumb-size-xs: calc(0.5rem * var(--mantine-scale));
  --cp-thumb-size-sm: calc(0.75rem * var(--mantine-scale));
  --cp-thumb-size-md: calc(1rem * var(--mantine-scale));
  --cp-thumb-size-lg: calc(1.25rem * var(--mantine-scale));
  --cp-thumb-size-xl: calc(1.375rem * var(--mantine-scale));
  --cp-thumb-size: var(--cp-thumb-size, calc(0.75rem * var(--mantine-scale)));

  position: relative;
  height: calc(var(--cp-thumb-size) + calc(0.125rem * var(--mantine-scale)));
  margin-inline: calc(var(--cp-thumb-size) / 2);
  outline: none;
}

.m_d856d47d + .m_d856d47d {
    margin-top: calc(0.375rem * var(--mantine-scale));
  }

.m_d856d47d:where([data-focus-ring='auto']):focus:focus-visible .m_40d572ba {
        outline: 2px solid var(--mantine-color-blue-filled);
      }

.m_d856d47d:where([data-focus-ring='always']):focus .m_40d572ba {
        outline: 2px solid var(--mantine-color-blue-filled);
      }

:where([data-mantine-color-scheme='light']) .m_d856d47d {
    --slider-checkers: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_d856d47d {
    --slider-checkers: var(--mantine-color-dark-4);
}

.m_8f327113 {
  position: absolute;
  top: 0;
  bottom: 0;
  inset-inline: calc(var(--cp-thumb-size) * -1 / 2 - calc(0.0625rem * var(--mantine-scale)));
  border-radius: 10000rem;
}

.m_b077c2bc {
  --ci-eye-dropper-icon-size-xs: calc(0.875rem * var(--mantine-scale));
  --ci-eye-dropper-icon-size-sm: calc(1rem * var(--mantine-scale));
  --ci-eye-dropper-icon-size-md: calc(1.125rem * var(--mantine-scale));
  --ci-eye-dropper-icon-size-lg: calc(1.25rem * var(--mantine-scale));
  --ci-eye-dropper-icon-size-xl: calc(1.375rem * var(--mantine-scale));
  --ci-eye-dropper-icon-size: var(--ci-eye-dropper-icon-size-sm);
}

.m_c5ccdcab {
  --ci-preview-size-xs: calc(1rem * var(--mantine-scale));
  --ci-preview-size-sm: calc(1.125rem * var(--mantine-scale));
  --ci-preview-size-md: calc(1.375rem * var(--mantine-scale));
  --ci-preview-size-lg: calc(1.75rem * var(--mantine-scale));
  --ci-preview-size-xl: calc(2.25rem * var(--mantine-scale));
  --ci-preview-size: var(--ci-preview-size-sm);
}

.m_5ece2cd7 {
  padding: calc(0.5rem * var(--mantine-scale));
}

.m_7485cace {
  --container-size-xs: calc(33.75rem * var(--mantine-scale));
  --container-size-sm: calc(45rem * var(--mantine-scale));
  --container-size-md: calc(60rem * var(--mantine-scale));
  --container-size-lg: calc(71.25rem * var(--mantine-scale));
  --container-size-xl: calc(82.5rem * var(--mantine-scale));
  --container-size: var(--container-size-md);

  max-width: var(--container-size);
  padding-inline: var(--mantine-spacing-md);
  margin-inline: auto;
}

  .m_7485cace:where([data-fluid]) {
    max-width: 100%;
  }

.m_e2125a27 {
  --dialog-size-xs: calc(10rem * var(--mantine-scale));
  --dialog-size-sm: calc(12.5rem * var(--mantine-scale));
  --dialog-size-md: calc(21.25rem * var(--mantine-scale));
  --dialog-size-lg: calc(25rem * var(--mantine-scale));
  --dialog-size-xl: calc(31.25rem * var(--mantine-scale));
  --dialog-size: var(--dialog-size-md);

  position: relative;
  width: var(--dialog-size);
  max-width: calc(100vw - var(--mantine-spacing-xl) * 2);
  min-height: calc(3.125rem * var(--mantine-scale));
}

.m_5abab665 {
  position: absolute;
  top: calc(var(--mantine-spacing-md) / 2);
  inset-inline-end: calc(var(--mantine-spacing-md) / 2);
}

.m_3eebeb36 {
  --divider-size-xs: calc(0.0625rem * var(--mantine-scale));
  --divider-size-sm: calc(0.125rem * var(--mantine-scale));
  --divider-size-md: calc(0.1875rem * var(--mantine-scale));
  --divider-size-lg: calc(0.25rem * var(--mantine-scale));
  --divider-size-xl: calc(0.3125rem * var(--mantine-scale));
  --divider-size: var(--divider-size-xs);
}

  :where([data-mantine-color-scheme='light']) .m_3eebeb36 {
    --divider-color: var(--mantine-color-gray-3);
}

  :where([data-mantine-color-scheme='dark']) .m_3eebeb36 {
    --divider-color: var(--mantine-color-dark-4);
}

  .m_3eebeb36:where([data-orientation='horizontal']) {
    border-top: var(--divider-size) var(--divider-border-style, solid) var(--divider-color);
  }

  .m_3eebeb36:where([data-orientation='vertical']) {
    border-inline-start: var(--divider-size) var(--divider-border-style, solid) var(--divider-color);
    height: auto;
    align-self: stretch;
  }

  .m_3eebeb36:where([data-with-label]) {
    border: 0;
  }

.m_9e365f20 {
  display: flex;
  align-items: center;
  font-size: var(--mantine-font-size-xs);
  color: var(--mantine-color-dimmed);
  white-space: nowrap;
}

.m_9e365f20:where([data-position='left'])::before {
    display: none;
  }

.m_9e365f20:where([data-position='right'])::after {
    display: none;
  }

.m_9e365f20::before {
    content: '';
    flex: 1;
    height: calc(0.0625rem * var(--mantine-scale));
    border-top: var(--divider-size) var(--divider-border-style, solid) var(--divider-color);
    margin-inline-end: var(--mantine-spacing-xs);
  }

.m_9e365f20::after {
    content: '';
    flex: 1;
    height: calc(0.0625rem * var(--mantine-scale));
    border-top: var(--divider-size) var(--divider-border-style, solid) var(--divider-color);
    margin-inline-start: var(--mantine-spacing-xs);
  }

.m_f11b401e {
  --drawer-size-xs: calc(20rem * var(--mantine-scale));
  --drawer-size-sm: calc(23.75rem * var(--mantine-scale));
  --drawer-size-md: calc(27.5rem * var(--mantine-scale));
  --drawer-size-lg: calc(38.75rem * var(--mantine-scale));
  --drawer-size-xl: calc(48.75rem * var(--mantine-scale));
  --drawer-size: var(--drawer-size-md);
  --drawer-offset: 0rem;
}

.m_5a7c2c9 {
  z-index: 1000;
}

.m_b8a05bbd {
  flex: var(--drawer-flex, 0 0 var(--drawer-size));
  height: var(--drawer-height, calc(100% - var(--drawer-offset) * 2));
  margin: var(--drawer-offset);
  max-width: calc(100% - var(--drawer-offset) * 2);
  max-height: calc(100% - var(--drawer-offset) * 2);
  overflow-y: auto;
}

.m_b8a05bbd[data-hidden] {
    opacity: 0 !important;
    pointer-events: none;
  }

.m_31cd769a {
  display: flex;
  justify-content: var(--drawer-justify, flex-start);
  align-items: var(--drawer-align, flex-start);
}

.m_e9408a47 {
  padding: var(--mantine-spacing-lg);
  padding-top: var(--mantine-spacing-xs);
  border-radius: var(--fieldset-radius, var(--mantine-radius-default));
  min-inline-size: auto;
}

.m_84c9523a {
  border: calc(0.0625rem * var(--mantine-scale)) solid;
}

:where([data-mantine-color-scheme='light']) .m_84c9523a {
    border-color: var(--mantine-color-gray-3);
    background-color: var(--mantine-color-white);
}

:where([data-mantine-color-scheme='dark']) .m_84c9523a {
    border-color: var(--mantine-color-dark-4);
    background-color: var(--mantine-color-dark-7);
}

.m_ef274e49 {
  border: calc(0.0625rem * var(--mantine-scale)) solid;
}

:where([data-mantine-color-scheme='light']) .m_ef274e49 {
    border-color: var(--mantine-color-gray-3);
    background-color: var(--mantine-color-gray-0);
}

:where([data-mantine-color-scheme='dark']) .m_ef274e49 {
    border-color: var(--mantine-color-dark-4);
    background-color: var(--mantine-color-dark-6);
}

.m_eda993d3 {
  padding: 0;
  border: 0;
  border-radius: 0;
}

.m_90794832 {
  font-size: var(--mantine-font-size-sm);
}

.m_74ca27fe {
  padding: 0;
  margin-bottom: var(--mantine-spacing-sm);
}

.m_8478a6da {
  container: mantine-grid / inline-size;
}

.m_410352e9 {
  --grid-overflow: visible;
  --grid-margin: calc(var(--grid-gutter) / -2);
  --grid-col-padding: calc(var(--grid-gutter) / 2);

  overflow: var(--grid-overflow);
}

.m_dee7bd2f {
  width: calc(100% + var(--grid-gutter));
  display: flex;
  flex-wrap: wrap;
  justify-content: var(--grid-justify);
  align-items: var(--grid-align);
  margin: var(--grid-margin);
}

.m_96bdd299 {
  --col-flex-grow: 0;
  --col-offset: 0rem;

  flex-shrink: 0;
  order: var(--col-order);
  flex-basis: var(--col-flex-basis);
  width: var(--col-width);
  max-width: var(--col-max-width);
  flex-grow: var(--col-flex-grow);
  margin-inline-start: var(--col-offset);
  padding: var(--grid-col-padding);
}

.m_bcb3f3c2 {
  color: var(--mantine-color-black);
}

  :where([data-mantine-color-scheme='light']) .m_bcb3f3c2 {
    background-color: var(--mark-bg-light);
}

  :where([data-mantine-color-scheme='dark']) .m_bcb3f3c2 {
    background-color: var(--mark-bg-dark);
}

.m_9e117634 {
  display: block;
  flex: 0;
  object-fit: var(--image-object-fit, cover);
  width: 100%;
  border-radius: var(--image-radius, 0);
}

@keyframes m_885901b1 {
  0% {
    opacity: 0.6;
    transform: scale(0);
  }

  100% {
    opacity: 0;
    transform: scale(2.8);
  }
}

.m_e5262200 {
  --indicator-size: calc(0.625rem * var(--mantine-scale));
  --indicator-color: var(--mantine-primary-color-filled);

  position: relative;
  display: block;
}

.m_e5262200:where([data-inline]) {
    display: inline-block;
  }

.m_760d1fb1 {
  position: absolute;
  top: var(--indicator-top);
  left: var(--indicator-left);
  right: var(--indicator-right);
  bottom: var(--indicator-bottom);
  transform: translate(var(--indicator-translate-x), var(--indicator-translate-y));
  min-width: var(--indicator-size);
  height: var(--indicator-size);
  border-radius: var(--indicator-radius, 1000rem);
  z-index: var(--indicator-z-index, 200);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--mantine-font-size-xs);
  background-color: var(--indicator-color);
  color: var(--indicator-text-color, var(--mantine-color-white));
  white-space: nowrap;
}

.m_760d1fb1::before {
    content: '';
    position: absolute;
    inset: 0;
    background-color: var(--indicator-color);
    border-radius: var(--indicator-radius, 1000rem);
    z-index: -1;
  }

.m_760d1fb1:where([data-with-label]) {
    padding-inline: calc(var(--mantine-spacing-xs) / 2);
  }

.m_760d1fb1:where([data-with-border]) {
    border: 2px solid var(--mantine-color-body);
  }

.m_760d1fb1[data-processing]::before {
      animation: m_885901b1 1000ms linear infinite;
    }

.m_dc6f14e2 {
  --kbd-fz-xs: calc(0.625rem * var(--mantine-scale));
  --kbd-fz-sm: calc(0.75rem * var(--mantine-scale));
  --kbd-fz-md: calc(0.875rem * var(--mantine-scale));
  --kbd-fz-lg: calc(1rem * var(--mantine-scale));
  --kbd-fz-xl: calc(1.25rem * var(--mantine-scale));
  --kbd-fz: var(--kbd-fz-sm);

  --kbd-padding-xs: calc(0.125rem * var(--mantine-scale)) calc(0.25rem * var(--mantine-scale));
  --kbd-padding-sm: calc(0.1875rem * var(--mantine-scale)) calc(0.3125rem * var(--mantine-scale));
  --kbd-padding-md: calc(0.25rem * var(--mantine-scale)) calc(0.4375rem * var(--mantine-scale));
  --kbd-padding-lg: calc(0.3125rem * var(--mantine-scale)) calc(0.5625rem * var(--mantine-scale));
  --kbd-padding-xl: calc(0.5rem * var(--mantine-scale)) calc(0.875rem * var(--mantine-scale));
  --kbd-padding: var(--kbd-padding-sm);

  font-family: var(--mantine-font-family-monospace);
  line-height: var(--mantine-line-height);
  font-weight: 700;
  padding: var(--kbd-padding);
  font-size: var(--kbd-fz);
  border-radius: var(--mantine-radius-sm);
  border: calc(0.0625rem * var(--mantine-scale)) solid;
  border-bottom-width: calc(0.1875rem * var(--mantine-scale));
  unicode-bidi: embed;
}

  :where([data-mantine-color-scheme='light']) .m_dc6f14e2 {
    border-color: var(--mantine-color-gray-3);
    color: var(--mantine-color-gray-7);
    background-color: var(--mantine-color-gray-0);
}

  :where([data-mantine-color-scheme='dark']) .m_dc6f14e2 {
    border-color: var(--mantine-color-dark-4);
    color: var(--mantine-color-dark-0);
    background-color: var(--mantine-color-dark-6);
}

.m_abbac491 {
  --list-fz: var(--mantine-font-size-md);
  --list-lh: var(--mantine-line-height-md);

  list-style-position: inside;
  font-size: var(--list-fz);
  line-height: var(--list-lh);
  margin: 0;
  padding: 0;
}

  .m_abbac491:where([data-with-padding]) {
    padding-inline-start: var(--mantine-spacing-md);
  }

.m_abb6bec2 {
  white-space: nowrap;
  line-height: var(--list-lh);
}

.m_abb6bec2:where([data-with-icon]) {
    list-style: none;
  }

.m_abb6bec2:where([data-with-icon]) .m_75cd9f71 {
      --li-direction: row;
      --li-align: center;
    }

.m_abb6bec2:where(:not(:first-of-type)) {
    margin-top: var(--list-spacing, 0);
  }

.m_abb6bec2:where([data-centered]) {
    line-height: 1;
  }

.m_75cd9f71 {
  display: inline-flex;
  flex-direction: var(--li-direction, column);
  align-items: var(--li-align, flex-start);
  white-space: normal;
}

.m_60f83e5b {
  display: inline-block;
  vertical-align: middle;
  margin-inline-end: var(--mantine-spacing-sm);
}

.m_6e45937b {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  z-index: var(--lo-z-index);
}

.m_e8eb006c {
  position: relative;
  z-index: calc(var(--lo-z-index) + 1);
}

.m_df587f17 {
  z-index: var(--lo-z-index);
}

.m_dc9b7c9f {
  padding: calc(0.25rem * var(--mantine-scale));
}

.m_9bfac126 {
  color: var(--mantine-color-dimmed);
  font-weight: 500;
  font-size: var(--mantine-font-size-xs);
  padding: calc(var(--mantine-spacing-xs) / 2) var(--mantine-spacing-sm);
  cursor: default;
}

.m_efdf90cb {
  margin-top: calc(0.25rem * var(--mantine-scale));
  margin-bottom: calc(0.25rem * var(--mantine-scale));
  border-top: calc(0.0625rem * var(--mantine-scale)) solid;
}

:where([data-mantine-color-scheme='light']) .m_efdf90cb {
    border-color: var(--mantine-color-gray-2);
}

:where([data-mantine-color-scheme='dark']) .m_efdf90cb {
    border-color: var(--mantine-color-dark-4);
}

.m_99ac2aa1 {
  font-size: var(--mantine-font-size-sm);
  width: 100%;
  padding: calc(var(--mantine-spacing-xs) / 1.5) var(--mantine-spacing-sm);
  border-radius: var(--popover-radius, var(--mantine-radius-default));
  color: var(--menu-item-color, var(--mantine-color-text));
  display: flex;
  align-items: center;
  user-select: none;
}

.m_99ac2aa1:where([data-disabled], :disabled) {
    color: var(--mantine-color-dimmed);
    opacity: 0.6;
    cursor: not-allowed;
  }

:where([data-mantine-color-scheme='light']) .m_99ac2aa1:where([data-hovered]):where(:not(:disabled, [data-disabled])) {
        background-color: var(--menu-item-hover, var(--mantine-color-gray-1));
}

:where([data-mantine-color-scheme='dark']) .m_99ac2aa1:where([data-hovered]):where(:not(:disabled, [data-disabled])) {
        background-color: var(--menu-item-hover, var(--mantine-color-dark-4));
}

.m_5476e0d3 {
  flex: 1;
}

.m_8b75e504 {
  display: flex;
  justify-content: center;
  align-items: center;
}

.m_8b75e504:where([data-position='left']) {
    margin-inline-end: var(--mantine-spacing-xs);
  }

.m_8b75e504:where([data-position='right']) {
    margin-inline-start: var(--mantine-spacing-xs);
  }

.m_9df02822 {
  --modal-size-xs: calc(20rem * var(--mantine-scale));
  --modal-size-sm: calc(23.75rem * var(--mantine-scale));
  --modal-size-md: calc(27.5rem * var(--mantine-scale));
  --modal-size-lg: calc(38.75rem * var(--mantine-scale));
  --modal-size-xl: calc(48.75rem * var(--mantine-scale));
  --modal-size: var(--modal-size-md);

  --modal-y-offset: 5dvh;
  --modal-x-offset: 5vw;
}

  .m_9df02822[data-full-screen] {
    --modal-border-radius: 0 !important;
  }

  .m_9df02822[data-full-screen] .m_54c44539 {
      --modal-content-flex: 0 0 100%;
      --modal-content-max-height: auto;
      --modal-content-height: 100dvh;
    }

  .m_9df02822[data-full-screen] .m_1f958f16 {
      --modal-inner-y-offset: 0;
      --modal-inner-x-offset: 0;
    }

  .m_9df02822[data-centered] .m_1f958f16 {
      --modal-inner-align: center;
    }

.m_d0e2b9cd {
  border-start-start-radius: var(--modal-radius, var(--mantine-radius-default));
  border-start-end-radius: var(--modal-radius, var(--mantine-radius-default));
}

.m_54c44539 {
  flex: var(--modal-content-flex, 0 0 var(--modal-size));
  max-width: 100%;
  max-height: var(--modal-content-max-height, calc(100dvh - var(--modal-y-offset) * 2));
  height: var(--modal-content-height, auto);
  overflow-y: auto;
}

.m_54c44539[data-full-screen] {
    border-radius: 0;
  }

.m_54c44539[data-hidden] {
    opacity: 0 !important;
    pointer-events: none;
  }

.m_1f958f16 {
  display: flex;
  justify-content: center;
  align-items: var(--modal-inner-align, flex-start);
  padding-top: var(--modal-inner-y-offset, var(--modal-y-offset));
  padding-bottom: var(--modal-inner-y-offset, var(--modal-y-offset));
  padding-inline: var(--modal-inner-x-offset, var(--modal-x-offset));
}

.m_7cda1cd6 {
  --pill-fz-xs: calc(0.625rem * var(--mantine-scale));
  --pill-fz-sm: calc(0.75rem * var(--mantine-scale));
  --pill-fz-md: calc(0.875rem * var(--mantine-scale));
  --pill-fz-lg: calc(1rem * var(--mantine-scale));
  --pill-fz-xl: calc(1.125rem * var(--mantine-scale));

  --pill-height-xs: calc(1.125rem * var(--mantine-scale));
  --pill-height-sm: calc(1.375rem * var(--mantine-scale));
  --pill-height-md: calc(1.5625rem * var(--mantine-scale));
  --pill-height-lg: calc(1.75rem * var(--mantine-scale));
  --pill-height-xl: calc(2rem * var(--mantine-scale));

  --pill-fz: var(--pill-fz-sm);
  --pill-height: var(--pill-height-sm);

  font-size: var(--pill-fz);
  flex: 0;
  height: var(--pill-height);
  padding-inline: 0.8em;
  display: inline-flex;
  align-items: center;
  border-radius: var(--pill-radius, 1000rem);
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  -webkit-user-select: none;
  max-width: 100%;
}

  :where([data-mantine-color-scheme='dark']) .m_7cda1cd6 {
    background-color: var(--mantine-color-dark-7);
    color: var(--mantine-color-dark-0);
}

  :where([data-mantine-color-scheme='light']) .m_7cda1cd6 {
    color: var(--mantine-color-black);
}

  .m_7cda1cd6:where([data-with-remove]:not(:has(button:disabled))) {
    padding-inline-end: 0;
  }

  .m_7cda1cd6:where([data-disabled], :has(button:disabled)) {
    cursor: not-allowed;
  }

:where([data-mantine-color-scheme='light']) .m_44da308b {
    background-color: var(--mantine-color-gray-1);
}

:where([data-mantine-color-scheme='light']) .m_44da308b:where([data-disabled], :has(button:disabled)) {
      background-color: var(--mantine-color-gray-3);
    }

:where([data-mantine-color-scheme='light']) .m_e3a01f8 {
    background-color: var(--mantine-color-white);
}

:where([data-mantine-color-scheme='light']) .m_e3a01f8:where([data-disabled], :has(button:disabled)) {
      background-color: var(--mantine-color-gray-3);
    }

.m_1e0e6180 {
  cursor: inherit;
  overflow: hidden;
  height: 100%;
  line-height: var(--pill-height);
  text-overflow: ellipsis;
}

.m_ae386778 {
  color: inherit;
  font-size: inherit;
  height: 100%;
  min-height: unset;
  min-width: 2em;
  width: unset;
  border-radius: 0;
  padding-inline-start: 0.1em;
  padding-inline-end: 0.3em;
  flex: 0;
  border-end-end-radius: var(--pill-radius, 50%);
  border-start-end-radius: var(--pill-radius, 50%);
}

.m_7cda1cd6[data-disabled] > .m_ae386778,
  .m_ae386778:disabled {
    display: none;
    background-color: transparent;
    width: 0.8em;
    min-width: 0.8em;
    padding: 0;
    cursor: not-allowed;
  }

.m_7cda1cd6[data-disabled] > .m_ae386778 > svg, .m_ae386778:disabled > svg {
      display: none;
    }

.m_ae386778 > svg {
    pointer-events: none;
  }

.m_1dcfd90b {
  --pg-gap-xs: calc(0.375rem * var(--mantine-scale));
  --pg-gap-sm: calc(0.5rem * var(--mantine-scale));
  --pg-gap-md: calc(0.625rem * var(--mantine-scale));
  --pg-gap-lg: calc(0.75rem * var(--mantine-scale));
  --pg-gap-xl: calc(0.75rem * var(--mantine-scale));
  --pg-gap: var(--pg-gap-sm);

  display: flex;
  align-items: center;
  gap: var(--pg-gap);
  flex-wrap: wrap;
}

.m_45c4369d {
  background-color: transparent;
  appearance: none;
  min-width: calc(6.25rem * var(--mantine-scale));
  flex: 1;
  border: 0;
  font-size: inherit;
  height: 1.6em;
  color: inherit;
  padding: 0;
}

  .m_45c4369d::placeholder {
    color: var(--input-placeholder-color);
    opacity: 1;
  }

  .m_45c4369d:where([data-type='hidden'], [data-type='auto']) {
    height: calc(0.0625rem * var(--mantine-scale));
    width: calc(0.0625rem * var(--mantine-scale));
    top: 0;
    left: 0;
    pointer-events: none;
    position: absolute;
    opacity: 0;
  }

  .m_45c4369d:focus {
    outline: none;
  }

  .m_45c4369d:where([data-type='auto']:focus) {
    height: 1.6em;
    visibility: visible;
    opacity: 1;
    position: static;
  }

  .m_45c4369d:where([data-pointer]:not([data-disabled], :disabled)) {
    cursor: pointer;
  }

  .m_45c4369d:where([data-disabled], :disabled) {
    cursor: not-allowed;
  }

.m_f0824112 {
  --nl-bg: var(--mantine-primary-color-light);
  --nl-hover: var(--mantine-primary-color-light-hover);
  --nl-color: var(--mantine-primary-color-light-color);

  display: flex;
  align-items: center;
  width: 100%;
  padding: 8px var(--mantine-spacing-sm);
  user-select: none;
}

  @media (hover: hover) {
    :where([data-mantine-color-scheme='light']) .m_f0824112:hover {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_f0824112:hover {
      background-color: var(--mantine-color-dark-6);
  }
}

  @media (hover: none) {
    :where([data-mantine-color-scheme='light']) .m_f0824112:active {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_f0824112:active {
      background-color: var(--mantine-color-dark-6);
  }
}

  .m_f0824112:where([data-disabled]) {
    opacity: 0.4;
    pointer-events: none;
  }

  .m_f0824112:where([data-active], [aria-current='page']) {
    background-color: var(--nl-bg);
    color: var(--nl-color);
  }

  @media (hover: hover) {

  .m_f0824112:where([data-active], [aria-current='page']):hover {
      background-color: var(--nl-hover);
  }
}

  @media (hover: none) {

  .m_f0824112:where([data-active], [aria-current='page']):active {
      background-color: var(--nl-hover);
  }
}

  .m_f0824112:where([data-active], [aria-current='page']) .m_57492dcc {
      --description-opacity: 0.9;
      --description-color: var(--nl-color);
    }

.m_690090b5 {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 150ms ease;
}

.m_690090b5 > svg {
    display: block;
  }

.m_690090b5:where([data-position='left']) {
    margin-inline-end: var(--mantine-spacing-sm);
  }

.m_690090b5:where([data-position='right']) {
    margin-inline-start: var(--mantine-spacing-sm);
  }

.m_690090b5:where([data-rotate]) {
    transform: rotate(90deg);
  }

.m_1f6ac4c4 {
  font-size: var(--mantine-font-size-sm);
}

.m_f07af9d2 {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
}

.m_f07af9d2:where([data-no-wrap]) {
    white-space: nowrap;
  }

.m_57492dcc {
  display: block;
  font-size: var(--mantine-font-size-xs);
  opacity: var(--description-opacity, 1);
  color: var(--description-color, var(--mantine-color-dimmed));
  overflow: hidden;
  text-overflow: ellipsis;
}

:where([data-no-wrap]) .m_57492dcc {
    white-space: nowrap;
  }

.m_e17b862f {
  padding-inline-start: var(--nl-offset, var(--mantine-spacing-lg));
}

.m_1fd8a00b {
  transform: rotate(-90deg);
}

.m_a513464 {
  --notification-radius: var(--mantine-radius-default);
  --notification-color: var(--mantine-primary-color-filled);

  overflow: hidden;
  box-sizing: border-box;
  position: relative;
  display: flex;
  align-items: center;
  padding-inline-start: calc(1.375rem * var(--mantine-scale));
  padding-inline-end: var(--mantine-spacing-xs);
  padding-top: var(--mantine-spacing-xs);
  padding-bottom: var(--mantine-spacing-xs);
  border-radius: var(--notification-radius);
  box-shadow: var(--mantine-shadow-lg);
}

  .m_a513464::before {
    content: '';
    display: block;
    position: absolute;
    width: calc(0.375rem * var(--mantine-scale));
    top: var(--notification-radius);
    bottom: var(--notification-radius);
    inset-inline-start: calc(0.25rem * var(--mantine-scale));
    border-radius: var(--notification-radius);
    background-color: var(--notification-color);
  }

  :where([data-mantine-color-scheme='light']) .m_a513464 {
    background-color: var(--mantine-color-white);
}

  :where([data-mantine-color-scheme='dark']) .m_a513464 {
    background-color: var(--mantine-color-dark-6);
}

  .m_a513464:where([data-with-icon]) {
    padding-inline-start: var(--mantine-spacing-xs);
  }

  .m_a513464:where([data-with-icon])::before {
      display: none;
    }

  :where([data-mantine-color-scheme='light']) .m_a513464:where([data-with-border]) {
      border: 1px solid var(--mantine-color-gray-3);
}

  :where([data-mantine-color-scheme='dark']) .m_a513464:where([data-with-border]) {
      border: 1px solid var(--mantine-color-dark-4);
}

.m_a4ceffb {
  box-sizing: border-box;
  margin-inline-end: var(--mantine-spacing-md);
  width: calc(1.75rem * var(--mantine-scale));
  height: calc(1.75rem * var(--mantine-scale));
  border-radius: calc(1.75rem * var(--mantine-scale));
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--notification-color);
  color: var(--mantine-color-white);
}

.m_b0920b15 {
  margin-inline-end: var(--mantine-spacing-md);
}

.m_a49ed24 {
  flex: 1;
  overflow: hidden;
  margin-inline-end: var(--mantine-spacing-xs);
}

.m_3feedf16 {
  margin-bottom: calc(0.125rem * var(--mantine-scale));
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: var(--mantine-font-size-sm);
  line-height: var(--mantine-line-height-sm);
  font-weight: 500;
}

:where([data-mantine-color-scheme='light']) .m_3feedf16 {
    color: var(--mantine-color-gray-9);
}

:where([data-mantine-color-scheme='dark']) .m_3feedf16 {
    color: var(--mantine-color-white);
}

.m_3d733a3a {
  font-size: var(--mantine-font-size-sm);
  line-height: var(--mantine-line-height-sm);
  overflow: hidden;
  text-overflow: ellipsis;
}

:where([data-mantine-color-scheme='light']) .m_3d733a3a {
    color: var(--mantine-color-black);
}

:where([data-mantine-color-scheme='dark']) .m_3d733a3a {
    color: var(--mantine-color-dark-0);
}

:where([data-mantine-color-scheme='light']) .m_3d733a3a:where([data-with-title]) {
      color: var(--mantine-color-gray-6);
}

:where([data-mantine-color-scheme='dark']) .m_3d733a3a:where([data-with-title]) {
      color: var(--mantine-color-dark-2);
}

@media (hover: hover) {
    :where([data-mantine-color-scheme='light']) .m_919a4d88:hover {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_919a4d88:hover {
      background-color: var(--mantine-color-dark-8);
  }
}

@media (hover: none) {
    :where([data-mantine-color-scheme='light']) .m_919a4d88:active {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_919a4d88:active {
      background-color: var(--mantine-color-dark-8);
  }
}

.m_e2f5cd4e {
  --ni-right-section-width-xs: calc(1.0625rem * var(--mantine-scale));
  --ni-right-section-width-sm: calc(1.5rem * var(--mantine-scale));
  --ni-right-section-width-md: calc(1.6875rem * var(--mantine-scale));
  --ni-right-section-width-lg: calc(1.9375rem * var(--mantine-scale));
  --ni-right-section-width-xl: calc(2.125rem * var(--mantine-scale));
}

.m_95e17d22 {
  --ni-chevron-size-xs: calc(0.625rem * var(--mantine-scale));
  --ni-chevron-size-sm: calc(0.875rem * var(--mantine-scale));
  --ni-chevron-size-md: calc(1rem * var(--mantine-scale));
  --ni-chevron-size-lg: calc(1.125rem * var(--mantine-scale));
  --ni-chevron-size-xl: calc(1.25rem * var(--mantine-scale));
  --ni-chevron-size: var(--ni-chevron-size-sm);

  display: flex;
  flex-direction: column;
  width: 100%;
  height: calc(var(--input-height) - calc(0.125rem * var(--mantine-scale)));
  max-width: calc(var(--ni-chevron-size) * 1.7);
  margin-inline-start: auto;
}

.m_80b4b171 {
  --control-border: 1px solid var(--input-bd);
  --control-radius: calc(var(--input-radius) - calc(0.0625rem * var(--mantine-scale)));

  flex: 0 0 50%;
  width: 100%;
  padding: 0;
  height: calc(var(--input-height) / 2 - calc(0.0625rem * var(--mantine-scale)));
  border-inline-start: var(--control-border);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--mantine-color-text);
  background-color: transparent;
  cursor: pointer;
}

.m_80b4b171:where(:disabled) {
    background-color: transparent;
    cursor: not-allowed;
    opacity: 0.6;
  }

:where([data-mantine-color-scheme='light']) .m_80b4b171:where(:disabled) {
      color: var(--mantine-color-gray-4);
}

:where([data-mantine-color-scheme='dark']) .m_80b4b171:where(:disabled) {
      color: var(--mantine-color-dark-3);
}

.m_e2f5cd4e[data-error] :where(.m_80b4b171) {
    color: var(--mantine-color-error);
  }

@media (hover: hover) {
    :where([data-mantine-color-scheme='light']) .m_80b4b171:hover {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_80b4b171:hover {
      background-color: var(--mantine-color-dark-4);
  }
}

@media (hover: none) {
    :where([data-mantine-color-scheme='light']) .m_80b4b171:active {
      background-color: var(--mantine-color-gray-0);
  }

    :where([data-mantine-color-scheme='dark']) .m_80b4b171:active {
      background-color: var(--mantine-color-dark-4);
  }
}

.m_80b4b171:where(:first-of-type) {
    border-radius: 0;
    border-start-end-radius: var(--control-radius);
  }

.m_80b4b171:last-of-type {
    border-radius: 0;
    border-end-end-radius: var(--control-radius);
  }

.m_4addd315 {
  --pagination-control-size-xs: calc(1.375rem * var(--mantine-scale));
  --pagination-control-size-sm: calc(1.625rem * var(--mantine-scale));
  --pagination-control-size-md: calc(2rem * var(--mantine-scale));
  --pagination-control-size-lg: calc(2.375rem * var(--mantine-scale));
  --pagination-control-size-xl: calc(2.75rem * var(--mantine-scale));
  --pagination-control-size: var(--pagination-control-size-md);
  --pagination-control-fz: var(--mantine-font-size-md);
  --pagination-active-bg: var(--mantine-primary-color-filled);
}

.m_326d024a {
  display: flex;
  align-items: center;
  justify-content: center;
  border: calc(0.0625rem * var(--mantine-scale)) solid;
  cursor: pointer;
  color: var(--mantine-color-text);
  height: var(--pagination-control-size);
  min-width: var(--pagination-control-size);
  font-size: var(--pagination-control-fz);
  line-height: 1;
  border-radius: var(--pagination-control-radius, var(--mantine-radius-default));
}

.m_326d024a:where([data-with-padding]) {
    padding: calc(var(--pagination-control-size) / 4);
  }

.m_326d024a:where(:disabled, [data-disabled]) {
    cursor: not-allowed;
    opacity: 0.4;
  }

:where([data-mantine-color-scheme='light']) .m_326d024a {
    border-color: var(--mantine-color-gray-4);
    background-color: var(--mantine-color-white);
}

@media (hover: hover) {
      :where([data-mantine-color-scheme='light']) .m_326d024a:hover:where(:not(:disabled, [data-disabled])) {
        background-color: var(--mantine-color-gray-0);
      }
}

@media (hover: none) {
      :where([data-mantine-color-scheme='light']) .m_326d024a:active:where(:not(:disabled, [data-disabled])) {
        background-color: var(--mantine-color-gray-0);
      }
}

:where([data-mantine-color-scheme='dark']) .m_326d024a {
    border-color: var(--mantine-color-dark-4);
    background-color: var(--mantine-color-dark-6);
}

@media (hover: hover) {
      :where([data-mantine-color-scheme='dark']) .m_326d024a:hover:where(:not(:disabled, [data-disabled])) {
        background-color: var(--mantine-color-dark-5);
      }
}

@media (hover: none) {
      :where([data-mantine-color-scheme='dark']) .m_326d024a:active:where(:not(:disabled, [data-disabled])) {
        background-color: var(--mantine-color-dark-5);
      }
}

.m_326d024a:where([data-active]) {
    background-color: var(--pagination-active-bg);
    border-color: var(--pagination-active-bg);
    color: var(--pagination-active-color, var(--mantine-color-white));
  }

@media (hover: hover) {

  .m_326d024a:where([data-active]):hover {
      background-color: var(--pagination-active-bg);
  }
}

@media (hover: none) {

  .m_326d024a:where([data-active]):active {
      background-color: var(--pagination-active-bg);
  }
}

.m_4ad7767d {
  height: var(--pagination-control-size);
  min-width: var(--pagination-control-size);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.m_f61ca620 {
  --psi-button-size-xs: calc(1.375rem * var(--mantine-scale));
  --psi-button-size-sm: calc(1.625rem * var(--mantine-scale));
  --psi-button-size-md: calc(1.75rem * var(--mantine-scale));
  --psi-button-size-lg: calc(2rem * var(--mantine-scale));
  --psi-button-size-xl: calc(2.5rem * var(--mantine-scale));

  --psi-icon-size-xs: calc(0.75rem * var(--mantine-scale));
  --psi-icon-size-sm: calc(0.9375rem * var(--mantine-scale));
  --psi-icon-size-md: calc(1.0625rem * var(--mantine-scale));
  --psi-icon-size-lg: calc(1.1875rem * var(--mantine-scale));
  --psi-icon-size-xl: calc(1.3125rem * var(--mantine-scale));

  --psi-button-size: var(--psi-button-size-sm);
  --psi-icon-size: var(--psi-icon-size-sm);
}

.m_ccf8da4c {
  position: relative;
  overflow: hidden;
}

.m_f2d85dd2 {
  font-family: var(--mantine-font-family);
  background-color: transparent;
  border: 0;
  padding-inline-end: var(--input-padding-inline-end);
  padding-inline-start: var(--input-padding-inline-start);
  position: absolute;
  inset: 0;
  outline: 0;
  font-size: inherit;
  line-height: var(--mantine-line-height);
  height: 100%;
  width: 100%;
  color: inherit;
}

.m_ccf8da4c[data-disabled] .m_f2d85dd2,
  .m_f2d85dd2:disabled {
    cursor: not-allowed;
  }

.m_f2d85dd2::placeholder {
    color: var(--input-placeholder-color);
    opacity: 1;
  }

.m_f2d85dd2::-ms-reveal {
    display: none;
  }

.m_b1072d44 {
  width: var(--psi-button-size);
  height: var(--psi-button-size);
  min-width: var(--psi-button-size);
  min-height: var(--psi-button-size);
}

.m_b1072d44:disabled {
    display: none;
  }

.m_f1cb205a {
  --pin-input-size-xs: calc(1.875rem * var(--mantine-scale));
  --pin-input-size-sm: calc(2.25rem * var(--mantine-scale));
  --pin-input-size-md: calc(2.625rem * var(--mantine-scale));
  --pin-input-size-lg: calc(3.125rem * var(--mantine-scale));
  --pin-input-size-xl: calc(3.75rem * var(--mantine-scale));
  --pin-input-size: var(--pin-input-size-sm);
}

.m_cb288ead {
  width: var(--pin-input-size);
  height: var(--pin-input-size);
}

@keyframes m_81a374bd {
  0% {
    background-position: 0 0;
  }

  100% {
    background-position: calc(2.5rem * var(--mantine-scale)) 0;
  }
}

.m_db6d6462 {
  --progress-radius: var(--mantine-radius-default);
  --progress-size: var(--progress-size-md);

  --progress-size-xs: calc(0.1875rem * var(--mantine-scale));
  --progress-size-sm: calc(0.3125rem * var(--mantine-scale));
  --progress-size-md: calc(0.5rem * var(--mantine-scale));
  --progress-size-lg: calc(0.75rem * var(--mantine-scale));
  --progress-size-xl: calc(1rem * var(--mantine-scale));

  position: relative;
  height: var(--progress-size);
  border-radius: var(--progress-radius);
  overflow: hidden;
  display: flex;
}

:where([data-mantine-color-scheme='light']) .m_db6d6462 {
    background-color: var(--mantine-color-gray-2);
}

:where([data-mantine-color-scheme='dark']) .m_db6d6462 {
    background-color: var(--mantine-color-dark-4);
}

.m_2242eb65 {
  background-color: var(--progress-section-color);
  height: 100%;
  width: var(--progress-section-width);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background-size: calc(1.25rem * var(--mantine-scale)) calc(1.25rem * var(--mantine-scale));
  transition: width var(--progress-transition-duration, 100ms) ease;
}

.m_2242eb65:where([data-striped]) {
    background-image: linear-gradient(
      45deg,
      rgba(255, 255, 255, 0.15) 25%,
      transparent 25%,
      transparent 50%,
      rgba(255, 255, 255, 0.15) 50%,
      rgba(255, 255, 255, 0.15) 75%,
      transparent 75%,
      transparent
    );
  }

.m_2242eb65:where([data-animated]) {
    animation: m_81a374bd 1s linear infinite;
  }

.m_2242eb65:where(:last-of-type) {
    border-radius: 0;
    border-start-end-radius: var(--progress-radius);
    border-end-end-radius: var(--progress-radius);
  }

.m_2242eb65:where(:first-of-type) {
    border-radius: 0;
    border-start-start-radius: var(--progress-radius);
    border-end-start-radius: var(--progress-radius);
  }

.m_91e40b74 {
  color: var(--progress-label-color, var(--mantine-color-white));
  font-weight: bold;
  user-select: none;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: min(calc(var(--progress-size) * 0.65), calc(1.125rem * var(--mantine-scale)));
  line-height: 1;
  padding-inline: calc(0.25rem * var(--mantine-scale));
}

.m_9dc8ae12 {
  --card-radius: var(--mantine-radius-default);

  display: block;
  width: 100%;
  border-radius: var(--card-radius);
  cursor: pointer;
}

  .m_9dc8ae12 :where(*) {
    cursor: inherit;
  }

  .m_9dc8ae12:where([data-with-border]) {
    border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  }

  :where([data-mantine-color-scheme='light']) .m_9dc8ae12:where([data-with-border]) {
      border-color: var(--mantine-color-gray-3);
}

  :where([data-mantine-color-scheme='dark']) .m_9dc8ae12:where([data-with-border]) {
      border-color: var(--mantine-color-dark-4);
}

.m_717d7ff6 {
  --radio-size-xs: calc(1rem * var(--mantine-scale));
  --radio-size-sm: calc(1.25rem * var(--mantine-scale));
  --radio-size-md: calc(1.5rem * var(--mantine-scale));
  --radio-size-lg: calc(1.875rem * var(--mantine-scale));
  --radio-size-xl: calc(2.25rem * var(--mantine-scale));

  --radio-icon-size-xs: calc(0.375rem * var(--mantine-scale));
  --radio-icon-size-sm: calc(0.5rem * var(--mantine-scale));
  --radio-icon-size-md: calc(0.625rem * var(--mantine-scale));
  --radio-icon-size-lg: calc(0.875rem * var(--mantine-scale));
  --radio-icon-size-xl: calc(1rem * var(--mantine-scale));

  --radio-icon-size: var(--radio-icon-size-sm);
  --radio-size: var(--radio-size-sm);
  --radio-color: var(--mantine-primary-color-filled);
  --radio-icon-color: var(--mantine-color-white);

  position: relative;
  border: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  width: var(--radio-size);
  min-width: var(--radio-size);
  height: var(--radio-size);
  min-height: var(--radio-size);
  border-radius: var(--radio-radius, 10000px);
  transition:
    border-color 100ms ease,
    background-color 100ms ease;
  cursor: var(--mantine-cursor-type);
  -webkit-tap-highlight-color: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
}

  :where([data-mantine-color-scheme='light']) .m_717d7ff6 {
    background-color: var(--mantine-color-white);
    border-color: var(--mantine-color-gray-4);
}

  :where([data-mantine-color-scheme='dark']) .m_717d7ff6 {
    background-color: var(--mantine-color-dark-6);
    border-color: var(--mantine-color-dark-4);
}

  .m_717d7ff6[data-indeterminate],
  .m_717d7ff6[data-checked] {
    background-color: var(--radio-color);
    border-color: var(--radio-color);
  }

  .m_717d7ff6[data-indeterminate] > .m_3e4da632, .m_717d7ff6[data-checked] > .m_3e4da632 {
      opacity: 1;
      transform: none;
      color: var(--radio-icon-color);
    }

  .m_717d7ff6[data-disabled] {
    cursor: not-allowed;
  }

  :where([data-mantine-color-scheme='light']) .m_717d7ff6[data-disabled] {
      background-color: var(--mantine-color-gray-2);
      border-color: var(--mantine-color-gray-3);
}

  :where([data-mantine-color-scheme='dark']) .m_717d7ff6[data-disabled] {
      background-color: var(--mantine-color-dark-6);
      border-color: var(--mantine-color-dark-6);
}

  [data-mantine-color-scheme='light'] .m_717d7ff6[data-disabled][data-checked] > .m_3e4da632 {
        color: var(--mantine-color-gray-5);
}

  [data-mantine-color-scheme='dark'] .m_717d7ff6[data-disabled][data-checked] > .m_3e4da632 {
        color: var(--mantine-color-dark-3);
}

.m_2980836c[data-indeterminate]:not([data-disabled]),
  .m_2980836c[data-checked]:not([data-disabled]) {
    background-color: transparent;
    border-color: var(--radio-color);
  }

.m_2980836c[data-indeterminate]:not([data-disabled]) > .m_3e4da632, .m_2980836c[data-checked]:not([data-disabled]) > .m_3e4da632 {
      color: var(--radio-color);
      opacity: 1;
      transform: none;
    }

.m_3e4da632 {
  display: block;
  width: var(--radio-icon-size);
  height: var(--radio-icon-size);
  color: transparent;
  pointer-events: none;
  transform: translateY(calc(0.3125rem * var(--mantine-scale))) scale(0.5);
  opacity: 1;
  transition:
    transform 100ms ease,
    opacity 100ms ease;
}

.m_f3f1af94 {
  --radio-size-xs: calc(1rem * var(--mantine-scale));
  --radio-size-sm: calc(1.25rem * var(--mantine-scale));
  --radio-size-md: calc(1.5rem * var(--mantine-scale));
  --radio-size-lg: calc(1.875rem * var(--mantine-scale));
  --radio-size-xl: calc(2.25rem * var(--mantine-scale));
  --radio-size: var(--radio-size-sm);

  --radio-icon-size-xs: calc(0.375rem * var(--mantine-scale));
  --radio-icon-size-sm: calc(0.5rem * var(--mantine-scale));
  --radio-icon-size-md: calc(0.625rem * var(--mantine-scale));
  --radio-icon-size-lg: calc(0.875rem * var(--mantine-scale));
  --radio-icon-size-xl: calc(1rem * var(--mantine-scale));
  --radio-icon-size: var(--radio-icon-size-sm);
  --radio-icon-color: var(--mantine-color-white);
}

.m_89c4f5e4 {
  position: relative;
  width: var(--radio-size);
  height: var(--radio-size);
  order: 1;
}

.m_89c4f5e4:where([data-label-position='left']) {
    order: 2;
  }

.m_f3ed6b2b {
  color: var(--radio-icon-color);
  opacity: var(--radio-icon-opacity, 0);
  transform: var(--radio-icon-transform, scale(0.2) translateY(calc(0.625rem * var(--mantine-scale))));
  transition:
    opacity 100ms ease,
    transform 200ms ease;
  pointer-events: none;
  width: var(--radio-icon-size);
  height: var(--radio-icon-size);
  position: absolute;
  top: calc(50% - var(--radio-icon-size) / 2);
  left: calc(50% - var(--radio-icon-size) / 2);
}

.m_8a3dbb89 {
  border: calc(0.0625rem * var(--mantine-scale)) solid;
  position: relative;
  appearance: none;
  width: var(--radio-size);
  height: var(--radio-size);
  border-radius: var(--radio-radius, var(--radio-size));
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition-property: background-color, border-color;
  transition-timing-function: ease;
  transition-duration: 100ms;
  cursor: var(--mantine-cursor-type);
  -webkit-tap-highlight-color: transparent;
}

:where([data-mantine-color-scheme='light']) .m_8a3dbb89 {
    background-color: var(--mantine-color-white);
    border-color: var(--mantine-color-gray-4);
}

:where([data-mantine-color-scheme='dark']) .m_8a3dbb89 {
    background-color: var(--mantine-color-dark-6);
    border-color: var(--mantine-color-dark-4);
}

.m_8a3dbb89:checked {
    background-color: var(--radio-color, var(--mantine-primary-color-filled));
    border-color: var(--radio-color, var(--mantine-primary-color-filled));
  }

.m_8a3dbb89:checked + .m_f3ed6b2b {
      --radio-icon-opacity: 1;
      --radio-icon-transform: scale(1);
    }

.m_8a3dbb89:disabled {
    cursor: not-allowed;
  }

:where([data-mantine-color-scheme='light']) .m_8a3dbb89:disabled {
      background-color: var(--mantine-color-gray-1);
      border-color: var(--mantine-color-gray-2);
}

:where([data-mantine-color-scheme='light']) .m_8a3dbb89:disabled + .m_f3ed6b2b {
        --radio-icon-color: var(--mantine-color-gray-3);
      }

:where([data-mantine-color-scheme='dark']) .m_8a3dbb89:disabled {
      background-color: var(--mantine-color-dark-5);
      border-color: var(--mantine-color-dark-4);
}

:where([data-mantine-color-scheme='dark']) .m_8a3dbb89:disabled + .m_f3ed6b2b {
        --radio-icon-color: var(--mantine-color-dark-7);
      }

.m_8a3dbb89:where([data-error]) {
    border-color: var(--mantine-color-error);
  }

.m_1bfe9d39 + .m_f3ed6b2b {
    --radio-icon-color: var(--radio-color);
  }

.m_1bfe9d39:checked:not(:disabled) {
    background-color: transparent;
    border-color: var(--radio-color);
  }

.m_1bfe9d39:checked:not(:disabled) + .m_f3ed6b2b {
      --radio-icon-color: var(--radio-color);
      --radio-icon-opacity: 1;
      --radio-icon-transform: none;
    }

.m_f8d312f2 {
  --rating-size-xs: calc(0.875rem * var(--mantine-scale));
  --rating-size-sm: calc(1.125rem * var(--mantine-scale));
  --rating-size-md: calc(1.25rem * var(--mantine-scale));
  --rating-size-lg: calc(1.75rem * var(--mantine-scale));
  --rating-size-xl: calc(2rem * var(--mantine-scale));

  display: flex;
  width: max-content;
}

  .m_f8d312f2:where(:has(input:disabled)) {
    pointer-events: none;
  }

.m_61734bb7 {
  position: relative;
  transition: transform 100ms ease;
}

.m_61734bb7:where([data-active]) {
    z-index: 1;
    transform: scale(1.1);
  }

.m_5662a89a {
  width: var(--rating-size);
  height: var(--rating-size);
  display: block;
}

:where([data-mantine-color-scheme='light']) .m_5662a89a {
    fill: var(--mantine-color-gray-3);
    stroke: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_5662a89a {
    fill: var(--mantine-color-dark-3);
    stroke: var(--mantine-color-dark-3);
}

.m_5662a89a:where([data-filled]) {
    fill: var(--rating-color);
    stroke: var(--rating-color);
  }

.m_211007ba {
  height: 0;
  width: 0;
  position: absolute;
  overflow: hidden;
  white-space: nowrap;
  opacity: 0;
  -webkit-tap-highlight-color: transparent;
}

.m_211007ba:focus-visible + label {
    outline: 2px solid var(--mantine-primary-color-filled);
    outline-offset: calc(0.125rem * var(--mantine-scale));
  }

.m_21342ee4 {
  display: block;
  cursor: pointer;
  position: absolute;
  top: 0;
  left: 0;
  z-index: var(--rating-item-z-index, 0);
  -webkit-tap-highlight-color: transparent;
}

.m_21342ee4:where([data-read-only]) {
    cursor: default;
  }

.m_21342ee4:where(:last-of-type) {
    position: relative;
  }

.m_fae05d6a {
  clip-path: var(--rating-symbol-clip-path);
}

.m_1b3c8819 {
  --tooltip-radius: var(--mantine-radius-default);

  position: absolute;
  padding: calc(var(--mantine-spacing-xs) / 2) var(--mantine-spacing-xs);
  pointer-events: none;
  font-size: var(--mantine-font-size-sm);
  white-space: nowrap;
  border-radius: var(--tooltip-radius);
}

  :where([data-mantine-color-scheme='light']) .m_1b3c8819 {
    background-color: var(--tooltip-bg, var(--mantine-color-gray-9));
    color: var(--tooltip-color, var(--mantine-color-white));
}

  :where([data-mantine-color-scheme='dark']) .m_1b3c8819 {
    background-color: var(--tooltip-bg, var(--mantine-color-gray-2));
    color: var(--tooltip-color, var(--mantine-color-black));
}

  .m_1b3c8819:where([data-multiline]) {
    white-space: normal;
  }

  .m_1b3c8819:where([data-fixed]) {
    position: fixed;
  }

.m_f898399f {
  background-color: inherit;
  border: 0;
  z-index: 1;
}

.m_b32e4812 {
  position: relative;
  width: var(--rp-size);
  height: var(--rp-size);
  min-width: var(--rp-size);
  min-height: var(--rp-size);
  --rp-transition-duration: 0ms;
}

.m_d43b5134 {
  width: var(--rp-size);
  height: var(--rp-size);
  min-width: var(--rp-size);
  min-height: var(--rp-size);
  transform: rotate(-90deg);
}

.m_b1ca1fbf {
  stroke: var(--curve-color, var(--rp-curve-root-color));
  transition:
    stroke-dashoffset var(--rp-transition-duration) ease,
    stroke-dasharray var(--rp-transition-duration) ease,
    stroke var(--rp-transition-duration);
}

[data-mantine-color-scheme='light'] .m_b1ca1fbf {
    --rp-curve-root-color: var(--mantine-color-gray-2);
}

[data-mantine-color-scheme='dark'] .m_b1ca1fbf {
    --rp-curve-root-color: var(--mantine-color-dark-4);
}

.m_b23f9dc4 {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  inset-inline: var(--rp-label-offset);
}

.m_cf365364 {
  --sc-padding-xs: calc(0.1875rem * var(--mantine-scale)) calc(0.375rem * var(--mantine-scale));
  --sc-padding-sm: calc(0.3125rem * var(--mantine-scale)) calc(0.625rem * var(--mantine-scale));
  --sc-padding-md: calc(0.4375rem * var(--mantine-scale)) calc(0.875rem * var(--mantine-scale));
  --sc-padding-lg: calc(0.5625rem * var(--mantine-scale)) calc(1rem * var(--mantine-scale));
  --sc-padding-xl: calc(0.75rem * var(--mantine-scale)) calc(1.25rem * var(--mantine-scale));

  --sc-transition-duration: 200ms;
  --sc-padding: var(--sc-padding-sm);
  --sc-transition-timing-function: ease;
  --sc-font-size: var(--mantine-font-size-sm);

  position: relative;
  display: inline-flex;
  flex-direction: row;
  width: auto;
  border-radius: var(--sc-radius, var(--mantine-radius-default));
  overflow: hidden;
  padding: calc(0.25rem * var(--mantine-scale));
}

  .m_cf365364:where([data-full-width]) {
    display: flex;
  }

  .m_cf365364:where([data-orientation='vertical']) {
    display: flex;
    flex-direction: column;
    width: max-content;
  }

  .m_cf365364:where([data-orientation='vertical']):where([data-full-width]) {
      width: auto;
    }

  :where([data-mantine-color-scheme='light']) .m_cf365364 {
    background-color: var(--mantine-color-gray-1);
}

  :where([data-mantine-color-scheme='dark']) .m_cf365364 {
    background-color: var(--mantine-color-dark-8);
}

.m_9e182ccd {
  position: absolute;
  display: block;
  z-index: 1;
  border-radius: var(--sc-radius, var(--mantine-radius-default));
}

:where([data-mantine-color-scheme='light']) .m_9e182ccd {
    box-shadow: var(--sc-shadow, none);
    background-color: var(--sc-color, var(--mantine-color-white));
}

:where([data-mantine-color-scheme='dark']) .m_9e182ccd {
    box-shadow: none;
    background-color: var(--sc-color, var(--mantine-color-dark-5));
}

.m_1738fcb2 {
  -webkit-tap-highlight-color: transparent;
  font-weight: 500;
  display: block;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  user-select: none;
  border-radius: var(--sc-radius, var(--mantine-radius-default));
  font-size: var(--sc-font-size);
  padding: var(--sc-padding);
  transition: color var(--sc-transition-duration) var(--sc-transition-timing-function);
  cursor: pointer;

  /* outline is controlled by .input */
  outline: var(--segmented-control-outline, none);
}

:where([data-mantine-color-scheme='light']) .m_1738fcb2 {
    color: var(--mantine-color-gray-7);
}

:where([data-mantine-color-scheme='dark']) .m_1738fcb2 {
    color: var(--mantine-color-dark-1);
}

.m_1738fcb2:where([data-read-only]) {
    cursor: default;
  }

fieldset:disabled .m_1738fcb2,
  .m_1738fcb2:where([data-disabled]) {
    cursor: not-allowed;
  }

:where([data-mantine-color-scheme='light']) fieldset:disabled .m_1738fcb2, :where([data-mantine-color-scheme='light']) .m_1738fcb2:where([data-disabled]) {
      color: var(--mantine-color-gray-5);
}

:where([data-mantine-color-scheme='dark']) fieldset:disabled .m_1738fcb2, :where([data-mantine-color-scheme='dark']) .m_1738fcb2:where([data-disabled]) {
      color: var(--mantine-color-dark-3);
}

:where([data-mantine-color-scheme='light']) .m_1738fcb2:where([data-active]) {
      color: var(--sc-label-color, var(--mantine-color-black));
}

:where([data-mantine-color-scheme='dark']) .m_1738fcb2:where([data-active]) {
      color: var(--sc-label-color, var(--mantine-color-white));
}

.m_cf365364:where([data-initialized]) .m_1738fcb2:where([data-active])::before {
        display: none;
      }

.m_1738fcb2:where([data-active])::before {
      content: '';
      inset: 0;
      z-index: 0;
      position: absolute;
      border-radius: var(--sc-radius, var(--mantine-radius-default));
}

:where([data-mantine-color-scheme='light']) .m_1738fcb2:where([data-active])::before {
        box-shadow: var(--sc-shadow, none);
        background-color: var(--sc-color, var(--mantine-color-white));
}

:where([data-mantine-color-scheme='dark']) .m_1738fcb2:where([data-active])::before {
        box-shadow: none;
        background-color: var(--sc-color, var(--mantine-color-dark-5));
}

@media (hover: hover) {
      :where([data-mantine-color-scheme='light']) .m_1738fcb2:where(:not([data-disabled], [data-active], [data-read-only])):hover {
        color: var(--mantine-color-black);
  }

      :where([data-mantine-color-scheme='dark']) .m_1738fcb2:where(:not([data-disabled], [data-active], [data-read-only])):hover {
        color: var(--mantine-color-white);
  }
}

@media (hover: none) {
      :where([data-mantine-color-scheme='light']) .m_1738fcb2:where(:not([data-disabled], [data-active], [data-read-only])):active {
        color: var(--mantine-color-black);
  }

      :where([data-mantine-color-scheme='dark']) .m_1738fcb2:where(:not([data-disabled], [data-active], [data-read-only])):active {
        color: var(--mantine-color-white);
  }
}

@media (hover: hover) {
      :where([data-mantine-color-scheme='light']) fieldset:disabled .m_1738fcb2:hover {
        color: var(--mantine-color-gray-5) !important;
  }

      :where([data-mantine-color-scheme='dark']) fieldset:disabled .m_1738fcb2:hover {
        color: var(--mantine-color-dark-3) !important;
  }
}

@media (hover: none) {
      :where([data-mantine-color-scheme='light']) fieldset:disabled .m_1738fcb2:active {
        color: var(--mantine-color-gray-5) !important;
  }

      :where([data-mantine-color-scheme='dark']) fieldset:disabled .m_1738fcb2:active {
        color: var(--mantine-color-dark-3) !important;
  }
}

.m_1714d588 {
  height: 0;
  width: 0;
  position: absolute;
  overflow: hidden;
  white-space: nowrap;
  opacity: 0;
}

.m_1714d588[data-focus-ring='auto']:focus:focus-visible + .m_1738fcb2 {
        --segmented-control-outline: 2px solid var(--mantine-primary-color-filled);
      }

.m_1714d588[data-focus-ring='always']:focus + .m_1738fcb2 {
        --segmented-control-outline: 2px solid var(--mantine-primary-color-filled);
      }

.m_69686b9b {
  position: relative;
  flex: 1;
  z-index: 2;
  transition: border-color var(--sc-transition-duration) var(--sc-transition-timing-function);
}

.m_cf365364[data-with-items-borders] :where(.m_69686b9b)::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    inset-inline-start: 0;
    background-color: var(--separator-color);
    width: calc(0.0625rem * var(--mantine-scale));
    transition: background-color var(--sc-transition-duration) var(--sc-transition-timing-function);
  }

.m_69686b9b[data-orientation='vertical']::before {
      top: 0;
      inset-inline: 0;
      bottom: auto;
      height: calc(0.0625rem * var(--mantine-scale));
      width: auto;
    }

:where([data-mantine-color-scheme='light']) .m_69686b9b {
    --separator-color: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_69686b9b {
    --separator-color: var(--mantine-color-dark-4);
}

.m_69686b9b:first-of-type::before {
      --separator-color: transparent;
    }

[data-mantine-color-scheme] .m_69686b9b[data-active]::before, [data-mantine-color-scheme] .m_69686b9b[data-active] + .m_69686b9b::before {
          --separator-color: transparent;
        }

.m_78882f40 {
  position: relative;
  z-index: 2;
}

.m_fa528724 {
  --scp-filled-segment-color: var(--mantine-primary-color-filled);
  --scp-transition-duration: 0ms;
  --scp-thickness: calc(0.625rem * var(--mantine-scale));
}

  :where([data-mantine-color-scheme='light']) .m_fa528724 {
    --scp-empty-segment-color: var(--mantine-color-gray-2);
}

  :where([data-mantine-color-scheme='dark']) .m_fa528724 {
    --scp-empty-segment-color: var(--mantine-color-dark-4);
}

  .m_fa528724 {

  position: relative;
  width: fit-content;
}

.m_62e9e7e2 {
  display: block;
  transform: var(--scp-rotation);
  overflow: hidden;
}

.m_c573fb6f {
  transition:
    stroke-dashoffset var(--scp-transition-duration) ease,
    stroke-dasharray var(--scp-transition-duration) ease,
    stroke var(--scp-transition-duration);
}

.m_4fa340f2 {
  position: absolute;
  margin: 0;
  padding: 0;
  inset-inline: 0;
  text-align: center;
  z-index: 1;
}

.m_4fa340f2:where([data-position='bottom']) {
    bottom: 0;
    padding-inline: calc(var(--scp-thickness) * 2);
  }

.m_4fa340f2:where([data-position='bottom']):where([data-orientation='down']) {
      bottom: auto;
      top: 0;
    }

.m_4fa340f2:where([data-position='center']) {
    top: 50%;
    padding-inline: calc(var(--scp-thickness) * 3);
  }

.m_925c2d2c {
  container: simple-grid / inline-size;
}

.m_2415a157 {
  display: grid;
  grid-template-columns: repeat(var(--sg-cols), minmax(0, 1fr));
  gap: var(--sg-spacing-y) var(--sg-spacing-x);
}

@keyframes m_299c329c {
  0%,
  100% {
    opacity: 0.4;
  }

  50% {
    opacity: 1;
  }
}

.m_18320242 {
  height: var(--skeleton-height, auto);
  width: var(--skeleton-width, 100%);
  border-radius: var(--skeleton-radius, var(--mantine-radius-default));
  position: relative;
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
}

.m_18320242:where([data-animate])::after {
    animation: m_299c329c 1500ms linear infinite;
  }

.m_18320242:where([data-visible]) {
    overflow: hidden;
  }

.m_18320242:where([data-visible])::before {
      position: absolute;
      content: '';
      inset: 0;
      z-index: 10;
      background-color: var(--mantine-color-body);
    }

.m_18320242:where([data-visible])::after {
      position: absolute;
      content: '';
      inset: 0;
      z-index: 11;
    }

:where([data-mantine-color-scheme='light']) .m_18320242:where([data-visible])::after {
        background-color: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_18320242:where([data-visible])::after {
        background-color: var(--mantine-color-dark-4);
}

.m_dd36362e {
  --slider-size-xs: calc(0.25rem * var(--mantine-scale));
  --slider-size-sm: calc(0.375rem * var(--mantine-scale));
  --slider-size-md: calc(0.5rem * var(--mantine-scale));
  --slider-size-lg: calc(0.625rem * var(--mantine-scale));
  --slider-size-xl: calc(0.75rem * var(--mantine-scale));

  --slider-size: var(--slider-size-md);
  --slider-radius: calc(62.5rem * var(--mantine-scale));
  --slider-color: var(--mantine-primary-color-filled);

  -webkit-tap-highlight-color: transparent;
  outline: none;
  height: calc(var(--slider-size) * 2);
  padding-inline: var(--slider-size);
  display: flex;
  flex-direction: column;
  align-items: center;
  touch-action: none;
  position: relative;
}

  [data-mantine-color-scheme='light'] .m_dd36362e {
    --slider-track-bg: var(--mantine-color-gray-2);
    --slider-track-disabled-bg: var(--mantine-color-gray-4);
}

  [data-mantine-color-scheme='dark'] .m_dd36362e {
    --slider-track-bg: var(--mantine-color-dark-4);
    --slider-track-disabled-bg: var(--mantine-color-dark-3);
}

.m_c9357328 {
  position: absolute;
  top: calc(-2.25rem * var(--mantine-scale));
  font-size: var(--mantine-font-size-xs);
  color: var(--mantine-color-white);
  padding: calc(var(--mantine-spacing-xs) / 2);
  border-radius: var(--mantine-radius-sm);
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
  touch-action: none;
}

:where([data-mantine-color-scheme='light']) .m_c9357328 {
    background-color: var(--mantine-color-gray-9);
}

:where([data-mantine-color-scheme='dark']) .m_c9357328 {
    background-color: var(--mantine-color-dark-4);
}

.m_c9a9a60a {
  position: absolute;
  display: flex;
  height: var(--slider-thumb-size);
  width: var(--slider-thumb-size);
  border: calc(0.25rem * var(--mantine-scale)) solid;
  transform: translate(-50%, -50%);
  top: 50%;
  cursor: pointer;
  border-radius: var(--slider-radius);
  align-items: center;
  justify-content: center;
  transition:
    box-shadow 100ms ease,
    transform 100ms ease;
  z-index: 3;
  user-select: none;
  touch-action: none;
  outline-offset: calc(0.125rem * var(--mantine-scale));
  left: var(--slider-thumb-offset);
}

:where([dir="rtl"]) .m_c9a9a60a {
    left: auto;
    right: calc(var(--slider-thumb-offset) - var(--slider-thumb-size));
}

fieldset:disabled .m_c9a9a60a,
  .m_c9a9a60a:where([data-disabled]) {
    display: none;
  }

.m_c9a9a60a:where([data-dragging]) {
    transform: translate(-50%, -50%) scale(1.05);
    box-shadow: var(--mantine-shadow-sm);
  }

:where([data-mantine-color-scheme='light']) .m_c9a9a60a {
    color: var(--slider-color);
    border-color: var(--slider-color);
    background-color: var(--mantine-color-white);
}

:where([data-mantine-color-scheme='dark']) .m_c9a9a60a {
    color: var(--mantine-color-white);
    border-color: var(--mantine-color-white);
    background-color: var(--slider-color);
}

.m_a8645c2 {
  display: flex;
  align-items: center;
  width: 100%;
  height: calc(var(--slider-size) * 2);
  cursor: pointer;
}

fieldset:disabled .m_a8645c2,
  .m_a8645c2:where([data-disabled]) {
    cursor: not-allowed;
  }

.m_c9ade57f {
  position: relative;
  width: 100%;
  height: var(--slider-size);
}

.m_c9ade57f:where([data-inverted]:not([data-disabled])) {
    --track-bg: var(--slider-color);
  }

fieldset:disabled .m_c9ade57f:where([data-inverted]),
  .m_c9ade57f:where([data-inverted][data-disabled]) {
    --track-bg: var(--slider-track-disabled-bg);
  }

.m_c9ade57f::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    border-radius: var(--slider-radius);
    inset-inline: calc(var(--slider-size) * -1);
    background-color: var(--track-bg, var(--slider-track-bg));
    z-index: 0;
  }

.m_38aeed47 {
  position: absolute;
  z-index: 1;
  top: 0;
  bottom: 0;
  background-color: var(--slider-color);
  border-radius: var(--slider-radius);
  width: var(--slider-bar-width);
  inset-inline-start: var(--slider-bar-offset);
}

.m_38aeed47:where([data-inverted]) {
    background-color: var(--slider-track-bg);
  }

:where([data-mantine-color-scheme='light']) fieldset:disabled .m_38aeed47:where(:not([data-inverted])), :where([data-mantine-color-scheme='light']) .m_38aeed47:where([data-disabled]:not([data-inverted])) {
      background-color: var(--mantine-color-gray-4);
}

:where([data-mantine-color-scheme='dark']) fieldset:disabled .m_38aeed47:where(:not([data-inverted])), :where([data-mantine-color-scheme='dark']) .m_38aeed47:where([data-disabled]:not([data-inverted])) {
      background-color: var(--mantine-color-dark-3);
}

.m_b7b0423a {
  position: absolute;
  inset-inline-start: calc(var(--mark-offset) - var(--slider-size) / 2);
  top: 0;
  z-index: 2;
  height: 0;
  pointer-events: none;
}

.m_dd33bc19 {
  border: calc(0.125rem * var(--mantine-scale)) solid;
  height: var(--slider-size);
  width: var(--slider-size);
  border-radius: calc(62.5rem * var(--mantine-scale));
  background-color: var(--mantine-color-white);
  pointer-events: none;
}

:where([data-mantine-color-scheme='light']) .m_dd33bc19 {
    border-color: var(--mantine-color-gray-2);
}

:where([data-mantine-color-scheme='dark']) .m_dd33bc19 {
    border-color: var(--mantine-color-dark-4);
}

.m_dd33bc19:where([data-filled]) {
    border-color: var(--slider-color);
  }

:where([data-mantine-color-scheme='light']) .m_dd33bc19:where([data-filled]):where([data-disabled]) {
        border-color: var(--mantine-color-gray-4);
}

:where([data-mantine-color-scheme='dark']) .m_dd33bc19:where([data-filled]):where([data-disabled]) {
        border-color: var(--mantine-color-dark-3);
}

.m_68c77a5b {
  transform: translate(calc(-50% + var(--slider-size) / 2), calc(var(--mantine-spacing-xs) / 2));
  font-size: var(--mantine-font-size-sm);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}

:where([data-mantine-color-scheme='light']) .m_68c77a5b {
    color: var(--mantine-color-gray-6);
}

:where([data-mantine-color-scheme='dark']) .m_68c77a5b {
    color: var(--mantine-color-dark-2);
}

.m_559cce2d {
  position: relative;
}

  .m_559cce2d:where([data-has-spoiler]) {
    margin-bottom: calc(1.5rem * var(--mantine-scale));
  }

.m_b912df4e {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: max-height var(--spoiler-transition-duration, 200ms) ease;
}

.m_b9131032 {
  position: absolute;
  inset-inline-start: 0;
  top: 100%;
  height: calc(1.5rem * var(--mantine-scale));
}

.m_6d731127 {
  display: flex;
  flex-direction: column;
  align-items: var(--stack-align, stretch);
  justify-content: var(--stack-justify, flex-start);
  gap: var(--stack-gap, var(--mantine-spacing-md));
}

.m_cbb4ea7e {
  --stepper-icon-size-xs: calc(2.125rem * var(--mantine-scale));
  --stepper-icon-size-sm: calc(2.25rem * var(--mantine-scale));
  --stepper-icon-size-md: calc(2.625rem * var(--mantine-scale));
  --stepper-icon-size-lg: calc(3rem * var(--mantine-scale));
  --stepper-icon-size-xl: calc(3.25rem * var(--mantine-scale));

  --stepper-icon-size: var(--stepper-icon-size-md);
  --stepper-color: var(--mantine-primary-color-filled);
  --stepper-content-padding: var(--mantine-spacing-md);
  --stepper-spacing: var(--mantine-spacing-md);
  --stepper-radius: calc(62.5rem * var(--mantine-scale));
  --stepper-fz: var(--mantine-font-size-md);
  --stepper-outline-thickness: calc(0.125rem * var(--mantine-scale));
}

  [data-mantine-color-scheme='light'] .m_cbb4ea7e {
    --stepper-outline-color: var(--mantine-color-gray-2);
}

  [data-mantine-color-scheme='dark'] .m_cbb4ea7e {
    --stepper-outline-color: var(--mantine-color-dark-5);
}

.m_aaf89d0b {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
}

.m_aaf89d0b:where([data-wrap]) {
    flex-wrap: wrap;
    gap: var(--mantine-spacing-md) 0;
  }

.m_aaf89d0b:where([data-orientation='vertical']) {
    flex-direction: column;
  }

.m_aaf89d0b:where([data-orientation='vertical']):where([data-icon-position='left']) {
      align-items: flex-start;
    }

.m_aaf89d0b:where([data-orientation='vertical']):where([data-icon-position='right']) {
      align-items: flex-end;
    }

.m_aaf89d0b:where([data-orientation='horizontal']) {
    flex-direction: row;
  }

.m_2a371ac9 {
  transition: background-color 150ms ease;
  flex: 1;
  height: var(--stepper-outline-thickness);
  margin-inline: var(--mantine-spacing-md);
  background-color: var(--stepper-outline-color);
}

.m_2a371ac9:where([data-active]) {
    background-color: var(--stepper-color);
  }

.m_78da155d {
  padding-top: var(--stepper-content-padding);
}

.m_cbb57068 {
  --step-color: var(--stepper-color);

  display: flex;
  cursor: default;
}

.m_cbb57068:where([data-allow-click]) {
    cursor: pointer;
  }

.m_cbb57068:where([data-icon-position='left']) {
    flex-direction: row;
  }

.m_cbb57068:where([data-icon-position='right']) {
    flex-direction: row-reverse;
  }

.m_f56b1e2c {
  align-items: center;
}

.m_833edb7e {
  --separator-spacing: calc(var(--mantine-spacing-xs) / 2);

  justify-content: flex-start;
  min-height: calc(var(--stepper-icon-size) + var(--mantine-spacing-xl) + var(--separator-spacing));
  margin-top: var(--separator-spacing);
  overflow: hidden;
}

.m_833edb7e:where(:first-of-type) {
    margin-top: 0;
  }

.m_833edb7e:where(:last-of-type) {
    min-height: auto;
  }

.m_833edb7e:where(:last-of-type) .m_6496b3f3 {
      display: none;
    }

.m_818e70b {
  position: relative;
}

.m_6496b3f3 {
  top: calc(var(--stepper-icon-size) + var(--separator-spacing));
  inset-inline-start: calc(var(--stepper-icon-size) / 2);
  height: 100vh;
  position: absolute;
  border-inline-start: var(--stepper-outline-thickness) solid var(--stepper-outline-color);
}

.m_6496b3f3:where([data-active]) {
    border-color: var(--stepper-color);
  }

.m_1959ad01 {
  height: var(--stepper-icon-size);
  width: var(--stepper-icon-size);
  min-height: var(--stepper-icon-size);
  min-width: var(--stepper-icon-size);
  border-radius: var(--stepper-radius);
  font-size: var(--stepper-fz);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  font-weight: bold;
  transition:
    background-color 150ms ease,
    border-color 150ms ease;
  border: var(--stepper-outline-thickness) solid var(--stepper-outline-color);
  background-color: var(--stepper-outline-color);
}

:where([data-mantine-color-scheme='light']) .m_1959ad01 {
    color: var(--mantine-color-gray-7);
}

:where([data-mantine-color-scheme='dark']) .m_1959ad01 {
    color: var(--mantine-color-dark-1);
}

.m_1959ad01:where([data-progress]) {
    border-color: var(--step-color);
  }

.m_1959ad01:where([data-completed]) {
    color: var(--stepper-icon-color, var(--mantine-color-white));
    background-color: var(--step-color);
    border-color: var(--step-color);
  }

.m_a79331dc {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--stepper-icon-color, var(--mantine-color-white));
}

.m_1956aa2a {
  display: flex;
  flex-direction: column;
}

.m_1956aa2a:where([data-icon-position='left']) {
    margin-inline-start: var(--mantine-spacing-sm);
  }

.m_1956aa2a:where([data-icon-position='right']) {
    text-align: right;
    margin-inline-end: var(--mantine-spacing-sm);
  }

:where([dir="rtl"]) .m_1956aa2a:where([data-icon-position='right']) {
      text-align: left;
}

.m_12051f6c {
  font-weight: 500;
  font-size: var(--stepper-fz);
  line-height: 1;
}

.m_164eea74 {
  margin-top: calc(var(--stepper-spacing) / 3);
  margin-bottom: calc(var(--stepper-spacing) / 3);
  font-size: calc(var(--stepper-fz) - calc(0.125rem * var(--mantine-scale)));
  line-height: 1;
  color: var(--mantine-color-dimmed);
}

.m_5f93f3bb {
  --switch-height-xs: calc(1rem * var(--mantine-scale));
  --switch-height-sm: calc(1.25rem * var(--mantine-scale));
  --switch-height-md: calc(1.5rem * var(--mantine-scale));
  --switch-height-lg: calc(1.875rem * var(--mantine-scale));
  --switch-height-xl: calc(2.25rem * var(--mantine-scale));

  --switch-width-xs: calc(2rem * var(--mantine-scale));
  --switch-width-sm: calc(2.375rem * var(--mantine-scale));
  --switch-width-md: calc(2.875rem * var(--mantine-scale));
  --switch-width-lg: calc(3.5rem * var(--mantine-scale));
  --switch-width-xl: calc(4.5rem * var(--mantine-scale));

  --switch-thumb-size-xs: calc(0.75rem * var(--mantine-scale));
  --switch-thumb-size-sm: calc(0.875rem * var(--mantine-scale));
  --switch-thumb-size-md: calc(1.125rem * var(--mantine-scale));
  --switch-thumb-size-lg: calc(1.375rem * var(--mantine-scale));
  --switch-thumb-size-xl: calc(1.75rem * var(--mantine-scale));

  --switch-label-font-size-xs: calc(0.3125rem * var(--mantine-scale));
  --switch-label-font-size-sm: calc(0.375rem * var(--mantine-scale));
  --switch-label-font-size-md: calc(0.4375rem * var(--mantine-scale));
  --switch-label-font-size-lg: calc(0.5625rem * var(--mantine-scale));
  --switch-label-font-size-xl: calc(0.6875rem * var(--mantine-scale));

  --switch-track-label-padding-xs: calc(0.0625rem * var(--mantine-scale));
  --switch-track-label-padding-sm: calc(0.125rem * var(--mantine-scale));
  --switch-track-label-padding-md: calc(0.125rem * var(--mantine-scale));
  --switch-track-label-padding-lg: calc(0.1875rem * var(--mantine-scale));
  --switch-track-label-padding-xl: calc(0.1875rem * var(--mantine-scale));

  --switch-height: var(--switch-height-sm);
  --switch-width: var(--switch-width-sm);
  --switch-thumb-size: var(--switch-thumb-size-sm);
  --switch-label-font-size: var(--switch-label-font-size-sm);
  --switch-track-label-padding: var(--switch-track-label-padding-sm);
  --switch-radius: calc(62.5rem * var(--mantine-scale));
  --switch-color: var(--mantine-primary-color-filled);

  position: relative;
}

.m_926b4011 {
  height: 0;
  width: 0;
  opacity: 0;
  margin: 0;
  padding: 0;
  position: absolute;
  overflow: hidden;
  white-space: nowrap;
}

.m_9307d992 {
  -webkit-tap-highlight-color: transparent;
  cursor: var(--switch-cursor, var(--mantine-cursor-type));
  overflow: hidden;
  position: relative;
  border-radius: var(--switch-radius);
  background-color: var(--switch-bg);
  border: 1px solid var(--switch-bd);
  height: var(--switch-height);
  min-width: var(--switch-width);
  margin: 0;
  transition:
    background-color 150ms ease,
    border-color 150ms ease;
  appearance: none;
  display: flex;
  align-items: center;
  font-size: var(--switch-label-font-size);
  font-weight: 600;
  order: var(--switch-order, 1);
  user-select: none;
  z-index: 0;
  line-height: 0;
  color: var(--switch-text-color);
}

.m_9307d992:where([data-without-labels]) {
    width: var(--switch-width);
  }

.m_926b4011:focus-visible + .m_9307d992 {
    outline: 2px solid var(--mantine-primary-color-filled);
    outline-offset: calc(0.125rem * var(--mantine-scale));
  }

.m_926b4011:checked + .m_9307d992 {
    --switch-bg: var(--switch-color);
    --switch-bd: var(--switch-color);
    --switch-text-color: var(--mantine-color-white);
  }

.m_926b4011:disabled + .m_9307d992,
  .m_926b4011[data-disabled] + .m_9307d992 {
    --switch-bg: var(--switch-disabled-color);
    --switch-bd: var(--switch-disabled-color);
    --switch-cursor: not-allowed;
  }

[data-mantine-color-scheme='light'] .m_9307d992 {
    --switch-bg: var(--mantine-color-gray-2);
    --switch-bd: var(--mantine-color-gray-3);
    --switch-text-color: var(--mantine-color-gray-6);
    --switch-disabled-color: var(--mantine-color-gray-2);
}

[data-mantine-color-scheme='dark'] .m_9307d992 {
    --switch-bg: var(--mantine-color-dark-6);
    --switch-bd: var(--mantine-color-dark-4);
    --switch-text-color: var(--mantine-color-dark-1);
    --switch-disabled-color: var(--mantine-color-dark-4);
}

.m_9307d992[data-error] {
    --switch-bd: var(--mantine-color-error);
  }

.m_9307d992[data-label-position='left'] {
    --switch-order: 2;
  }

.m_93039a1d {
  position: absolute;
  z-index: 1;
  border-radius: var(--switch-radius);
  display: flex;
  background-color: var(--switch-thumb-bg, var(--mantine-color-white));
  height: var(--switch-thumb-size);
  width: var(--switch-thumb-size);
  border: 1px solid var(--switch-thumb-bd);
  inset-inline-start: var(--switch-thumb-start, var(--switch-track-label-padding));
  transition: inset-inline-start 150ms ease;
}

.m_93039a1d > * {
    margin: auto;
  }

.m_926b4011:checked + * > .m_93039a1d {
    --switch-thumb-start: calc(100% - var(--switch-thumb-size) - var(--switch-track-label-padding));
    --switch-thumb-bd: var(--mantine-color-white);
  }

.m_926b4011:disabled + * > .m_93039a1d,
  .m_926b4011[data-disabled] + * > .m_93039a1d {
    --switch-thumb-bd: var(--switch-thumb-bg-disabled);
    --switch-thumb-bg: var(--switch-thumb-bg-disabled);
  }

[data-mantine-color-scheme='light'] .m_93039a1d {
    --switch-thumb-bd: var(--mantine-color-gray-3);
    --switch-thumb-bg-disabled: var(--mantine-color-gray-0);
}

[data-mantine-color-scheme='dark'] .m_93039a1d {
    --switch-thumb-bd: var(--mantine-color-white);
    --switch-thumb-bg-disabled: var(--mantine-color-dark-3);
}

.m_8277e082 {
  height: 100%;
  display: grid;
  place-content: center;
  min-width: calc(var(--switch-width) - var(--switch-thumb-size));
  padding-inline: var(--switch-track-label-padding);
  margin-inline-start: calc(var(--switch-thumb-size) + var(--switch-track-label-padding));
  transition: margin 150ms ease;
}

.m_926b4011:checked + * > .m_8277e082 {
    margin-inline-end: calc(var(--switch-thumb-size) + var(--switch-track-label-padding));
    margin-inline-start: 0;
  }

.m_b23fa0ef {
  width: 100%;
  border-collapse: collapse;
  border-spacing: 0;
  line-height: var(--mantine-line-height);
  font-size: var(--mantine-font-size-sm);
  table-layout: var(--table-layout, auto);
  caption-side: var(--table-caption-side, bottom);
  border: none;
}

  :where([data-mantine-color-scheme='light']) .m_b23fa0ef {
    --table-hover-color: var(--mantine-color-gray-1);
    --table-striped-color: var(--mantine-color-gray-0);
    --table-border-color: var(--mantine-color-gray-3);
}

  :where([data-mantine-color-scheme='dark']) .m_b23fa0ef {
    --table-hover-color: var(--mantine-color-dark-5);
    --table-striped-color: var(--mantine-color-dark-6);
    --table-border-color: var(--mantine-color-dark-4);
}

  .m_b23fa0ef:where([data-with-table-border]) {
    border: calc(0.0625rem * var(--mantine-scale)) solid var(--table-border-color);
  }

  .m_b23fa0ef:where([data-tabular-nums]) {
    font-variant-numeric: tabular-nums;
  }

  .m_b23fa0ef:where([data-variant='vertical']) :where(.m_4e7aa4f3) {
    font-weight: 500;
  }

  :where([data-mantine-color-scheme='light']) .m_b23fa0ef:where([data-variant='vertical']) :where(.m_4e7aa4f3) {
      background-color: var(--mantine-color-gray-0);
}

  :where([data-mantine-color-scheme='dark']) .m_b23fa0ef:where([data-variant='vertical']) :where(.m_4e7aa4f3) {
      background-color: var(--mantine-color-dark-6);
}

.m_4e7aa4f3 {
  text-align: left;
}

:where([dir="rtl"]) .m_4e7aa4f3 {
    text-align: right;
}

.m_4e7aa4fd {
  border-bottom: none;
  background-color: transparent;
}

@media (hover: hover) {
    .m_4e7aa4fd:hover:where([data-hover]) {
      background-color: var(--tr-hover-bg);
    }
}

@media (hover: none) {
    .m_4e7aa4fd:active:where([data-hover]) {
      background-color: var(--tr-hover-bg);
    }
}

.m_4e7aa4fd:where([data-with-row-border]) {
    border-bottom: calc(0.0625rem * var(--mantine-scale)) solid var(--table-border-color);
  }

.m_4e7aa4ef,
.m_4e7aa4f3 {
  padding: var(--table-vertical-spacing) var(--table-horizontal-spacing, var(--mantine-spacing-xs));
}

.m_4e7aa4ef:where([data-with-column-border]:not(:last-child)), .m_4e7aa4f3:where([data-with-column-border]:not(:last-child)) {
    border-inline-end: calc(0.0625rem * var(--mantine-scale)) solid var(--table-border-color);
  }

.m_b2404537 > :where(tr):where([data-with-row-border]:last-of-type) {
      border-bottom: none;
    }

.m_b2404537 > :where(tr):where([data-striped='odd']:nth-of-type(odd)) {
      background-color: var(--table-striped-color);
    }

.m_b2404537 > :where(tr):where([data-striped='even']:nth-of-type(even)) {
      background-color: var(--table-striped-color);
    }

.m_b2404537 > :where(tr)[data-hover] {
      --tr-hover-bg: var(--table-highlight-on-hover-color, var(--table-hover-color));
    }

.m_b242d975 {
  top: var(--table-sticky-header-offset, 0);
  z-index: 3;
}

.m_b242d975:where([data-sticky]) {
    position: sticky;
  }

.m_b242d975:where([data-sticky]) :where(.m_4e7aa4f3) {
      position: sticky;
      top: var(--table-sticky-header-offset, 0);
      background-color: var(--mantine-color-body);
    }

:where([data-with-table-border]) .m_b242d975[data-sticky] .m_4e7aa4f3 {
  top: initial;
}

.m_9e5a3ac7 {
  color: var(--mantine-color-dimmed);
}

.m_9e5a3ac7:where([data-side='top']) {
    margin-bottom: var(--mantine-spacing-xs);
  }

.m_9e5a3ac7:where([data-side='bottom']) {
    margin-top: var(--mantine-spacing-xs);
  }

.m_a100c15 {
  overflow-x: var(--table-overflow);
}

.m_62259741 {
  min-width: var(--table-min-width);
  max-height: var(--table-max-height);
}

.m_bcaa9990 {
  display: flex;
  flex-direction: column;
  --toc-depth-offset: 0.8em;
}

.m_375a65ef {
  display: block;
  padding: 0.3em 0.8em;
  font-size: var(--toc-size, var(--mantine-font-size-md));
  border-radius: var(--toc-radius, var(--mantine-radius-default));
  padding-left: max(calc(var(--depth-offset) * var(--toc-depth-offset)), 0.8em);
}

@media (hover: hover) {
      :where([data-mantine-color-scheme='light']) .m_375a65ef:where(:hover):where(:not([data-variant='none'])) {
        background-color: var(--mantine-color-gray-1);
  }

      :where([data-mantine-color-scheme='dark']) .m_375a65ef:where(:hover):where(:not([data-variant='none'])) {
        background-color: var(--mantine-color-dark-5);
  }
}

@media (hover: none) {
      :where([data-mantine-color-scheme='light']) .m_375a65ef:where(:active):where(:not([data-variant='none'])) {
        background-color: var(--mantine-color-gray-1);
  }

      :where([data-mantine-color-scheme='dark']) .m_375a65ef:where(:active):where(:not([data-variant='none'])) {
        background-color: var(--mantine-color-dark-5);
  }
}

.m_375a65ef:where([data-active]) {
    background-color: var(--toc-bg);
    color: var(--toc-color);
  }

.m_89d60db1 {
  display: var(--tabs-display);
  flex-direction: var(--tabs-flex-direction);

  --tab-justify: flex-start;
  --tabs-list-direction: row;
  --tabs-panel-grow: unset;
  --tabs-display: block;
  --tabs-flex-direction: row;
  --tabs-list-border-width: 0;
  --tabs-list-border-size: 0 0 var(--tabs-list-border-width) 0;
  --tabs-list-gap: unset;

  --tabs-list-line-bottom: 0;
  --tabs-list-line-top: unset;
  --tabs-list-line-start: 0;
  --tabs-list-line-end: 0;

  --tab-radius: var(--tabs-radius) var(--tabs-radius) 0 0;
  --tab-border-width: 0 0 var(--tabs-list-border-width) 0;
}

  .m_89d60db1[data-inverted] {
    --tabs-list-line-bottom: unset;
    --tabs-list-line-top: 0;
    --tab-radius: 0 0 var(--tabs-radius) var(--tabs-radius);
    --tab-border-width: var(--tabs-list-border-width) 0 0 0;
  }

  .m_89d60db1[data-inverted] .m_576c9d4::before {
      top: 0;
      bottom: unset;
    }

  .m_89d60db1[data-orientation='vertical'] {
    --tabs-list-line-start: unset;
    --tabs-list-line-end: 0;
    --tabs-list-line-top: 0;
    --tabs-list-line-bottom: 0;
    --tabs-list-border-size: 0 var(--tabs-list-border-width) 0 0;
    --tab-border-width: 0 var(--tabs-list-border-width) 0 0;
    --tab-radius: var(--tabs-radius) 0 0 var(--tabs-radius);
    --tabs-list-direction: column;
    --tabs-panel-grow: 1;
    --tabs-display: flex;
  }

  [dir="rtl"] .m_89d60db1[data-orientation='vertical'] {
      --tabs-list-border-size: 0 0 0 var(--tabs-list-border-width);
      --tab-border-width: 0 0 0 var(--tabs-list-border-width);
      --tab-radius: 0 var(--tabs-radius) var(--tabs-radius) 0;
}

  .m_89d60db1[data-orientation='vertical'][data-placement='right'] {
      --tabs-flex-direction: row-reverse;
      --tabs-list-line-start: 0;
      --tabs-list-line-end: unset;
      --tabs-list-border-size: 0 0 0 var(--tabs-list-border-width);
      --tab-border-width: 0 0 0 var(--tabs-list-border-width);
      --tab-radius: 0 var(--tabs-radius) var(--tabs-radius) 0;
    }

  [dir="rtl"] .m_89d60db1[data-orientation='vertical'][data-placement='right'] {
        --tabs-list-border-size: 0 var(--tabs-list-border-width) 0 0;
        --tab-border-width: 0 var(--tabs-list-border-width) 0 0;
        --tab-radius: var(--tabs-radius) 0 0 var(--tabs-radius);
}

  [data-mantine-color-scheme='light'] .m_89d60db1 {
    --tab-border-color: var(--mantine-color-gray-3);
}

  [data-mantine-color-scheme='dark'] .m_89d60db1 {
    --tab-border-color: var(--mantine-color-dark-4);
}

  .m_89d60db1[data-orientation='horizontal'] {
    --tab-justify: center;
  }

  .m_89d60db1[data-variant='default'] {
    --tabs-list-border-width: calc(0.125rem * var(--mantine-scale));
  }

  [data-mantine-color-scheme='light'] .m_89d60db1[data-variant='default'] {
      --tab-hover-color: var(--mantine-color-gray-0);
}

  [data-mantine-color-scheme='dark'] .m_89d60db1[data-variant='default'] {
      --tab-hover-color: var(--mantine-color-dark-6);
}

  .m_89d60db1[data-variant='outline'] {
    --tabs-list-border-width: calc(0.0625rem * var(--mantine-scale));
  }

  .m_89d60db1[data-variant='pills'] {
    --tabs-list-gap: calc(var(--mantine-spacing-sm) / 2);
  }

  [data-mantine-color-scheme='light'] .m_89d60db1[data-variant='pills'] {
      --tab-hover-color: var(--mantine-color-gray-0);
}

  [data-mantine-color-scheme='dark'] .m_89d60db1[data-variant='pills'] {
      --tab-hover-color: var(--mantine-color-dark-6);
}

.m_89d33d6d {
  display: flex;
  flex-wrap: wrap;
  justify-content: var(--tabs-justify, flex-start);
  flex-direction: var(--tabs-list-direction);
  gap: var(--tabs-list-gap);

  --tab-grow: unset;
}

.m_89d33d6d[data-grow] {
    --tab-grow: 1;
  }

.m_b0c91715 {
  flex-grow: var(--tabs-panel-grow);
}

.m_4ec4dce6 {
  position: relative;
  padding: var(--mantine-spacing-xs) var(--mantine-spacing-md);
  font-size: var(--mantine-font-size-sm);
  white-space: nowrap;
  z-index: 0;
  display: flex;
  align-items: center;
  line-height: 1;
  user-select: none;
  flex-grow: var(--tab-grow);
  justify-content: var(--tab-justify);
}

.m_4ec4dce6:disabled,
  .m_4ec4dce6[data-disabled] {
    opacity: 0.5;
    cursor: not-allowed;
  }

.m_4ec4dce6:focus {
    z-index: 1;
  }

.m_fc420b1f {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: var(--tab-section-margin-left, 0);
  margin-right: var(--tab-section-margin-right, 0);
}

.m_fc420b1f[data-position='left']:not(:only-child) {
      --tab-section-margin-right: var(--mantine-spacing-xs);
    }

[dir="rtl"] .m_fc420b1f[data-position='left']:not(:only-child) {
        --tab-section-margin-right: 0rem;
        --tab-section-margin-left: var(--mantine-spacing-xs);
}

.m_fc420b1f[data-position='right']:not(:only-child) {
      --tab-section-margin-left: var(--mantine-spacing-xs);
    }

[dir="rtl"] .m_fc420b1f[data-position='right']:not(:only-child) {
        --tab-section-margin-left: 0rem;
        --tab-section-margin-right: var(--mantine-spacing-xs);
}

/*************************************** default variant ***************************************/
.m_576c9d4 {
  position: relative;
}
.m_576c9d4::before {
    content: '';
    position: absolute;
    border-color: var(--tab-border-color);
    border-width: var(--tabs-list-border-size);
    border-style: solid;
    bottom: var(--tabs-list-line-bottom);
    inset-inline-start: var(--tabs-list-line-start);
    inset-inline-end: var(--tabs-list-line-end);
    top: var(--tabs-list-line-top);
  }

.m_539e827b {
  border-radius: var(--tab-radius);
  border-width: var(--tab-border-width);
  border-style: solid;
  border-color: transparent;
  background-color: var(--tab-bg);

  --tab-bg: transparent;
}

.m_539e827b:where([data-active]) {
    border-color: var(--tabs-color);
  }

@media (hover: hover) {

  .m_539e827b:hover {
    --tab-bg: var(--tab-hover-color);
  }

    .m_539e827b:hover:where(:not([data-active])) {
      border-color: var(--tab-border-color);
    }
}

@media (hover: none) {

  .m_539e827b:active {
    --tab-bg: var(--tab-hover-color);
  }

    .m_539e827b:active:where(:not([data-active])) {
      border-color: var(--tab-border-color);
    }
}

@media (hover: hover) {

  .m_539e827b:disabled:hover, .m_539e827b[data-disabled]:hover {
      --tab-bg: transparent;
  }
}

@media (hover: none) {

  .m_539e827b:disabled:active, .m_539e827b[data-disabled]:active {
      --tab-bg: transparent;
  }
}

/*************************************** outline variant ***************************************/
.m_6772fbd5 {
  position: relative;
}
.m_6772fbd5::before {
    content: '';
    position: absolute;
    border-color: var(--tab-border-color);
    border-width: var(--tabs-list-border-size);
    border-style: solid;
    bottom: var(--tabs-list-line-bottom);
    inset-inline-start: var(--tabs-list-line-start);
    inset-inline-end: var(--tabs-list-line-end);
    top: var(--tabs-list-line-top);
  }

.m_b59ab47c {
  border-top: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  border-bottom: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  border-right: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  border-left: calc(0.0625rem * var(--mantine-scale)) solid transparent;
  border-top-color: var(--tab-border-top-color);
  border-bottom-color: var(--tab-border-bottom-color);
  border-radius: var(--tab-radius);
  position: relative;

  --tab-border-bottom-color: transparent;
  --tab-border-top-color: transparent;
  --tab-border-inline-end-color: transparent;
  --tab-border-inline-start-color: transparent;
}

.m_b59ab47c:where([data-active])::before {
      content: '';
      position: absolute;
      background-color: var(--tab-border-color);
      bottom: var(--tab-before-bottom, calc(-0.0625rem * var(--mantine-scale)));
      left: var(--tab-before-left, calc(-0.0625rem * var(--mantine-scale)));
      right: var(--tab-before-right, auto);
      top: var(--tab-before-top, auto);
      width: calc(0.0625rem * var(--mantine-scale));
      height: calc(0.0625rem * var(--mantine-scale));
    }

.m_b59ab47c:where([data-active])::after {
      content: '';
      position: absolute;
      background-color: var(--tab-border-color);
      bottom: var(--tab-after-bottom, calc(-0.0625rem * var(--mantine-scale)));
      right: var(--tab-after-right, calc(-0.0625rem * var(--mantine-scale)));
      left: var(--tab-after-left, auto);
      top: var(--tab-after-top, auto);
      width: calc(0.0625rem * var(--mantine-scale));
      height: calc(0.0625rem * var(--mantine-scale));
    }

.m_b59ab47c:where([data-active]) {

    border-top-color: var(--tab-border-top-color);
    border-bottom-color: var(--tab-border-bottom-color);
    border-inline-start-color: var(--tab-border-inline-start-color);
    border-inline-end-color: var(--tab-border-inline-end-color);

    --tab-border-top-color: var(--tab-border-color);
    --tab-border-inline-start-color: var(--tab-border-color);
    --tab-border-inline-end-color: var(--tab-border-color);
    --tab-border-bottom-color: var(--mantine-color-body);
}

.m_b59ab47c:where([data-active])[data-inverted] {
      --tab-border-bottom-color: var(--tab-border-color);
      --tab-border-top-color: var(--mantine-color-body);

      --tab-before-bottom: auto;
      --tab-before-top: calc(-0.0625rem * var(--mantine-scale));
      --tab-after-bottom: auto;
      --tab-after-top: calc(-0.0625rem * var(--mantine-scale));
    }

.m_b59ab47c:where([data-active])[data-orientation='vertical'][data-placement='left'] {
        --tab-border-inline-end-color: var(--mantine-color-body);
        --tab-border-inline-start-color: var(--tab-border-color);
        --tab-border-bottom-color: var(--tab-border-color);

        --tab-before-right: calc(-0.0625rem * var(--mantine-scale));
        --tab-before-left: auto;
        --tab-before-bottom: auto;
        --tab-before-top: calc(-0.0625rem * var(--mantine-scale));
        --tab-after-left: auto;
        --tab-after-right: calc(-0.0625rem * var(--mantine-scale));
      }

[dir="rtl"] .m_b59ab47c:where([data-active])[data-orientation='vertical'][data-placement='left'] {
          --tab-before-right: auto;
          --tab-before-left: calc(-0.0625rem * var(--mantine-scale));
          --tab-after-left: calc(-0.0625rem * var(--mantine-scale));
          --tab-after-right: auto;
}

.m_b59ab47c:where([data-active])[data-orientation='vertical'][data-placement='right'] {
        --tab-border-inline-start-color: var(--mantine-color-body);
        --tab-border-inline-end-color: var(--tab-border-color);
        --tab-border-bottom-color: var(--tab-border-color);

        --tab-before-left: calc(-0.0625rem * var(--mantine-scale));
        --tab-before-right: auto;
        --tab-before-bottom: auto;
        --tab-before-top: calc(-0.0625rem * var(--mantine-scale));
        --tab-after-right: auto;
        --tab-after-left: calc(-0.0625rem * var(--mantine-scale));
      }

[dir="rtl"] .m_b59ab47c:where([data-active])[data-orientation='vertical'][data-placement='right'] {
          --tab-before-left: auto;
          --tab-before-right: calc(-0.0625rem * var(--mantine-scale));
          --tab-after-right: calc(-0.0625rem * var(--mantine-scale));
          --tab-after-left: auto;
}

/*************************************** pills variant ***************************************/
.m_c3381914 {
  border-radius: var(--tabs-radius);
  background-color: var(--tab-bg);
  color: var(--tab-color);

  --tab-bg: transparent;
  --tab-color: inherit;
}
@media (hover: hover) {

  .m_c3381914:not([data-disabled]):hover {
      --tab-bg: var(--tab-hover-color);
  }
}
@media (hover: none) {

  .m_c3381914:not([data-disabled]):active {
      --tab-bg: var(--tab-hover-color);
  }
}
.m_c3381914[data-active][data-active] {
    --tab-bg: var(--tabs-color);
    --tab-color: var(--tabs-text-color, var(--mantine-color-white));
  }
@media (hover: hover) {

  .m_c3381914[data-active][data-active]:hover {
      --tab-bg: var(--tabs-color);
  }
}
@media (hover: none) {

  .m_c3381914[data-active][data-active]:active {
      --tab-bg: var(--tabs-color);
  }
}

.m_7341320d {
  --ti-size-xs: calc(1.125rem * var(--mantine-scale));
  --ti-size-sm: calc(1.375rem * var(--mantine-scale));
  --ti-size-md: calc(1.75rem * var(--mantine-scale));
  --ti-size-lg: calc(2.125rem * var(--mantine-scale));
  --ti-size-xl: calc(2.75rem * var(--mantine-scale));
  --ti-size: var(--ti-size-md);

  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  user-select: none;

  width: var(--ti-size);
  height: var(--ti-size);
  min-width: var(--ti-size);
  min-height: var(--ti-size);
  border-radius: var(--ti-radius, var(--mantine-radius-default));
  background: var(--ti-bg, var(--mantine-primary-color-filled));
  color: var(--ti-color, var(--mantine-color-white));
  border: var(--ti-bd, 1px solid transparent);
}

.m_43657ece {
  --offset: calc(var(--tl-bullet-size) / 2 + var(--tl-line-width) / 2);
  --tl-bullet-size: calc(1.25rem * var(--mantine-scale));
  --tl-line-width: calc(0.25rem * var(--mantine-scale));
  --tl-radius: calc(62.5rem * var(--mantine-scale));
  --tl-color: var(--mantine-primary-color-filled);
}

  .m_43657ece:where([data-align='left']) {
    padding-inline-start: var(--offset);
  }

  .m_43657ece:where([data-align='right']) {
    padding-inline-end: var(--offset);
  }

.m_2ebe8099 {
  font-weight: 500;
  line-height: 1;
  margin-bottom: calc(var(--mantine-spacing-xs) / 2);
}

.m_436178ff {
  --item-border: var(--tl-line-width) var(--tli-border-style, solid) var(--item-border-color);

  position: relative;
  color: var(--mantine-color-text);
}

.m_436178ff::before {
    content: '';
    pointer-events: none;
    position: absolute;
    top: 0;
    left: var(--timeline-line-left, 0);
    right: var(--timeline-line-right, 0);
    bottom: calc(var(--mantine-spacing-xl) * -1);
    border-inline-start: var(--item-border);
    display: var(--timeline-line-display, none);
  }

.m_43657ece[data-align='left'] .m_436178ff::before {
      --timeline-line-left: calc(var(--tl-line-width) * -1);
      --timeline-line-right: auto;
    }

[dir="rtl"] .m_43657ece[data-align='left'] .m_436178ff::before {
        --timeline-line-left: auto;
        --timeline-line-right: calc(var(--tl-line-width) * -1);
}

.m_43657ece[data-align='right'] .m_436178ff::before {
      --timeline-line-left: auto;
      --timeline-line-right: calc(var(--tl-line-width) * -1);
    }

[dir="rtl"] .m_43657ece[data-align='right'] .m_436178ff::before {
        --timeline-line-left: calc(var(--tl-line-width) * -1);
        --timeline-line-right: auto;
}

.m_43657ece:where([data-align='left']) .m_436178ff {
    padding-inline-start: var(--offset);
    text-align: left;
  }

.m_43657ece:where([data-align='right']) .m_436178ff {
    padding-inline-end: var(--offset);
    text-align: right;
  }

:where([data-mantine-color-scheme='light']) .m_436178ff {
    --item-border-color: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_436178ff {
    --item-border-color: var(--mantine-color-dark-4);
}

.m_436178ff:where([data-line-active])::before {
      border-color: var(--tli-color, var(--tl-color));
    }

.m_436178ff:where(:not(:last-of-type)) {
    --timeline-line-display: block;
  }

.m_436178ff:where(:not(:first-of-type)) {
    margin-top: var(--mantine-spacing-xl);
  }

.m_8affcee1 {
  width: var(--tl-bullet-size);
  height: var(--tl-bullet-size);
  border-radius: var(--tli-radius, var(--tl-radius));
  border: var(--tl-line-width) solid;
  background-color: var(--mantine-color-body);
  position: absolute;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--mantine-color-text);
}

:where([data-mantine-color-scheme='light']) .m_8affcee1 {
    border-color: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_8affcee1 {
    border-color: var(--mantine-color-dark-4);
}

.m_43657ece:where([data-align='left']) .m_8affcee1 {
    left: calc((var(--tl-bullet-size) / 2 + var(--tl-line-width) / 2) * -1);
    right: auto;
  }

:where([dir="rtl"]) .m_43657ece:where([data-align='left']) .m_8affcee1 {
      left: auto;
      right: calc((var(--tl-bullet-size) / 2 + var(--tl-line-width) / 2) * -1);
}

.m_43657ece:where([data-align='right']) .m_8affcee1 {
    left: auto;
    right: calc((var(--tl-bullet-size) / 2 + var(--tl-line-width) / 2) * -1);
  }

:where([dir="rtl"]) .m_43657ece:where([data-align='right']) .m_8affcee1 {
      left: calc((var(--tl-bullet-size) / 2 + var(--tl-line-width) / 2) * -1);
      right: auto;
}

.m_8affcee1:where([data-with-child]) {
    border-width: var(--tl-line-width);
  }

:where([data-mantine-color-scheme='light']) .m_8affcee1:where([data-with-child]) {
      background-color: var(--mantine-color-gray-3);
}

:where([data-mantine-color-scheme='dark']) .m_8affcee1:where([data-with-child]) {
      background-color: var(--mantine-color-dark-4);
}

.m_8affcee1:where([data-active]) {
    border-color: var(--tli-color, var(--tl-color));
    background-color: var(--mantine-color-white);
    color: var(--tl-icon-color, var(--mantine-color-white));
  }

.m_8affcee1:where([data-active]):where([data-with-child]) {
      background-color: var(--tli-color, var(--tl-color));
      color: var(--tl-icon-color, var(--mantine-color-white));
    }

.m_43657ece:where([data-align='left']) .m_540e8f41 {
    padding-inline-start: var(--offset);
    text-align: left;
  }

:where([dir="rtl"]) .m_43657ece:where([data-align='left']) .m_540e8f41 {
      text-align: right;
}

.m_43657ece:where([data-align='right']) .m_540e8f41 {
    padding-inline-end: var(--offset);
    text-align: right;
  }

:where([dir="rtl"]) .m_43657ece:where([data-align='right']) .m_540e8f41 {
      text-align: left;
}

.m_8a5d1357 {
  margin: 0;
  font-weight: var(--title-fw);
  font-size: var(--title-fz);
  line-height: var(--title-lh);
  font-family: var(--mantine-font-family-headings);
  text-wrap: var(--title-text-wrap, var(--mantine-heading-text-wrap));
}

  .m_8a5d1357:where([data-line-clamp]) {
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: var(--title-line-clamp);
    -webkit-box-orient: vertical;
  }

.m_f698e191 {
  --level-offset: var(--mantine-spacing-lg);
  margin: 0;
  padding: 0;
  user-select: none;
}

.m_75f3ecf {
  margin: 0;
  padding: 0;
}

.m_f6970eb1 {
  cursor: pointer;
  list-style: none;
  margin: 0;
  padding: 0;
  outline: 0;
}

.m_f6970eb1:focus-visible > .m_dc283425 {
      outline: 2px solid var(--mantine-primary-color-filled);
      outline-offset: calc(0.125rem * var(--mantine-scale));
    }

.m_dc283425 {
  padding-inline-start: var(--label-offset);
}

:where([data-mantine-color-scheme='light']) .m_dc283425:where([data-selected]) {
      background-color: var(--mantine-color-gray-1);
}

:where([data-mantine-color-scheme='dark']) .m_dc283425:where([data-selected]) {
      background-color: var(--mantine-color-dark-5);
}

.m_d6493fad :first-child {
    margin-top: 0;
  }
  .m_d6493fad :last-child {
    margin-bottom: 0;
  }
  .m_d6493fad :where(h1, h2, h3, h4, h5, h6) {
    margin-bottom: var(--mantine-spacing-xs);
    text-wrap: var(--mantine-heading-text-wrap);
    font-family: var(--mantine-font-family-headings);
  }
  .m_d6493fad :where(h1) {
    margin-top: calc(1.5 * var(--mantine-spacing-xl));
    font-size: var(--mantine-h1-font-size);
    line-height: var(--mantine-h1-line-height);
    font-weight: var(--mantine-h1-font-weight);
  }
  .m_d6493fad :where(h2) {
    margin-top: var(--mantine-spacing-xl);
    font-size: var(--mantine-h2-font-size);
    line-height: var(--mantine-h2-line-height);
    font-weight: var(--mantine-h2-font-weight);
  }
  .m_d6493fad :where(h3) {
    margin-top: calc(0.8 * var(--mantine-spacing-xl));
    font-size: var(--mantine-h3-font-size);
    line-height: var(--mantine-h3-line-height);
    font-weight: var(--mantine-h3-font-weight);
  }
  .m_d6493fad :where(h4) {
    margin-top: calc(0.8 * var(--mantine-spacing-xl));
    font-size: var(--mantine-h4-font-size);
    line-height: var(--mantine-h4-line-height);
    font-weight: var(--mantine-h4-font-weight);
  }
  .m_d6493fad :where(h5) {
    margin-top: calc(0.5 * var(--mantine-spacing-xl));
    font-size: var(--mantine-h5-font-size);
    line-height: var(--mantine-h5-line-height);
    font-weight: var(--mantine-h5-font-weight);
  }
  .m_d6493fad :where(h6) {
    margin-top: calc(0.5 * var(--mantine-spacing-xl));
    font-size: var(--mantine-h6-font-size);
    line-height: var(--mantine-h6-line-height);
    font-weight: var(--mantine-h6-font-weight);
  }
  .m_d6493fad :where(img) {
    max-width: 100%;
    margin-bottom: var(--mantine-spacing-xs);
  }
  .m_d6493fad :where(p) {
    margin-top: 0;
    margin-bottom: var(--mantine-spacing-lg);
  }
  :where([data-mantine-color-scheme='light']) .m_d6493fad :where(mark) {
      background-color: var(--mantine-color-yellow-2);
      color: inherit;
}
  :where([data-mantine-color-scheme='dark']) .m_d6493fad :where(mark) {
      background-color: var(--mantine-color-yellow-5);
      color: var(--mantine-color-black);
}
  .m_d6493fad :where(a) {
    color: var(--mantine-color-anchor);
    text-decoration: none;
  }
  @media (hover: hover) {
    .m_d6493fad :where(a):hover {
      text-decoration: underline;
    }
}
  @media (hover: none) {
    .m_d6493fad :where(a):active {
      text-decoration: underline;
    }
}
  .m_d6493fad :where(hr) {
    margin-top: var(--mantine-spacing-md);
    margin-bottom: var(--mantine-spacing-md);
    border: 0;
    border-top: calc(0.0625rem * var(--mantine-scale)) solid;
  }
  :where([data-mantine-color-scheme='light']) .m_d6493fad :where(hr) {
      border-color: var(--mantine-color-gray-3);
}
  :where([data-mantine-color-scheme='dark']) .m_d6493fad :where(hr) {
      border-color: var(--mantine-color-dark-3);
}
  .m_d6493fad :where(pre) {
    padding: var(--mantine-spacing-xs);
    line-height: var(--mantine-line-height);
    margin: 0;
    margin-top: var(--mantine-spacing-md);
    margin-bottom: var(--mantine-spacing-md);
    overflow-x: auto;
    font-family: var(--mantine-font-family-monospace);
    font-size: var(--mantine-font-size-xs);
    border-radius: var(--mantine-radius-sm);
  }
  :where([data-mantine-color-scheme='light']) .m_d6493fad :where(pre) {
      background-color: var(--mantine-color-gray-0);
}
  :where([data-mantine-color-scheme='dark']) .m_d6493fad :where(pre) {
      background-color: var(--mantine-color-dark-8);
}
  .m_d6493fad :where(pre) :where(code) {
      background-color: transparent;
      padding: 0;
      border-radius: 0;
      color: inherit;
      border: 0;
    }
  .m_d6493fad :where(kbd) {
    --kbd-fz: calc(0.75rem * var(--mantine-scale));
    --kbd-padding: calc(0.1875rem * var(--mantine-scale)) calc(0.3125rem * var(--mantine-scale));

    font-family: var(--mantine-font-family-monospace);
    line-height: var(--mantine-line-height);
    font-weight: 700;
    padding: var(--kbd-padding);
    font-size: var(--kbd-fz);
    border-radius: var(--mantine-radius-sm);
    border: calc(0.0625rem * var(--mantine-scale)) solid;
    border-bottom-width: calc(0.1875rem * var(--mantine-scale));
  }
  :where([data-mantine-color-scheme='light']) .m_d6493fad :where(kbd) {
      border-color: var(--mantine-color-gray-3);
      color: var(--mantine-color-gray-7);
      background-color: var(--mantine-color-gray-0);
}
  :where([data-mantine-color-scheme='dark']) .m_d6493fad :where(kbd) {
      border-color: var(--mantine-color-dark-3);
      color: var(--mantine-color-dark-0);
      background-color: var(--mantine-color-dark-5);
}
  .m_d6493fad :where(code) {
    line-height: var(--mantine-line-height);
    padding: calc(0.0625rem * var(--mantine-scale)) calc(0.3125rem * var(--mantine-scale));
    border-radius: var(--mantine-radius-sm);
    font-family: var(--mantine-font-family-monospace);
    font-size: var(--mantine-font-size-xs);
  }
  :where([data-mantine-color-scheme='light']) .m_d6493fad :where(code) {
      background-color: var(--mantine-color-gray-0);
      color: var(--mantine-color-black);
}
  :where([data-mantine-color-scheme='dark']) .m_d6493fad :where(code) {
      background-color: var(--mantine-color-dark-5);
      color: var(--mantine-color-white);
}
  .m_d6493fad :where(ul, ol):not([data-type='taskList']) {
    margin-bottom: var(--mantine-spacing-md);
    padding-inline-start: var(--mantine-spacing-xl);
    list-style-position: outside;
  }
  .m_d6493fad :where(table) {
    width: 100%;
    border-collapse: collapse;
    caption-side: bottom;
    margin-bottom: var(--mantine-spacing-md);
  }
  :where([data-mantine-color-scheme='light']) .m_d6493fad :where(table) {
      --table-border-color: var(--mantine-color-gray-3);
}
  :where([data-mantine-color-scheme='dark']) .m_d6493fad :where(table) {
      --table-border-color: var(--mantine-color-dark-4);
}
  .m_d6493fad :where(table) :where(caption) {
      margin-top: var(--mantine-spacing-xs);
      font-size: var(--mantine-font-size-sm);
      color: var(--mantine-color-dimmed);
    }
  .m_d6493fad :where(table) :where(th) {
      text-align: left;
      font-weight: bold;
      font-size: var(--mantine-font-size-sm);
      padding: var(--mantine-spacing-xs) var(--mantine-spacing-sm);
    }
  .m_d6493fad :where(table) :where(thead th) {
      border-bottom: calc(0.0625rem * var(--mantine-scale)) solid;
      border-color: var(--table-border-color);
    }
  .m_d6493fad :where(table) :where(tfoot th) {
      border-top: calc(0.0625rem * var(--mantine-scale)) solid;
      border-color: var(--table-border-color);
    }
  .m_d6493fad :where(table) :where(td) {
      padding: var(--mantine-spacing-xs) var(--mantine-spacing-sm);
      border-bottom: calc(0.0625rem * var(--mantine-scale)) solid;
      border-color: var(--table-border-color);
      font-size: var(--mantine-font-size-sm);
    }
  .m_d6493fad :where(table) :where(tr:last-of-type td) {
      border-bottom: 0;
    }
  .m_d6493fad :where(blockquote) {
    font-size: var(--mantine-font-size-lg);
    line-height: var(--mantine-line-height);
    margin: var(--mantine-spacing-md) 0;
    border-radius: var(--mantine-radius-sm);
    padding: var(--mantine-spacing-md) var(--mantine-spacing-lg);
  }
  :where([data-mantine-color-scheme='light']) .m_d6493fad :where(blockquote) {
      background-color: var(--mantine-color-gray-0);
}
  :where([data-mantine-color-scheme='dark']) .m_d6493fad :where(blockquote) {
      background-color: var(--mantine-color-dark-8);
}
`;var Xw=document.createElement("style");Xw.textContent=Yw;document.head.prepend(Xw);export{pr as Accordion,Go as AccordionChevron,va as AccordionControl,ga as AccordionItem,ba as AccordionPanel,Dr as ActionIcon,la as ActionIconGroup,ca as ActionIconGroupSection,ya as Affix,cp as Alert,yc as AlphaSlider,xa as Anchor,up as AngleSlider,Br as AppShell,wa as AppShellAside,_a as AppShellFooter,Sa as AppShellHeader,Ca as AppShellMain,ka as AppShellNavbar,Pa as AppShellSection,hp as AspectRatio,Cp as Autocomplete,uc as Avatar,ja as AvatarGroup,Pp as BackgroundImage,Tp as Badge,Ip as Blockquote,S as Box,Ap as Breadcrumbs,Dp as Burger,Ha as Button,La as ButtonGroup,$a as ButtonGroupSection,fc as Card,jn as CardSection,Bp as Center,po as CheckIcon,Bn as Checkbox,Oa as CheckboxCard,Ba as CheckboxGroup,Va as CheckboxIndicator,gc as Chip,hc as ChipGroup,nt as CloseButton,Ul as CloseIcon,jp as Code,xn as Collapse,Yp as ColorInput,qa as ColorPicker,h5 as ColorSchemeScript,Lr as ColorSwatch,ge as Combobox,Ko as ComboboxChevron,rc as ComboboxClearButton,Ra as ComboboxDropdown,oc as ComboboxDropdownTarget,za as ComboboxEmpty,nc as ComboboxEventsTarget,Ta as ComboboxFooter,Na as ComboboxGroup,Ia as ComboboxHeader,ic as ComboboxHiddenInput,Ea as ComboboxOption,Aa as ComboboxOptions,Ma as ComboboxSearch,ac as ComboboxTarget,Zp as Container,my as CopyButton,fn as DEFAULT_THEME,eu as Dialog,pd as DirectionContext,L5 as DirectionProvider,ru as Divider,qt as Drawer,Hn as DrawerBody,Wn as DrawerCloseButton,Gn as DrawerContent,Kn as DrawerHeader,Un as DrawerOverlay,qn as DrawerRoot,kc as DrawerStack,Yn as DrawerTitle,tp as FLEX_STYLE_PROPS_DATA,qh as FOCUS_CLASS_NAMES,au as Fieldset,Rc as FileButton,u4 as FileInput,op as Flex,kn as FloatingArrow,ha as FloatingIndicator,jo as FocusTrap,Gd as FocusTrapInitialFocus,Tc as Grid,Ja as GridCol,Lo as Group,Uh as HeadlessMantineProvider,fu as Highlight,es as HoverCard,Ic as HoverCardDropdown,Ec as HoverCardTarget,wc as HueSlider,vu as Image,bu as Indicator,wt as InlineStyles,Pe as Input,Re as InputBase,Xl as InputClearButton,$o as InputDescription,Ho as InputError,Wo as InputLabel,da as InputPlaceholder,ua as InputWrapper,wu as JsonInput,Su as Kbd,Mc as List,os as ListItem,vt as Loader,Pu as LoadingOverlay,Pn as MANTINE_TRANSITIONS,No as MantineContext,Kh as MantineProvider,il as MantineThemeContext,Bi as MantineThemeProvider,Qa as Mark,Zt as Menu,ns as MenuDivider,is as MenuDropdown,as as MenuItem,ss as MenuLabel,Oc as MenuTarget,Jt as Modal,Rn as ModalBase,zn as ModalBaseBody,Tn as ModalBaseCloseButton,Nn as ModalBaseContent,In as ModalBaseHeader,En as ModalBaseOverlay,An as ModalBaseTitle,Zn as ModalBody,Jn as ModalCloseButton,Qn as ModalContent,ei as ModalHeader,ti as ModalOverlay,ri as ModalRoot,Bc as ModalStack,oi as ModalTitle,Eu as MultiSelect,ma as NativeScrollArea,Du as NativeSelect,Fu as NavLink,ju as Notification,Hu as NumberFormatter,Uu as NumberInput,Ct as OptionalPortal,Vr as OptionsDropdown,dr as Overlay,Qt as Pagination,Gr as PaginationControl,en as PaginationDots,qc as PaginationFirst,vs as PaginationItems,Yc as PaginationLast,Kc as PaginationNext,Uc as PaginationPrevious,ci as PaginationRoot,Ar as Paper,Yu as PasswordInput,yr as Pill,cs as PillGroup,$r as PillsInput,ms as PillsInputField,Zu as PinInput,Ae as Popover,aa as PopoverDropdown,Wl as PopoverTarget,jl as Portal,ui as Progress,bs as ProgressLabel,di as ProgressRoot,pi as ProgressSection,fi as Radio,ys as RadioCard,xs as RadioGroup,ws as RadioIcon,_s as RadioIndicator,Df as RangeSlider,cf as Rating,to as RemoveScroll,ff as RingProgress,sd as STYlE_PROPS_DATA,It as ScrollArea,Vl as ScrollAreaAutosize,bf as SegmentedControl,xf as Select,Sf as SemiCircleProgress,Pf as SimpleGrid,zf as Skeleton,Mf as Slider,_w as Space,Ff as Spoiler,jf as Stack,Ds as Stepper,yi as StepperCompleted,Ms as StepperStep,mm as Switch,Os as SwitchGroup,Vt as Table,Ls as TableCaption,Uf as TableOfContents,$s as TableScrollContainer,Vs as TableTbody,Bs as TableTd,js as TableTfoot,xi as TableTh,Fs as TableThead,an as TableTr,_i as Tabs,Hs as TabsList,Ws as TabsPanel,Gs as TabsTab,Zf as TagsInput,mo as Text,Jf as TextInput,ts as Textarea,eh as ThemeIcon,pm as Timeline,Us as TimelineItem,oh as Title,rn as Tooltip,Cs as TooltipFloating,ks as TooltipGroup,Ge as Transition,ch as Tree,dh as TypographyStylesProvider,Ie as UnstyledButton,oa as VisuallyHidden,io as alpha,Mm as camelToKebabCase,Om as closeOnEscape,Jm as colorsTuple,Zm as convertCssVariables,bt as convertHsvaTo,je as createEventHandler,qe as createOptionalContext,N5 as createPolymorphicComponent,ye as createSafeContext,Ro as createScopedKeydownHandler,v5 as createTheme,D1 as createUseExternalEvents,O1 as createVarsResolver,pn as darken,ro as deepMerge,Fi as defaultCssVariablesResolver,Jd as defaultLoaders,mc as defaultOptionsFilter,Km as defaultVariantColorsResolver,ko as em,Qe as extractStyleProps,_ as factory,ct as filterProps,or as findClosestNumber,tr as findElementAncestor,Je as getAutoContrastValue,ft as getBaseValue,To as getBreakpointValue,vn as getCSSColorVariables,Bm as getContextItemIndex,We as getContrastColor,Ee as getDefaultZIndex,Mi as getEnv,na as getFloatingPosition,ke as getFontSize,un as getGradient,p0 as getLabelsLockup,Ai as getLineHeight,vr as getOptionsLockup,Kt as getParsedComboboxData,sl as getPrimaryContrastColor,nr as getPrimaryShade,ee as getRadius,Cr as getRefProp,Po as getSafeId,zo as getShadow,K as getSize,rr as getSortedBreakpoints,xe as getSpacing,yn as getStyleObject,ie as getThemeColor,mf as getTransitionProps,GN as getTreeExpandedState,Hi as getWithProps,uo as isColorValid,Ze as isElement,Io as isLightColor,nl as isMantineColorScheme,Ei as isNumberLike,At as isOptionsGroup,Qm as isVirtualColor,Ce as keys,a5 as lighten,Um as localStorageColorSchemeManager,Ah as luminance,w5 as mantineHtmlProps,Di as memoize,Xm as mergeMantineTheme,g5 as mergeThemeOverrides,oo as noop,gr as parseColor,$i as parseStyleProps,Le as parseThemeColor,we as polymorphicFactory,Sr as px,T as rem,kr as resolveClassNames,no as resolveStyles,mt as rgba,ad as stylesToString,Rr as toRgba,gp as useCheckboxCardContext,Da as useCheckboxGroupContext,Ut as useCombobox,Uo as useComboboxTargetProps,p5 as useComputedColorScheme,Xa as useDelayedHover,$e as useDirection,ou as useDrawerStackContext,r8 as useDrawersStack,sa as useFloatingAutoUpdate,Fm as useHovered,fa as useInputProps,Et as useInputWrapperContext,jm as useMantineClassNamesPrefix,id as useMantineColorScheme,Lt as useMantineContext,Vm as useMantineCssVariablesResolver,Oi as useMantineEnv,$m as useMantineIsHeadless,Pr as useMantineStyleNonce,Wm as useMantineStylesTransform,Hm as useMantineSxTransform,ve as useMantineTheme,Lm as useMantineWithStaticClasses,x5 as useMatches,zu as useModalStackContext,Xy as useModalsStack,g as useProps,rd as useProviderColorScheme,Ju as useRadioCardContext,$t as useRandomClassName,Oe as useResolvedStylesApi,Fh as useSafeMantineTheme,I as useStyles,sh as useTree,hR as useVirtualizedCombobox,Ym as validateMantineTheme,J1 as virtualColor};
