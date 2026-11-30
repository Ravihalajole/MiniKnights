import { dispatchBack, type BackTarget } from '../src/back';

function scene(name: string, log: string[]): BackTarget & { name: string } {
  return {
    name,
    handleBack() {
      log.push(name);
      return true;
    },
  };
}

describe('Android back dispatch', () => {
  it('gives the top-most scene the first chance', () => {
    const log: string[] = [];
    dispatchBack([scene('game', log), scene('pause', log)], () => log.push('exit'));
    expect(log).toEqual(['pause']);
  });

  it('falls through scenes that do not handle back', () => {
    const log: string[] = [];
    dispatchBack([scene('game', log), { name: 'hud' }], () => log.push('exit'));
    expect(log).toEqual(['game']);
  });

  it('exits the app when the root menu has nothing to go back to', () => {
    const log: string[] = [];
    dispatchBack([{ name: 'menu' }], () => log.push('exit'));
    expect(log).toEqual(['exit']);
  });

  it('stops at the first handler that returns true', () => {
    const log: string[] = [];
    const stubborn: BackTarget = { handleBack: () => false };
    dispatchBack([scene('game', log), stubborn], () => log.push('exit'));
    expect(log).toEqual(['game']);
  });
});
