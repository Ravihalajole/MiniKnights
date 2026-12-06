# MiniKnights — Game Design Document (GDD)

| Field | Value |
|---|---|
| Project | MiniKnights |
| Version | 1.0 (Phase 1 baseline) |
| Date | 2026-11-29 |
| Platform | Android (Capacitor WebView) + Desktop browser for dev |
| Genre | Top-down 2D LAN PvP arena shooter |
| Players | 2–6 PvP, LAN only |
| Session length | 6–10 min |
| Art | Procedural 32×32 pixel art, generated at runtime (no external PNGs) |
| Engine | TypeScript + Phaser 3 + Vite, Node.js `ws` authoritative server |

---

## 1. Vision Statement

**One engine, one gunfeel, one way to ruin your friends' evening.**

MiniKnights is a fast, readable top-down arena shooter that runs on phones over a local Wi-Fi
network with no internet, no accounts and no install friction. It borrows Mini Militia's
chaotic, movement-heavy LAN scraps and unifies them with a single weapon system, a single art
style, and a single set of movement rules.

The design test for every feature is: **"Does this create a 3-second story the player will
retell?"** A dash that shoves a rival into lava. A mimic chest that eats the greedy player. A
one-shot crossbow duel across the Foundry. If a feature does not produce those moments, it is
cut.

### Design pillars

1. **Readable chaos.** Up to 6 players, 60+ projectiles, explosions and traps on one screen.
   Silhouettes, team colors, outline glow and audio priority keep it legible.
2. **Movement is the skill.** Dash is the core verb: it dodges, repositions and shoves.
   Shooting is generous; *surviving* is the mastery curve.
3. **Short matches, hard resets.** No meta-progression grind. A PvP match is best-of-9 rounds.
   Everything resets, so a new player is never behind.
4. **Zero broken assets.** Every sprite, tile, icon, particle and sound is generated from code
   at boot. There is no "missing texture" state, ever.
5. **Couch-LAN first.** Host on a phone hotspot, scan a QR, play in 20 seconds.

### Non-goals (v1)

- Online matchmaking, accounts, cloud saves, cross-network play.
- Monetization, ads, cosmetics store.
- More than one game mode, more than 4 skills at launch.
- Controller/gamepad support (keyboard + mouse and touch only).

---

## 2. Core Loop

### 2.1 Chaotic PvP Arena (2–6 players)

```
Lobby → Arena vote → Round 1 → Round 2 → ...
   → First to 5 round wins → Slow-mo final kill → Match results
```

- **Round:** 60 s normal, then Sudden Death. Last player standing wins the round. If the timer
  expires with 3+ alive, Sudden Death begins (not a draw).
- **Scoring:** Round win = 1 point. First to 5 points wins the match. No respawns inside a round.
- **No passive perks:** Every round starts from the same base kit, so a player who is behind is
  never out-stat-ed. Temporary power comes only from the crate's weapon at the arena center.
- **Power crates:** One crate spawns at the arena center at round start and every 15 s after.
  Contents are announced 2 s before spawn by a pillar of light. 12% chance the crate is a
  **Mimic** that bites for 30 damage and releases a small shockwave.
- **Sudden Death (60 s):** Outer 2 tile rings crumble into lava in 3 waves, shrinking the arena
  by ~40%. At 110 s, a global damage pulse every 5 s forces a conclusion. No monsters spawn:
  every point of damage in the arena comes from a player.
- **Slow-mo final kill:** When the killing blow lands on the second-to-last player, the world
  runs at 0.25× for 1.2 s real time, the camera zooms 1.35× toward the kill, and a white flash +
  kill banner plays. Inputs are ignored for the duration (spectacle, not advantage).
- **Round flow:** 3 s "READY" countdown → fight → 2 s result banner → next round (if the match
  is not over). There is no between-round pick screen.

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

## 5. No Passive Perks (PvP)

PvP has no perk cards and no between-round draft. Every round begins with the same base body,
skill and pistol; the only mid-round power spike is the weapon dropped by the center crate.
This keeps rematches honest and makes the fight about aim, movement and positioning rather than
about who accumulated more stats.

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
| Chasm | No | Instant kill if the body centre falls in |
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

## 8. Game Feel ("Juice") Specification

| Effect | Spec |
|---|---|
| Hit-stop | Freeze simulation (not rendering) for 35 ms on kill, 90 ms on shotgun hit. Capped at 1 per 120 ms |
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
- **HUD:** top-left scoreboard; top-right mini-map + ping;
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

- **Cosmetics, not power.** Nothing earned outside a match changes damage, speed or health.
- **Passive power** does not exist. Every round starts from the same base kit.
- **Unlocks:** all 14 weapons and the base body are available from first launch. The seven
  cosmetic slots unlock across levels 1–16, so play earns style rather than stats.
- **Player profile:** callsign, skill and layered look persist on the device. XP comes from
  finished PvP matches; the level curve caps at 20. The look and skill are sent
  to the room at join and on change, so other players see the same avatar in the lobby and in
  the match. The profile screen shows the animated character, stats and recent match history.
- **Inventory:** every skin, face and accessory can be previewed for free. Pressing equip writes
  the choice to the profile; locked items show the level they need. Cosmetics never change stats.
- **Match stats:** scoreboard kills/deaths are shown in-match. The profile keeps lifetime
  matches, wins, kills, deaths and play time, plus the last 20 match results; no account or
  cloud sync is required.

---

## 11. Audio Direction

Punchy 8/16-bit hybrid: square/saw oscillators for UI and pickups, filtered noise for guns and
explosions, sine sub-bass for impacts. Music is a 4-bar procedural loop (minor key, 140 BPM)
with layers that mute as the round gets tense. All audio is
synthesized with the Web Audio API — no audio files. Full SFX list in `04_ART_AND_AUDIO_SPEC.md`.

---

## 12. Content Budget (v1)

| Category | Count |
|---|---|
| Classes | 4 |
| Weapons | 14 |
| PvP arenas | 3 |
| Enemy types | 0 |
| Interactive objects | 11 |
| SFX | 24 |
| Music loops | 1 |

---

## 13. Definition of Done for the Game

1. Two Android phones on one hotspot complete a full first-to-5 PvP match without a
   disconnect, at ≥55 FPS average.
2. No missing textures or silent weapons at any point.
3. A new player can host, join by QR, and fire a gun within 45 seconds of opening the app.
4. Every phase's acceptance tests in `05_IMPLEMENTATION_ROADMAP.md` pass.
