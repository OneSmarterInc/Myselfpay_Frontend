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
it('exposes population as an Insights tab for owners',()=>{
 const html=renderToStaticMarkup(<WorkspaceSections route="population" role="owner"/>);
 expect(html).toContain('Insights sections');
 expect(html).toContain('#center-pro/population');
 expect(html).toContain('aria-current="page"');
 expect(renderToStaticMarkup(<WorkspaceSections route="population" role="staff"/>)).toBe('');
});
