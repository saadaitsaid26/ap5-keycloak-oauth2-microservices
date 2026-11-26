# Configuration de Keycloak 19 (`security-lab`)

## 1. Version retenue
- **Version exacte :** `Keycloak 19.0.3` (dernière version corrective de la branche `19.0.x`, propulsée par Quarkus).
- **Modes de démarrage supportés :**
  1. **Natif (Java 17) :** `scripts/start-keycloak.ps1` (exécute `kc.bat start-dev`).
  2. **Docker Compose :** `docker compose up -d keycloak` (image officielle `quay.io/keycloak/keycloak:19.0.3`).

---

## 2. Realm et Clients configurés

- **Realm :** `security-lab` (importable via `keycloak/realm-export.json`).
- **Endpoint de découverte OIDC :** `http://localhost:8080/realms/security-lab/.well-known/openid-configuration`

| Client ID | Type | Flow activés | Usage |
| :--- | :--- | :--- | :--- |
| `postman-client` | Public | Standard Flow, Direct Access Grants (`password`) | Tests Postman (Partie I) |
| `angular-client` | Public | Standard Flow + **PKCE (`S256`)** | Application SPA Angular (`http://localhost:4200`) |
| `service-m2m-client` | Confidentiel (`client_secret`) | Service Accounts (`client_credentials`) | Authentification machine-à-machine (Test D) |

---

## 3. Rôles : Realm Roles vs Client Roles

- **Realm Roles** (`USER`, `MANAGER`, `ADMIN`) : Rôles globaux au royaume `security-lab`, présents dans le claim `realm_access.roles` de l'Access Token et partagés par tous les clients/microservices.
- **Client Roles** (`M2M_READER` sur `service-m2m-client`, `ACCOUNT_AUDIT` sur `angular-client`) : Rôles propres à un client spécifique, présents dans le claim `resource_access.<client_id>.roles`.

---

## 4. Utilisateurs de démonstration

Les mots de passe ne sont **jamais** stockés dans Git. Ils sont initialisés localement à partir du fichier `.env` (copié depuis `.env.example`) lors de l'exécution de `scripts/setup-keycloak.ps1`.

| Username | Realm Roles | Client Roles | Niveau d'accès |
| :--- | :--- | :--- | :--- |
| `user1` | `USER` | — | Consultation de ses comptes (`myAccounts`, `accountDetails`) |
| `manager1` | `USER`, `MANAGER` | — | Consultation + endpoints managériaux (`/customers/stats`, `/accounts/stats`) |
| `admin1` | `USER`, `MANAGER`, `ADMIN` | `angular-client:ACCOUNT_AUDIT` | Administration complète (CRUD clients, débit/crédit, gestion comptes) |
