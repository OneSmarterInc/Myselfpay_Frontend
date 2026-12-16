import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {populationCount} from '../src/center-pro/Population.jsx';
import {WorkspaceSections} from '../src/center-pro/components.jsx';
it('preserves zero population and distinguishes missing data',()=>{
 expect(populationCount(0)).toBe('0');
 expect(populationCount(36678)).toBe('36,678');
 expect(populationCount(null)).toBe('Not available');
});
it('folds population into the single Your market page (walkthrough IN1)',()=>{
 expect(renderToStaticMarkup(<WorkspaceSections route="population" role="owner"/>)).toBe('');
 expect(renderToStaticMarkup(<WorkspaceSections route="population" role="staff"/>)).toBe('');
});
