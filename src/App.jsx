import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Accueil from './page/Accueil';
import Login from './page/login';
import GestionChambres from './page/GestionChambres';
import GestionClients from './page/GestionClients';
import GestionReservations from './page/GestionReservations';

function App() {
// Fonction utilitaire rapide qui vérifie si un token JWT est enregistré
const isUserAuthenticated = () => {
return localStorage.getItem('token') !== null;
  };

return (
<Router>
<Routes>
{/* 0. Page d'accueil publique — pas d'authentification requise */}
<Route path="/" element={<Accueil />} />

{/* 1. Si déjà connecté, on évite d'afficher le formulaire, on l'envoie aux chambres */}
<Route
path="/login"
element={isUserAuthenticated() ? <Navigate to="/chambres" replace /> : <Login />}
/>

{/* 2. Route sécurisée : Si pas connecté, retour immédiat au Login */}
<Route
path="/chambres"
element={isUserAuthenticated() ? <GestionChambres /> : <Navigate to="/login" replace />}
/>

{/* 2bis. Route Clients — même protection que /chambres */}
<Route
path="/clients"
element={isUserAuthenticated() ? <GestionClients /> : <Navigate to="/login" replace />}
/>

{/* 2ter. Route Réservations — même protection que /chambres */}
<Route
path="/reservations"
element={isUserAuthenticated() ? <GestionReservations /> : <Navigate to="/login" replace />}
/>

{/* 3. Redirection globale si l'adresse tapée n'existe pas : retour à l'accueil */}
<Route
path="*"
element={<Navigate to="/" replace />}
/>
</Routes>
</Router>
  );
}

export default App;