import { describe, expect, it } from 'vitest';
import { employerSourceNote } from '../src/center-pro/NearbyCompanies.jsx';

describe('employer source note', () => {
  it('names open and public sources with the default list date', () => {
    expect(employerSourceNote()).toBe('Employer names, sizes and distances come from open and public sources, collected with the help of AI tools, and are correct as of December 8, 2026.');
  });
  it('uses the date the API stamps on the list when present', () => {
    expect(employerSourceNote('2027-01-15T09:00:00Z')).toContain('correct as of January 15, 2027.');
  });
});
