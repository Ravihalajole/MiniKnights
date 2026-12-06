import type { Mode, S2C } from '@shared';
import { NetClient } from './NetClient';
import { loadProfile } from '../profile';

const HOST_TIMEOUT_MS = 8000;

type RoomMsg = Extract<S2C, { t: 'room' }>;

/** One connection per browser tab, shared by every net scene. */
class Session {
  readonly net = new NetClient();
  name = '';
  skill = 0;
  busy = false;
  lastError = '';

  /**
   * Best estimate of the host's monotonic clock (`serverMs()`), in ms.
   * `performance.now()` never steps, so neither does this; `Date.now()` can
   * jump when the phone syncs its clock, which would stall the render clock.
   */
  serverNow(): number {
    return performance.now() + this.net.offset;
  }

  private waitForRoom(): Promise<RoomMsg> {
    return new Promise((resolve, reject) => {
      let done = false;
      let off: () => void = () => {};
      const timer = window.setTimeout(() => {
        if (done) return;
        done = true;
        off();
        reject(new Error('The host did not answer in time.'));
      }, HOST_TIMEOUT_MS);
      const finish = (err: Error | null, msg?: RoomMsg): void => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        off();
        if (err) reject(err);
        else resolve(msg!);
      };
      off = this.net.onMessage((msg) => {
        if (msg.t === 'room') finish(null, msg);
        else if (msg.t === 'err') finish(new Error(msg.message));
      });
    });
  }

  async host(name: string, skill: number, mode: Mode, server = ''): Promise<void> {
    if (this.busy) throw new Error('A connection is already opening.');
    this.busy = true;
    this.name = name;
    this.skill = skill;
    try {
      await this.net.connect(name, loadProfile().look, skill, server);
      const room = this.waitForRoom();
      // The room grows as friends join; there is no slot picker or capacity cap.
      if (!this.net.send({ t: 'create', mode, mapId: mode === 'coop' ? 'dungeon' : 'foundry' })) {
        throw new Error('The socket closed before the room was created.');
      }
      await room;
    } catch (err) {
      this.net.close();
      throw err;
    } finally {
      this.busy = false;
    }
  }

  async join(name: string, skill: number, code: string, server = ''): Promise<void> {
    if (this.busy) throw new Error('A connection is already opening.');
    this.busy = true;
    this.name = name;
    this.skill = skill;
    try {
      await this.net.connect(name, loadProfile().look, skill, server);
      const room = this.waitForRoom();
      if (!this.net.send({ t: 'join', code })) {
        throw new Error('The socket closed before the join was sent.');
      }
      await room;
    } catch (err) {
      this.net.close();
      throw err;
    } finally {
      this.busy = false;
    }
  }

  leave(): void {
    this.net.leave();
  }

  /** Tear down without telling the server (page is going away). */
  dispose(): void {
    this.net.close();
  }
}

export const session = new Session();
