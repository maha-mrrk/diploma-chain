# Diploma Chain : dApp Institution et Administrateur

Interface web (React + Vite + TypeScript + ethers.js v6) permettant à une institution d'émettre et de
révoquer des diplômes sur blockchain, et à l'administrateur du contrat de gérer les émetteurs autorisés.

Ce dossier correspond au périmètre du **Membre 3** (branche `feat/dapp-institution`).
Le contrat (Membre 1), les tests, le déploiement et le serveur off-chain (Membre 2) ainsi que les pages
étudiant et vérification publique (Membre 4) sont documentés dans le README de la racine.

## 1. Principe de fonctionnement

Aucune donnée personnelle en clair on-chain (RGPD). Le contrat ne stocke que des hash et des adresses.

1. L'institution sélectionne le PDF du diplôme. Son empreinte **SHA-256** est calculée **dans le
   navigateur** (Web Crypto API) : le fichier n'est pas transmis pour cette étape.
2. Le PDF et ses métadonnées sont envoyés au **serveur off-chain** (`POST /upload`), qui renvoie un
   `metadataURI`.
3. La dApp appelle `issueDiploma(student, diplomaHash, metadataURI)` sur le contrat `DiplomaRegistry`
   avec le wallet de l'institution (MetaMask).
4. Le contrat émet l'événement `Issued`. L'identifiant du diplôme y est lu pour l'afficher.
5. Une révocation appelle `revokeDiploma(diplomaId, reason)` (motif sous forme d'enum).

```
PDF ──SHA-256 (navigateur)──► diplomaHash ─┐
PDF + métadonnées ──POST /upload──► serveur off-chain ──► metadataURI ─┤
                                                                       ▼
                                  MetaMask ──► issueDiploma(...) ──► DiplomaRegistry ──► événement Issued
```

## 2. Fonctionnalités

| Page | Route | Accès | Contenu |
|---|---|---|---|
| Accueil | `/` | tous | présentation |
| Institution | `/institution` | émetteurs autorisés | formulaire d'émission (F6), liste des diplômes émis, révocation avec choix du motif |
| Administration | `/admin` | owner du contrat | liste des émetteurs, ajout, retrait, remplacement (rotation de clé), révocation en masse, révocation par numéro |
| Historique | `/history` | tous | lecture des événements `Issued` et `Revoked` (F9), **en cours de développement** |

Contrôle d'accès côté interface : les pages affichent un message explicite si le compte connecté n'a pas
le rôle requis. **Ce contrôle ne remplace pas celui du contrat**, qui reste la seule garantie de sécurité.

Gestion des erreurs : transaction refusée dans MetaMask, mauvais réseau, absence de contrat sur le
réseau, absence de rôle, hash déjà enregistré, serveur off-chain injoignable. Les erreurs du contrat sont
traduites en messages lisibles (`lib/contract.ts`).

## 3. Prérequis

Voir aussi `requirements.txt` dans ce dossier.

- Node.js **20.19+ ou 22.12+** (exigence de Vite) et npm
- Extension **MetaMask** dans le navigateur
- Git
- Pour tester en local : le nœud Hardhat et le serveur off-chain du reste du dépôt

## 4. Installation

```bash
git clone https://github.com/maha-mrrk/diploma-chain.git
cd diploma-chain/frontend
npm install
```

### Variables d'environnement (facultatif)

Copiez `.env.example` vers `.env.local` pour modifier l'adresse du serveur off-chain
(par défaut : `http://localhost:3001`). Ne committez jamais `.env.local`.

```
VITE_API_URL=http://localhost:3001
```

L'adresse du contrat n'est **pas** une variable d'environnement : elle est lue dans
`../shared/deployments/<réseau>.json`, écrit par le script de déploiement du Membre 2.
Fichiers attendus : `localhost.json` (chainId 31337) et `sepolia.json` (chainId 11155111).
L'ABI est lue dans `../shared/abi/DiplomaRegistry.json`.

## 5. Lancer l'application en local

Trois processus doivent tourner en parallèle (trois terminaux).

**Terminal 1 : blockchain locale** (à la racine du dépôt)

```bash
npm install
npx hardhat node
```

**Terminal 2 : déployer le contrat et alimenter la démo** (à la racine, nœud lancé)

```bash
npx hardhat run scripts/deploy.ts --network localhost
npx hardhat run scripts/seed.ts --network localhost
```

À refaire à chaque redémarrage du nœud, car la blockchain locale repart de zéro.

**Terminal 3 : serveur off-chain**

```bash
cd server
npm install
npm start
```

**Terminal 4 : frontend**

```bash
cd frontend
npm run dev
```

Ouvrez ensuite http://localhost:5173.

### Configurer MetaMask pour le réseau local

1. Ajouter un réseau : nom `Hardhat local`, RPC `http://127.0.0.1:8545`, ID de chaîne `31337`, symbole `ETH`.
2. Importer un compte de test avec la clé privée affichée par `npx hardhat node`.

| Compte | Rôle dans la démo |
|---|---|
| #0 | owner du contrat et émetteur (autorisé par le script de seed) |
| #1 | compte à ajouter comme émetteur depuis `/admin` |
| #2 | étudiant |
| #3 | utilisateur non autorisé |

Ces clés sont publiques : **ne jamais les utiliser sur un vrai réseau**, ni y envoyer de fonds réels.

## 6. Scénario de démonstration

1. Connecter le compte #0 : la barre de navigation affiche `Hardhat local`, `Admin` et `Émetteur`.
2. `/institution` : émettre un diplôme (adresse du compte #2, un PDF, intitulé, année). Confirmer dans MetaMask.
3. Le diplôme apparaît dans la liste avec le statut **Valide**.
4. Cliquer sur **Révoquer**, choisir un motif, confirmer : le statut passe à **Révoqué**.
5. `/admin` : ajouter le compte #1 comme émetteur, puis le remplacer par un autre (rotation).
6. Se connecter avec le compte #3 : `/institution` et `/admin` refusent l'accès.

## 7. Structure du code

```
frontend/src/
├── main.tsx                 point d'entrée (routeur + WalletProvider)
├── App.tsx                  définition des routes
├── index.css                thème et styles communs
├── components/
│   ├── Layout.tsx           barre de navigation, affichage des erreurs
│   ├── WalletButton.tsx     connexion wallet, réseau, badges de rôle
│   └── IssuedDiplomas.tsx   liste des diplômes émis et révocation
├── context/
│   ├── useWallet.ts         hook d'accès à l'état du wallet
│   └── WalletProvider.tsx   session, réseau, rôles, réaction aux changements MetaMask
├── lib/
│   ├── config.ts            réseaux supportés, adresse du contrat (shared/deployments)
│   ├── contract.ts          connexion MetaMask, instance du contrat, rôles, erreurs
│   ├── hash.ts              SHA-256 côté client, vérifications (bytes32, PDF)
│   ├── enums.ts             statuts et motifs de révocation (alignés sur le contrat)
│   └── api.ts               client du serveur off-chain
└── pages/                   Home, Institution, Admin, History, NotFound
```

Modules partagés avec le Membre 4 : `lib/hash.ts`, `lib/contract.ts`, `lib/enums.ts`, `context/`.

### Interface des modules partagés

- `hashFile(file): Promise<string>` : retourne `0x` + 64 caractères hexadécimaux (bytes32).
- `isPdf(file)`, `isBytes32(value)` : validations.
- `connectWallet()` : retourne `{ provider, signer, address, chainId }`.
- `getContract(runner, chainId)` : instance du contrat (signer = écriture, provider = lecture seule).
- `getRoles(contract, address)` : retourne `{ isOwner, isIssuer }`.
- `toWalletError(err)` : convertit toute erreur en message lisible.
- `STATUS` : `None = 0`, `Valid = 1`, `Revoked = 2`. `REVOCATION_REASONS` : 0 erreur de saisie, 1 fraude, 2 plagiat.

## 8. Choix de conception

- **Lecture des listes via les événements.** Le contrat n'expose pas de fonction de liste. Les diplômes d'un
  émetteur et la liste des émetteurs sont reconstruits à partir des événements (`Issued`, `IssuerAdded`),
  filtrés grâce aux champs `indexed`, à partir du bloc de déploiement (`blockNumber` de `localhost.json`).
- **État courant lu dans le contrat.** Le statut d'un diplôme (`diplomas(id)`) et l'autorisation d'un
  émetteur (`authorizedIssuers(address)`) sont lus directement, sans être déduits des événements.
- **Vérifications avant l'envoi.** Le formulaire contrôle `hashExists` avant d'envoyer le PDF au serveur,
  et compare le hash local à celui renvoyé par le serveur.
- **Révocation en masse par lots.** `revokeIssuerDiplomas` est limitée à `MAX_BATCH_SIZE` (50) diplômes par
  transaction : la dApp découpe en lots et demande une signature par lot.
- **Rotation de clé en deux temps.** `rotateIssuer` remplace un émetteur mais ne révoque pas ses anciens
  diplômes ; la révocation en masse est une action distincte.

## 9. Limites connues

- Les métadonnées (nom de l'étudiant, intitulé) sont lisibles publiquement via le `metadataURI` inscrit
  on-chain, et le serveur ne protège pas l'accès à `GET /diploma/:id`. Le champ « nom de l'étudiant » est
  donc facultatif et accompagné d'un avertissement.
- Un `metadataURI` en `http://localhost:3001/...` n'est valable que sur la machine qui lance le serveur.
  Sur Sepolia, le serveur doit être hébergé (variable `BASE_URL` côté serveur).
- La lecture des événements parcourt la chaîne depuis le bloc de déploiement sans pagination : acceptable
  pour une démonstration, à optimiser (indexeur, pagination) pour un usage réel.
- La page d'historique (F9) n'est pas encore terminée.
- Pas de tests automatisés de l'interface pour cette partie. Les tests ont été faits manuellement.
- Un hash enregistré ne peut jamais être réutilisé, même après révocation (règle du contrat).

## 10. Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| « Installer MetaMask » dans la barre | extension absente ou désactivée | installer ou activer MetaMask, recharger |
| « Réseau non supporté » | MetaMask sur un autre réseau | choisir `Hardhat local` ou `Sepolia` |
| « Aucun contrat à cette adresse » | nœud redémarré | relancer `deploy.ts` puis `seed.ts` |
| Pas de badge `Émetteur` | `seed.ts` non lancé | lancer `seed.ts` ou ajouter le compte depuis `/admin` |
| « Serveur off-chain injoignable » | serveur arrêté | `cd server && npm start` |
| Erreurs de nonce dans MetaMask après redémarrage du nœud | MetaMask garde l'ancien état | Paramètres, Avancé, effacer les données d'activité |
| L'adresse du contrat ne change pas | Vite garde l'ancien fichier | relancer `npm run dev` |

## 11. Scripts npm

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement (http://localhost:5173) |
| `npm run build` | vérification TypeScript et build de production |
| `npm run preview` | prévisualiser le build |
| `npm run lint` | analyse du code (voir `package.json` pour la commande exacte) |