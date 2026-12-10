import {test,expect} from '@playwright/test';

async function fixture(page,{zip='45459',guest=false,denied=false}={}) {
  let saved=zip;const searches=[];
  await page.addInitScript(({denied})=>{
    window.testGeoRequests=0;
    Object.defineProperty(navigator,'geolocation',{value:{
      watchPosition(success,error){window.testGeoRequests++;queueMicrotask(()=>denied?error({code:1}):success({coords:{latitude:39.140183,longitude:-84.505829}}));return 1;},
      clearWatch(){}
    }});
  },{denied});
  const member=()=>({id:'synthetic-near-member',tenant:guest?'guest':'member',name:'Synthetic User',phone:'+15555550123',zip_code:saved,booking_eligible:!guest});
  const entry={name:'Synthetic Nearby Center',booking_id:'synthetic-center',states:'OH',area:'Ohio',mri:'MRI starts at $300',ct:'',other:'',
    main_data_values:{center_price:'MRI starts at $300'},locations:[{state:'OH',city:'Cincinnati',latitude:39.140183,longitude:-84.505829,precision:'city'}]};
  await page.route('**/api/**',async route=>{
    const path=new URL(route.request().url()).pathname;let json={};
    if(path.endsWith('/me'))json={member:member(),csrf:'synthetic'};
    else if(path.endsWith('/catalog'))json={entries:[],offers:[],locations:['Ohio'],entry_count:1,metadata_only:true};
    else if(path.endsWith('/directory-summary'))json={listing_count:1};
    else if(path.endsWith('/notifications'))json={notifications:[]};
    else if(path.endsWith('/dashboard'))json={profile:{...member(),created:1730000000},stats:{},requests:[],page:1,pages:1};
    else if(path.endsWith('/account/profile')){saved=route.request().postDataJSON().zip_code;json={name:'Synthetic User',zip_code:saved};}
    else if(path.endsWith('/search')){
      const search=route.request().postDataJSON();searches.push(search);
      json={search,offers:[],programs:[],program_entries:[],nearby_unpriced:[entry],resolved_location:{kind:'state',state:'OH'},location_suggestions:[]};
    }
    await route.fulfill({json});
  });
  await page.goto('/#search');await page.locator('#location').fill('Ohio');
  await page.getByRole('button',{name:'Find options',exact:true}).click();
  await expect(page.getByRole('switch',{name:'Near me',exact:true})).toBeVisible();
  return {searches};
}

