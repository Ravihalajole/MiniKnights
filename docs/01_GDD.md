# MiniKnights — Game Design Document (GDD)

| Field | Value |
|---|---|
| Project | MiniKnights |
| Version | 1.0 (Phase 1 baseline) |
| Date | 2026-11-29 |
| Platform | Android (Capacitor WebView) + Desktop browser for dev |
| Genre | Top-down 2D action — co-op roguelike dungeon + LAN PvP arena |
| Players | 1–4 co-op, 2–6 PvP, LAN only |
| Session length | Co-op 12–20 min, PvP 6–10 min |
| Art | Procedural 32×32 pixel art, generated at runtime (no external PNGs) |
| Engine | TypeScript + Phaser 3 + Vite, Node.js `ws` authoritative server |

---

## 1. Vision Statement

**One engine, one gunfeel, two ways to ruin your friends' evening.**

MiniKnights is a fast, readable top-down arena shooter that runs on phones over a local Wi-Fi
network with no internet, no accounts and no install friction. It borrows Soul Knight's
room-by-room co-op pressure and Mini Militia's chaotic, movement-heavy LAN scraps, then unifies
them with a single weapon system, a single art style, and a single set of movement rules.

The design test for every feature is: **"Does this create a 3-second story the player will
retell?"** A dash that shoves a rival into lava. A mimic chest that eats the greedy player. A
last-second revive under boss fire. If a feature does not produce those moments, it is cut.

### Design pillars

1. **Readable chaos.** Up to 6 players, 60+ projectiles, explosions and traps on one screen.
   Silhouettes, team colors, outline glow and audio priority keep it legible.
2. **Movement is the skill.** Dash is the core verb: it dodges, repositions, shoves, and (with
   perks) burns. Shooting is generous; *surviving* is the mastery curve.
3. **Short runs, hard resets.** No meta-progression grind. A co-op run is 15 minutes. A PvP
   match is best-of-9 rounds. Everything resets, so a new player is never behind.
4. **Zero broken assets.** Every sprite, tile, icon, particle and sound is generated from code
   at boot. There is no "missing texture" state, ever.
5. **Couch-LAN first.** Host on a phone hotspot, scan a QR, play in 20 seconds.

### Non-goals (v1)

- Online matchmaking, accounts, cloud saves, cross-network play.
- Monetization, ads, cosmetics store.
- More than 2 game modes, more than 4 skills at launch.
- Controller/gamepad support (keyboard + mouse and touch only).

---

## 2. Core Loop

### 2.1 Co-op Dungeon Raid (2–4 players)

```
Lobby → Skill select → Dungeon floor (3×3 rooms)
   → Clear room → doors unlock → choose next door
   → Chest / shrine / shop room
   → Repeat 3 floors → Boss room → Victory or Defeat
```

- **Floor structure:** 3×3 grid of rooms, 8 combat/treasure rooms + 1 boss room. Each room is
  32×24 tiles (1024×768 px); the whole floor is 96×72 tiles. Camera follows the local player.
- **Room lock:** Entering an uncleared room seals the doors and spawns 2–4 waves. Wave counter
  is shown on the HUD. Doors visibly shake and glow red while locked.
- **Downed state:** At 0 HP a player is *downed* for 20 s with a revive ring. Teammates hold
  Interact for 2.5 s to revive at 50% HP. All players downed = run over.
- **Loot:** Weapon chests (1 random weapon), health crates, ammo crates, gold, and a
  **Blessing Shrine** (one of 3 class-agnostic buffs).
- **Scaling:** Enemy HP ×(1 + 0.35·(players−1)), enemy count +1 per extra player, revive time
  +0.5 s per extra player. Loot quantity scales so nobody is starved.
- **Death penalty:** Downed players drop 25% of carried gold; gold is shared team currency.

### 2.2 Chaotic PvP Arena (2–6 players)

```
Lobby → Arena vote → Round 1 → Perk draft (losers first) → Round 2 → ...
   → First to 5 round wins → Slow-mo final kill → Match results
```

