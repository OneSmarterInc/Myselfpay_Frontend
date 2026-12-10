import {describe,it,expect} from 'vitest';
import {matchesCenterName} from '../src/center-name-search.js';
import {originalUI} from '../src/original-ui.js';
describe('center name results search',()=>{
 it('matches partial words regardless of accents, punctuation, case or word order',()=>{
  expect(matchesCenterName({entry:{name:"Mercy Health – Women's Centre"}},'WOMEN mercy')).toBe(true);
  expect(matchesCenterName({name:'Clínica Central'},'clinica')).toBe(true);
  expect(matchesCenterName({name:'Other Center'},'mercy')).toBe(false);
  expect(matchesCenterName({name:'Other Center'},' ')).toBe(true);
 });
 it('filters unpriced centers and updates results before pagination',()=>{
  const entries=[{name:'Mercy Health',booking_id:'mercy',area:'Ohio'},{name:'Other Imaging',booking_id:'other',area:'Ohio'}];
  const render=query=>originalUI({state:{searched:true,selected:[],messages:[],location:'National',mod:'',nearbyUnpriced:entries,centerNameQuery:query},DIRECTORY:entries,offers:[],results:[]}).search();
  expect(render('mercy')).toContain('1 facility');
  expect(render('mercy')).toContain('Mercy Health');
  expect(render('mercy')).not.toContain('Other Imaging');
  expect(render('')).toContain('2 facilities');
  expect(render('missing')).toContain('No centers match this name');
 });
});
