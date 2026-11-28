import {it,expect} from 'vitest';
import {isTexas,programCHRContext} from '../src/chr-location.js';
it('recognizes Texas names, abbreviations and qualified legacy locations',()=>{
 for(const offer of [{entry:{states:'TX'}},{entry:{states:'Texas'}},{entry:{area:'Austin, TX'}},{entry:{states:'CA'},locations:[{state:'TX'}]}])expect(isTexas(offer)).toBe(true);
 expect(isTexas({entry:{states:'CA',area:'Austin, TX'}})).toBe(false);
 expect(isTexas({entry:{states:'TX'},locations:[{state:'CA'}]})).toBe(false);
});
it('supports Texas search context for nationwide programs',()=>{
 const scoped=programCHRContext({entry:{states:'National',location_type:'program',coverage:'Nationwide participating sites'}},{state:'TX'});
 expect(isTexas(scoped)).toBe(true);
});