for(const native of [false,true]) {
  test(`Near me offers both sources and saved ZIP never requests device location (${native?'native mobile':'desktop'})`,async({page})=>{
    if(native){await page.setViewportSize({width:390,height:844});await page.setExtraHTTPHeaders({});await page.context().addInitScript(()=>Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 MySelfPayAndroid/1.0'}));}
    else await page.setViewportSize({width:1440,height:1000});
    const {searches}=await fixture(page);
    await page.getByRole('switch',{name:'Near me',exact:true}).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('button',{name:/Use current location/})).toBeVisible();
    expect(await page.evaluate(()=>window.testGeoRequests)).toBe(0);
    await page.screenshot({path:`C:/Users/gites/Documents/Codex/near-choice-${native?'mobile':'desktop'}.png`});
    await page.getByRole('button',{name:'Cancel',exact:true}).click();
    await expect(page.getByRole('switch',{name:'Near me',exact:true})).toHaveAttribute('aria-checked','false');
    expect(searches).toHaveLength(1);
    await page.getByRole('switch',{name:'Near me',exact:true}).click();
    await page.getByRole('button',{name:/Use saved ZIP code/}).click();
    await expect.poll(()=>searches.length).toBe(2);
    expect(searches[1]).toMatchObject({location:'45459',sort:'distance',scope:'state'});
    await expect(page.getByRole('switch',{name:'Near me',exact:true})).toHaveAttribute('aria-checked','true');
    expect(await page.evaluate(()=>window.testGeoRequests)).toBe(0);
    await page.getByRole('switch',{name:'Near me',exact:true}).click();
    await expect(page.getByRole('switch',{name:'Near me',exact:true})).toHaveAttribute('aria-checked','false');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

test('current-location choice loads results only after choosing device location',async({page})=>{
  const {searches}=await fixture(page);
  await page.getByRole('switch',{name:'Near me',exact:true}).click();
  expect(await page.evaluate(()=>window.testGeoRequests)).toBe(0);
  await page.getByRole('button',{name:/Use current location/}).click();
  await expect.poll(()=>page.evaluate(()=>window.testGeoRequests)).toBe(1);
  await expect.poll(()=>searches.length).toBe(2);
  expect(searches[1].location).toBe('OH');
  await expect(page.getByText('Synthetic Nearby Center',{exact:true})).toBeVisible();
  expect(JSON.stringify(searches)).not.toMatch(/39\.140183|-84\.505829/);
});

test('missing saved ZIP opens My profile with a focused editor, and saved ZIP then works',async({page})=>{
  const {searches}=await fixture(page,{zip:''});
  await page.getByRole('switch',{name:'Near me',exact:true}).click();
  await page.getByRole('button',{name:/Use saved ZIP code/}).click();
  await expect(page.getByRole('heading',{name:'My profile',exact:true})).toBeVisible();
  await expect(page.getByText('Add your ZIP code here to find centers near your saved ZIP.',{exact:true})).toBeVisible();
  await expect(page.getByLabel('Your ZIP code',{exact:true})).toBeFocused();
  expect(await page.evaluate(()=>window.testGeoRequests)).toBe(0);
  await page.getByLabel('Your ZIP code',{exact:true}).fill('45459');
  await page.getByRole('button',{name:'Save ZIP code',exact:true}).click();
  await expect(page.getByRole('button',{name:'Change ZIP code',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await page.getByRole('switch',{name:'Near me',exact:true}).click();
  await page.getByRole('button',{name:/Use saved ZIP code/}).click();
  await expect.poll(()=>searches.length).toBe(2);
  expect(searches[1].location).toBe('45459');
});

test('permission denial leaves Near me off and shows a useful message',async({page})=>{
  await fixture(page,{denied:true});
  await page.getByRole('switch',{name:'Near me',exact:true}).click();
  await page.getByRole('button',{name:/Use current location/}).click();
  await expect(page.getByRole('switch',{name:'Near me',exact:true})).toHaveAttribute('aria-checked','false');
  await expect(page.getByText(/Location permission was denied/)).toBeVisible();
});

test('guests choosing saved ZIP are directed to login before profile editing',async({page})=>{
  await fixture(page,{zip:'',guest:true});
  await page.getByRole('switch',{name:'Near me',exact:true}).click();
  await page.getByRole('button',{name:/Use saved ZIP code/}).click();
  await expect(page.getByRole('heading',{name:'Welcome back',exact:true})).toBeVisible();
  await expect(page.getByText('Log in to add a ZIP code to My profile.',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>window.testGeoRequests)).toBe(0);
});

test('saved ZIP pencil opens the profile ZIP editor',async({page})=>{
 await fixture(page);
 await page.getByRole('switch',{name:'Near me',exact:true}).click();
 await page.getByRole('button',{name:'Edit saved ZIP code',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByText('Update your ZIP code here.',{exact:true})).toBeVisible();
 await expect(page.locator('input[autocomplete="postal-code"]')).toHaveValue('45459');
});

test('sign out requires confirmation and cancel preserves the session',async({page})=>{
 await fixture(page);let logouts=0;
 await page.route('**/api/logout',async route=>{logouts++;await route.fulfill({json:{}});});
 await page.getByRole('button',{name:'Sign out',exact:true}).first().click();
 const dialog=page.getByRole('dialog');
 await expect(dialog.getByRole('heading',{name:'Log out?',exact:true})).toBeVisible();
 expect(logouts).toBe(0);
 await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(dialog).toHaveCount(0);expect(logouts).toBe(0);
 await page.getByRole('button',{name:'Sign out',exact:true}).first().click();
 await page.getByRole('dialog').getByRole('button',{name:'Log out',exact:true}).click();
 await expect.poll(()=>logouts).toBe(1);
});

for(const native of [false,true]) test(`profile account deletion requires confirmation and verification (${native?'iPhone':'desktop'})`,async({page})=>{
 await page.setViewportSize({width:native?390:1440,height:900});
 if(native)await page.context().addInitScript(()=>Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 MySelfPayiOS/1.0'}));
 await fixture(page);let issued=0,attempts=0;
 await page.route('**/api/account/forget',async route=>{
  const data=route.request().postDataJSON();
  if(!data.code){issued++;return route.fulfill({json:{verification_id:'synthetic-delete',expires_in:600}});}
  attempts++;
  if(data.code!=='739184')return route.fulfill({status:400,json:{error:'Incorrect verification code.'}});
  await route.fulfill({json:{deleted:true}});
 });
 await page.getByRole('switch',{name:'Near me',exact:true}).click();
 await page.getByRole('button',{name:'Edit saved ZIP code',exact:true}).click();
 await page.getByRole('button',{name:'Delete my account',exact:true}).click();
 const section=page.locator('.profile-delete-account');
 await section.getByRole('button',{name:'Cancel',exact:true}).click();expect(issued).toBe(0);expect(attempts).toBe(0);
 await page.getByRole('button',{name:'Delete my account',exact:true}).click();
 await section.getByRole('button',{name:'Send verification code',exact:true}).click();
 await expect.poll(()=>issued).toBe(1);
 await page.locator('#deleteAccountCode').fill('000000');
 await section.getByRole('button',{name:'Permanently delete account',exact:true}).click();
 await expect(section.getByRole('alert')).toBeVisible();
 await page.locator('#deleteAccountCode').fill('739184');
 await section.getByRole('button',{name:'Permanently delete account',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'Your account has been deleted.'})).toBeVisible();
 expect(attempts).toBe(2);
});

test('guest sign out exits directly without a confirmation popup',async({page})=>{
 await fixture(page,{guest:true});let logouts=0;
 await page.route('**/api/logout',async route=>{logouts++;await route.fulfill({json:{}});});
 await page.getByRole('button',{name:'Sign out of guest session',exact:true}).click();
 await expect.poll(()=>logouts).toBe(1);
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.locator('#welcomeBegin')).toBeVisible();
});

test('center name lookup searches nationally despite a selected state',async({page})=>{
 const {searches}=await fixture(page);
 expect(searches.at(-1).location).toBe('Ohio');
 await page.locator('#centerNameSearch').fill('Synthetic Nearby');
 await page.locator('#centerNameSearchForm button[type=submit]').click();
 await expect.poll(()=>searches.at(-1).location).toBe('National');
 await expect(page.locator('#centerNameSearch')).toHaveValue('Synthetic Nearby');
 await expect(page.locator('.facility-results-summary h2')).toHaveText('1 facility');
 await expect(page.locator('.facility-result-card')).toHaveCount(1);
});
