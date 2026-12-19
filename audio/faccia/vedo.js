/* =====================================================================================
   GLI OCCHI DELLA WEBCAM, in un worker: MediaPipe (faccia e mani) gira qui, fuori dal filo che disegna.
   Prima il riconoscimento (30-50 ms a fotogramma) bloccava il disegno: Charles andava a scatti e in ritardo.
   Ora la pagina manda un fotogramma (ImageBitmap) quando il worker e' libero e intanto continua a disegnare.
   Worker classico (non module): il caricatore di MediaPipe si carica con importScripts e lascia ModuleFactory globale.
   Messaggi: { tipo: 'via', base, mani }  ->  { tipo: 'pronto', delegato } | { tipo: 'errore', msg }
             { tipo: 'foto', bmp, ts }     ->  { tipo: 'visto', ts, blend, lm, mat, mani, ms }
   ===================================================================================== */
var lm = null, hm = null, conta = 0;

async function via(d) {
  var mp = await import(d.base + 'lib/mediapipe/vision_bundle.mjs');
  var fs = await mp.FilesetResolver.forVisionTasks(d.base + 'lib/mediapipe/wasm');
  var opz = function (del) { return { baseOptions: { modelAssetPath: d.base + 'lib/mediapipe/face_landmarker.task', delegate: del }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true }; };
  var del = 'GPU';
  try { lm = await mp.FaceLandmarker.createFromOptions(fs, opz('GPU')); } catch (e) { del = 'CPU'; lm = await mp.FaceLandmarker.createFromOptions(fs, opz('CPU')); }
  if (d.mani) {
    var opzM = function (dl) { return { baseOptions: { modelAssetPath: d.base + 'lib/mediapipe/hand_landmarker.task', delegate: dl }, runningMode: 'VIDEO', numHands: 2 }; };
    try { hm = await mp.HandLandmarker.createFromOptions(fs, opzM('GPU')); } catch (e) { try { hm = await mp.HandLandmarker.createFromOptions(fs, opzM('CPU')); } catch (e2) { hm = null; } }
  }
  postMessage({ tipo: 'pronto', delegato: del, mani: !!hm });
}

function guarda(d) {
  var t0 = performance.now(), out = { tipo: 'visto', ts: d.ts, blend: null, lm: null, mat: null, mani: null };
  try {
    var r = lm.detectForVideo(d.bmp, d.ts);
    if (r.faceBlendshapes && r.faceBlendshapes.length) out.blend = r.faceBlendshapes[0].categories.map(function (c) { return [c.categoryName, c.score]; });
    if (r.faceLandmarks && r.faceLandmarks.length) { var L = r.faceLandmarks[0], a = new Float32Array(L.length * 3); for (var i = 0; i < L.length; i++) { a[i * 3] = L[i].x; a[i * 3 + 1] = L[i].y; a[i * 3 + 2] = L[i].z; } out.lm = a; }
    if (r.facialTransformationMatrixes && r.facialTransformationMatrixes.length) out.mat = Float32Array.from(r.facialTransformationMatrixes[0].data);
    if (hm) {
      var h = hm.detectForVideo(d.bmp, d.ts + 0.5);
      out.mani = ((h && h.landmarks) || []).map(function (M) { var b = new Float32Array(M.length * 2); for (var j = 0; j < M.length; j++) { b[j * 2] = M[j].x; b[j * 2 + 1] = M[j].y; } return b; });
    }
  } catch (e) { out.errore = String(e && e.message || e); }
  d.bmp.close();
  out.ms = performance.now() - t0; conta++;
  var tr = [out.lm, out.mat].concat(out.mani || []).filter(Boolean).map(function (x) { return x.buffer; });
  postMessage(out, tr);
}

onmessage = function (e) {
  var d = e.data;
  if (d.tipo === 'via') via(d)['catch'](function (er) { postMessage({ tipo: 'errore', msg: String(er && er.message || er) }); });
  else if (d.tipo === 'foto') { if (lm) guarda(d); else d.bmp.close(); }
};
