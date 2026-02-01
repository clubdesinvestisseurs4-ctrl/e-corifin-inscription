# E-Coris Fin - Générateur de Codes d'Accès

Site web pour générer automatiquement des codes d'accès uniques après paiement sur Chariow.

## 🔗 Lien à configurer sur Chariow

Après déploiement sur Vercel, configurez ce lien dans Chariow :

```
https://e-corifin-inscription-2y9n.vercel.app?email={{customer_email}}
```

Remplacez :
- `votre-projet` par le nom de votre projet Vercel
- `{{customer_email}}` par la variable email de Chariow

## 📋 Flux Utilisateur

1. **Paiement** → L'utilisateur paie sur Chariow
2. **Email** → Chariow envoie un email avec le lien
3. **Génération** → L'utilisateur clique → Le code est généré/affiché
4. **Inscription** → L'utilisateur utilise le code dans E-Coris Fin

## 🚀 Déploiement sur Vercel

### Option 1 : Via GitHub (Recommandé)

1. Créez un repository GitHub
2. Uploadez tous les fichiers de ce projet
3. Allez sur [vercel.com](https://vercel.com)
4. "Add New Project" → Importez le repository
5. Cliquez sur "Deploy"

### Option 2 : Via Vercel CLI

```bash
npm install -g vercel
vercel login
cd ecoris-code-generator
vercel
```

## 📁 Structure du Projet

```
ecoris-code-generator/
├── index.html          # Page principale
├── css/
│   └── style.css       # Styles (charte E-Coris Fin)
├── js/
│   └── app.js          # Logique Firebase + génération
├── assets/
│   ├── logo.png        # Logo E-Coris Fin
│   └── icon.svg        # Favicon
├── vercel.json         # Configuration Vercel
└── README.md
```

## 🔥 Structure Firestore

Collection : `purchases`

```javascript
{
  email: "user@example.com",      // Email (lowercase)
  code: "ABC12DEF",               // Code unique 8 caractères
  used: false,                    // true après activation
  expired: false,                 // true si expiré
  createdAt: Timestamp,           // Date création
  expiresAt: Timestamp,           // Expiration (48h)
  source: "chariow_payment"       // Origine
}
```

## 🔐 Sécurité

- **Format code** : 8 caractères alphanumériques
- **Expiration** : 48 heures
- **Usage unique** : Un code = une utilisation
- **Anti-doublon** : Un seul code actif par email

## 📞 Support

support@abayili-consulting.com
