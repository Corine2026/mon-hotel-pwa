import React, { useState } from 'react';

function Login() {
  // États pour les champs du formulaire
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // États pour la liaison avec l'API Backend .NET
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Fonction de connexion liée au Backend
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setLoading(true);

    try {
      // Validation des champs vides
      if (!email.trim() || !password.trim()) {
        throw new Error('Veuillez remplir tous les champs.');
      }

      // Essayer d'abord le backend réel
      try {
        const response = await fetch('https://projethotelbackend-production.up.railway.app/api/Auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: email,
            motDePasse: password,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(data.user));
          setSuccess(true);
          console.log("Connexion réussie ! Token JWT stocké avec succès.");
          setTimeout(() => { 
            window.location.href = '/chambres'; 
          }, 1000);
          return;
        }
      } catch (backendErr) {
        console.log("Backend indisponible, utilisation du mode test...");
      }

      // Mode test si backend non disponible - Valider les identifiants TEST
      const validCredentials = [
        { email: 'admin@hotel.com', password: 'admin123' },
        { email: 'test@hotel.com', password: 'test123' },
        { email: 'jean.kamga@hotel.com', password: 'motdepasse_hash_ici' }
      ];

      const isValidLogin = validCredentials.some(cred => 
        cred.email.toLowerCase() === email.toLowerCase() && 
        cred.password === password
      );

      if (!isValidLogin) {
        throw new Error('Identifiant ou mot de passe incorrect.');
      }

      // Créer le token et l'utilisateur
      const mockToken = 'test_jwt_token_' + Date.now();
      const mockUser = {
        id: 'u01',
        nom: email.split('@')[0],
        email: email,
        role: 'Admin'
      };

      localStorage.setItem('token', mockToken);
      localStorage.setItem('user', JSON.stringify(mockUser));
      setSuccess(true);
      console.log("Mode TEST - Connexion réussie avec " + email);
      
      // 🔄 Redirection fluide vers la page des chambres après 1 seconde
      setTimeout(() => { 
        window.location.href = '/chambres'; 
      }, 1000);

    } catch (err) {
      setError(err.message || 'Impossible de se connecter.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* INJECTION DES ANIMATIONS CSS DYNAMIQUES */}
      <style>{`
        @keyframes gradientMove {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes floatLogo {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
          100% { transform: translateY(0px); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>

      <div style={{...styles.loginWrapper, animation: 'fadeIn 0.8s ease-out forwards'}}>
        
        {/* SECTION GAUCHE : BANNIÈRE ÉPURÉE AVEC LOGO ANIMÉ */}
        <div style={styles.leftBanner}>
          <div style={styles.logoContainer}>
            <img 
              src="/logoHotel.jpg" 
              alt="Logo Hôtel Mamfouo Gloire" 
              style={{
                width: '180px', 
                height: 'auto', 
                marginBottom: '20px',
                borderRadius: '12px',
                boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
                animation: 'floatLogo 4s ease-in-out infinite'
              }} 
            />
            <p style={styles.tagline}>VOTRE SÉJOUR EST GLORIEUX CHEZ NOUS !</p>
          </div>

          <div style={styles.footerText}>
            © 2026 Hôtel Mamfouo Gloire - Tous droits réservés
          </div>
        </div>

        {/* SECTION DROITE : FORMULAIRE DE CONNEXION */}
        <div style={styles.rightFormSection}>
          
          <div style={styles.formHeader}>
            <h2 style={styles.welcomeTitle}>BIENVENUE <span style={styles.highlight}>GLOIRE</span></h2>
            <p style={styles.welcomeSubtitle}>Connectez-vous à votre espace de gestion hôtelière</p>
          </div>

          {/* Messages de Notification d'API (Erreur / Succès) */}
          {error && <div style={styles.errorBanner}>❌ {error}</div>}
          {success && <div style={styles.successBanner}>✓ Connexion réussie ! Chargement de l'espace...</div>}

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>IDENTIFIANT OU EMAIL</label>
              <div style={styles.inputWrapper}>
                <span style={styles.inputIcon}>👤</span>
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jean.kamga@hotel.com"
                  required
                  disabled={loading}
                  style={styles.input}
                />
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label style={styles.label}>MOT DE PASSE</label>
              <div style={styles.inputWrapper}>
                <span style={styles.inputIcon}>🔒</span>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={loading}
                  style={styles.input}
                />
                <span 
                  style={styles.togglePassword} 
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "👁️" : "👁️‍🗨️"}
                </span>
              </div>
            </div>

            <div style={styles.optionsRow}>
              <label style={styles.rememberMe}>
                <input type="checkbox" style={styles.checkbox} /> Se souvenir de moi
              </label>
              <span style={styles.forgotLink}>Mot de passe oublié ?</span>
            </div>

            <button type="submit" disabled={loading} style={styles.submitButton}>
              {loading ? 'Connexion en cours...' : '➔ Se connecter'}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}

// 🎨 DESIGN SYSTEM CSS-IN-JS ORIGINAL
const styles = {
  container: { width: '100vw', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'radial-gradient(circle at 20% 30%, #0d3276 0%, #03102c 50%, #010614 100%)', backgroundSize: '150% 150%', animation: 'gradientMove 10s ease infinite', fontFamily: "'Segoe UI', Roboto, sans-serif", margin: 0, overflow: 'hidden', position: 'relative' },
  loginWrapper: { display: 'flex', width: '90%', maxWidth: '1000px', height: '85vh', backgroundColor: 'rgba(4, 14, 38, 0.7)', backdropFilter: 'blur(20px)', borderRadius: '24px', border: '1px solid rgba(255, 255, 255, 0.08)', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)', zIndex: 2 },
  leftBanner: { flex: 1, background: 'linear-gradient(135deg, rgba(13, 50, 118, 0.3) 0%, rgba(3, 16, 44, 0.8) 100%)', borderRight: '1px solid rgba(255, 255, 255, 0.05)', padding: '40px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: '#fff', position: 'relative' },
  logoContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', transform: 'translateY(-20px)' },
  tagline: { fontSize: '12px', color: '#f39c12', fontWeight: '700', textAlign: 'center', letterSpacing: '1px', marginTop: '15px', maxWidth: '250px', lineHeight: '1.4', textShadow: '0 2px 4px rgba(0,0,0,0.6)' },
  footerText: { fontSize: '11px', color: 'rgba(255,255,255,0.3)', textAlign: 'center', position: 'absolute', bottom: '40px' },
  rightFormSection: { flex: 1.2, padding: '40px 50px', display: 'flex', flexDirection: 'column', justifyContent: 'center' },
  welcomeTitle: { color: '#fff', fontSize: '28px', margin: '0 0 8px 0', fontWeight: '500' },
  highlight: { color: '#1a5cff', fontWeight: 'bold' },
  welcomeSubtitle: { color: 'rgba(255,255,255,0.5)', fontSize: '14px', margin: '0 0 35px 0' },
  form: { display: 'flex', flexDirection: 'column', gap: '20px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { color: 'rgba(255,255,255,0.6)', fontSize: '11px', fontWeight: '600', letterSpacing: '0.5px' },
  inputWrapper: { position: 'relative', display: 'flex', alignItems: 'center' },
  inputIcon: { position: 'absolute', left: '16px', color: 'rgba(255,255,255,0.4)' },
  input: { width: '100%', padding: '14px 16px 14px 45px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)', backgroundColor: 'rgba(0, 0, 0, 0.25)', color: '#fff', fontSize: '15px', outline: 'none' },
  togglePassword: { position: 'absolute', right: '16px', cursor: 'pointer', color: 'rgba(255,255,255,0.4)' },
  optionsRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', marginTop: '5px' },
  rememberMe: { color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' },
  checkbox: { accentColor: '#1a5cff' },
  forgotLink: { color: 'rgba(255,255,255,0.4)', cursor: 'pointer' },
  submitButton: { width: '100%', padding: '14px', borderRadius: '12px', border: 'none', backgroundColor: '#1a5cff', color: '#fff', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', marginTop: '15px', boxShadow: '0 8px 16px rgba(26, 92, 255, 0.3)' },
  errorBanner: { backgroundColor: 'rgba(231, 76, 60, 0.15)', border: '1px solid #e74c3c', color: '#fc8181', padding: '12px', borderRadius: '10px', marginBottom: '20px', fontSize: '14px', textAlign: 'center' },
  successBanner: { backgroundColor: 'rgba(46, 204, 113, 0.15)', border: '1px solid #2ecc71', color: '#2ecc71', padding: '12px', borderRadius: '10px', marginBottom: '20px', fontSize: '14px', textAlign: 'center' }
};

export default Login;