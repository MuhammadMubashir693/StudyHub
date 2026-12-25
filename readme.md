# StudyHub

StudyHub is a course-resource sharing app. MongoDB stores accounts, courses,
resource metadata, ratings, and admin logs. Cloudinary stores uploaded files.

## Features

- Browse and search approved study resources without an account.
- Browse resources 10, 20, or 50 at a time; sort by date, name, or rating.
- Signed-in users can rate each resource from one to five stars.
- Admins can add, edit, and delete courses, upload resources, and manage their
  uploads.
- Contact the StudyHub team; contact submissions are saved in MongoDB and
  forwarded by email.
- Admins can approve or reject pending resource uploads, edit account names,
  emails, and roles, and delete accounts.

## Project layout

- `backend/` — Express API, MongoDB models, authentication, and Cloudinary and
  email integrations.
- `frontend/` — React and Vite website.

## Requirements

- Node.js 22 recommended.
- MongoDB Atlas or a local MongoDB instance.
- Cloudinary credentials for resource uploads.
- SMTP credentials for contact email and password-reset email.

## Run locally

1. Install the backend and frontend dependencies:

   ```bash
   cd backend
   npm ci
   cd ../frontend
   npm ci
   ```

2. Configure the backend:

   ```bash
   cd ../backend
   cp .env.example .env
   ```

   Edit `backend/.env` with your MongoDB, Cloudinary, and SMTP settings. Keep
   this file private and do not commit it.

3. From the repository root, start both services:

   ```bash
   cd ..
   npm start
   ```

   The API listens on port `5000` and Vite serves the frontend at
   `http://localhost:5173`. During local development, Vite forwards `/api`
   requests to the backend, so the browser uses the same origin for both
   services. For deployment, set `VITE_API_URL` to the backend URL ending in
   `/api`.

### Backend environment variables

Set these in `backend/.env` for local work, or in your hosting provider's
environment-variable settings after deployment:

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `JWT_EXPIRE` | Token lifetime, for example `7d` |
| `CLIENT_URL` | Frontend origin allowed by CORS and used in password-reset links |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port, commonly `587` |
| `SMTP_SECURE` | `false` for STARTTLS on port 587; `true` for implicit TLS |
| `SMTP_USER` | SMTP account username |
| `SMTP_PASS` | SMTP password or provider app password |
| `EMAIL_FROM` | Verified sender address |
| `CONTACT_TO` | Contact-form recipient; defaults to `mubashirwork693@gmail.com` |

For Gmail SMTP, use `smtp.gmail.com`, port `587`, and `SMTP_SECURE=false`.
Use a Google App Password for `SMTP_PASS`, not your regular Google password.

## Admin approvals

First create a normal StudyHub account. Then, from the `backend/` directory,
promote that existing account:

```bash
npm run make-admin -- your-account-email@example.com
```

The script uses the MongoDB database configured by `backend/.env`. For a
deployed app, make sure it points to the production database before running
the command. Log out and back in after promotion. Admins see **Admin panel** in the site
navigation. It includes pending resource approvals, course management, resource
uploads, and account management. Admins cannot delete their own account or
remove the last admin; deleting another account also deletes that user's
resources and uploaded files.

## Deploy

Deploy in this order so each service URL is available when configuring the
other. Both services use the same repository.

### 1. Deploy the backend to Render

- Create a **Web Service** with root directory `backend`.
- Use Node.js 22, build command `npm ci`, and start command `npm start`.
- Set the backend environment variables listed above in Render's Environment
  settings. Do not set `PORT`; Render supplies it.
- You can leave `CLIENT_URL` unset for this first deploy; it defaults to
  localhost and will be updated after Vercel is deployed.
- Set the health check path to `/api/health`.
- Make sure MongoDB Atlas network access settings allow connections from Render.

After deployment, copy the Render service URL, for example
`https://your-api.onrender.com`.

### 2. Deploy the frontend to Vercel

- Import the repository as a Vercel project with root directory `frontend`.
- Use the Vite framework preset, install command `npm ci`, build command
  `npm run build`, and output directory `dist`.
- Set `VITE_API_URL` to the Render API URL with `/api` appended, for example
  `https://your-api.onrender.com/api` (no trailing slash).
- Deploy and copy the Vercel production origin, for example
  `https://your-studyhub.vercel.app`.

### 3. Connect Render to Vercel

- In Render, set `CLIENT_URL` to the exact Vercel production origin
  (`https://your-studyhub.vercel.app`, with no path or trailing slash).
- Save the environment variable; Render will restart or redeploy the backend.
- Vercel preview URLs use different origins and are not allowed by the current
  single-origin CORS configuration.

If you change `VITE_API_URL`, redeploy Vercel because Vite reads it at build
time. Check `https://your-api.onrender.com/api/health` and then test the
frontend.
