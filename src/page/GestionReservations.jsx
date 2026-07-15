/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║   HÔTEL MAMFOUO GLOIRE — MODULE : GESTION DES RÉSERVATIONS      ║
 * ║   React JSX · Connecté au backend .NET (ReservationsController) ║
 * ║   Responsive : sidebar drawer, grilles fluides, panneaux plein  ║
 * ║   écran sur mobile — mêmes patterns que GestionChambres.jsx     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 *  Usage :
 *    import GestionReservations from './GestionReservations';
 *    <GestionReservations/>
 */

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import ScanCNI from "./ScanCNI";

/* ─────────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS — identiques à GestionChambres.jsx / GestionClients.jsx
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
// Voir commentaire détaillé dans GestionChambres.jsx : l'URL s'adapte à
// l'hôte courant pour fonctionner aussi bien en localhost qu'en accès
// réseau (ex: test depuis un téléphone via l'IP du PC).
const API_BASE_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5125/api`;

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
};

/* ─────────────────────────────────────────────────────────────────────────────
   Mapping TYPE / STATUT (front lowercase) <-> enums C# exacts
   ⚠️ Les noms DOIVENT matcher exactement (insensible à la casse) :
      TypeReservation   : Nuitee, Sieste
      StatutReservation : EnAttente, Confirmee, EnCours, Terminee, Annulee
───────────────────────────────────────────────────────────────────────────── */
const TYPE_TO_BACKEND = { nuitee: "Nuitee", sieste: "Sieste" };
const TYPES = {
  nuitee: { label:"Nuitée", color:C.cyan,   bg:"rgba(0,180,255,.15)",  border:"rgba(0,180,255,.3)"  },
  sieste: { label:"Sieste", color:C.orange, bg:"rgba(245,166,35,.15)", border:"rgba(245,166,35,.3)" },
};

const STATUT_TO_BACKEND = {
  enattente: "EnAttente", confirmee: "Confirmee", encours: "EnCours",
  terminee: "Terminee", annulee: "Annulee",
};
const STATUTS = {
  enattente: { label:"En attente", color:C.orange, bg:"rgba(245,166,35,.15)",  border:"rgba(245,166,35,.3)"  },
  confirmee: { label:"Confirmée",  color:C.cyan,   bg:"rgba(0,180,255,.15)",   border:"rgba(0,180,255,.3)"   },
  encours:   { label:"En cours",   color:C.violet, bg:"rgba(167,139,250,.15)", border:"rgba(167,139,250,.3)" },
  terminee:  { label:"Terminée",   color:C.green,  bg:"rgba(0,201,122,.15)",   border:"rgba(0,201,122,.3)"   },
  annulee:   { label:"Annulée",    color:C.red,    bg:"rgba(231,76,60,.15)",   border:"rgba(231,76,60,.3)"   },
};

/* ─────────────────────────────────────────────────────────────────────────────
   UTILITAIRES
───────────────────────────────────────────────────────────────────────────── */
const fmtDate = (d) => {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date)) return "—";
  return date.toLocaleDateString("fr-FR");
};
const fmtMoney = (n) => {
  if (n === null || n === undefined) return "—";
  return Number(n).toLocaleString("fr-FR") + " XAF";
};
const nbNuits = (debut, fin) => {
  const d1 = new Date(debut), d2 = new Date(fin);
  if (isNaN(d1) || isNaN(d2)) return 0;
  return Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
};
// Convertit une Date JS en string "YYYY-MM-DDTHH:mm" pour <input type="datetime-local">
const toLocalInputValue = (d) => {
  if (!d) return "";
  const date = new Date(d);
  if (isNaN(date)) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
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
   GLOBAL STYLES — base identique à GestionChambres.jsx + responsive complet
───────────────────────────────────────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Outfit:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin:0; padding:0; }
  html, body, #root { width:100%; height:100%; margin:0; padding:0; overflow:hidden; }
  body { background:#060e2b; font-family:'Outfit',sans-serif; }
  input,select,textarea,button { font-family:'Outfit',sans-serif; }
  ::-webkit-scrollbar { width:5px; height:5px; }
  ::-webkit-scrollbar-track { background:transparent; }
  ::-webkit-scrollbar-thumb { background:rgba(0,180,255,.3); border-radius:3px; }
  @keyframes mopen {
    from { opacity:0; transform:translateY(18px) scale(.97); }
    to   { opacity:1; transform:translateY(0)    scale(1);   }
  }
  .res-card:hover  { transform:translateY(-2px) !important; box-shadow:0 14px 36px rgba(0,0,0,.55) !important; border-color:rgba(0,180,255,.35) !important; }
  .nav-item:hover  { background:rgba(255,255,255,.1) !important; color:rgba(255,255,255,.9) !important; }
  .rc-action:hover { background:rgba(255,255,255,.12) !important; color:rgba(255,255,255,.9) !important; }
  .sbtn-hover:hover{ transform:translateY(-1px); box-shadow:0 8px 22px rgba(0,180,255,.45) !important; }
  tr:hover td      { background:rgba(0,180,255,.04) !important; }

  /* ════════════ RESPONSIVE — identique au pattern GestionChambres.jsx ════════════ */
  .app-shell { position:fixed; inset:0; display:flex; width:100vw; height:100vh; overflow:hidden; }
  .sidebar-wrap { flex-shrink:0; }
  .burger-btn { display:none; }
  .sidebar-backdrop { display:none; }

  @media (max-width: 900px) {
    .app-shell { position:relative; }
    .sidebar-wrap {
      position:fixed; top:0; left:0; bottom:0; z-index:500;
      transform:translateX(-100%);
      transition:transform .28s cubic-bezier(.22,1,.36,1);
    }
    .sidebar-wrap.open { transform:translateX(0); }
    .burger-btn {
      display:flex; align-items:center; justify-content:center;
      width:36px; height:36px; border-radius:8px; flex-shrink:0;
      background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.12);
      color:#fff; cursor:pointer;
    }
    .sidebar-backdrop.open {
      display:block; position:fixed; inset:0; z-index:450;
      background:rgba(0,0,0,.55); backdrop-filter:blur(2px);
    }
  }

  @media (max-width: 640px) {
    .topbar { flex-wrap:wrap; gap:10px !important; padding:12px 14px !important; }
    .topbar-actions { width:100%; justify-content:space-between; }
    .search-box { flex:1; min-width:0; }
    .search-box input { width:100% !important; }
    .btn-label { display:none; }
    .main-content { padding:12px !important; }
  }

  .kpi-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
  @media (max-width: 900px) { .kpi-grid { grid-template-columns:repeat(2,1fr); } }
  @media (max-width: 460px) { .kpi-grid { grid-template-columns:1fr; } }

  @media (max-width: 640px) {
    .filters-row { overflow-x:auto; flex-wrap:nowrap !important; padding-bottom:4px; }
    .filters-row::-webkit-scrollbar { height:0; }
    .view-toggle { margin-left:0 !important; }
  }

  /* --- Cartes réservation : passent en empilement vertical sous 700px --- */
  @media (max-width: 700px) {
    .res-card { flex-wrap:wrap !important; gap:10px !important; }
    .res-card .res-dates, .res-card .res-price, .res-card .res-status { flex:1 1 auto !important; min-width:120px; text-align:left !important; }
  }

  @media (max-width: 760px) {
    .detail-panel { width:100vw !important; }
  }

  @media (max-width: 600px) {
    .modal-box { width:96vw !important; max-height:92vh !important; }
    .form-grid-2 { grid-template-columns:1fr !important; }
  }

  .table-scroll { overflow-x:auto; -webkit-overflow-scrolling:touch; }
