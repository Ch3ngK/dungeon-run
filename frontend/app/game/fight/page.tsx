"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";

/* ---------------- TYPES ---------------- */
type Fighter = { name: string; hp: number; maxHp: number; atk: number; image: string };

function AnimatedCharacter({ image }: { image: string }) {
  const gender = image.includes("girl") ? "girl" : "guy";
  return <div className={`pipoya-character ${gender} fight-character`} role="img" aria-label="Animated hero character" />;
}

type Skill = {
  id: string;
  name: string;
  desc: string;
  manaCost?: number;
  dmg?: number;
  heal?: number;
  reqLevel: number;
  icon?: string;
};

type BiomeKey = "forest" | "ice" | "lava" | "shadow";

// ✅ 给 Equipment 用的 type（装备页吃这个）
type ItemType = "helmet" | "armor" | "weapon";
// ✅ 你掉落逻辑里用的 slot（保留不删）
type EquipmentSlot = "weapon" | "helmet" | "shield";

type Item = {
  id: string;
  name: string;

  // ✅ 保留 slot（你原本的设计）
  slot: EquipmentSlot;

  // ✅ 新增 type（让 Equipment 能显示 & 放到正确位置）
  type: ItemType;

  damage?: number;
  armor?: number;

  icon: string;
  rarity?: "common" | "rare" | "epic";
};

/* ---------------- MASTER SKILLS ---------------- */
const MASTER_SKILLS: Skill[] = [
  { id: "strike", name: "Strike", desc: "Basic attack.", dmg: 8, reqLevel: 1, icon: "0,0" },
  { id: "guard", name: "Guard", desc: "Reduce damage.", reqLevel: 1, icon: "1,0" },
  { id: "first_aid", name: "First Aid", desc: "Heal.", heal: 10, manaCost: 5, reqLevel: 1, icon: "2,0" },
  { id: "power_slash", name: "Power Slash", desc: "Heavy hit.", dmg: 18, manaCost: 8, reqLevel: 2, icon: "3,0" },
  { id: "ice_shard", name: "Ice Shard", desc: "Ice damage.", dmg: 14, manaCost: 7, reqLevel: 2, icon: "0,1" },
  { id: "fire_bolt", name: "Fire Bolt", desc: "Fire damage.", dmg: 16, manaCost: 8, reqLevel: 3, icon: "4,0" },
  { id: "thorn_whip", name: "Thorn Whip", desc: "Nature damage.", dmg: 15, manaCost: 7, reqLevel: 3, icon: "5,0" },
  { id: "shadow_bind", name: "Shadow Bind", desc: "Shadow damage.", dmg: 17, manaCost: 9, reqLevel: 4, icon: "6,0" },
  { id: "greater_heal", name: "Greater Heal", desc: "Big heal.", heal: 25, manaCost: 14, reqLevel: 4, icon: "7,0" },
  { id: "ultimate_burst", name: "Ultimate Burst", desc: "Huge damage.", dmg: 35, manaCost: 20, reqLevel: 6, icon: "0,2" },
];

/* ---------------- ENEMIES ---------------- */
const BIOMES: Record<BiomeKey, { enemies: { id: string; name: string; image: string }[] }> = {
  forest: {
    enemies: [
      { id: "e1", name: "Forest Imp", image: "/enemies/pack/Forest%20Imp.png" },
      { id: "e2", name: "Forest Spider", image: "/enemies/pack/Forest%20Spider.png" },
      { id: "slime", name: "Forest Boss Imp", image: "/enemies/pack/Forest%20Boss%20Imp.png" },
      { id: "boss", name: "Forest Boss Imp", image: "/enemies/pack/Forest%20Boss%20Imp.png" },
    ],
  },
  ice: {
    enemies: [
      { id: "ice1", name: "Frost Yetling", image: "/enemies/pack/Frost%20Yetling.png" },
      { id: "ice2", name: "Frost Golem", image: "/enemies/pack/Frost%20Golem.png" },
      { id: "yeti", name: "Frost Golem", image: "/enemies/pack/Frost%20Golem.png" },
      { id: "boss", name: "Frost Boss Yeti", image: "/enemies/pack/Frost%20Boss%20Yeti.png" },
    ],
  },
  lava: {
    enemies: [
      { id: "lava1", name: "Fire Imp", image: "/enemies/pack/Fire%20Imp.png" },
      { id: "lava2", name: "Fire Elemental", image: "/enemies/pack/Fire%20Elemental.png" },
      { id: "elemental", name: "Fire Elemental", image: "/enemies/pack/Fire%20Elemental.png" },
      { id: "boss_lava", name: "Volcano Drake Boss", image: "/enemies/pack/Volcano%20Drake%20Boss.png" },
    ],
  },
  shadow: {
    enemies: [
      { id: "sh1", name: "Night Imp", image: "/enemies/pack/Night%20Imp.png" },
      { id: "sh2", name: "Reaper", image: "/enemies/pack/Reaper.png" },
      { id: "shade", name: "Phantom Minotaur", image: "/enemies/pack/Phantom%20Minotaur.png" },
      { id: "boss_shadow", name: "Phantom Minotaur", image: "/enemies/pack/Phantom%20Minotaur.png" },
    ],
  },
};

