# Activité Pratique N°5 — Sécurité des Systèmes Distribués (OAuth 2.0, OpenID Connect & Keycloak 19)

Architecture microservices **Spring Boot 3 / Spring Cloud / Angular 17** sécurisée par **Keycloak 19.0.3**, accompagnée de la collection **Postman** et des scripts d'automatisation PowerShell.

---

## Structure du dépôt

```text
ap5-keycloak-oauth2-microservices/
├── keycloak/                 # Realm export (security-lab) & documentation Keycloak 19.0.3
├── backend/                  # Multi-module Maven : discovery-service, api-gateway, customer-service, account-service
├── frontend/angular-app/     # SPA Angular 17 (Authorization Code Flow + PKCE S256)
├── postman/                  # Collection Postman v2.1 & environnement security-lab
├── scripts/                  # Scripts PowerShell de démarrage, configuration et validation
├── compose.yaml              # Docker Compose pour Keycloak 19.0.3
└── .env.example              # Modèle de variables d'environnement (sans secrets)
```

---

## 1. Prérequis

- **OS :** Windows 11 (PowerShell 5.1+)
- **Java :** OpenJDK 17 (`java -version`)
- **Maven :** Apache Maven 3.9+ (`mvn -version`)
- **Node.js / npm :** Node v22+ / npm 11+ (`node -v`)
- **Docker (optionnel) :** Docker Desktop pour `compose.yaml`

---

## 2. Installation de Keycloak 19.0.3

- **Option A (Docker — recommandé sous Windows) :** Utiliser `compose.yaml` avec l'image officielle `quay.io/keycloak/keycloak:19.0.3` (`docker compose up -d keycloak`), ce qui évite les problèmes de ré-augmentation Quarkus sous Windows.
- **Option B (Native) :** Extraire l'archive officielle `keycloak-19.0.3.zip` dans `keycloak/server/keycloak-19.0.3/` et lancer `.\scripts\start-keycloak.ps1` avec JDK 17 (Keycloak 19 / ByteBuddy n'est pas compatible avec JDK 21).

---

## 3. Configuration de l'environnement (`.env`)

Copier `.env.example` vers `.env` et personnaliser les mots de passe locaux (ne jamais commiter `.env`) :

```powershell
Copy-Item .env.example .env
```

---

## 4. Démarrage de Keycloak 19 et importation de la Realm

Démarrer Keycloak 19.0.3 (port `8080`) :

```powershell
.\scripts\start-keycloak.ps1
```

Ou via Docker Compose :

```powershell
docker compose up -d keycloak
```

Importer la realm `security-lab` et initialiser les mots de passe des utilisateurs et le secret M2M depuis `.env` :

```powershell
.\scripts\setup-keycloak.ps1
```

Console d'administration : `http://localhost:8080/admin`  
Endpoint OIDC Discovery : `http://localhost:8080/realms/security-lab/.well-known/openid-configuration`

---

## 5. Comptes de démonstration et Rôles

| Username | Realm Roles | Client Roles | Droits principaux |
| :--- | :--- | :--- | :--- |
| `user1` | `USER` | — | Consultation des clients et de ses propres comptes (`myAccounts`) |
| `manager1` | `USER`, `MANAGER` | — | Accès `USER` + statistiques managériales (`/customers/stats`, `/accounts/stats`) |
| `admin1` | `USER`, `MANAGER`, `ADMIN` | `angular-client:ACCOUNT_AUDIT` | CRUD clients, liste globale des comptes, crédit/débit |

---

## 6. Exécution des tests Postman (Partie I & Partie II)

1. Importer `postman/collections/security-ap5.postman_collection.json`.
2. Importer `postman/environments/security-lab.postman_environment.json`.
3. Renseigner `demo_user_password`, `demo_admin_password` et `m2m_client_secret` dans l'environnement Postman.
4. Exécuter dans l'ordre : **0. OIDC Discovery**, **Test A (Password Grant)**, **Test C (Refresh Token)**, **Test D (Client Credentials)**, puis les requêtes **Partie 2**.

---

## 7. Lancement des microservices Spring Boot

Compiler et exécuter les tests unitaires / sécurité (`MockMvc`) :

```powershell
mvn -f backend\pom.xml test
```

Lancer les 4 services dans l'ordre (`discovery-service` :8761 $\rightarrow$ `api-gateway` :8888 $\rightarrow$ `customer-service` :8081 $\rightarrow$ `account-service` :8082) :

```powershell
.\scripts\start-backend.ps1
```

---

## 8. Lancement du Frontend Angular (PKCE S256)

```powershell
cd frontend\angular-app
npm install
npm start
```

Accéder à l'application sur `http://localhost:4200`.

---

## 9. Vérification automatisée des scénarios de sécurité (401 / 403 / 200)

Une fois Keycloak et les 4 microservices démarrés, exécuter :

```powershell
.\scripts\validate-all.ps1
```

Ce script vérifie automatiquement :
- Les flux OAuth2 `password`, `refresh_token` et `client_credentials` sur Keycloak 19.0.3.
- L'accès public (`200`), sans token (`401`), avec token invalide (`401`), avec rôle insuffisant (`403`), avec rôle autorisé (`USER`/`MANAGER`/`ADMIN` $\rightarrow$ `200`) et l'appel inter-services OpenFeign.
