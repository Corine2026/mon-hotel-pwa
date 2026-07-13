/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║   HÔTEL MAMFOUO GLOIRE — COMPOSANT : ScanCNI                    ║
 * ║   Scan OCR via WEBCAM PC ou import fichier                      ║
 * ║   → Tesseract.js → Extraction → Auto-remplissage formulaire     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 *  Dépendances : npm install tesseract.js
 *
 *  Usage :
 *    import ScanCNI from './ScanCNI';
 *    <ScanCNI
 *      onScanSuccess={(data) => setForm(f => ({ ...f, ...data }))}
 *      onClose={() => setShowScan(false)}
 *      typeDocument="CNI"
 *    />
 */

import { useState, useRef, useCallback, useEffect } from "react";

/* ─────────────────────────────────────────────────────────────────────────────
   CONFIG
───────────────────────────────────────────────────────────────────────────── */
const API_BASE_URL = `http://${typeof window !== "undefined"
  ? window.location.hostname : "localhost"}:5125/api`;

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
};

/* ─────────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS
───────────────────────────────────────────────────────────────────────────── */
const C = {
  bdark : "#060e2b",
  bmid  : "#1e5fc8",
  cyan  : "#00b4ff",
  orange: "#f5a623",
  green : "#00c97a",
  red   : "#e74c3c",
  violet: "#a78bfa",
  w90   : "rgba(255,255,255,.9)",
  w60   : "rgba(255,255,255,.6)",
  w30   : "rgba(255,255,255,.25)",
  w10   : "rgba(255,255,255,.10)",
  w05   : "rgba(255,255,255,.05)",
};

/* ─────────────────────────────────────────────────────────────────────────────
   MODES DE L'INTERFACE
   idle       → choix entre webcam / fichier
   webcam     → flux vidéo en direct via getUserMedia()
   preview    → image capturée, prête à scanner
   processing → OCR Tesseract.js en cours
   success    → données extraites, affichage résultat
   error      → échec scan
───────────────────────────────────────────────────────────────────────────── */

/* ─────────────────────────────────────────────────────────────────────────────
   OCR PARSER — extrait les champs depuis le texte brut Tesseract
   Optimisé pour CNI camerounaise + passeports francophones
───────────────────────────────────────────────────────────────────────────── */
function parseOCRText(rawText) {
  if (!rawText) return {};
  const lines = rawText.split("\n").map(l => l.trim()).filter(Boolean);
  const text  = rawText.toUpperCase();
  const res   = {};

  // ── Numéro CNI ──
  const numPatterns = [
    /\b(\d{1,2}\s?\d{2}\s?\d{2,4}\s?\d{3,6})\b/,
    /\b([A-Z]{1,2}\d{6,9})\b/,
    /(?:N[°o]?\s*|NUM[ÉE]RO\s*)([A-Z0-9\s-]{6,20})/i,
  ];
  for (const p of numPatterns) {
    const m = rawText.match(p);
    if (m) { res.numero = m[1].replace(/\s+/g,"").trim(); break; }
  }

  // ── Nom ──
  const nomMatch = text.match(/NOM\s*:?\s*([A-ZÀ-Ü\s-]{2,30})/);
  if (nomMatch) res.nom = nomMatch[1].trim().split(/\s+/)[0];

  // ── Prénom ──
  const prenomMatch = text.match(/PR[ÉE]NOM\s*:?\s*([A-ZÀ-Ü\s-]{2,40})/);
  if (prenomMatch) res.prenom = prenomMatch[1].trim().split(/\s{2,}/)[0].trim();

  // Fallback noms par lignes
  if (!res.nom || !res.prenom) {
    const nameLines = lines.filter(l =>
      l.length > 3 && l.length < 40 &&
      /^[A-ZÀ-Üa-zà-ü\s-]+$/.test(l) &&
      !/(REPUBLIQUE|CAMEROUN|CARTE|NATIONAL|IDENTITE|DATE|SEXE|NUM|BIRTH)/i.test(l)
    );
    if (nameLines.length >= 2) {
      if (!res.nom)    res.nom    = nameLines[0];
      if (!res.prenom) res.prenom = nameLines[1];
    }
  }

  // ── Date de naissance ──
  const datePatterns = [
    /(?:N[ÉE]E?\s*LE|DATE\s*DE\s*NAISSANCE\s*:?)\s*(\d{2}[\/\-\.]\d{2}[\/\-\.]\d{4})/i,
    /\b(\d{2}[\/\-\.]\d{2}[\/\-\.]\d{4})\b/,
    /\b(\d{4}[\/\-\.]\d{2}[\/\-\.]\d{2})\b/,
  ];
  for (const p of datePatterns) {
    const m = rawText.match(p);
    if (m) {
      const parts = m[1].split(/[\/\-\.]/);
      const d = parseInt(parts[0]) > 1900
        ? new Date(`${parts[0]}-${parts[1].padStart(2,"0")}-${parts[2].padStart(2,"0")}`)
        : new Date(`${parts[2]}-${parts[1].padStart(2,"0")}-${parts[0].padStart(2,"0")}`);
      if (!isNaN(d)) { res.dateNaissance = d.toISOString().split("T")[0]; break; }
    }
  }

  // ── Sexe ──
  if (/\bSEXE\s*:?\s*M\b/.test(text) || /\bMASCULIN\b/.test(text)) res.sexe = "Homme";
  else if (/\bSEXE\s*:?\s*F\b/.test(text) || /\bFEMININ\b/.test(text)) res.sexe = "Femme";

  // ── Nationalité ──
  if (/CAMEROUN/i.test(text)) res.nationalite = "Camerounaise";
  else {
    const natM = text.match(/NATIONALIT[ÉE]\s*:?\s*([A-ZÀ-Ü]{4,30})/);
    if (natM) res.nationalite = natM[1].trim();
  }

  return res;
}

