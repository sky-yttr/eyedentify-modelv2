# 🇸🇳 EyeDentify : L'Avenir de l'Identité Biométrique au Sénégal

![EyeDentify Banner](https://img.shields.io/badge/Innovation-Qualité_Aérospatiale-green?style=for-the-badge)
![Status](https://img.shields.io/badge/Statut-Opérationnel-blue?style=for-the-badge)
![Tech](https://img.shields.io/badge/Tech-IA_et_Vision_par_Ordinateur-gold?style=for-the-badge)

## 🚀 L'Innovation derrière EyeDentify

**EyeDentify** n'est pas un simple outil d'enregistrement ; c'est un écosystème biométrique spécialisé, conçu pour relever les défis uniques d'identification en Afrique de l'Ouest. En combinant l'**Edge Computing (NVIDIA Jetson)** avec une **Vision par Ordinateur de classe aérospatiale**, nous avons créé un système plus rapide, plus inclusif et plus sécurisé que les solutions CNI traditionnelles.

---

### 🧠 1. Pipeline Optique Hybride (Reconnaissance par Double Flux)
Contrairement aux systèmes standards qui peinent avec les variations de lumière et de teints de peau, EyeDentify implémente une **capture synchronisée par double flux** :
*   **Flux RGB** : Capture des photos d'identité en haute définition avec un rendu naturel des couleurs pour les documents officiels.
*   **Flux Infrarouge Proche (NIR)** : Contourne le spectre de la lumière visible pour cartographier les cryptes et les sillons uniques de l'iris avec une précision chirurgicale.
*   **Innovation** : Basculement en temps réel permettant une photo "look naturel" et un scan iris "carte numérique" en une seule session.

### ⚡ 2. Auto-Scan Intelligent (Sans Contact)
Nous avons supprimé le bouton de capture manuelle. Notre moteur d'IA utilise le **Suivi de l'Iris amélioré par MediaPipe** :
*   **Déclencheur par Détection de Clignement** : Le système attend que l'œil humain cligne et se stabilise, déclenchant une capture en rafale uniquement lorsque la qualité est optimale.
*   **Retour en Temps Réel** : Des barres de progression (0-100%) informent immédiatement l'opérateur, réduisant le temps d'enrôlement à **moins de 45 secondes**.

### 🌍 3. Heuristiques d'Identité Inclusives (Accès Universel)
Une innovation majeure d'EyeDentify est sa capacité à combler le "fossé de l'identité" :
*   **Support pour Sans-Papiers** : Conçu spécifiquement pour les enfants et les citoyens ne possédant pas encore de documents officiels.
*   **Génération Dynamique de CNI** : Si un citoyen n'a pas d'ID, le backend utilise un algorithme heuristique personnalisé pour générer instantanément un identifiant biométrique unique et sécurisé.
*   **Impact** : Garantit que les populations les plus vulnérables ne sont pas exclues des services étatiques.

### � 4. Gestion et Reporting Avancés
Le système propose des outils de pilotage de pointe pour les autorités :
*   **Exportation CSV** : Possibilité de télécharger l'intégralité du registre des citoyens en un clic pour une analyse de données ou un reporting administratif externe.
*   **Tableau de Bord Dynamique** : Statistiques en temps réel sur les enrôlements quotidiens, les taux de réussite et la répartition géographique.

### 📜 5. Titres d'Identité Sécurisés (QR Codes Dynamiques)
Chaque enregistrement produit instantanément un **Certificat d'Identité Officiel** :
*   **QR Code de Sécurité** : Chaque document inclut un QR code dynamique encodant les données du citoyen, permettant une vérification instantanée sur le terrain via smartphone.
*   **Mise en Page Premium** : Un design optimisé pour l'impression A4 standard, arborant les couleurs et symboles officiels du Sénégal.

---

## 🛠️ Stack Technologique

| Couche | Technologie |
| :--- | :--- |
| **Cerveau (Backend)** | Flask + Python 3.11 |
| **Moteur de Vision** | OpenCV, MediaPipe, Intel RealSense SDK |
| **Calcul en Bordure (Edge)** | Plateforme NVIDIA Jetson Platform |
| **Interface (Frontend)** | React, Vite, Framer Motion (Design Glassmorphism) |
| **Synchro Temps Réel** | Socket.IO |
| **Intégrité des Données** | SQLite (Blobs Biométriques Chiffrés) |

---

## � Résilience Matérielle
*   **Récupération Automatique** : Le système intègre une logique de réinitialisation automatique du pipeline RealSense en cas de perte de signal USB.
*   **Connectivité Intelligente** : Détection automatique de l'IP du serveur pour permettre une connexion administrateur depuis n'importe quel appareil sur le réseau local.

---

**Développé pour la République du Sénégal.**
*Par **EYEDENTIFY*** - *L'innovation par la physique biométrique.*
