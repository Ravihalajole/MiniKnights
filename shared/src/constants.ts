/** Shared gameplay constants. Client and server must import these, never duplicate them. */

export const TILE_SIZE = 32;

/** PvP arena dimensions in tiles (48 × 36 = 1536 × 1152 world pixels). */
export const MAP_W = 48;
export const MAP_H = 36;
export const MAP_PX_W = MAP_W * TILE_SIZE;
export const MAP_PX_H = MAP_H * TILE_SIZE;

/** Logical render resolution (16:9). Phaser scales this to the device. */
export const VIEW_W = 960;
export const VIEW_H = 540;

/**
 * Backing-store density for the whole game.
 *
 * The canvas is created at `VIEW × RENDER_SCALE` and every procedural texture
 * is forged at the same multiple, while gameplay and layout keep using the
 * 960×540 design units. An integer 2× keeps every logical pixel on an exact
 * 2×2 block of device pixels, so the art stays crisp on high-density phones.
 * The simulation/netcode never see a difference.
 */
export const RENDER_SCALE = 2;

export const TICK_RATE = 30;
/** Co-op snapshot rate; PvP snapshots every tick (30 Hz). */
export const SNAPSHOT_RATE = 15;
export const DT = 1 / TICK_RATE;
/**
 * Remote-entity render delay. Co-op snapshots arrive at 15 Hz, so a 100 ms
 * buffer keeps one future frame in hand. PvP snapshots arrive at 30 Hz, so
 * 83 ms is two and a half frames; the interpolator grows this automatically
 * when snapshots arrive late, so jitter never turns into extrapolation.
 */
export const INTERP_DELAY_MS = 100;
export const PVP_INTERP_DELAY_MS = 83;
/** Hard ceiling for the adaptive buffer. */
export const INTERP_DELAY_MAX_MS = 160;
/** Longest rewind the server applies when resolving a shot. */
export const LAG_COMP_MAX_MS = 180;

export const PLAYER_RADIUS = 11;
export const PLAYER_MAX_HP = 100;
export const PLAYER_ACCEL = 2400;
export const PLAYER_FRICTION = 1800;

/** Dash: ~150 px over 0.18 s, then 0.22 s of invulnerability, 1.4 s cooldown. */
export const DASH_TIME = 0.18;
export const DASH_DISTANCE = 150;
export const DASH_SPEED = DASH_DISTANCE / DASH_TIME;
export const DASH_IFRAMES = 0.22;
export const DASH_COOLDOWN = 1.4;

export const AUTO_AIM_RANGE = 420;
export const AUTO_AIM_CONE = (55 * Math.PI) / 180;
export const AUTO_AIM_STICKY_MS = 150;
/** Slight manual-aim snap: targets within this half-angle are hit exactly. */
export const AIM_ASSIST_ANGLE = (5 * Math.PI) / 180;

export const LAVA_DPS = 12;
export const LAVA_SLOW = 0.7;
export const SPIKE_DAMAGE = 20;
export const SPIKE_UP_TIME = 1.2;
export const SPIKE_DOWN_TIME = 1.8;
/** Falling into a chasm hurts and spits you back out; it is never instant death. */
export const CHASM_DAMAGE = 16;
export const CHASM_RECOVER_TIME = 0.9;
/**
 * The Park's ponds are shallow at the rim and bottomless past it: wading along
 * the edge costs a little health, stepping off the rim into open water is fatal.
 */
export const POND_EDGE_DAMAGE = 5;
export const POND_EDGE_COOLDOWN = 0.7;
export const POND_EDGE_SLOW = 0.6;
export const BUSH_REVEAL_TIME = 0.5;
/** Bounce pads reuse the dash: ~150 px in the move/aim direction. */
export const PAD_COOLDOWN = 0.4;
export const TELEPORT_CHANNEL = 0.6;

export const BARREL_HP = 30;
export const BARREL_RADIUS = 90;
export const BARREL_DAMAGE = 45;
export const BARREL_CHAIN_DELAY = 0.12;
export const CRATE_HP = 25;
export const PILLAR_HP = 80;

export const MAX_PROJECTILES = 320;
export const MAX_PARTICLES = 220;
export const MAX_DAMAGE_NUMBERS = 48;

/** Camera */
export const CAM_ZOOM = 1.6;
export const CAM_LERP = 0.12;
export const CAM_LOOKAHEAD_PX = 96;
/** Extra look-ahead at full aim-pad drag, on top of the default aim look. */
export const CAM_LOOKAHEAD_PUSH_PX = 140;
/** Total dead-zone in world pixels (half is used on each side of the target). */
export const CAM_DEADZONE_W = 96;
export const CAM_DEADZONE_H = 64;

/** Networking (Phase 3) */
export const RECONNECT_WINDOW_MS = 20_000;
export const INPUT_REDUNDANCY = 3;