/** ✅ real boss id per biome */
const BOSS_ID: Record<BiomeKey, string> = {
  forest: "boss",
  ice: "boss",
  lava: "boss_lava",
  shadow: "boss_shadow",
};

/* ---------------- LOOT TABLE (shield / helmet / weapon) ---------------- */
const LOOT_TABLE: Record<BiomeKey, { shield: Item; helmet: Item; weapon: Item }> = {
  forest: {
    shield: { id: "forest_shield", name: "Bark Shield", slot: "shield", type: "armor", armor: 8, icon: "🛡️", rarity: "common" },
    helmet: { id: "forest_helm", name: "Leaf Helm", slot: "helmet", type: "helmet", armor: 6, icon: "🍃", rarity: "common" },
    weapon: { id: "wood_sword", name: "Thornbow", slot: "weapon", type: "weapon", damage: 6, icon: "weapon:3,1", rarity: "rare" },
  },
  ice: {
    shield: { id: "ice_shield", name: "Frost Guard", slot: "shield", type: "armor", armor: 10, icon: "🧊", rarity: "common" },
    helmet: { id: "ice_helm", name: "Glacier Helm", slot: "helmet", type: "helmet", armor: 8, icon: "❄️", rarity: "rare" },
    weapon: { id: "ice_sword", name: "Frostblade", slot: "weapon", type: "weapon", damage: 10, icon: "weapon:5,2", rarity: "rare" },
  },
  lava: {
    shield: { id: "lava_shield", name: "Cinder Shield", slot: "shield", type: "armor", armor: 14, icon: "🔥", rarity: "rare" },
    helmet: { id: "lava_helm", name: "Inferno Helm", slot: "helmet", type: "helmet", armor: 12, icon: "🌋", rarity: "rare" },
    weapon: { id: "magma_blade", name: "Magma Axe", slot: "weapon", type: "weapon", damage: 16, icon: "weapon:1,5", rarity: "epic" },
  },
  shadow: {
    shield: { id: "shadow_shield", name: "Void Guard", slot: "shield", type: "armor", armor: 18, icon: "🌑", rarity: "rare" },
    helmet: { id: "shadow_helm", name: "Night Crown", slot: "helmet", type: "helmet", armor: 16, icon: "👑", rarity: "epic" },
    weapon: { id: "shadow_reaper", name: "Shadow Staff", slot: "weapon", type: "weapon", damage: 22, icon: "weapon:1,7", rarity: "epic" },
  },
};

/* ---------------- PAGE ---------------- */
export default function FightPage() {
  return (
    <Suspense fallback={null}>
      <Fight />
    </Suspense>
  );
}

