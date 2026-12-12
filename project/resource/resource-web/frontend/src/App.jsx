import { useEffect, useState } from "react";

const EMPTY = '{\n  "title": ""\n}';

export default function App() {
  const [collection, setCollection] = useState("todos");
  const [docs, setDocs] = useState([]);
  const [editor, setEditor] = useState(EMPTY);
  const [selectedId, setSelectedId] = useState("");
  const [status, setStatus] = useState("");

  function url(id) {
    const base = `/api/resources/${encodeURIComponent(collection)}`;
    return id ? `${base}/${encodeURIComponent(id)}` : base;
  }

  async function load() {
    try {
      const res = await fetch(url());
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setDocs(data);
      setStatus(`${data.length} document(s) in ${collection}`);
    } catch (err) {
      setStatus(String(err));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function select(doc) {
    setSelectedId(String(doc.id ?? ""));
    setEditor(JSON.stringify(doc, null, 2));
  }

  async function create() {
    try {
      const body = JSON.parse(editor);
      const res = await fetch(url(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error(await res.text());
      const doc = await res.json();
      select(doc);
      await load();
      setStatus(`created ${doc.id}`);
    } catch (err) {
      setStatus(String(err));
    }
  }

  async function save() {
    if (!selectedId) {
      setStatus("select a document first");
      return;
    }
    try {
      const body = JSON.parse(editor);
      const res = await fetch(url(selectedId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error(await res.text());
      const doc = await res.json();
      select(doc);
      await load();
      setStatus(`saved ${doc.id}`);
    } catch (err) {
      setStatus(String(err));
    }
  }

  async function remove() {
    if (!selectedId) {
      setStatus("select a document first");
      return;
    }
    try {
      const res = await fetch(url(selectedId), { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());
      setSelectedId("");
      setEditor(EMPTY);
      await load();
      setStatus("deleted");
    } catch (err) {
      setStatus(String(err));
    }
  }

  return (
    <main className="app">
      <header>
        <h1>Resource Editor</h1>
        <p>Generic JSON CRUD over a file-backed store.</p>
      </header>

      <section className="toolbar">
        <label>
          Collection
          <input value={collection} onChange={(event) => setCollection(event.target.value)} />
        </label>
        <button type="button" onClick={load}>Query</button>
        <button type="button" onClick={create}>Create</button>
        <button type="button" onClick={save}>Save</button>
        <button type="button" className="danger" onClick={remove}>Delete</button>
      </section>

      <p className="status">{status}</p>

      <section className="panels">
        <ul className="docs">
          {docs.map((doc) => (
            <li key={doc.id}>
              <button
                type="button"
                className={doc.id === selectedId ? "selected" : ""}
                onClick={() => select(doc)}
              >
                <strong>{doc.id}</strong>
                <span>{doc.title ?? ""}</span>
              </button>
            </li>
          ))}
          {docs.length === 0 && <li className="empty">No documents.</li>}
        </ul>
        <textarea value={editor} onChange={(event) => setEditor(event.target.value)} spellCheck={false} />
      </section>
    </main>
  );
}
