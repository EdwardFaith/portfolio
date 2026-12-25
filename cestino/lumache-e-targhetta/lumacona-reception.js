function lumacona(seed) {
  const g = new THREE.Group(), r = rng(seed);
  const pelleT = tubercoli(seed, 1024, 384);
  const pelle = new THREE.MeshPhysicalMaterial({ map: pelleT.map, bumpMap: pelleT.bump, bumpScale: 1.6, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.25, sheenColor: new THREE.Color(0xd8ccb0) });
  const pelleScura = pelle.clone(); pelleScura.color = new THREE.Color(0x8a8078);
  const bavaM = new THREE.MeshPhysicalMaterial({ color: 0xdfe8d8, roughness: 0.02, transmission: 0.85, thickness: 0.02, transparent: true, opacity: 0.55, clearcoat: 1 });

  // IL CORPO: dalla coda alla testa, un pezzo solo
  const percorso = new THREE.CatmullRomCurve3([
    [-0.72, 0.06, 0], [-0.45, 0.14, 0], [-0.12, 0.24, 0], [0.25, 0.32, 0], [0.62, 0.4, 0], [0.92, 0.56, 0],
    [1.14, 0.98, 0.0], [1.2, 1.42, 0.03], [1.15, 1.8, 0.06], [1.08, 2.02, 0.07]
  ].map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const raggio = t => {
    let R = t < 0.12 ? 0.05 + t / 0.12 * 0.19 : t < 0.42 ? 0.24 + (t - 0.12) / 0.3 * 0.15 : t < 0.62 ? 0.39 - (t - 0.42) / 0.2 * 0.15 : t < 0.9 ? 0.24 - (t - 0.62) / 0.28 * 0.04 : 0.2 + (t - 0.9) / 0.1 * 0.04;
    if (t > 0.955) R *= Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.955) / 0.045, 2)));   // la punta tonda della testa
    R *= 1 + Math.sin(t * 95) * 0.012;                                                  // le pieghe del collo
    return Math.max(0.004, R);
  };
  const forma = (t, P) => {
    const piede = Math.max(0, Math.min(1, (0.66 - t) / 0.1));        // 1 sul piede, 0 sul collo
    if (P.y < 0) P.y *= 1 - piede * 0.62;                             // la suola piatta
    P.z *= 1 + piede * 0.32;                                          // il piede largo
    if (piede > 0 && P.y < 0.02 && Math.abs(P.z) > 0.2) P.y -= 0.025 * piede;   // il bordo che si spande sul piano
  };
  const corpo = new THREE.Mesh(tuboVivo(percorso, 170, 40, raggio, forma), pelle); g.add(corpo);
  const coda = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), pelle); coda.position.copy(percorso.getPointAt(0)); coda.scale.set(1.2, 0.5, 1.3); g.add(coda);

  // IL MANTELLO: il collare spesso e grinzoso dove il guscio entra nel corpo
  // (una gobba di pelle sotto l'apertura del guscio, non un anello: il guscio ci affonda dentro)
  const mantello = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 18), pelle);
  mantello.position.set(0.12, 0.42, 0.0); mantello.scale.set(1.25, 0.5, 0.95); g.add(mantello);
  const pneumostoma = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), new THREE.MeshStandardMaterial({ color: 0x0a0605, roughness: 0.3 }));
  pneumostoma.visible = false; g.add(pneumostoma);   // il buchino del respiro: si apre e si chiude

  // IL GUSCIO: il guscio classico da lumaca, pulito. Una spirale quasi piatta (la punta sporge appena verso
  // di te), ogni giro tre volte il precedente e appoggiato su quello di dentro, cosi' di lato si legge la
  // spirale intera. Liscio e lucido, color caramello: chiaro sul dorso del giro, scuro dove un giro tocca
  // l'altro, una riga sottile marrone che gira con la spirale; la punta piu' chiara, il labbro color crema.
  const guscio = new THREE.Group(); g.add(guscio);
  {
    const E = 2.9, b = Math.log(E) / (Math.PI * 2), giri = 4.3, Dend = 0.68, Hs = Dend * 0.32;
    const kr = (1 - 1 / E) * Math.hypot(Dend, Hs) / (Dend * (1 + 1 / E)) * 1.03;
    const th1 = -Math.PI / 2, th0 = th1 - giri * Math.PI * 2, nU = 600, nV = 56;
    const pos = [], col = [], idx = [], P = new THREE.Vector3(), Q = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
    const centro = (th, out) => { const e = Math.exp(b * (th - th1)); return out.set(Dend * e * Math.cos(th), Dend * e * Math.sin(th), Hs * (1 - e)); };
    const C = new THREE.Color(), chiaro = new THREE.Color(0xe8b874), caramello = new THREE.Color(0xb87834), scuro = new THREE.Color(0x4a2410), riga = new THREE.Color(0x5a2c12), crema = new THREE.Color(0xf3e6cf), punta = new THREE.Color(0xd8c0a0);
    for (let i = 0; i <= nU; i++) {
      const u = i / nU, th = th0 + u * (th1 - th0), e = Math.exp(b * (th - th1));
      const fine = Math.max(0, (u - 0.985) / 0.015);
      const rt = Dend * e * kr * (1 + fine * fine * 0.1) * (1 + 0.004 * Math.sin(th * 60));
      centro(th, P); centro(th + 0.003, Q); T.subVectors(Q, P).normalize();
      N.set(Math.cos(th), Math.sin(th), 0); B.crossVectors(T, N).normalize(); N.crossVectors(B, T).normalize();
      for (let j = 0; j <= nV; j++) {
        const v = j / nV, ph = v * Math.PI * 2, cp = Math.cos(ph);
        pos.push(P.x + rt * (cp * N.x + Math.sin(ph) * B.x), P.y + rt * (cp * N.y + Math.sin(ph) * B.y), P.z + rt * (cp * N.z + Math.sin(ph) * B.z));
        // fuori (cp = 1) il dorso chiaro, dentro (cp = -1) la sutura scura
        const k = 0.5 + 0.5 * cp;
        C.copy(scuro).lerp(caramello, Math.min(1, k * 1.6)).lerp(chiaro, Math.max(0, (k - 0.55) / 0.45));
        // la riga sottile che gira con la spirale, e una piu' larga e leggera
        const d1 = Math.abs(Math.atan2(Math.sin(ph - 0.75), Math.cos(ph - 0.75))), d2 = Math.abs(Math.atan2(Math.sin(ph + 0.9), Math.cos(ph + 0.9)));
        C.lerp(riga, Math.max(0, 1 - d1 / 0.09) * 0.8 + Math.max(0, 1 - d2 / 0.3) * 0.25);
        C.multiplyScalar(0.97 + 0.03 * Math.sin(th * 60));   // le linee di crescita, appena
        if (u < 0.22) C.lerp(punta, (0.22 - u) / 0.22 * 0.6);
        if (fine > 0) C.lerp(crema, Math.min(1, fine * 1.5));
        col.push(C.r, C.g, C.b);
      }
    }
    for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const a = i * (nV + 1) + j, c = a + nV + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sg.setIndex(idx); sg.computeVertexNormals();
    const guscioM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide });
    guscio.add(new THREE.Mesh(sg, guscioM));
    guscio.userData.bocca = [new THREE.Vector3(0.03, -Dend, 0), Dend * kr];   // dove sta l'apertura, e quanto e' larga
  }
  // appoggiato sul mantello: l'apertura giu' e avanti, dentro il collare; la spira verso il muro
  guscio.rotation.set(-0.08, -0.12, 0.05);   // la punta verso di te e indietro
  // il guscio si mette dove nasce il collo: l'apertura e' li', e il collo e la testa escono DAL guscio
  { guscio.position.set(0, 0, 0); guscio.updateMatrix(); const bl = guscio.userData.bocca[0].clone().applyMatrix4(guscio.matrix), dove = new THREE.Vector3(0.7, 0.36, 0); guscio.position.set(dove.x - bl.x - 0.06, dove.y - bl.y - 0.04, dove.z - bl.z); }   // l'apertura alla base del collo: il resto del corpo sta DENTRO il guscio
  // il mantello chiude l'apertura: il corpo entra nel guscio (un collare di pelle grinzosa, non un tubo vuoto)
  guscio.updateMatrix(); { const [bc, br] = guscio.userData.bocca, w = bc.clone().applyMatrix4(guscio.matrix); mantello.position.copy(w); mantello.scale.set(br * 2.6, br * 2.3, br * 2.4); mantello.userData.base = mantello.scale.clone(); }

  // LA TESTA, in cima al collo
  const fine = percorso.getPointAt(0.93);
  const testa = new THREE.Group(); testa.position.copy(fine); g.add(testa);
  const pelleC = pelle.clone(); pelleC.color = new THREE.Color(0xe8dccc);
  // la bocca: i lobi orali e la fessura, davanti e in basso
  [-1, 1].forEach(k => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), pelleC); l.scale.set(0.8, 0.55, 1); l.position.set(0.2, -0.04, k * 0.06); testa.add(l); });
  const fessura = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.1), new THREE.MeshStandardMaterial({ color: 0x120806, roughness: 0.3 })); fessura.position.set(0.265, -0.06, 0); testa.add(fessura);
  // i tentacoli: lunghi con l'occhio, corti sotto. Fatti lungo +z, cosi' lookAt li punta
  const tentacolo = (L, r0, r1, curva) => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, curva, L * 0.5), new THREE.Vector3(0, curva * 0.6, L)]);
    return new THREE.Mesh(tuboVivo(c, 24, 14, t => r0 + (r1 - r0) * t, null), pelle);
  };
  const antenne = [-1, 1].map(k => {
    const base = new THREE.Group(); base.position.set(0.12, 0.17, k * 0.1); testa.add(base);
    const stelo = new THREE.Group(); base.add(stelo);
    stelo.add(tentacolo(0.62, 0.052, 0.022, 0.05));
    const punta = new THREE.Group(); punta.position.set(0, 0.03, 0.62); stelo.add(punta);
    const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.045, 18, 12), pelle); bulbo.scale.set(1, 1, 1.25); punta.add(bulbo);
    const occhio = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0x050302, roughness: 0.02, clearcoat: 1 })); occhio.position.z = 0.042; punta.add(occhio);
    const lucina = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); lucina.position.set(0.008, 0.01, 0.062); punta.add(lucina);
    return { base, stelo, k, fase: r() * 10, dentro: 0 };
  });
  [-1, 1].forEach(k => { const t = tentacolo(0.16, 0.03, 0.012, -0.03); t.position.set(0.2, 0.0, k * 0.11); t.rotation.y = Math.PI / 2 - k * 0.5; t.rotation.x = 0.45; testa.add(t); });

  // la bava: un filo che cola dalla bocca giu' fino al bancone, e la pozza
  const filoC = new THREE.CatmullRomCurve3([new THREE.Vector3(0.27, -0.07, 0.02), new THREE.Vector3(0.31, -0.2, 0.03), new THREE.Vector3(0.33, -0.34, 0.02), new THREE.Vector3(0.335, -0.42, 0.0)]);
  const bava = new THREE.Mesh(tuboVivo(filoC, 30, 8, t => 0.012 - 0.008 * Math.sin(t * Math.PI) + (t > 0.9 ? (t - 0.9) * 0.12 : 0), null), bavaM); testa.add(bava);
  const goccia = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), bavaM); goccia.scale.y = 1.6; testa.add(goccia);
  shade(g);
  bava.castShadow = false;
  return { g, corpo, testa, antenne, guscio, mantello, pneumostoma, bava, goccia, filoC, fase: r() * 10, bavaM };
