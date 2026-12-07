# DS2 — API Atelier de réparation

**Travail en binôme : Maycem Saidi et Roudaina Maddouri**

Backend REST réalisé avec NestJS, TypeScript, MySQL et TypeORM. Il couvre les comptes (JWT), les rôles `ADMIN`/`TECH`, le stock des pièces, les appareils et les interventions avec décrémentation transactionnelle du stock.

## Installation

1. Créer une base MySQL nommée `repair_workshop`.
2. Copier `.env.example` vers `.env` et compléter les identifiants MySQL et `JWT_SECRET`.
3. Exécuter `npm install`, puis `npm run start:dev`.

L'API est accessible sur `http://localhost:3000/api`.

Une page de démonstration propre à l'atelier est disponible sur `http://localhost:3000/`.

## Routes principales

- `POST /auth/register`, `POST /auth/login`, `GET /auth/profile`
- `GET|POST|PATCH|DELETE /parts`
- `GET|POST|DELETE /devices`
- `GET|POST /interventions`

Les routes protégées attendent `Authorization: Bearer <token>`.
