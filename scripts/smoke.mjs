/**
 * End-to-end smoke test for the admin API.
 * Start the server first (npm run dev:api), then: node scripts/smoke.mjs
 */
const BASE = process.env.SMOKE_BASE || "http://localhost:5176";
const PASSWORD = process.env.ADMIN_PASSWORD || "hosh-admin";

let cookie = "";
let failures = 0;

const check = (name, ok, detail = "") => {
  console.log(`${ok ? "  ok  " : " FAIL "} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
};

async function call(method, path, body, useCookie = true) {
  const headers = {};
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (useCookie && cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: res.status, json, text };
}

console.log(`\nhosh-studio API smoke test → ${BASE}\n`);

// 1. public content is readable without a session
let r = await call("GET", "/api/content", undefined, false);
check("GET /api/content is public", r.status === 200 && Array.isArray(r.json?.projects), `status ${r.status}`);
const projectsBefore = r.json?.projects?.length ?? 0;

// 2. writes are rejected without a session
r = await call("POST", "/api/projects", { title: "should not exist" }, false);
check("POST /api/projects rejects anonymous callers", r.status === 401, `status ${r.status}`);

// 3. a wrong password is rejected
r = await call("POST", "/api/auth/login", { password: "definitely-not-the-password" }, false);
check("login rejects a wrong password", r.status === 401, `status ${r.status}`);
cookie = "";

// 4. the configured password is accepted
r = await call("POST", "/api/auth/login", { password: PASSWORD }, false);
check("login accepts the configured password", r.status === 200 && cookie.includes("hosh_admin"), `status ${r.status}`);

r = await call("GET", "/api/auth/me");
check("session is recognised", r.json?.authenticated === true);

// 5. create a project
r = await call("POST", "/api/projects", { title: "Smoke test project", tags: ["SMOKE"], limitation: "temporary" });
const projectId = r.json?.id;
check("create project", r.status === 201 && Boolean(projectId), `status ${r.status}`);

// 6. update it
r = await call("PUT", `/api/projects/${projectId}`, { title: "Smoke test renamed" });
check("update project", r.status === 200 && r.json?.title === "Smoke test renamed");

// 7. upload a file
const form = new FormData();
form.append("file", new Blob([Buffer.from("iVBORw0KGgo=", "base64")], { type: "image/png" }), "smoke.png");
r = await call("POST", "/api/upload", form);
const uploadedUrl = r.json?.url;
check("upload a file", r.status === 201 && uploadedUrl?.startsWith("/uploads/"), `status ${r.status} ${r.json?.error ?? ""}`);

// 8. an unsupported extension is refused
const bad = new FormData();
bad.append("file", new Blob([Buffer.from("test")], { type: "application/x-msdownload" }), "payload.exe");
r = await call("POST", "/api/upload", bad);
check("upload rejects an unsupported extension", r.status === 400, `status ${r.status}`);

// 9. publish a model pointing at the upload
r = await call("POST", "/api/models", { name: "Smoke model", url: uploadedUrl, featured: true });
const modelId = r.json?.id;
check("publish model", r.status === 201 && Boolean(modelId), `status ${r.status}`);

// 10. everything shows up on the public endpoint
r = await call("GET", "/api/content", undefined, false);
check("new project is public", r.json?.projects?.some((p) => p.id === projectId));
check("new model is public and featured", r.json?.models?.some((m) => m.id === modelId && m.featured));

// 11. clean up
await call("DELETE", `/api/models/${modelId}`);
await call("DELETE", `/api/projects/${projectId}`);
r = await call("GET", "/api/content", undefined, false);
check("cleanup restored the original project count", r.json?.projects?.length === projectsBefore, `${r.json?.projects?.length} vs ${projectsBefore}`);

// 12. sign out invalidates the session
await call("POST", "/api/auth/logout");
cookie = "";
r = await call("POST", "/api/projects", { title: "after logout" }, false);
check("writes rejected after sign out", r.status === 401, `status ${r.status}`);

console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`}\n`);
process.exit(failures === 0 ? 0 : 1);
