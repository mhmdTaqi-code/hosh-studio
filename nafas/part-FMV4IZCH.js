import{d as _}from"./part-TXYKQAG5.js";import{e as S,f as k}from"./part-LD56FPRH.js";import*as F from"three";var N=new WeakMap;function H(a,n){if(!N.has(a)){let o=new F.MeshStandardMaterial({roughness:.5,metalness:.05}),y=_(a,o,x=>B(x,n));N.set(a,{plain:o,field:y})}return N.get(a)}function B(a,n){a.uniforms.grain={value:n},a.vertexShader=`
   attribute float finishCode;
   varying vec3 survey;
   varying vec3 faceCoord;
   varying vec2 part;
   varying vec3 partNormal;
 `+a.vertexShader.replace("#include <begin_vertex>",`
   #include <begin_vertex>
   survey=(instanceMatrix*vec4(position,1.)).xyz;
   part=vec2(finishCode,fract(dot(instanceMatrix[3].xy,vec2(.57,1.41))));
   partNormal=abs(normal);
   vec3 len=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   faceCoord=finishCode>4.5?position:position*len;
 `),a.fragmentShader=`
   uniform sampler2D grain;
   varying vec3 survey;
   varying vec3 faceCoord;
   varying vec2 part;
   varying vec3 partNormal;
 `+a.fragmentShader.replace("#include <color_fragment>",`
   #include <color_fragment>
   vec3 t=faceCoord; vec3 N=partNormal;
   if(part.x>.5&&part.x<3.5){
     vec2 g=part.x<1.5?vec2(t.y+t.z,t.x+N.x*t.z):
       (part.x<2.5?vec2(t.x+t.z,t.y+N.y*t.x):vec2(t.x+t.y,t.z+N.z*t.y));
     float v=texture2D(grain,g*vec2(1.35,.624)+vec2(part.y,.37*part.y)).r;
     diffuseColor.rgb*=clamp(.986+3.9*(v-.565)+.058*(part.y-.5),.65,1.32);
   }else if(part.x>3.5&&part.x<4.5){
     vec2 st=N.z>.62?t.xy:(N.x>.62?t.yz:t.xz);
     float att=1.-smoothstep(.15,.83,length(fwidth(st*200.)));
     vec2 weave=sin(st*1256.6);
     diffuseColor.rgb*=.993+att*(weave.x*.066+weave.y*.045);
   }else if(part.x>4.5&&part.x<5.5){
     // Thin board caps, gilt tooling on the spine and a cut paper edge.
     vec2 aa=max(fwidth(t.xz),vec2(.0001));
     float cap=1.-smoothstep(.434-aa.y,.434+aa.y,abs(t.z));
     float middle=1.-smoothstep(.397-aa.x,.397+aa.x,abs(t.x));
     float pages=cap*middle*(1.-step(.5,N.y));
     float bar=abs(abs(t.z-.104+(part.y-.5)*.213)-.080);
     float gilt=(1.-smoothstep(.014-aa.y*.54,.014+aa.y*.54,bar))*middle*step(.57,N.y);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.67,.48),pages*.86+gilt*.56*(1.-smoothstep(.04,.19,aa.y)));
     diffuseColor.rgb*=.87+.13*middle;
   }else if(part.x>6.5&&part.x<7.5){
     float glaze=abs(abs(t.z-.089)-.108);
     float aa=max(.001,fwidth(t.z));
     float stripe=(1.-smoothstep(.016-aa,.016+aa,glaze))*(1.-smoothstep(.02,.12,aa));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.6,.24),stripe*.7);
     diffuseColor.rgb*=.78+.28*smoothstep(-.4,.35,t.z);
   }else if(part.x>7.5&&part.x<8.5){
     // A muted screen with a cyan horizon and reflected upper light.
     vec3 shade=mix(vec3(.016,.056,.086),vec3(.158,.312,.336),smoothstep(-.49,.47,t.z+.34*t.x));
     shade+=vec3(.088,.092,.08)*smoothstep(.30,.354,t.z-.4*t.x);
     diffuseColor.rgb=shade;
   }else if(part.x>8.5&&N.z>.61){
     vec2 key=t.xy*vec2(17.,5.);
     vec2 aa=fwidth(key);
     vec2 cap=1.-smoothstep(vec2(.385)-aa*.4,vec2(.45)+aa*.4,abs(fract(key+.5)-.5));
     diffuseColor.rgb*=.51+.76*cap.x*cap.y*(1.-smoothstep(.45,1.17,aa.x));
   }
 `).replace("#include <roughnessmap_fragment>",`
   #include <roughnessmap_fragment>
   roughnessFactor=part.x>8.5?.63:part.x>7.5?.19:part.x>5.5?.32:(part.x>3.5?.86:.51);
 `).replace("#include <metalnessmap_fragment>",`
   #include <metalnessmap_fragment>
   if(part.x>5.5&&part.x<6.5)metalnessFactor=.62;
 `)}var l=-.10036,T=Math.cos(l),A=Math.sin(l),e=(a,n)=>[-190.713+T*a-A*n,-66.604+A*a+T*n],D=[[.23,.26],[.23,9.4],[.23,18.55],[10.14,.26],[10.14,18.55]].map(a=>e(...a));function K(a){for(let[n,o]of D)a(n,o,3.76,.48,.48,7.54,l)}function O(a){let n=k(a);n.name="Al Nahr \xB7 court and arcade frames";let{box:o,finish:y}=S(n),x=14931903,L=15787729,b=13086343,g=8868658,C=6570542,E=12687451;function r(t,c,f=!1){let h=c[0]-t[0],i=c[1]-t[1],s=(t[0]+c[0])/2,p=(t[1]+c[1])/2,d=Math.hypot(h,i),m=Math.atan2(i,h);f?(o(s,p,7.693,d+.23,.264,.324,x,m),o(s,p,7.504,d+.17,.196,.062,g,m)):o(s,p,7.741,d+.065,.18,.226,b,m)}function u([t,c],f,h,i){let s=(d,m,z,q)=>o(t,c,(d+m)*.5,z,z,m-d,q,h),p=f<0?.32:.16;s(f-.025,f+p,i+.18,x),s(f+p,f+p+.065,i+.135,b),s(f+p+.065,f+p+.111,i+.042,C),s(f+p+.111,7.23,i,g),s(7.23,7.276,i+.047,E),s(7.276,7.356,i+.083,C),s(7.356,7.429,i+.156,g),s(7.429,7.55,i+.244,L)}for(let t of D)u(t,-.03,l,.3);for(let t of[.23,10.14])r(e(t,.26),e(t,18.55),!0);for(let t of[.26,6.49])r(e(.23,t),e(22.09,t),!0);r(e(.23,18.55),e(10.14,18.55),!0),r(e(22.09,.26),e(22.09,6.49),!0),r(e(5.1,.26),e(5.1,13.2)),r(e(.23,13.2),e(10.14,13.2)),r(e(15.54,.26),e(15.54,6.49));for(let t of[2.19,5.25])r(e(21.94,t),e(22.84,t)),o(...e(22.5,t),7.57,.98,.24,.14,x,l),o(...e(22.64,t),7.415,.43,.25,.18,b,l);o(-179.23,-61.86,7.19,.227,.227,.42,g,-.127),o(...e(10.56,5.87),7.452,1.19,.33,.145,x,l),o(...e(10.14,5.87),7.54,.406,.406,.114,C,l);let w=[[-135.91,-28.52],[-136.975,-24.695],[-138.207,-20.287],[-139.443,-15.882],[-140.658,-11.488],[-141.877,-7.098],[-143.11,-2.69]];for(let[t,c]of w)u([t,c],3.5,.271,.215),o(t-.146,c-.04,7.551,.747,.384,.12,x,.271);let W=t=>[-136.037-.26487*(t+28.963),t],v=t=>[-149.13+.0885*(t+24.06),t],j=[-24.06,-19.56,-12.42,-6.14];for(let t of j)u(v(t),4.1,-.088,.203);let M=[-158.071,-28.4];u(M,4.5,-.1,.2),r([-136.26,-28.52],[-143.767,-.19],!0),r(M,w[0],!0),r(v(-28.45),v(-1.56),!0),r([-157.87,-28.4],[-157.444,-24.061],!0),r([-157.635,-24.061],v(-24.06));for(let[t,c]of[[-24.06,-24.31],[-19.56,-19.95],[-15.12,-15.52],[-10.68,-10.96],[-6.14,-6.39]])r(v(t),W(c));r([-147.025,-.05],[-143.69,-.19]),y()}export{H as a,K as b,O as c};
