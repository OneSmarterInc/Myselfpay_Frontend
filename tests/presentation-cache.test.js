import {describe,it,expect} from 'vitest';
import {originalUI} from '../src/original-ui.js';
function render(entries,extra={}) {
 return originalUI({state:{searched:true,location:'National',mod:'',selected:[],messages:[],nearbyUnpriced:entries,...extra},DIRECTORY:entries,offers:[],results:[]}).search();
}
describe('reused listing presentation',()=>{
 it('preserves fresh API data and never changes the source objects',()=>{
  const first=Object.freeze([Object.freeze({name:'First Center',booking_id:'same',area:'Ohio',states:'OH',mri:'$100'})]);
  const initial=render(first);
  expect(render(first)).toBe(initial);
  const next=[{...first[0],name:'Renamed Center',mri:'$250'}];
  expect(render(next)).toContain('Renamed Center');
  expect(render(next)).toContain('$250');
  expect(render(first)).toBe(initial);
 });
 it('invalidates prepared offers when the chosen exam changes',()=>{
  const entries=[{name:'Imaging Center',booking_id:'one',area:'Ohio',states:'OH',mri:'$100',ct:'$200'}];
  expect(render(entries,{mod:'MRI'}).replace(/<[^>]*>/g,'')).toContain('MRI: $100');
  expect(render(entries,{mod:'CT'}).replace(/<[^>]*>/g,'')).toContain('CT: $200');
  expect(render(entries,{mod:'CT'}).replace(/<[^>]*>/g,'')).not.toContain('MRI: $100');
 });
 it('keeps name filtering and page navigation independent',()=>{
  const entries=Array.from({length:15},(_,i)=>({name:'Imaging Center '+i,booking_id:'id-'+i,area:'Ohio',states:'OH'}));
  expect(render(entries)).toContain('Page 1 of 2');
  expect(render(entries,{resultsPage:1})).toContain('Page 2 of 2');
  expect(render(entries,{centerNameQuery:'Center 14'})).toContain('1 facility');
  expect(render(entries)).toContain('15 facilities');
 });
});