- **Round:** 60 s normal, then Sudden Death. Last player standing wins the round. If the timer
  expires with 3+ alive, Sudden Death begins (not a draw).
- **Scoring:** Round win = 1 point. First to 5 points wins the match. No respawns inside a round.
- **Perk draft:** After every round, each player is dealt 3 random perk cards from a shared pool
  and picks 1. **Pick order is reverse of round placement** (last eliminated picks first), so
  losing players get the first look. Picks are simultaneous within a tier to keep it fast; a
  12 s pick timer auto-selects.
- **Power crates:** One crate spawns at the arena center at round start and every 15 s after.
  Contents are announced 2 s before spawn by a pillar of light. 12% chance the crate is a
  **Mimic** that bites for 30 damage and releases a small shockwave.
- **Sudden Death (60 s):** Outer 2 tile rings crumble into lava in 3 waves, shrinking the arena
  by ~40%. At 75 s, 3 dungeon monsters (1 Slime, 1 Charger, 1 Archer) invade the center and
  attack everyone. At 110 s, a global damage pulse every 5 s forces a conclusion.
- **Slow-mo final kill:** When the killing blow lands on the second-to-last player, the world
  runs at 0.25× for 1.2 s real time, the camera zooms 1.35× toward the kill, and a white flash +
  kill banner plays. Inputs are ignored for the duration (spectacle, not advantage).
- **Round flow:** 3 s "READY" countdown → fight → 2 s result banner → draft (if match not over)
  → next round.

---

## 3. One Body, Many Looks

Every player controls the same chibi base body with the same base stats. Identity comes from
two independent layers:

- **Look** — seven cosmetic slots packed into one integer: skin, outfit, headwear, face,
  back accessory, accessory and trail. Skin, face and headwear each have 39 entries (6 built-ins
  plus 33 detailed patterns), outfits have 41, backs 39, accessories 31 and trails 5. Unlocks run
  from level 1 to 16.
- **Skill** — one loadout index that nudges the shared stat line. Skills never change the body.

Base stats: **120 HP**, **155 px/s**, server-authoritative in `/shared/character.ts` and
`/shared/skills.ts`.

| Skill | Role | HP | Speed | Cooldown | Effect |
|---|---|---|---|---|---|
| **Quick Dash** | Mobility | 114 | 167 px/s | 4 s | Short burst step |
| **Aegis Ward** | Anchor | 144 | 149 px/s | 8.5 s | Temporary guard that soaks damage |
| **Phase Blink** | Flank | 102 | 174 px/s | 10 s | Short teleport toward aim |
| **Mini Turret** | Zone control | 120 | 155 px/s | 14 s | Deployable helper |

**Skill input:** dedicated on-screen button on touch; `E` or right-click on desktop.
**Team readability:** PvP draws a 2 px ring in the player's assigned palette slot; cosmetics
never change the silhouette enough to hide the outline.

---

## 4. Weapon System

- **Slots:** 2 carried weapons + 1 skill. Swap with a 0.25 s animation; swapping cancels
  reload. Picking up a third weapon replaces the active slot after a 0.4 s hold.
- **Stats:** damage, fire rate, projectile speed, spread, pellets, ammo capacity, reload time,
  range, knockback, special flag. All in `/shared/weapons.ts`.
- **Ammo:** magazine + reserve. Crates refill 40% reserve. Melee/beam weapons use energy that
  regenerates (no pickups).
- **Rarity:** Common / Rare / Epic, shown by a colored chest glow and card border. Rarity
  multiplies damage ×1.0 / ×1.15 / ×1.3 and adds one modifier.
- **Aim:** Fully manual, with no target snapping or auto-aim. The shot follows the aim pad
  heading exactly; releasing the pad keeps the last heading. Auto-aim was removed so the muzzle,
  the reticle and the bullet can never disagree.

### 4.1 Weapon roster (14)

