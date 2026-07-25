# Présence & Vie Scolaire — Solution & Stack technique

## 1. Présentation de la solution

**Présence & Vie Scolaire** est une application de gestion de la présence scolaire et de la vie scolaire, composée de **trois applications distinctes** partageant une seule base de données et une seule API :

| Application | Public | Rôle |
|---|---|---|
| **`backend`** | — | API REST centrale (NestJS) : authentification, données, règles métier, notifications |
| **`frontend`** | Enseignants + Vie scolaire (éducateurs) | Appel de classe, gestion des élèves/classes/comptes parents, justificatifs, autorisations de sortie, rapports |
| **`parent`** | Parents / tuteurs légaux | Suivi de la présence de leurs enfants, justificatifs, autorisations de sortie, notifications |

Les deux frontends sont des applications Angular indépendantes (déployables séparément), consommant la même API NestJS.

## 2. Architecture générale

```
salouka/
├── backend/     NestJS 11 + Prisma 7 + PostgreSQL (Supabase)
├── frontend/     Angular 21 — espace École (enseignant / vie scolaire)
├── parent/       Angular 21 — espace Parent
└── e2e/          Playwright — tests end-to-end multi-applications
```

Les trois projets sont indépendants (chacun son `package.json`, ses dépendances, son cycle de build) mais communiquent via HTTP/JSON sur l'API du `backend`.

## 3. Backend — NestJS

| Brique | Choix | Détails |
|---|---|---|
| Framework | **NestJS 11** | Architecture modulaire (un module par domaine métier : `auth`, `eleves`, `classes`, `presences`, `justificatifs`, `autorisations-sortie`, `parents`, `parent-espace`, `rapports`, `etablissement`, `creneaux`, `notifications`, `mail`) |
| ORM | **Prisma 7** | Génération d'un client TypeScript à partir du schéma (`prisma/schema.prisma`), 14 modèles. Le client est instancié avec un **driver adapter** (`@prisma/adapter-pg` + `pg.Pool`), requis par Prisma 7 (le champ `datasource.url` classique n'est plus supporté) |
| Base de données | **PostgreSQL hébergé sur Supabase** | Connexion via pooler de session, `sslmode=no-verify` |
| Authentification | **JWT** (`@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`) | Mots de passe hashés avec `bcrypt`. Garde globale (`APP_GUARD`) combinant `JwtAuthGuard` (vérifie le token, sauf routes `@Public()`) et `RolesGuard` (RBAC via décorateur `@Roles(...)`) |
| Autorisation (RBAC) | 4 rôles : `admin`, `vie_scolaire`, `enseignant`, `parent` | Vérifiée côté serveur sur chaque endpoint ; isolation stricte des données par parent (un parent ne peut accéder qu'aux données de ses propres enfants) |
| Validation | `class-validator` + `class-transformer` | `ValidationPipe` global (`whitelist: true, transform: true`) |
| Email | `nodemailer` | Utilise un vrai SMTP si `SMTP_HOST` est configuré, sinon bascule automatiquement sur un compte de test **Ethereal** (aperçu de l'email via une URL loggée, aucun envoi réel) |
| Tests | **Jest** (unitaires) + **Jest/Supertest** (e2e) | Voir section 6 |

### Modèle de données (14 tables)

`etablissements`, `annees_scolaires`, `niveaux`, `utilisateurs`, `classes`, `eleves`, `parents_eleves`, `codes_invitation`, `creneaux`, `presences`, `justificatifs`, `autorisations_sortie`, `notifications`, `preferences_notification`.

### Points métier notables

- **Mode hors-ligne (enseignant)** : la résolution de conflits de saisie de présence (`POST /presences/appel`) applique la règle du cahier des charges — la saisie d'un enseignant l'emporte toujours sur celle de la vie scolaire ; à rôle égal, l'horodatage le plus récent gagne ; une saisie plus ancienne perdante est rejetée.
- **Notifications réelles** : chaque changement de statut de présence (hors "présent"), justificatif traité ou autorisation de sortie traitée déclenche une notification en base **et** un email réel via `NotificationsService`/`MailService`.
- **Comptes parents par code d'invitation** : un membre de la vie scolaire génère un code à 8 caractères (valable 7 jours) pour un élève ; le parent crée son propre compte avec ce code (`POST /auth/register-with-code`), sans que le mot de passe transite par le personnel.

## 4. Frontend École (`frontend/`) — Angular 21

| Brique | Choix |
|---|---|
| Framework | **Angular 21**, composants **standalone**, **signals** (`signal`, `computed`, `effect`), nouvelle syntaxe de contrôle de flux (`@if`/`@for`/`@switch`) |
| Style | **Tailwind CSS v4** (configuration CSS-first via `@theme`), police **Nunito** |
| HTTP | `HttpClient` + intercepteur fonctionnel (attache le JWT), gardes de route fonctionnelles (`CanActivateFn`) par rôle |
| État de session | Token stocké en **`sessionStorage`** (isolé par onglet — évite qu'un onglet enseignant et un onglet éducateur ouverts simultanément ne se marchent dessus) |
| **Mode hors-ligne** | `IndexedDB` (librairie **`idb`**) : cache du planning/roster + file d'attente d'actions non synchronisées ; `ConnectivityService` (détection en ligne/hors ligne) ; `SyncService` (rejoue automatiquement la file dès le retour réseau) |
| **PWA** | `@angular/service-worker` — application installable, app-shell disponible hors-ligne (actif uniquement en build de production) |
| Tests unitaires | **Vitest** (nouveau builder `@angular/build:unit-test`), `fake-indexeddb` pour tester le cache offline sans navigateur réel |

## 5. Frontend Parent (`parent/`) — Angular 21

Même stack qu'au-dessus (Angular 21 standalone + signals, Tailwind v4, Vitest), sans les briques spécifiques au mode hors-ligne enseignant (PWA/Service Worker/IndexedDB), puisque ce besoin est propre à la saisie d'appel en classe.

## 6. Tests

| Niveau | Outil | Où |
|---|---|---|
| Unitaire backend | **Jest** | `backend/src/**/*.spec.ts` — logique de résolution de conflits, service de notifications, garde RBAC |
| e2e backend | **Jest + Supertest** | `backend/test/app.e2e-spec.ts` — pipeline HTTP réel (guards JWT/RBAC, validation) avec Prisma/Mail mockés (le moteur WASM de Prisma 7 est incompatible avec le runtime CJS de Jest) |
| Unitaire frontend (×2) | **Vitest** | Services critiques : mode hors-ligne (`SyncService`, `OfflineStoreService`, `ConnectivityService`) côté École ; authentification côté Parent |
| End-to-end multi-apps | **Playwright** | `e2e/tests/` — connexion, RBAC visuel, scénario complet de mode hors-ligne (mise en file, synchronisation automatique, notification email), espace Parent |

## 7. Lancer le projet en local

```bash
# Backend (API sur http://localhost:3000/api)
cd backend && npm run start:dev

# Frontend École (http://localhost:4200)
cd frontend && npx ng serve --port 4200

# Frontend Parent (http://localhost:4201)
cd parent && npx ng serve --port 4201
```

Variables d'environnement backend (`backend/.env`) : `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, `PORT`, et optionnellement `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS`/`SMTP_FROM` (sans SMTP configuré, les emails passent par Ethereal en mode test).

Compte de démonstration : mot de passe **`demodemo`** partagé par tous les comptes seedés.
