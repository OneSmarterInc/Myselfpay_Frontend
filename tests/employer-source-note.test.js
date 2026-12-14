import { describe, expect, it } from 'vitest';
import { employerSourceNote } from '../src/center-pro/NearbyCompanies.jsx';

describe('employer source note', () => {
  it('uses the note Vikram approved, with the list date', () => {
    expect(employerSourceNote()).toBe('Employer names, sizes and addresses come from open and public sources, collected with the help of AI tools, and are correct as of December 8, 2026. Employee counts may cover several locations of the same company.');
  });
  it('mentions no distances, since the page shows none', () => {
    expect(employerSourceNote()).not.toMatch(/distance/i);
  });
});
