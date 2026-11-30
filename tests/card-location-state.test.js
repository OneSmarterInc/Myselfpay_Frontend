import {test,expect} from 'vitest';
import {cardLocation} from '../src/card-location.js';

test('approved Oregon state replaces stale Dayton offer label and ZIP',()=>{
 const offer={region:'Dayton, OH',entry:{area:'Oregon',states:'OR',zip:'46123',locations:[{state:'OR',label:'Oregon',precision:'state'}]}};
 expect(cardLocation(offer)).toBe('Oregon');
});
test('confirmed city and ZIP labels still display normally',()=>{
 expect(cardLocation({region:'Portland, OR',entry:{zip:'97201',locations:[{state:'OR',city:'Portland',zip:'97201',precision:'zip'}]}})).toBe('Portland, OR (97201)');
});
test('multi-state program labels are preserved',()=>{
 expect(cardLocation({region:'Participating sites',entry:{locations:[{state:'OR',precision:'state'},{state:'WA',precision:'state'}]}})).toBe('Participating sites');
});
