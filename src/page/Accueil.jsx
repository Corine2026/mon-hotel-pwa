import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║   HÔTEL MAMFOUO GLOIRE — PAGE D'ACCUEIL (vitrine publique)       ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 *  Emplacements photo à fournir (dossier public/images/) :
 *    - hero-facade.jpg      → façade / entrée de l'hôtel (portrait ou paysage large)
 *    - chambre-jardin.jpg   → chambre "Vue sur le Jardin"
 *    - chambre-marche.jpg   → chambre "Vue sur le Marché"
 *    - chambre-chateau.jpg  → chambre "Vue sur le Château"
 *    - lobby.jpg            → réception / hall d'accueil
 *
 *  Tant qu'une image n'est pas fournie, un dégradé de secours (fallback)
 *  s'affiche à la place — la page reste propre sans image cassée.
 */

function useOnScreen() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.15 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, visible];
}

function Reveal({ children, delay = 0 }) {
  const [ref, visible] = useOnScreen();
  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(24px)",
        transition: `opacity .7s ease ${delay}ms, transform .7s ease ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/** Image avec dégradé de secours si le fichier n'existe pas encore. */
function PhotoFrame({ src, alt, fallbackFrom, fallbackTo, height = 260, children }) {
  const [failed, setFailed] = useState(false);
  return (
    <div style={{
      position: "relative", height, borderRadius: 14, overflow: "hidden",
      background: failed || !src
        ? `linear-gradient(135deg, ${fallbackFrom}, ${fallbackTo})`
        : "#0a1330",
      border: "1px solid rgba(255,255,255,.08)",
    }}>
      {src && !failed && (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      )}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(5,11,31,.75) 0%, transparent 55%)" }} />
      {children}
    </div>
  );
}

export default function Accueil() {
  const navigate = useNavigate();

  const rooms = [
    { key: "jardin",   nom: "Chambre Vue Jardin",   img: "/images/chambre-jardin.jpg",   desc: "Un réveil au calme, face à la verdure — pour un séjour paisible.", prix: "25 000", from: "#123a7a", to: "#0a1a3f" },
    { key: "marche",   nom: "Chambre Vue Marché",   img: "/images/chambre-marche.jpg",   desc: "Le pouls de Bafoussam sous vos fenêtres — animée et vivante.",       prix: "25 500", from: "#7a4d12", to: "#3f2a0a" },
    { key: "chateau",  nom: "Chambre Vue Château",  img: "/images/chambre-chateau.jpg",  desc: "Une perspective d'exception sur le patrimoine de la ville.",         prix: "38 000", from: "#3a1257", to: "#170a3f" },
  ];

  const atouts = [
    { icon: "📶", titre: "Wi-Fi haut débit",   texte: "Dans toutes les chambres et espaces communs." },
    { icon: "❄️", titre: "Climatisation",       texte: "Un confort constant, quelle que soit la saison." },
    { icon: "🍳", titre: "Petit-déjeuner inclus", texte: "Servi chaque matin, préparé sur place." },
    { icon: "🛡️", titre: "Sécurité 24h/24",     texte: "Accueil et surveillance permanents." },
  ];

  return (
    <div style={{ background: "#050b1f", color: "#fff", fontFamily: "'Outfit', 'Segoe UI', sans-serif", overflowX: "hidden" }}>
      <style>{`
        :root {
          --gold: #e0a940;
          --gold-soft: rgba(224,169,64,.16);
          --cyan: #00b4ff;
          --ink: #050b1f;
          --ink-mid: #0d2b6b;
          --w60: rgba(255,255,255,.62);
          --w30: rgba(255,255,255,.25);
        }
        @keyframes floatSlow { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes sweep { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        @keyframes fadeDown { from { opacity:0; transform: translateY(-14px);} to { opacity:1; transform: translateY(0);} }
        .mg-cta { transition: transform .25s ease, box-shadow .25s ease; }
        .mg-cta:hover { transform: translateY(-2px); box-shadow: 0 14px 30px rgba(224,169,64,.35); }
        .mg-cta-outline:hover { background: rgba(255,255,255,.08) !important; }
        .mg-room-card { transition: transform .35s ease, border-color .35s ease; }
        .mg-room-card:hover { transform: translateY(-6px); border-color: rgba(224,169,64,.4) !important; }
        a.mg-link { color: inherit; text-decoration: none; }
        @media (max-width: 860px) {
          .mg-hero-grid { grid-template-columns: 1fr !important; text-align: center; }
          .mg-hero-visual { order: -1; }
          .mg-rooms-grid { grid-template-columns: 1fr !important; }
          .mg-atouts-grid { grid-template-columns: 1fr 1fr !important; }
          .mg-footer-grid { grid-template-columns: 1fr !important; text-align: center; }
          .mg-nav-links { display: none !important; }
        }
      `}</style>

      {/* ═══════════════ NAVIGATION ═══════════════ */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 20, display: "flex", alignItems: "center",
        justifyContent: "space-between", padding: "18px 6vw",
        background: "rgba(5,11,31,.75)", backdropFilter: "blur(14px)",
        borderBottom: "1px solid rgba(255,255,255,.06)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: "50%",
            background: "linear-gradient(135deg, var(--gold), #a5731f)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'Cinzel', serif", fontWeight: 700, fontSize: 15, color: "#050b1f",
          }}>M</div>
          <span style={{ fontFamily: "'Cinzel', serif", fontSize: 15, letterSpacing: ".5px" }}>
            HÔTEL <span style={{ color: "var(--gold)" }}>MAMFOUO GLOIRE</span>
          </span>
        </div>
        <div className="mg-nav-links" style={{ display: "flex", gap: 32, fontSize: 13.5, color: "var(--w60)" }}>
          <a className="mg-link" href="#chambres">Chambres</a>
          <a className="mg-link" href="#experience">L'expérience</a>
          <a className="mg-link" href="#localisation">Bafoussam</a>
        </div>
        <button
          onClick={() => navigate("/login")}
          className="mg-cta"
          style={{
            padding: "9px 20px", borderRadius: 30, border: "1px solid var(--gold)",
            background: "transparent", color: "var(--gold)", fontSize: 13, fontWeight: 600, cursor: "pointer",
          }}
        >
          Espace gestion
        </button>
      </nav>

      {/* ═══════════════ HERO ═══════════════ */}
      <header style={{
        position: "relative", padding: "9vh 6vw 12vh",
        background: "radial-gradient(circle at 15% 20%, rgba(13,43,107,.55), transparent 55%), var(--ink)",
      }}>
        {/* Monogramme doré géant en filigrane — signature visuelle de la page */}
        <div aria-hidden style={{
          position: "absolute", right: "-4vw", top: "-6vh", fontFamily: "'Cinzel', serif",
          fontSize: "42vw", lineHeight: 1, fontWeight: 700, color: "rgba(224,169,64,.05)",
          userSelect: "none", pointerEvents: "none",
        }}>M</div>

        <div className="mg-hero-grid" style={{
          position: "relative", display: "grid", gridTemplateColumns: "1.1fr 0.9fr",
          gap: "6vw", alignItems: "center", maxWidth: 1240, margin: "0 auto",
        }}>
          <div style={{ animation: "fadeDown .8s ease" }}>
            <div style={{
              display: "inline-block", fontSize: 12, letterSpacing: "2.5px", color: "var(--gold)",
              fontWeight: 600, marginBottom: 18, padding: "6px 14px", borderRadius: 20,
              background: "var(--gold-soft)", border: "1px solid rgba(224,169,64,.3)",
            }}>
              BAFOUSSAM · RÉGION DE L'OUEST
            </div>
            <h1 style={{
              fontFamily: "'Cinzel', serif", fontSize: "clamp(32px, 4.6vw, 58px)",
              lineHeight: 1.15, margin: "0 0 22px", fontWeight: 600,
            }}>
              L'hospitalité,<br/>dans toute sa <span style={{ color: "var(--gold)" }}>gloire</span>.
            </h1>
            <p style={{ fontSize: 16.5, color: "var(--w60)", lineHeight: 1.7, maxWidth: 460, margin: "0 0 34px" }}>
              Au cœur de Bafoussam, l'Hôtel Mamfouo Gloire accueille chaque voyageur
              comme un invité d'honneur — chambres soignées, service attentif,
              et un accueil qui porte bien son nom.
            </p>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              <a href="#chambres" className="mg-cta mg-link" style={{
                padding: "15px 30px", borderRadius: 10, fontWeight: 600, fontSize: 14.5,
                background: "linear-gradient(135deg, var(--gold), #a5731f)", color: "#1a1000",
                display: "inline-block",
              }}>
                Découvrir les chambres
              </a>
              <button
                onClick={() => navigate("/login")}
                className="mg-cta-outline"
                style={{
                  padding: "15px 30px", borderRadius: 10, fontWeight: 500, fontSize: 14.5,
                  background: "transparent", border: "1px solid var(--w30)", color: "#fff", cursor: "pointer",
                }}
              >
                Réserver un séjour →
              </button>
            </div>
          </div>

          <div className="mg-hero-visual" style={{ animation: "floatSlow 6s ease-in-out infinite" }}>
            <PhotoFrame
              src="/images/hero-facade.jpg" alt="Façade de l'Hôtel Mamfouo Gloire"
              fallbackFrom="#123a7a" fallbackTo="#050b1f" height={440}
            >
              <div style={{ position: "absolute", left: 24, bottom: 22, right: 24 }}>
                <div style={{ fontSize: 12, color: "var(--gold)", letterSpacing: "1.5px", fontWeight: 600 }}>DEPUIS L'ENTRÉE</div>
                <div style={{ fontFamily: "'Cinzel', serif", fontSize: 20, marginTop: 4 }}>Votre séjour commence ici</div>
              </div>
            </PhotoFrame>
          </div>
        </div>
      </header>

      {/* ═══════════════ CHAMBRES ═══════════════ */}
      <section id="chambres" style={{ padding: "10vh 6vw", maxWidth: 1240, margin: "0 auto" }}>
        <Reveal>
          <div style={{ textAlign: "center", marginBottom: 56 }}>
            <div style={{ fontSize: 12, letterSpacing: "2.5px", color: "var(--gold)", fontWeight: 600, marginBottom: 12 }}>
              NOS CHAMBRES
            </div>
            <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: "clamp(26px, 3vw, 38px)", margin: 0 }}>
              Chaque vue raconte une histoire
            </h2>
          </div>
        </Reveal>

        <div className="mg-rooms-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28 }}>
          {rooms.map((r, i) => (
            <Reveal key={r.key} delay={i * 120}>
              <div className="mg-room-card" style={{
                border: "1px solid rgba(255,255,255,.08)", borderRadius: 16, overflow: "hidden",
                background: "rgba(255,255,255,.02)",
              }}>
                <PhotoFrame src={r.img} alt={r.nom} fallbackFrom={r.from} fallbackTo={r.to} height={200} />
                <div style={{ padding: "20px 22px 24px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                    <h3 style={{ fontFamily: "'Cinzel', serif", fontSize: 17, margin: 0, fontWeight: 600 }}>{r.nom}</h3>
                  </div>
                  <p style={{ fontSize: 13.5, color: "var(--w60)", lineHeight: 1.6, margin: "0 0 16px" }}>{r.desc}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 12.5, color: "var(--w60)" }}>à partir de</span>
                    <span style={{ fontSize: 16, fontWeight: 700, color: "var(--gold)" }}>{r.prix} FCFA<span style={{ fontSize: 11, color: "var(--w60)", fontWeight: 400 }}> / nuit</span></span>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ═══════════════ L'EXPÉRIENCE ═══════════════ */}
      <section id="experience" style={{ padding: "8vh 6vw", background: "rgba(13,43,107,.12)" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div className="mg-hero-grid" style={{ display: "grid", gridTemplateColumns: "0.9fr 1.1fr", gap: "6vw", alignItems: "center" }}>
            <Reveal>
              <PhotoFrame src="/images/lobby.jpg" alt="Réception de l'hôtel" fallbackFrom="#0d2b6b" fallbackTo="#050b1f" height={360} />
            </Reveal>
            <div>
              <Reveal>
                <div style={{ fontSize: 12, letterSpacing: "2.5px", color: "var(--gold)", fontWeight: 600, marginBottom: 12 }}>
                  L'EXPÉRIENCE MAMFOUO GLOIRE
                </div>
                <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: "clamp(24px, 2.8vw, 34px)", margin: "0 0 20px" }}>
                  Le confort, sans les complications
                </h2>
              </Reveal>
              <div className="mg-atouts-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                {atouts.map((a, i) => (
                  <Reveal key={a.titre} delay={i * 90}>
                    <div style={{ display: "flex", gap: 12 }}>
                      <span style={{ fontSize: 22 }}>{a.icon}</span>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 3 }}>{a.titre}</div>
                        <div style={{ fontSize: 12.5, color: "var(--w60)", lineHeight: 1.5 }}>{a.texte}</div>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════ LOCALISATION ═══════════════ */}
      <section id="localisation" style={{ padding: "10vh 6vw", textAlign: "center" }}>
        <Reveal>
          <div style={{ fontSize: 12, letterSpacing: "2.5px", color: "var(--gold)", fontWeight: 600, marginBottom: 12 }}>
            OÙ NOUS TROUVER
          </div>
          <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: "clamp(24px, 3vw, 36px)", margin: "0 0 16px" }}>
            Au cœur de Bafoussam
          </h2>
          <p style={{ fontSize: 15, color: "var(--w60)", maxWidth: 520, margin: "0 auto 8px", lineHeight: 1.7 }}>
            Idéalement situé, à quelques minutes des lieux emblématiques de la ville
            — un point de départ pratique pour vos affaires ou votre séjour.
          </p>
        </Reveal>
      </section>

      {/* ═══════════════ CTA FINAL ═══════════════ */}
      <section style={{
        margin: "0 6vw 10vh", borderRadius: 24, padding: "7vh 6vw", textAlign: "center",
        background: "linear-gradient(135deg, rgba(224,169,64,.14), rgba(13,43,107,.35))",
        border: "1px solid rgba(224,169,64,.25)",
      }}>
        <Reveal>
          <h2 style={{ fontFamily: "'Cinzel', serif", fontSize: "clamp(24px, 3vw, 34px)", margin: "0 0 18px" }}>
            Prêt pour un séjour glorieux ?
          </h2>
          <button
            onClick={() => navigate("/login")}
            className="mg-cta"
            style={{
              padding: "16px 36px", borderRadius: 10, border: "none", fontWeight: 600, fontSize: 15,
              background: "linear-gradient(135deg, var(--gold), #a5731f)", color: "#1a1000", cursor: "pointer",
            }}
          >
            Accéder à l'espace de réservation
          </button>
        </Reveal>
      </section>

      {/* ═══════════════ FOOTER ═══════════════ */}
      <footer style={{ padding: "5vh 6vw", borderTop: "1px solid rgba(255,255,255,.06)" }}>
        <div className="mg-footer-grid" style={{
          maxWidth: 1240, margin: "0 auto", display: "flex", justifyContent: "space-between",
          alignItems: "center", flexWrap: "wrap", gap: 20,
        }}>
          <span style={{ fontFamily: "'Cinzel', serif", fontSize: 14 }}>
            HÔTEL <span style={{ color: "var(--gold)" }}>MAMFOUO GLOIRE</span>
          </span>
          <span style={{ fontSize: 12, color: "var(--w60)" }}>Bafoussam, Cameroun</span>
          <span style={{ fontSize: 11.5, color: "rgba(255,255,255,.3)" }}>© 2026 Hôtel Mamfouo Gloire — Tous droits réservés</span>
        </div>
      </footer>
    </div>
  );
}
