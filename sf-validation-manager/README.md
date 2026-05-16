# ⚡ SF Validator — Salesforce Validation Rule Manager

> **CloudVandana Assignment #1 — Associate Software Engineer**

A full-stack React + Node.js web application that connects to your Salesforce Developer Org via OAuth 2.0 and lets you view, activate, deactivate, and deploy Account validation rules using the **Tooling API**.

---

## 📸 Features

| Feature | Description |
|---|---|
| 🔐 OAuth 2.0 Login | Authenticate with Salesforce using Connected App (Web Server Flow) |
| 📋 View Rules | Fetch all Account validation rules via Tooling API |
| 🟢 Toggle Single | Activate or deactivate any individual rule |
| ⚡ Bulk Actions | Enable All / Disable All with one click |
| 🚀 Deploy | Changes applied instantly via Tooling API |
| 🌐 Deployed | Live on Vercel / Railway / Render |

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Axios, CSS Variables
- **Backend**: Node.js, Express, express-session
- **Salesforce**: OAuth 2.0 (Web Server Flow), Tooling API v59.0
- **Auth**: Salesforce Connected App

---

## 🚀 Setup Instructions

### Step 1 — Create Salesforce Developer Org

1. Go to [developer.salesforce.com/signup](https://developer.salesforce.com/signup)
2. Sign up for a free Developer Edition org
3. Verify your email and log in

---

### Step 2 — Create Validation Rules on Account Object

1. Go to **Setup** → **Object Manager** → **Account**
2. Click **Validation Rules** → **New**
3. Create 4–5 rules. Examples:

| Rule Name | Formula | Error Message |
|---|---|---|
| `Account_Name_Required` | `ISBLANK(Name)` | Account Name cannot be blank |
| `Phone_Format_Check` | `NOT(REGEX(Phone, "\\d{10}"))` | Phone must be 10 digits |
| `Annual_Revenue_Positive` | `AnnualRevenue < 0` | Annual Revenue must be positive |
| `Industry_Required` | `ISBLANK(Industry)` | Industry field is required |
| `Website_Format` | `NOT(CONTAINS(Website, "."))` | Enter a valid website URL |

---

### Step 3 — Create a Connected App

1. Go to **Setup** → **App Manager** → **New Connected App**
2. Fill in:
   - **Connected App Name**: `SF Validator Manager`
   - **API Name**: `SF_Validator_Manager`
   - **Contact Email**: your email
3. Check **Enable OAuth Settings**
4. **Callback URL**: `http://localhost:5000/auth/callback`
5. **OAuth Scopes**: Add:
   - `Full access (full)`
   - `Perform requests at any time (refresh_token)`
6. Save → wait 2–10 minutes for propagation
7. Click **Manage Consumer Details** → copy **Consumer Key** and **Consumer Secret**

---

### Step 4 — Configure Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
SF_CLIENT_ID=<your_consumer_key>
SF_CLIENT_SECRET=<your_consumer_secret>
SF_REDIRECT_URI=http://localhost:5000/auth/callback
SESSION_SECRET=any_random_long_string
FRONTEND_URL=http://localhost:3000
PORT=5000
```

---

### Step 5 — Install & Run

```bash
# Install all dependencies
npm run install:all

# Terminal 1 — Start backend
npm run dev:backend

# Terminal 2 — Start frontend
npm run dev:frontend
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
sf-validation-manager/
├── backend/
│   ├── server.js          # Express server + OAuth + API routes
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js         # Root component, session check
│   │   ├── pages/
│   │   │   ├── LoginPage.js   # SF OAuth login screen
│   │   │   └── Dashboard.js   # Rules table + controls
│   │   ├── components/
│   │   │   └── Toast.js       # Notification system
│   │   ├── utils/
│   │   │   └── api.js         # Axios API calls
│   │   └── styles/
│   │       └── globals.css    # Full design system
│   └── package.json
├── package.json           # Root scripts
└── README.md
```

---

## 🌐 Deploying Online

### Backend — Railway / Render
1. Push code to GitHub
2. Connect repo to [Railway](https://railway.app) or [Render](https://render.com)
3. Set environment variables from `.env`
4. Update `SF_REDIRECT_URI` to your deployed backend URL
5. Update `FRONTEND_URL` to your deployed frontend URL

### Frontend — Vercel
1. Push `frontend/` folder to GitHub
2. Import in [Vercel](https://vercel.com)
3. Set `REACT_APP_API_URL=https://your-backend-url.railway.app`
4. Build command: `npm run build`, Output: `build`

### Update Salesforce Connected App
After deploying, add your production callback URL:
```
https://your-backend.railway.app/auth/callback
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/auth/login` | Redirect to Salesforce OAuth |
| `GET` | `/auth/callback` | Handle OAuth code exchange |
| `GET` | `/auth/me` | Check session / user info |
| `POST` | `/auth/logout` | Destroy session |
| `GET` | `/api/validation-rules` | Get all Account rules (Tooling API) |
| `PATCH` | `/api/validation-rules/:id` | Toggle single rule |
| `POST` | `/api/validation-rules/bulk` | Bulk enable/disable |

---

## 📚 Key Concepts Used

- **OAuth 2.0 Web Server Flow**: Authorization Code grant type for secure server-side auth
- **Tooling API**: `services/data/v59.0/tooling/query` for metadata reads, PATCH for updates
- **SOQL Query**: `SELECT ... FROM ValidationRule WHERE EntityDefinition.QualifiedApiName = 'Account'`
- **express-session**: Server-side session for storing access tokens securely

---

## 📬 Submission

Send the following to **careers@cloudvandana.com**:
1. GitHub repository link
2. Deployed application URL
3. Updated resume

---

*Built for CloudVandana ASE Assignment #1*