`;

/* ─────────────────────────────────────────────────────────────────────────────
   ICÔNES SVG
───────────────────────────────────────────────────────────────────────────── */
const Ico = {
  Menu      : ()=><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  Dashboard : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  Bed       : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  Calendar  : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  Users     : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  Wrench    : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>,
  Money     : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>,
  Plus      : ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Search    : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Edit      : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4 13-13z"/></svg>,
  Trash     : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>,
  X         : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Check     : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Grid      : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  List      : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  Arrow     : ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  History   : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102 2"/></svg>,
  Alert     : ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  User      : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>,
  Hotel     : ()=><svg width="20" height="20" viewBox="0 0 48 48" fill="none"><polygon points="7,39 18,20 29,39" fill="rgba(0,180,255,.22)" stroke="#00b4ff" strokeWidth="1.5"/><polygon points="17,39 30,15 43,39" fill="rgba(14,42,138,.38)" stroke="#1e5fc8" strokeWidth="1.5"/><rect x="21" y="22" width="10" height="9" rx="1" fill="#1e5fc8" stroke="#00b4ff" strokeWidth="1"/><polygon points="19.5,23 25.5,16.5 31.5,23" fill="#00b4ff"/><rect x="24" y="26" width="3" height="5" rx=".5" fill="#060e2b"/></svg>,
  Check2    : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Flag      : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>,
  Ban       : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>,
};

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Chip type / statut
───────────────────────────────────────────────────────────────────────────── */
function Chip({ map, value, size="sm" }) {
  const s = map[value] || { label:value, color:C.w60, bg:C.w05, border:C.w10 };
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:size==="lg"?"6px 14px":"3px 10px", borderRadius:20, fontSize:size==="lg"?13:11, fontWeight:500, background:s.bg, color:s.color, border:`1px solid ${s.border}`, whiteSpace:"nowrap" }}>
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
      <div className="modal-box" style={{ background:"linear-gradient(145deg,#0d1e5e,#060e2b)", border:"1px solid rgba(0,180,255,.28)", borderRadius:18, width:`min(${width}px,94vw)`, maxHeight:"90vh", overflowY:"auto", boxShadow:"0 40px 80px rgba(0,0,0,.7)", animation:"mopen .3s cubic-bezier(.22,1,.36,1)" }}>
        <div style={{ padding:"20px 24px 16px", borderBottom:`1px solid ${C.w10}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <h2 style={{ fontFamily:"'Cinzel',serif", fontSize:17, fontWeight:600, color:C.w90, margin:0 }}>
            {title} <span style={{ color:C.cyan }}>{accent}</span>
          </h2>
          <button onClick={onClose} style={{ background:C.w10, border:"none", width:30, height:30, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:C.w60 }}><Ico.X/></button>
        </div>
        <div style={{ padding:"20px 24px" }}>{children}</div>
        {footer && <div style={{ padding:"14px 24px", borderTop:`1px solid ${C.w10}`, display:"flex", justifyContent:"flex-end", gap:10, flexWrap:"wrap" }}>{footer}</div>}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   STYLES partagés pour formulaires
───────────────────────────────────────────────────────────────────────────── */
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
   COMPOSANT : Modal Réservation (création / édition)
