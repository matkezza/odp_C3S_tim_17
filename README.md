# PulseNet

A full-stack social networking platform developed as a university team project at FTN Novi Sad. It combines community-based discussions with moderation, role-based access and a replicated database architecture.

## Features

- Registration, login and JWT authorization
- Communities, membership and moderator roles
- Posts, comments, tags and user profiles
- Administration and audit logs
- MySQL replication, health monitoring and failover logic

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express, TypeScript |
| Auth | JWT, bcrypt |
| Data | MySQL, mysql2 |
| Infrastructure | Docker Compose |

## Architecture


```mermaid
flowchart LR
    Client[React client] --> API[Express REST API]
    API --> DB[Database connection pool]
    DB --> Master[(MySQL master)]
    DB --> Slave1[(Replica 1)]
    DB --> Slave2[(Replica 2)]
    Master --> Slave1
    Master --> Slave2
```

The backend separates controllers, services, domain interfaces and repositories. The database layer manages connections to the three nodes and monitors their state.

## Local development

Requires Node.js, npm and Docker Compose. From the repository root:

```bash
docker compose up -d
docker cp docker/setup-replication.sh project_master:/setup.sh
docker exec project_master sh /setup.sh
```

Configure the database connection and authentication environment variables in a local untracked .env file. See server/src/Database/connection/DbConnectionPool.ts and docker-compose.yml for the database configuration. The repository does not include a tracked .env.example.

```bash
cd server
npm install
npm run dev
```

In another terminal:

```bash
cd client
npm install
npm run dev
```

The API defaults to port 4000. Check the frontend API configuration if using another port.

## Structure

- client/ — pages, UI components, authentication and API services
- server/ — REST API, domain logic, repositories and middleware
- docker/ — MySQL setup and replication

This is my fork of the FTN team project and reflects the work of the team, not a solo implementation.