| # | Weapon | Rarity | Damage | RPS | Mag | Special |
|---|---|---|---|---|---|---|
| 1 | Rusty Pistol | Common | 12 | 4.0 | 12 | Reliable, 1.5× crit on full-mag first shot |
| 2 | Wrench Shotgun | Common | 7×6 | 1.3 | 6 | 22° spread, 260 knockback, strong hit-stop |
| 3 | Hornet SMG | Common | 6 | 11 | 40 | 7° bloom, 0.9× move speed while firing |
| 4 | Trident Burst Rifle | Rare | 11×3 | 2.2 (burst) | 24 | 3-round burst, 0.06 s interval |
| 5 | Arcane Staff | Rare | 16 | 2.6 | 10 (energy) | Homing 90°/s, pierces 1 |
| 6 | Frost Wand | Rare | 9 | 3.2 | 14 (energy) | 35% slow for 1.5 s; frozen enemies take +20% |
| 7 | Piercer Crossbow | Rare | 34 | 1.1 | 8 | Pierces 3, 1.4× damage on full draw (0.3 s) |
| 8 | Scatter Shotgun | Epic | 9×8 | 1.15 | 8 | 30° spread, 340 knockback, 0.35 s pump |
| 9 | Bouncing Sawblade | Epic | 18 | 1.8 | 6 | Bounces 4× off walls, 1.0 s lifetime, 30% self-damage immunity |
| 10 | Plasma Grenades | Epic | 30 + 20 AoE | 1.0 | 4 | 0.9 s fuse, 80 px radius, chain-detonates barrels |
| 11 | Laser Beam | Epic | 40/s beam | — | 100 energy | Hitscan, 0.35 s ramp, 3 px beam, pierces all, 1.5 s overheat |
| 12 | Yoink Grapple | Epic | 8 | 0.8 | 3 | Pulls self to wall or pulls a hit player 200 px toward you |
| 13 | Bulwark Minigun | Epic | 7 | 16 | 120 | Spin-up 0.5 s, 0.6× move speed, 12° bloom |
| 14 | Dragon's Breath | Epic | 22 + burn 6/s | 0.9 | 5 | Cone 60°, 140 px, leaves 2 s fire patch |

**Weapon feel rules:** every shot spawns a muzzle flash light (60 ms), 1–3 shell casings, a
2 px camera kick, and a 35 ms hit-stop on kills. Shotgun-class weapons add a 90 ms hit-stop on
any hit. No weapon may kill a full-HP player in under 0.55 s (TTK floor).

---

## 5. PvP Perk Cards (16)

Draft 3, pick 1. Perks stack only where stated; duplicates are removed from the pool. Perks
reset every match. Perk effects are applied server-side from `/shared/perks.ts`.

| # | Perk | Rarity | Effect |
|---|---|---|---|
| 1 | Bouncing Bullets | Common | Projectiles bounce once off walls (+35% range) |
| 2 | Fire Dash Trail | Common | Dash leaves a 1.2 s flame trail, 8 dmg/s |
| 3 | Drop Grenade on Death | Common | Death drops a live grenade (25 dmg, 70 px) |
| 4 | Vampiric Hits | Rare | Heal 1.5 HP per bullet hit (cap 6 HP/s) |
| 5 | Giant Knockback | Common | +80% knockback dealt, −10% knockback taken |
| 6 | Glass Cannon | Rare | +30% damage dealt, −25% max HP |
| 7 | Quick Feet | Common | +12% move speed, −20% dash cooldown |
| 8 | Ricochet Rounds | Rare | Bullets that miss a player ricochet toward the nearest enemy once |
| 9 | Second Wind | Epic | Once per round: survive a lethal hit at 1 HP + 0.8 s invulnerability |
| 10 | Ammo Magnet | Common | Auto-collect pickups in 140 px; +1 ammo per pickup |
| 11 | Bullet Time | Epic | 0.4 s of 40% slow on all enemies/projectiles after your dash |
| 12 | Thorns | Rare | Reflect 30% of contact/melee damage |
| 13 | Juggernaut | Rare | +35 max HP, −8% speed |
| 14 | Phase Shift | Epic | Dash passes through players and projectiles (already i-frames; this adds wall-phase 1 tile) |
| 15 | Lucky Shells | Common | 15% chance for a shot to deal double damage |
| 16 | Berserker | Rare | Below 40% HP: +25% fire rate and +15% speed |

