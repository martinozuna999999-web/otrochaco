// Share one request and one short-lived public snapshot across the header and reading views.
let snapshot=null,inflight=null,updatedAt=0;
export function getPublishedIndex(){
 if(snapshot&&Date.now()-updatedAt<60000)return Promise.resolve(snapshot);
 if(inflight)return inflight;
 inflight=fetch('/data/list.json',{cache:'default',signal:AbortSignal.timeout(8000)})
  .then(async response=>{if(!response.ok)throw Error('Published index unavailable');const data=await response.json();if(!Array.isArray(data.articles))throw Error('Invalid published index');snapshot=data;updatedAt=Date.now();return data;})
  .catch(()=>snapshot)
  .finally(()=>{inflight=null;});
 return inflight;
}
