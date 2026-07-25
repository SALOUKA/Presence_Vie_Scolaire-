# Backend — Présence & Vie Scolaire

Ce dossier contient le squelette du backend de l'application « Présence & Vie
Scolaire ». Aucune logique métier n'est encore implémentée : ce commit ne fait
que poser la stack retenue et un environnement de dev prêt à l'emploi.

## Stack retenue

| Brique | Choix | Pourquoi |
| --- | --- | --- |
| Framework | **NestJS** (TypeScript) | Même langage que les deux frontends Angular (`frontend`, `parent`) → pas de changement de contexte pour le dev, patterns proches (décorateurs, DI, modules). Architecture modulaire adaptée aux 4 profils/rôles du cahier des charges (admin, vie scolaire, enseignant, parent) et à la séparation des domaines (élèves, classes, présence, justificatifs, sorties, notifications). |
| ORM / accès BDD | **Prisma 7** | Migrations versionnées, client TypeScript généré et type-safe (précieux pour un modèle avec beaucoup de relations : élèves ↔ classes ↔ parents ↔ présences). |
| Base de données | **PostgreSQL** | Données fortement relationnelles (FK élèves/classes/parents/présences), transactions fiables, solide en production, bien supporté par Prisma. |
| API | **REST** (via Nest controllers) | Plus simple qu'un GraphQL pour les besoins de synchronisation hors-ligne de l'enseignant (endpoints d'upsert par lot) et suffisant pour le périmètre du cahier des charges. |
| Auth (à venir) | JWT + Passport, RBAC par rôle | Un compte = un rôle (admin / vie scolaire / enseignant / parent), avec guards Nest par route. |

## Démarrer l'environnement de dev

```bash
# 1. Dépendances
npm install

# 2. Base de données Postgres locale (Docker)
docker compose up -d

# 3. Générer le client Prisma
npx prisma generate

# 4. Lancer Nest en mode watch
npm run start:dev
```

La chaîne de connexion par défaut (`.env`, aligné sur `docker-compose.yml`) :

```
DATABASE_URL="postgresql://pvs:pvs@localhost:5432/pvs?schema=public"
```

## État actuel

- Scaffold NestJS par défaut (`src/app.module.ts`, etc.) — non modifié.
- Prisma initialisé (`prisma/schema.prisma`, `prisma.config.ts`) avec le
  datasource PostgreSQL, mais **sans modèle de données** défini pour l'instant.
- `docker-compose.yml` : Postgres local pour le dev.

## Prochaines étapes (hors scope de ce commit)

- Modélisation Prisma (Élève, Classe, ParentAccount, AttendanceRecord,
  JustificationRequest, ExitAuthorization, User/Role, etc.) — cf. les modèles
  déjà utilisés côté frontend (`frontend/src/app/core/models.ts` et
  `parent/src/app/core/models.ts`) comme base de départ.
- Module d'authentification (JWT, guards par rôle).
- Endpoints REST par domaine + logique de synchronisation hors-ligne.
