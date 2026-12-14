import {afterEach,expect,it,vi} from 'vitest';
import {lookupZipState} from '../src/center-location-editor.jsx';
afterEach(()=>vi.unstubAllGlobals());
it('uses GET with no request body for ZIP state lookup',async()=>{
 const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({zip_code:'44122',state:'OH'}),{status:200}));
 vi.stubGlobal('fetch',fetch);
 await expect(lookupZipState('44122')).resolves.toEqual({zip_code:'44122',state:'OH'});
 const [url,options]=fetch.mock.calls[0];
 expect(url).toBe('/api/zip-state?zip=44122');
 expect(options.method).toBe('GET');
 expect(options.body).toBeUndefined();
});
it('preserves a leading-zero ZIP in the GET URL',async()=>{
 const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({zip_code:'01002',state:'MA'}),{status:200}));
 vi.stubGlobal('fetch',fetch);
 await lookupZipState('01002');
 expect(fetch.mock.calls[0][0]).toBe('/api/zip-state?zip=01002');
});
