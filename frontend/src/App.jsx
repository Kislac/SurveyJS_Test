import { useState } from "react";
import Builder from "./components/Builder.jsx";
import Filler from "./components/Filler.jsx";

export default function App() {
  const [tab, setTab] = useState("builder");

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>SurveyJS Builder & Filler</h1>
          <p>Formok verziózása és kitöltése egyszerűen.</p>
        </div>
        <div className="tabs">
          <button
            className={tab === "builder" ? "active" : ""}
            onClick={() => setTab("builder")}
          >
            Builder
          </button>
          <button
            className={tab === "fill" ? "active" : ""}
            onClick={() => setTab("fill")}
          >
            Kitöltés
          </button>
        </div>
      </header>
      <main>{tab === "builder" ? <Builder /> : <Filler />}</main>
    </div>
  );
}
