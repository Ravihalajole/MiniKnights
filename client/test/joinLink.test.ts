import { joinLink, parseJoinLink } from '../src/net/joinLink';

describe('join links', () => {
  it('reads the link the host QR contains', () => {
    expect(parseJoinLink('miniknights://join?code=abcd&host=192.168.1.20')).toEqual({
      code: 'ABCD',
      host: '192.168.1.20:8080',
    });
    expect(parseJoinLink('miniknights://join?room=WXYZ&host=10.0.0.5:9000')).toEqual({
      code: 'WXYZ',
      host: '10.0.0.5:9000',
    });
  });

  it('accepts the short forms and shared web links', () => {
    expect(parseJoinLink('miniknights://ABCD?host=192.168.1.20:8080')).toEqual({
      code: 'ABCD',
      host: '192.168.1.20:8080',
    });
    expect(parseJoinLink('miniknights://join/ABCD')).toEqual({ code: 'ABCD', host: '' });
    expect(parseJoinLink('http://192.168.1.20:8080/?room=ABCD')).toEqual({
      code: 'ABCD',
      host: '192.168.1.20:8080',
    });
    expect(parseJoinLink('https://example.test/?room=ABCD')).toEqual({
      code: 'ABCD',
      host: 'example.test:8080',
    });
    expect(parseJoinLink('https://example.test/?room=ABCD&host=192.168.1.20')).toEqual({
      code: 'ABCD',
      host: '192.168.1.20:8080',
    });
  });

  it('ignores text without a usable four-letter room code', () => {
    expect(parseJoinLink('')).toBeNull();
    expect(parseJoinLink('ABCD')).toBeNull();
    expect(parseJoinLink('192.168.1.20:8080')).toBeNull();
    expect(parseJoinLink('ftp://192.168.1.20/?room=ABCD')).toBeNull();
    expect(parseJoinLink('http://192.168.1.20:8080/no-room')).toBeNull();
    expect(parseJoinLink('miniknights://join?code=ABC')).toBeNull();
  });

  it('builds a link that round-trips', () => {
    const link = joinLink('ABCD', '192.168.1.20:8080');
    expect(link).toBe('miniknights://join?code=ABCD&host=192.168.1.20%3A8080');
    expect(parseJoinLink(link)).toEqual({ code: 'ABCD', host: '192.168.1.20:8080' });
    expect(joinLink('ABCD', '')).toBe('miniknights://join?code=ABCD');
  });
});
