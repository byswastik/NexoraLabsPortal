import{extensions as ne}from"pixi.js";import{ExtensionType as Xe,Shader as ze,GlProgram as Ve,UniformGroup as Ye}from"pixi.js";var _={TEXTURES_PER_TILEMAP:16,TEXTILE_SCALE_MODE:"linear",use32bitIndex:!1},ce=_;import{ExtensionType as ae,UniformGroup as xe,Matrix as ge,Buffer as be,BufferUsage as ue,NOOP as Ae}from"pixi.js";import{Geometry as pe,Buffer as me,BufferUsage as oe}from"pixi.js";var _e=Object.defineProperty,ve=(i,e,t)=>e in i?_e(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,T=(i,e,t)=>(ve(i,typeof e!="symbol"?e+"":e,t),t),G=class Y extends pe{constructor(e){let t=new me({data:new Float32Array(2),label:"tilemap-buffer",usage:oe.VERTEX|oe.COPY_DST,shrinkToFit:!1}),r=Y.stride;super({indexBuffer:e,attributes:{aVertexPosition:{buffer:t,format:"float32x2",stride:r,offset:0},aTextureCoord:{buffer:t,format:"float32x2",stride:r,offset:8},aFrame:{buffer:t,format:"float32x4",stride:r,offset:16},aAnim:{buffer:t,format:"float32x2",stride:r,offset:32},aTextureId:{buffer:t,format:"sint32",stride:r,offset:40},aAnimDivisor:{buffer:t,format:"float32",stride:r,offset:44},aAlpha:{buffer:t,format:"float32",stride:r,offset:48}}}),T(this,"lastTimeAccess",0),T(this,"vertSize",Y.vertSize),T(this,"vertPerQuad",Y.vertPerQuad),T(this,"stride",Y.stride),T(this,"buf"),this.buf=t}};T(G,"vertSize",13);T(G,"vertPerQuad",4);T(G,"stride",G.vertSize*4);var re=G;var ye=Object.defineProperty,Pe=(i,e,t)=>e in i?ye(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,M=(i,e,t)=>(Pe(i,typeof e!="symbol"?e+"":e,t),t),F=class{constructor(){M(this,"pipe_uniforms",new xe({u_proj_trans:{value:new ge,type:"mat3x3<f32>"},u_anim_frame:{value:new Float32Array(2),type:"vec2<f32>"}}))}},C=class{constructor(e,t){M(this,"renderer"),M(this,"tileAnim",[0,0]),M(this,"ibLen",0),M(this,"indexBuffer",null),M(this,"shader"),M(this,"adaptor"),this.renderer=e,this.adaptor=t,this.adaptor.init(),this.indexBuffer=new be({data:new Uint16Array([0,1,2,0,2,3]),label:"index-tilemap-buffer",usage:ue.INDEX|ue.COPY_DST}),this.indexBuffer.destroy=Ae,this.checkIndexBuffer(2e3)}start(){}createVb(){let e=new re(this.indexBuffer);return e.lastTimeAccess=Date.now(),e}getShader(){return this.shader}destroy(){this.shader=null}checkIndexBuffer(e){let t=e*6;t<=this.ibLen||(this.ibLen=t,this.indexBuffer.data=we(e,_.use32bitIndex?new Uint32Array(t):new Uint16Array(t)))}destroyRenderable(e){e.vb.destroy(!0),e.vb=null}addRenderable(e,t){let r=this.renderer.renderPipes.batch;e.updateBuffer(this),e.checkValid(),e.getTileset().update(),e.is_valid&&(r.break(t),t.add(e._instruction))}updateRenderable(e,t){e.updateBuffer(this),e.getTileset().update()}validateRenderable(e){return e.checkValid()}execute({tilemap:e}){if(!e.isRenderable)return;e.state.blendMode=e.groupBlendMode;let{pipe_uniforms:t}=this.adaptor,r=t.uniforms.u_proj_trans,s=this.renderer.globalUniforms._activeUniforms.at(-1).uniforms,a=this.tileAnim,{u_anim_frame:u}=t.uniforms;s.uProjectionMatrix.copyTo(r).append(s.uWorldTransformMatrix).append(e.worldTransform),e.compositeParent&&(a=e.parent.tileAnim||a),u[0]=a[0],u[1]=a[1],t.update(),this.adaptor.execute(this,e)}};M(C,"extension",{type:[ae.WebGLPipes,ae.WebGPUPipes],name:"tilemap"});function we(i,e){let t=i*6;if(e.length!==t)throw new Error(`Out buffer length is incorrect, got ${e.length} and expected ${t}`);for(let r=0,s=0;r<t;r+=6,s+=4)e[r+0]=s+0,e[r+1]=s+1,e[r+2]=s+2,e[r+3]=s+0,e[r+4]=s+2,e[r+5]=s+3;return e}import{Buffer as Ee,BufferUsage as le,UniformGroup as Te,Texture as Me,BindGroup as Fe}from"pixi.js";var Ie=Object.defineProperty,Be=(i,e,t)=>e in i?Ie(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,w=(i,e,t)=>(Be(i,typeof e!="symbol"?e+"":e,t),t),A=class{constructor(e){w(this,"max_textures"),w(this,"arr",[]),w(this,"count",0),w(this,"dirty",!1),w(this,"dirty_gpu",!1),w(this,"bind_group",null),w(this,"bind_group_resources",{}),w(this,"tex_sizes",null),w(this,"null_color",new Float32Array([0,0,0,.5])),w(this,"tex_buf",null),this.max_textures=e,this.tex_sizes=new Float32Array(this.max_textures*4+4),this.tex_buf=new Ee({usage:le.UNIFORM|le.COPY_DST})}get length(){return this.count}push(e){this.arr[this.count++]=e,this.dirty=!0}at(e){return this.arr[e]}update(){if(!this.dirty)return;this.dirty=!1,this.dirty_gpu=!0;let{tex_sizes:e,arr:t,count:r,max_textures:s,null_color:a}=this;for(let u=0;u<r;u++){let l=t[u];l&&(e[u*4]=l.pixelWidth,e[u*4+1]=l.pixelHeight,e[u*4+2]=1/l.pixelWidth,e[u*4+3]=1/l.pixelHeight)}e[s*4]=a[0],e[s*4+1]=a[1],e[s*4+2]=a[2],e[s*4+3]=a[3]}markDirty(){this.dirty=!0}getBindGroup(){if(this.update(),!this.dirty_gpu)return this.bind_group;let{bind_group_resources:e,max_textures:t,arr:r,count:s}=this,a=0;e[a++]=new Te({u_texture_size:{value:this.tex_sizes,type:"vec4<f32>",size:t},u_null_color:{value:this.null_color,type:"vec4<f32>"}});for(let u=0;u<t;u++){let l=(u<s?r[u]:null)||Me.EMPTY.source;e[a++]=l.source,e[a++]=l.style}return this.bind_group||(this.bind_group=new Fe(e)),this.bind_group}static generate_gpu_textures(e){let t=[];t.push("struct TextureArrayFields {"),t.push(`    u_texture_size: array<vec4f, ${e}>,`),t.push("    u_null_color: vec4f"),t.push("}"),t.push("@group(1) @binding(0) var<uniform> taf: TextureArrayFields;");for(let r=0;r<e;r++)t.push(`@group(1) @binding(${r*2+1}) var u_texture_${r}: texture_2d<f32>;`),t.push(`@group(1) @binding(${r*2+2}) var u_sampler_${r}: sampler;`);t.push("fn sampleMultiTexture(texture_id: i32, uv: vec2f, dx: vec2f, dy: vec2f) -> vec4f {"),t.push("switch texture_id {");for(let r=0;r<e;r++)t.push(`  case ${r}: { return textureSampleGrad(u_texture_${r}, u_sampler_${r}, uv, dx, dy); }`);return t.push("  default: { return taf.u_null_color; }"),t.push("} }"),t.join(`
`)}static generate_gl_textures(e){let t=[];t.push(`uniform vec4 u_texture_size[${e+1}];`),t.push(`uniform sampler2D u_textures[${e}];`),t.push("uniform vec4 u_null_color;"),t.push("vec4 sampleMultiTexture(float texture_id, vec2 uv) {"),t.push(`if(texture_id < -0.5) return u_texture_size[${e}];`);for(let r=0;r<e;r++)t.push(`if(texture_id < ${r}.5) return texture(u_textures[${r}], uv * u_texture_size[${r}].zw);`);return t.push(`return u_texture_size[${e}];`),t.push("}"),t.join(`
`)}static gl_gen_resources(e){let t=[];for(let s=0;s<e;s++)t[s]=s;let r=[];for(let s=0;s<e;s++)r.push(2048),r.push(2048),r.push(1/2048),r.push(1/2048);return{u_textures:{value:t,type:"i32",size:e},u_texture_size:{value:r,type:"vec4<f32>",size:e}}}};var Ge=Object.defineProperty,Ce=(i,e,t)=>e in i?Ge(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,ie=(i,e,t)=>(Ce(i,typeof e!="symbol"?e+"":e,t),t),De=`
in vec2 aVertexPosition;
in vec2 aTextureCoord;
in vec4 aFrame;
in vec2 aAnim;
in float aAnimDivisor;
in float aTextureId;
in float aAlpha;

uniform mat3 u_proj_trans;
uniform vec2 u_anim_frame;

out vec2 vTextureCoord;
out float vTextureId;
out vec4 vFrame;
out float vAlpha;

void main(void)
{
  gl_Position = vec4((u_proj_trans * vec3(aVertexPosition, 1.0)).xy, 0.0, 1.0);
  vec2 animCount = floor((aAnim + 0.5) / 2048.0);
  vec2 animFrameOffset = aAnim - animCount * 2048.0;
  vec2 currentFrame = floor(u_anim_frame / aAnimDivisor);
  vec2 loop_num = floor((currentFrame + 0.5) / animCount);
  vec2 animOffset = animFrameOffset * floor(currentFrame - loop_num * animCount);

  vTextureCoord = aTextureCoord + animOffset;
  vFrame = aFrame + vec4(animOffset, animOffset);
  vTextureId = aTextureId;
  vAlpha = aAlpha;
}
`,Le=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
in vec2 vTextureCoord;
in vec4 vFrame;
in float vTextureId;
in float vAlpha;

//include_textures

void main(void)
{
  float textureId = floor(vTextureId + 0.5);
  vec2 textureCoord = clamp(vTextureCoord, vFrame.xy, vFrame.zw);
  vec4 color = sampleMultiTexture(textureId, textureCoord);
  finalColor = color * vAlpha;
}
`,D=class extends F{constructor(){super(...arguments),ie(this,"_shader",null),ie(this,"max_textures",_.TEXTURES_PER_TILEMAP)}destroy(){this._shader.destroy(!0),this._shader=null}execute(e,t){let r=e.renderer,s=this._shader,a=t.getTileset(),u=s.resources.texture_uniforms;u.uniforms.u_texture_size!==a.tex_sizes&&(u.uniforms.u_texture_size=a.tex_sizes,u.update());for(let l=0;l<a.length;l++)r.texture.bind(a.arr[l],l);r.encoder.draw({geometry:t.vb,shader:s,state:t.state,size:t.rects_count*6})}init(){this._shader=new ze({glProgram:Ve.from({vertex:De,fragment:Le.replace("//include_textures",A.generate_gl_textures(this.max_textures))}),resources:{texture_uniforms:new Ye(A.gl_gen_resources(this.max_textures),{isStatic:!0}),pipe_uniforms:this.pipe_uniforms.uniformStructures}})}};ie(D,"extension",{type:[Xe.WebGLPipesAdaptor],name:"tilemap"});import{ExtensionType as $e,Shader as He,GpuProgram as We,BindGroup as Ue}from"pixi.js";var Re=Object.defineProperty,je=(i,e,t)=>e in i?Re(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,Q=(i,e,t)=>(je(i,typeof e!="symbol"?e+"":e,t),t),Se=`
struct GlobalUniforms {
  uProjectionMatrix:mat3x3f,
  uWorldTransformMatrix:mat3x3f,
  uWorldColorAlpha: vec4f,
  uResolution: vec2f,
}

struct TilemapUniforms {
  u_proj_trans:mat3x3f,
  u_anim_frame:vec2f
}

@group(0) @binding(0) var<uniform> globalUniforms : GlobalUniforms;
@group(2) @binding(0) var<uniform> loc: TilemapUniforms;

struct VSOutput {
  @builtin(position) vPosition: vec4f,
  @location(0) @interpolate(flat) vTextureId : i32,
  @location(1) vTextureCoord : vec2f,
  @location(2) @interpolate(flat) vFrame : vec4f,
  @location(3) vAlpha : f32
};

@vertex
fn mainVert(
   @location(6) aVertexPosition: vec2f,
   @location(4) aTextureCoord: vec2f,
   @location(3) aFrame: vec4f,
   @location(1) aAnim: vec2f,
   @location(2) aAnimDivisor: f32,
   @location(5) aTextureId: i32,
   @location(0) aAlpha: f32,
 ) -> VSOutput {

  var vPosition = vec4((loc.u_proj_trans * vec3(aVertexPosition, 1.0)).xy, 0.0, 1.0);
  var animCount = floor((aAnim + 0.5) / 2048.0);
  var animFrameOffset = aAnim - animCount * 2048.0;
  var currentFrame = floor(loc.u_anim_frame / aAnimDivisor);
  var loop_num = floor((currentFrame + 0.5) / animCount);
  var animOffset = animFrameOffset * floor(currentFrame - loop_num * animCount);
  var vTextureCoord = aTextureCoord + animOffset;
  var vFrame = aFrame + vec4(animOffset, animOffset);

  return VSOutput(vPosition, aTextureId, vTextureCoord, vFrame, aAlpha);
};
`,Oe=`
//include_textures

@fragment
fn mainFrag(
  @location(0) @interpolate(flat) vTextureId : i32,
  @location(1) vTextureCoord : vec2f,
  @location(2) @interpolate(flat) vFrame : vec4f,
  @location(3) vAlpha : f32,
  ) -> @location(0) vec4f {
  var textureCoord = clamp(vTextureCoord, vFrame.xy, vFrame.zw);
  var uv = textureCoord * taf.u_texture_size[vTextureId].zw;
  var dx = dpdx(uv);
  var dy = dpdy(uv);
  var color = sampleMultiTexture(vTextureId, uv, dx, dy);
  return color * vAlpha;
};
`,L=class extends F{constructor(){super(...arguments),Q(this,"_shader",null),Q(this,"max_textures",_.TEXTURES_PER_TILEMAP),Q(this,"bind_group",null)}destroy(){this._shader.destroy(!0),this._shader=null}execute(e,t){let r=e.renderer,s=this._shader;s.groups[0]=r.globalUniforms.bindGroup,s.groups[1]=t.getTileset().getBindGroup(),s.groups[2]=this.bind_group,r.encoder.draw({geometry:t.vb,shader:s,state:t.state,size:t.rects_count*6})}init(){this._shader=new He({gpuProgram:We.from({vertex:{source:Se,entryPoint:"mainVert"},fragment:{source:Oe.replace("//include_textures",A.generate_gpu_textures(this.max_textures))}})}),this.bind_group=new Ue({ut:this.pipe_uniforms})}};Q(L,"extension",{type:[$e.WebGPUPipesAdaptor],name:"tilemap"});import{Container as et,Texture as tt}from"pixi.js";import{ViewContainer as Qe,State as Ne,Bounds as Ze,TextureSource as qe,Texture as Je,groupD8 as v}from"pixi.js";var Ke=Object.defineProperty,ke=(i,e,t)=>e in i?Ke(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,c=(i,e,t)=>(ke(i,typeof e!="symbol"?e+"":e,t),t),fe=(i=>(i[i.U=0]="U",i[i.V=1]="V",i[i.X=2]="X",i[i.Y=3]="Y",i[i.TILE_WIDTH=4]="TILE_WIDTH",i[i.TILE_HEIGHT=5]="TILE_HEIGHT",i[i.ROTATE=6]="ROTATE",i[i.ANIM_X=7]="ANIM_X",i[i.ANIM_Y=8]="ANIM_Y",i[i.TEXTURE_INDEX=9]="TEXTURE_INDEX",i[i.ANIM_COUNT_X=10]="ANIM_COUNT_X",i[i.ANIM_COUNT_Y=11]="ANIM_COUNT_Y",i[i.ANIM_DIVISOR=12]="ANIM_DIVISOR",i[i.ALPHA=13]="ALPHA",i))(fe||{}),y=Object.keys(fe).length/2,V=class extends Qe{constructor(e){super({}),c(this,"shadowColor",new Float32Array([0,0,0,.5])),c(this,"state",Ne.for2d()),c(this,"is_valid",!1),c(this,"renderPipeId","tilemap"),c(this,"canBundle",!0),c(this,"_instruction",{renderPipeId:"tilemap",tilemap:this}),c(this,"tileAnim",null),c(this,"rects_count",0),c(this,"compositeParent",!1),c(this,"tileset",new A(_.TEXTURES_PER_TILEMAP)),c(this,"tilemapBounds",new Ze),c(this,"hasAnimatedTile",!1),c(this,"pointsBuf",[]),c(this,"batched"),c(this,"vbId",0),c(this,"vb",null),c(this,"vbBuffer",null),c(this,"vbArray",null),c(this,"vbInts",null),this.setTileset(e)}checkValid(){let e=this.tileset.count>0&&this.pointsBuf.length>0,t=this.is_valid!==e;return this.is_valid=e,t!==e}updateBounds(){let e=this.tilemapBounds;this._bounds.minX=e.minX,this._bounds.maxX=e.maxX,this._bounds.minY=e.minY,this._bounds.maxY=e.maxY}getTileset(){return this.tileset}setTileset(e=[]){let t=this.tileset;if(e instanceof A)this.tileset=e,this.didViewUpdate=!0;else if(e instanceof qe){if(t.count===1&&t.arr[0]===e)return this;t=this.tileset=new A(_.TEXTURES_PER_TILEMAP),t.push(e),this.didViewUpdate=!0}else{if(e.length===t.count){let r=!0;for(let s=0;s<e.length;s++)if(e[s]?.source!==t.arr[s]){r=!1;break}if(r)return this}t=this.tileset=new A(_.TEXTURES_PER_TILEMAP);for(let r=0;r<e.length;r++)t.push(e[r]?.source);this.didViewUpdate=!0}return this}clear(){return this.pointsBuf.length=0,this.rects_count=0,this.tilemapBounds.clear(),this.hasAnimatedTile=!1,this}tile(e,t,r,s={}){this.didViewUpdate=!0;let a,u=-1,l=!1;if(typeof e=="number")u=e,l=!0,a=this.tileset.arr[u];else{let d;typeof e=="string"?d=Je.from(e):d=e;let H=this.tileset;for(let B=0;B<H.count;B++)if(H.arr[B]===d.source){u=B;break}"frame"in d&&(s.u=s.u??d.frame.x,s.v=s.v??d.frame.y,s.tileWidth=s.tileWidth??d.orig.width,s.tileHeight=s.tileHeight??d.orig.height),a=d.source}if(!l&&!a)return console.error("The tile texture was not found in the tilemap tileset."),this;let{u:n=0,v:p=0,tileWidth:o=a.width,tileHeight:x=a.height,animX:h=0,animY:E=0,rotate:P=0,animCountX:I=1024,animCountY:g=1024,animDivisor:b=1,alpha:m=1}=s,f=this.pointsBuf;return this.hasAnimatedTile=this.hasAnimatedTile||h>0||E>0,f.push(n),f.push(p),f.push(t),f.push(r),f.push(o),f.push(x),f.push(P),f.push(h|0),f.push(E|0),f.push(u),f.push(I),f.push(g),f.push(b),f.push(m),this.tilemapBounds.addFrame(t,r,t+o,r+x),this}tileRotate(e){let t=this.pointsBuf;t[t.length-(y-9)]=e}tileAnimX(e,t){let r=this.pointsBuf;r[r.length-(y-7)]=e,r[r.length-(y-10)]=t}tileAnimY(e,t){let r=this.pointsBuf;r[r.length-(y-8)]=e,r[r.length-(y-11)]=t}tileAnimDivisor(e){let t=this.pointsBuf;t[t.length-(y-12)]=e}tileAlpha(e){let t=this.pointsBuf;t[t.length-(y-13)]=e}destroyVb(){this.vb&&(this.vb.destroy(),this.vb=null)}updateBuffer(e){let t=this.pointsBuf,r=t.length/y,s=this.vb;if(this.tileset.count===0||r===0||this.rects_count===r&&s)return;this.rects_count=r,s||(s=e.createVb(),this.vb=s,this.vbId=s.id,this.vbBuffer=null);let a=r*s.vertPerQuad;e.checkIndexBuffer(r);let u=s.getBuffer("aVertexPosition"),l=s.stride*a;if(!this.vbBuffer||this.vbBuffer.byteLength<l){let h=s.stride;for(;h<l;)h*=2;this.vbBuffer=new ArrayBuffer(h),this.vbArray=new Float32Array(this.vbBuffer),this.vbInts=new Uint32Array(this.vbBuffer)}let n=this.vbArray,p=this.vbInts,o=0,x=0;for(let h=0;h<t.length;h+=y){this.compositeParent&&(x=t[h+9]);let P=t[h+2],I=t[h+3],g=t[h+4],b=t[h+5],m=t[h+0],f=t[h+1],d=t[h+6],H=t[h+7],B=t[h+8],de=t[h+10]||1024,he=t[h+11]||1024,W=H+de*2048,U=B+he*2048,R=t[h+12],j=t[h+13],N,Z,q,J,K,k,ee,te;if(d===0)N=m,Z=f,q=m+g,J=f,K=m+g,k=f+b,ee=m,te=f+b;else{let X=g/2,z=b/2;d%4!==0&&(X=b/2,z=g/2);let S=m+X,O=f+z;d=v.add(d,v.NW),N=S+X*v.uX(d),Z=O+z*v.uY(d),d=v.add(d,2),q=S+X*v.uX(d),J=O+z*v.uY(d),d=v.add(d,2),K=S+X*v.uX(d),k=O+z*v.uY(d),d=v.add(d,2),ee=S+X*v.uX(d),te=O+z*v.uY(d)}n[o++]=P,n[o++]=I,n[o++]=N,n[o++]=Z,n[o++]=m+.5,n[o++]=f+.5,n[o++]=m+g-.5,n[o++]=f+b-.5,n[o++]=W,n[o++]=U,p[o++]=x,n[o++]=R,n[o++]=j,n[o++]=P+g,n[o++]=I,n[o++]=q,n[o++]=J,n[o++]=m+.5,n[o++]=f+.5,n[o++]=m+g-.5,n[o++]=f+b-.5,n[o++]=W,n[o++]=U,p[o++]=x,n[o++]=R,n[o++]=j,n[o++]=P+g,n[o++]=I+b,n[o++]=K,n[o++]=k,n[o++]=m+.5,n[o++]=f+.5,n[o++]=m+g-.5,n[o++]=f+b-.5,n[o++]=W,n[o++]=U,p[o++]=x,n[o++]=R,n[o++]=j,n[o++]=P,n[o++]=I+b,n[o++]=ee,n[o++]=te,n[o++]=m+.5,n[o++]=f+.5,n[o++]=m+g-.5,n[o++]=f+b-.5,n[o++]=W,n[o++]=U,p[o++]=x,n[o++]=R,n[o++]=j}u.data=n}isModified(e){return!!(this.rects_count*y!==this.pointsBuf.length||e&&this.hasAnimatedTile)}clearModify(){this.rects_count=this.pointsBuf.length/y}addBounds(e){let t=this.tilemapBounds;e.addFrame(t.minX,t.minY,t.maxX,t.maxY)}get bounds(){return this.tilemapBounds}destroy(e){super.destroy(e),this.destroyVb()}addFrame(e,t,r,s,a){return this.tile(e,t,r,{animX:s,animY:a}),!0}addRect(e,t,r,s,a,u,l,n=0,p=0,o=0,x=1024,h=1024,E=1,P=1){return this.tile(e,s,a,{u:t,v:r,tileWidth:u,tileHeight:l,animX:n,animY:p,rotate:o,animCountX:x,animCountY:h,animDivisor:E,alpha:P})}};var rt=Object.defineProperty,it=(i,e,t)=>e in i?rt(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t,$=(i,e,t)=>(it(i,typeof e!="symbol"?e+"":e,t),t),se=class extends et{constructor(e){super(),$(this,"texturesPerTilemap"),$(this,"tileAnim",null),$(this,"lastModifiedTilemap",null),$(this,"modificationMarker",0),$(this,"setBitmaps",this.tileset),this.texturesPerTilemap=_.TEXTURES_PER_TILEMAP,this.tileset(e)}tileset(e){e||(e=[]);let t=this.texturesPerTilemap,r=this.children.length,s=Math.ceil(e.length/t);for(let a=0;a<Math.min(r,s);a++)this.children[a].setTileset(e.slice(a*t,(a+1)*t));for(let a=r;a<s;a++){let u=new V(e.slice(a*t,(a+1)*t));u.compositeParent=!0,this.addChild(u)}return this}clear(){for(let e=0;e<this.children.length;e++)this.children[e].clear();return this.modificationMarker=0,this}tileRotate(e){return this.lastModifiedTilemap&&this.lastModifiedTilemap.tileRotate(e),this}tileAnimX(e,t){return this.lastModifiedTilemap&&this.lastModifiedTilemap.tileAnimX(e,t),this}tileAnimY(e,t){return this.lastModifiedTilemap&&this.lastModifiedTilemap.tileAnimY(e,t),this}tileAnimDivisor(e){return this.lastModifiedTilemap&&this.lastModifiedTilemap.tileAnimDivisor(e),this}tile(e,t,r,s={}){let a=null,u=this.children;if(this.lastModifiedTilemap=null,typeof e=="number"){let l=e/this.texturesPerTilemap>>0,n=0;if(a=u[l],a)n=e%this.texturesPerTilemap;else{if(a=u[0],!a)return this;n=0}a.tile(n,t,r,s)}else{typeof e=="string"&&(e=tt.from(e));for(let l=0;l<u.length;l++){let n=u[l],p=n.getTileset().arr;for(let o=0;o<p.length;o++)if(p[o]===e.source){a=n;break}if(a)break}if(!a){for(let l=u.length-1;l>=0;l--){let n=u[l];if(n.getTileset().count<this.texturesPerTilemap){a=n,n.getTileset().push(e.source);break}}a||(a=new V(e.source),a.compositeParent=!0,this.addChild(a))}a.tile(e,t,r,s)}return this.lastModifiedTilemap=a,this}isModified(e){let t=this.children;if(this.modificationMarker!==t.length)return!0;for(let r=0;r<t.length;r++)if(t[r].isModified(e))return!0;return!1}clearModify(){let e=this.children;this.modificationMarker=e.length;for(let t=0;t<e.length;t++)e[t].clearModify()}addFrame(e,t,r,s,a,u,l,n,p){return this.tile(e,t,r,{animX:s,animY:a,animCountX:u,animCountY:l,animDivisor:n,alpha:p})}addRect(e,t,r,s,a,u,l,n,p,o,x,h){let E=e/this.texturesPerTilemap>>0,P=e%this.texturesPerTilemap;return this.children[E]&&this.children[E].getTileset().count>0?(this.lastModifiedTilemap=this.children[E],this.lastModifiedTilemap.addRect(P,t,r,s,a,u,l,n,p,o,x,h)):this.lastModifiedTilemap=null,this}get texPerChild(){return this.texturesPerTilemap}};ne.add(C);ne.add(D);ne.add(L);export{se as CompositeTilemap,ce as Constant,y as POINT_STRUCT_SIZE,V as Tilemap,F as TilemapAdaptor,re as TilemapGeometry,C as TilemapPipe,_ as settings};
