import { qualityConfig, qualityFrom } from '../src/quality';

describe('quality tiers', () => {
  it('lets the ?perf= override beat the saved setting', () => {
    expect(qualityFrom(false, 'low')).toBe('low');
    expect(qualityFrom(true, 'high')).toBe('high');
    expect(qualityFrom(true, null)).toBe('low');
    expect(qualityFrom(false, undefined)).toBe('high');
  });

  it('gives low quality cheaper lighting, particles and no casings/shadows', () => {
    const high = qualityConfig('high');
    const low = qualityConfig('low');
    expect(low.lightingMs).toBeGreaterThan(high.lightingMs);
    expect(low.ambientParticles).toBeLessThan(high.ambientParticles);
    expect(low.particleScale).toBeLessThan(1);
    expect(low.casings).toBe(false);
    expect(low.shadows).toBe(false);
    expect(high.casings).toBe(true);
  });

  it('keeps both tiers playable with sane values', () => {
    for (const q of ['high', 'low'] as const) {
      const cfg = qualityConfig(q);
      expect(cfg.ambientParticles).toBeGreaterThan(0);
      expect(cfg.particleScale).toBeGreaterThan(0);
      expect(cfg.lightingMs).toBeGreaterThanOrEqual(80);
    }
  });
});
