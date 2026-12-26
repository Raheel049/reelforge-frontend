# ReelForge

ReelForge is a web app that creates short videos with AI.
A user signs in, writes a short idea (prompt), and the app generates a video.
The user can later upload the video to social media.

This repository contains the **frontend** (React + Vite).
The backend (Node.js + Express + MongoDB) lives in a separate folder:
`D:\SMIT\boot-camp-pro-reel-forge\backend`

---

## Current status

| Area | Status |
|---|---|
| Email + password signup with OTP verification | Done |
| Login, logout, refresh token, sessions | Done |
| Google login (OAuth 2.0) | Done |
| GitHub login (OAuth 2.0) | Done |
| Forgot password | Backend only, frontend page is empty |
| Projects (create, list, update, delete) | Done (backend) |
| AI prompt expansion (Gemini free tier) | Done |
| AI video generation (free stock clips + FFmpeg) | Done (fal.ai optional) |
| Credits and subscription plans | Backend only |
| YouTube upload | Backend callback only |
| Social media upload (Instagram, TikTok, etc.) | Not started |

---

## Tech stack

**Frontend**
- React 19 + Vite 7
- React Router 7
- Axios
- CSS Modules
- Lucide React (icons)

**Backend**
- Node.js + Express 5
- MongoDB + Mongoose
- Passport (Google OAuth, GitHub OAuth)
- JWT (access + refresh tokens in HTTP-only cookies)
- bcrypt (password hashing)
- Nodemailer (OTP and reset emails)
- Cloudinary (avatar upload)
- node-cron (OTP and subscription expiry jobs)
- Gemini API (free tier, prompt writing)
- Pixabay API (free, stock video clips). Pexels API is an optional fallback.
  Pexels paused new API keys in December 2026.
- FFmpeg via `ffmpeg-static` (video rendering)
- OpenRouter (optional prompt fallback)
- fal.ai (optional paid video provider)

---

## Architecture

```
Browser (React + Vite)
   |
   |  HTTPS, cookies (accessToken + refreshToken)
   v
Express API  (/api/*)
   |-- auth          signup, login, OTP, refresh, logout, Google, GitHub
   |-- session       list devices, logout one device, logout all
   |-- profile       get, update, avatar
   |-- project       CRUD for video projects
   |-- video         generate video from form fields (AI prompt + AI video)
   |-- generateVideo generate video for a saved project
   |-- subscription  plans, subscribe, current plan
   |
   |-- MongoDB       users, otps, sessions, refresh tokens, projects,
   |                 plans, user subscriptions, credits
   |-- uploads       generated MP4 files (served at /uploads)
   |-- Cloudinary    avatars and media
   |-- Gmail SMTP    OTP and reset emails
   |-- Gemini        text model -> video prompt + search keywords
   |-- Pixabay/Pexels free stock video clips
   |-- FFmpeg        joins clips into one MP4
   |-- OpenRouter    optional prompt fallback
   |-- fal.ai        optional paid video model (VIDEO_PROVIDER=fal)
```

### Request flow for creating a video

1. The user writes a title and an idea in the dashboard.
2. `POST /api/project/create-project` saves the project as `draft`.
3. `POST /api/generateVideo/:id/generate` checks the active subscription
   and credits, sets the project to `processing`, and starts generation.
4. The backend searches Pixabay (or Pexels) for matching stock clips,
   downloads them, and joins them with FFmpeg into one MP4 in
   `backend/uploads/videos/`.
5. The video URL is saved on the project and the status becomes `completed`.
   Credits are reduced.

### Free video pipeline (stock clips + FFmpeg)

1. The user sends `topic`, `videoDuration`, `aspectRatio`, `videoStyle`,
   and `genre` to `POST /api/video/generate-video`.
2. Gemini writes `videoPrompt`, `negativePrompt`, and 3-5 `searchKeywords`.
3. The stock service searches Pixabay (or Pexels) with those keywords.
   It filters clips to `portrait` for `9:16`, `landscape` for `16:9`, and
   `square` for `1:1`.
4. It downloads 1-10 MP4 clips and cuts each clip to 4 seconds or less.
5. FFmpeg scales and crops each clip to 720x1280 (`9:16`), 1280x720
   (`16:9`), or 720x720 (`1:1`), joins them, and writes the MP4 file.
6. The response contains the file URL: `http://localhost:3000/uploads/videos/<uuid>.mp4`.

Notes:
- Saved projects use the project idea as the search text, 15 seconds by
  default, and `VIDEO_ASPECT_RATIO` (default `9:16`).
- The free video has no audio and no voiceover yet.
- Rendering runs inside the HTTP request. A 15 second video can take
  20-60 seconds. Move it to a queue later (issue 23).

