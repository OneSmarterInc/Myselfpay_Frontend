import { describe, expect, it } from 'vitest';
import { centerWebsite } from '../src/center-pro/PreviousScans.jsx';

describe('scan list center website', () => {
  it('links a web address', () => {
    expect(centerWebsite('https://listed-imaging.example/')).toBe('https://listed-imaging.example/');
  });
  it('leaves other values as plain text', () => {
    expect(centerWebsite('')).toBe('');
    expect(centerWebsite(undefined)).toBe('');
    expect(centerWebsite('javascript:alert(1)')).toBe('');
    expect(centerWebsite('listed-imaging.example')).toBe('');
  });
});
