# Documentation des Tests Postman

## 1. Importation dans Postman
1. Importer la collection : `postman/collections/security-ap5.postman_collection.json`.
2. Importer l'environnement : `postman/environments/security-lab.postman_environment.json`.
3. Renseigner les variables secrètes locales dans l'environnement Postman (`demo_user_password`, `demo_admin_password`, `m2m_client_secret`) conformément à votre fichier `.env` local.

## 2. Scénarios de la Partie 1 (Keycloak 19)
- **Test A (`grant_type=password`)** : Authentification directe via `postman-client`. Retourne `access_token`, `refresh_token` et `id_token` (avec `scope=openid profile email`). Limite : expose les identifiants au client ; réservé aux tests ou clients de confiance.
- **Test B (Analyse locale JWT)** : Décodage local (sans service tiers) du Header, Payload et vérification des claims (`iss`, `sub`, `aud`, `azp`, `exp`, `iat`, `jti`, `typ`, `realm_access.roles`, `resource_access`) via `.\scripts\decode-jwt.ps1 -Token "<access_token>"` ou dans l'onglet *Tests* de Postman.
- **Test C (`grant_type=refresh_token`)** : Renouvellement de l'Access Token via le Refresh Token, vérification de l'expiration et test du mode rotation (`revokeRefreshToken=true`).
- **Test D (`grant_type=client_credentials`)** : Authentification machine-à-machine via `service-m2m-client` (`client_id` + `client_secret`). Aucun `refresh_token` n'est émis (`refresh_expires_in: 0`).
- **Test E (Paramètres des tokens)** : Modification de `accessTokenLifespan`, `revokeRefreshToken`, `ssoSessionIdleTimeout`, `ssoSessionMaxLifespan` et vérification avant/après.

## 3. Scénarios de la Partie 2 (Microservices via API Gateway `8888`)
- Accès public (`/public/info`) -> `200 OK`
- Accès protégé sans token -> `401 Unauthorized`
- Accès protégé avec token invalide ou expiré -> `401 Unauthorized`
- Accès `USER` sur `/myAccounts` -> `200 OK`
- Accès `USER` sur endpoint `ADMIN` (`/accounts`) -> `403 Forbidden`
- Accès `ADMIN` sur `/accounts` -> `200 OK`
- Appel inter-services OpenFeign (`ACCOUNT-SERVICE` -> `CUSTOMER-SERVICE`) avec propagation JWT -> `200 OK`
