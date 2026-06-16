import { useState, useEffect, useCallback, useMemo, useRef } from "react";

/* ─────────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS  (palette Logo Mamfouo Gloire)
───────────────────────────────────────────────────────────────────────────── */
const C = {
  bdark : "#060e2b",
  broyal: "#0e2a8a",
  bmid  : "#1e5fc8",
  blight: "#3b82f6",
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
   CONFIG BACKEND & URLS API
───────────────────────────────────────────────────────────────────────────── */
const API_BASE_URL = "http://localhost:5125/api";

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json"
  };
  
  // N'ajoute le token que s'il existe vraiment pour éviter d'envoyer "Bearer null"
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  return headers;
};

/* ─────────────────────────────────────────────────────────────────────────────
   CONSTANTES MÉTIER
───────────────────────────────────────────────────────────────────────────── */
export const ETATS = {
  disponible : { label:"Disponible",  color:C.green,  bg:"rgba(0,201,122,.15)",   border:"rgba(0,201,122,.3)"   },
  occupee    : { label:"Occupée",     color:C.orange, bg:"rgba(245,166,35,.15)",  border:"rgba(245,166,35,.3)"  },
  maintenance: { label:"Maintenance", color:C.red,    bg:"rgba(231,76,60,.15)",   border:"rgba(231,76,60,.3)"   },
  nettoyage  : { label:"Nettoyage",   color:C.violet, bg:"rgba(167,139,250,.15)", border:"rgba(167,139,250,.3)" },
};

/* ─────────────────────────────────────────────────────────────────────────────
   GLOBAL STYLES
───────────────────────────────────────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Outfit:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin:0; padding:0; }
  html, body { height:100%; margin:0; padding:0; }
  body { background:#060e2b; font-family:'Outfit',sans-serif; }
  input,select,textarea,button { font-family:'Outfit',sans-serif; }
  ::-webkit-scrollbar { width:5px; height:5px; }
  ::-webkit-scrollbar-track { background:transparent; }
  ::-webkit-scrollbar-thumb { background:rgba(0,180,255,.3); border-radius:3px; }
  @keyframes mopen {
    from { opacity:0; transform:translateY(18px) scale(.97); }
    to   { opacity:1; transform:translateY(0)    scale(1);   }
  }
  .room-card:hover { transform:translateY(-3px) !important; box-shadow:0 14px 36px rgba(0,0,0,.55) !important; border-color:rgba(0,180,255,.35) !important; }
  .nav-item:hover  { background:rgba(255,255,255,.1) !important; color:rgba(255,255,255,.9) !important; }
  .rc-action:hover { background:rgba(255,255,255,.12) !important; color:rgba(255,255,255,.9) !important; }
  .sbtn-hover:hover{ transform:translateY(-1px); box-shadow:0 8px 22px rgba(0,180,255,.45) !important; }
  tr:hover td      { background:rgba(0,180,255,.04) !important; }
`;

/* ─────────────────────────────────────────────────────────────────────────────
   ICÔNES SVG
───────────────────────────────────────────────────────────────────────────── */
const Ico = {
  Dashboard   : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  Bed         : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  Calendar    : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  Users       : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  Broom       : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>,
  Wrench      : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>,
  Money       : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>,
  Plus        : ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Search      : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Edit        : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4 13-13z"/></svg>,
  Trash       : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>,
  X           : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Check       : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Grid        : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  List        : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  Arrow       : ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  History     : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102 2"/></svg>,
  Alert       : ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  User        : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>,
  Hotel       : ()=><svg width="20" height="20" viewBox="0 0 48 48" fill="none"><polygon points="7,39 18,20 29,39" fill="rgba(0,180,255,.22)" stroke="#00b4ff" strokeWidth="1.5"/><polygon points="17,39 30,15 43,39" fill="rgba(14,42,138,.38)" stroke="#1e5fc8" strokeWidth="1.5"/><rect x="21" y="22" width="10" height="9" rx="1" fill="#1e5fc8" stroke="#00b4ff" strokeWidth="1"/><polygon points="19.5,23 25.5,16.5 31.5,23" fill="#00b4ff"/><rect x="24" y="26" width="3" height="5" rx=".5" fill="#060e2b"/></svg>,
};

/* ─────────────────────────────────────────────────────────────────────────────
   HOOK : useToast
───────────────────────────────────────────────────────────────────────────── */
function useToast() {
  const [state,setState] = useState({ msg:"", type:"success", visible:false });
  const timer = useRef(null);
  const show  = useCallback((msg, type="success") => {
    clearTimeout(timer.current);
    setState({ msg, type, visible:true });
    timer.current = setTimeout(() => setState(p=>({...p,visible:false})), 3400);
  },[]);
  return [state, show];
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Chip de statut
───────────────────────────────────────────────────────────────────────────── */
function Chip({ etat, size="sm" }) {
  const s   = ETATS[etat] || { label:etat, color:C.w60, bg:C.w05, border:C.w10 };
  const pad = size==="lg" ? "6px 14px" : "3px 10px";
  const fs  = size==="lg" ? "13px"     : "11px";
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:pad, borderRadius:20, fontSize:fs, fontWeight:500, background:s.bg, color:s.color, border:`1px solid ${s.border}` }}>
      <span style={{ width:7, height:7, borderRadius:"50%", background:s.color, display:"inline-block" }}/>
      {s.label}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Toast