function Fight() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const biome = (searchParams.get("biome") as BiomeKey) || "forest";

  const [player, setPlayer] = useState<Fighter | null>(null);
  const [playerMana, setPlayerMana] = useState(0);
  const [maxMana, setMaxMana] = useState(0);
  const [playerSkills, setPlayerSkills] = useState<Skill[]>([]);
  const [playerLevel, setPlayerLevel] = useState(1);

  const [enemy, setEnemy] = useState<(Fighter & { id: string; isElite?: boolean }) | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [turn, setTurn] = useState<"player" | "enemy">("player");
  const [gameOver, setGameOver] = useState(false);

  const [playerFlash, setPlayerFlash] = useState(false);
  const [enemyFlash, setEnemyFlash] = useState(false);
  const [isDead, setIsDead] = useState(false);
  const [victoryMessage, setVictoryMessage] = useState("");
  const [strikeAnimating, setStrikeAnimating] = useState(false);

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    const equipRaw = localStorage.getItem("character_equipment");
    const workoutRaw = localStorage.getItem("dr_stats");
    const skillsRaw = localStorage.getItem("selected_skills");

    const equip = equipRaw ? JSON.parse(equipRaw) : { level: 1, xp: 0, inventory: [], slots: {}, gender: "guy" };
    const workout = workoutRaw ? JSON.parse(workoutRaw) : { strength: 10, agility: 0 };
    const selectedIds = skillsRaw ? JSON.parse(skillsRaw) : ["strike"];

    const level = Number(equip.level || 1);
    const bonusAtk = (Object.values(equip.slots || {}).filter(Boolean) as any[]).reduce((sum, it) => sum + Number(it.damage ?? 0), 0);
    const workoutAtk = (Number(workout.strength ?? 10) - 10) * 1;
    const agiBonus = Number(workout.agility ?? 0) * 5;

    const finalAtk = 5 + (level - 1) * 2 + bonusAtk + workoutAtk;
    const finalHp = 100 + (level - 1) * 10;
    const finalMana = 60 + (level - 1) * 8 + agiBonus;

    setPlayer({
      name: "Hero",
      hp: finalHp,
      maxHp: finalHp,
      atk: finalAtk,
      image: equip.gender === "girl" ? "/girl.png" : "/guy.png",
    });
    setPlayerMana(finalMana);
    setMaxMana(finalMana);
    setPlayerLevel(level);

    const equippedSkills = MASTER_SKILLS.filter((s) => selectedIds.includes(s.id));
    setPlayerSkills(equippedSkills.length > 0 ? equippedSkills : [MASTER_SKILLS[0]]);

    /* ENEMY SPAWNING */
    const targetId = localStorage.getItem("currentEnemyId");
    const biomeData = BIOMES[biome];

    let enemyTemplate = targetId ? biomeData.enemies.find((e) => e.id === targetId) : null;

    if (!enemyTemplate) {
      const bossId = BOSS_ID[biome];
      const randomPool = biomeData.enemies.filter((e) => e.id !== bossId);
      enemyTemplate = randomPool[Math.floor(Math.random() * randomPool.length)];
    }

    const isElite = Math.random() < 0.05;
    const mult = { forest: 1, ice: 1.5, lava: 2.2, shadow: 3 }[biome];
    const variance = () => Math.random() * 0.3 + 0.85;

    const enemyMaxHp = Math.floor(((80 + level * 10) * mult) * variance() * (isElite ? 1.5 : 1));
    const enemyAtk = Math.floor(((4 + level * 2) * mult) * variance() * (isElite ? 1.3 : 1));

    setEnemy({
      ...enemyTemplate,
      name: isElite ? `🌟 ELITE ${enemyTemplate.name}` : enemyTemplate.name,
      hp: enemyMaxHp,
      maxHp: enemyMaxHp,
      atk: enemyAtk,
      isElite,
    } as any);

    setLog([isElite ? `⚠️ DANGER! A powerful ${enemyTemplate.name} appeared!` : `⚔️ A wild ${enemyTemplate.name} appeared!`]);
    localStorage.removeItem("currentEnemyId");
  }, [biome]);

  /* ---------------- COMBAT ---------------- */
  const triggerFlash = (isPlayerHit: boolean) => {
    if (isPlayerHit) {
      setPlayerFlash(true);
      setTimeout(() => setPlayerFlash(false), 150);
    } else {
      setEnemyFlash(true);
      setTimeout(() => setEnemyFlash(false), 150);
    }
  };

  function useSkill(skill: Skill) {
    if (!enemy || !player || turn !== "player" || gameOver) return;

    const manaCost = skill.manaCost || 0;
    if (playerMana < manaCost) {
      setLog((l) => ["⚠️ Not enough MP!", ...l]);
      return;
    }

    setPlayerMana((prev) => prev - manaCost);

    if (skill.heal) {
      const healAmt = skill.heal;
      setPlayer((p) => (p ? { ...p, hp: Math.min(p.maxHp, p.hp + healAmt) } : null));
      setLog((l) => [`✨ Used ${skill.name} and healed ${healAmt}!`, ...l]);
      setTurn("enemy");
      return;
    }

    const powerMult = (skill.dmg || 10) / 10;
    const damage = Math.floor(player.atk * powerMult * (Math.random() * 0.4 + 0.8));
    if (skill.id === "strike") {
      setStrikeAnimating(true);
      setTimeout(() => setStrikeAnimating(false), 520);
    }
    triggerFlash(false);

    const newHp = Math.max(0, enemy.hp - damage);
    setEnemy({ ...enemy, hp: newHp });
    setLog((l) => [`⚔️ ${skill.name} dealt ${damage} damage!`, ...l]);

    if (newHp <= 0) {
      handleVictory(enemy);
      return;
    }

    setTurn("enemy");
  }

  function handleVictory(defeatedEnemy: any) {
    setGameOver(true);
    setIsDead(true);

    const biomeXpMult: Record<string, number> = { forest: 20, ice: 40, lava: 70, shadow: 120 };
    const xpGained = (biomeXpMult[biome] || 20) * (defeatedEnemy.isElite ? 2.5 : 1);

    const equipRaw = localStorage.getItem("character_equipment");
    const equip = equipRaw ? JSON.parse(equipRaw) : { level: 1, xp: 0, inventory: [], slots: {} };

    let currentXp = Number(equip.xp || 0) + xpGained;
    let currentLevel = Number(equip.level || 1);
    while (currentXp >= currentLevel * 100) {
      currentXp -= currentLevel * 100;
      currentLevel++;
    }

    /* ✅ KEEP YOUR LOOT DROP LOGIC */
    let dropMessage = "";
    const updatedInventory: Item[] = [...(equip.inventory || [])];

    const bossId = BOSS_ID[biome];
    if (defeatedEnemy.id === bossId) {
      localStorage.setItem(`boss_defeated_${biome}`, "true");

      const roll = Math.random();
      let droppedItem: Item | null = null;

      const biomeDrops = LOOT_TABLE[biome];
      if (biomeDrops) {
        if (roll <= 0.3) droppedItem = biomeDrops.shield;
        else if (roll <= 0.5) droppedItem = biomeDrops.helmet;
        else if (roll <= 0.6) droppedItem = biomeDrops.weapon;
      }

      if (droppedItem) {
        const alreadyOwned = updatedInventory.find((item) => item.id === droppedItem!.id);
        const currentlyEquipped = Object.values(equip.slots || {}).find((s: any) => s?.id === droppedItem!.id);

        if (!alreadyOwned && !currentlyEquipped) {
          updatedInventory.push(droppedItem);
          dropMessage = `  & FOUND ${droppedItem.icon} ${droppedItem.name.toUpperCase()}!`;
        } else {
          dropMessage = " (Duplicate item discarded)";
        }
      } else {
        dropMessage = " (No items dropped)";
      }
    }

    localStorage.setItem(
      "character_equipment",
      JSON.stringify({
        ...equip,
        xp: currentXp,
        level: currentLevel,
        inventory: updatedInventory,
      })
    );

    setVictoryMessage(`VICTORY! +${xpGained} XP${dropMessage}`);
    localStorage.setItem("lastBattleResult", "win");
    localStorage.setItem("lastDefeatedEnemyId", defeatedEnemy.id);

    const backTo = localStorage.getItem("return_to");
    localStorage.removeItem("return_to");

    setTimeout(() => {
      if (backTo) router.push(backTo);
      else router.back();
    }, 1200);
  }

  useEffect(() => {
    if (!enemy || !player || turn !== "enemy" || gameOver) return;

    const timer = setTimeout(() => {
      const damage = Math.floor(enemy.atk * (Math.random() * 0.4 + 0.8));
      triggerFlash(true);

      const newHp = Math.max(0, player.hp - damage);
      setPlayer((p) => (p ? { ...p, hp: newHp } : null));
      setLog((l) => [`💥 ${enemy.name} deals ${damage} damage!`, ...l]);

      if (newHp <= 0) {
        setGameOver(true);
        setLog((l) => [`💀 You died...`, ...l]);
        setTimeout(() => router.push("/game"), 1200);
        return;
      }

      setTurn("player");
    }, 1000);

    return () => clearTimeout(timer);
  }, [turn, enemy, player, gameOver, router]);

  if (!enemy || !player) return <div style={S.page}><h1>Finding Enemy...</h1></div>;

  return (
    <main style={S.page}>
      <h1 style={{ textShadow: "4px 4px #000" }}>⚔️ {biome.toUpperCase()} BATTLE</h1>

      <div style={S.arena}>
        <div style={{ ...S.card, background: playerFlash ? "#7f1d1d" : "#111827" }}>
          <h3>{player.name} (LV {playerLevel})</h3>
          <AnimatedCharacter image={player.image} />
          <Bar label="HP" value={player.hp} max={player.maxHp} color="#22c55e" />
          <Bar label="MP" value={playerMana} max={maxMana} color="#3b82f6" />
        </div>

        <div style={{ fontSize: 40, fontWeight: "bold" }}>VS</div>

        {strikeAnimating && (
          <div className="strike-effect" aria-hidden="true">
            <div className="strike-sprite strike-color" />
            <div className="strike-sprite strike-emission" />
          </div>
        )}

        <div
          style={{
            ...S.card,
            background: enemyFlash ? "#7f1d1d" : "#111827",
            border: enemy.isElite ? "3px solid #fbbf24" : "3px solid white",
            ...(isDead ? S.deathAnim : {}),
          }}
        >
          <h3>{enemy.name}</h3>
          <MonsterSprite src={enemy.image} />
          {isDead && <div style={S.killOverlay}>{victoryMessage}</div>}
          <Bar label="HP" value={enemy.hp} max={enemy.maxHp} color="#ef4444" />
        </div>
      </div>

      <div style={S.controls}>
        {playerSkills.map((s) => (
          <button
            key={s.id}
            style={{ ...S.btn, opacity: playerMana < (s.manaCost || 0) ? 0.5 : 1 }}
            disabled={turn !== "player" || gameOver || playerMana < (s.manaCost || 0)}
            onClick={() => useSkill(s)}
          >
            <SkillIcon icon={s.icon} /><span>{s.name}</span>
            <div style={{ fontSize: 10 }}>{s.manaCost ? `MP ${s.manaCost}` : "FREE"}</div>
          </button>
        ))}
      </div>

      <div style={S.log}>{log.map((msg, i) => <div key={i}>{msg}</div>)}</div>
    </main>
  );
}

