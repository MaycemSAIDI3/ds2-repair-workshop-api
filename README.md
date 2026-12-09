# DS2 — API Atelier de réparation

**Travail en binôme : Maycem Saidi et Roudaina Maddouri**

Backend REST réalisé avec NestJS, TypeScript, MySQL et TypeORM. Il couvre les comptes (JWT), les rôles `ADMIN`/`TECH`, le stock des pièces, les appareils et les interventions avec décrémentation transactionnelle du stock.

## Installation

1. Créer une base MySQL nommée `repair_workshop` et un utilisateur qui y a accès.
2. Copier `.env.example` vers `.env` et compléter les identifiants MySQL, `JWT_SECRET` et le compte administrateur initial (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
3. Exécuter `npm install`, puis `npm run start:dev`.

L'API est accessible sur `http://localhost:3000`. Au premier démarrage, si aucun ADMIN n'existe, le compte administrateur défini dans le `.env` est créé automatiquement.

Une page de démonstration propre à l'atelier est disponible sur `http://localhost:3000/`.

> **MySQL 8 :** si le démarrage échoue avec `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`, passer l'utilisateur de l'application en `mysql_native_password` :
> `ALTER USER 'utilisateur'@'localhost' IDENTIFIED WITH mysql_native_password BY 'mot_de_passe';`

## Routes

Les routes protégées attendent `Authorization: Bearer <token>`.

| Méthode | Route | Accès |
| --- | --- | --- |
| POST | `/auth/register` | Public (TECH par défaut) — créer un ADMIN exige un token ADMIN |
| POST | `/auth/login` | Public — renvoie `access_token` (id + rôle) |
| GET | `/users/profile` | ADMIN |
| GET | `/parts` | Connecté |
| POST | `/parts` | ADMIN |
| PATCH | `/parts/:id` | ADMIN (stock, prix, nom) |
| DELETE | `/parts/:id` | ADMIN |
| GET | `/devices`, `/devices/:id` | Connecté |
| POST | `/devices` | Connecté |
| PATCH | `/devices/:id/status` | Connecté (statut et grade) |
| DELETE | `/devices/:id` | ADMIN |
| GET | `/interventions` | Connecté |
| POST | `/interventions` | TECH uniquement |

`POST /interventions` attend `{ "deviceId": 1, "description": "...", "partIds": [1] }`. Dans une transaction, le technicien connecté est enregistré comme auteur, le stock des pièces est vérifié puis décrémenté (400 si insuffisant) et l'appareil passe en `REPAIRING`. Répéter un id dans `partIds` consomme plusieurs unités.

## Test du scénario

Avec l'API démarrée : `npm run test:scenario`. Le script rejoue la User Story de l'énoncé (403 pour le technicien sur `/parts`, création de l'« Écran OLED » par l'admin, intervention sur l'iPhone, stock final à 9) ainsi que les règles d'accès et les cas d'erreur.