───────────────────────────────────────────────────────────────────────────── */
function Toast({ msg, type, visible }) {
  const color = type==="success" ? C.green : type==="error" ? C.red : C.cyan;
  return (
    <div style={{
      position:"fixed", bottom:24, left:"50%",
      transform:`translateX(-50%) translateY(${visible?0:80}px)`,
      background:"rgba(8,18,60,.97)", border:`1px solid ${color}55`,
      borderRadius:10, padding:"12px 22px", fontSize:13, color:C.w90,
      zIndex:9999, transition:"transform .3s ease",
      display:"flex", alignItems:"center", gap:9,
      boxShadow:"0 8px 28px rgba(0,0,0,.65)", whiteSpace:"nowrap",
    }}>
      <span style={{ color, display:"flex" }}>
        {type==="success" ? <Ico.Check/> : <Ico.Alert/>}
      </span>
      {msg}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Modal wrapper
───────────────────────────────────────────────────────────────────────────── */
function Modal({ open, onClose, title, accent, children, footer, width=560 }) {
  useEffect(()=>{
    const h=(e)=>{ if(e.key==="Escape") onClose(); };
    if(open) document.addEventListener("keydown",h);
    return ()=>document.removeEventListener("keydown",h);
  },[open,onClose]);
  if(!open) return null;
  return (
    <div onClick={(e)=>{ if(e.target===e.currentTarget) onClose(); }} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.78)", zIndex:600, display:"flex", alignItems:"center", justifyContent:"center", backdropFilter:"blur(5px)" }}>
      <div style={{ background:"linear-gradient(145deg,#0d1e5e,#060e2b)", border:"1px solid rgba(0,180,255,.28)", borderRadius:18, width:`min(${width}px,94vw)`, maxHeight:"90vh", overflowY:"auto", boxShadow:"0 40px 80px rgba(0,0,0,.7)", animation:"mopen .3s cubic-bezier(.22,1,.36,1)" }}>
        <div style={{ padding:"20px 24px 16px", borderBottom:`1px solid ${C.w10}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <h2 style={{ fontFamily:"'Cinzel',serif", fontSize:17, fontWeight:600, color:C.w90, margin:0 }}>
            {title} <span style={{ color:C.cyan }}>{accent}</span>
          </h2>
          <button onClick={onClose} style={{ background:C.w10, border:"none", width:30, height:30, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:C.w60 }}><Ico.X/></button>
        </div>
        <div style={{ padding:"20px 24px" }}>{children}</div>
        {footer && <div style={{ padding:"14px 24px", borderTop:`1px solid ${C.w10}`, display:"flex", justifyContent:"flex-end", gap:10 }}>{footer}</div>}
      </div>
    </div>
  );
}

const INP = { background:"rgba(255,255,255,.07)", border:`1px solid ${C.w30}`, borderRadius:8, padding:"10px 12px", color:C.w90, fontSize:13, outline:"none", width:"100%" };
const SEC = { fontSize:11, textTransform:"uppercase", letterSpacing:"1px", color:"rgba(0,180,255,.75)", fontWeight:600, margin:"16px 0 10px", paddingBottom:6, borderBottom:"1px solid rgba(0,180,255,.18)" };

function FLabel({ label, children, col=1 }) {
  return (
    <div style={{ gridColumn:`span ${col}`, display:"flex", flexDirection:"column", gap:6 }}>
      <label style={{ fontSize:11, textTransform:"uppercase", letterSpacing:".6px", color:C.w60, fontWeight:500 }}>{label}</label>
      {children}
    </div>
  );
}
const BTN_CANCEL = { background:C.w10, border:`1px solid ${C.w30}`, color:C.w60, padding:"10px 20px", borderRadius:8, fontSize:13, cursor:"pointer" };
const BTN_SAVE   = { background:"linear-gradient(135deg,#1e5fc8,#00b4ff)", border:"none", color:"#fff", padding:"10px 24px", borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer", boxShadow:"0 4px 14px rgba(0,180,255,.32)", display:"flex", alignItems:"center", gap:7 };
const BTN_DANGER = { background:"linear-gradient(135deg,#c0392b,#e74c3c)", border:"none", color:"#fff", padding:"10px 24px", borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer" };

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Empty state
───────────────────────────────────────────────────────────────────────────── */
function Empty() {
  return (
    <div style={{ textAlign:"center", padding:"52px 20px", color:C.w60 }}>
      <div style={{ opacity:.3, marginBottom:12, display:"flex", justifyContent:"center"} }><Ico.Bed/></div>
      <p style={{ fontSize:14 }}>Aucune chambre trouvée pour ces critères</p>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Modal Chambre (création / édition)
───────────────────────────────────────────────────────────────────────────── */
function ModalChambre({ open, onClose, room, onSave, types }) {
  const acts = Boolean(room);
  // Initialisation explicite des valeurs par défaut pour éviter le passage de undefined à string
  const blank = { 
    numero: "", 
    typeChambreId: types[0]?.id || "", 
    etage: "", 
    prixNuitee: "", 
    prixSieste: "", 
    capacite: "", 
    etat: "disponible", 
    client: "", 
    description: "", 
    amenities: "" 
  };
  
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (room) {
      setForm({ 
        ...room, 
        typeChambreId: room.typeChambreId || (types[0]?.id || ""), 
        amenities: Array.isArray(room.amenities) ? room.amenities.join(", ") : (room.amenities || ""),
        // Assurer que les champs ne sont jamais undefined
        numero: room.numero || "",
        etage: room.etage || "",
        capacite: room.capacite || "",
        prixNuitee: room.prixNuitee || "",
        prixSieste: room.prixSieste || "",
        client: room.client || "",
        description: room.description || ""
      });
    } else {
      setForm({ ...blank, typeChambreId: types[0]?.id || "" });
    }
  }, [room, open, types]);

  const s = (k) => (ev) => setForm(p => ({ ...p, [k]: ev.target.value }));
  const g2 = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 };

 // Modifiez la signature de la fonction pour accepter l'ID en paramètre
const save = async (data, idFromComponent = null) => {
  // On utilise l'ID passé en argument, ou celui du data, ou le state
  const idToUpdate = idFromComponent || data.id || selectedId; 

  if (!idToUpdate) {
    showToast("Erreur : Aucune chambre sélectionnée pour la mise à jour.", "error");
    return;
  }

  try {
    // ... reste de votre code (préparation du payload)
    const payload = { /* ... vos données ... */ };

    const response = await fetch(`${API_BASE_URL}/Chambres/${idToUpdate}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    
    // ... suite de la logique
  } catch (err) {
    console.error("Erreur :", err);
  }
};

  return (
    <Modal open={open} onClose={onClose} title={acts ? "Modifier" : "Nouvelle"} accent={acts ? `Chambre ${room?.numero}` : "Chambre"}
      footer={<><button style={BTN_CANCEL} onClick={onClose}>Annuler</button><button style={BTN_SAVE} className="sbtn-hover" onClick={save}><Ico.Arrow/>Enregistrer</button></>}>

      <div style={SEC}>Informations générales</div>
      <div style={g2}>
        <FLabel label="Numéro *"><input style={INP} value={form.numero} onChange={s("numero")} placeholder="ex: 101"/></FLabel>
        <FLabel label="Type de chambre">
          <select style={INP} value={form.typeChambreId} onChange={s("typeChambreId")}>
            {types.map(t => <option key={t.id} value={t.id}>{t.nom}</option>)}
          </select>
        </FLabel>
        <FLabel label="Étage"><input style={INP} type="number" value={form.etage} onChange={s("etage")} placeholder="ex: 2"/></FLabel>
        <FLabel label="Capacité max (pers.)"><input style={INP} type="number" value={form.capacite} onChange={s("capacite")} placeholder="ex: 2"/></FLabel>
        <FLabel label="Prix / Nuit (XAF)"><input style={INP} type="number" value={form.prixNuitee} onChange={s("prixNuitee")} placeholder="ex: 25000"/></FLabel>
        <FLabel label="Prix sieste (XAF)"><input style={INP} type="number" value={form.prixSieste} onChange={s("prixSieste")} placeholder="ex: 12000"/></FLabel>
      </div>

      <div style={SEC}>Statut & Occupation</div>
      <div style={g2}>
        <FLabel label="État initial">
          <select style={INP} value={form.etat} onChange={s("etat")}>
            {Object.entries(ETATS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </FLabel>
        <FLabel label="Client actuel (si occupée)"><input style={INP} value={form.client} onChange={s("client")} placeholder="Nom du client"/></FLabel>
      </div>

      <div style={SEC}>Description & Équipements</div>
      <div style={{ display: "grid", gap: 14 }}>
        <FLabel label="Description"><textarea style={{ ...INP, minHeight: 64, resize: "vertical" }} value={form.description} onChange={s("description")} placeholder="Vue, particularités..."/></FLabel>
        <FLabel label="Équipements (séparés par virgule)"><input style={INP} value={form.amenities} onChange={s("amenities")} placeholder="WiFi, Clim, TV..."/></FLabel>
      </div>
    </Modal>
  );
}
/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Modal Maintenance
───────────────────────────────────────────────────────────────────────────── */
function ModalMaintenance({ open, onClose, room, onSave }) {
  const todayStr = new Date().toISOString().split("T")[0];
  const blank = { motif:"", cout:"", dateDebut:todayStr, dateFin:"", statut:"en_cours" };
  const [form,setForm] = useState(blank);
  useEffect(()=>{ if(open) setForm(blank); },[open]);

  const s    = (k) => (ev) => setForm(p=>({...p,[k]:ev.target.value}));
  const save = () => {
    if(!form.motif.trim()) return;
    onSave({ ...form, cout:parseInt(form.cout)||0 });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Demande de" accent={`Maintenance — Chambre ${room?.numero||""}`} width={500}
      footer={<><button style={BTN_CANCEL} onClick={onClose}>Annuler</button><button style={BTN_DANGER} onClick={save}>Créer la demande</button></>}>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
        <FLabel label="Coût estimé (XAF)"><input style={INP} type="number" value={form.cout} onChange={s("cout")} placeholder="ex: 15000"/></FLabel>
        <FLabel label="Statut">
          <select style={INP} value={form.statut} onChange={s("statut")}>
            <option value="planifie">Planifié</option>
            <option value="en_cours">En cours</option>
            <option value="termine">Terminé</option>
            <option value="annule">Annulé</option>
          </select>
        </FLabel>
        <FLabel label="Date début"><input style={INP} type="date" value={form.dateDebut} onChange={s("dateDebut")}/></FLabel>
        <FLabel label="Date fin prévue"><input style={INP} type="date" value={form.dateFin} onChange={s("dateFin")}/></FLabel>
        <FLabel label="Motif / Description du problème *" col={2}>
          <textarea style={{...INP, minHeight:80, resize:"vertical"}} value={form.motif} onChange={s("motif")} placeholder="Décrire le problème à résoudre…"/>
        </FLabel>
      </div>
    </Modal>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Dialogue de confirmation suppression
───────────────────────────────────────────────────────────────────────────── */
function ModalConfirm({ open, onClose, onConfirm, roomNumero }) {
  return (
    <Modal open={open} onClose={onClose} title="Supprimer la" accent={`chambre ${roomNumero}`} width={420}
      footer={<><button style={BTN_CANCEL} onClick={onClose}>Annuler</button><button style={BTN_DANGER} onClick={()=>{ onConfirm(); onClose(); }}>Oui, supprimer</button></>}>
      <p style={{ fontSize:14, color:C.w60, lineHeight:1.7 }}>
        Cette action est <span style={{ color:C.red, fontWeight:600 }}>irréversible</span>. La chambre <strong style={{ color:C.w90 }}>{roomNumero}</strong> ainsi que son historique seront supprimés.
      </p>
    </Modal>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : KPI Card
───────────────────────────────────────────────────────────────────────────── */
function KpiCard({ label, value, sub, accent }) {
  return (
    <div style={{ background:"rgba(10,20,60,.7)", border:`1px solid ${C.w10}`, borderRadius:12, padding:"14px 16px", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:-20, right:-20, width:70, height:70, borderRadius:"50%", background:accent, opacity:.14, pointerEvents:"none" }}/>
      <div style={{ fontSize:11, color:C.w60, textTransform:"uppercase", letterSpacing:".8px", marginBottom:8 }}>{label}</div>
      <div style={{ fontSize:28, fontWeight:600, color:accent, lineHeight:1 }}>{value}</div>
      <div style={{ fontSize:11, color:C.w60, marginTop:5 }}>{sub}</div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Carte chambre (vue grille)
───────────────────────────────────────────────────────────────────────────── */
function RoomCard({ room, type, selected, onSelect, onEdit, onMaint }) {
  const ec = ETATS[room.etat] || {};
  const fmt = (n) => Number(n).toLocaleString("fr-FR") + " XAF";
  return (
    <div className="room-card" onClick={()=>onSelect(room.id)} style={{ background:"rgba(10,20,60,.7)", border:`1px solid ${selected?C.cyan:C.w10}`, borderRadius:14, overflow:"hidden", cursor:"pointer", transition:"all .25s", boxShadow:selected?"0 0 0 2px rgba(0,180,255,.2)":"none" }}>
      <div style={{ height:6, background:ec.color }}/>
      <div style={{ padding:14 }}>
        <div style={{ fontSize:22, fontWeight:600, color:C.w90 }}>{room.numero}</div>
        <div style={{ fontSize:11.5, color:C.w60, marginBottom:10 }}>{type?.nom||"—"} · Ét. {room.etage}</div>
        <Chip etat={room.etat}/>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:10 }}>
          <span style={{ fontSize:13, fontWeight:600, color:C.orange }}>{fmt(room.prixNuitee)}</span>
          <span style={{ fontSize:11, color:C.w60 }}>👤 {room.capacite}</span>
        </div>
        {room.client && <div style={{ fontSize:11, color:C.cyan, marginTop:6, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{room.client}</div>}
      </div>
      <div style={{ padding:"8px 14px 12px", display:"flex", gap:6 }}>
        {[
          { lbl:"Éditer",  icon:<Ico.Edit/>,   fn:(e)=>{ e.stopPropagation(); onEdit(room.id);  } },
          { lbl:"Maint.",  icon:<Ico.Wrench/>,  fn:(e)=>{ e.stopPropagation(); onMaint(room.id); } },
        ].map(b=>(
          <button key={b.lbl} className="rc-action" onClick={b.fn} style={{ flex:1, padding:"6px 4px", borderRadius:6, border:`1px solid ${C.w10}`, background:C.w05, color:C.w60, fontSize:11, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:4, transition:"all .2s" }}>
            {b.icon}{b.lbl}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Panneau latéral de détail
───────────────────────────────────────────────────────────────────────────── */
function DetailPanel({ room, type, hist, open, onClose, onChangeEtat, onEdit, onAskDelete, onMaint }) {
  if(!room) return null;
  const fmt  = (n) => Number(n).toLocaleString("fr-FR") + " XAF";
  const D_ROW = { display:"flex", justifyContent:"space-between", padding:"9px 0", borderBottom:`1px solid ${C.w05}`, fontSize:13 };
  const SECT  = { fontSize:10.5, textTransform:"uppercase", letterSpacing:".9px", color:"rgba(0,180,255,.75)", margin:"14px 0 8px", fontWeight:600 };
  const ABTN  = { padding:"9px 6px", borderRadius:8, border:`1px solid ${C.w10}`, background:C.w05, color:C.w60, fontSize:11.5, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:5, transition:"all .2s", fontFamily:"'Outfit',sans-serif" };

  const quickEtats = [
    { etat:"disponible", label:"Disponible", icon:<Ico.Check/>  },
    { etat:"occupee",    label:"Occupée",    icon:<Ico.User/>   },
    { etat:"nettoyage",  label:"Nettoyage",  icon:<Ico.Broom/>  },
    { etat:"maintenance",label:"Maintenance",icon:<Ico.Wrench/> },
  ];

  return (
    <div style={{ position:"fixed", right:0, top:0, bottom:0, width:320, background:"linear-gradient(180deg,#0d1e5e,#060e2b)", borderLeft:"1px solid rgba(0,180,255,.2)", zIndex:400, display:"flex", flexDirection:"column", overflowY:"auto", transform:open?"translateX(0)":"translateX(100%)", transition:"transform .3s cubic-bezier(.22,1,.36,1)" }}>
      <div style={{ padding:20, borderBottom:`1px solid ${C.w10}`, display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexShrink:0 }}>
        <div>
          <div style={{ fontFamily:"'Cinzel',serif", fontSize:22, color:C.cyan }}>Chambre {room.numero}</div>
          <div style={{ fontSize:12, color:C.w60, marginTop:2 }}>{type?.nom||"—"}</div>
        </div>
        <button onClick={onClose} style={{ background:C.w10, border:"none", width:30, height:30, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:C.w60 }}><Ico.X/></button>
      </div>

      <div style={{ padding:"16px 20px", flex:1 }}>
        <Chip etat={room.etat} size="lg"/>
        <div style={SECT}>Informations</div>
        {[
          ["Étage",         `Étage ${room.etage}`],
          ["Capacité",      `${room.capacite} personne(s)`],
          ["Prix / Nuit",   fmt(room.prixNuitee)],
          ["Prix sieste",   fmt(room.prixSieste)],
          ...(room.client ? [["Client actuel", room.client]] : []),
        ].map(([k,v])=>(
          <div key={k} style={D_ROW}>
            <span style={{ color:C.w60 }}>{k}</span>
            <span style={{ color:k==="Client actuel"?C.cyan:C.w90, fontWeight:500, textAlign:"right" }}>{v}</span>
          </div>
        ))}

        {room.description && <>
          <div style={SECT}>Description</div>
          <p style={{ fontSize:12, color:C.w60, lineHeight:1.65 }}>{room.description}</p>
        </>}

        <div style={SECT}>Équipements</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:14 }}>
          {room.amenities?.map(a=>(
            <span key={a} style={{ padding:"3px 10px", background:C.w05, border:`1px solid ${C.w10}`, borderRadius:20, fontSize:11, color:C.w60 }}>{a}</span>
          ))}
        </div>

        <div style={SECT}><span style={{ display:"inline-flex", alignItems:"center", gap:5 }}><Ico.History/>Historique des états</span></div>
        {[...(hist||[])].reverse().map(h=>{
          const c1 = ETATS[h.ancienEtat]?.color || C.w60;
          const c2 = ETATS[h.nouvelEtat]?.color  || C.w60;
          return (
            <div key={h.id} style={{ padding:"8px 0", borderBottom:`1px solid ${C.w05}`, fontSize:12 }}>
              <div style={{ color:C.w60, marginBottom:2 }}>{h.dateChangement || h.createdAt} · {h.utilisateur || "Système"}</div>
              <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                <span style={{ color:c1 }}>{ETATS[h.ancienEtat]?.label||h.ancienEtat}</span>
                <span style={{ color:C.w30 }}>→</span>
                <span style={{ color:c2 }}>{ETATS[h.nouvelEtat]?.label||h.nouvelEtat}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ padding:"14px 20px", borderTop:`1px solid ${C.w10}`, flexShrink:0 }}>
        <div style={{ fontSize:10.5, textTransform:"uppercase", letterSpacing:".8px", color:C.w60, marginBottom:9, fontWeight:500 }}>Changer l'état</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7, marginBottom:10 }}>
          {quickEtats.map(a=>{
            const active = room.etat===a.etat;
            const ec     = ETATS[a.etat];
            return (
              <button key={a.etat} onClick={()=>onChangeEtat(a.etat)} disabled={active}
                style={{ ...ABTN, border:`1px solid ${active?ec.border:C.w10}`, background:active?ec.bg:C.w05, color:active?ec.color:C.w60, fontWeight:active?600:400, opacity:active?1:.8 }}>
                {a.icon}{a.label}
              </button>
            );
          })}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7 }}>
          <button onClick={onEdit}         style={ABTN}><Ico.Edit/>Modifier</button>
          <button onClick={()=>onMaint(room.id)} style={ABTN}><Ico.Wrench/>Maintenance</button>
          <button onClick={onAskDelete}    style={{ ...ABTN, gridColumn:"span 2", borderColor:"rgba(231,76,60,.3)", color:"rgba(231,76,60,.8)" }}><Ico.Trash/>Supprimer la chambre</button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Sidebar de navigation
───────────────────────────────────────────────────────────────────────────── */
function Sidebar({ active }) {
  const items = [
    { id:"dashboard",    label:"Dashboard",    icon:<Ico.Dashboard/> },
    { id:"chambres",     label:"Chambres",     icon:<Ico.Bed/>       },
    { id:"reservations", label:"Réservations", icon:<Ico.Calendar/>  },
    { id:"clients",      label:"Clients",      icon:<Ico.Users/>     },
    { id:"housekeeping", label:"Housekeeping", icon:<Ico.Broom/>     },
    { id:"maintenance",  label:"Maintenance",  icon:<Ico.Wrench/>    },
    { id:"facturation",  label:"Facturation",  icon:<Ico.Money/>     },
  ];
  return (
    <aside style={{ width:220, background:"linear-gradient(180deg,#0a1a5c 0%,#060e2b 100%)", borderRight:"1px solid rgba(0,180,255,.15)", display:"flex", flexDirection:"column", flexShrink:0 }}>
      <div style={{ padding:"22px 18px 18px", borderBottom:"1px solid rgba(0,180,255,.12)", display:"flex", alignItems:"center", gap:10 }}>
        <div style={{ width:36, height:36, borderRadius:"50%", background:"linear-gradient(135deg,rgba(0,180,255,.3),rgba(14,42,138,.6))", border:"1px solid rgba(0,180,255,.4)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
          <Ico.Hotel/>
        </div>
        <div style={{ fontFamily:"'Cinzel',serif", fontSize:10.5, color:C.w90, letterSpacing:1.5, lineHeight:1.4 }}>
          HÔTEL<br/><span style={{ color:C.orange }}>MAMFOUO GLOIRE</span>
        </div>
      </div>
      <nav style={{ padding:"16px 10px", flex:1 }}>
        <div style={{ fontSize:10, color:"rgba(255,255,255,.3)", letterSpacing:1.5, textTransform:"uppercase", padding:"0 8px", marginBottom:6 }}>Menu</div>
        {items.map(it=>{
          const on = it.id===active;
          return (
            <div key={it.id} className="nav-item" style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderRadius:8, cursor:"pointer", fontSize:13, marginBottom:2, transition:"all .2s", color:on?C.cyan:C.w60, background:on?"linear-gradient(135deg,rgba(0,180,255,.2),rgba(30,95,200,.2))":"transparent", border:on?"1px solid rgba(0,180,255,.25)":"1px solid transparent" }}>
              {it.icon}{it.label}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT PRINCIPAL : GestionChambres (CONNECTÉ AU BACKEND)
───────────────────────────────────────────────────────────────────────────── */
export default function GestionChambres() {
  const [rooms,       setRooms]       = useState([]);
  const [roomTypes,   setRoomTypes]   = useState([]);
  const [histMap,     setHistMap]     = useState({});
  const [selectedId,  setSelectedId]  = useState(null);
  const [filter,      setFilter]      = useState("all");
  const [search,      setSearch]      = useState("");
  const [typeFilter,  setTypeFilter]  = useState("");
  const [viewMode,    setViewMode]    = useState("grid");
  const [loading,     setLoading]     = useState(true);

  // Modals visibility states
  const [modalRoom,   setModalRoom]   = useState(false);
  const [modalMaint,  setModalMaint]  = useState(false);
  const [modalDel,    setModalDel]    = useState(false);
  const [editRoom,    setEditRoom]    = useState(null);
  const [maintTarget, setMaintTarget] = useState(null);
  const [toast,       showToast]      = useToast();

  const fmt = (n) => Number(n).toLocaleString("fr-FR") + " XAF";

  /* ── 1. CHARGEMENT DES CHAMBRES ET DES TYPES DEPUIS LE BACKEND ── */
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. On tente d'abord de récupérer les Chambres
      const roomsRes = await fetch(`${API_BASE_URL}/Chambres`, { 
        method: "GET", 
        headers: getAuthHeaders() 
      });
      
      if (roomsRes.ok) {
        const roomsData = await roomsRes.json();
        setRooms(roomsData);
      } else {
        console.error("Échec récupération Chambres. Code statut :", roomsRes.status);
        showToast("Impossible de récupérer la liste des chambres.", "error");
      }

      // 2. On tente ensuite de récupérer les Types de Chambres de manière indépendante
      const typesRes = await fetch(`${API_BASE_URL}/TypeChambres`, { 
        method: "GET", 
        headers: getAuthHeaders() 
      });
      
      if (typesRes.ok) {
        const typesData = await typesRes.json();
        setRoomTypes(typesData);
      } else {
        console.warn("Note : Impossible de charger les types de chambres. Code statut :", typesRes.status);
      }

    } catch (err) {
      console.error("Erreur réseau globale :", err);
      showToast("Erreur réseau ou serveur injoignable.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  /* ── 2. CHARGEMENT DE L'HISTORIQUE D'UNE CHAMBRE SÉLECTIONNÉE ── */
  const fetchHistory = useCallback(async (chambreId) => {
    if (!chambreId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/Chambres/${chambreId}/historique`, { method: "GET", headers: getAuthHeaders() });
      if (res.ok) {
        const histData = await res.json();
        setHistMap(p => ({ ...p, [chambreId]: histData }));
      }
    } catch (err) {
      console.error("Erreur de récupération de l'historique", err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (selectedId) {
      fetchHistory(selectedId);
    }
  }, [selectedId, fetchHistory]);

  /* ── Mémos sélection & filtrage ─────────────────────────────────────────── */
  const selRoom = useMemo(()=>rooms.find(r=>r.id===selectedId)||null, [rooms,selectedId]);
  const selType = useMemo(()=>selRoom ? roomTypes.find(t=>t.id===selRoom.typeChambreId) : null, [selRoom, roomTypes]);
  const selHist = useMemo(()=>selectedId ? histMap[selectedId]||[] : [], [selectedId,histMap]);

  const kpis = useMemo(()=>{
    const t=rooms.length;
    return {
      total: t,
      disponible:  rooms.filter(r=>r.etat==="disponible").length,
      occupee:     rooms.filter(r=>r.etat==="occupee").length,
      maintenance: rooms.filter(r=>r.etat==="maintenance").length,
      nettoyage:   rooms.filter(r=>r.etat==="nettoyage").length,
    };
  },[rooms]);

  const filtered = useMemo(()=>rooms.filter(r=>{
    if(filter!=="all" && r.etat!==filter) return false;
    if(typeFilter && r.typeChambreId!==typeFilter) return false;
    if(search){
      const q=search.toLowerCase();
      const t=roomTypes.find(type=>type.id===r.typeChambreId);
      const clientName = r.client ? r.client.toLowerCase() : "";
      if(!r.numero.toLowerCase().includes(q) && !clientName.includes(q) && !(t?.nom.toLowerCase().includes(q))) return false;
    }
    return true;
  }),[rooms,filter,typeFilter,search,roomTypes]);

  /* ── 3. ACTION : SAUVEGARDER OU MODIFIER UNE CHAMBRE (POST / PUT) ── */
  const handleSaveRoom = useCallback(async (data) => {
    try {
        const isEdit = Boolean(editRoom);
        const url = isEdit ? `${API_BASE_URL}/Chambres/${editRoom.id}` : `${API_BASE_URL}/Chambres`;
        
        // 1. On prépare l'objet avec des noms en MAJUSCULES (PascalCase) 
        // comme attendu par C#
       const payload = {
    Id: editRoom?.id || null,
    Numero: String(data.numero),
    TypeChambreId: data.typeChambreId, // Assure-toi que c'est un GUID ici
    Etage: Number(data.etage) || 0,
    Capacite: Number(data.capacite) || 0,
    PrixNuitee: Number(data.prixNuitee) || 0,
    PrixSieste: Number(data.prixSieste) || 0,
    Description: String(data.description || ""),
    Etat: Number(data.etat) || 0,
    Equipements: String(data.amenities || "") // Corrigé : "Equipements" au lieu de "Amenities"
};

console.log(
    "Payload envoyé au backend :",
    JSON.stringify(payload, null, 2)
);

        const res = await fetch(url, {
            method: isEdit ? "PUT" : "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(payload)
        });

        // Ligne 680 : Si le serveur renvoie 400, on affiche le détail
        if (!res.ok) {
            const errorText = await res.text();
            console.error("Détail de l'erreur 400 (Backend) :", errorText);
            alert("Erreur serveur : " + errorText); // Plus visible qu'un simple log
            throw new Error(errorText);
        }

        showToast("Enregistrement réussi", "success");
        await fetchData();
        setEditRoom(null);
        setModalRoom(false);
    } catch (err) {
        console.error("Erreur enregistrement :", err);
    }
}, [editRoom, fetchData, showToast]);
  /* ── 4. ACTION : SUPPRIMER UNE CHAMBRE (DELETE) ── */
  const handleDeleteRoom = useCallback(async () => {
  if (!selectedId) return;

  // 1. Ajouter une confirmation visuelle pour éviter les suppressions accidentelles
  if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette chambre ? Cette action est irréversible.")) {
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/Chambres/${selectedId}`, {
      method: "DELETE",
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json"
      }
    });

    // 2. Vérifier si la réponse est OK (200-299)
    if (res.ok) {
      showToast("Chambre supprimée avec succès.", "success");
      setSelectedId(null);
      // Recharger la liste des chambres
      await fetchData(); 
    } else {
      // 3. Lire le message d'erreur renvoyé par le backend si possible
      const errorData = await res.text();
      console.error("Erreur serveur :", errorData);
      showToast("Impossible de supprimer la chambre (elle est peut-être utilisée).", "error");
    }
  } catch (err) {
    console.error("Erreur réseau :", err);
    showToast("Erreur de communication avec le serveur.", "error");
  }
}, [selectedId, fetchData, showToast]);

  /* ── 5. ACTION : CHANGEMENT D'ÉTAT RAPIDE (PATCH / PUT STATUS) ── */
  const handleChangeEtat = useCallback(async (nouvelEtat)=>{
    if(!selectedId) return;
    const room=rooms.find(r=>r.id===selectedId);
    if(!room||room.etat===nouvelEtat) return;

    try {
      // CORRECTION DU BUG D'URL : Utilisation de "Chambres" au pluriel cohérent avec l'API .NET
      const res = await fetch(`${API_BASE_URL}/Chambres/${selectedId}/statut`, {
        method: "PATCH", 
        headers: getAuthHeaders(),
        body: JSON.stringify({ etat: nouvelEtat })
      });

      if (res.ok) {
        showToast(`Chambre ${room.numero} passée en : ${ETATS[nouvelEtat]?.label}`, "success");
        fetchData();
        fetchHistory(selectedId);
      } else {
        showToast("Impossible de changer l'état sur le serveur.", "error");
      }
    } catch (err) {
      showToast("Erreur réseau.", "error");
    }
  }, [selectedId, rooms, fetchData, fetchHistory, showToast]);

  /* ── 6. ACTION : ENREGISTRER UNE DEMANDE DE MAINTENANCE (POST) ── */
  const handleSaveMaint = useCallback(async (data)=>{
    if(!maintTarget) return;
    try {
      const res = await fetch(`${API_BASE_URL}/Maintenances`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ chambreId: maintTarget, ...data })
      });

      if (res.ok) {
        showToast("Fiche de maintenance créée et chambre bloquée.", "success");
        fetchData();
      } else {
        showToast("Erreur lors de l'envoi de la demande.", "error");
      }
    } catch (err) {
      showToast("Serveur injoignable.", "error");
    }
    setMaintTarget(null);
  }, [maintTarget, fetchData, showToast]);

  const openEdit  = useCallback(()=>{ setEditRoom(selRoom); setModalRoom(true); },[selRoom]);
  const openMaint = useCallback((id)=>{ setMaintTarget(id||selectedId); setModalMaint(true); },[selectedId]);

  return (
    <>
      <style>{GLOBAL_CSS}</style>

      <div style={{ display:"flex", height:"100vh", fontFamily:"'Outfit',sans-serif", background:C.bdark, overflow:"hidden" }}>
        <Sidebar active="chambres"/>

        <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", minWidth:0 }}>
          {/* TOP BAR */}
          <div style={{ background:"rgba(6,14,43,.92)", borderBottom:"1px solid rgba(0,180,255,.12)", padding:"12px 18px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:16, flexWrap:"wrap" }}>
            <h1 style={{ fontFamily:"'Cinzel',serif", fontSize:17, fontWeight:600, color:C.w90, margin:0 }}>
              Gestion des <span style={{ color:C.cyan }}>Chambres</span>
            </h1>
            <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, background:C.w05, border:`1px solid ${C.w10}`, borderRadius:8, padding:"8px 12px" }}>
                <span style={{ color:C.w60 }}><Ico.Search/></span>
                <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Chambre, client, type…" style={{ background:"none", border:"none", outline:"none", color:C.w90, fontSize:13, width:200 }}/>
              </div>
              <button className="sbtn-hover" onClick={()=>{ setEditRoom(null); setModalRoom(true); }} style={{ display:"flex", alignItems:"center", gap:7, padding:"9px 16px", borderRadius:8, background:"linear-gradient(135deg,#1e5fc8,#00b4ff)", border:"none", color:"#fff", fontSize:13, fontWeight:500, cursor:"pointer", boxShadow:"0 4px 14px rgba(0,180,255,.32)", transition:"all .25s" }}>
                <Ico.Plus/>Nouvelle chambre
              </button>
            </div>
          </div>

          {/* CONTENT */}
          <div style={{ flex:1, overflowY:"auto", padding:"18px" }}>
            {/* KPIs */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:12 }}>
              <KpiCard label="Total chambres" value={kpis.total}       sub="Toutes catégories"                                        accent={C.cyan}  />
              <KpiCard label="Disponibles"    value={kpis.disponible}  sub={`${kpis.total ? Math.round(kpis.disponible/kpis.total*100) : 0}% du parc`} accent={C.green} />
              <KpiCard label="Occupées"       value={kpis.occupee}     sub={`Taux d'occupation: ${kpis.total ? Math.round(kpis.occupee/kpis.total*100) : 0}%`} accent={C.orange}/>
              <KpiCard label="Hors service"   value={kpis.maintenance} sub={`+ ${kpis.nettoyage} en nettoyage`}                       accent={C.red}   />
            </div>

            {/* FILTRES */}
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:18, flexWrap:"wrap" }}>
              {[
                { k:"all",         lbl:"Toutes",        acc:C.bmid   },
                { k:"disponible",  lbl:"● Disponibles", acc:C.green  },
                { k:"occupee",     lbl:"● Occupées",    acc:C.orange },
                { k:"maintenance", lbl:"● Maintenance", acc:C.red    },
                { k:"nettoyage",   lbl:"● Nettoyage",   acc:C.violet },
              ].map(f=>{
                const on=filter===f.k;
                return (
                  <button key={f.k} onClick={()=>setFilter(f.k)} style={{ padding:"7px 14px", borderRadius:20, fontSize:12, fontWeight:500, cursor:"pointer", border:`1px solid ${on?f.acc:C.w10}`, background:on?f.acc+"33":C.w05, color:on?f.acc:C.w60, fontFamily:"'Outfit',sans-serif", transition:"all .2s" }}>
                    {f.lbl}
                  </button>
                );
              })}
              <div style={{ width:1, height:20, background:C.w10 }}/>
              <select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)} style={{ background:C.w05, border:`1px solid ${C.w10}`, borderRadius:8, padding:"6px 10px", color:C.w60, fontSize:12, outline:"none", cursor:"pointer" }}>
                <option value="">Tous les types</option>
                {roomTypes.map(t=><option key={t.id} value={t.id}>{t.nom}</option>)}
              </select>
              <div style={{ display:"flex", background:C.w05, border:`1px solid ${C.w10}`, borderRadius:8, padding:3, marginLeft:"auto" }}>
                {[{v:"grid",Icon:Ico.Grid},{v:"list",Icon:Ico.List}].map(({v,Icon})=>(
                  <button key={v} onClick={()=>setViewMode(v)} style={{ padding:"5px 10px", borderRadius:5, border:"none", background:viewMode===v?C.w10:"transparent", color:viewMode===v?C.cyan:C.w60, cursor:"pointer", display:"flex", alignItems:"center", transition:"all .2s" }}>
                    <Icon/>
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div style={{ textAlign:"center", padding:40, color:C.cyan }}>⚡ Chargement en cours depuis PostgreSQL...</div>
            ) : (
              <>
                <div style={{ fontSize:12, color:C.w60, marginBottom:14 }}>
                  {filtered.length} chambre{filtered.length>1?"s":""} affichée{filtered.length>1?"s":""}
                </div>

                {/* VUE GRILLE */}
                {viewMode==="grid" && (
                  filtered.length===0
                    ? <Empty/>
                    : <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(165px,1fr))", gap:10 }}>
                        {filtered.map(room=>(
                          <RoomCard
                            key={room.id} room={room}
                            type={roomTypes.find(t=>t.id===room.typeChambreId)}
                            selected={selectedId===room.id}
                            onSelect={setSelectedId}
                            onEdit={id=>{ setEditRoom(rooms.find(r=>r.id===id)); setModalRoom(true); }}
                            onMaint={openMaint}
                          />
                        ))}
                      </div>
                )}

                {/* VUE TABLEAU */}
                {viewMode==="list" && (
                  filtered.length===0
                    ? <Empty/>
                    : <div style={{ overflowX:"auto" }}>
                        <table style={{ width:"100%", borderCollapse:"collapse" }}>
                          <thead>
                            <tr>
                              {["N°","Type","Étage","Statut","Prix/Nuit","Capacité","Client actuel","Actions"].map(h=>(
                                <th key={h} style={{ fontSize:11, textTransform:"uppercase", letterSpacing:".8px", color:C.w60, padding:"10px 14px", textAlign:"left", borderBottom:`1px solid ${C.w10}`, fontWeight:500, whiteSpace:"nowrap" }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {filtered.map(room=>{
                              const t=roomTypes.find(type=>type.id===room.typeChambreId);
                              return (
                                <tr key={room.id} onClick={()=>setSelectedId(room.id)} style={{ cursor:"pointer" }}>
                                  <td style={{ padding:"12px 14px", borderBottom:`1px solid ${C.w05}`, fontSize:13, color:C.cyan, fontWeight:600 }}>{room.numero}</td>
                                  <td style={{ padding:"12px 14px", borderBottom:`1px solid ${C.w05}`, fontSize:13, color:C.w90 }}>{t?.nom||"—"}</td>
                                  <td style={{ padding:"12px 14px", borderBottom:`1px solid ${C.w05}`, fontSize:13, color:C.w90 }}>{room.etage}</td>
                                  <td style={{ padding:"12px 14px", borderBottom:`1px solid ${C.w05}` }}><Chip etat={room.etat}/></td>
                                  <td style={{ padding:"12px 14px", borderBottom:`1px solid ${C.w05}`, fontSize:13, color:C.orange, fontWeight:500 }}>{fmt(room.prixNuitee)}</td>
                                  <td style={{ padding:"12px 14px", borderBottom:`1px solid ${C.w05}`, fontSize:13, color:C.w90 }}>{room.capacite} pers.</td>
                                  <td style={{ padding:"12px 14px", borderBottom:`1px solid ${C.w05}`, fontSize:13, color:C.cyan }}>{room.client||"—"}</td>
                                  <td style={{ padding:"12px 14px", borderBottom:`1px solid ${C.w05}` }}>
                                    <div style={{ display:"flex", gap:6 }}>
                                      <button className="rc-action" onClick={e=>{ e.stopPropagation(); setEditRoom(room); setModalRoom(true); }} style={{ padding:"5px 10px", borderRadius:6, border:`1px solid ${C.w10}`, background:C.w05, color:C.w60, fontSize:11, cursor:"pointer", display:"flex", alignItems:"center", gap:4, transition:"all .2s" }}>
                                        <Ico.Edit/>Éditer
                                      </button>
                                      <button className="rc-action" onClick={e=>{ e.stopPropagation(); openMaint(room.id); }} style={{ padding:"5px 10px", borderRadius:6, border:`1px solid ${C.w10}`, background:C.w05, color:C.w60, fontSize:11, cursor:"pointer", display:"flex", alignItems:"center", gap:4, transition:"all .2s" }}>
                                        <Ico.Wrench/>Maint.
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                )}
              </>
            )}
          </div>
        </main>

        <DetailPanel
          room={selRoom}
          type={selType}
          hist={selHist}
          open={Boolean(selectedId)}
          onClose={()=>setSelectedId(null)}
          onChangeEtat={handleChangeEtat}
          onEdit={openEdit}
          onAskDelete={()=>setModalDel(true)}
          onMaint={openMaint}
        />
      </div>

      <ModalChambre
        open={modalRoom}
        onClose={()=>{ setModalRoom(false); setEditRoom(null); }}
        room={editRoom}
        onSave={handleSaveRoom}
        types={roomTypes}
      />
      <ModalMaintenance
        open={modalMaint}
        onClose={()=>{ setModalMaint(false); setMaintTarget(null); }}
        room={rooms.find(r=>r.id===maintTarget)||null}
        onSave={handleSaveMaint}
      />
      <ModalConfirm
        open={modalDel}
        onClose={()=>setModalDel(false)}
        onConfirm={handleDeleteRoom}
        roomNumero={selRoom?.numero||""}
      />

      <Toast msg={toast.msg} type={toast.type} visible={toast.visible}/>
    </>
  );
}