/* ---------------- UI ---------------- */
function Bar({ label, value, max, color }: any) {
  const pct = Math.max(0, (value / max) * 100);
  return (
    <div style={{ width: "100%", marginTop: 8 }}>
      <div style={{ fontSize: 10, textAlign: "left" }}>{label}: {value}/{max}</div>
      <div style={{ height: 8, background: "#333", marginTop: 2 }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, transition: "width 0.3s ease" }} />
      </div>
    </div>
  );
}

function SkillIcon({ icon }: { icon?: string }) {
  const [x, y] = (icon ?? "0,0").split(",").map(Number);
  return <span aria-hidden="true" style={{ display: "inline-block", width: 32, height: 32, marginRight: 6, verticalAlign: "middle", backgroundImage: "url('/icons/Free_Skills.png')", backgroundPosition: `${-x * 32}px ${-y * 32}px`, imageRendering: "pixelated" }} />;
}

function MonsterSprite({ src }: { src: string }) {
  const frameCount = src.includes("Volcano%20Drake") || src.includes("Frost%20Boss") ? 4 :
    src.includes("Forest%20Boss") || src.includes("Phantom%20Minotaur") || src.includes("Frost%20Golem") ? 3 :
    src.includes("Fire%20Elemental") ? 4 : src.includes("Fire%20Imp") ? 3 : 2;

  return <div aria-label="Enemy sprite" role="img" style={{ ...S.sprite, width: 180, height: 180, backgroundImage: `url(${src})`, backgroundSize: `${frameCount * 100}% 100%`, backgroundPosition: "0 0", backgroundRepeat: "no-repeat" }} />;
}

