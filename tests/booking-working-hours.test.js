import {describe,it,expect} from 'vitest';
import {workingWindow,workingWindowLabel} from '../src/booking-working-hours.js';
describe('center-defined patient request windows',()=>{
 const hours=[{weekday:2,closed:true,opens:'08:00',closes:'17:00'},{weekday:5,closed:false,opens:'10:00',closes:'15:30'}];
 it('hides closed Wednesdays and opens saved Saturdays',()=>{expect(workingWindow('2026-12-02','morning',hours)).toBeNull();expect(workingWindow('2026-12-05','morning',hours)).toEqual({start:600,end:720});expect(workingWindow('2026-12-05','afternoon',hours)).toEqual({start:720,end:930})});
 it('omits nonoverlapping periods and uses full saved early/late hours',()=>{const late=[{weekday:5,closed:false,opens:'13:00',closes:'20:00'}];expect(workingWindow('2026-12-05','morning',late)).toBeNull();expect(workingWindowLabel(workingWindow('2026-12-05','afternoon',late))).toBe('1 pm to 8 pm')});
 it('keeps fallback weekdays for centers without saved hours and respects all-closed schedules',()=>{expect(workingWindow('2026-12-05','morning')).toBeNull();expect(workingWindow('2026-12-01','morning')).toEqual({start:480,end:720});expect(workingWindow('2026-12-01','morning',[])).toBeNull()});
});
