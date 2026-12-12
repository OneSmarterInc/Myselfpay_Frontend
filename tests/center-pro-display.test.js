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
