"use client";

import { useState } from "react";

const actions = [
  ["⚔", "START DUNGEON", "Choose a path and face what waits below.", "/game"],
  ["✦", "TRAIN", "Turn your real-world reps into power.", "/workout"],
  ["◈", "EQUIPMENT", "Review your gear and abilities.", "/equipment"],
  ["▥", "LEADERBOARD", "See how your run stacks up.", "/leaderboard"],
];

export default function HomeHub() {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <main className="hub-screen">
      <div className="hub-vignette" aria-hidden="true" />
      <div className="ambient-layer ambient-page-particles" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => <span className={`ember ember-${index % 6}`} key={index} />)}
      </div>
      <section className="hub-content">
        <header className="hub-header">
          <div className="hub-brand"><span>DR</span><div><b>DUNGEON RUN</b><small>PLAYER HUB</small></div></div>
          <div className="hub-level"><small>HERO LEVEL</small><b>01</b></div>
        </header>

        <div className="hub-divider" />
        <p className="hub-kicker">WELCOME BACK, ADVENTURER</p>
        <h1 className="hub-title">YOUR JOURNEY<br /><em>CONTINUES</em></h1>

        <div className="hub-stats">
          <span><b>10</b> STR</span><span><b>00</b> AGI</span><span><b>0</b> DUNGEONS CLEARED</span>
        </div>

        <nav className="hub-menu" aria-label="Player hub menu">
          {actions.map(([icon, title, copy, path]) => {
            const active = hovered === title;
            return <button key={title} className={`hub-action ${active ? "active" : ""}`} onClick={() => (window.location.href = path)} onMouseEnter={() => setHovered(title)} onMouseLeave={() => setHovered(null)}>
              <span className="hub-action-icon">{icon}</span><span className="hub-action-copy"><b>{title}</b><small>{copy}</small></span><strong>›</strong>
            </button>;
          })}
        </nav>
        <p className="hub-footer">LOCAL SAVE FILE · READY <span>•</span> v0.3.8</p>
      </section>
    </main>
  );
}
