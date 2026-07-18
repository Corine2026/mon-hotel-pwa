/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║   HÔTEL MAMFOUO GLOIRE — COMPOSANT : ScanCNI                    ║
 * ║   Scan OCR via WEBCAM PC ou import fichier                      ║
 * ║   → Google Cloud Vision (via backend) → Extraction →            ║
 * ║     Auto-remplissage formulaire                                 ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 *  L'OCR est désormais effectué par Google Cloud Vision, appelé via
 *  l'endpoint backend POST /api/ScanDocuments/ocr — la clé API reste
 *  côté serveur, jamais exposée au frontend. Le parsing des champs
 *  (parseOCRText) reste identique à avant, seul le moteur de
 *  reconnaissance de texte a changé.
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
const API_BASE_URL = import.meta.env.VITE_API_URL || `http://${typeof window !== "undefined"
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
   OCR PARSER — extrait les champs depuis le texte brut renvoyé par l'OCR
───────────────────────────────────────────────────────────────────────────── */
const NOISE_BLACKLIST = [
  "REPUBL", "CAMEROUN", "CAMEROON", "NATIONAL", "IDENTITE", "IDENTITY",
  "CARTE", "CARD", "NOM", "NAME", "SURNAME", "PRENOM", "GIVEN",
  "NAISSANCE", "BIRTH", "SEXE", "SEX", "TAILLE", "HEIGHT",
  "PROFESSION", "OCCUPATION", "SIGNATURE",
];

const isPlausibleName = (str) => {
  if (!str) return false;
  const s = str.trim();
  if (s.length < 2 || s.length > 40) return false;
  if (!/^[A-ZÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ\s'\-]+$/i.test(s)) return false;
  const upper = s.toUpperCase();
  return !NOISE_BLACKLIST.some(word => upper.includes(word));
};

function parseOCRText(rawText) {
  if (!rawText) return {};
  const res = {};

  const raw  = rawText;
  const up   = rawText.toUpperCase();
  const lines = rawText.split("\n").map(l => l.trim()).filter(Boolean);

  const parseDate = (str) => {
    if (!str) return null;
    const clean = str.trim();
    const m = clean.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
    if (!m) return null;
    const d = new Date(`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`);
    return isNaN(d) ? null : d.toISOString().split("T")[0];
  };

  const extractAfterLabel = (...labels) => {
    for (const label of labels) {
      const idx = up.indexOf(label);
      if (idx === -1) continue;

      const lineAfter = up.slice(idx + label.length).split("\n")[0];
      const sameLine  = lineAfter.replace(/^[\s:\/\-|]+/, "").trim();
      if (sameLine.length >= 2 && !/^\d+$/.test(sameLine)) {
        const cleaned = sameLine
          .split(/\s{2,}|\|/)[0]
          .replace(/\b(NAME|SURNAME|GIVEN\s*NAMES?|PRENOM|BIRTH|DATE)\b/gi, "")
          .trim();
        if (isPlausibleName(cleaned)) return cleaned;
      }

      const labelLineIdx = lines.findIndex(l =>
        l.toUpperCase().includes(label)
      );
      if (labelLineIdx >= 0 && labelLineIdx + 1 < lines.length) {
        const nextLine = lines[labelLineIdx + 1].trim();
        if (nextLine.length >= 2 && !/^[0-9.\/\-]+$/.test(nextLine)) {
          const cleaned2 = nextLine
            .split(/\s{2,}/)[0]
            .replace(/\b(NAME|SURNAME|GIVEN\s*NAMES?)\b/gi, "")
            .trim();
          if (isPlausibleName(cleaned2)) return cleaned2;
        }
        if (labelLineIdx + 2 < lines.length) {
          const nextLine2 = lines[labelLineIdx + 2].trim();
          const cleaned3 = nextLine2.split(/\s{2,}/)[0].trim();
          if (isPlausibleName(cleaned3)) return cleaned3;
        }
      }
    }
    return null;
  };

  const nomRaw = extractAfterLabel(
    "NOM/SURNAME", "NOM / SURNAME", "NOM\nNAME", "NOM",
  );
  if (nomRaw) res.nom = nomRaw.split(/\s{2,}/)[0].trim();

  const prenomRaw = extractAfterLabel(
    "PRENOMS/GIVEN NAMES", "PRENOM/GIVEN NAME",
    "PRÉNOMS\nSURNAMES", "PRÉNOMS", "PRENOMS",
  );
  if (prenomRaw) res.prenom = prenomRaw.split(/\s{2,}/)[0].trim();

  /* ══════════════════════════════════════════════════════════════════════
     FALLBACK POSITIONNEL — certains moteurs OCR (ex: OCR.space) ne captent
     pas toujours les libellés de champs ("NOM/SURNAME", "PRENOMS/GIVEN
     NAMES"...) alors même que la vraie valeur juste à côté est bien lue.
     Sans libellé détecté, extractAfterLabel échoue systématiquement même
     si le nom/prénom est présent dans le texte brut.

     Repli : sur une CNI biométrique, les deux premières lignes "plausibles"
     (cf. isPlausibleName) qui suivent l'en-tête bilingue sont quasi
     toujours, dans l'ordre, le NOM puis le(s) PRÉNOM(S).
  ══════════════════════════════════════════════════════════════════════ */
  if (!res.nom || !res.prenom) {
    const candidateLines = lines
      .map(l => l.split(/\s{2,}/)[0].trim())
      .filter(isPlausibleName);
    if (!res.nom && candidateLines[0]) {
      res.nom = candidateLines[0];
    }
    if (!res.prenom && candidateLines[1] && candidateLines[1] !== res.nom) {
      res.prenom = candidateLines[1];
    }
  }

  const dnLabelPatterns = [
    /N[ÉE]E?\s*(?:LE)?\s*[\/\\|]?\s*BORN\s*ON\s*[:\|]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /DATE\s*DE\s*NAISSANCE\s*[\/]?\s*DATE\s*OF\s*BIRTH\s*[:\n]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /N[ÉE]E?\s*LE\s*[:\|]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /BORN\s*ON\s*[:\|]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
  ];
  for (const p of dnLabelPatterns) {
    const m = raw.match(p);
    if (m) { const d = parseDate(m[1]); if (d) { res.dateNaissance = d; break; } }
  }

  if (!res.dateNaissance) {
    const allDates = [];
    const dateRx = /\b(\d{1,2}[\/\-\.])(0?[1-9]|1[0-2])[\/\-\.](\d{4})\b/g;
    let m;
    while ((m = dateRx.exec(raw)) !== null) {
      const d = parseDate(m[0]);
      if (d) allDates.push(d);
    }
    const dn = allDates
      .filter(d => parseInt(d.slice(0,4)) < 2010 && parseInt(d.slice(0,4)) > 1930)
      .sort()[0];
    if (dn) res.dateNaissance = dn;
  }

  const lieuPatterns = [
    /\bA\s*\/?\s*AT\s*[:\|]?\s*([A-ZÀÉÈÊ]{3,30})/i,
    /LIEU\s*DE\s*NAISSANCE\s*[\/]?\s*PLACE\s*OF\s*BIRTH\s*[:\n]?\s*([A-ZÀÉÈÊ]{3,30})/i,
    /PLACE\s*OF\s*BIRTH\s*[:\n]?\s*([A-ZÀÉÈÊ]{3,30})/i,
  ];
  for (const p of lieuPatterns) {
    const m = raw.match(p);
    if (m && m[1]) { res.lieuNaissance = m[1].trim(); break; }
  }

  const sexePatterns = [
    /SEXE\s*[\/]?\s*SEX\s*[:\|]?\s*([MF])\b/i,
    /\bSEX\s*[:\|]?\s*([MF])\b/i,
    /^\s*([MF])\s*$/m,
    /\b([MF])\s+1\.\d{2}\b/,
  ];
  for (const p of sexePatterns) {
    const m = raw.match(p);
    if (m) {
      res.sexe = m[1].toUpperCase() === "M" ? "Homme" : "Femme";
      break;
    }
  }

  if (/CAMEROUN|CAMEROON/i.test(raw)) res.nationalite = "Camerounaise";

  const numPatterns = [
    /\b([A-Z]{2}\d{5}[A-Z0-9]{8,14})\b/,
    /\b([A-Z]{1,2}\d{7,9}[A-Z]?)\b/,
    /\b([A-Z0-9]{10,20})\b/,
  ];
  for (const p of numPatterns) {
    const m = raw.match(p);
    if (m && !["REPUBLIQUE","CAMEROUN","CAMEROON","NATIONAL","IDENTITE"].includes(m[1])) {
      res.numero = m[1].trim();
      break;
    }
  }

  const delivPatterns = [
    /DATE?\s*DE?\s*D[ÉE]LIVRANCE\s*[:\|]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /DATE\s*OF\s*ISSUE\s*[:\|]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
  ];
  for (const p of delivPatterns) {
    const m = raw.match(p);
    if (m) { const d = parseDate(m[1]); if (d) { res.dateDelivrance = d; break; } }
  }

  const expiPatterns = [
    /VALABLE\s*DU\s*[\d.\/]+\s*(?:AU|TO)\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /VALID\s*(?:UNTIL|TO)\s*[:\|]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
    /EXPIR[AE]\s*[:\|]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
  ];
  for (const p of expiPatterns) {
    const m = raw.match(p);
    if (m) { const d = parseDate(m[1]); if (d) { res.dateExpiration = d; break; } }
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
export default function ScanCNI({ onScanSuccess, onClose, typeDocument = "CNI", saveToBackend = false }) {
  const [mode,         setMode]        = useState("idle");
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

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopStream();
  }, [stopStream]);

  const listCameras = useCallback(async () => {
    try {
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

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    setCapturing(true);

    const video  = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setImagePreview(dataUrl);
    stopStream();
    setMode("preview");
    setCapturing(false);
  }, [stopStream]);

  /* ── Convertit dataURL, blob: URL ou File/Blob en base64 pur (sans préfixe data:...) ──
     L'import de fichier (handleFileChange) stocke l'image sous forme d'URL
     "blob:..." via URL.createObjectURL(file) — il faut la re-fetcher pour
     obtenir les octets, contrairement à une "data:..." qui contient déjà
     le base64 directement. ── */
  const toBase64 = (imageSource) => new Promise((resolve, reject) => {
    if (typeof imageSource === "string" && imageSource.startsWith("data:")) {
      resolve(imageSource.split(",")[1]);
      return;
    }
    if (imageSource instanceof File || imageSource instanceof Blob) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(imageSource);
      return;
    }
    if (typeof imageSource === "string") {
      // Cas "blob:..." (import de fichier) ou toute autre URL fetchable
      fetch(imageSource)
        .then(res => res.blob())
        .then(blob => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result.split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        })
        .catch(reject);
      return;
    }
    reject(new Error("Format d'image non pris en charge."));
  });

  /* ── Lancer l'OCR sur l'image (dataUrl ou File) via Google Vision (backend) ── */
  const runOCR = useCallback(async (imageSource) => {
    setMode("processing");
    setProgress(15);
    setProgressMsg("Préparation de l'image…");
    setErrorMsg("");

    try {
      const base64 = await toBase64(imageSource);

      setProgress(40);
      setProgressMsg("Analyse du document (Google Vision)…");

      const ocrResponse = await fetch(`${API_BASE_URL}/ScanDocuments/ocr`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ imageBase64: base64 }),
      });

      if (!ocrResponse.ok) {
        const errText = await ocrResponse.text();
        throw new Error(errText || "Erreur lors de l'analyse OCR.");
      }

      setProgress(75);
      setProgressMsg("Extraction des données…");

      const ocrResult = await ocrResponse.json();
      const conf = Math.round(ocrResult.confidence ?? 0);
      setConfidence(conf);
      setRawText(ocrResult.text ?? "");

      console.group("🔍 OCR Result (Google Vision)");
      console.log("Confidence:", conf + "%");
      console.log("Raw text:\n" + ocrResult.text);
      console.groupEnd();

      const fields = parseOCRText(ocrResult.text ?? "");
      console.log("Parsed fields:", fields);

      let finalMode = "success";
      if (conf < 35 || !ocrResult.text) finalMode = "error";
      else if (conf < 60) finalMode = "blurry";

      // Sauvegarde backend (optionnelle — désactivée par défaut).
      // ⚠️ Ce circuit crée un ScanDocument + un Client en base de façon
      // "best-effort" (erreurs avalées), en dehors du circuit propre
      // POST /api/Clients utilisé par GestionClients.jsx (qui gère les
      // erreurs et rafraîchit la liste correctement). Ne l'active que si
      // tu as vraiment besoin de tracer chaque scan indépendamment d'une
      // création de client explicite par l'utilisateur.
      if (saveToBackend) {
        try {
          await fetch(`${API_BASE_URL}/ScanDocuments/sauvegarder`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify({
              ...fields,
              typeDocument,
              scoreConfiance : conf,
              qualiteImage   : conf >= 75 ? "Bonne" : conf >= 55 ? "Acceptable" : "Mauvaise",
              texteOCRBrut   : ocrResult.text,
              imageBase64    : base64,
            }),
          });
        } catch { /* sauvegarde non bloquante */ }
      }

      setExtracted(fields);
      setProgress(100);
      setProgressMsg("Terminé !");
      setMode(finalMode === "blurry" ? "blurry" : finalMode);
      // Note : onScanSuccess n'est PAS appelé ici automatiquement — l'utilisateur
      // doit d'abord voir l'écran "Données extraites" et cliquer sur
      // "✓ Utiliser ces données". Sans cette étape de revue, un scan qui rate
      // certains champs (photo floue, reflet...) fermait le panneau et
      // renvoyait des données vides sans que personne ne le remarque.
    } catch (err) {
      console.error("Erreur OCR:", err);
      setErrorMsg(err.message || "Erreur inconnue lors du scan.");
      setMode("error");
    }
  }, [typeDocument, onScanSuccess]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImagePreview(url);
    setMode("preview");
    e.target.value = "";
  };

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

  return (
    <>
      <style>{CSS}</style>
      <canvas ref={canvasRef} style={{ display:"none" }}/>

      <div style={{
        background:"linear-gradient(145deg, rgba(6,14,43,.97), rgba(14,42,138,.45))",
        border:"1px solid rgba(0,180,255,.3)", borderRadius:16,
        padding:20, fontFamily:"'Outfit',sans-serif",
      }}>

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

        {mode === "idle" && (
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
              <button
                onClick={handleOpenWebcam}
                style={{ padding:"18px 12px", borderRadius:12, background:"linear-gradient(135deg,rgba(14,42,138,.6),rgba(0,180,255,.2))", border:"1px solid rgba(0,180,255,.35)", color:"#fff", cursor:"pointer", textAlign:"center" }}
              >
                <div style={{ fontSize:28, marginBottom:8 }}>🎥</div>
                <div style={{ fontSize:13, fontWeight:600 }}>Webcam PC</div>
                <div style={{ fontSize:11, color:C.w60, marginTop:4 }}>Flux vidéo en direct</div>
              </button>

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
              • Cadrez uniquement la carte, sans les mains ni le décor autour<br/>
              • Assurez-vous d'une bonne luminosité sans reflets<br/>
              • Tenez la caméra stable et perpendiculaire au document
            </div>
          </div>
        )}

        {mode === "webcam" && (
          <div>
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

              <div style={{ position:"absolute", inset:0, pointerEvents:"none" }}>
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