/* QA-only pilot: use existing hireBuilder(slot) with no coordinate.
 * Never loaded by production manifest. No authoritative economy migration. */
(function(){
 'use strict';
 if(!window.DUCK_ISLAND_CONNECTED_STAGE)throw Error('Builder-only experiment requires isolated staging');
 const oldStart=startPlacing,oldConfirm=confirmPlace,oldPlace=placeBuilding;
 const oldHire=hireBuilder;
 B.workshop.retired=true;
 function buy(){if(screen!=='home')return;const slot=D.builders+1,price=BUILDER_PRICES[slot];
  if(!price){toast(duckText('ช่างเป็ด')+' 7/7');return;}
  closeSheet();
  duckConfirm(duckText('จ้างช่างเป็ดคนที่ ')+slot,price,function(){oldHire(slot);});
 }
 showHireBuilder=buy;
 startPlacing=function(k){if(k==='workshop'){buy();return;}return oldStart.apply(this,arguments);};
 confirmPlace=function(){if(placing&&placing.k==='workshop'){cancelPlace();buy();return;}return oldConfirm.apply(this,arguments);};
 placeBuilding=function(k){if(k==='workshop'){buy();return false;}return oldPlace.apply(this,arguments);};
 const pill=document.querySelector('.builder-pill');if(pill)pill.onclick=buy;
 // A completed legacy building, once credited, can be removed from the layout
 // only after its full record has been safely archived. Defer all unfinished jobs.
 // Operates on a detached copy; returns no balance grants and changes no other records.
 function plan(d){
  if(!d||!Array.isArray(d.buildings)||!Number.isInteger(d.builders)||d.builders<2||d.builders>7)throw Error('Invalid builder state');
  const out=JSON.parse(JSON.stringify(d)),archive=out.retiredBuilderBarns||(out.retiredBuilderBarns={v:1,items:[]});
  if(archive.v!==1||!Array.isArray(archive.items))throw Error('Unknown retirement archive');
  const ids=new Set(archive.items.map(b=>b.id));
  if(ids.size!==archive.items.length)throw Error('Duplicate archived barn ID');
  const keep=[],removed=[],waiting=[];
  for(const b of out.buildings){
   if(b.k!=='workshop'){keep.push(b);continue;}
   // Preserve ongoing construction/upgrade and any uncredited legacy record.
   // Old migrateSave/creditExistingBarn must resolve it first.
   if(b.up||!(b.lv>0)||!b.workerCredited){keep.push(b);waiting.push(b.id);continue;}
   // Conflicting identity is not silently discarded.
   if(ids.has(b.id))throw Error('Live/archived building identity collision');
   archive.items.push(b);ids.add(b.id);removed.push(b.id);
  }
  out.buildings=keep;return {save:out,removed,waiting};
 }
 function stageCommit(){
  if(screen!=='home')throw Error('Retirement allowed only at isolated home');
  const oldBuildings=D.buildings,oldArchive=D.retiredBuilderBarns,p=plan(D);
  if(!p.removed.length)return {removed:p.removed,waiting:p.waiting};
  D.buildings=p.save.buildings;D.retiredBuilderBarns=p.save.retiredBuilderBarns;
  if(!writeSave()){D.buildings=oldBuildings;if(oldArchive===undefined)delete D.retiredBuilderBarns;else D.retiredBuilderBarns=oldArchive;throw Error('Save failed: rollback');}
  // Local cache invalidation only; no production API/sync.
  homeTiles=null;homeWallIndex=null;dirty=true;selectBuilding(null);hud();
  return {removed:p.removed,waiting:p.waiting};
 }
 window.BuilderHireLab={plan,stageCommit};
})();
