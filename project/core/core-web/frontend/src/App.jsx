import { useState } from "react";

const MODULES = [
  { id: "home", label: "Home" },
  { id: "platform", label: "Package Platform", src: "/platform/index.html" },
  { id: "data-resource", label: "Data Resource", src: "/data-resource/index.html" },
  { id: "api-index", label: "API Index", src: "/api-index/index.html" },
];

export default function App() {
  const [activeId, setActiveId] = useState("home");
  const active = MODULES.find((module) => module.id === activeId) ?? MODULES[0];

  return (
    <div className="shell">
      <header className="shell-header">
        <div className="shell-brand">
          <span className="shell-kicker">Workspace</span>
          <h1>Core Web</h1>
          <p>Module shell for the hosted web apps.</p>
        </div>

        <nav className="shell-tabs" role="tablist" aria-label="Modules">
          {MODULES.map((module) => (
            <button
              key={module.id}
              type="button"
              role="tab"
              id={`tab-${module.id}`}
              aria-selected={module.id === activeId}
              aria-controls={`panel-${module.id}`}
              className={module.id === activeId ? "shell-tab shell-tab-active" : "shell-tab"}
              onClick={() => setActiveId(module.id)}
            >
              {module.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="shell-body">
        {active.src ? (
          <iframe
            key={active.id}
            id={`panel-${active.id}`}
            className="module-frame"
            src={active.src}
            title={`${active.label} module`}
            role="tabpanel"
            aria-labelledby={`tab-${active.id}`}
          />
        ) : (
          <section
            id={`panel-${active.id}`}
            className="shell-home"
            role="tabpanel"
            aria-labelledby={`tab-${active.id}`}
          >
            <p className="shell-eyebrow">Hosted modules</p>
            <h2>Pick a module to open it here.</h2>
            <p className="shell-copy">
              The shell keeps the heading and tabs in place while each module's own
              index page renders underneath.
            </p>

            <div className="module-cards">
              {MODULES.filter((module) => module.src).map((module) => (
                <button
                  key={module.id}
                  type="button"
                  className="module-card"
                  onClick={() => setActiveId(module.id)}
                >
                  <span className="module-card-title">{module.label}</span>
                  <span className="module-card-path">{module.src}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
