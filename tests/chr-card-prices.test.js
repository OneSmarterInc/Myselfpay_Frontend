import {test,expect} from 'vitest';
import {originalUI} from '../src/original-ui.js';
import {highestDisplayedPrice} from '../src/directory-offer.js';

function display(mri,oldMRI=400){
 const entry={booking_id:'portal-gitesh-email-test-center',name:'Gitesh Imaging Center',is_test_center:true,mri:`MRI $${oldMRI}`,ct:'CT $500'};
 const ct={id:'ct',entry,mod:'CT',amount:500,type:'fixed',contrast:'unknown'};
 const mr={id:'mri',entry,mod:'MRI',amount:mri,type:'fixed',contrast:'unknown'};
 return originalUI({state:{},DIRECTORY:[entry],offers:[ct,mr],results:[ct,mr]}).cardOffer('ct');
}
test('CHR resolves the visible grouped card and uses updated MRI $900 over CT $500',()=>{
 const card=display(900);
 expect(card.card_prices).toEqual(['CT: $500','MRI: $900']);
 expect(highestDisplayedPrice(card)).toBe(900);
});
test('fresh grouped cards update threshold on increases and decreases without stale entry text',()=>{
 expect(highestDisplayedPrice(display(1200,900))).toBe(1200);
 expect(highestDisplayedPrice(display(300,900))).toBe(500);
});
