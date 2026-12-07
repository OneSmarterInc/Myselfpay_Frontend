import {test,expect} from '@playwright/test';

for(const [zip,width] of [['44122',1440],['45945',390]]) {
 test(`ZIP ${zip} shows surrounding ZIP cards instead of an unknown-location prompt`,async({page})=>{
  await page.setViewportSize({width,height:1000});
  const target=Number(zip);
  const entries=[-2,2,-1,1].map(delta=>{
   const code=String(target+delta).padStart(5,'0');
   const price='MRI starts at $300'+(delta===-2?'\nCT starts at $200\nX-ray starts at $100':'');
   return {name:'Center '+code,booking_id:'center-'+code,states:'OH',area:'Ohio',zip_codes:code,mri:'MRI starts at $300',ct:'',other:'',locations:[],main_data_values:{center_zip:code,center_price:price}};
  });
  await page.route('**/api/**',async route=>{
   const path=new URL(route.request().url()).pathname;let json={};
   if(path.endsWith('/me'))json={member:{id:1,tenant:'member',name:'Synthetic User',booking_eligible:true},csrf:'synthetic'};
   else if(path.endsWith('/catalog'))json={entries:[],offers:[],locations:[],entry_count:4,metadata_only:true};
   else if(path.endsWith('/directory-summary'))json={listing_count:4};
   else if(path.endsWith('/notifications'))json={notifications:[]};
   else if(path.endsWith('/search'))json={search:route.request().postDataJSON(),offers:[],programs:[],program_entries:[],nearby_unpriced:entries,location_suggestions:[],resolved_location:{kind:'zip-neighbor',zip,state:null}};
   await route.fulfill({json});
  });
  await page.goto('/#search');await page.locator('#location').fill(zip);
  await page.getByRole('button',{name:'Find options',exact:true}).click();
  await expect(page.getByRole('heading',{name:'4 facilities',exact:true})).toBeVisible();
  await expect(page.getByText('No matching centers in ZIP '+zip,{exact:true})).toBeVisible();
  await expect(page.getByText('Showing centers from surrounding ZIP codes, ordered by ZIP number.',{exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Enter a city and state or ZIP code',exact:true})).toHaveCount(0);
  await expect(page.locator('article.card h3')).toHaveText([1,-1,2,-2].map(delta=>'Center '+String(target+delta).padStart(5,'0')));
  await page.screenshot({path:`C:/Users/gites/Documents/Codex/zip-fallback-${width}.png`});
 });
}
