"use client";

const menu = [
  ["⚔", "ENTER THE DUNGEON", "/home", "wide"],
  ["✦", "TRAIN YOUR HERO", "/workout", "wide"],
  ["▥", "RANKINGS", "/home", "half"],
  ["▤", "JOURNAL", "/home", "half"],
  ["▣", "SETTINGS", "/home", "half"],
  ["✚", "ABOUT", "/home", "half"],
];

export default function Home() {
  return (
    <main className="title-screen">
      <div className="title-vignette" />
      <div className="ambient-layer" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => <span className={`ember ember-${index % 6}`} key={index} />)}
      </div>
      <section className="title-content">
        <p className="game-version">DUNGEON RUN • v0.3.8</p>
        <h1><span>DUNGEON</span><strong>RUN</strong></h1>
        <p className="tagline">TRAIN YOUR BODY · CONQUER THE DARK</p>
        <nav className="pixel-menu" aria-label="Main menu">
          {menu.map(([icon, label, path, size]) => (
            <button className={`menu-button ${size}`} key={label} onClick={() => (window.location.href = path)}>
              <span className="menu-icon">{icon}</span><span>{label}</span><b>›</b>
            </button>
          ))}
        </nav>
        <p className="save-note">LOCAL SAVE FILE · READY</p>
      </section>
      <p className="scroll-hint">▼</p>
    </main>
  );
}