**Draft UI rules:** 3 cards fanned center-screen, class-colored border, name + one-line effect,
tap/click to pick, 12 s timer ring. Losers pick first (ordered by elimination time, descending).
Picked cards are visible to all as small icons next to the scoreboard.

---

## 6. Maps & Zones

All maps are authored as tile grids + object layers in `/shared/maps/*.ts`, generated
deterministically from a seed where procedural, and validated at build time (no unreachable
spawn, no sealed player, no crate blocking a door).

### 6.1 Tile vocabulary

| Tile | Solid | Effect |
|---|---|---|
| Floor A/B/C | No | 3 visual variants, subtle noise |
| Wall | Yes | Blocks movement/bullets, casts shadow |
| Pillar (2×2) | Yes | Round collision, destructible variant has 80 HP |
| Wooden Crate | Yes | 25 HP, drops health/ammo, splinters |
| Explosive Barrel | Yes | 30 HP, 90 px explosion for 45 dmg, chain-reacts in 0.12 s |
| Spike Trap | No | 1.2 s up / 1.8 s down cycle, 20 dmg + 0.4 s stun |
| Lava | No | 12 dmg/s, 30% slow, ignites for 2 s after exit |
| Chasm | No | Instant down (co-op) / kill (PvP) if center falls in |
| Bush | No | Hides players unless they shoot or take damage; 0.5 s rustle tell |
| Bounce Pad | No | 150 px dash in the move/aim direction, 0.4 s cooldown |
| Teleporter | No | Paired pads, 0.6 s channel, shimmer tell |
| Door | Yes | Opens on room clear; sealed doors are solid |
| Crumbling Tile | Yes→No | Sudden Death only; shakes 1 s then becomes lava |

### 6.2 PvP Arena 1 — "Foundry"

48×36 tiles (1536×1152 px). Industrial furnace floor.

- **North:** catwalk strip with 3 pillars and a bounce pad to the center.
- **Center:** 8×8 open "furnace" zone with a power-crate pedestal, flanked by 4 explosive barrels.
- **East/West:** narrow corridors with timed spike traps and a bush cluster each.
- **South:** lava pit (6×4) crossed by two 1-tile bridges; prime dash-knockback territory.
- **Corners:** 4 spawn rooms with one-way visual cover, no spawn camping (3 s spawn shield).

### 6.3 PvP Arena 2 — "Overgrown Ruins"

48×36 tiles. Jungle temple.

- **Center:** sunken plaza with a chasm ring and 2 teleporter pads.
- **North:** dense bush maze (stealth play) with a destructible pillar shortcut.
- **East:** long sightline for Laser/Crossbow duels, broken by 2 crates.
- **West:** elevated-looking terrace (visual only) with spike traps and a barrel cluster.
- **South:** water-looking shallow tile (no slow) with a bounce pad launching into center.

### 6.4 Co-op dungeon floors

- **Floor themes:** Stone Keep (floor 1), Ember Depths (floor 2), Frozen Vault (floor 3).
- **Room types:** Start (safe, shop), Combat (waves), Treasure (chest + 2 turrets), Shrine
  (pick 1 of 3 blessings), Gauntlet (3 waves, better loot), Boss.
- **Generation:** 3×3 grid, start at a random edge, boss at the opposite edge, guaranteed
  connected path, 1–2 dead-end treasure rooms. Doors are 3 tiles wide with a 1-tile frame.
- **Mini-map:** corner 120×90 px, explored rooms as filled rectangles, current room pulsing,
  boss room with a skull icon, unopened chests as gold dots.

---

## 7. Enemies (Co-op, and Sudden Death invaders in PvP)

