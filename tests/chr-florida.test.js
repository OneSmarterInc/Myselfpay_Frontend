import {it,expect} from 'vitest';
import {isFlorida,programCHRContext} from '../src/chr-location.js';
it('recognizes Florida names, abbreviations and qualified legacy locations',()=>{
 for(const offer of [{entry:{states:'FL'}},{entry:{states:'Florida'}},{entry:{area:'Orlando, FL'}},{entry:{states:'CA'},locations:[{state:'FL'}]}])expect(isFlorida(offer)).toBe(true);
 expect(isFlorida({entry:{states:'CA',area:'Orlando, FL'}})).toBe(false);
 expect(isFlorida({entry:{states:'FL'},locations:[{state:'CA'}]})).toBe(false);
});
it('supports Florida search context for nationwide programs',()=>{
 const scoped=programCHRContext({entry:{states:'National',location_type:'program',coverage:'Nationwide participating sites'}},{state:'FL'});
 expect(isFlorida(scoped)).toBe(true);
});