### Authentication flow

1. **Signup:** `POST /api/auth/signup` creates the user, gives the FREE plan,
   and emails a 6-digit OTP. The user confirms it with
   `POST /api/auth/verify-otp`.
2. **Login:** `POST /api/auth/login` sets two HTTP-only cookies:
   `accessToken` (15 minutes) and `refreshToken` (30 days).
3. **Session keep-alive:** when an API call returns 401, the frontend calls
   `POST /api/auth/refresh-token` once and retries the request.
   If refresh fails, the user goes to `/login`.
4. **OAuth:** Google and GitHub redirect back to the backend callback.
   The backend sets the cookies and redirects to `/dashboard`.
5. **Logout:** removes the refresh token and session from the database
   and clears the cookies.

---

## Project structure (frontend)

```
reelforge-frontend/
├── src/
│   ├── api/client.js              Axios instance + token refresh logic
│   ├── context/
│   │   ├── authContext.jsx        Auth state (user, login, logout)
│   │   └── useAuth.jsx            useAuth hook
│   ├── components/loader.jsx      Loading spinner
│   ├── pages/
│   │   ├── home/                  Landing page
│   │   ├── auth/                  login, signUp, otpVerify, resendOtp
│   │   └── protectedPages/        dashboard
│   └── routes/
│       ├── publicRoutes.jsx       Redirect to /dashboard if logged in
│       └── protectedRoutes.jsx    Redirect to /login if logged out
├── index.html
└── vite.config.js
```

### Routes

| Path | Access | Page |
|---|---|---|
| `/` | Public | Landing page |
| `/login` | Public only | Login |
| `/signup` | Public only | Sign up |
| `/otpVerify` | Public only | OTP verification |
| `/resendOtp` | Public only | Resend OTP |
| `/dashboard` | Protected | Dashboard (create and list videos) |

---

## Setup

### Frontend

```bash
cd reelforge-frontend
npm install
npm run dev       # http://localhost:5173
npm run build     # production build
```

The API base URL is set in `src/api/client.js` (currently
`http://localhost:3000/api`). Change it there, or move it to
`VITE_API_URL` before deployment.

### Backend

```bash
cd D:/SMIT/boot-camp-pro-reel-forge/backend
npm install
npm start         # nodemon app.js
```

Create a `.env` file in the backend folder. Use these names:

```
APP_PORT=
NODE_ENV=
MONGODB_URI=
ACCESS_TOKEN_SECRET=
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_SECRET=
REFRESH_TOKEN_EXPIRY=30d
COOKIE_SAME_SITE=
FRONTEND_URL=
EMAIL=
APP_PASS=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=
YOUTUBE_CALLBACK_URL=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
PEXELS_API_KEY=
PIXABAY_API_KEY=
BACKEND_URL=
VIDEO_ASPECT_RATIO=9:16
VIDEO_PROVIDER=stock
FFMPEG_PATH=
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
FAL_KEY=
FAL_VIDEO_MODEL=
RESET_TOKEN_SECRET=
NGROK_AUTH_TOKEN=
```

Notes:
- `FREE` subscription plan must exist in the database before signup,
  because `createFreeSubscription` looks it up.
- `GEMINI_API_KEY` is the free key for prompt writing. If it is missing and
  `OPENROUTER_API_KEY` is set, OpenRouter is used instead.
- `GEMINI_MODEL` is optional. It defaults to `gemini-3.5-flash-lite`.
- `PIXABAY_API_KEY` is the free key for stock video search. The service
  uses Pixabay when this key is set.
- `PEXELS_API_KEY` is the optional free key for Pexels. Pexels paused new
  API keys, so use Pixabay for a new setup. If both keys are set, Pixabay
  is tried first.
- `BACKEND_URL` is optional. It builds video URLs. Default:
  `http://localhost:<APP_PORT>`.
- `VIDEO_ASPECT_RATIO` is optional. It sets the ratio for saved projects.
  Default: `9:16`. Options: `9:16`, `16:9`, `1:1`.
- `VIDEO_PROVIDER` is optional. Default: `stock` (free). Set `fal` to use
  fal.ai, which needs `FAL_KEY`.
- `FFMPEG_PATH` is optional. It points to your own FFmpeg binary. If it is
  unset, the `ffmpeg-static` package is used.
- `FAL_VIDEO_MODEL` is optional. It defaults to
  `bytedance/seedance-2.0/text-to-video`.
- `RESET_TOKEN_SECRET` is optional. If it is unset, password reset tokens
  use `ACCESS_TOKEN_SECRET`.
- OAuth callback URLs must match the values in Google Cloud Console
  and GitHub Developer Settings.

### Free AI video setup (stock clips + FFmpeg)

