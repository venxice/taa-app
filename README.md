# TAA-App: Teremil Assistance Application

TAA-App is a responsive community portal for Teremil Subdivision residents and Homeowners' Association staff. It supports account registration and verification, announcements, incident reports, dues and payment references, HOA officials, and role-based dashboards.

## Technology

- **Frontend:** Next.js 15, React, TypeScript, Tailwind CSS, Axios, Radix UI, Lucide React, and Sonner
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, and Zod validation
- **Database:** MySQL-compatible TiDB Cloud in production; MySQL 8 can be used for local development
- **Authentication:** bcryptjs password hashing, JWT access and refresh tokens, and HttpOnly cookies
- **Images:** Multer and Sharp process uploads; Vercel Blob stores uploaded announcement and official images
- **Hosting:** Vercel hosts the frontend and backend. The backend is built and run as a container using `backend/Dockerfile`.

## Requirements

- Git
- Node.js 20 or newer and npm
- MySQL 8, or Docker Desktop to run a local MySQL database
- GitHub access to `https://github.com/venxice/taa-app.git` if the repository is private

## Run the App Locally

### 1. Clone the repository

```bash
git clone https://github.com/venxice/taa-app.git
cd taa-app
```

### 2. Start a local MySQL database

Use an existing local MySQL 8 server and create a database named `taa_v2`, or start one with Docker:

```bash
docker run --name taa-app-mysql \
  -e MYSQL_ROOT_PASSWORD=localpass \
  -e MYSQL_DATABASE=taa_v2 \
  -p 3306:3306 \
  -v taa-app-mysql-data:/var/lib/mysql \
  -d mysql:8
```

The Docker command is only one way to provide a local database. Docker is not required if MySQL is already installed and running on the computer.

### 3. Configure the backend

Create `backend/.env` from the template:

```bash
cp backend/.env.example backend/.env
```

Set the database URL to the local MySQL database:

```env
PORT=5001
NODE_ENV=development
DATABASE_URL="mysql://root:localpass@localhost:3306/taa_v2"
CLIENT_URL="http://localhost:3000"
CLIENT_URLS="http://localhost:3000"
```

Keep the other values from `.env.example`, but replace `JWT_SECRET` and `JWT_REFRESH_SECRET` with two different random secrets. For example, run `openssl rand -base64 32` twice and paste each result into its corresponding variable.

Install backend dependencies, generate the Prisma client, create the schema with the checked-in migrations, seed local sample data, and start the API:

```bash
cd backend
npm install
npx prisma generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

The API runs at `http://localhost:5001`; its health endpoint is `http://localhost:5001/health`.

### 4. Configure and start the frontend

Open a second terminal at the repository root. Create `frontend/.env.local` from the template:

```bash
cp frontend/.env.example frontend/.env.local
```

Set the local backend URL:

```env
BACKEND_URL=http://localhost:5001
```

Then start Next.js:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Next.js rewrites frontend `/api/*` requests to the local Express API using `BACKEND_URL`.

### 5. Local sample accounts

`npm run db:seed` creates sample accounts in the database configured by `backend/.env`:

| Username | Password | Role |
|---|---|---|
| `admin` | `Admin123!` | Admin |
| `officer` | `Resident123!` | HOA officer |
| `resident` | `Resident123!` | Resident |

These credentials are for local development only. The seed script refuses to run when `NODE_ENV=production`. Use `backend/prisma/bootstrap-admin.ts` with a unique password for secure administrator provisioning.

## Project Structure

```text
frontend/                 Next.js pages, layouts, and UI components
  src/app/                App Router pages and shared layouts
  src/components/features Feature screens grouped by domain
  src/contexts/           Shared client-side authentication state
  src/lib/                API client and frontend helpers
  public/                 App logo and public community/official images
backend/                  Express API
  src/features/           Routes, controllers, and validation by feature
  src/middlewares/        Authentication, authorization, validation, and security middleware
  src/config/             Environment, Prisma, and image-upload setup
  prisma/                 Database schema, migrations, and local seed scripts
shared/                   Types and constants shared by frontend and backend
vercel.json               Vercel frontend/backend services and API rewrites
```

## Roles and Main Features

- **Residents:** register, view published announcements and officials, report incidents, submit payment references, and view their own records.
- **HOA officers:** review resident registrations and payment submissions, and use staff dashboard and finance views according to route permissions.
- **Admins:** manage administrative records and users. Backend routes enforce permissions separately for each action.
- **Dashboards:** role-specific cards and charts are calculated from API data and rendered in the frontend.
- **Officials directory:** supports role, term dates, profile images, and vacant positions.

## API Overview

All API routes are under `/api`.

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/register` | Create a pending resident account |
| `POST /api/auth/login` | Sign in and set session cookies |
| `POST /api/auth/logout` | Revoke the session and clear cookies |
| `GET /api/auth/me` | Get the current signed-in user |
| `/api/users` | Staff user listing, verification, and account management |
| `/api/residents` | Resident profile information |
| `/api/announcements` | Announcement listing and management |
| `/api/incidents` | Incident reporting and status management |
| `/api/payments` | Dues, payment references, and payment review |
| `/api/officials` | HOA officials and profile photos |
| `/api/dashboard` | Role-based dashboard metrics and chart data |
| `/api/finance` | Staff finance records and collection trend |

## Checks

Run commands from each app directory:

```bash
cd backend
npm run build
npm test

cd ../frontend
npm run build
```

## Production Deployment

The Vercel project contains two services. The frontend service runs Next.js. The backend service uses `backend/Dockerfile` and starts the Express API in a production container. `vercel.json` routes `/api/*` requests to the backend service and other app routes to the frontend service.

Production secrets and the database connection are configured in Vercel Environment Variables. Production data is stored in TiDB Cloud. Keep those credentials private; use a separate local database for development and never run the local demo seed against production.

Database changes are stored as Prisma migrations under `backend/prisma/migrations`. The backend production startup script checks the existing schema and applies pending migrations before starting the API.
