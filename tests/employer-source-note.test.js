import { describe, expect, it } from 'vitest';
import { employerSourceNote } from '../src/center-pro/NearbyCompanies.jsx';

describe('employer source note', () => {
  it('keeps company-wide counts distinct from ZIP employment', () => {
    expect(employerSourceNote()).toContain('Counts may cover multiple locations and are not ZIP-level employment totals.');
  });
  it('does not invent a verification date or distance for the ZIP CSV', () => {
    expect(employerSourceNote()).not.toMatch(/correct as of|distances|2026/);
  });
});