| Enemy | HP | Speed | Behavior | Damage | Tell |
|---|---|---|---|---|---|
| **Slime** | 30 | 70 | Hop toward nearest player, split into 2 minis (10 HP) on death | 8 contact | Squash + squelch |
| **Turret** | 45 | 0 | Fixed, rotates, 3-shot burst every 2 s | 9 | Red eye charge 0.4 s |
| **Charger** | 55 | 220 (charge) | Winds up 0.6 s, dashes 300 px, stunned 1 s on wall hit | 18 | Paw scrape + dust |
| **Archer** | 40 | 90 | Keeps 260 px range, fires aimed arrow every 1.8 s | 12 | Bow creak + laser dot |
| **Bomber** | 35 | 110 | Runs at player, detonates at 40 px or on death | 30 AoE | Fuse beep accelerates |
| **Shielder** | 70 | 80 | Front shield blocks 80% damage; must be flanked | 14 bash | Shield glint |
| **Summoner** | 50 | 60 | Channels 1.5 s, spawns 2 Slimes, teleports when threatened | 0 | Rune circle |
| **Boss: Hollow Warden** | 900 (×players) | 90 | See below | — | — |

### 7.1 Boss — The Hollow Warden

A 3×3-tile stone golem with a glowing ribcage core. Arena is a 32×24 room with 4 pillars.

- **Phase 1 (100–66%):** Slow chase. **Ground Slam** (telegraph 0.9 s, 140 px, 25 dmg)
  and **Pillar Throw** (rips a pillar out, throws it, 20 dmg, leaves rubble cover).
- **Phase 2 (66–33%):** Adds **Summon** (2 Chargers + 1 Archer) every 12 s and a rotating
  **Laser Sweep** (1.4 s telegraph, 360° over 3 s, 15 dmg/tick). Core opens for 4 s after each
  sweep — 1.5× damage window.
- **Phase 3 (33–0%):** Enrage: +30% speed, floor lava vents open in a checker pattern every 6 s,
  and **Desperation Slam** chain (3 slams, 0.55 s apart). Boss gains a 6 s damage shield at 10% HP
  that must be broken by destroying 2 exposed pillars.
- **Victory:** Core shatters, 2.5 s slow-mo, confetti of gold particles, results screen with
  per-player damage, revives, and accuracy.

---

## 8. Game Feel ("Juice") Specification

| Effect | Spec |
|---|---|
| Hit-stop | Freeze simulation (not rendering) for 35 ms on kill, 90 ms on shotgun hit, 140 ms on boss phase change. Capped at 1 per 120 ms |
| Damage numbers | Pooled bitmap text, rise 28 px over 0.7 s, scale punch 1.4→1.0 in 80 ms; crits gold and 1.3× size |
| Shell casings | 1 per shot (max 2 for shotguns), 0.8 s life, bounce once, spin, fade |
| Muzzle flash | Additive radial sprite 60 ms + point light 70 ms |
| Screen shake | None. The camera is fixed; heavy hits use hit-stop, flash and particles instead |
| Hit spark | 5–8 particles along impact normal, 0.25 s, white→weapon color |
| Blood/impact | Team-colored pixel burst (no red gore; keeps it toy-like), 6 particles |
| Dash | 120 ms stretch/squash, 4 afterimages at 30 ms, dust puff both ends, whoosh SFX |
| Knockback | Impulse 260–420 px/s, friction 8/s, 80 ms input dampening; wall slam adds 6 dmg |
| Floating pickups | Bob 4 px sine at 2 Hz, 8 px magnet radius |
| Death | 6-piece pixel burst + 0.2 s white flash + 0.5 s slow-mo in PvP round end |
| Lighting | Dark overlay 42% ambient, additive glows for projectiles/torches/lava, light flicker ±8% at 7 Hz |
| Slow-mo | timeScale 0.25 for 1.2 s real time, chromatic-ish white vignette, pitch-shifted audio |
| UI | Buttons scale 0.94 on press, 80 ms ease-out; damage flash vignette 12% red at 0.15 s |

