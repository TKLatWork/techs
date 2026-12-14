import { useEffect, useState } from "react";

const API = "/api/packages";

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
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("versions");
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
    setLogs([]);
    setLogDetail(null);
    setWorkspaceEntries([]);
    setWorkspacePreview(null);
    setError("");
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
      }
    } catch (err) {
      setError(err.message);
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

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <h1>Packages</h1>
          <p>Host static and Groovy packages, manage versions, inspect logs and workspaces.</p>
        </div>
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
      </section>

      <section className="workspace-layout">
        <aside className="package-list">
          <h2>Package library</h2>
          {packages.length === 0 ? (
            <p className="muted">No packages yet.</p>
          ) : (
            <ul>
              {packages.map((pkg) => (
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
            <p className="muted">Select a package to manage versions and inspect requests.</p>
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
                <button type="button" className="danger" disabled={busy} onClick={unloadPackage}>
                  Unload
                </button>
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
                          <td>
                            {isActive ? (
                              <span className="badge active">Active</span>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => (hasActive
                                  ? switchVersion(version.version)
                                  : loadVersion(version.version))}
                              >
                                {hasActive ? "Switch" : "Load"}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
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
