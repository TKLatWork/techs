import { useEffect, useRef, useState } from "react";

const API = "/api-index/api";

async function request(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const body = await response.json();
      if (body && body.error) message = body.error;
    } catch {
      // keep default
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  const type = response.headers.get("content-type") || "";
  if (type.includes("json")) return response.json();
  return response.text();
}

function linkHref(item, rel) {
  return item && item._links && item._links[rel] ? item._links[rel].href : "";
}

function blankDraft() {
  return {
    id: "",
    title: "",
    description: "",
    baseUrl: "",
    docsUrl: "",
    uiUrl: "",
    tags: "",
    version: "1.0.0",
    order: "",
    enabled: "true"
  };
}

function App() {
  const [mode, setMode] = useState("viewer");
  const [items, setItems] = useState([]);
  const [rootLinks, setRootLinks] = useState({});
  const [selectedId, setSelectedId] = useState("api-index");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState(blankDraft());
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const swaggerHost = useRef(null);
  const fileInput = useRef(null);
  const urlInput = useRef(null);

  async function refresh() {
    try {
      const [root, collection] = await Promise.all([
        request(API),
        request(`${API}/items`)
      ]);
      const list = (collection && collection._embedded && collection._embedded.items) || [];
      setItems(list);
      setRootLinks((root && root._links) || {});
      setSelectedId((current) => {
        if (current && list.some((item) => item.id === current) && current !== editingId) return current;
        return list.length ? list[0].id : current;
      });
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (mode !== "viewer" || !swaggerHost.current) return undefined;
    const host = swaggerHost.current;
    host.innerHTML = "";
    let cancelled = false;
    const item = items.find((candidate) => candidate.id === selectedId) || items[0];
    if (!item) return undefined;

    async function renderSpec() {
      let spec = null;
      const href = linkHref(item, "openapi");
      if (href) {
        try {
          spec = await request(href);
        } catch {
          spec = null;
        }
      }
      if (!spec) {
        spec = {
          openapi: "3.0.3",
          info: {
            title: item.title || item.id,
            version: item.version || "1.0.0",
            description: item.description || ""
          },
          servers: [{ url: item.baseUrl || "/" }],
          paths: {
            "/": {
              get: {
                summary: "Base URL for " + (item.title || item.id),
                responses: { "200": { description: "OK" } }
              }
            }
          }
        };
      }
      if (cancelled) return;
      if (window.SwaggerUIBundle) {
        window.SwaggerUIBundle({
          spec,
          domNode: host,
          deepLinking: false,
          docExpansion: "list",
          defaultModelsExpandDepth: 1,
          layout: "BaseLayout"
        });
      } else {
        host.textContent = JSON.stringify(spec, null, 2);
      }
    }
    renderSpec();
    return () => {
      cancelled = true;
      host.innerHTML = "";
    };
  }, [mode, selectedId, items]);

  function updateDraft(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  function editItem(item) {
    setEditingId(item.id);
    setMode("editor");
    setError("");
    setMessage("");
    setDraft({
      id: item.id,
      title: item.title || "",
      description: item.description || "",
      baseUrl: item.baseUrl || "",
      docsUrl: item.docsUrl || "",
      uiUrl: item.uiUrl || "",
      tags: (item.tags || []).join(", "),
      version: item.version || "1.0.0",
      order: item.order === undefined || item.order === null ? "" : String(item.order),
      enabled: item.enabled === false ? "false" : "true"
    });
  }

  async function saveItem(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const payload = {
      id: draft.id.trim(),
      title: draft.title.trim(),
      description: draft.description,
      baseUrl: draft.baseUrl.trim(),
      docsUrl: draft.docsUrl,
      uiUrl: draft.uiUrl,
      tags: draft.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      version: draft.version.trim() || "1.0.0",
      order: draft.order.trim() === "" ? null : Number(draft.order),
      enabled: draft.enabled === "true"
    };
    try {
      if (editingId) {
        await request(`${API}/items/${encodeURIComponent(editingId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        setMessage(`Updated ${editingId}`);
      } else {
        await request(`${API}/items`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        setMessage(`Created ${payload.id}`);
        setSelectedId(payload.id);
      }
      setEditingId(null);
      setDraft(blankDraft());
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem(item) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request(`${API}/items/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      setMessage(`Deleted ${item.id}`);
      if (editingId === item.id) {
        setEditingId(null);
        setDraft(blankDraft());
      }
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleItem(item) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request(`${API}/items/${encodeURIComponent(item.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          title: item.title,
          description: item.description,
          baseUrl: item.baseUrl,
          docsUrl: item.docsUrl,
          uiUrl: item.uiUrl,
          tags: item.tags,
          version: item.version,
          order: item.order,
          enabled: !item.enabled
        })
      });
      setMessage(`Updated ${item.id} enabled=${!item.enabled}`);
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function importFile() {
    const file = fileInput.current && fileInput.current.files && fileInput.current.files[0];
    if (!file) {
      setError("Choose an OpenAPI file first.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const form = new FormData();
      form.append("file", file);
      const created = await request(`${API}/items/from-openapi`, { method: "POST", body: form });
      setMessage(`Imported ${created.id} from OpenAPI file`);
      setSelectedId(created.id);
      if (fileInput.current) fileInput.current.value = "";
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function importUrl() {
    const url = urlInput.current ? urlInput.current.value.trim() : "";
    if (!url) {
      setError("Enter an OpenAPI URL.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const created = await request(`${API}/items/from-openapi-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });
      setMessage(`Imported ${created.id} from OpenAPI URL`);
      setSelectedId(created.id);
      if (urlInput.current) urlInput.current.value = "";
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const selectedItem = items.find((item) => item.id === selectedId) || items[0];

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <h1>API Index</h1>
          <p>Single entry URL: GET /api-index/api · walk HAL links to discover every API.</p>
        </div>
        <div className="mode-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "viewer"}
            className={mode === "viewer" ? "active" : ""}
            onClick={() => setMode("viewer")}
          >
            Viewer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "editor"}
            className={mode === "editor" ? "active" : ""}
            onClick={() => setMode("editor")}
          >
            Editor
          </button>
        </div>
      </header>

      {error ? <p className="error" role="alert">{error}</p> : null}
      {message ? <p className="notice" role="status">{message}</p> : null}

      {mode === "viewer" ? (
        <>
          <div className="url-bar">
            <span className="badge">GET</span>
            <span className="url">/api-index/api</span>
            <span className="badge">application/hal+json</span>
          </div>
          <div className="link-row">
            {["self", "items", "openapi", "ui"].map((rel) => (
              rootLinks[rel] ? (
                <span key={rel} className="link-chip">{rel} → {rootLinks[rel].href}</span>
              ) : null
            ))}
          </div>
          <div className="viewer-layout">
            <aside className="item-sidebar">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.id === (selectedItem && selectedItem.id) ? "item-card active" : "item-card"}
                  onClick={() => setSelectedId(item.id)}
                >
                  <span className="item-title">
                    {item.title}
                    <span className={item.enabled ? "status on" : "status off"}>
                      {item.enabled ? "enabled" : "disabled"}
                    </span>
                  </span>
                  <span className="item-meta">{item.id} · {item.baseUrl}</span>
                </button>
              ))}
            </aside>
            <section className="detail-panel">
              {selectedItem ? (
                <>
                  <div className="detail-head">
                    <div>
                      <h2>{selectedItem.title}</h2>
                      <p>{selectedItem.description || "No description"}</p>
                    </div>
                    <div className="link-row">
                      {["self", "base", "openapi", "docs", "ui"].map((rel) => (
                        linkHref(selectedItem, rel) ? (
                          <span key={rel} className="link-chip">{rel} → {linkHref(selectedItem, rel)}</span>
                        ) : null
                      ))}
                    </div>
                  </div>
                  <div className="swagger-panel" ref={swaggerHost} />
                </>
              ) : (
                <p className="muted">No API items.</p>
              )}
            </section>
          </div>
        </>
      ) : (
        <div className="editor-layout">
          <section className="panel">
            <h2>{editingId ? `Edit item · ${editingId}` : "Add manual API item"}</h2>
            <form className="item-form" onSubmit={saveItem}>
              <label>Item id<input value={draft.id} disabled={Boolean(editingId)} onChange={(e) => updateDraft("id", e.target.value)} placeholder="orders-api" /></label>
              <label>Title<input value={draft.title} onChange={(e) => updateDraft("title", e.target.value)} placeholder="Orders API" /></label>
              <label>Base URL<input value={draft.baseUrl} onChange={(e) => updateDraft("baseUrl", e.target.value)} placeholder="/orders/api" /></label>
              <label>Docs URL<input value={draft.docsUrl} onChange={(e) => updateDraft("docsUrl", e.target.value)} /></label>
              <label>UI URL<input value={draft.uiUrl} onChange={(e) => updateDraft("uiUrl", e.target.value)} /></label>
              <label>Tags<input value={draft.tags} onChange={(e) => updateDraft("tags", e.target.value)} placeholder="orders, core" /></label>
              <label>Version<input value={draft.version} onChange={(e) => updateDraft("version", e.target.value)} /></label>
              <label>Order<input value={draft.order} onChange={(e) => updateDraft("order", e.target.value)} placeholder="auto" /></label>
              <label>Enabled
                <select value={draft.enabled} onChange={(e) => updateDraft("enabled", e.target.value)}>
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              </label>
              <label className="wide">Description<input value={draft.description} onChange={(e) => updateDraft("description", e.target.value)} /></label>
              <div className="actions wide">
                <button type="submit" className="primary" disabled={busy}>{editingId ? "Save changes" : "Add item"}</button>
                {editingId ? (
                  <button type="button" onClick={() => { setEditingId(null); setDraft(blankDraft()); }}>Cancel</button>
                ) : null}
              </div>
            </form>
          </section>

          <section className="panel">
            <h2>Import from OpenAPI</h2>
            <div className="import-grid">
              <div>
                <label>OpenAPI file<input type="file" accept=".json,.yaml,.yml" ref={fileInput} /></label>
                <button type="button" className="primary" disabled={busy} onClick={importFile}>Import file</button>
              </div>
              <div>
                <label>OpenAPI URL<input ref={urlInput} placeholder="https://example.com/openapi.json" /></label>
                <button type="button" className="primary" disabled={busy} onClick={importUrl}>Import URL</button>
              </div>
            </div>
          </section>

          <section className="panel">
            <h2>Manage API items ({items.length})</h2>
            <table className="data-table">
              <thead><tr><th>id</th><th>title</th><th>baseUrl</th><th>source</th><th>enabled</th><th>actions</th></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.title}</td>
                    <td>{item.baseUrl}</td>
                    <td>{item.source}</td>
                    <td><span className={item.enabled ? "status on" : "status off"}>{item.enabled ? "enabled" : "disabled"}</span></td>
                    <td className="row-actions">
                      <button type="button" onClick={() => editItem(item)}>Edit</button>
                      <button type="button" disabled={busy} onClick={() => toggleItem(item)}>{item.enabled ? "Disable" : "Enable"}</button>
                      <button type="button" className="danger" disabled={busy || item.id === "api-index"} onClick={() => deleteItem(item)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </main>
  );
}

export default App;
