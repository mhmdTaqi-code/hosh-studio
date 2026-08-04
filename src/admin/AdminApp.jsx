import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, DimensionLine, Logo, Tag } from "../components/ui.jsx";
import { api } from "../lib/api.js";

const TABS = [
  { id: "projects", label: "PROJECTS" },
  { id: "models", label: "3D MODELS" },
  { id: "gallery", label: "GALLERY" },
  { id: "messages", label: "MESSAGES" },
  { id: "settings", label: "SETTINGS" }
];

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

/** File input that reports upload progress and hands back the stored URL. */
function UploadField({ label, accept, onUploaded }) {
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");

  const handle = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setProgress(0);
    try {
      const result = await api.upload(file, setProgress);
      onUploaded(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress(null);
      e.target.value = "";
    }
  };

  return (
    <div>
      <Field label={label}>
        <input type="file" accept={accept} onChange={handle} />
      </Field>
      {progress !== null && (
        <div className="mono" style={{ fontSize: 11, color: "var(--kashani)", marginTop: -8, marginBottom: 12 }}>
          UPLOADING {progress}%
          <div style={{ height: 2, background: "var(--line-d)", marginTop: 6 }}>
            <div style={{ height: "100%", width: `${progress}%`, background: "var(--kashani)", transition: "width .2s linear" }} />
          </div>
        </div>
      )}
      {error && <p className="mono" style={{ fontSize: 11, color: "#E4756A" }}>{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ login */

function Login({ onDone }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.login(password);
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <form onSubmit={submit} style={{ width: "min(400px,100%)", background: "var(--ink-1)", border: "1px solid var(--line-d)", padding: 32 }}>
        <Logo size={34} wordmark />
        <h1 className="mono" style={{ fontSize: 12, color: "var(--mute)", margin: "24px 0 20px", fontWeight: 400 }}>
          ADMIN · SIGN IN
        </h1>
        <Field label="Password">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="current-password" />
        </Field>
        {error && <p className="mono" style={{ fontSize: 11, color: "#E4756A" }}>{error}</p>}
        <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
          <Button type="submit" arrow disabled={busy}>{busy ? "…" : "Enter"}</Button>
          <Button as={Link} to="/" variant="tertiary">Site</Button>
        </div>
      </form>
    </div>
  );
}

/* --------------------------------------------------------------- projects */

const EMPTY_PROJECT = {
  index: "", title: "", titleAr: "", year: "", location: "", locationAr: "",
  description: "", descriptionAr: "", tags: "", limitation: "", href: "", cover: "",
  renders: [], plans: [], concept: [], order: 99
};

/**
 * Manages one list of captioned images (views, drawings, or concept sheets).
 * Uploading appends; the caption is typed before the upload so it lands with the file.
 */
function ImageList({ title, hint, items, onChange }) {
  const [label, setLabel] = useState("");

  const add = (r) => {
    onChange([...items, { url: r.url, label: label.trim() || r.name.replace(/\.[^.]+$/, "") }]);
    setLabel("");
  };
  const remove = (i) => onChange(items.filter((_, n) => n !== i));
  const move = (i, dir) => {
    const next = [...items];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div style={{ border: "1px solid var(--line-d)", padding: 16, marginBottom: 16 }}>
      <div className="mono" style={{ fontSize: 11, letterSpacing: "var(--tracking-data-wide)", textTransform: "uppercase", color: "var(--mute)", marginBottom: 4 }}>
        {title} <span style={{ color: "var(--kashani)" }}>{String(items.length).padStart(2, "0")}</span>
      </div>
      {hint && <p style={{ fontSize: 13, color: "var(--faint)", margin: "0 0 14px" }}>{hint}</p>}

      {items.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10, marginBottom: 14 }}>
          {items.map((item, i) => (
            <div key={i} style={{ border: "1px solid var(--line-d)", background: "var(--ink-2)" }}>
              <img src={item.thumb || item.url} alt="" style={{ width: "100%", aspectRatio: "4/3", objectFit: "contain", background: "#fff", display: "block" }} />
              <div style={{ padding: 8 }}>
                <div className="mono" style={{ fontSize: 10, color: "var(--mute)", marginBottom: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.label || "—"}
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <button onClick={() => move(i, -1)} className="mono" style={miniBtn} aria-label="Move earlier">↑</button>
                  <button onClick={() => move(i, 1)} className="mono" style={miniBtn} aria-label="Move later">↓</button>
                  <button onClick={() => remove(i)} className="mono" style={{ ...miniBtn, color: "#E4756A", borderColor: "#5A3330", marginInlineStart: "auto" }} aria-label="Remove">✕</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Field label="Caption for the next upload">
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ground floor" />
      </Field>
      <UploadField label="Add image" accept="image/*" onUploaded={add} />
    </div>
  );
}

const miniBtn = {
  fontSize: 10, padding: "3px 7px", cursor: "pointer", background: "transparent",
  color: "var(--mute)", border: "1px solid var(--line-d-strong)"
};

function ProjectsTab({ content, reload }) {
  const [draft, setDraft] = useState(EMPTY_PROJECT);
  const [editing, setEditing] = useState(null);
  const set = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));
  const setList = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }));

  const payload = () => ({
    ...draft,
    order: Number(draft.order) || 0,
    tags: String(draft.tags).split(",").map((s) => s.trim()).filter(Boolean)
  });

  const save = async () => {
    if (!draft.title.trim()) return;
    editing ? await api.updateProject(editing, payload()) : await api.createProject(payload());
    setDraft(EMPTY_PROJECT);
    setEditing(null);
    reload();
  };

  const edit = (p) => {
    setEditing(p.id);
    setDraft({
      ...EMPTY_PROJECT, ...p,
      tags: (p.tags || []).join(", "),
      renders: p.renders || [], plans: p.plans || [], concept: p.concept || []
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <div className="panel">
        <h2 className="mono" style={{ fontSize: 11, color: "var(--kashani)", margin: "0 0 18px", fontWeight: 400 }}>
          {editing ? "EDIT PROJECT" : "NEW PROJECT"}
        </h2>
        <div className="row">
          <Field label="Sheet index (01)"><input value={draft.index} onChange={set("index")} /></Field>
          <Field label="Order"><input type="number" value={draft.order} onChange={set("order")} /></Field>
        </div>
        <div className="row">
          <Field label="Title (EN)"><input value={draft.title} onChange={set("title")} /></Field>
          <Field label="Title (AR)"><input value={draft.titleAr} onChange={set("titleAr")} dir="rtl" /></Field>
        </div>
        <div className="row">
          <Field label="Year"><input value={draft.year} onChange={set("year")} placeholder="2026" /></Field>
          <Field label="Location (EN)"><input value={draft.location} onChange={set("location")} placeholder="Baghdad, Iraq" /></Field>
          <Field label="Location (AR)"><input value={draft.locationAr} onChange={set("locationAr")} dir="rtl" /></Field>
        </div>
        <Field label="Description (EN)"><textarea value={draft.description} onChange={set("description")} /></Field>
        <Field label="Description (AR)"><textarea value={draft.descriptionAr} onChange={set("descriptionAr")} dir="rtl" /></Field>
        <div className="row">
          <Field label="Tags (comma separated)"><input value={draft.tags} onChange={set("tags")} placeholder="MCP, PYREVIT, RAG" /></Field>
          <Field label="Link (optional)"><input value={draft.href} onChange={set("href")} placeholder="https://github.com/…" /></Field>
        </div>
        <Field label="Known limitation — say it plainly, never hide it">
          <input value={draft.limitation} onChange={set("limitation")} />
        </Field>
        <UploadField label="Card image" accept="image/*" onUploaded={(r) => setDraft((d) => ({ ...d, cover: r.url }))} />
        {draft.cover && <img src={draft.cover} alt="" style={{ maxHeight: 120, border: "1px solid var(--line-d)", marginBottom: 16 }} />}

        <ImageList
          title="Views"
          hint="Renders and photos. The first one is the hero at the top of the project page."
          items={draft.renders}
          onChange={setList("renders")}
        />
        <ImageList
          title="Drawings"
          hint="Plans, sections, elevations. Shown on white, the way they are drawn."
          items={draft.plans}
          onChange={setList("plans")}
        />
        <ImageList
          title="Concept"
          hint="Sketches and diagrams that explain the idea."
          items={draft.concept}
          onChange={setList("concept")}
        />

        <div style={{ display: "flex", gap: 12 }}>
          <Button onClick={save} arrow>{editing ? "Save" : "Add"}</Button>
          {editing && <Button variant="tertiary" onClick={() => { setEditing(null); setDraft(EMPTY_PROJECT); }}>Cancel</Button>}
        </div>
      </div>

      {content.projects.map((p) => (
        <div key={p.id} className="panel" style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 300px" }}>
            <div className="mono" style={{ fontSize: 11, color: "var(--kashani)", display: "flex", gap: 12 }}>
              <span>{p.index}</span>
              {(p.renders?.length > 0 || p.plans?.length > 0) && (
                <span style={{ color: "var(--faint)" }}>
                  {p.renders?.length || 0} VIEWS · {p.plans?.length || 0} DRAWINGS
                  {p.concept?.length > 0 && ` · ${p.concept.length} CONCEPT`}
                </span>
              )}
            </div>
            <strong style={{ fontFamily: "var(--font-display)", fontSize: 18 }}>{p.title}</strong>
            <p style={{ color: "var(--mute)", fontSize: 14, margin: "6px 0 10px" }}>{p.description}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {(p.tags || []).map((t, i) => <Tag key={i}>{t}</Tag>)}
              {p.limitation && <Tag limitation>KNOWN LIMITATION</Tag>}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="tertiary" onClick={() => edit(p)}>Edit</Button>
            <Button variant="danger" onClick={async () => { await api.deleteProject(p.id); reload(); }}>Delete</Button>
          </div>
        </div>
      ))}
    </>
  );
}

/* ----------------------------------------------------------------- models */

function ModelsTab({ content, reload }) {
  const [pending, setPending] = useState(null);
  const [name, setName] = useState("");
  const [scale, setScale] = useState(1);

  const add = async () => {
    if (!pending) return;
    await api.createModel({ name: name || pending.name, url: pending.url, scale: Number(scale) || 1, featured: content.models.length === 0 });
    setPending(null);
    setName("");
    setScale(1);
    reload();
  };

  return (
    <>
      <div className="panel">
        <h2 className="mono" style={{ fontSize: 11, color: "var(--kashani)", margin: "0 0 18px", fontWeight: 400 }}>UPLOAD 3D MODEL</h2>
        <p style={{ color: "var(--mute)", fontSize: 14, marginTop: 0 }}>
          GLB is the best choice for the web. FBX works too, but keep its textures in the same upload folder — they load by relative path.
        </p>
        <UploadField label="Model file (.glb / .gltf / .fbx)" accept=".glb,.gltf,.fbx" onUploaded={(r) => { setPending(r); setName(r.name.replace(/\.[^.]+$/, "")); }} />
        {pending && (
          <>
            <div className="row">
              <Field label="Display name"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Extra scale"><input type="number" step="0.1" value={scale} onChange={(e) => setScale(e.target.value)} /></Field>
            </div>
            <p className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>{pending.url} · {(pending.size / 1048576).toFixed(1)} MB</p>
            <Button onClick={add} arrow>Publish model</Button>
          </>
        )}
      </div>

      {content.models.length === 0 && (
        <p className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>
          NOTHING PUBLISHED — THE SITE FALLS BACK TO THE BUNDLED /models/3d.fbx
        </p>
      )}

      {content.models.map((m) => (
        <div key={m.id} className="panel" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 260px" }}>
            <strong style={{ fontFamily: "var(--font-display)", fontSize: 17 }}>{m.name}</strong>
            <div className="mono" style={{ fontSize: 10, color: "var(--faint)", marginTop: 6 }}>
              {m.format?.toUpperCase()} · SCALE {m.scale} · {m.url}
            </div>
          </div>
          {m.featured ? <Tag active>HERO MODEL</Tag> : (
            <Button variant="tertiary" onClick={async () => { await api.updateModel(m.id, { featured: true }); reload(); }}>Make hero</Button>
          )}
          <Button variant="danger" onClick={async () => { await api.deleteModel(m.id); reload(); }}>Delete</Button>
        </div>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- gallery */

function GalleryTab({ content, reload }) {
  const [caption, setCaption] = useState("");

  return (
    <>
      <div className="panel">
        <h2 className="mono" style={{ fontSize: 11, color: "var(--kashani)", margin: "0 0 18px", fontWeight: 400 }}>ADD RENDER</h2>
        <Field label="Caption (optional)"><input value={caption} onChange={(e) => setCaption(e.target.value)} /></Field>
        <UploadField
          label="Image"
          accept="image/*"
          onUploaded={async (r) => {
            await api.createGallery({ url: r.url, caption, label: `R-${String(content.gallery.length + 1).padStart(2, "0")}` });
            setCaption("");
            reload();
          }}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 16 }}>
        {content.gallery.map((g) => (
          <div key={g.id} style={{ border: "1px solid var(--line-d)", background: "var(--ink-1)" }}>
            <img src={g.url} alt={g.caption} style={{ aspectRatio: "4/3", objectFit: "cover", width: "100%" }} />
            <div style={{ padding: 12 }}>
              <div className="mono" style={{ fontSize: 10, color: "var(--faint)", marginBottom: 10 }}>{g.label} {g.caption && `· ${g.caption}`}</div>
              <Button variant="danger" onClick={async () => { await api.deleteGallery(g.id); reload(); }}>Delete</Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* --------------------------------------------------------------- messages */

function MessagesTab() {
  const [data, setData] = useState(null);
  const load = useCallback(() => { api.messages().then(setData); }, []);
  useEffect(load, [load]);

  if (!data) return <p className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>LOADING…</p>;

  const { messages, mailConfigured } = data;

  return (
    <>
      {!mailConfigured && (
        <div style={{ borderInlineStart: "2px solid var(--kashani)", background: "var(--kashani-dim)", padding: "14px 18px", marginBottom: 24 }}>
          <span className="mono" style={{ fontSize: 11, color: "var(--kashani)" }}>
            SMTP NOT CONFIGURED — MESSAGES ARE SAVED HERE BUT NOT FORWARDED TO YOUR INBOX.
            SET SMTP_HOST / SMTP_USER / SMTP_PASS IN .env TO GET THEM BY EMAIL.
          </span>
        </div>
      )}

      {messages.length === 0 && (
        <p className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>NO MESSAGES YET</p>
      )}

      {messages.map((m) => (
        <div key={m.id} className="panel" style={{ borderInlineStart: m.read ? "1px solid var(--line-d)" : "2px solid var(--kashani)" }}>
          <div className="mono" style={{ fontSize: 10, color: "var(--faint)", display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 10 }}>
            <span>{new Date(m.at).toLocaleString()}</span>
            <span style={{ color: m.emailed ? "var(--kashani)" : "var(--faint)" }}>
              {m.emailed ? "EMAILED" : "STORED ONLY"}
            </span>
          </div>
          <strong style={{ fontFamily: "var(--font-display)", fontSize: 17 }}>{m.name}</strong>
          <div style={{ marginBottom: 12 }}>
            <a href={`mailto:${m.email}`} className="mono" style={{ fontSize: 11 }} dir="ltr">{m.email}</a>
          </div>
          <p style={{ color: "var(--paper)", fontSize: 15, lineHeight: 1.6, whiteSpace: "pre-wrap", margin: "0 0 16px" }}>{m.message}</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Button as="a" href={`mailto:${m.email}?subject=Re: your message`} variant="tertiary">Reply</Button>
            <Button variant="tertiary" onClick={async () => { await api.markMessage(m.id, !m.read); load(); }}>
              {m.read ? "Mark unread" : "Mark read"}
            </Button>
            <Button variant="danger" onClick={async () => { await api.deleteMessage(m.id); load(); }}>Delete</Button>
          </div>
        </div>
      ))}
    </>
  );
}

/* --------------------------------------------------------------- settings */

function SettingsTab({ content, reload }) {
  const [s, setS] = useState(content.settings);
  const [saved, setSaved] = useState(false);
  const set = (k) => (e) => setS((v) => ({ ...v, [k]: e.target.value }));
  const setLang = (k, lang) => (e) => setS((v) => ({ ...v, [k]: { ...v[k], [lang]: e.target.value } }));

  const save = async () => {
    await api.saveSettings(s);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    reload();
  };

  return (
    <div className="panel">
      <h2 className="mono" style={{ fontSize: 11, color: "var(--kashani)", margin: "0 0 18px", fontWeight: 400 }}>SITE SETTINGS</h2>

      <div className="row">
        <Field label="Owner name"><input value={s.ownerName} onChange={set("ownerName")} /></Field>
        <Field label="Email"><input value={s.email} onChange={set("email")} /></Field>
      </div>

      <UploadField label="Portrait photo" accept="image/*" onUploaded={(r) => setS((v) => ({ ...v, portrait: r.url }))} />
      {s.portrait && <img src={s.portrait} alt="" style={{ maxHeight: 180, border: "1px solid var(--line-d)", marginBottom: 16 }} />}

      <UploadField label="CV (PDF)" accept=".pdf" onUploaded={(r) => setS((v) => ({ ...v, cvUrl: r.url }))} />
      {s.cvUrl && <p className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>{s.cvUrl}</p>}

      <DimensionLine style={{ margin: "24px 0" }} />

      <div className="row">
        <Field label="Hero line (EN)"><input value={s.hero?.en || ""} onChange={setLang("hero", "en")} /></Field>
        <Field label="Hero line (AR)"><input value={s.hero?.ar || ""} onChange={setLang("hero", "ar")} dir="rtl" /></Field>
      </div>
      <Field label="Hero lead (EN)"><textarea value={s.heroLead?.en || ""} onChange={setLang("heroLead", "en")} /></Field>
      <Field label="Hero lead (AR)"><textarea value={s.heroLead?.ar || ""} onChange={setLang("heroLead", "ar")} dir="rtl" /></Field>
      <Field label="About (EN)"><textarea value={s.about?.en || ""} onChange={setLang("about", "en")} style={{ minHeight: 130 }} /></Field>
      <Field label="About (AR)"><textarea value={s.about?.ar || ""} onChange={setLang("about", "ar")} dir="rtl" style={{ minHeight: 130 }} /></Field>

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Button onClick={save} arrow>Save</Button>
        {saved && <span className="mono" style={{ fontSize: 11, color: "var(--kashani)" }}>SAVED</span>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- container */

export default function AdminApp() {
  const [auth, setAuth] = useState(null);
  const [content, setContent] = useState(null);
  const [tab, setTab] = useState("projects");

  const reload = useCallback(() => { api.content().then(setContent); }, []);
  const check = useCallback(() => { api.me().then(setAuth).catch(() => setAuth({ authenticated: false })); }, []);

  useEffect(check, [check]);
  useEffect(() => { if (auth?.authenticated) reload(); }, [auth, reload]);

  if (!auth) return <div className="mono" style={{ padding: 40, color: "var(--faint)" }}>…</div>;
  if (!auth.authenticated) return <div className="admin"><Login onDone={check} /></div>;
  if (!content) return <div className="mono" style={{ padding: 40, color: "var(--faint)" }}>LOADING…</div>;

  const props = { content, reload };

  return (
    <div className="admin">
      <nav style={{ display: "flex", alignItems: "center", gap: 20, padding: "0 var(--gutter)", height: 64, borderBottom: "1px solid var(--line-d)", background: "var(--ink-1)", position: "sticky", top: 0, zIndex: 10 }}>
        <Logo size={28} wordmark />
        <span className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>ADMIN</span>
        <div style={{ marginInlineStart: "auto", display: "flex", gap: 12 }}>
          <Button as={Link} to="/" variant="tertiary">View site</Button>
          <Button variant="tertiary" onClick={async () => { await api.logout(); check(); }}>Sign out</Button>
        </div>
      </nav>

      <div className="container" style={{ paddingTop: 32, paddingBottom: 80 }}>
        {auth.usingDefaults && (
          <div style={{ borderInlineStart: "2px solid var(--kashani)", background: "var(--kashani-dim)", padding: "12px 16px", marginBottom: 24 }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--kashani)" }}>
              DEFAULT PASSWORD IN USE — COPY .env.example TO .env AND CHANGE IT BEFORE EXPOSING THIS SERVER
            </span>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 28, flexWrap: "wrap" }}>
          {TABS.map((x) => (
            <button
              key={x.id}
              onClick={() => setTab(x.id)}
              className="mono"
              style={{
                fontSize: 11,
                padding: "8px 14px",
                cursor: "pointer",
                border: `1px solid ${tab === x.id ? "var(--kashani)" : "var(--line-d-strong)"}`,
                background: tab === x.id ? "var(--kashani-dim)" : "transparent",
                color: tab === x.id ? "var(--kashani)" : "var(--mute)"
              }}
            >
              {x.label}
            </button>
          ))}
        </div>

        {tab === "projects" && <ProjectsTab {...props} />}
        {tab === "models" && <ModelsTab {...props} />}
        {tab === "gallery" && <GalleryTab {...props} />}
        {tab === "messages" && <MessagesTab />}
        {tab === "settings" && <SettingsTab key={JSON.stringify(content.settings)} {...props} />}
      </div>
    </div>
  );
}
