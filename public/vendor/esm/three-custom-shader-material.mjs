import{jsx as B}from"react/jsx-runtime";import*as M from"react";import*as T from"three";var H=`
    
#ifdef IS_VERTEX
    vec3 csm_Position;
    vec4 csm_PositionRaw;
    vec3 csm_Normal;

    // csm_PointSize
    #ifdef IS_POINTSMATERIAL
        float csm_PointSize;
    #endif
#else
    vec4 csm_DiffuseColor;
    vec4 csm_FragColor;
    float csm_UnlitFac;

    // csm_Emissive, csm_Roughness, csm_Metalness
    #if defined IS_MESHSTANDARDMATERIAL || defined IS_MESHPHYSICALMATERIAL
        vec3 csm_Emissive;
        float csm_Roughness;
        float csm_Metalness;
        float csm_Iridescence;
        
        #if defined IS_MESHPHYSICALMATERIAL
            float csm_Clearcoat;
            float csm_ClearcoatRoughness;
            vec3 csm_ClearcoatNormal;
            float csm_Transmission;
            float csm_Thickness;
        #endif
    #endif

    // csm_AO
    #if defined IS_MESHSTANDARDMATERIAL || defined IS_MESHPHYSICALMATERIAL || defined IS_MESHBASICMATERIAL || defined IS_MESHLAMBERTMATERIAL || defined IS_MESHPHONGMATERIAL || defined IS_MESHTOONMATERIAL
        float csm_AO;
    #endif

    // csm_FragNormal
    #if defined IS_MESHLAMBERTMATERIAL || defined IS_MESHMATCAPMATERIAL || defined IS_MESHNORMALMATERIAL || defined IS_MESHPHONGMATERIAL || defined IS_MESHPHYSICALMATERIAL || defined IS_MESHSTANDARDMATERIAL || defined IS_MESHTOONMATERIAL || defined IS_SHADOWMATERIAL 
        vec3 csm_FragNormal;
    #endif

    float csm_DepthAlpha;
#endif
`,y=`

#ifdef IS_VERTEX
    // csm_Position & csm_PositionRaw
    #ifdef IS_UNKNOWN
        csm_Position = vec3(0.0);
        csm_PositionRaw = vec4(0.0);
        csm_Normal = vec3(0.0);
    #else
        csm_Position = position;
        csm_PositionRaw = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        csm_Normal = normal;
    #endif

    // csm_PointSize
    #ifdef IS_POINTSMATERIAL
        csm_PointSize = size;
    #endif
#else
    csm_UnlitFac = 0.0;

    // csm_DiffuseColor & csm_FragColor
    #if defined IS_UNKNOWN || defined IS_SHADERMATERIAL || defined IS_MESHDEPTHMATERIAL || defined IS_MESHDISTANCEMATERIAL || defined IS_MESHNORMALMATERIAL || defined IS_SHADOWMATERIAL
        csm_DiffuseColor = vec4(1.0, 0.0, 1.0, 1.0);
        csm_FragColor = vec4(1.0, 0.0, 1.0, 1.0);
    #else
        #ifdef USE_MAP
            vec4 _csm_sampledDiffuseColor = texture2D(map, vMapUv);

            #ifdef DECODE_VIDEO_TEXTURE
            // inline sRGB decode (TODO: Remove this code when https://crbug.com/1256340 is solved)
            _csm_sampledDiffuseColor = vec4(mix(pow(_csm_sampledDiffuseColor.rgb * 0.9478672986 + vec3(0.0521327014), vec3(2.4)), _csm_sampledDiffuseColor.rgb * 0.0773993808, vec3(lessThanEqual(_csm_sampledDiffuseColor.rgb, vec3(0.04045)))), _csm_sampledDiffuseColor.w);
            #endif

            csm_DiffuseColor = vec4(diffuse, opacity) * _csm_sampledDiffuseColor;
            csm_FragColor = vec4(diffuse, opacity) * _csm_sampledDiffuseColor;
        #else
            csm_DiffuseColor = vec4(diffuse, opacity);
            csm_FragColor = vec4(diffuse, opacity);
        #endif
    #endif

    // csm_Emissive, csm_Roughness, csm_Metalness
    #if defined IS_MESHSTANDARDMATERIAL || defined IS_MESHPHYSICALMATERIAL
        csm_Emissive = emissive;
        csm_Roughness = roughness;
        csm_Metalness = metalness;

        #ifdef USE_IRIDESCENCE
            csm_Iridescence = iridescence;
        #else
            csm_Iridescence = 0.0;
        #endif

        #if defined IS_MESHPHYSICALMATERIAL
            #ifdef USE_CLEARCOAT
                csm_Clearcoat = clearcoat;
                csm_ClearcoatRoughness = clearcoatRoughness;
            #else
                csm_Clearcoat = 0.0;
                csm_ClearcoatRoughness = 0.0;
            #endif

            #ifdef USE_TRANSMISSION
                csm_Transmission = transmission;
                csm_Thickness = thickness;
            #else
                csm_Transmission = 0.0;
                csm_Thickness = 0.0;
            #endif
        #endif
    #endif

    // csm_AO
    #if defined IS_MESHSTANDARDMATERIAL || defined IS_MESHPHYSICALMATERIAL || defined IS_MESHBASICMATERIAL || defined IS_MESHLAMBERTMATERIAL || defined IS_MESHPHONGMATERIAL || defined IS_MESHTOONMATERIAL
        csm_AO = 0.0;
    #endif

    #if defined IS_MESHLAMBERTMATERIAL || defined IS_MESHMATCAPMATERIAL || defined IS_MESHNORMALMATERIAL || defined IS_MESHPHONGMATERIAL || defined IS_MESHPHYSICALMATERIAL || defined IS_MESHSTANDARDMATERIAL || defined IS_MESHTOONMATERIAL || defined IS_SHADOWMATERIAL 
        #ifdef FLAT_SHADED
            vec3 fdx = dFdx( vViewPosition );
            vec3 fdy = dFdy( vViewPosition );
            csm_FragNormal = normalize( cross( fdx, fdy ) );
        #else
            csm_FragNormal = normalize(vNormal);
            #ifdef DOUBLE_SIDED
                csm_FragNormal *= gl_FrontFacing ? 1.0 : - 1.0;
            #endif
        #endif
    #endif

    csm_DepthAlpha = 1.0;
#endif
`,O=`
    varying mat4 csm_internal_vModelViewMatrix;
`,x=`
    csm_internal_vModelViewMatrix = modelViewMatrix;
`,F=`
    varying mat4 csm_internal_vModelViewMatrix;
`,b=`
    
`,e={diffuse:"csm_DiffuseColor",roughness:"csm_Roughness",metalness:"csm_Metalness",emissive:"csm_Emissive",ao:"csm_AO",fragNormal:"csm_FragNormal",clearcoat:"csm_Clearcoat",clearcoatRoughness:"csm_ClearcoatRoughness",clearcoatNormal:"csm_ClearcoatNormal",transmission:"csm_Transmission",thickness:"csm_Thickness",iridescence:"csm_Iridescence",pointSize:"csm_PointSize",fragColor:"csm_FragColor",depthAlpha:"csm_DepthAlpha",unlitFac:"csm_UnlitFac",position:"csm_Position",positionRaw:"csm_PositionRaw",normal:"csm_Normal"},w={[`${e.position}`]:"*",[`${e.positionRaw}`]:"*",[`${e.normal}`]:"*",[`${e.depthAlpha}`]:"*",[`${e.pointSize}`]:["PointsMaterial"],[`${e.diffuse}`]:"*",[`${e.fragColor}`]:"*",[`${e.fragNormal}`]:"*",[`${e.unlitFac}`]:"*",[`${e.emissive}`]:["MeshStandardMaterial","MeshPhysicalMaterial"],[`${e.roughness}`]:["MeshStandardMaterial","MeshPhysicalMaterial"],[`${e.metalness}`]:["MeshStandardMaterial","MeshPhysicalMaterial"],[`${e.iridescence}`]:["MeshStandardMaterial","MeshPhysicalMaterial"],[`${e.ao}`]:["MeshStandardMaterial","MeshPhysicalMaterial","MeshBasicMaterial","MeshLambertMaterial","MeshPhongMaterial","MeshToonMaterial"],[`${e.clearcoat}`]:["MeshPhysicalMaterial"],[`${e.clearcoatRoughness}`]:["MeshPhysicalMaterial"],[`${e.clearcoatNormal}`]:["MeshPhysicalMaterial"],[`${e.transmission}`]:["MeshPhysicalMaterial"],[`${e.thickness}`]:["MeshPhysicalMaterial"]},k={"*":{"#include <lights_physical_fragment>":T.ShaderChunk.lights_physical_fragment,"#include <transmission_fragment>":T.ShaderChunk.transmission_fragment},[`${e.normal}`]:{"#include <beginnormal_vertex>":`
    vec3 objectNormal = ${e.normal};
    #ifdef USE_TANGENT
	    vec3 objectTangent = vec3( tangent.xyz );
    #endif
    `},[`${e.position}`]:{"#include <begin_vertex>":`
    vec3 transformed = ${e.position};
  `},[`${e.positionRaw}`]:{"#include <project_vertex>":`
    #include <project_vertex>
    gl_Position = ${e.positionRaw};
  `},[`${e.pointSize}`]:{"gl_PointSize = size;":`
    gl_PointSize = ${e.pointSize};
    `},[`${e.diffuse}`]:{"#include <color_fragment>":`
    #include <color_fragment>
    diffuseColor = ${e.diffuse};
  `},[`${e.fragColor}`]:{"#include <opaque_fragment>":`
    #include <opaque_fragment>
    gl_FragColor = mix(gl_FragColor, ${e.fragColor}, ${e.unlitFac});
  `},[`${e.emissive}`]:{"vec3 totalEmissiveRadiance = emissive;":`
    vec3 totalEmissiveRadiance = ${e.emissive};
    `},[`${e.roughness}`]:{"#include <roughnessmap_fragment>":`
    #include <roughnessmap_fragment>
    roughnessFactor = ${e.roughness};
    `},[`${e.metalness}`]:{"#include <metalnessmap_fragment>":`
    #include <metalnessmap_fragment>
    metalnessFactor = ${e.metalness};
    `},[`${e.ao}`]:{"#include <aomap_fragment>":`
    #include <aomap_fragment>
    reflectedLight.indirectDiffuse *= 1. - ${e.ao};
    `},[`${e.fragNormal}`]:{"#include <normal_fragment_maps>":`
      #include <normal_fragment_maps>
      normal = ${e.fragNormal};
    `},[`${e.depthAlpha}`]:{"gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );":`
      gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity * 1.0 - ${e.depthAlpha} );
    `,"gl_FragColor = packDepthToRGBA( fragCoordZ );":`
      if(${e.depthAlpha} < 1.0) discard;
      gl_FragColor = packDepthToRGBA( dist );
    `,"gl_FragColor = packDepthToRGBA( dist );":`
      if(${e.depthAlpha} < 1.0) discard;
      gl_FragColor = packDepthToRGBA( dist );
    `},[`${e.clearcoat}`]:{"material.clearcoat = clearcoat;":`material.clearcoat = ${e.clearcoat};`},[`${e.clearcoatRoughness}`]:{"material.clearcoatRoughness = clearcoatRoughness;":`material.clearcoatRoughness = ${e.clearcoatRoughness};`},[`${e.clearcoatNormal}`]:{"#include <clearcoat_normal_fragment_begin>":`
      vec3 csm_coat_internal_orthogonal = csm_ClearcoatNormal - (dot(csm_ClearcoatNormal, nonPerturbedNormal) * nonPerturbedNormal);
      vec3 csm_coat_internal_projectedbump = mat3(csm_internal_vModelViewMatrix) * csm_coat_internal_orthogonal;
      vec3 clearcoatNormal = normalize(nonPerturbedNormal - csm_coat_internal_projectedbump);
    `},[`${e.transmission}`]:{"material.transmission = transmission;":`
      material.transmission = ${e.transmission};
    `},[`${e.thickness}`]:{"material.thickness = thickness;":`
      material.thickness = ${e.thickness};
    `},[`${e.iridescence}`]:{"material.iridescence = iridescence;":`
      material.iridescence = ${e.iridescence};
    `}},z={clearcoat:[e.clearcoat,e.clearcoatNormal,e.clearcoatRoughness],transmission:[e.transmission],iridescence:[e.iridescence]};function U(d){let r=0;for(let n=0;n<d.length;n++)r=d.charCodeAt(n)+(r<<6)+(r<<16)-r;let c=r>>>0;return String(c)}function j(d){try{new d}catch(r){if(r.message.indexOf("is not a constructor")>=0)return!1}return!0}function D(d){return d.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g,"")}var $=class extends T.Material{constructor({baseMaterial:r,vertexShader:c,fragmentShader:n,uniforms:S,patchMap:u,cacheKey:f,...l}){if(!r)throw new Error("CustomShaderMaterial: baseMaterial is required.");let s;if(j(r)){let a=Object.keys(l).length===0;s=new r(a?void 0:l)}else s=r,Object.assign(s,l);if(["ShaderMaterial","RawShaderMaterial"].includes(s.type))throw new Error(`CustomShaderMaterial does not support ${s.type} as a base material.`);super(),this.uniforms={},this.vertexShader="",this.fragmentShader="";let i=s;i.name=`CustomShaderMaterial<${s.name||s.type}>`,i.update=this.update,i.__csm={prevOnBeforeCompile:s.onBeforeCompile,baseMaterial:s,vertexShader:c,fragmentShader:n,uniforms:S,patchMap:u,cacheKey:f};let C={...i.uniforms||{},...S||{}};i.uniforms=this.uniforms=C,i.vertexShader=this.vertexShader=c||"",i.fragmentShader=this.fragmentShader=n||"",i.update({fragmentShader:i.fragmentShader,vertexShader:i.vertexShader,uniforms:i.uniforms,patchMap:u,cacheKey:f}),Object.assign(this,i);let I=Object.getOwnPropertyDescriptors(Object.getPrototypeOf(i));for(let a in I){let t=I[a];(t.get||t.set)&&Object.defineProperty(this,a,t)}return Object.defineProperty(this,"type",{get(){return s.type},set(a){s.type=a}}),this}update({fragmentShader:r,vertexShader:c,uniforms:n,cacheKey:S,patchMap:u}){let f=D(c||""),l=D(r||""),s=this;n&&(s.uniforms=n),c&&(s.vertexShader=c),r&&(s.fragmentShader=r),Object.entries(z).forEach(([a,t])=>{for(let g in t){let o=t[g];(l&&l.includes(o)||f&&f.includes(o))&&(s[a]||(s[a]=1))}});let i=s.__csm.prevOnBeforeCompile,C=(a,t,g)=>{let o,p="";if(t){let m=t.search(/void\s+main\s*\(\s*\)\s*{/);if(m!==-1){p=t.slice(0,m);let A=0,_=-1;for(let h=m;h<t.length;h++)if(t[h]==="{"&&A++,t[h]==="}"&&(A--,A===0)){_=h;break}if(_!==-1){let h=t.slice(m,_+1);o=h.slice(h.indexOf("{")+1,-1)}}else p=t}if(g&&t&&t.includes(e.fragColor)&&o&&(o=`csm_UnlitFac = 1.0;
`+o),a.includes("//~CSM_DEFAULTS")){a=a.replace("void main() {",`
          // THREE-CustomShaderMaterial by Faraz Shaikh: https://github.com/FarazzShaikh/THREE-CustomShaderMaterial
  
          ${p}
          
          void main() {
          `);let m=a.lastIndexOf("//~CSM_MAIN_END");if(m!==-1){let A=`
            ${o?`${o}`:""}
            //~CSM_MAIN_END
          `;a=a.slice(0,m)+A+a.slice(m)}}else{let m=/void\s*main\s*\(\s*\)\s*{/gm;a=a.replace(m,`
          // THREE-CustomShaderMaterial by Faraz Shaikh: https://github.com/FarazzShaikh/THREE-CustomShaderMaterial
  
          //~CSM_DEFAULTS
          ${g?F:O}
          ${H}
  
          ${p}
          
          void main() {
            {
              ${y}
            }
            ${g?b:x}

            ${o?`${o}`:""}
            //~CSM_MAIN_END
          `)}return a};s.onBeforeCompile=(a,t)=>{i?.(a,t);let g=u||{},o=s.type,p=o?`#define IS_${o.toUpperCase()};
`:`#define IS_UNKNOWN;
`;a.vertexShader=p+`#define IS_VERTEX
`+a.vertexShader,a.fragmentShader=p+`#define IS_FRAGMENT
`+a.fragmentShader;let m=A=>{for(let _ in A){let h=_==="*"||f&&f.includes(_);if(_==="*"||l&&l.includes(_)||h){let v=w[_];if(v&&v!=="*"&&(Array.isArray(v)?!v.includes(o):v!==o)){console.error(`CustomShaderMaterial: ${_} is not available in ${o}. Shader cannot compile.`);return}let N=A[_];for(let R in N){let E=N[R];if(typeof E=="object"){let L=E.type,P=E.value;L==="fs"?a.fragmentShader=a.fragmentShader.replace(R,P):L==="vs"&&(a.vertexShader=a.vertexShader.replace(R,P))}else E&&(a.vertexShader=a.vertexShader.replace(R,E),a.fragmentShader=a.fragmentShader.replace(R,E))}}}};m(k),m(g),a.vertexShader=C(a.vertexShader,f,!1),a.fragmentShader=C(a.fragmentShader,l,!0),n&&(a.uniforms={...a.uniforms,...s.uniforms}),s.uniforms=a.uniforms};let I=s.customProgramCacheKey;s.customProgramCacheKey=()=>(S?.()||U((f||"")+(l||"")))+I?.call(s),s.needsUpdate=!0}clone(){let r=this;return new r.constructor({baseMaterial:r.__csm.baseMaterial.clone(),vertexShader:r.__csm.vertexShader,fragmentShader:r.__csm.fragmentShader,uniforms:r.__csm.uniforms,patchMap:r.__csm.patchMap,cacheKey:r.__csm.cacheKey})}};function K(d,r){let c=M.useRef(!1);M.useEffect(()=>{if(c.current)return d();c.current=!0},r)}function V({baseMaterial:d,vertexShader:r,fragmentShader:c,uniforms:n,cacheKey:S,patchMap:u,attach:f,...l},s){let i=M.useMemo(()=>new $({baseMaterial:d,vertexShader:r,fragmentShader:c,uniforms:n,cacheKey:S,patchMap:u,...l}),[d]);return K(()=>{i.dispose(),i.update({vertexShader:r,fragmentShader:c,uniforms:n,patchMap:u,cacheKey:S})},[r,c,n,u,S]),M.useEffect(()=>()=>i.dispose(),[i]),B("primitive",{ref:s,attach:f??"material",object:i,...l})}var G=M.forwardRef(V);export{G as default};
