import {test,expect} from '@playwright/test';
for(const role of ['owner','staff'])test(`${role} directly confirms patient choice without alternative or exact slot`,async({page})=>{
 await page.addInitScript(()=>sessionStorage.setItem('pro-center','1'));
 let confirmed=false,payload=null;
 const groups=[{id:'preference-0',preferred_index:0,date:'2026-12-20',period:'morning',slots:[],detail:'The center is closed or working hours are unavailable on this date.',direct_selectable:true,window_starts_at:'2026-12-20T08:00:00-05:00',window_ends_at:'2026-12-20T12:00:00-05:00'}];
 await page.route('**/api/**',async route=>{
  const path=new URL(route.request().url()).pathname;let json={};
  if(path.endsWith('/me'))return route.fulfill({status:401,json:{error:'Not signed in'}});
  if(path.endsWith('/directory-summary'))json={listing_count:0};
  if(path.endsWith('/catalog'))json={entries:[],offers:[],locations:[],entry_count:0,metadata_only:true};
  if(path.endsWith('/session'))json={user:{name:'Synthetic reviewer',is_admin:false},centers:[{id:1,name:'Synthetic test center',role,timezone:'America/New_York'}],csrf_token:'a'.repeat(32),center_verified:true};
  if(path.endsWith('/slots'))json=groups;
  if(path.endsWith('/requests/1'))json={id:1,reference:'TEST-1',source:'myselfpay',preferred_slot_ids:[],patient_name:'Synthetic patient',patient_phone:'',exam:'MRI',preferred_windows:[{date:'2026-12-20',period:'morning'}],status:confirmed?'confirmed':'pending',price_snapshot:'600.00',created_at:'2026-12-09T10:00:00Z',confirmed_appointment:confirmed?{kind:'window',starts_at:groups[0].window_starts_at,ends_at:groups[0].window_ends_at,timezone:'America/New_York'}:null};
  if(path.endsWith('/confirm')){payload=route.request().postDataJSON();confirmed=true;json={id:1,status:'confirmed'};}
  await route.fulfill({json});
 });
 await page.goto('/#center-pro/request/1');
 await page.getByRole('radio',{name:'Confirm this patient choice',exact:true}).check();
 await page.getByRole('button',{name:'Review confirmation',exact:true}).click();
 await expect(page.getByText('Patient preferred window',{exact:true})).toBeVisible();
 await expect(page.locator('.alternative-time[open]')).toHaveCount(0);
 await page.getByRole('button',{name:'Confirm appointment',exact:true}).click();
 await expect.poll(()=>payload).toEqual({preferred_index:0});
 await expect(page.getByText(/Appointment confirmed. Patient notification/)).toBeVisible();
});
