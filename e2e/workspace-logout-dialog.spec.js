import {test,expect} from '@playwright/test';
for(const width of [1366,390])test(`workspace logout popup cancellation and retry at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.addInitScript(()=>sessionStorage.setItem('pro-center','1'));
 let attempts=0,loggedOut=false;
 page.on('dialog',()=>{throw Error('Browser confirmation must not appear')});
 await page.route('**/api/**',async route=>{
  const path=new URL(route.request().url()).pathname;let json={};
  if(path.endsWith('/me'))return route.fulfill({status:401,json:{}});
  if(path.endsWith('/catalog'))json={entries:[],offers:[],locations:[],metadata_only:true};
  if(path.endsWith('/directory-summary'))json={listing_count:0};
  if(path.endsWith('/session'))json={user:loggedOut?null:{name:'Reviewer',is_admin:false},centers:loggedOut?[]:[{id:1,name:'Pawar Imaging Center',role:'owner',timezone:'America/New_York'}],csrf_token:'a'.repeat(32),center_verified:!loggedOut};
  if(path.endsWith('/overview'))json={pending:0,confirmed:0,total:0,upcoming:0};
  if(path.endsWith('/audit'))json={count:0,results:[]};
  if(path.endsWith('/logout')){
   attempts++;
   if(attempts===1)return route.fulfill({status:503,json:{error:'Please retry logout.'}});
   loggedOut=true;
  }
  await route.fulfill({json});
 });
 await page.goto('/#center-pro/overview');
 const trigger=page.locator('.site-header').getByRole('button',{name:'Sign out',exact:true});
 const dialog=page.getByRole('dialog',{name:'Log out?',exact:true});
 await trigger.click();await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('button',{name:'Cancel',exact:true})).toBeFocused();
 await dialog.getByRole('button',{name:'Cancel',exact:true}).click();await expect(dialog).not.toBeVisible();expect(attempts).toBe(0);
 await trigger.click();await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();expect(attempts).toBe(0);
 await trigger.click();await dialog.getByRole('button',{name:'Log out',exact:true}).click();await expect(dialog.getByRole('alert')).toContainText('Please retry logout.');
 await page.screenshot({path:`C:/Users/gites/Documents/Codex/logout-dialog-${width}.png`});
 await dialog.getByRole('button',{name:'Log out',exact:true}).click();await expect(dialog).not.toBeVisible();expect(attempts).toBe(2);
});
