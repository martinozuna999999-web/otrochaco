import {getPublishedIndex} from './published-index.mjs?v=1';
// Share public banner requests for a short period, with a published snapshot as fallback.
let snapshot=null,updatedAt=0,inflight=null;
export function getPublicBanners(){
 if(snapshot&&Date.now()-updatedAt<30000)return Promise.resolve(snapshot);
 if(inflight)return inflight;
 inflight=fetch('/api/banners',{signal:AbortSignal.timeout(8000)})
  .then(async r=>{if(!r.ok)throw Error('Banners unavailable');const d=await r.json();if(!d.ok||!Array.isArray(d.data))throw Error('Invalid banners');snapshot=d.data;updatedAt=Date.now();return snapshot;})
  .catch(async()=>snapshot||(await getPublishedIndex())?.banners||[])
  .finally(()=>{inflight=null;});
 return inflight;
}
