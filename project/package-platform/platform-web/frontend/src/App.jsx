import { useEffect, useState } from "react";

const API = "/api/packages";
const DEFAULT_STATIC = "<!doctype html>\n<html>\n  <body>\n    <h1>Hello package</h1>\n  </body>\n</html>";
const DEFAULT_GROOVY = "import org.slf4j.Logger\n\nMap handle(Map request, File workspace, Logger log) {\n  return [\n    status: 200,\n    headers: [\"Content-Type\": \"application/json\"],\n    body: [ok: true]\n  ]\n}\n";

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const body = await response.json();
      if (body && body.error) message = body.error;
    } catch {
      // keep status text when the body is not JSON
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) return response.json();
  return response.text();
}

function App() {
  const [packages, setPackages] = useState([]);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("versions");
  const [entry, setEntry] = useState(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({
    id: "",
    name: "",
    version: "1.0.0",
    type: "static",
    content: DEFAULT_STATIC
  });
  const [restMethod, setRestMethod] = useState("GET");
  const [restPath, setRestPath] = useState("/");
  const [restQuery, setRestQuery] = useState("");
  const [restHeaders, setRestHeaders] = useState("");
  const [restBody, setRestBody] = useState("");
  const [restResponse, setRestResponse] = useState(null);
  const [restError, setRestError] = useState("");
  const [logs, setLogs] = useState([]);
  const [logDetail, setLogDetail] = useState(null);
  const [workspaceEntries, setWorkspaceEntries] = useState([]);
  const [workspacePreview, setWorkspacePreview] = useState(null);
  const [busy, setBusy] = useState(false);

  async function loadPackages() {
    try {
      setPackages(await apiRequest(API));
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadDetail(id) {
    try {
      const data = await apiRequest(`${API}/${encodeURIComponent(id)}`);
      setDetail(data);
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }

  useEffect(() => {
    loadPackages();
    const timer = window.setInterval(loadPackages, 1000);
    return () => window.clearInterval(timer);
  }, []);

  function selectedVersion(data) {
    if (!data) return "";
    if (data.activeVersion) return data.activeVersion;
    return data.versions && data.versions.length ? data.versions[0].version : "";
  }

  async function selectPackage(id) {
    setSelectedId(id);
    setTab("versions");
    setNotice("");
    setEntry(null);
    setLogs([]);
    setLogDetail(null);
    setWorkspaceEntries([]);
    setWorkspacePreview(null);
    setError("");
    setRestMethod("GET");
    setRestPath("/");
    setRestQuery("");
    setRestHeaders("");
    setRestBody("");
    setRestResponse(null);
    setRestError("");
    await loadDetail(id);
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (!file) {
      setError("Choose a package ZIP file first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      await apiRequest(API, { method: "POST", body: form });
      setFile(null);
      const input = document.getElementById("package-zip");
      if (input) input.value = "";
      await loadPackages();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function runLifecycle(action) {
    if (!selectedId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      await loadDetail(selectedId);
      await loadPackages();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function openCreateEditor() {
    setCreating(true);
    setDraft({
      id: "",
      name: "",
      version: "1.0.0",
      type: "static",
      content: DEFAULT_STATIC
    });
    setError("");
    setNotice("");
  }

  function updateDraft(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  function changeDraftType(type) {
    setDraft((previous) => {
      const isDefault = !previous.content
        || previous.content === DEFAULT_STATIC
        || previous.content === DEFAULT_GROOVY;
      return {
        ...previous,
        type,
        content: isDefault ? (type === "groovy" ? DEFAULT_GROOVY : DEFAULT_STATIC) : previous.content
      };
    });
  }

  async function createFromEditor(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`${API}/from-editor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft)
      });
      setCreating(false);
      await loadPackages();
      setSelectedId(draft.id);
      setTab("versions");
      setEntry(null);
      setLogs([]);
      setLogDetail(null);
      setWorkspaceEntries([]);
      setWorkspacePreview(null);
      try {
        const data = await apiRequest(`${API}/${encodeURIComponent(draft.id)}`);
        setDetail(data);
      } catch {
        setDetail(null);
      }
      setNotice("Created");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteVersion(version) {
    if (!selectedId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(
        `${API}/${encodeURIComponent(selectedId)}/versions/${encodeURIComponent(version)}`,
        { method: "DELETE" }
      );
      setNotice("Deleted");
      await loadPackages();
      try {
        const data = await apiRequest(`${API}/${encodeURIComponent(selectedId)}`);
        setDetail(data);
      } catch {
        setDetail(null);
        setSelectedId(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function openEntry() {
    if (!detail) return;
    const version = selectedVersion(detail);
    if (!version) return;
    setEntry(null);
    setError("");
    try {
      const data = await apiRequest(
        `${API}/${encodeURIComponent(detail.id)}/versions/${encodeURIComponent(version)}/entry`
      );
      setEntry(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveEntry() {
    if (!detail || !entry) return;
    const version = selectedVersion(detail);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await apiRequest(
        `${API}/${encodeURIComponent(detail.id)}/versions/${encodeURIComponent(version)}/entry`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: entry.content })
        }
      );
      setEntry(updated);
      setNotice("Saved");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function loadVersion(version) {
    return runLifecycle(() =>
      apiRequest(`${API}/${encodeURIComponent(selectedId)}/versions/${encodeURIComponent(version)}/load`, {
        method: "POST"
      })
    );
  }

  function switchVersion(version) {
    return runLifecycle(() =>
      apiRequest(`${API}/${encodeURIComponent(selectedId)}/switch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version })
      })
    );
  }

  function unloadPackage() {
    return runLifecycle(() =>
      apiRequest(`${API}/${encodeURIComponent(selectedId)}/unload`, { method: "POST" })
    );
  }

  async function workspaceTree(id, version, path = "") {
    const query = new URLSearchParams({ version, path });
    const entries = await apiRequest(`${API}/${encodeURIComponent(id)}/workspace?${query.toString()}`);
    let all = [...entries];
    for (const entry of entries) {
      if (entry.directory) {
        all = all.concat(await workspaceTree(id, version, entry.path));
      }
    }
    return all;
  }

  async function openTab(nextTab) {
    setTab(nextTab);
    if (!detail) return;
    const version = selectedVersion(detail);
    if (!version) return;
    setError("");
    try {
      if (nextTab === "logs") {
        const query = new URLSearchParams({ version });
        setLogs(await apiRequest(
          `${API}/${encodeURIComponent(detail.id)}/logs?${query.toString()}`
        ));
      } else if (nextTab === "workspace") {
        setWorkspacePreview(null);
        setWorkspaceEntries(await workspaceTree(detail.id, version));
      } else if (nextTab === "source") {
        await openEntry();
      }
    } catch (err) {
      setError(err.message);
    }
  }

  function parseParams(text) {
    const params = new URLSearchParams();
    String(text || "")
      .split(/[\n&]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => {
        const index = item.indexOf("=");
        if (index > 0) {
          params.append(item.slice(0, index).trim(), item.slice(index + 1).trim());
        }
      });
    return params;
  }

  function parseHeaders(text) {
    const headers = {};
    String(text || "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((line) => {
        const index = line.indexOf(":");
        if (index > 0) {
          headers[line.slice(0, index).trim()] = line.slice(index + 1).trim();
        }
      });
    return headers;
  }

  async function sendRest() {
    if (!detail) return;
    const base = `/p/${encodeURIComponent(detail.id)}`;
    const path = restPath.trim()
      ? (restPath.trim().startsWith("/") ? restPath.trim() : "/" + restPath.trim())
      : "/";
    const query = parseParams(restQuery).toString();
    const url = base + path + (query ? "?" + query : "");
    const headers = parseHeaders(restHeaders);
    let body;
    if (restMethod !== "GET" && restMethod !== "HEAD" && restBody.trim()) {
      body = restBody;
      if (!Object.keys(headers).some((key) => key.toLowerCase() === "content-type")) {
        headers["Content-Type"] = "application/json";
      }
    }
    setBusy(true);
    setRestError("");
    try {
      const started = performance.now();
      const response = await fetch(url, { method: restMethod, headers, body });
      const durationMs = Math.round(performance.now() - started);
      const text = await response.text();
      let display = text;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("json") || /^\s*[\[{]/.test(text)) {
        try {
          display = JSON.stringify(JSON.parse(text), null, 2);
        } catch {
          display = text;
        }
      }
      const responseHeaders = [];
      response.headers.forEach((value, key) => responseHeaders.push(`${key}: ${value}`));
      setRestResponse({
        method: restMethod,
        path,
        url,
        status: response.status,
        statusText: response.statusText,
        durationMs,
        headers: responseHeaders,
        body: display
      });
    } catch (err) {
      setRestResponse(null);
      setRestError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function openLog(requestId) {
    if (!detail) return;
    try {
      setLogDetail(await apiRequest(
        `${API}/${encodeURIComponent(detail.id)}/logs/${encodeURIComponent(requestId)}`
      ));
    } catch (err) {
      setError(err.message);
    }
  }

  async function openWorkspaceFile(path) {
    if (!detail) return;
    const version = selectedVersion(detail);
    try {
      const query = new URLSearchParams({ version, path });
      setWorkspacePreview(await apiRequest(
        `${API}/${encodeURIComponent(detail.id)}/workspace/file?${query.toString()}`
      ));
    } catch (err) {
      setError(err.message);
    }
  }

  const packageType = detail && detail.versions && detail.versions.length
    ? String(detail.versions[0].type || "").toLowerCase()
    : "";
  const isStaticPackage = packageType === "static";
  const isGroovyPackage = packageType === "groovy";

  const filteredPackages = packages.filter((pkg) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return `${pkg.id} ${pkg.name || ""}`.toLowerCase().includes(needle);
  });

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <h1>Packages</h1>
          <p>Host static and Groovy packages, manage versions, inspect logs and workspaces.</p>
        </div>
        <button type="button" className="primary" onClick={openCreateEditor}>
          New package
        </button>
      </header>

      <section className="upload-panel">
        <form onSubmit={handleUpload} className="upload-form">
          <label htmlFor="package-zip">Package ZIP</label>
          <input
            id="package-zip"
            type="file"
            accept=".zip,application/zip"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
          />
          <button type="submit" disabled={busy}>Upload</button>
        </form>
        {error ? <p className="error" role="alert">{error}</p> : null}
        {notice ? <p className="notice" role="status">{notice}</p> : null}
      </section>

      {creating ? (
        <section className="create-panel">
          <div className="create-header">
            <h2>New package</h2>
            <button type="button" onClick={() => setCreating(false)}>Cancel</button>
          </div>
          <form className="create-form" onSubmit={createFromEditor}>
            <div className="create-grid">
              <div className="field">
                <label htmlFor="new-package-id">Package ID</label>
                <input
                  id="new-package-id"
                  value={draft.id}
                  onChange={(event) => updateDraft("id", event.target.value)}
                  placeholder="hello-app"
                />
              </div>
              <div className="field">
                <label htmlFor="new-package-name">Package name</label>
                <input
                  id="new-package-name"
                  value={draft.name}
                  onChange={(event) => updateDraft("name", event.target.value)}
                  placeholder="Hello App"
                />
              </div>
              <div className="field">
                <label htmlFor="new-package-version">Version</label>
                <input
                  id="new-package-version"
                  value={draft.version}
                  onChange={(event) => updateDraft("version", event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="new-package-type">Type</label>
                <select
                  id="new-package-type"
                  value={draft.type}
                  onChange={(event) => changeDraftType(event.target.value)}
                >
                  <option value="static">static</option>
                  <option value="groovy">groovy</option>
                </select>
              </div>
            </div>
            <label htmlFor="new-package-source">New package source</label>
            <textarea
              id="new-package-source"
              className="source-editor"
              rows={12}
              spellCheck={false}
              value={draft.content}
              onChange={(event) => updateDraft("content", event.target.value)}
            />
            <div className="create-actions">
              <button type="submit" className="primary" disabled={busy}>Create package</button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="workspace-layout">
        <aside className="package-list">
          <h2>Package library</h2>
          <div className="search-field">
            <label htmlFor="package-search">Search packages</label>
            <input
              id="package-search"
              type="search"
              value={query}
              placeholder="Search packages..."
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          {filteredPackages.length === 0 ? (
            <p className="muted">{packages.length === 0 ? "No packages yet." : "No matching packages."}</p>
          ) : (
            <ul>
              {filteredPackages.map((pkg) => (
                <li key={pkg.id}>
                  <button
                    type="button"
                    className={pkg.id === selectedId ? "package-item active" : "package-item"}
                    onClick={() => selectPackage(pkg.id)}
                  >
                    <span className="package-id">{pkg.id}</span>
                    <span className="package-meta">
                      {pkg.type} · {pkg.activeVersion ? `active ${pkg.activeVersion}` : "inactive"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="package-detail">
          {!detail ? (
            <p className="muted">
              {packages.length === 0
                ? "No packages yet. Use New package to create one from the editor."
                : "Select a package to manage versions and inspect requests."}
            </p>
          ) : (
            <>
              <div className="detail-header">
                <div>
                  <h2>{detail.name || detail.id}</h2>
                  <p className="muted">
                    {detail.id} · {detail.hostUrl} · {detail.activeVersion
                      ? `active ${detail.activeVersion}`
                      : "not loaded"}
                  </p>
                </div>
                <div className="detail-actions">
                  {isStaticPackage ? (
                    detail.activeVersion ? (
                      <a
                        className="action-link"
                        href={detail.hostUrl || `/p/${encodeURIComponent(detail.id)}/`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open package
                      </a>
                    ) : (
                      <button type="button" disabled>Open package</button>
                    )
                  ) : null}
                  <button type="button" className="danger" disabled={busy} onClick={unloadPackage}>
                    Unload
                  </button>
                </div>
              </div>

              <div className="tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "versions"}
                  className={tab === "versions" ? "active" : ""}
                  onClick={() => openTab("versions")}
                >
                  Versions
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "source"}
                  className={tab === "source" ? "active" : ""}
                  onClick={() => openTab("source")}
                >
                  Source
                </button>
                {isGroovyPackage ? (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "rest"}
                    className={tab === "rest" ? "active" : ""}
                    onClick={() => openTab("rest")}
                  >
                    REST Requestor
                  </button>
                ) : null}
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "logs"}
                  className={tab === "logs" ? "active" : ""}
                  onClick={() => openTab("logs")}
                >
                  Logs
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "workspace"}
                  className={tab === "workspace" ? "active" : ""}
                  onClick={() => openTab("workspace")}
                >
                  Workspace
                </button>
              </div>

              {tab === "versions" ? (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Version</th>
                      <th>State</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detail.versions || []).map((version) => {
                      const isActive = version.active || version.version === detail.activeVersion;
                      const hasActive = Boolean(detail.activeVersion);
                      return (
                        <tr key={version.version}>
                          <td>{version.version}</td>
                          <td>{version.state}</td>
                          <td className="row-actions">
                            {isActive ? (
                              <span className="badge active">Active</span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => (hasActive
                                    ? switchVersion(version.version)
                                    : loadVersion(version.version))}
                                >
                                  {hasActive ? "Switch" : "Load"}
                                </button>
                                <button
                                  type="button"
                                  className="danger"
                                  disabled={busy}
                                  onClick={() => deleteVersion(version.version)}
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : null}

              {tab === "source" ? (
                <div className="editor-panel">
                  {!entry ? (
                    <p className="muted">Loading source...</p>
                  ) : (
                    <>
                      <div className="editor-toolbar">
                        <div className="editor-path">
                          {entry.path} · {detail.id}@{entry.version}
                        </div>
                        <div className="row-actions">
                          <button type="button" disabled={busy} onClick={openEntry}>Reload</button>
                          <button type="button" disabled={busy} onClick={saveEntry}>Save / Submit</button>
                        </div>
                      </div>
                      <label htmlFor="entry-editor">Source editor</label>
                      <textarea
                        id="entry-editor"
                        className="source-editor"
                        rows={16}
                        spellCheck={false}
                        value={entry.content}
                        onChange={(event) => setEntry({ ...entry, content: event.target.value })}
                      />
                    </>
                  )}
                </div>
              ) : null}

              {tab === "rest" && isGroovyPackage ? (
                <div className="rest-panel">
                  <div className="rest-grid">
                    <div className="field">
                      <label htmlFor="rest-method">Method</label>
                      <select
                        id="rest-method"
                        value={restMethod}
                        onChange={(event) => setRestMethod(event.target.value)}
                      >
                        {["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"].map((method) => (
                          <option key={method} value={method}>{method}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="rest-path">Path</label>
                      <input
                        id="rest-path"
                        value={restPath}
                        placeholder="/"
                        onChange={(event) => setRestPath(event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="rest-query">Query params</label>
                      <input
                        id="rest-query"
                        value={restQuery}
                        placeholder="a=1&b=2"
                        onChange={(event) => setRestQuery(event.target.value)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="rest-headers">Request headers</label>
                    <textarea
                      id="rest-headers"
                      className="rest-headers"
                      rows={2}
                      spellCheck={false}
                      value={restHeaders}
                      placeholder="Content-Type: application/json"
                      onChange={(event) => setRestHeaders(event.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="rest-body">Request body</label>
                    <textarea
                      id="rest-body"
                      className="source-editor rest-body"
                      rows={5}
                      spellCheck={false}
                      value={restBody}
                      placeholder='{"name":"dummy-task"}'
                      onChange={(event) => setRestBody(event.target.value)}
                    />
                  </div>
                  <div className="create-actions">
                    <button type="button" className="primary" disabled={busy} onClick={sendRest}>
                      Send
                    </button>
                  </div>
                  {restError ? <p className="error" role="alert">{restError}</p> : null}
                  {restResponse ? (
                    <section className="response-panel" aria-label="Response">
                      <div className="response-summary">
                        <strong>{restResponse.method} {restResponse.path}</strong>
                        <span className={restResponse.status >= 400 ? "badge error" : "badge ok"}>
                          {restResponse.status} {restResponse.statusText}
                        </span>
                        <span className="muted">{restResponse.durationMs} ms</span>
                      </div>
                      <div className="mono">{restResponse.url}</div>
                      <div className="response-label">Response headers</div>
                      <output aria-label="Response headers" className="response-block">
                        {restResponse.headers.join("\n")}
                      </output>
                      <div className="response-label">Response body</div>
                      <output aria-label="Response body" className="response-block">
                        {restResponse.body}
                      </output>
                    </section>
                  ) : null}
                </div>
              ) : null}

              {tab === "logs" ? (
                <div className="logs-layout">
                  {logs.length === 0 ? (
                    <p className="muted">No requests recorded.</p>
                  ) : (
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Method</th>
                          <th>Path</th>
                          <th>Status</th>
                          <th>Duration</th>
                        </tr>
                      </thead>
                      <tbody>
                        {logs.map((entry) => (
                          <tr key={entry.requestId} className="clickable" onClick={() => openLog(entry.requestId)}>
                            <td>{entry.method}</td>
                            <td>{entry.path}</td>
                            <td>{entry.status}</td>
                            <td>{entry.durationMs} ms</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {logDetail ? (
                    <div className="log-detail">
                      <h3>Request {logDetail.requestId}</h3>
                      <pre>{(logDetail.logLines || []).join("\n")}</pre>
                      {logDetail.error ? <pre className="error">{logDetail.error}</pre> : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {tab === "workspace" ? (
                <div className="workspace-grid">
                  <div className="workspace-files">
                    {workspaceEntries.length === 0 ? (
                      <p className="muted">Workspace is empty.</p>
                    ) : (
                      <ul>
                        {workspaceEntries.map((entry) => (
                          <li key={entry.path}>
                            <button
                              type="button"
                              className={entry.directory ? "dir-entry" : "file-entry"}
                              onClick={() => {
                                if (!entry.directory) openWorkspaceFile(entry.path);
                              }}
                            >
                              {entry.path}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="workspace-preview">
                    {workspacePreview !== null ? <pre>{workspacePreview}</pre> : (
                      <p className="muted">Select a file to preview.</p>
                    )}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </section>
      </section>
    </main>
  );
}

export default App;