───────────────────────────────────────────────────────────────────────────── */
function ModalReservation({ open, onClose, reservation, clients, chambres, onSave, onValidationError }) {
  const isEdit = Boolean(reservation);
  const blank = { clientId:"", chambreId:"", type:"nuitee", dateDebut:"", dateFin:"", montant:"", statut:"enattente" };
  const [form, setForm] = useState(blank);
  const [showScan, setShowScan] = useState(false);
  const [scanDone, setScanDone] = useState(false);

  useEffect(()=>{
    if (reservation) {
      setForm({
        clientId: reservation.clientId || "",
        chambreId: reservation.chambreId || "",
        type: (reservation.type || "nuitee").toLowerCase(),
        dateDebut: toLocalInputValue(reservation.dateDebut),
        dateFin: toLocalInputValue(reservation.dateFin),
        montant: reservation.montant ?? "",
        statut: (reservation.statut || "enattente").toLowerCase(),
      });
    } else {
      setForm(blank);
      setShowScan(false);
      setScanDone(false);
    }
  },[reservation, open]); // eslint-disable-line

  /* Quand le scan OCR réussit : on cherche le client correspondant dans la
     liste chargée (par numéro CNI) et on le pré-sélectionne dans le select. */
  const handleScanSuccess = useCallback((data) => {
    setShowScan(false);
    setScanDone(true);
    if (data.numero) {
      const client = clients.find(c =>
        c.numeroCNI === data.numero ||
        (c.nom?.toLowerCase() === data.nom?.toLowerCase() &&
         c.prenom?.toLowerCase() === data.prenom?.toLowerCase())
      );
      if (client) {
        setForm(f => ({ ...f, clientId: client.id }));
      }
    }
  }, [clients]);

  const s = (k) => (ev) => setForm(p=>({...p,[k]:ev.target.value}));
  const g2 = { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 };

  const chambreChoisie = chambres.find(c => c.id === form.chambreId);
  const apercuMontant = useMemo(() => {
    if (!chambreChoisie || !form.dateDebut || !form.dateFin) return null;
    const nuits = nbNuits(form.dateDebut, form.dateFin);
    const prixUnitaire = form.type === "sieste" ? chambreChoisie.prixSieste : chambreChoisie.prixNuitee;
    return prixUnitaire * (form.type === "sieste" ? 1 : nuits);
  }, [chambreChoisie, form.dateDebut, form.dateFin, form.type]);

  const save = () => {
    const manquants = [];
    if (!form.clientId)  manquants.push("Client");
    if (!form.chambreId) manquants.push("Chambre");
    if (!form.dateDebut) manquants.push("Date d'arrivée");
    if (!form.dateFin)   manquants.push("Date de départ");

    if (manquants.length > 0) {
      if (onValidationError) {
        onValidationError(`Champ(s) requis manquant(s) : ${manquants.join(", ")}`);
      }
      return;
    }

    if (new Date(form.dateFin) <= new Date(form.dateDebut)) {
      if (onValidationError) {
        onValidationError("La date de départ doit être après la date d'arrivée.");
      }
      return;
    }

    onSave(form);
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit?"Modifier":"Nouvelle"} accent={isEdit?`Réservation ${reservation?.numero||""}`:"Réservation"} width={660}
      footer={<><button style={BTN_CANCEL} onClick={onClose}>Annuler</button><button style={BTN_SAVE} className="sbtn-hover" onClick={save}><Ico.Arrow/>Enregistrer</button></>}>

      {/* ── BLOC SCAN CNI (uniquement à la création) ── */}
      {!isEdit && (
        <div style={{ marginBottom:16 }}>
          {!showScan ? (
            <div style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 14px", background:"rgba(0,180,255,.07)", border:"1px solid rgba(0,180,255,.22)", borderRadius:10 }}>
              <span style={{ fontSize:22 }}>📷</span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:500, color:"#fff" }}>
                  {scanDone ? "✅ Scan effectué — client pré-sélectionné si trouvé" : "Accélérez la saisie avec le scan automatique"}
                </div>
                <div style={{ fontSize:11.5, color:"rgba(255,255,255,.6)", marginTop:2 }}>
                  {scanDone ? "Vérifiez le client sélectionné ci-dessous et complétez les dates." : "Photographiez la CNI ou le passeport du client pour remplir automatiquement."}
                </div>
              </div>
              {!scanDone && (
                <button
                  onClick={()=>setShowScan(true)}
                  style={{ padding:"8px 14px", borderRadius:8, background:`linear-gradient(135deg,#1e5fc8,#00b4ff)`, border:"none", color:"#fff", fontSize:12.5, fontWeight:500, cursor:"pointer", whiteSpace:"nowrap" }}
                >
                  Scanner le document
                </button>
              )}
              {scanDone && (
                <button
                  onClick={()=>{ setShowScan(true); setScanDone(false); }}
                  style={{ padding:"8px 14px", borderRadius:8, background:"rgba(255,255,255,.08)", border:"1px solid rgba(255,255,255,.15)", color:"rgba(255,255,255,.7)", fontSize:12.5, cursor:"pointer", whiteSpace:"nowrap" }}
                >
                  Rescanner
                </button>
              )}
            </div>
          ) : (
            <ScanCNI
              onScanSuccess={handleScanSuccess}
              onClose={()=>setShowScan(false)}
              typeDocument="CNI"
            />
          )}
        </div>
      )}

      <div style={SEC}>Client & Chambre</div>
      <div className="form-grid-2" style={g2}>
        <FLabel label="Client *">
          <select style={INP} value={form.clientId} onChange={s("clientId")}>
            <option value="">Sélectionner un client…</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.prenom} {c.nom} — {c.numeroCNI}</option>)}
          </select>
        </FLabel>
        <FLabel label="Chambre *">
          <select style={INP} value={form.chambreId} onChange={s("chambreId")}>
            <option value="">Sélectionner une chambre…</option>
            {chambres.map(c => <option key={c.id} value={c.id}>{c.numero} — {c.typeChambreNom || ""}</option>)}
          </select>
        </FLabel>
      </div>

      <div style={SEC}>Période & Type</div>
      <div className="form-grid-2" style={g2}>
        <FLabel label="Arrivée *"><input style={INP} type="datetime-local" value={form.dateDebut} onChange={s("dateDebut")}/></FLabel>
        <FLabel label="Départ *"><input style={INP} type="datetime-local" value={form.dateFin} onChange={s("dateFin")}/></FLabel>
        <FLabel label="Type de séjour">
          <select style={INP} value={form.type} onChange={s("type")}>
            <option value="nuitee">Nuitée</option>
            <option value="sieste">Sieste</option>
          </select>
        </FLabel>
        <FLabel label="Statut">
          <select style={INP} value={form.statut} onChange={s("statut")}>
            <option value="enattente">En attente</option>
            <option value="confirmee">Confirmée</option>
            <option value="encours">En cours</option>
            <option value="terminee">Terminée</option>
            <option value="annulee">Annulée</option>
          </select>
        </FLabel>
      </div>

      <div style={SEC}>Tarification</div>
      <div className="form-grid-2" style={g2}>
        <FLabel label="Montant (XAF) — laisser vide pour calcul auto">
          <input style={INP} type="number" value={form.montant} onChange={s("montant")} placeholder={apercuMontant ? `Suggéré : ${fmtMoney(apercuMontant)}` : "ex: 88000"}/>
        </FLabel>
        <FLabel label="Aperçu calculé">
          <div style={{ ...INP, display:"flex", alignItems:"center", color:C.orange, fontWeight:600, background:"rgba(245,166,35,.08)" }}>
            {apercuMontant ? fmtMoney(apercuMontant) : "—"}
          </div>
        </FLabel>
      </div>
    </Modal>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Modal Confirm suppression