This setup needs no paid service. Do these steps once:

1. **Gemini API key (free, prompt writing)**
   - Open https://aistudio.google.com/apikey and sign in with Google.
   - Click **Create API key**. Do not link a billing account.
   - Paste the key in `.env`: `GEMINI_API_KEY=your_key`.
   - Optional: change `GEMINI_MODEL`. Default is `gemini-3.5-flash-lite`.
   - The key is free. Do not send private or personal data, because Google
     can use free-tier prompts to improve its products.
2. **Pixabay API key (free, stock clips)**
   - Create an account at https://pixabay.com.
   - Open https://pixabay.com/api/docs/ and log in. The page shows your
     API key.
   - Paste it in `.env`: `PIXABAY_API_KEY=your_key`.
   - Pexels paused new API keys in December 2026. Use Pexels only if you
     already have a key. Do not wait for Pexels.
3. **FFmpeg**
   - Nothing to install by hand. The `ffmpeg-static` package is already in
     `package.json` and includes the FFmpeg binary.
   - Run `npm install` in the backend folder once.
   - If you want your own FFmpeg, set `FFMPEG_PATH=C:/path/to/ffmpeg.exe`.
     If you do not set it, the package binary is used.
4. **Run and test**
   - Run `npm start` in the backend folder (port 3000 from `.env`).
   - Open `http://localhost:3000/start`. It must show the running message.
   - Create a project in the dashboard. The backend saves
     `backend/uploads/videos/<uuid>.mp4` and sets `video.url`.
   - Open the video link. The video must play.
   - If the backend runs behind ngrok or a server, set `BACKEND_URL` to
     that public URL so the link opens from other devices.
   - If the stock source finds no clips, the service tries shorter keywords
     and then falls back to `cinematic nature`, `city life`, or
     `abstract background`.

---

## API reference

### Auth `/api/auth`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/signup` | No | Register and send OTP |
| POST | `/login` | No | Login, set cookies |
| POST | `/verify-otp` | No | Verify email |
| POST | `/resend-otp` | No | Send a new OTP |
| POST | `/refresh-token` | Cookie | Get a new access token |
| POST | `/logout` | Cookie | Logout current session |
| POST | `/forget-password` | No | Email reset link |
| POST | `/change-password` | Token | Set a new password |
| GET | `/get-me` | Yes | Current user |
| GET | `/google` | No | Start Google login |
| GET | `/github` | No | Start GitHub login |
| GET | `/youtube` | No | Connect YouTube |

### Session `/api/session`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/get-all-session` | Yes | List active devices |
| DELETE | `/logout-device/:id` | Yes | Logout one device |
| DELETE | `/logout-all-device` | Yes | Logout all devices |

### Profile `/api/profile`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/get-profile` | Yes | Get profile |
| PATCH | `/update-profile` | Yes | Update name, phone, language, timezone |
| PUT | `/update-avatar` | Yes | Upload avatar image |

### Project `/api/project`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/create-project` | Yes | Create project |
| GET | `/all-project` | Yes | List projects (page, limit, search, status, sort) |
| GET | `/get-project/:id` | Yes | Get one project |
| PUT | `/update-project/:id` | Yes | Update project |
| DELETE | `/delete-project/:id` | Yes | Delete project |

### Video
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/video/generate-video` | Yes | Generate a prompt (Gemini), then stock clip video (FFmpeg) |
| POST | `/api/generateVideo/:id/generate` | Yes | Generate a video for a project (stock clips + FFmpeg by default) |

### Subscription `/api/subscription`
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/get-plans` | Yes | List active plans |
| POST | `/add-plan` | Admin | Create a plan |
| POST | `/subscribe-plan` | Yes | Subscribe to a plan |
| GET | `/current-plan` | Yes | Active plan |

Standard response shape:

```json
{ "status": true, "message": "...", "data": {} }
```

---

## Known issues

These problems exist in the code today and should be fixed before launch.

**High — fixed in the latest backend pass**
1. ~~`job/subscriptionExpiryJob.js` uses `creditsModel.findMany` (does not exist)
   and puts `set` inside the `updateMany` filter.~~ Fixed: uses `updateMany`
   with `$set`, and the invalid credits cleanup was removed.
2. ~~`/api/session/logout-all-device` has no `authMiddleware`, but the
   controller reads `req.user.id`.~~ Fixed: route now requires auth.
3. ~~`controllers/video/promptController.js` never sends a response.~~
   Fixed: it now validates input, calls the prompt and video services, and
   returns a response.
4. ~~AI video generation and prompt generation are not connected.~~ Fixed:
   services return data or throw errors, and controllers call them. The
   default free path needs `GEMINI_API_KEY` and `PIXABAY_API_KEY` (or
   `PEXELS_API_KEY`).
   `FAL_KEY` is needed only when `VIDEO_PROVIDER=fal`.
