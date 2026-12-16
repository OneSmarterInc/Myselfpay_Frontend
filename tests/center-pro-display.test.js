import {describe,expect,it} from 'vitest';
import {examLabel,preferenceLabel,zoneName} from '../src/center-pro/display.js';

describe('center portal display helpers',()=>{
 it('names time zones in words',()=>{
  expect(zoneName('America/New_York')).toBe('Eastern Time');
  expect(zoneName('America/Chicago')).toBe('Central Time');
 });
 it('replaces the old contact-me exam text',()=>{
  expect(examLabel('Please contact me')).toBe('Scan not chosen. Ask the patient.');
  expect(examLabel('')).toBe('Scan not chosen. Ask the patient.');
  expect(examLabel('MRI · Knee')).toBe('MRI · Knee');
 });
 it('formats patient preferences as readable dates',()=>{
  expect(preferenceLabel({date:'2026-12-11',period:'morning'})).toBe('Dec 11, 2026, morning');
  expect(preferenceLabel({date:'2026-12-10',period:'afternoon'})).toBe('Dec 10, 2026, afternoon');
 });
});

import {allPreferencesPassed,receivedLabel,shortExamLabel,waitingLabel} from '../src/center-pro/display.js';

describe('requests list helpers (walkthrough R1, I2, I3, D2)',()=>{
 const now=Date.parse('2026-12-16T15:00:00Z');
 it('says when a request arrived',()=>{
  expect(receivedLabel('2026-12-16T09:00:00Z',now)).toBe('today');
  expect(receivedLabel('2026-12-15T09:00:00Z',now)).toBe('yesterday');
  expect(receivedLabel('2026-12-09T15:53:22Z',now)).toBe('6 days ago');
 });
 it('flags requests waiting a day or more',()=>{
  expect(waitingLabel('2026-12-16T09:00:00Z',now)).toBe('');
  expect(waitingLabel('2026-12-15T14:00:00Z',now)).toBe('Waiting 1 day');
  expect(waitingLabel('2026-12-09T15:53:22Z',now)).toBe('Waiting 6 days');
 });
 it('keeps list scan labels short',()=>{
  expect(shortExamLabel('Please contact me')).toBe('Not chosen');
  expect(shortExamLabel('MRI · knee')).toBe('MRI · knee');
 });
 it('knows when every preferred date has passed in the center time zone',()=>{
  const at=new Date('2026-12-16T15:00:00Z');
  expect(allPreferencesPassed([{date:'2026-12-11',period:'morning'}],'America/New_York',at)).toBe(true);
  expect(allPreferencesPassed([{date:'2026-12-11'},{date:'2026-12-16'}],'America/New_York',at)).toBe(false);
  expect(allPreferencesPassed([],'America/New_York',at)).toBe(false);
 });
});
