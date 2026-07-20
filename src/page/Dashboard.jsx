/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║   HÔTEL MAMFOUO GLOIRE — MODULE : DASHBOARD                      ║
 * ║   Vue d'ensemble : agrège Chambres, Clients, Réservations        ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 *  Usage :
 *    import Dashboard from './Dashboard';
 *    <Dashboard/>
 *
 *  Réutilise exactement les mêmes tokens de design, icônes et Sidebar
 *  que GestionChambres.jsx / GestionClients.jsx / GestionReservations.jsx
 *  pour une identité visuelle unifiée.
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";

/* ─────────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS — identiques aux autres pages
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

const API_BASE_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5125/api`;

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
};

const fmtMoney = (n) => {
  if (n === null || n === undefined) return "—";
  return Number(n).toLocaleString("fr-FR") + " XAF";
};
const fmtDate = (d) => {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date)) return "—";
  return date.toLocaleDateString("fr-FR");
};

/* ─────────────────────────────────────────────────────────────────────────────
   GLOBAL STYLES — base identique aux autres pages (app-shell responsive)
───────────────────────────────────────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Outfit:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin:0; padding:0; }
  html, body, #root { width:100%; height:100%; margin:0; padding:0; overflow:hidden; }
  body { background:#060e2b; font-family:'Outfit',sans-serif; }
  ::-webkit-scrollbar { width:5px; height:5px; }
  ::-webkit-scrollbar-track { background:transparent; }
  ::-webkit-scrollbar-thumb { background:rgba(0,180,255,.3); border-radius:3px; }
  .nav-item:hover  { background:rgba(255,255,255,.1) !important; color:rgba(255,255,255,.9) !important; }
  .row-hover:hover { background:rgba(0,180,255,.05) !important; }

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
    .main-content { padding:12px !important; }
  }

  .kpi-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
  @media (max-width: 900px) { .kpi-grid { grid-template-columns:repeat(2,1fr); } }
  @media (max-width: 460px) { .kpi-grid { grid-template-columns:1fr; } }

  .dash-cols { display:grid; grid-template-columns:1.3fr 1fr; gap:16px; }
  @media (max-width: 900px) { .dash-cols { grid-template-columns:1fr; } }
`;

/* ─────────────────────────────────────────────────────────────────────────────
   ICÔNES SVG (sous-ensemble utilisé ici)
───────────────────────────────────────────────────────────────────────────── */
const Ico = {
  Home    : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>,
  Menu    : ()=><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  Users   : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  X       : ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Grid    : ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  Arrow   : ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  History : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102 2"/></svg>,
  Alert   : ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  IdCard  : ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><line x1="14" y1="9" x2="19" y2="9"/><line x1="14" y1="13" x2="19" y2="13"/></svg>,
  Hotel   : ()=><svg width="20" height="20" viewBox="0 0 48 48" fill="none"><polygon points="7,39 18,20 29,39" fill="rgba(0,180,255,.22)" stroke="#00b4ff" strokeWidth="1.5"/><polygon points="17,39 30,15 43,39" fill="rgba(14,42,138,.38)" stroke="#1e5fc8" strokeWidth="1.5"/><rect x="21" y="22" width="10" height="9" rx="1" fill="#1e5fc8" stroke="#00b4ff" strokeWidth="1"/><polygon points="19.5,23 25.5,16.5 31.5,23" fill="#00b4ff"/><rect x="24" y="26" width="3" height="5" rx=".5" fill="#060e2b"/></svg>,
};

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : KpiCard (identique aux autres pages)
───────────────────────────────────────────────────────────────────────────── */
function KpiCard({ label, value, sub, accent }) {
  return (
    <div style={{ background:"rgba(10,20,60,.7)", border:`1px solid ${C.w10}`, borderRadius:12, padding:"14px 16px", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:-20, right:-20, width:70, height:70, borderRadius:"50%", background:accent, opacity:.14, pointerEvents:"none" }}/>
      <div style={{ fontSize:11, color:C.w60, textTransform:"uppercase", letterSpacing:".8px", marginBottom:8 }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:600, color:accent, lineHeight:1 }}>{value}</div>
      <div style={{ fontSize:11, color:C.w60, marginTop:5 }}>{sub}</div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPOSANT : Sidebar — identique aux autres pages (ROUTES.dashboard pointe
   ici vers "/dashboard" — pense à ajouter cette route dans App.jsx, voir
   les instructions fournies après ce fichier).
───────────────────────────────────────────────────────────────────────────── */
const ROUTES = {
  accueil:      "/",
  dashboard:    "/dashboard",
  chambres:     "/chambres",
  reservations: "/reservations",
  clients:      "/clients",
};

function Sidebar({ active, navigate, onClose }) {
  const items = [
    { id:"accueil",      label:"Accueil",      icon:<Ico.Home/>  },
    { id:"dashboard",    label:"Dashboard",    icon:<Ico.Grid/>  },
    { id:"chambres",     label:"Chambres",     icon:<Ico.Hotel/> },
    { id:"reservations", label:"Réservations", icon:<Ico.History/> },
    { id:"clients",      label:"Clients",      icon:<Ico.Users/> },
  ];
  const goTo = (id) => {
    if (navigate) navigate(ROUTES[id] || "/dashboard");
    if (onClose) onClose();
  };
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
      <nav style={{ padding:"16px 10px", flex:1 }}>
        <div style={{ fontSize:10, color:"rgba(255,255,255,.3)", letterSpacing:1.5, textTransform:"uppercase", padding:"0 8px", marginBottom:6 }}>Menu</div>
        {items.map(it=>{
          const on = it.id===active;
          return (
            <div
              key={it.id}
              className="nav-item"
              onClick={()=>goTo(it.id)}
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
   COMPOSANT PRINCIPAL : Dashboard
───────────────────────────────────────────────────────────────────────────── */
export default function Dashboard() {
  const navigate = useNavigate();

  const [chambres,     setChambres]     = useState([]);
  const [clients,      setClients]      = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [erreur,       setErreur]       = useState(false);
  const [sidebarOpen,  setSidebarOpen]  = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setErreur(false);
      const [rChambres, rClients, rReservations] = await Promise.all([
        fetch(`${API_BASE_URL}/Chambres`,     { headers: getAuthHeaders() }),
        fetch(`${API_BASE_URL}/Clients`,      { headers: getAuthHeaders() }),
        fetch(`${API_BASE_URL}/Reservations`, { headers: getAuthHeaders() }),
      ]);
      if (rChambres.ok)     setChambres(await rChambres.json());
      if (rClients.ok)      setClients(await rClients.json());
      if (rReservations.ok) setReservations(await rReservations.json());
      if (!rChambres.ok || !rClients.ok || !rReservations.ok) setErreur(true);
    } catch {
      setErreur(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* ── KPIs agrégés ──────────────────────────────────────────────────────── */
  const kpis = useMemo(() => {
    const totalChambres    = chambres.length;
    const disponibles      = chambres.filter(c => (c.etat||"").toLowerCase()==="disponible").length;
    const occupees         = chambres.filter(c => (c.etat||"").toLowerCase()==="occupee").length;
    const horsService      = chambres.filter(c => (c.etat||"").toLowerCase()==="horsservice").length;
    const tauxOccupation    = totalChambres ? Math.round((occupees/totalChambres)*100) : 0;

    const totalClients = clients.length;

    const enAttente  = reservations.filter(r => (r.statut||"").toLowerCase()==="enattente").length;
    const confirmees = reservations.filter(r => (r.statut||"").toLowerCase()==="confirmee").length;
    const revenuTotal = reservations
      .filter(r => (r.statut||"").toLowerCase()!=="annulee")
      .reduce((sum, r) => sum + (Number(r.montant)||0), 0);

    return { totalChambres, disponibles, occupees, horsService, tauxOccupation, totalClients, enAttente, confirmees, revenuTotal };
  }, [chambres, clients, reservations]);

  /* ── Réservations récentes (5 plus récentes par date de création implicite = ordre API) ── */
  const recentes = useMemo(() => reservations.slice(-5).reverse(), [reservations]);

  /* ── Chambres nécessitant attention (hors service / en nettoyage) ─────── */
  const chambresAttention = useMemo(() =>
    chambres.filter(c => ["horsservice","ennettoyage"].includes((c.etat||"").toLowerCase())).slice(0, 6)
  , [chambres]);

  const STATUT_LABELS = {
    enattente: { label:"En attente", color:C.orange },
    confirmee: { label:"Confirmée",  color:C.green  },
    encours:   { label:"En cours",   color:C.cyan   },
    terminee:  { label:"Terminée",   color:C.w60    },
    annulee:   { label:"Annulée",    color:C.red    },
  };

  return (
    <>
      <style>{GLOBAL_CSS}</style>

      <div className="app-shell" style={{ fontFamily:"'Outfit',sans-serif", background:C.bdark }}>

        <div className={`sidebar-backdrop${sidebarOpen ? " open" : ""}`} onClick={()=>setSidebarOpen(false)} />
        <div className={`sidebar-wrap${sidebarOpen ? " open" : ""}`}>
          <Sidebar active="dashboard" navigate={navigate} onClose={()=>setSidebarOpen(false)}/>
        </div>

        <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", minWidth:0, height:"100%" }}>

          {/* TOP BAR */}
          <div className="topbar" style={{ background:"rgba(6,14,43,.92)", borderBottom:"1px solid rgba(0,180,255,.12)", padding:"13px 24px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:16, flexWrap:"wrap" }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <button className="burger-btn" onClick={()=>setSidebarOpen(true)} aria-label="Ouvrir le menu">
                <Ico.Menu/>
              </button>
              <h1 style={{ fontFamily:"'Cinzel',serif", fontSize:17, fontWeight:600, color:C.w90, margin:0 }}>
                Vue d'ensemble <span style={{ color:C.cyan }}>Dashboard</span>
              </h1>
            </div>
          </div>

          {/* CONTENT */}
          <div className="main-content" style={{ flex:1, overflowY:"auto", padding:"18px" }}>

            {/* HERO */}
            <div style={{
              position:"relative", borderRadius:16, overflow:"hidden", marginBottom:18,
              padding:"28px 32px", background:"linear-gradient(120deg, rgba(14,42,138,.55), rgba(6,14,43,.9))",
              border:"1px solid rgba(0,180,255,.18)",
            }}>
              <span style={{ display:"inline-flex", alignItems:"center", gap:6, background:"rgba(0,180,255,.18)", border:"1px solid rgba(0,180,255,.35)", color:C.cyan, fontSize:12, fontWeight:600, letterSpacing:".6px", padding:"5px 13px", borderRadius:20, marginBottom:12 }}>
                📊 Vue d'ensemble
              </span>
              <div style={{ fontFamily:"'Cinzel',serif", fontSize:26, fontWeight:700, color:"#fff", marginBottom:6 }}>
                Bonjour, voici l'état de l'hôtel aujourd'hui
              </div>
              <div style={{ fontSize:13.5, color:C.w60 }}>
                {loading ? "Chargement des données…" : `${kpis.totalChambres} chambres · ${kpis.totalClients} clients · ${reservations.length} réservations au total`}
              </div>
            </div>

            {erreur && (
              <div style={{ background:"rgba(231,76,60,.12)", border:"1px solid rgba(231,76,60,.3)", borderRadius:10, padding:"12px 16px", marginBottom:18, color:C.red, fontSize:13 }}>
                ⚠️ Certaines données n'ont pas pu être chargées. Vérifiez la connexion au serveur.
              </div>
            )}

            {/* KPIs — Chambres */}
            <div style={{ fontSize:11, textTransform:"uppercase", letterSpacing:"1px", color:"rgba(0,180,255,.75)", fontWeight:600, margin:"0 0 10px" }}>Parc immobilier</div>
            <div className="kpi-grid" style={{ marginBottom:18 }}>
              <KpiCard label="Total chambres"  value={loading?"…":kpis.totalChambres} sub="Toutes catégories" accent={C.cyan}/>
              <KpiCard label="Disponibles"     value={loading?"…":kpis.disponibles}   sub={`${kpis.tauxOccupation}% d'occupation`} accent={C.green}/>
              <KpiCard label="Occupées"        value={loading?"…":kpis.occupees}      sub="En ce moment" accent={C.orange}/>
              <KpiCard label="Hors service"    value={loading?"…":kpis.horsService}   sub="Maintenance requise" accent={C.red}/>
            </div>

            {/* KPIs — Activité */}
            <div style={{ fontSize:11, textTransform:"uppercase", letterSpacing:"1px", color:"rgba(0,180,255,.75)", fontWeight:600, margin:"0 0 10px" }}>Activité</div>
            <div className="kpi-grid" style={{ marginBottom:20 }}>
              <KpiCard label="Total clients"       value={loading?"…":kpis.totalClients} sub="Base enregistrée" accent={C.cyan}/>
              <KpiCard label="Réservations en attente" value={loading?"…":kpis.enAttente} sub="À confirmer" accent={C.orange}/>
              <KpiCard label="Réservations confirmées" value={loading?"…":kpis.confirmees} sub="Validées" accent={C.green}/>
              <KpiCard label="Revenu (hors annulées)"  value={loading?"…":fmtMoney(kpis.revenuTotal).replace(" XAF","")} sub="XAF cumulés" accent={C.violet}/>
            </div>

            {/* DEUX COLONNES : réservations récentes + chambres à surveiller */}
            <div className="dash-cols">

              <div style={{ background:"rgba(10,20,60,.7)", border:`1px solid ${C.w10}`, borderRadius:12, padding:16 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                  <div style={{ fontSize:13.5, fontWeight:600, color:C.w90 }}>Réservations récentes</div>
                  <button onClick={()=>navigate("/reservations")} style={{ display:"flex", alignItems:"center", gap:5, background:"none", border:"none", color:C.cyan, fontSize:12, cursor:"pointer" }}>
                    Voir tout <Ico.Arrow/>
                  </button>
                </div>
                {loading ? (
                  <div style={{ color:C.w60, fontSize:13, padding:"16px 0" }}>Chargement…</div>
                ) : recentes.length === 0 ? (
                  <div style={{ color:C.w60, fontSize:13, padding:"16px 0" }}>Aucune réservation pour l'instant</div>
                ) : (
                  <div>
                    {recentes.map((r,i) => {
                      const st = STATUT_LABELS[(r.statut||"").toLowerCase()] || { label:r.statut, color:C.w60 };
                      return (
                        <div key={r.id||i} className="row-hover" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 8px", borderBottom: i<recentes.length-1 ? `1px solid ${C.w05}` : "none", borderRadius:8 }}>
                          <div>
                            <div style={{ fontSize:13, color:C.w90, fontWeight:500 }}>{r.clientNom || "—"}</div>
                            <div style={{ fontSize:11.5, color:C.w60, marginTop:2 }}>Chambre {r.chambreNumero || "—"} · {fmtDate(r.dateDebut)}</div>
                          </div>
                          <div style={{ textAlign:"right" }}>
                            <div style={{ fontSize:13, color:C.orange, fontWeight:600 }}>{fmtMoney(r.montant)}</div>
                            <span style={{ fontSize:10.5, color:st.color, fontWeight:500 }}>{st.label}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div style={{ background:"rgba(10,20,60,.7)", border:`1px solid ${C.w10}`, borderRadius:12, padding:16 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                  <div style={{ fontSize:13.5, fontWeight:600, color:C.w90 }}>Chambres à surveiller</div>
                  <button onClick={()=>navigate("/chambres")} style={{ display:"flex", alignItems:"center", gap:5, background:"none", border:"none", color:C.cyan, fontSize:12, cursor:"pointer" }}>
                    Voir tout <Ico.Arrow/>
                  </button>
                </div>
                {loading ? (
                  <div style={{ color:C.w60, fontSize:13, padding:"16px 0" }}>Chargement…</div>
                ) : chambresAttention.length === 0 ? (
                  <div style={{ color:C.w60, fontSize:13, padding:"16px 0" }}>✅ Aucune chambre ne nécessite d'attention</div>
                ) : (
                  <div>
                    {chambresAttention.map((c,i) => (
                      <div key={c.id||i} className="row-hover" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 8px", borderBottom: i<chambresAttention.length-1 ? `1px solid ${C.w05}` : "none", borderRadius:8 }}>
                        <div style={{ fontSize:13, color:C.w90, fontWeight:500 }}>Chambre {c.numero}</div>
                        <span style={{ fontSize:11, color: (c.etat||"").toLowerCase()==="horsservice" ? C.red : C.orange, fontWeight:500 }}>
                          {(c.etat||"").toLowerCase()==="horsservice" ? "Hors service" : "En nettoyage"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

          </div>
        </main>
      </div>
    </>
  );
}
