<div align="center">

# 🎓 diploma-chain

**Plateforme d'émission et de vérification de diplômes basée sur la blockchain**

*Projet du module Technologie Blockchain*

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522-339933?logo=nodedotjs&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-smart%20contract-363636?logo=solidity&logoColor=white)
![Hardhat](https://img.shields.io/badge/Hardhat-dev%20%26%20tests-FFF100)
![React](https://img.shields.io/badge/React-dApp-61DAFB?logo=react&logoColor=black)
![Network](https://img.shields.io/badge/Network-Sepolia-627EEA?logo=ethereum&logoColor=white)

</div>

> [!IMPORTANT]
> **Aucune donnée personnelle en clair on-chain.** Le contrat ne stocke que des hash SHA-256 et des identifiants. Les PDF et métadonnées sont conservés off-chain.

## 📑 Sommaire

- [Prérequis](#-prérequis)
- [Installation](#-installation)
- [Configuration des secrets](#-configuration-des-secrets-sepolia)
- [Tests, couverture et gas](#-tests-couverture-et-gas)
- [Démo locale](#-démo-locale-reproductible)
- [API off-chain](#-api-off-chain)
- [Déploiement Sepolia](#-déploiement-sepolia)
- [dApp](#-dapp)
- [Structure du projet](#-structure-du-projet)
- [Workflow Git](#-workflow-git)

## 📋 Prérequis

- [Node.js](https://nodejs.org/) 22 ou plus
- [MetaMask](https://metamask.io/) (pour la dApp)

## 📦 Installation

```bash
git clone https://github.com/maha-mrrk/diploma-chain.git
cd diploma-chain
npm install
```

## 🔐 Configuration des secrets (Sepolia)

Les secrets sont enregistrés avec le keystore Hardhat, jamais dans le dépôt :

```bash
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

> [!WARNING]
> Ne jamais committer de clé privée ni de fichier `.env`. Utiliser un portefeuille de test dédié.

## 🧪 Tests, couverture et gas

```bash
npx hardhat build              # Compilation
npx hardhat test               # Tests
npx hardhat test --coverage    # Couverture
npx hardhat test --gas-stats   # Statistiques de gas
```

## 🚀 Démo locale reproductible

### 1. Lancer le nœud local (terminal 1)

```bash
npx hardhat node
```

### 2. Déployer et charger les données de démo (terminal 2)

```bash
npx hardhat run scripts/deploy.ts --network localhost
npx hardhat run scripts/seed.ts --network localhost
```

L'adresse du contrat est écrite dans `shared/deployments/localhost.json`. Le seed autorise le compte n°1 de Hardhat comme institution et émet deux diplômes de démonstration.

### 3. Démarrer le serveur off-chain (terminal 3)

```bash
cd server
npm install
npm start
```

### 4. Configurer MetaMask

Pour émettre depuis la dApp, importer dans MetaMask la clé du compte de test n°1 (affichée au lancement du nœud), puis ajouter le réseau local :

| Paramètre | Valeur |
|---|---|
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |

## 🔌 API off-chain

Le serveur écoute sur le port `3001`.

| Méthode | Endpoint | Description |
|---|---|---|
| `POST` | `/upload` | Requête multipart avec les champs `pdf`, `studentName`, `title`, `year`, `mention`. Renvoie `id`, `diplomaHash` et `metadataURI`. |
| `GET` | `/diploma/:id` | Renvoie les métadonnées (l'`id` est le SHA-256 du PDF). |
| `GET` | `/diploma/:id/pdf` | Renvoie le PDF stocké. |

Le `diplomaHash` et le `metadataURI` renvoyés sont à passer à la fonction du contrat :

```solidity
issueDiploma(student, diplomaHash, metadataURI)
```

## 🌐 Déploiement Sepolia

```bash
npx hardhat run scripts/deploy.ts --network sepolia
```

L'adresse est écrite dans `shared/deployments/sepolia.json`.

## 💻 dApp

Voir [`frontend/`](frontend/) (instructions à compléter par l'équipe dApp).

## 📁 Structure du projet

```text
diploma-chain/
├── contracts/   # Smart contract                 (Membre 1)
├── test/        # Tests Hardhat                  (Membre 2)
├── scripts/     # Déploiement et seed            (Membre 2)
├── server/      # Stockage off-chain             (Membre 2)
├── frontend/    # dApp React                     (Membres 3 et 4)
├── shared/      # ABI, interface, adresses déployées
└── docs/        # Sécurité, rapport
```

## 🤝 Workflow Git

1. Une branche par membre
2. Aucune poussée directe sur `main`
3. Pull request relue par un autre membre
4. CI verte avant fusion
5. Commits au format [Conventional Commits](https://www.conventionalcommits.org/) : `feat:`, `fix:`, `test:`, `docs:`, `chore:`
