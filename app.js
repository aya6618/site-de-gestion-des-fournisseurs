const API_URL = 'http://localhost:5000/api/fournisseurs';
let allFournisseurs = [];
let fournisseurEnEdition = null;

// Charger les fournisseurs au démarrage
document.addEventListener('DOMContentLoaded', function() {
    loadFournisseurs();
    setupEventListeners();
});

function setupEventListeners() {
    // Gestion du formulaire
    document.getElementById('fournisseurForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (fournisseurEnEdition) {
            await modifierFournisseur();
        } else {
            await addFournisseur();
        }
    });

    // Recherche et filtres
    document.getElementById('searchInput').addEventListener('input', applyFilters);
    document.getElementById('filterSpecialite').addEventListener('change', applyFilters);
    document.getElementById('filterNote').addEventListener('change', applyFilters);
}

// Fonction pour charger tous les fournisseurs
async function loadFournisseurs() {
    try {
        const response = await fetch(API_URL);
        const fournisseurs = await response.json();
        allFournisseurs = fournisseurs;
        displayFournisseurs(fournisseurs);
        updateStats(fournisseurs);
        initFilters(fournisseurs);
    } catch (error) {
        console.error('Erreur:', error);
        showError('Erreur lors du chargement des fournisseurs');
    }
}

// Fonction pour afficher les fournisseurs
function displayFournisseurs(fournisseurs) {
    const container = document.getElementById('fournisseursList');
    const loading = document.getElementById('loading');
    
    loading.style.display = 'none';
    
    if (fournisseurs.length === 0) {
        container.innerHTML = '<p>Aucun fournisseur trouvé.</p>';
        return;
    }

    container.innerHTML = fournisseurs.map(fournisseur => `
        <div class="fournisseur-card">
            <h3>${fournisseur.nom}</h3>
            <p><strong>Contact:</strong> ${fournisseur.contact}</p>
            <p><strong>Email:</strong> ${fournisseur.email}</p>
            <p><strong>Téléphone:</strong> ${fournisseur.telephone}</p>
            <p><strong>Spécialité:</strong> ${fournisseur.specialite}</p>
            <p><strong>Note:</strong> ${'⭐'.repeat(Math.round(fournisseur.note))} ${fournisseur.note}/5</p>
            ${fournisseur.adresse ? `<p><strong>Adresse:</strong> ${fournisseur.adresse}</p>` : ''}
            <p><small>Ajouté le: ${new Date(fournisseur.createdAt).toLocaleDateString()}</small></p>
            <div class="fournisseur-actions">
                <button class="btn-edit" onclick="editFournisseur('${fournisseur._id}')">✏️ Modifier</button>
                <button class="btn-email" onclick="envoyerEmail('${fournisseur.email}', '${fournisseur.nom}')">📧 Email</button>
                <button class="btn-delete" onclick="deleteFournisseur('${fournisseur._id}')">🗑️ Supprimer</button>
            </div>
        </div>
    `).join('');
}

// FONCTIONS DU TABLEAU DE BORD
function updateStats(fournisseurs) {
    document.getElementById('totalFournisseurs').textContent = fournisseurs.length;
    
    if (fournisseurs.length > 0) {
        const moyenne = fournisseurs.reduce((sum, f) => sum + f.note, 0) / fournisseurs.length;
        document.getElementById('noteMoyenne').textContent = moyenne.toFixed(1);
        
        const specialites = fournisseurs.map(f => f.specialite);
        const topSpecialite = mostFrequent(specialites);
        document.getElementById('topSpecialite').textContent = topSpecialite;
    }
}

function mostFrequent(arr) {
    return arr.sort((a,b) =>
        arr.filter(v => v === a).length - arr.filter(v => v === b).length
    ).pop();
}

// FONCTIONS DES FILTRES
function initFilters(fournisseurs) {
    const specialites = [...new Set(fournisseurs.map(f => f.specialite))];
    const filterSelect = document.getElementById('filterSpecialite');
    
    // Vider et remplir les options
    filterSelect.innerHTML = '<option value="">Toutes les spécialités</option>';
    specialites.forEach(specialite => {
        const option = document.createElement('option');
        option.value = specialite;
        option.textContent = specialite;
        filterSelect.appendChild(option);
    });
}

function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const specialiteFilter = document.getElementById('filterSpecialite').value;
    const noteFilter = document.getElementById('filterNote').value;
    
    let filtered = allFournisseurs.filter(fournisseur => {
        const matchSearch = 
            fournisseur.nom.toLowerCase().includes(searchTerm) ||
            fournisseur.contact.toLowerCase().includes(searchTerm) ||
            fournisseur.email.toLowerCase().includes(searchTerm) ||
            fournisseur.specialite.toLowerCase().includes(searchTerm);
        
        const matchSpecialite = !specialiteFilter || fournisseur.specialite === specialiteFilter;
        const matchNote = !noteFilter || fournisseur.note >= parseFloat(noteFilter);
        
        return matchSearch && matchSpecialite && matchNote;
    });
    
    displayFournisseurs(filtered);
    updateStats(filtered);
}

function resetFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('filterSpecialite').value = '';
    document.getElementById('filterNote').value = '';
    applyFilters();
}

// FONCTION D'ENVOI D'EMAIL
function envoyerEmail(email, nom) {
    const sujet = encodeURIComponent("Communication importante");
    const corps = encodeURIComponent(`Bonjour ${nom},\n\nJe vous contacte concernant...\n\nCordialement`);
    window.open(`mailto:${email}?subject=${sujet}&body=${corps}`);
}

// FONCTION DE GÉNÉRATION PDF - VERSION SIMPLIFIÉE ET CORRECTE
function genererRapportPDF() {
    try {
        // Vérifier si jsPDF est disponible
        if (typeof jspdf === 'undefined') {
            showError('La bibliothèque PDF n\'est pas disponible. Veuillez recharger la page.');
            return;
        }

        const doc = new jspdf.jsPDF();
        
        // Configuration de base
        const pageWidth = doc.internal.pageSize.width;
        let yPosition = 20;
        
        // Titre principal
        doc.setFontSize(18);
        doc.setTextColor(0, 0, 128);
        doc.text("RAPPORT DES FOURNISSEURS", pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 15;
        
        // Informations de base
        doc.setFontSize(12);
        doc.setTextColor(0, 0, 0);
        doc.text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, 20, yPosition);
        yPosition += 8;
        doc.text(`Total: ${allFournisseurs.length} fournisseurs`, 20, yPosition);
        yPosition += 15;
        
        // Vérifier s'il y a des fournisseurs
        if (allFournisseurs.length === 0) {
            doc.text("Aucun fournisseur à afficher.", 20, yPosition);
            doc.save('rapport-fournisseurs-vide.pdf');
            showMessage('Rapport PDF généré (vide)', 'success');
            return;
        }
        
        // Statistiques
        const moyenne = allFournisseurs.reduce((sum, f) => sum + f.note, 0) / allFournisseurs.length;
        const specialites = [...new Set(allFournisseurs.map(f => f.specialite))];
        
        doc.setFontSize(14);
        doc.text("Statistiques:", 20, yPosition);
        yPosition += 10;
        
        doc.setFontSize(10);
        doc.text(`• Note moyenne: ${moyenne.toFixed(2)}/5`, 25, yPosition);
        yPosition += 6;
        doc.text(`• Nombre de spécialités: ${specialites.length}`, 25, yPosition);
        yPosition += 10;
        
        // Liste des fournisseurs
        doc.setFontSize(16);
        doc.text("Liste des fournisseurs:", 20, yPosition);
        yPosition += 15;
        
        // Parcourir tous les fournisseurs
        allFournisseurs.forEach((fournisseur, index) => {
            // Vérifier si on dépasse la page
            if (yPosition > 270) {
                doc.addPage();
                yPosition = 20;
            }
            
            // Numéro et nom
            doc.setFontSize(12);
            doc.setFont(undefined, 'bold');
            doc.text(`${index + 1}. ${fournisseur.nom}`, 20, yPosition);
            doc.setFont(undefined, 'normal');
            yPosition += 7;
            
            // Détails
            doc.setFontSize(9);
            doc.text(`   Contact: ${fournisseur.contact}`, 25, yPosition);
            yPosition += 5;
            doc.text(`   Email: ${fournisseur.email}`, 25, yPosition);
            yPosition += 5;
            doc.text(`   Téléphone: ${fournisseur.telephone}`, 25, yPosition);
            yPosition += 5;
            doc.text(`   Spécialité: ${fournisseur.specialite}`, 25, yPosition);
            yPosition += 5;
            doc.text(`   Note: ${fournisseur.note}/5`, 25, yPosition);
            yPosition += 5;
            
            if (fournisseur.adresse) {
                // Gérer les adresses longues
                const adresseLines = doc.splitTextToSize(`   Adresse: ${fournisseur.adresse}`, pageWidth - 40);
                adresseLines.forEach(line => {
                    if (yPosition > 270) {
                        doc.addPage();
                        yPosition = 20;
                    }
                    doc.text(line, 25, yPosition);
                    yPosition += 5;
                });
            }
            
            // Ligne de séparation
            if (yPosition > 270) {
                doc.addPage();
                yPosition = 20;
            } else {
                doc.line(20, yPosition, pageWidth - 20, yPosition);
                yPosition += 10;
            }
        });
        
        // Générer un nom de fichier avec timestamp
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `rapport-fournisseurs-${timestamp}.pdf`;
        
        // Sauvegarder le PDF
        doc.save(filename);
        showMessage('Rapport PDF généré avec succès!', 'success');
        
    } catch (error) {
        console.error('Erreur détaillée:', error);
        showError('Erreur lors de la génération du PDF: ' + error.message);
    }
}

