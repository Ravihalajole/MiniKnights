import { encodeQr, qrEcc } from '@shared';

const GOLDEN_HELLO = [
  '111111101011101111111',
  '100000100011001000001',
  '101110101101001011101',
  '101110101100101011101',
  '101110101001001011101',
  '100000100111101000001',
  '111111101010101111111',
  '000000000001100000000',
  '111100101111110011101',
  '110101011001111001100',
  '001011100001000000011',
  '110101001101001111010',
  '100111101000100100101',
  '000000001001001000101',
  '111111100001100100000',
  '100000100110000111110',
  '101110100010111111011',
  '101110101101001011110',
  '101110101000101100100',
  '100000101000010110001',
  '111111101100010100000',
];

describe('QR encoder', () => {
  it('matches a reference encoder byte for byte', () => {
    const qr = encodeQr('HELLO');
    expect(qr.version).toBe(1);
    expect(qr.mask).toBe(3);
    expect(qr.size).toBe(21);
    const rows = qr.modules.map((r) => r.map((v) => (v ? '1' : '0')).join(''));
    expect(rows).toEqual(GOLDEN_HELLO);
  });

  it('scales up to a URL-sized payload', () => {
    const qr = encodeQr('http://192.168.1.100:8080/?room=ABCD');
    expect(qr.version).toBe(3);
    expect(qr.size).toBe(29);
    expect(qr.modules[0]?.[0]).toBe(true);
    expect(qr.modules[0]?.[6]).toBe(true);
    expect(qr.modules[6]?.[0]).toBe(true);
  });

  it('produces Reed-Solomon codewords with zero syndromes', () => {
    const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17, 236, 17, 236];
    const ecc = qrEcc(data, 7);
    expect(ecc).toHaveLength(7);
    const all = [...data, ...ecc];
    // Evaluate the codeword polynomial at alpha^i; every syndrome must be zero.
    const exp = new Array<number>(512).fill(0);
    const log = new Array<number>(256).fill(0);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      exp[i] = x;
      log[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
    const mul = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : exp[log[a]! + log[b]!]!);
    for (let i = 0; i < 7; i++) {
      let sum = 0;
      for (const c of all) sum = mul(sum, exp[i]!) ^ c;
      expect(sum).toBe(0);
    }
  });
});