───────────────────────────────────────────────────────────────────────────── */
function ModalConfirm({ open, onClose, onConfirm, resNumero }) {
  return (
    <Modal open={open} onClose={onClose} title="Supprimer la" accent={`réservation ${resNumero}`} width={420}
      footer={<><button style={BTN_CANCEL} onClick={onClose}>Annuler</button><button style={BTN_DANGER} onClick={()=>{ onConfirm(); onClose(); }}>Oui, supprimer</button></>}>
      <p style={{ fontSize:14, color:C.w60, lineHeight:1.7 }}>
        Cette action est <span style={{ color:C.red, fontWeight:600 }}>irréversible</span>. La réservation <strong style={{ color:C.w90 }}>{resNumero}</strong> sera supprimée définitivement.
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
   COMPOSANT : Carte réservation (vue liste)
───────────────────────────────────────────────────────────────────────────── */
function ReservationCard({ res, selected, onSelect, onEdit, onDelete }) {
  const nuits = nbNuits(res.dateDebut, res.dateFin);
  return (
    <div className="res-card" onClick={()=>onSelect(res.id)} style={{ display:"flex", alignItems:"center", gap:16, background:"rgba(10,20,60,.7)", border:`1px solid ${selected?C.cyan:C.w10}`, borderRadius:14, padding:"14px 18px", cursor:"pointer", transition:"all .25s", boxShadow:selected?"0 0 0 2px rgba(0,180,255,.2)":"none" }}>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
          <span style={{ fontSize:13.5, fontWeight:600, color:C.cyan }}>{res.numero}</span>
          <Chip map={TYPES} value={(res.type||"").toLowerCase()}/>
        </div>
        <div style={{ fontSize:14, color:C.w90, fontWeight:500 }}>{res.clientNom}</div>
        <div style={{ fontSize:11.5, color:C.w60, marginTop:2 }}>Chambre {res.chambreNumero} · {res.clientTelephone || ""}</div>
      </div>
      <div className="res-dates" style={{ textAlign:"right", flexShrink:0 }}>
        <div style={{ fontSize:12.5, color:C.w90 }}>{fmtDate(res.dateDebut)} → {fmtDate(res.dateFin)}</div>
        <div style={{ fontSize:11, color:C.w60, marginTop:2 }}>{nuits} {res.type?.toLowerCase()==="sieste" ? "" : (nuits>1?"nuits":"nuit")}</div>
      </div>
      <div className="res-price" style={{ textAlign:"right", flexShrink:0, minWidth:90 }}>
        <div style={{ fontSize:14, color:C.orange, fontWeight:600 }}>{fmtMoney(res.montant)}</div>
      </div>
      <div className="res-status" style={{ flexShrink:0 }}>
        <Chip map={STATUTS} value={(res.statut||"").toLowerCase()}/>
      </div>
      <div style={{ display:"flex", gap:6, flexShrink:0 }}>
        <button className="rc-action" onClick={e=>{ e.stopPropagation(); onEdit(res.id); }} style={{ padding:"7px 9px", borderRadius:6, border:`1px solid ${C.w10}`, background:C.w05, color:C.w60, cursor:"pointer", display:"flex", alignItems:"center" }}><Ico.Edit/></button>
        <button className="rc-action" onClick={e=>{ e.stopPropagation(); onDelete(res.id); }} style={{ padding:"7px 9px", borderRadius:6, border:`1px solid ${C.w10}`, background:C.w05, color:C.w60, cursor:"pointer", display:"flex", alignItems:"center" }}><Ico.Trash/></button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Panneau latéral de détail
───────────────────────────────────────────────────────────────────────────── */
function DetailPanel({ res, open, onClose, onEdit, onAskDelete, onConfirmer, onAnnuler, onTerminer }) {
  if(!res) return null;
  const nuits = nbNuits(res.dateDebut, res.dateFin);
  const D_ROW = { display:"flex", justifyContent:"space-between", padding:"9px 0", borderBottom:`1px solid ${C.w05}`, fontSize:13 };
  const SECT  = { fontSize:10.5, textTransform:"uppercase", letterSpacing:".9px", color:"rgba(0,180,255,.75)", margin:"14px 0 8px", fontWeight:600 };
  const ABTN  = { padding:"9px 6px", borderRadius:8, border:`1px solid ${C.w10}`, background:C.w05, color:C.w60, fontSize:11.5, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:5, transition:"all .2s", fontFamily:"'Outfit',sans-serif" };

  return (
    <div className="detail-panel" style={{ position:"fixed", right:0, top:0, bottom:0, width:320, background:"linear-gradient(180deg,#0d1e5e,#060e2b)", borderLeft:"1px solid rgba(0,180,255,.2)", zIndex:400, display:"flex", flexDirection:"column", overflowY:"auto", transform:open?"translateX(0)":"translateX(100%)", transition:"transform .3s cubic-bezier(.22,1,.36,1)" }}>

      <div style={{ padding:20, borderBottom:`1px solid ${C.w10}`, display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexShrink:0 }}>
        <div>
          <div style={{ fontFamily:"'Cinzel',serif", fontSize:18, color:C.cyan }}>{res.numero}</div>
          <div style={{ fontSize:12, color:C.w60, marginTop:2 }}>{res.clientNom}</div>
        </div>
        <button onClick={onClose} style={{ background:C.w10, border:"none", width:30, height:30, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:C.w60, flexShrink:0 }}><Ico.X/></button>
      </div>

      <div style={{ padding:"16px 20px", flex:1 }}>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
          <Chip map={STATUTS} value={(res.statut||"").toLowerCase()} size="lg"/>
          <Chip map={TYPES} value={(res.type||"").toLowerCase()} size="lg"/>
        </div>

        <div style={SECT}>Séjour</div>
        {[
          ["Chambre",      res.chambreNumero],
          ["Arrivée",      fmtDate(res.dateDebut)],
          ["Départ",       fmtDate(res.dateFin)],
          ["Durée",        `${nuits} ${nuits>1?"nuits":"nuit"}`],
          ["Montant",      fmtMoney(res.montant)],
        ].map(([k,v])=>(
          <div key={k} style={D_ROW}>
            <span style={{ color:C.w60 }}>{k}</span>
            <span style={{ color:k==="Montant"?C.orange:C.w90, fontWeight:k==="Montant"?600:500, textAlign:"right" }}>{v}</span>
          </div>
        ))}

        <div style={SECT}>Client</div>
        {[
          ["Nom",       res.clientNom],
          ["Téléphone", res.clientTelephone || "—"],
        ].map(([k,v])=>(
          <div key={k} style={D_ROW}>
            <span style={{ color:C.w60 }}>{k}</span>
            <span style={{ color:C.w90, fontWeight:500, textAlign:"right" }}>{v}</span>
          </div>
        ))}

        <div style={SECT}>Dates système</div>
        {[
          ["Créée le",       fmtDate(res.dateCreation)],
          ["Mise à jour le", fmtDate(res.updatedAt)],
        ].map(([k,v])=>(
          <div key={k} style={D_ROW}>
            <span style={{ color:C.w60 }}>{k}</span>
            <span style={{ color:C.w90, fontWeight:500, textAlign:"right" }}>{v}</span>
          </div>
        ))}
      </div>

      <div style={{ padding:"14px 20px", borderTop:`1px solid ${C.w10}`, flexShrink:0 }}>
        <div style={{ fontSize:10.5, textTransform:"uppercase", letterSpacing:".8px", color:C.w60, marginBottom:9, fontWeight:500 }}>Actions rapides</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7, marginBottom:8 }}>
          <button onClick={onConfirmer} style={{ ...ABTN, borderColor:"rgba(0,180,255,.3)", color:C.cyan }}><Ico.Check2/>Confirmer</button>
          <button onClick={onTerminer}  style={{ ...ABTN, borderColor:"rgba(0,201,122,.3)", color:C.green }}><Ico.Flag/>Terminer</button>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7, marginBottom:8 }}>
          <button onClick={onEdit} style={ABTN}><Ico.Edit/>Modifier</button>
          <button onClick={onAnnuler} style={{ ...ABTN, borderColor:"rgba(231,76,60,.3)", color:"rgba(231,76,60,.8)" }}><Ico.Ban/>Annuler</button>
        </div>
        <button onClick={onAskDelete} style={{ ...ABTN, width:"100%", borderColor:"rgba(231,76,60,.3)", color:"rgba(231,76,60,.8)" }}><Ico.Trash/>Supprimer la réservation</button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Sidebar de navigation
───────────────────────────────────────────────────────────────────────────── */
const ROUTES = {
  dashboard:    "/chambres",
  chambres:     "/chambres",
  reservations: "/reservations",
  clients:      "/clients",
  housekeeping: "/chambres",
  maintenance:  "/chambres",
  facturation:  "/chambres",
};

function Sidebar({ active, navigate, onClose }) {
  const items = [
    { id:"dashboard",    label:"Dashboard",    icon:<Ico.Dashboard/> },
    { id:"chambres",     label:"Chambres",     icon:<Ico.Bed/>       },
    { id:"reservations", label:"Réservations", icon:<Ico.Calendar/>  },
    { id:"clients",      label:"Clients",      icon:<Ico.Users/>     },
    { id:"maintenance",  label:"Maintenance",  icon:<Ico.Wrench/>    },
    { id:"facturation",  label:"Facturation",  icon:<Ico.Money/>     },
  ];
  return (
    <aside className="app-sidebar" style={{ width:220, height:"100%", background:"linear-gradient(180deg,#0a1a5c 0%,#060e2b 100%)", borderRight:"1px solid rgba(0,180,255,.15)", display:"flex", flexDirection:"column", flexShrink:0 }}>
      <div style={{ padding:"22px 18px 18px", borderBottom:"1px solid rgba(0,180,255,.12)", display:"flex", alignItems:"center", gap:10 }}>
        <div style={{ width:36, height:36, borderRadius:"50%", background:"linear-gradient(135deg,rgba(0,180,255,.3),rgba(14,42,138,.6))", border:"1px solid rgba(0,180,255,.4)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
          <Ico.Hotel/>
        </div>
        <div style={{ fontFamily:"'Cinzel',serif", fontSize:10.5, color:C.w90, letterSpacing:1.5, lineHeight:1.4, flex:1 }}>
          HÔTEL<br/><span style={{ color:C.orange }}>MAMFOUO GLOIRE</span>
        </div>
        {onClose && (
          <button onClick={onClose} style={{ background:C.w10, border:"none", width:28, height:28, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:C.w60, flexShrink:0 }}>
            <Ico.X/>
          </button>
        )}
      </div>
      <nav style={{ padding:"16px 10px", flex:1, overflowY:"auto" }}>
        <div style={{ fontSize:10, color:"rgba(255,255,255,.3)", letterSpacing:1.5, textTransform:"uppercase", padding:"0 8px", marginBottom:6 }}>Menu</div>
        {items.map(it=>{
          const on = it.id===active;
          return (
            <div
              key={it.id}
              className="nav-item"
              onClick={()=>{ if (navigate) navigate(ROUTES[it.id] || "/chambres"); }}
              style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderRadius:8, cursor:navigate?"pointer":"default", fontSize:13, marginBottom:2, transition:"all .2s", color:on?C.cyan:C.w60, background:on?"linear-gradient(135deg,rgba(0,180,255,.2),rgba(30,95,200,.2))":"transparent", border:on?"1px solid rgba(0,180,255,.25)":"1px solid transparent" }}
            >
              {it.icon}{it.label}
            </div>
          );
        })}
      </nav>
      <div style={{ padding:"14px 16px", borderTop:"1px solid rgba(0,180,255,.12)", display:"flex", alignItems:"center", gap:10 }}>
        <div style={{ width:32, height:32, borderRadius:"50%", background:`linear-gradient(135deg,${C.bmid},${C.cyan})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:600, color:"#fff", flexShrink:0 }}>AD</div>
        <div>
          <div style={{ fontSize:12, color:C.w90, fontWeight:500 }}>Admin</div>
          <div style={{ fontSize:10.5, color:C.w60 }}>Administrateur</div>
        </div>
      </div>
    </aside>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Empty state
───────────────────────────────────────────────────────────────────────────── */
function Empty() {
  return (
    <div style={{ textAlign:"center", padding:"52px 20px", color:C.w60 }}>
      <div style={{ opacity:.3, marginBottom:12, display:"flex", justifyContent:"center" }}><Ico.Calendar/></div>
      <p style={{ fontSize:14 }}>Aucune réservation trouvée pour ces critères</p>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT PRINCIPAL : GestionReservations
───────────────────────────────────────────────────────────────────────────── */
export default function GestionReservations() {
  const navigate = useNavigate();

  /* ── State ─────────────────────────────────────────────────────────────── */
  const [reservations, setReservations] = useState([]);
  const [clients,      setClients]      = useState([]);
  const [chambres,     setChambres]     = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [selectedId,   setSelectedId]   = useState(null);
  const [search,       setSearch]       = useState("");
  const [statutFilter, setStatutFilter] = useState("");
  const [modalRes,     setModalRes]     = useState(false);
  const [modalDel,     setModalDel]     = useState(false);
  const [editRes,      setEditRes]      = useState(null);
  const [sidebarOpen,  setSidebarOpen]  = useState(false);
  const [toast,        showToast]       = useToast();
  const pendingDeleteId = useRef(null);

  /* ── 1. CHARGEMENT DES DONNÉES (GET) ──────────────────────────────────── */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [resRes, clientsRes, chambresRes] = await Promise.all([
        fetch(`${API_BASE_URL}/Reservations`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE_URL}/Clients`,       { headers: getAuthHeaders() }),
        fetch(`${API_BASE_URL}/Chambres`,      { headers: getAuthHeaders() }),
      ]);

      if (resRes.ok) setReservations(await resRes.json());
      else showToast("Impossible de charger les réservations.", "error");

      if (clientsRes.ok) setClients(await clientsRes.json());
      if (chambresRes.ok) setChambres(await chambresRes.json());
    } catch (err) {
      showToast("Erreur réseau lors du chargement.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ── Sélection ─────────────────────────────────────────────────────────── */
  const selRes = useMemo(()=>reservations.find(r=>r.id===selectedId)||null, [reservations,selectedId]);

  /* ── KPIs ──────────────────────────────────────────────────────────────── */
  const kpis = useMemo(()=>{
    const t = reservations.length;
    const enAttente = reservations.filter(r=>(r.statut||"").toLowerCase()==="enattente").length;
    const confirmees = reservations.filter(r=>(r.statut||"").toLowerCase()==="confirmee").length;
    const revenuTotal = reservations
      .filter(r=>(r.statut||"").toLowerCase()!=="annulee")
      .reduce((sum,r)=> sum + (Number(r.montant)||0), 0);
    return { total:t, enAttente, confirmees, revenuTotal };
  },[reservations]);

  /* ── Filtrage ──────────────────────────────────────────────────────────── */
  const filtered = useMemo(()=>reservations.filter(r=>{
    if(statutFilter && (r.statut||"").toLowerCase()!==statutFilter) return false;
    if(search){
      const q=search.toLowerCase();
      const full = `${r.numero||""} ${r.clientNom||""} ${r.chambreNumero||""} ${r.clientTelephone||""}`.toLowerCase();
      if(!full.includes(q)) return false;
    }
    return true;
  }),[reservations,statutFilter,search]);

  /* ── 2. ACTION : SAUVEGARDER OU MODIFIER UNE RÉSERVATION (POST / PUT) ──── */
  const handleSaveReservation = useCallback(async (data) => {
    try {
      const isEdit = Boolean(editRes && editRes.id);
      const url = isEdit ? `${API_BASE_URL}/Reservations/${editRes.id}` : `${API_BASE_URL}/Reservations`;

      // ⚠️ Le contrôleur attend [FromBody] ReservationDto dto SANS wrapper, avec
      // Type/Statut en string exacte ("Nuitee","EnAttente"...) — voir le mapping
      // TYPE_TO_BACKEND / STATUT_TO_BACKEND définis en haut du fichier.
      const payload = {
        id: isEdit ? editRes.id : null,
        clientId: data.clientId,
        chambreId: data.chambreId,
        type: TYPE_TO_BACKEND[data.type] || "Nuitee",
        dateDebut: data.dateDebut,
        dateFin: data.dateFin,
        montant: data.montant === "" ? null : Number(data.montant),
        statut: STATUT_TO_BACKEND[data.statut] || "EnAttente",
      };

      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const raw = await res.text();
        let message = raw;
        try {
          const parsed = JSON.parse(raw);
          message = parsed.title || parsed.message || parsed.detail || raw;
        } catch {
          message = res.status === 500
            ? "Erreur serveur (500) — vérifiez la console backend."
            : `Erreur ${res.status} — ${raw || res.statusText}`;
        }
        throw new Error(message);
      }

      showToast(isEdit ? "Réservation mise à jour" : "Réservation créée avec succès", "success");
      await fetchData();
      setEditRes(null);
      setModalRes(false);
    } catch (err) {
      showToast("Erreur : " + err.message, "error");
    }
  }, [editRes, fetchData, showToast]);

  /* ── 3. ACTIONS RAPIDES : confirmer / annuler / terminer (PATCH sans body) ── */
  const patchAction = useCallback(async (id, action, successMsg) => {
    try {
      const res = await fetch(`${API_BASE_URL}/Reservations/${id}/${action}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        showToast(successMsg, "success");
        await fetchData();
      } else {
        showToast("Action impossible sur cette réservation.", "error");
      }
    } catch {
      showToast("Erreur réseau.", "error");
    }
  }, [fetchData, showToast]);

  const handleConfirmer = useCallback(() => { if (selectedId) patchAction(selectedId, "confirmer", "Réservation confirmée"); }, [selectedId, patchAction]);
  const handleAnnuler   = useCallback(() => { if (selectedId) patchAction(selectedId, "annuler", "Réservation annulée"); }, [selectedId, patchAction]);
  const handleTerminer  = useCallback(() => { if (selectedId) patchAction(selectedId, "terminer", "Réservation terminée"); }, [selectedId, patchAction]);

  /* ── 4. ACTION : SUPPRIMER (DELETE) ───────────────────────────────────── */
  const handleDeleteReservation = useCallback(async () => {
    const id = pendingDeleteId.current || selectedId;
    if (!id) return;
    try {
      const res = await fetch(`${API_BASE_URL}/Reservations/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        showToast("Réservation supprimée", "success");
        setSelectedId(null);
        await fetchData();
      } else {
        showToast("Impossible de supprimer cette réservation.", "error");
      }
    } catch {
      showToast("Erreur réseau lors de la suppression.", "error");
    }
  }, [selectedId, fetchData, showToast]);

  const askDelete = useCallback((id) => {
    pendingDeleteId.current = id || selectedId;
    setModalDel(true);
  }, [selectedId]);

  /* ── Helpers ───────────────────────────────────────────────────────────── */
  const openAdd  = useCallback(()=>{ setEditRes(null); setModalRes(true); },[]);
  const selectRes = useCallback((id)=> setSelectedId(id), []);
  const closeDetail = useCallback(()=> setSelectedId(null), []);

  const deleteTargetNumero = useMemo(() => {
    const id = pendingDeleteId.current || selectedId;
    const r = reservations.find(x => x.id === id);
    return r ? r.numero : "";
  }, [reservations, selectedId, modalDel]);

  /* ── Render ────────────────────────────────────────────────────────────── */
  return (
    <>
      <style>{GLOBAL_CSS}</style>

      <div className="app-shell" style={{ fontFamily:"'Outfit',sans-serif", background:C.bdark }}>

        {/* ── OVERLAY MOBILE (ferme la sidebar au clic) ── */}
        <div className={`sidebar-backdrop${sidebarOpen ? " open" : ""}`} onClick={()=>setSidebarOpen(false)} />

        {/* ── SIDEBAR ── */}
        <div className={`sidebar-wrap${sidebarOpen ? " open" : ""}`}>
          <Sidebar active="reservations" navigate={navigate} onClose={()=>setSidebarOpen(false)}/>
        </div>

        {/* ── MAIN ── */}
        <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", minWidth:0, height:"100%" }}>

          {/* TOP BAR */}
          <div className="topbar" style={{ background:"rgba(6,14,43,.92)", borderBottom:"1px solid rgba(0,180,255,.12)", padding:"13px 24px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <button className="burger-btn" onClick={()=>setSidebarOpen(true)}><Ico.Menu/></button>
              <h1 style={{ fontFamily:"'Cinzel',serif", fontSize:17, fontWeight:600, color:C.w90, margin:0 }}>
                Gestion des <span style={{ color:C.cyan }}>Réservations</span>
              </h1>
            </div>
            <div className="topbar-actions" style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div className="search-box" style={{ display:"flex", alignItems:"center", gap:8, background:C.w05, border:`1px solid ${C.w10}`, borderRadius:8, padding:"8px 12px" }}>
                <span style={{ color:C.w60 }}><Ico.Search/></span>
                <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="N°, client, chambre…" style={{ background:"none", border:"none", outline:"none", color:C.w90, fontSize:13, width:190 }}/>
              </div>
              <button className="sbtn-hover" onClick={openAdd} style={{ display:"flex", alignItems:"center", gap:7, padding:"9px 16px", borderRadius:8, background:"linear-gradient(135deg,#1e5fc8,#00b4ff)", border:"none", color:"#fff", fontSize:13, fontWeight:500, cursor:"pointer", boxShadow:"0 4px 14px rgba(0,180,255,.32)", transition:"all .25s", flexShrink:0 }}>
                <Ico.Plus/><span className="btn-label">Nouvelle réservation</span>
              </button>
            </div>
          </div>

          {/* CONTENT */}
          <div className="main-content" style={{ flex:1, overflowY:"auto", padding:"18px" }}>

            {/* KPIs */}
            <div className="kpi-grid" style={{ marginBottom:18 }}>
              <KpiCard label="Total réservations" value={kpis.total}       sub="Toutes périodes" accent={C.cyan}  />
              <KpiCard label="En attente"         value={kpis.enAttente}   sub="À confirmer"     accent={C.orange}/>
              <KpiCard label="Confirmées"         value={kpis.confirmees}  sub="Validées"        accent={C.green} />
              <KpiCard label="Revenu (hors annulées)" value={fmtMoney(kpis.revenuTotal).replace(" XAF","")} sub="XAF cumulés" accent={C.violet}/>
            </div>

            {/* FILTRES */}
            <div className="filters-row" style={{ display:"flex", alignItems:"center", gap:10, marginBottom:18, flexWrap:"wrap" }}>
              {[
                { k:"",          lbl:"Toutes",       acc:C.bmid   },
                { k:"enattente", lbl:"● En attente", acc:C.orange },
                { k:"confirmee", lbl:"● Confirmées", acc:C.cyan   },
                { k:"encours",   lbl:"● En cours",   acc:C.violet },
                { k:"terminee",  lbl:"● Terminées",  acc:C.green  },
                { k:"annulee",   lbl:"● Annulées",   acc:C.red    },
              ].map(f=>{
                const on = statutFilter===f.k;
                return (
                  <button key={f.k||"all"} onClick={()=>setStatutFilter(f.k)} style={{ padding:"7px 14px", borderRadius:20, fontSize:12, fontWeight:500, cursor:"pointer", border:`1px solid ${on?f.acc:C.w10}`, background:on?f.acc+"33":C.w05, color:on?f.acc:C.w60, fontFamily:"'Outfit',sans-serif", transition:"all .2s", flexShrink:0 }}>
                    {f.lbl}
                  </button>
                );
              })}
            </div>

            {/* Compteur */}
            <div style={{ fontSize:12, color:C.w60, marginBottom:14 }}>
              {loading ? "Chargement…" : `${filtered.length} réservation${filtered.length>1?"s":""} affichée${filtered.length>1?"s":""}`}
            </div>

            {/* LISTE DES RÉSERVATIONS (cartes empilées) */}
            {!loading && (
              filtered.length===0
                ? <Empty/>
                : <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                    {filtered.map(res=>(
                      <ReservationCard
                        key={res.id} res={res}
                        selected={selectedId===res.id}
                        onSelect={selectRes}
                        onEdit={(id)=>{ const r = reservations.find(x=>x.id===id); setEditRes(r); setModalRes(true); }}
                        onDelete={askDelete}
                      />
                    ))}
                  </div>
            )}
          </div>{/* /content */}
        </main>{/* /main */}

        {/* ── PANNEAU DÉTAIL ── */}
        <DetailPanel
          res={selRes}
          open={Boolean(selectedId)}
          onClose={closeDetail}
          onEdit={()=>{ setEditRes(selRes); setModalRes(true); }}
          onAskDelete={()=>askDelete(selectedId)}
          onConfirmer={handleConfirmer}
          onAnnuler={handleAnnuler}
          onTerminer={handleTerminer}
        />
      </div>{/* /app-shell */}

      {/* ── MODALS ── */}
      <ModalReservation
        open={modalRes}
        onClose={()=>{ setModalRes(false); setEditRes(null); }}
        reservation={editRes}
        clients={clients}
        chambres={chambres}
        onSave={handleSaveReservation}
        onValidationError={(msg)=>showToast(msg, "error")}
      />
      <ModalConfirm
        open={modalDel}
        onClose={()=>setModalDel(false)}
        onConfirm={handleDeleteReservation}
        resNumero={deleteTargetNumero}
      />

      {/* ── TOAST ── */}
      <Toast msg={toast.msg} type={toast.type} visible={toast.visible}/>
    </>
  );
}