**Readability budget:** max 120 simultaneous particles on screen, max 40 damage numbers,
projectile trails capped at 6 px. When >50 projectiles, trails disable automatically.

---

## 9. Controls & HUD

### 9.1 Touch (Android landscape)

- **Left thumb (floating):** appears where the thumb lands in the left 45% of the screen,
  radius 56 px, deadzone 12%, 8-directional analog.
- **Right side:** floating aim/fire pad. Drag to aim (measured from where the thumb lands), push
  past the fire ring (60 px by default) to shoot. There is no auto-aim: the weapon fires along
  the drag vector. **DASH** button (radius 36) with radial cooldown sweep. **SWAP** (28),
  **SKILL** (32), **INTERACT** (context, 34, only visible when near a target).
- **HUD:** top-left party HP bars (co-op) or scoreboard (PvP); top-right mini-map + ping;
  bottom-center weapon name + ammo; bottom-left dash ring. Safe-area insets respected.
- **Pause:** top-center small button, opens 3-2-1 resume countdown in multiplayer.

### 9.2 Keyboard + mouse (desktop)

`WASD` move · mouse aim · LMB fire · `Space` dash · `Q` swap · `E` skill · `F` interact ·
`R` reload · `Tab` scoreboard · `Esc` pause. Gamepad is out of scope for v1.

### 9.3 Accessibility

- Colorblind-safe team palette (blue/orange/green/purple, plus distinct outline shapes).
- Damage-number toggle, auto-fire toggle and mute/volume.
- Minimum touch target 44×44 dp; UI scales with a single `uiScale` derived from screen height.
- No flashing above 3 Hz; slow-mo effects can be disabled.

---

## 10. Progression & Meta

- **Cosmetics, not power.** Co-op gold buys in-run items only (weapons, heals, revive tokens).
  Nothing earned outside a match changes damage, speed or health.
- **Perks** are per-match in PvP, per-floor in co-op (shrine blessings).
- **Unlocks:** all 14 weapons and the base body are available from first launch. The seven
  cosmetic slots unlock across levels 1–16, so play earns style rather than stats.
- **Player profile:** callsign, skill and layered look persist on the device. XP comes from
  finished PvP matches and co-op runs; the level curve caps at 20. The look and skill are sent
  to the room at join and on change, so other players see the same avatar in the lobby and in
  the match. The profile screen shows the animated character, stats and recent match history.
- **Inventory:** every skin, face and accessory can be previewed for free. Pressing equip writes
  the choice to the profile; locked items show the level they need. Cosmetics never change stats.
- **Match stats:** scoreboard kills/deaths for PvP and damage/kills/revives for co-op are shown
  in-match. The profile keeps lifetime matches, wins, kills, deaths, deepest co-op floor and
  play time, plus the last 20 match results; no account or cloud sync is required.

---

## 11. Audio Direction

Punchy 8/16-bit hybrid: square/saw oscillators for UI and pickups, filtered noise for guns and
explosions, sine sub-bass for impacts. Music is a 4-bar procedural loop per mode (minor key,
110 BPM co-op / 140 BPM PvP) with layers that mute as the round gets tense. All audio is
synthesized with the Web Audio API — no audio files. Full SFX list in `04_ART_AND_AUDIO_SPEC.md`.

---

## 12. Content Budget (v1)

| Category | Count |
|---|---|
| Classes | 4 |
| Weapons | 14 |
| PvP perks | 16 |
| PvP arenas | 2 |
| Co-op floors | 3 themes × 9 rooms (procedural) |
| Enemy types | 7 + 1 boss |
| Interactive objects | 11 |
| SFX | 26 |
| Music loops | 2 |

---

## 13. Definition of Done for the Game

1. Two Android phones on one hotspot complete a 4-round co-op run and a full first-to-5 PvP
   match without a disconnect, at ≥55 FPS average.
2. No missing textures or silent weapons at any point.
3. A new player can host, join by QR, and fire a gun within 45 seconds of opening the app.
4. Every phase's acceptance tests in `05_IMPLEMENTATION_ROADMAP.md` pass.
