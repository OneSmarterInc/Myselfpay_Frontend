import {it,expect} from 'vitest';
import {prioritizeCincinnatiCenter} from '../src/center-priority.js';
it('puts the matched Gitesh center first only for Cincinnati, preserving other ordering',()=>{
 const others=[{entry:{name:'Other center'}},{entry:{name:'Another center'}}];
 const target={entry:{name:'Gitssh Imaging Center',booking_id:'main-gitesh'}};
 const rows=[...others,target];
 for(const location of ['Cincinnati, OH','Cincinnati, Ohio'])expect(prioritizeCincinnatiCenter(rows,location)).toEqual([target,...others]);
 for(const location of ['Dayton, OH','Ohio','44122'])expect(prioritizeCincinnatiCenter(rows,location)).toBe(rows);
 expect(prioritizeCincinnatiCenter(others,'Cincinnati, OH')).toEqual(others);
});

it('puts the existing Pawar Michigan listing first without adding or duplicating results',()=>{
 const other={entry:{name:'Other center',states:'MI'}};
 const pawar={entry:{name:'Pawar Imaging Center',states:'MI'}};
 const outside={entry:{name:'Pawar Imaging Center',states:'OH'}};
 for(const location of ['Michigan','MI','Michigan MI'])expect(prioritizeCincinnatiCenter([other,outside,pawar],location)).toEqual([pawar,other,outside]);
 expect(prioritizeCincinnatiCenter([other],'Michigan')).toEqual([other]);
 const rows=[other,pawar];expect(prioritizeCincinnatiCenter(rows,'Ohio')).toBe(rows);
});
