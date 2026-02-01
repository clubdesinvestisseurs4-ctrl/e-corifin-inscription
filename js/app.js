// ================================================
// E-Coris Fin - Code Generator
// Génération et gestion des codes d'achat formation
// ================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { 
    getFirestore, 
    collection, 
    query, 
    where, 
    getDocs, 
    addDoc, 
    updateDoc,
    Timestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// Configuration Firebase (même que E-Coris Fin)
const firebaseConfig = {
  apiKey: "AIzaSyAyLuhjmOHIKgy90LWRI_Y3runqAcIg05E",
  authDomain: "e-corisfin.firebaseapp.com",
  projectId: "e-corisfin",
  storageBucket: "e-corisfin.firebasestorage.app",
  messagingSenderId: "476775253349",
  appId: "1:476775253349:web:4d8551efe03d8b7ffbcd8c"
};

// Initialiser Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Éléments DOM
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const successState = document.getElementById('success-state');
const errorTitle = document.getElementById('error-title');
const errorMessage = document.getElementById('error-message');
const userEmail = document.getElementById('user-email');
const emailReminder = document.getElementById('email-reminder');
const accessCode = document.getElementById('access-code');
const expiryDate = document.getElementById('expiry-date');
const copyBtn = document.getElementById('copy-btn');
const copyText = document.getElementById('copy-text');
const copyIcon = document.getElementById('copy-icon');

// Configuration
const CODE_EXPIRY_HOURS = 48; // Expiration après 48h

// ================================================
// Fonctions utilitaires
// ================================================

/**
 * Génère un code unique de 8 caractères
 * Format: XXXXXXXX (sans caractères ambigus)
 */
function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

/**
 * Valide le format d'un email
 */
function isValidEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

/**
 * Formate une date pour l'affichage
 */
function formatDate(date) {
    return date.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Calcule la date d'expiration
 */
function getExpiryDate(createdAt) {
    const expiry = new Date(createdAt);
    expiry.setHours(expiry.getHours() + CODE_EXPIRY_HOURS);
    return expiry;
}

/**
 * Vérifie si un code est expiré
 */
function isExpired(createdAt) {
    const expiry = getExpiryDate(createdAt);
    return new Date() > expiry;
}

// ================================================
// Affichage des états
// ================================================

function showLoading() {
    loadingState.classList.remove('hidden');
    errorState.classList.add('hidden');
    successState.classList.add('hidden');
}

function showError(title, message) {
    loadingState.classList.add('hidden');
    errorState.classList.remove('hidden');
    successState.classList.add('hidden');
    errorTitle.textContent = title;
    errorMessage.textContent = message;
}

function showSuccess(email, code, expiresAt) {
    loadingState.classList.add('hidden');
    errorState.classList.add('hidden');
    successState.classList.remove('hidden');
    
    userEmail.textContent = email;
    emailReminder.textContent = email;
    accessCode.textContent = code;
    expiryDate.textContent = formatDate(expiresAt);
}

// ================================================
// Logique principale
// ================================================

/**
 * Cherche un code existant et non expiré pour cet email
 */
async function findExistingCode(email) {
    const purchasesRef = collection(db, 'purchases');
    const q = query(
        purchasesRef,
        where('email', '==', email.toLowerCase()),
        where('used', '==', false)
    );
    
    const snapshot = await getDocs(q);
    
    for (const doc of snapshot.docs) {
        const data = doc.data();
        const createdAt = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
        
        // Vérifier si le code n'est pas expiré
        if (!isExpired(createdAt)) {
            return {
                id: doc.id,
                ...data,
                createdAt: createdAt
            };
        } else {
            // Marquer comme expiré
            await updateDoc(doc.ref, { expired: true });
        }
    }
    
    return null;
}

/**
 * Vérifie si un code existe déjà dans la base
 */
async function codeExists(code) {
    const purchasesRef = collection(db, 'purchases');
    const q = query(purchasesRef, where('code', '==', code));
    const snapshot = await getDocs(q);
    return !snapshot.empty;
}

/**
 * Génère un code unique qui n'existe pas encore
 */
async function generateUniqueCode() {
    let code;
    let attempts = 0;
    const maxAttempts = 10;
    
    do {
        code = generateCode();
        attempts++;
    } while (await codeExists(code) && attempts < maxAttempts);
    
    if (attempts >= maxAttempts) {
        throw new Error('Impossible de générer un code unique');
    }
    
    return code;
}

/**
 * Crée un nouveau code d'achat
 */
async function createPurchaseCode(email) {
    const code = await generateUniqueCode();
    const now = new Date();
    const expiresAt = getExpiryDate(now);
    
    const purchaseData = {
        email: email.toLowerCase(),
        code: code,
        used: false,
        expired: false,
        createdAt: Timestamp.fromDate(now),
        expiresAt: Timestamp.fromDate(expiresAt),
        source: 'chariow_payment'
    };
    
    await addDoc(collection(db, 'purchases'), purchaseData);
    
    return {
        code: code,
        createdAt: now,
        expiresAt: expiresAt
    };
}

/**
 * Processus principal
 */
async function processCodeGeneration() {
    try {
        // 1. Récupérer l'email depuis l'URL
        const urlParams = new URLSearchParams(window.location.search);
        const email = urlParams.get('email');
        
        // 2. Valider l'email
        if (!email) {
            showError(
                'Email manquant',
                'Aucun email n\'a été fourni dans le lien. Veuillez utiliser le lien reçu par email après votre paiement.'
            );
            return;
        }
        
        if (!isValidEmail(email)) {
            showError(
                'Email invalide',
                'L\'adresse email fournie n\'est pas valide. Veuillez vérifier le lien.'
            );
            return;
        }
        
        const normalizedEmail = email.toLowerCase().trim();
        
        // 3. Chercher un code existant
        const existingPurchase = await findExistingCode(normalizedEmail);
        
        if (existingPurchase) {
            // Code existant trouvé
            const expiresAt = getExpiryDate(existingPurchase.createdAt);
            showSuccess(normalizedEmail, existingPurchase.code, expiresAt);
            console.log('Code existant récupéré:', existingPurchase.code);
            return;
        }
        
        // 4. Créer un nouveau code
        const newPurchase = await createPurchaseCode(normalizedEmail);
        showSuccess(normalizedEmail, newPurchase.code, newPurchase.expiresAt);
        console.log('Nouveau code généré:', newPurchase.code);
        
    } catch (error) {
        console.error('Erreur:', error);
        showError(
            'Erreur technique',
            'Une erreur est survenue lors de la génération du code. Veuillez réessayer ou contacter le support.'
        );
    }
}

// ================================================
// Copie du code
// ================================================

window.copyCode = async function() {
    const code = accessCode.textContent;
    
    try {
        await navigator.clipboard.writeText(code);
        
        // Animation de confirmation
        copyBtn.classList.add('copied');
        copyText.textContent = 'Copié !';
        copyIcon.innerHTML = '<polyline points="20 6 9 17 4 12"/>';
        
        setTimeout(() => {
            copyBtn.classList.remove('copied');
            copyText.textContent = 'Copier';
            copyIcon.innerHTML = '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>';
        }, 2000);
        
    } catch (err) {
        // Fallback pour les anciens navigateurs
        const textArea = document.createElement('textarea');
        textArea.value = code;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        
        copyText.textContent = 'Copié !';
        setTimeout(() => {
            copyText.textContent = 'Copier';
        }, 2000);
    }
};

// ================================================
// Initialisation
// ================================================

document.addEventListener('DOMContentLoaded', () => {
    processCodeGeneration();
});