/* ─────────────────────────────────────────────────────────────────────────────
   CSS INJECTÉ
───────────────────────────────────────────────────────────────────────────── */
const CSS = `
  @keyframes scanbar {
    0% { top: 0% }
    50% { top: 92% }
    100% { top: 0% }
  }
  @keyframes pulse-border {
    0%, 100% { border-color: rgba(0,180,255,.4); }
    50% { border-color: rgba(0,180,255,.9); }
  }
  .scan-video-wrap { animation: pulse-border 2s ease-in-out infinite; }
`;

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT PRINCIPAL
───────────────────────────────────────────────────────────────────────────── */
export default function ScanCNI({ onScanSuccess, onClose, typeDocument = "CNI" }) {
  const [mode,         setMode]        = useState("idle");   // idle|webcam|preview|processing|success|error
  const [progress,     setProgress]    = useState(0);
  const [progressMsg,  setProgressMsg] = useState("");
  const [confidence,   setConfidence]  = useState(null);
  const [extracted,    setExtracted]   = useState(null);
  const [rawText,      setRawText]     = useState("");
  const [imagePreview, setImagePreview]= useState(null);
  const [errorMsg,     setErrorMsg]    = useState("");
  const [cameras,      setCameras]     = useState([]);
  const [selectedCam,  setSelectedCam] = useState("");
  const [capturing,    setCapturing]   = useState(false);

  const videoRef     = useRef(null);
  const canvasRef    = useRef(null);
  const streamRef    = useRef(null);
  const fileInputRef = useRef(null);

  /* ── Stopper le flux webcam proprement à chaque changement de mode ── */
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopStream(); // cleanup au démontage
  }, [stopStream]);

  /* ── Lister les caméras disponibles ── */
  const listCameras = useCallback(async () => {
    try {
      // Demande d'abord les permissions (nécessaire avant enumerateDevices)
      const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
      tempStream.getTracks().forEach(t => t.stop());

      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === "videoinput");
      setCameras(videoDevices);
      if (videoDevices.length > 0) setSelectedCam(videoDevices[0].deviceId);
      return videoDevices;
    } catch (err) {
      setErrorMsg("Impossible d'accéder à la webcam. Vérifiez les permissions du navigateur.");
      setMode("error");
      return [];
    }
  }, []);

  /* ── Démarrer le flux webcam ── */
  const startWebcam = useCallback(async (deviceId) => {
    stopStream();
    setMode("webcam");
    setCapturing(false);

    try {
      const constraints = {
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "environment",
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      setErrorMsg("Erreur d'accès à la caméra : " + err.message);
      setMode("error");
    }
  }, [stopStream]);

  const handleOpenWebcam = useCallback(async () => {
    const devs = await listCameras();
    if (devs.length > 0) {
      await startWebcam(devs[0].deviceId);
    }
  }, [listCameras, startWebcam]);

  /* ── Capturer une frame depuis la vidéo ── */
  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    setCapturing(true);

    const video  = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");

    // Dessin du frame + délai léger pour que le rendu soit stable
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setImagePreview(dataUrl);
    stopStream();
    setMode("preview");
    setCapturing(false);
  }, [stopStream]);

  /* ── Lancer l'OCR sur l'image (dataUrl ou File) ── */
  const runOCR = useCallback(async (imageSource) => {
    setMode("processing");
    setProgress(10);
    setProgressMsg("Chargement de Tesseract.js…");
    setErrorMsg("");

    try {
      const { createWorker } = await import("tesseract.js");

      setProgress(22);
      setProgressMsg("Initialisation du moteur OCR…");

      const worker = await createWorker("fra+eng", 1, {
        logger: m => {
          if (m.status === "recognizing text") {
            const pct = Math.round(m.progress * 55) + 35;
            setProgress(pct);
            setProgressMsg(`Reconnaissance OCR : ${Math.round(m.progress * 100)}%`);
          }
        }
      });

      await worker.setParameters({
        tessedit_pageseg_mode: "6",
        preserve_interword_spaces: "1",
      });

      setProgress(35);
      setProgressMsg("Analyse du document…");

      const { data } = await worker.recognize(imageSource);
      await worker.terminate();

      const conf = Math.round(data.confidence);
      setConfidence(conf);
      setRawText(data.text);
      setProgress(92);
      setProgressMsg("Extraction des données…");

      const fields = parseOCRText(data.text);

      // Évaluation qualité
      let finalMode = "success";
      if (conf < 35) finalMode = "error";
      else if (conf < 55) finalMode = "blurry";

      // Sauvegarde backend (non bloquant)
      try {
        let base64 = null;
        if (typeof imageSource === "string" && imageSource.startsWith("data:")) {
          base64 = imageSource.split(",")[1];
        } else if (imageSource instanceof File || imageSource instanceof Blob) {
          const reader = new FileReader();
          base64 = await new Promise(res => {
            reader.onload = () => res(reader.result.split(",")[1]);
            reader.readAsDataURL(imageSource);
          });
        }

        await fetch(`${API_BASE_URL}/ScanDocuments/sauvegarder`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ...fields,
            typeDocument,
            scoreConfiance : conf,
            qualiteImage   : conf >= 75 ? "Bonne" : conf >= 55 ? "Acceptable" : "Mauvaise",
            texteOCRBrut   : data.text,
            imageBase64    : base64,
          }),
        });
      } catch { /* sauvegarde non bloquante */ }

      setExtracted(fields);
      setProgress(100);
      setProgressMsg("Terminé !");
      setMode(finalMode === "blurry" ? "blurry" : finalMode);

      if (finalMode !== "error") {
        onScanSuccess?.({ ...fields, scoreConfiance: conf, texteOCRBrut: data.text });
      }

    } catch (err) {
      console.error("Erreur OCR:", err);
      setErrorMsg(err.message || "Erreur inconnue lors du scan.");
      setMode("error");
    }
  }, [typeDocument, onScanSuccess]);

  /* ── Import depuis un fichier ── */
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImagePreview(url);
    setMode("preview");
    e.target.value = "";
  };

  /* ── Reset complet ── */
  const reset = () => {
    stopStream();
    setMode("idle");
    setProgress(0);
    setProgressMsg("");
    setConfidence(null);
    setExtracted(null);
    setRawText("");
    setImagePreview(null);
    setErrorMsg("");
    setCapturing(false);
  };

  /* ─────────────────────────────────────────────────────────────────────────
     RENDU
  ───────────────────────────────────────────────────────────────────────── */
  return (
    <>
      <style>{CSS}</style>
      {/* Canvas caché pour la capture webcam */}
      <canvas ref={canvasRef} style={{ display:"none" }}/>

      <div style={{
        background:"linear-gradient(145deg, rgba(6,14,43,.97), rgba(14,42,138,.45))",
        border:"1px solid rgba(0,180,255,.3)", borderRadius:16,
        padding:20, fontFamily:"'Outfit',sans-serif",
      }}>

        {/* ── EN-TÊTE ── */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <div>
            <div style={{ fontFamily:"'Cinzel',serif", fontSize:15, fontWeight:600, color:"#fff" }}>
              📷 Scan <span style={{ color:C.cyan }}>{typeDocument}</span>
            </div>
            <div style={{ fontSize:11, color:C.w60, marginTop:2 }}>
              Webcam en direct ou import de fichier — extraction OCR automatique
            </div>
          </div>
          {onClose && (
            <button onClick={()=>{ stopStream(); onClose(); }} style={{ background:C.w10, border:"none", width:28, height:28, borderRadius:"50%", cursor:"pointer", color:C.w60, fontSize:16, display:"flex", alignItems:"center", justifyContent:"center" }}>×</button>
          )}
        </div>

        {/* ══════════ MODE : IDLE ══════════ */}
        {mode === "idle" && (
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
              {/* Bouton Webcam */}
              <button
                onClick={handleOpenWebcam}
                style={{ padding:"18px 12px", borderRadius:12, background:"linear-gradient(135deg,rgba(14,42,138,.6),rgba(0,180,255,.2))", border:"1px solid rgba(0,180,255,.35)", color:"#fff", cursor:"pointer", textAlign:"center" }}
              >
                <div style={{ fontSize:28, marginBottom:8 }}>🎥</div>
                <div style={{ fontSize:13, fontWeight:600 }}>Webcam PC</div>
                <div style={{ fontSize:11, color:C.w60, marginTop:4 }}>Flux vidéo en direct</div>
              </button>

              {/* Bouton Import fichier */}
              <button
                onClick={()=>fileInputRef.current?.click()}
                style={{ padding:"18px 12px", borderRadius:12, background:"rgba(255,255,255,.06)", border:"1px solid rgba(255,255,255,.15)", color:"#fff", cursor:"pointer", textAlign:"center" }}
              >
                <div style={{ fontSize:28, marginBottom:8 }}>📁</div>
                <div style={{ fontSize:13, fontWeight:600 }}>Importer un fichier</div>
                <div style={{ fontSize:11, color:C.w60, marginTop:4 }}>JPG, PNG, WEBP</div>
              </button>
            </div>

            <input ref={fileInputRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handleFileChange}/>

            <div style={{ fontSize:11.5, color:C.w60, background:"rgba(0,180,255,.06)", borderRadius:8, padding:"10px 12px", lineHeight:1.7 }}>
              <strong style={{ color:C.orange }}>Conseils pour un bon scan :</strong><br/>
              • Posez le document à plat, face visible, sur un fond sombre<br/>
              • Assurez-vous d'une bonne luminosité sans reflets<br/>
              • Tenez la caméra stable et perpendiculaire au document
            </div>
          </div>
        )}

        {/* ══════════ MODE : WEBCAM ══════════ */}
        {mode === "webcam" && (
          <div>
            {/* Sélecteur de caméra si plusieurs disponibles */}
            {cameras.length > 1 && (
              <div style={{ marginBottom:10 }}>
                <select
                  value={selectedCam}
                  onChange={e=>{ setSelectedCam(e.target.value); startWebcam(e.target.value); }}
                  style={{ width:"100%", background:"rgba(255,255,255,.07)", border:"1px solid rgba(255,255,255,.2)", borderRadius:8, padding:"7px 10px", color:"#fff", fontSize:12, outline:"none" }}
                >
                  {cameras.map(c=>(
                    <option key={c.deviceId} value={c.deviceId}>{c.label || `Caméra ${cameras.indexOf(c)+1}`}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Flux vidéo */}
            <div className="scan-video-wrap" style={{
              position:"relative", borderRadius:12, overflow:"hidden",
              border:"2px solid rgba(0,180,255,.4)", marginBottom:12,
              background:"#000",
            }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width:"100%", display:"block", maxHeight:280, objectFit:"cover" }}
              />

              {/* Guides de cadrage du document (coins + ligne de scan) */}
              <div style={{ position:"absolute", inset:0, pointerEvents:"none" }}>
                {/* Coins de guidage */}
                {["topleft","topright","bottomleft","bottomright"].map(pos=>(
                  <div key={pos} style={{
                    position:"absolute",
                    ...(pos.includes("top")    ? { top:12 }    : { bottom:12 }),
                    ...(pos.includes("left")   ? { left:12 }   : { right:12  }),
                    width:20, height:20,
                    borderTop:   pos.includes("top")    ? `3px solid ${C.cyan}` : "none",
                    borderBottom:pos.includes("bottom") ? `3px solid ${C.cyan}` : "none",
                    borderLeft:  pos.includes("left")   ? `3px solid ${C.cyan}` : "none",
                    borderRight: pos.includes("right")  ? `3px solid ${C.cyan}` : "none",
                  }}/>
                ))}
                {/* Ligne de scan animée */}
                <div style={{
                  position:"absolute", left:"5%", right:"5%", height:2,
                  background:`linear-gradient(90deg,transparent,${C.cyan},transparent)`,
                  boxShadow:`0 0 8px ${C.cyan}`,
                  animation:"scanbar 2.2s ease-in-out infinite",
                }}/>
              </div>
            </div>

            <div style={{ display:"flex", gap:10 }}>
              <button
                onClick={captureFrame}
                disabled={capturing}
                style={{ flex:1, padding:"11px", borderRadius:8, background:`linear-gradient(135deg,${C.bmid},${C.cyan})`, border:"none", color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}
              >
                📸 Capturer le document
              </button>
              <button onClick={reset} style={{ padding:"11px 14px", borderRadius:8, background:C.w10, border:`1px solid ${C.w30}`, color:C.w60, fontSize:13, cursor:"pointer" }}>
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* ══════════ MODE : PREVIEW (image capturée, avant OCR) ══════════ */}
        {mode === "preview" && imagePreview && (
          <div>
            <div style={{ borderRadius:10, overflow:"hidden", marginBottom:12, border:"1px solid rgba(0,180,255,.25)" }}>
              <img src={imagePreview} alt="Document capturé" style={{ width:"100%", display:"block", maxHeight:240, objectFit:"contain", background:"#000" }}/>
            </div>
            <div style={{ fontSize:12.5, color:C.w60, marginBottom:12, textAlign:"center" }}>
              Image capturée — cliquez sur "Analyser" pour lancer l'OCR
            </div>
            <div style={{ display:"flex", gap:10 }}>
              <button
                onClick={()=>runOCR(imagePreview)}
                style={{ flex:1, padding:"11px", borderRadius:8, background:`linear-gradient(135deg,${C.bmid},${C.cyan})`, border:"none", color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer" }}
              >
                🔍 Analyser le document
              </button>
              <button onClick={reset} style={{ padding:"11px 14px", borderRadius:8, background:C.w10, border:`1px solid ${C.w30}`, color:C.w60, fontSize:13, cursor:"pointer" }}>
                🔄 Reprendre
              </button>
            </div>
          </div>
        )}

        {/* ══════════ MODE : PROCESSING ══════════ */}
        {mode === "processing" && (
          <div>
            {imagePreview && (
              <div style={{ position:"relative", borderRadius:10, overflow:"hidden", marginBottom:12, height:140 }}>
                <img src={imagePreview} alt="Analyse" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                <div style={{ position:"absolute", inset:0, background:"rgba(6,14,43,.65)" }}/>
                <div style={{
                  position:"absolute", left:"5%", right:"5%", height:2,
                  background:`linear-gradient(90deg,transparent,${C.cyan},transparent)`,
                  boxShadow:`0 0 10px ${C.cyan}`,
                  animation:"scanbar 1.8s ease-in-out infinite",
                }}/>
              </div>
            )}
            <div style={{ fontSize:13, color:C.cyan, fontWeight:500, marginBottom:10, display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ display:"inline-block", animation:"spin .8s linear infinite" }}>⟳</span>
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              {progressMsg}
            </div>
            <div style={{ height:6, background:"rgba(255,255,255,.1)", borderRadius:3, overflow:"hidden", marginBottom:5 }}>
              <div style={{ height:"100%", width:`${progress}%`, background:`linear-gradient(90deg,${C.bmid},${C.cyan})`, borderRadius:3, transition:"width .3s ease" }}/>
            </div>
            <div style={{ fontSize:11, color:C.w60, textAlign:"right" }}>{progress}%</div>
          </div>
        )}

        {/* ══════════ MODE : SUCCESS / BLURRY ══════════ */}
        {(mode === "success" || mode === "blurry") && extracted && (
          <div>
            <div style={{
              display:"flex", alignItems:"center", gap:10, padding:"10px 14px",
              background: mode==="success" ? "rgba(0,201,122,.12)" : "rgba(245,166,35,.12)",
              border:`1px solid ${mode==="success" ? "rgba(0,201,122,.3)" : "rgba(245,166,35,.3)"}`,
              borderRadius:8, marginBottom:14,
            }}>
              <span style={{ fontSize:20 }}>{mode==="success" ? "✅" : "⚠️"}</span>
              <div>
                <div style={{ fontSize:13, fontWeight:600, color: mode==="success" ? C.green : C.orange }}>
                  {mode==="success" ? "Scan réussi !" : "Scan partiel — certains champs manquants"}
                </div>
                {confidence !== null && (
                  <div style={{ fontSize:11, color:C.w60 }}>Confiance OCR : {confidence}%</div>
                )}
              </div>
            </div>

            {/* Données extraites */}
            <div style={{ background:"rgba(255,255,255,.04)", border:"1px solid rgba(255,255,255,.08)", borderRadius:10, padding:14, marginBottom:14 }}>
              <div style={{ fontSize:11, textTransform:"uppercase", letterSpacing:".8px", color:C.cyan, fontWeight:600, marginBottom:10 }}>
                Données extraites
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px 14px" }}>
                {[
                  ["Nom",             extracted.nom],
                  ["Prénom",          extracted.prenom],
                  ["N° document",     extracted.numero],
                  ["Date naissance",  extracted.dateNaissance],
                  ["Sexe",            extracted.sexe],
                  ["Nationalité",     extracted.nationalite],
                ].map(([k,v]) => (
                  <div key={k}>
                    <div style={{ fontSize:10.5, color:C.w60 }}>{k}</div>
                    <div style={{ fontSize:12.5, color: v ? C.w90 : "rgba(255,255,255,.25)", fontWeight: v ? 500 : 400, marginTop:1 }}>
                      {v || "Non détecté"}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display:"flex", gap:10 }}>
              <button
                onClick={()=>onScanSuccess?.({ ...extracted, scoreConfiance:confidence, texteOCRBrut:rawText })}
                style={{ flex:1, padding:"10px", borderRadius:8, background:`linear-gradient(135deg,${C.bmid},${C.cyan})`, border:"none", color:"#fff", fontSize:13, fontWeight:500, cursor:"pointer" }}
              >
                ✓ Utiliser ces données
              </button>
              <button onClick={reset} style={{ padding:"10px 14px", borderRadius:8, background:C.w10, border:`1px solid ${C.w30}`, color:C.w60, fontSize:13, cursor:"pointer" }}>
                🔄 Rescanner
              </button>
            </div>
          </div>
        )}

        {/* ══════════ MODE : ERROR ══════════ */}
        {mode === "error" && (
          <div>
            <div style={{
              display:"flex", alignItems:"flex-start", gap:10, padding:"12px 14px",
              background:"rgba(231,76,60,.1)", border:"1px solid rgba(231,76,60,.3)",
              borderRadius:8, marginBottom:14,
            }}>
              <span style={{ fontSize:22, flexShrink:0 }}>❌</span>
              <div>
                <div style={{ fontSize:13, fontWeight:600, color:C.red }}>Échec du scan</div>
                <div style={{ fontSize:12, color:C.w60, marginTop:4, lineHeight:1.6 }}>
                  {errorMsg || "Impossible de lire le document. Vérifiez la qualité de l'image."}
                </div>
              </div>
            </div>

            <div style={{ fontSize:12, color:C.w60, marginBottom:14, lineHeight:1.7 }}>
              <strong style={{ color:C.orange }}>Conseils :</strong><br/>
              • Assurez-vous que le document est bien éclairé et entier<br/>
              • Évitez les reflets et les ombres<br/>
              • Vérifiez les permissions webcam dans le navigateur<br/>
              • Essayez d'importer une photo depuis un fichier
            </div>

            <button
              onClick={reset}
              style={{ width:"100%", padding:"10px", borderRadius:8, background:`linear-gradient(135deg,${C.bmid},${C.cyan})`, border:"none", color:"#fff", fontSize:13, fontWeight:500, cursor:"pointer" }}
            >
              🔄 Réessayer
            </button>
          </div>
        )}

      </div>
    </>
  );
}
