import axios from 'axios';

// ── CONFIGURATION DE L'URL DE BASE ──
// Remplace 5000 par le port exact affiché dans ton terminal .NET (ex: 5234, 5001...)
const API_URL = 'https://projethotelbackend-production.up.railway.app/api'; 

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// ── SERVICES POUR LES CHAMBRES ──
export const chambreService = {
    // Récupérer toutes les chambres
    getAll: async () => {
        try {
            const response = await api.get('/Chambres');
            return response.data;
        } catch (error) {
            console.error("Erreur lors de la récupération des chambres:", error);
            throw error;
        }
    },

    // Récupérer l'historique d'une chambre spécifique
    getHistorique: async (id) => {
        try {
            const response = await api.get(`/Chambres/${id}/historique`);
            return response.data;
        } catch (error) {
            console.error(`Erreur historique pour la chambre ${id}:`, error);
            throw error;
        }
    },

    // Ajouter une nouvelle chambre depuis l'interface
    create: async (chambreData) => {
        try {
            const response = await api.post('/Chambres', chambreData);
            return response.data;
        } catch (error) {
            console.error("Erreur lors de la création de la chambre:", error);
            throw error;
        }
    }
};

export default api;
