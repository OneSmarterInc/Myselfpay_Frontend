import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
// Dec 18 (Vikram): test listings show only where they are; no search puts them first.
it('search results do not pin test centers to the top',()=>{
 const source=readFileSync(new URL('../src/original-ui.js',import.meta.url),'utf8');
 expect(source).not.toMatch(/prioritizeCincinnatiCenter|center-priority/);
 expect(source).not.toMatch(/gitesh|gitssh|pawar/i);
});