// FONCTIONS CRUD
async function addFournisseur() {
    const formData = {
        nom: document.getElementById('nom').value,
        contact: document.getElementById('contact').value,
        email: document.getElementById('email').value,
        telephone: document.getElementById('telephone').value,
        specialite: document.getElementById('specialite').value,
        note: parseFloat(document.getElementById('note').value) || 0,
        adresse: document.getElementById('adresse').value
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            document.getElementById('fournisseurForm').reset();
            loadFournisseurs();
            showMessage('Fournisseur ajouté avec succès!', 'success');
        } else {
            throw new Error('Erreur lors de l\'ajout');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showError('Erreur lors de l\'ajout du fournisseur');
    }
}

function editFournisseur(id) {
    fournisseurEnEdition = id;
    
    fetch(`${API_URL}/${id}`)
        .then(response => response.json())
        .then(fournisseur => {
            document.getElementById('nom').value = fournisseur.nom;
            document.getElementById('contact').value = fournisseur.contact;
            document.getElementById('email').value = fournisseur.email;
            document.getElementById('telephone').value = fournisseur.telephone;
            document.getElementById('specialite').value = fournisseur.specialite;
            document.getElementById('note').value = fournisseur.note;
            document.getElementById('adresse').value = fournisseur.adresse || '';
            
            const bouton = document.querySelector('#fournisseurForm button[type="submit"]');
            bouton.textContent = '💾 Modifier le fournisseur';
            bouton.style.background = '#f39c12';
            
            ajouterBoutonAnnuler();
        })
        .catch(error => {
            console.error('Erreur:', error);
            showError('Erreur lors du chargement des données');
        });
}

async function modifierFournisseur() {
    const formData = {
        nom: document.getElementById('nom').value,
        contact: document.getElementById('contact').value,
        email: document.getElementById('email').value,
        telephone: document.getElementById('telephone').value,
        specialite: document.getElementById('specialite').value,
        note: parseFloat(document.getElementById('note').value) || 0,
        adresse: document.getElementById('adresse').value
    };

    try {
        const response = await fetch(`${API_URL}/${fournisseurEnEdition}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            document.getElementById('fournisseurForm').reset();
            fournisseurEnEdition = null;
            
            const bouton = document.querySelector('#fournisseurForm button[type="submit"]');
            bouton.textContent = '➕ Ajouter le fournisseur';
            bouton.style.background = '#3498db';
            
            const boutonAnnuler = document.querySelector('#fournisseurForm button[type="button"]');
            if (boutonAnnuler) boutonAnnuler.remove();
            
            loadFournisseurs();
            showMessage('Fournisseur modifié avec succès!', 'success');
        } else {
            throw new Error('Erreur lors de la modification');
        }
    } catch (error) {
        console.error('Erreur:', error);
        showError('Erreur lors de la modification du fournisseur');
    }
}

function ajouterBoutonAnnuler() {
    const ancienBouton = document.querySelector('#fournisseurForm button[type="button"]');
    if (ancienBouton) ancienBouton.remove();

    const boutonAnnuler = document.createElement('button');
    boutonAnnuler.textContent = '❌ Annuler';
    boutonAnnuler.type = 'button';
    boutonAnnuler.style.background = '#95a5a6';
    boutonAnnuler.style.marginLeft = '10px';
    boutonAnnuler.onclick = annulerEdition;
    
    document.querySelector('#fournisseurForm').appendChild(boutonAnnuler);
}

function annulerEdition() {
    document.getElementById('fournisseurForm').reset();
    fournisseurEnEdition = null;
    
    const bouton = document.querySelector('#fournisseurForm button[type="submit"]');
    bouton.textContent = '➕ Ajouter le fournisseur';
    bouton.style.background = '#3498db';
    
    const boutonAnnuler = document.querySelector('#fournisseurForm button[type="button"]');
    if (boutonAnnuler) boutonAnnuler.remove();
}

async function deleteFournisseur(id) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce fournisseur ?')) {
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                loadFournisseurs();
                showMessage('Fournisseur supprimé avec succès!', 'success');
            } else {
                throw new Error('Erreur lors de la suppression');
            }
        } catch (error) {
            console.error('Erreur:', error);
            showError('Erreur lors de la suppression');
        }
    }
}

// FONCTIONS DE NOTIFICATION
function showMessage(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span class="notification-icon">${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
        <span class="notification-text">${message}</span>
        <button class="notification-close" onclick="this.parentElement.remove()">×</button>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('show'), 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 300);
    }, 5000);
}

function showError(message) {
    showMessage(message, 'error');
}