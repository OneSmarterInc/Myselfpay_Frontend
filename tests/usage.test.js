import { afterEach, describe, expect, it, vi } from 'vitest';
import { centerScreen, clickEvent, flush, searchResultCount, track, usageEvent } from '../src/usage.js';

const card = { querySelector: selector => selector.includes('data-appointment') ? { dataset: { appointment: 'entry:abc' } } : null };
const el = ({ tag = 'BUTTON', data = {}, href = '', text = '' }) => ({
  tagName: tag, dataset: data, textContent: text, getAttribute: () => href,
  closest(selector) { return selector.startsWith('a,button') ? this : card; },
});

describe('usage events', () => {
  it('counts every center the results list shows, priced or not', () => {
    expect(searchResultCount({ offers: [1, 2], programs: [3], program_entries: [4], nearby_unpriced: Array(304).fill(0) })).toBe(308);
    expect(searchResultCount({ offers: [], nearby_unpriced: null })).toBe(0);
    expect(searchResultCount(undefined)).toBe(0);
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('keeps only the allowed fields', () => {
    const item = usageEvent('search', { exam: 'MRI', state: 'oh', count: 12, center: 'bad key<>', phone: '2025550100', zip: '45459' });
    expect(Object.keys(item).sort()).toEqual(['count', 'event', 'exam', 'session', 'state']);
    expect(item.state).toBe('OH');
    expect(item.session).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(usageEvent('visit').session).toBe(item.session);
  });

  it('reads listing clicks from the rendered markup', () => {
    expect(clickEvent(el({ data: { appointment: 'entry:abc' } }))).toEqual(['request_started', { center: 'entry:abc' }]);
    expect(clickEvent(el({ data: { chr: 'offer-1' } }))).toEqual(['hospital_compare', { center: 'entry:abc' }]);
    expect(clickEvent(el({ data: { detail: 'offer-1' } }))).toEqual(['facility_opened', { center: 'entry:abc' }]);
    expect(clickEvent(el({ tag: 'A', href: 'tel:+19375550100', text: 'Call' }))).toEqual(['tap_call', { center: 'entry:abc' }]);
    expect(clickEvent(el({ tag: 'A', href: 'https://www.google.com/maps/search/?api=1&query=x', text: 'Directions' }))).toEqual(['tap_directions', { center: 'entry:abc' }]);
    expect(clickEvent(el({ tag: 'A', href: 'https://center.example', text: ' Website ' }))).toEqual(['tap_website', { center: 'entry:abc' }]);
    expect(clickEvent(el({ tag: 'A', href: '/about', text: 'About' }))).toBeNull();
  });

  it('skips center staff screens', () => {
    expect(centerScreen({ pathname: '/center-login', hash: '' })).toBe(true);
    expect(centerScreen({ pathname: '/', hash: '#center-pro/requests' })).toBe(true);
    expect(centerScreen({ pathname: '/', hash: '#clinic/MSP-1/token' })).toBe(true);
    expect(centerScreen({ pathname: '/', hash: '#search' })).toBe(false);
  });

  it('sends batches to /events with the channel and no credentials', async () => {
    const sent = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true });
    track('visit'); track('search', { exam: 'CT', state: 'KY', count: 3 });
    flush();
    expect(sent).toHaveBeenCalledTimes(1);
    const [url, options] = sent.mock.calls[0];
    expect(url).toMatch(/\/events$/);
    expect(options.credentials).toBe('omit');
    const body = JSON.parse(options.body);
    expect(body.channel).toBe('web');
    expect(body.events.map(e => e.event)).toEqual(['visit', 'search']);
  });
});
