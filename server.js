const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Connexion à MongoDB
mongoose.connect('mongodb://localhost:27017/gestion_fournisseurs')
.then(() => console.log('✅ Connecté à MongoDB'))
.catch(err => console.error('❌ Erreur MongoDB:', err));

// Routes de base
app.get('/', (req, res) => {
    res.json({ message: 'API Gestion Fournisseurs' });
});

// Import des routes
const fournisseurRoutes = require('./routes/fournisseurs');
app.use('/api/fournisseurs', fournisseurRoutes);

// Démarrage du serveur
app.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur le port ${PORT}`);
});