/* ---------------- STYLES ---------------- */
const S: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", backgroundImage: "url('/biomes/fight.png')", backgroundSize: "cover", color: "white", padding: 24, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" },
  arena: { display: "flex", justifyContent: "center", alignItems: "center", gap: 40, marginTop: 20, background: "rgba(0,0,0,0.5)", padding: "20px", borderRadius: "15px", position: "relative" },
  card: { width: 220, padding: 16, border: "3px solid white", transition: "all 1.5s ease-in-out", position: "relative", display: "flex", flexDirection: "column", alignItems: "center" },
  sprite: { width: 120, height: 120, objectFit: "contain", imageRendering: "pixelated", margin: "0 auto" },
  controls: { marginTop: 30, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, width: "100%", maxWidth: 400 },
  btn: { padding: "10px", fontSize: "14px", cursor: "pointer", background: "#1e293b", color: "white", border: "2px solid #334155", borderRadius: "8px", fontWeight: "bold" },
  log: { marginTop: 20, width: "100%", maxWidth: 450, height: 100, overflowY: "auto", background: "rgba(0,0,0,0.8)", padding: 15, fontSize: 13, textAlign: "left", borderLeft: "4px solid #3b82f6" },
  deathAnim: { filter: "grayscale(1) brightness(0.2)", transform: "rotate(90deg) translateY(50px)", opacity: 0 },
  killOverlay: { position: "absolute", top: "40%", left: "50%", transform: "translate(-50%, -50%)", color: "#fbbf24", fontWeight: "900", fontSize: "22px", width: "100%", textShadow: "2px 2px 0 #000", zIndex: 100 },
};