5. ~~Forgot password uses `FE_URL` and `PRIVATE_KEY`.~~ Fixed: uses
   `RESET_TOKEN_SECRET` (falls back to `ACCESS_TOKEN_SECRET`) and
   `FRONTEND_URL`. The reset page is added (item 19).
6. ~~Social signup saves `avatar` as a string.~~ Fixed: uses
   `{ url, publicId }`.
7. ~~No rate limit on auth endpoints, and tokens in logs.~~ Fixed: added
   rate limits on login, verify-otp, resend-otp, and forget-password.
   Token and cookie logs were removed.

**Medium**
8. ~~`signup` creates the user before sending the OTP and before creating the
   free plan.~~ Fixed: the OTP email is sent first, then the user, free
   plan, and OTP are created. On failure the new user is deleted.
9. ~~Login with a Google/GitHub-only user (no password) calls
   `bcrypt.compare` with `null`.~~ Fixed: returns 401 and asks the user to
   use that provider.
10. ~~`resend-otp` crashes if the email is not found.~~ Fixed: returns 404
    when the user does not exist.
11. ~~`update-profile` returns the password hash and uses `runValidator`.~~
    Fixed: projection added and `runValidators` set.
12. ~~`generateVideo` checks credits, then saves later.~~ Fixed: the credit
    update is atomic, and errors refund credits and set the project to
    `failed`.
13. ~~`multer.js` sets `fieldSize`, not `fileSize`.~~ Fixed: the 2 MB image
    limit now applies.
14. ~~AI services catch errors and return undefined.~~ Fixed: services
    throw errors so the route reports a failure.
15. ~~No unique index on email and no indexes on common lookups.~~ Fixed:
    unique index on `email`, indexes on `project.owner`, `project.status`,
    `session.refreshToken`, and `refreshToken.token`. Duplicate email
    returns 409.
16. ~~`home.jsx` imports `./Home.module.css`.~~ Fixed: uses
    `./home.module.css`.
17. ~~`client.js` hard-codes `http://localhost:3000/api`.~~ Fixed: uses
    `VITE_API_URL`, with localhost as the fallback.
18. ~~OAuth `failureRedirect` and the forget-password link hard-code
    `http://localhost:5173`.~~ Fixed: both use `FRONTEND_URL`.
19. ~~`forgotPassword.jsx` is empty and `/forgot-password` has no route.~~
    Fixed: added the forgot password page, the reset password page, and
    both routes.
20. ~~`app.js` starts cron jobs and listens before the database connects.~~
    Fixed: the server and jobs start only after `dbConnect()` succeeds.
21. Note: on Vercel (serverless), cron jobs and ngrok will not run. Use a
    worker service or external cron for those. This is a deployment limit,
    not a code bug.
22. ~~`Dockerfile` uses `npm start` (nodemon) and a mismatched port.~~
    Fixed: runs `node app.js` and sets `APP_PORT=3000` to match `EXPOSE`.

**Design and scale**
23. Video generation can take minutes. Do not do it inside the HTTP request.
    Use a queue (BullMQ + Redis, or a managed queue) and a worker process.
    The API should return `202` and the frontend should poll the project
    status or use a webhook.
24. Add a validation layer (Zod or Joi) so controllers do not repeat manual
    checks and typos (for example "Recquired Feilds").
25. Add one error handler middleware and one response helper. Return safe
    messages, not `error.message`, in production.
26. Add security middleware: `helmet`, `express-rate-limit`, and CSRF
    protection. Cookies use `sameSite: none` in production, which allows
    cross-site POSTs without a CSRF token.
27. Add tests (Vitest + Supertest), a linter for the backend, and CI checks.
28. Add refresh token rotation and reuse detection.
29. Delete old Cloudinary images when the avatar is replaced.
30. No pagination on the frontend dashboard: it requests `limit: 50` only.
31. Store `phoneNumber` as a string with a validation pattern, not a Number.

---

## Roadmap

- [x] Fix the high-priority issues in the list above
- [x] Free video pipeline: Gemini prompt + Pixabay/Pexels stock clips + FFmpeg
- [ ] Add music and voiceover to the free video
- [ ] Upload rendered MP4 files to Cloudinary or S3 for public URLs
- [ ] Move video generation to a background queue
- [x] Fix the medium-priority issues (items 8-22)
- [x] Add forgot password and reset password pages
- [ ] Add a profile page and session management UI
- [ ] Add a plans and billing page with a real payment provider
- [ ] Add social upload (YouTube first, then Instagram and TikTok)
- [ ] Add tests, CI, and API documentation
