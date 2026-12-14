import { useEffect, useState } from "react";

const EMPTY_TEMPLATE = '{\n  "title": ""\n}';
const API = "/data-resource/api";

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const text = await response.text();
      if (text) {
        try {
          const body = JSON.parse(text);
          message = body.error || text;
        } catch {
          message = text;
        }
      }
    } catch {
      // keep status message
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  const type = response.headers.get("content-type") || "";
  if (type.includes("json")) return response.json();
  return response.text();
}

function buildQueryString(filters, sortField, sortDir, typeFilter, includePaging, page, pageSize) {
  const params = new URLSearchParams();
  if (typeFilter.trim()) params.set("type", typeFilter.trim());
  filters.forEach((filter, index) => {
    if (filter.field.trim()) {
      params.set(`fields[${index}].field`, filter.field.trim());
      params.set(`fields[${index}].value`, filter.value);
    }
  });
  if (sortField.trim()) {
    params.set("sort[0].field", sortField.trim());
    params.set("sort[0].direction", sortDir);
  }
  if (includePaging) {
    params.set("page", String(page));
    params.set("size", String(pageSize));
  }
  return params.toString();
}

export default function App() {
  const [apps, setApps] = useState([]);
  const [app, setApp] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [filters, setFilters] = useState([{ field: "", value: "" }]);
  const [sortField, setSortField] = useState("");
  const [sortDir, setSortDir] = useState("asc");
  const [pageSize, setPageSize] = useState(5);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [optionsField, setOptionsField] = useState("tag");
  const [options, setOptions] = useState([]);
  const [docs, setDocs] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [editor, setEditor] = useState(EMPTY_TEMPLATE);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function loadApps(selectApp) {
    const list = await apiRequest(API);
    setApps(Array.isArray(list) ? list : []);
    if (selectApp) setApp(selectApp);
    return list;
  }

  async function loadPage(targetApp = app, targetPage = page) {
    const trimmedApp = String(targetApp || "").trim();
    if (!trimmedApp) {
      setDocs([]);
      setPage(0);
      setTotal(0);
      setTotalPages(0);
      setStatus("Enter an app to query");
      return;
    }
    const query = buildQueryString(
      filters, sortField, sortDir, typeFilter, true, targetPage, pageSize
    );
    const url = `${API}/${encodeURIComponent(trimmedApp)}/page${query ? "?" + query : ""}`;
    const result = await apiRequest(url);
    const items = result.items || [];
    setDocs(items);
    setPage(result.page ?? targetPage);
    setTotal(result.total ?? items.length);
    setTotalPages(result.totalPages ?? 0);
    setStatus(`${result.total ?? items.length} document(s) in ${trimmedApp}`);
  }

  function requireApp() {
    const trimmedApp = app.trim();
    if (!trimmedApp) throw new Error("App is required");
    return trimmedApp;
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await apiRequest(API);
        if (!active) return;
        if (Array.isArray(list)) setApps(list);
        await loadPage(app, 0);
      } catch (err) {
        if (active) setError(err.message);
      }
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateFilter(index, field, value) {
    setFilters((previous) => previous.map((item, i) => (
      i === index ? { ...item, [field]: value } : item
    )));
  }

  async function runAction(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function query(resetPage = true) {
    const targetPage = resetPage ? 0 : page;
    return runAction(async () => {
      await loadApps(app);
      await loadPage(app, targetPage);
    });
  }

  async function loadOptions() {
    await runAction(async () => {
      const field = optionsField.trim();
      if (!field) throw new Error("options field is required");
      const targetApp = requireApp();
      const query = buildQueryString(filters, sortField, sortDir, typeFilter, false, 0, pageSize);
      const url = `${API}/${encodeURIComponent(targetApp)}/options?field=${encodeURIComponent(field)}${query ? "&" + query : ""}`;
      const result = await apiRequest(url);
      const values = result.values || [];
      setOptions(values);
      setStatus(values.length ? `Options ${field}: ${values.join(", ")}` : `No options for ${field}`);
    });
  }

  function selectDocument(doc) {
    setSelectedId(String(doc.id ?? ""));
    setEditor(JSON.stringify(doc, null, 2));
    setDirty(false);
    setError("");
  }

  function newDocument() {
    setSelectedId("");
    setEditor(EMPTY_TEMPLATE);
    setDirty(false);
    setError("");
    setStatus("new document template");
  }

  function formatEditor() {
    try {
      const body = JSON.parse(editor);
      setEditor(JSON.stringify(body, null, 2));
      setError("");
      setStatus("formatted JSON");
    } catch (err) {
      setError(`Invalid JSON: ${err.message}`);
    }
  }

  async function create() {
    await runAction(async () => {
      const targetApp = requireApp();
      let body;
      try {
        body = JSON.parse(editor);
      } catch (err) {
        throw new Error(`Invalid JSON: ${err.message}`);
      }
      const doc = await apiRequest(`${API}/${encodeURIComponent(targetApp)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      await loadApps(targetApp);
      await loadPage(targetApp, 0);
      selectDocument(doc);
      setStatus(`created ${doc.id}`);
    });
  }

  async function save() {
    await runAction(async () => {
      if (!selectedId) throw new Error("select a document first");
      const targetApp = requireApp();
      let body;
      try {
        body = JSON.parse(editor);
      } catch (err) {
        throw new Error(`Invalid JSON: ${err.message}`);
      }
      const doc = await apiRequest(`${API}/${encodeURIComponent(targetApp)}/${encodeURIComponent(selectedId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      await loadPage(targetApp, page);
      selectDocument(doc);
      setStatus(`saved ${doc.id}`);
    });
  }

  async function remove() {
    await runAction(async () => {
      if (!selectedId) throw new Error("select a document first");
      const targetApp = requireApp();
      if (!window.confirm(`Delete document ${selectedId}?`)) return;
      await apiRequest(`${API}/${encodeURIComponent(targetApp)}/${encodeURIComponent(selectedId)}`, {
        method: "DELETE"
      });
      setSelectedId("");
      setEditor(EMPTY_TEMPLATE);
      setDirty(false);
      await loadPage(targetApp, page);
      setStatus("deleted");
    });
  }

  const safeTotalPages = Math.max(1, totalPages);

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <h1>Resource Editor</h1>
          <p>Query, inspect, and edit generic app-scoped JSON resources.</p>
        </div>
        <span className="muted">GET /data-resource/api</span>
      </header>

      <section className="query-panel">
        <div className="query-row">
          <label className="field">App
            <input
              list="app-options"
              value={app}
              onChange={(event) => setApp(event.target.value)}
              disabled={busy}
            />
            <datalist id="app-options">
              {apps.map((name) => <option key={name} value={name} />)}
            </datalist>
          </label>
          <label className="field">Type filter
            <input value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} placeholder="task, note..." />
          </label>
          <label className="field">Sort field
            <input list="sort-fields" value={sortField} onChange={(event) => setSortField(event.target.value)} placeholder="title, updatedAt..." />
            <datalist id="sort-fields">
              {["id", "type", "createdAt", "updatedAt", "title", "tag"].map((field) => <option key={field} value={field} />)}
            </datalist>
          </label>
          <label className="field">Sort direction
            <select value={sortDir} onChange={(event) => setSortDir(event.target.value)}>
              <option value="asc">asc</option>
              <option value="desc">desc</option>
            </select>
          </label>
          <label className="field">Page size
            <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
              {[2, 5, 10, 20].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
          <label className="field">Options field
            <input value={optionsField} onChange={(event) => setOptionsField(event.target.value)} placeholder="tag" />
          </label>
        </div>

        <div className="filter-builder">
          <div className="filter-rows">
            {filters.map((filter, index) => (
              <div className="filter-row" key={index}>
                <input
                  aria-label={`Filter field ${index + 1}`}
                  value={filter.field}
                  onChange={(event) => updateFilter(index, "field", event.target.value)}
                  placeholder="field (e.g. tag)"
                />
                <input
                  aria-label={`Filter value ${index + 1}`}
                  value={filter.value}
                  onChange={(event) => updateFilter(index, "value", event.target.value)}
                  placeholder="value"
                />
                {filters.length > 1 ? (
                  <button type="button" onClick={() => setFilters(filters.filter((_, i) => i !== index))}>
                    Remove
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setFilters([...filters, { field: "", value: "" }])}>
            Add filter
          </button>
        </div>

        <div className="query-actions">
          <button type="button" className="primary" disabled={busy} onClick={() => query(true)}>Query</button>
          <button type="button" disabled={busy} onClick={loadOptions}>Load options</button>
          <button type="button" disabled={busy} onClick={newDocument}>New document</button>
        </div>

        {options.length > 0 ? (
          <div className="options-row">
            <span className="muted">Options:</span>
            {options.map((value, index) => (
              <span className="option-chip" key={index}>{String(value)}</span>
            ))}
          </div>
        ) : null}
      </section>

      <p className="status" role="status">{status}</p>
      {error ? <p className="error" role="alert">{error}</p> : null}

      {total > 0 ? (
        <div className="pager">
          <span>Page {page + 1} / {safeTotalPages} · total {total}</span>
          <button type="button" disabled={busy || page <= 0} onClick={() => query(false)}>Prev</button>
          <button type="button" disabled={busy || page + 1 >= safeTotalPages} onClick={() => {
            setPage(page + 1);
            runAction(async () => {
              await loadPage(app, page + 1);
            });
          }}>Next</button>
        </div>
      ) : (
        <div className="pager">Page 1 / 1 · total 0</div>
      )}

      <section className="panels">
        <ul className="docs">
          {docs.map((doc) => (
            <li key={doc.id}>
              <button
                type="button"
                className={String(doc.id) === selectedId ? "selected" : ""}
                onClick={() => selectDocument(doc)}
              >
                <strong>{doc.id} · {doc.type || "doc"}</strong>
                <span>{doc.title ?? ""}</span>
                <span className="meta">{doc.updatedAt || ""}</span>
              </button>
            </li>
          ))}
          {docs.length === 0 && <li className="empty">No documents.</li>}
        </ul>

        <div className="editor-panel">
          <div className="editor-header">
            <strong>{selectedId ? `Editing ${selectedId}` : "New document"}</strong>
            {dirty ? <span className="dirty">Unsaved changes</span> : null}
          </div>
          <textarea
            value={editor}
            onChange={(event) => {
              setEditor(event.target.value);
              setDirty(true);
            }}
            spellCheck={false}
          />
          <div className="editor-actions">
            <button type="button" disabled={busy} onClick={formatEditor}>Format</button>
            <button type="button" className="primary" disabled={busy} onClick={create}>Create</button>
            <button type="button" disabled={busy} onClick={save}>Save</button>
            <button type="button" className="danger" disabled={busy} onClick={remove}>Delete</button>
          </div>
        </div>
      </section>
    </main>
  );
}
