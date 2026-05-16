require("dotenv").config();
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(session({
  secret: process.env.SESSION_SECRET || "sf-secret-key",
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 
  },
}));

app.set('trust proxy', 1);

const SF_LOGIN_URL = "https://login.salesforce.com";
const CLIENT_ID = process.env.SF_CLIENT_ID;
const CLIENT_SECRET = process.env.SF_CLIENT_SECRET;
const REDIRECT_URI =
  process.env.SF_REDIRECT_URI || "http://localhost:5000/auth/callback";

// ── Auth: Login ──────────────────────────────────────────────────────────────
app.get("/auth/login", (req, res) => {
  const authUrl =
    `${SF_LOGIN_URL}/services/oauth2/authorize?` +
    `response_type=code` +
    `&client_id=${CLIENT_ID}` +
    `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
    `&scope=full%20refresh_token`;
  res.redirect(authUrl);
});

// ── Auth: Callback ───────────────────────────────────────────────────────────
app.get("/auth/callback", async (req, res) => {
  const { code } = req.query;
  if (!code)
    return res.status(400).json({ error: "No authorization code received" });
  try {
    const tokenRes = await axios.post(
      `${SF_LOGIN_URL}/services/oauth2/token`,
      null,
      {
        params: {
          grant_type: "authorization_code",
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          redirect_uri: REDIRECT_URI,
          code,
        },
      },
    );
    const { access_token, instance_url, refresh_token, id } = tokenRes.data;
    const userRes = await axios.get(id, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    req.session.sf = {
      access_token,
      instance_url,
      refresh_token,
      user: {
        name: userRes.data.display_name,
        email: userRes.data.email,
        username: userRes.data.username,
        orgId: userRes.data.organization_id,
      },
    };
    res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:3000"}?login=success`,
    );
  } catch (err) {
    console.error("OAuth error:", err.response?.data || err.message);
    res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:3000"}?login=error`,
    );
  }
});

app.get("/auth/me", (req, res) => {
  if (!req.session.sf) return res.status(401).json({ authenticated: false });
  res.json({ authenticated: true, user: req.session.sf.user });
});

app.post("/auth/logout", (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

function requireAuth(req, res, next) {
  if (!req.session.sf)
    return res.status(401).json({ error: "Not authenticated" });
  next();
}

// ── GET Validation Rules ─────────────────────────────────────────────────────
app.get("/api/validation-rules", requireAuth, async (req, res) => {
  const { access_token, instance_url } = req.session.sf;
  try {
    const query = encodeURIComponent(
      `SELECT Id, ValidationName, Active, Description, ErrorMessage, ErrorDisplayField, EntityDefinitionId 
       FROM ValidationRule 
       WHERE EntityDefinition.QualifiedApiName = 'Account'`,
    );
    const response = await axios.get(
      `${instance_url}/services/data/v59.0/tooling/query?q=${query}`,
      { headers: { Authorization: `Bearer ${access_token}` } },
    );
    const rules = response.data.records.map((r) => ({
      id: r.Id,
      name: r.ValidationName,
      active: r.Active,
      description: r.Description || "",
      errorMessage: r.ErrorMessage || "",
      errorDisplayField: r.ErrorDisplayField || "",
    }));
    res.json({ rules, total: rules.length });
  } catch (err) {
    console.error("Tooling API error:", err.response?.data || err.message);
    res
      .status(500)
      .json({
        error: "Failed to fetch validation rules",
        details: err.response?.data,
      });
  }
});

// ── PATCH Single Rule (fetch full metadata first, then update) ───────────────
app.patch("/api/validation-rules/:id", requireAuth, async (req, res) => {
  const { access_token, instance_url } = req.session.sf;
  const { id } = req.params;
  const { active } = req.body;

  if (typeof active !== "boolean") {
    return res
      .status(400)
      .json({ error: "`active` boolean field is required" });
  }

  try {
    // Step 1: Fetch full current Metadata
    const fetchRes = await axios.get(
      `${instance_url}/services/data/v59.0/tooling/sobjects/ValidationRule/${id}`,
      { headers: { Authorization: `Bearer ${access_token}` } },
    );
    const currentMetadata = fetchRes.data.Metadata;

    // Step 2: Merge updated active flag and PATCH back
    const updatedMetadata = { ...currentMetadata, active };
    await axios.patch(
      `${instance_url}/services/data/v59.0/tooling/sobjects/ValidationRule/${id}`,
      { Metadata: updatedMetadata },
      {
        headers: {
          Authorization: `Bearer ${access_token}`,
          "Content-Type": "application/json",
        },
      },
    );

    res.json({ success: true, id, active });
  } catch (err) {
    console.error("Toggle error:", err.response?.data || err.message);
    res
      .status(500)
      .json({
        error: "Failed to update validation rule",
        details: err.response?.data,
      });
  }
});

// ── POST Bulk Toggle ─────────────────────────────────────────────────────────
app.post("/api/validation-rules/bulk", requireAuth, async (req, res) => {
  const { access_token, instance_url } = req.session.sf;
  const { ids, active } = req.body;

  if (!Array.isArray(ids) || typeof active !== "boolean") {
    return res
      .status(400)
      .json({ error: "`ids` array and `active` boolean are required" });
  }

  try {
    const results = await Promise.allSettled(
      ids.map(async (id) => {
        // Fetch full metadata for each rule first
        const fetchRes = await axios.get(
          `${instance_url}/services/data/v59.0/tooling/sobjects/ValidationRule/${id}`,
          { headers: { Authorization: `Bearer ${access_token}` } },
        );
        const updatedMetadata = { ...fetchRes.data.Metadata, active };
        return axios.patch(
          `${instance_url}/services/data/v59.0/tooling/sobjects/ValidationRule/${id}`,
          { Metadata: updatedMetadata },
          {
            headers: {
              Authorization: `Bearer ${access_token}`,
              "Content-Type": "application/json",
            },
          },
        );
      }),
    );
    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;
    res.json({ success: true, succeeded, failed, total: ids.length, active });
  } catch (err) {
    console.error("Bulk toggle error:", err.message);
    res.status(500).json({ error: "Bulk update failed" });
  }
});

// ── Health Check ─────────────────────────────────────────────────────────────
app.get("/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date() }),
);

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
  console.log(`   Salesforce OAuth → ${SF_LOGIN_URL}`);
});
