/* la scala che girava attorno alla buca e saliva (era in kaoss3d/piazza/buca.js): tolta, ci si passava attraverso */
  /* ---------------- la scala che non tocca niente: gira attorno alla buca e sale ---------------- */
  {
    const N = 44, G = new T.InstancedBufferGeometry(), B = new T.BoxGeometry(1, 1, 1); G.setIndex(B.index); G.setAttribute('position', B.attributes.position); G.setAttribute('normal', B.attributes.normal); const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { a[i * 4] = i / (N - 1); a[i * 4 + 1] = i; a[i * 4 + 2] = (i * .61803) % 1; a[i * 4 + 3] = (i * .37 + .2) % 1; } G.setAttribute('aS', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = N;
    const m = new T.Mesh(G, L.mat('scala', /* glsl */`attribute vec4 aS; uniform float uT; varying vec3 vP,vN,vL; varying float vS;
      void main(){float t=aS.x,an=2.35+t*7.4,ra=mix(7.9,4.3,t*t*.6+t*.4),y=1.15+t*8.4+.16*sin(uT*.55+aS.y*.45)*(.3+t);float st=smoothstep(.42,1.,t);
        vec3 d=mix(vec3(2.10,.20,.92),vec3(1.05,.17,.62),t)*(aS.y>41.5?.6:1.);vec3 p=position*d,n=normal;
        // in alto i gradini si staccano: si inclinano e scappano
        float a=st*(aS.z-.5)*1.5+st*.25*sin(uT*.3+aS.y),b=st*(aS.w-.5)*1.3+st*.2*sin(uT*.23+aS.y*2.);mat2 A=mat2(cos(a),sin(a),-sin(a),cos(a)),C=mat2(cos(b),sin(b),-sin(b),cos(b));p.xy=A*p.xy;n.xy=A*n.xy;p.yz=C*p.yz;n.yz=C*n.yz;
        ra+=st*(aS.w-.5)*1.8;y+=st*(aS.z-.3)*1.6;vec2 e=vec2(cos(an),sin(an)),f=vec2(-e.y,e.x);vP=vec3(${X.toFixed(1)}+e.x*(ra+p.x)+f.x*p.z,y+p.y,${Z.toFixed(1)}+e.y*(ra+p.x)+f.y*p.z);vN=vec3(e.x*n.x+f.x*n.z,n.y,e.y*n.x+f.y*n.z);vL=position*d+aS.y*3.1;vS=aS.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`
      varying vec3 vP,vN,vL; varying float vS;
      void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);float g=texture2D(uGrana,vL.xz*.33+vL.y).r,g2=texture2D(uGrana,vL.xz*1.3+vL.y*2.).g;vec3 al=vec3(.150,.140,.130)*(.45+.45*vS)*(.35+1.1*g*g2*2.);
        vec3 lz=neon(vec3(vP.x,max(1.,vP.y*.6),vP.z),n)*.85+cielo(n)*2.6+vec3(1.10,.19,.07)*max(0.,-n.y)*exp(-vP.y*.13)*1.1;vec3 c=al*lz*1.9;c+=vec3(.05,.12,.125)*pw(1.-abs(dot(V,n)),3.)*(.5+g);gl_FragColor=vec4(aria(c,vP),1.);}`)); m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => { }; m.layers.enable(1); g.add(m); B.dispose();
  }

