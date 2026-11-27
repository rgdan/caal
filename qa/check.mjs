import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { context } from 'esbuild';

const server=await context({});
const {port}=await server.serve({host:'127.0.0.1',port:0,servedir:'dist'});
const baseURL=`http://127.0.0.1:${port}/`;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={buildHash:createHash('sha256').update(await readFile('dist/index.html')).update(await readFile('dist/app.js')).digest('hex'),viewports:[],checks:[],limits:['Proportions estimated from photographic references; no measured plans supplied.','Sampled presence and framing checks do not certify continuous collision freedom.','Browser uses software rendering; real phone hardware performance unverified.']};
try {
  for(const [name,width,height] of [['desktop',1440,1000],['phone',390,844]]) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>requests.push(r.url()));
    await page.goto(baseURL);
    await page.waitForFunction(()=>window.__dioramaReady===true);
    await page.evaluate(()=>window.__diorama.freeze(0));
    const metrics=await page.evaluate(()=>{
      const d=window.__diorama, zz=z=>z<4?4+(z-4)*1.2:z;
      function coverage(){return d.required.every(id=>{const a=d.assemblies[id];let meshes=0;a.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position.count>0)meshes++;});return a.visible&&meshes>0;});}
      const complete=coverage();d.assemblies.tower.visible=false;const injectedMissingTowerDetected=!coverage();d.assemblies.tower.visible=true;
      function orientation(){
        d.root.updateMatrixWorld(true);
        const box=id=>new d.THREE.Box3().setFromObject(d.assemblies[id]);
        const signBox=new d.THREE.Box3().setFromObject(d.landmarks.sign),blueBox=new d.THREE.Box3().setFromObject(d.landmarks.towerBlue);
        return signBox.min.z>4&&signBox.max.x>0&&blueBox.min.z>5&&blueBox.max.x<2.0&&
          box('right').min.x>4.7&&box('right').min.z< -6&&box('right').max.z>3&&
          box('service').max.x< -5&&!d.assemblies.generator&&box('rear').min.z< -8&&!d.assemblies.annex;
      }
      const elevationsCorrect=orientation();const signZ=d.landmarks.sign.position.z;
      d.landmarks.sign.position.z=-10;const injectedWrongFacadeDetected=!orientation();d.landmarks.sign.position.z=signZ;d.root.updateMatrixWorld(true);
      function frontage(){
        d.root.updateMatrixWorld(true);
        const bounds=id=>new d.THREE.Box3().setFromObject(d.landmarks[id]);
        const left=bounds('leftBlock'),entry=bounds('entryBackWall'),chimney=bounds('chimneyBody'),sign=bounds('signWall');
        return Math.abs(left.max.z-chimney.max.z)<.05&&left.max.z-entry.max.z>1.2&&
          chimney.max.z-sign.max.z>1.2&&Math.abs(entry.max.z-sign.max.z)<.02&&
          Math.abs(left.max.x-entry.min.x)<.02&&Math.abs(entry.max.x-chimney.min.x)<.02&&Math.abs(chimney.max.x-sign.min.x)<.02;
      }
      const leftWidth=new d.THREE.Box3().setFromObject(d.landmarks.leftBlock);
      if(leftWidth.max.x-leftWidth.min.x<4.1||d.landmarks.frontDoorGlass.length!==2)throw new Error('Widened left front and glass double entrance');
      for(const x of [-1.48,-.72]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,1.6,7),new d.THREE.Vector3(0,0,-1)).intersectObject(d.root,true)[0];
        if(!d.landmarks.frontDoorGlass.includes(hit?.object))throw new Error('Double entrance glass obscured');
      }
      const frontageCorrect=frontage(),leftZ=d.landmarks.leftBlock.position.z;
      d.landmarks.leftBlock.position.z-=1.9;const injectedFlattenedFrontDetected=!frontage();d.landmarks.leftBlock.position.z=leftZ;d.root.updateMatrixWorld(true);
      function entryIsClear(){
        const ray=new d.THREE.Raycaster(new d.THREE.Vector3(-1.1,1.5,7),new d.THREE.Vector3(0,0,-1));
        const hit=ray.intersectObject(d.root,true)[0];
        for(let o=hit?.object;o;o=o.parent)if(o===d.landmarks.frontDoor)return true;
        return false;
      }
      const entranceClear=entryIsClear();
      const blocker=new d.THREE.Mesh(new d.THREE.BoxGeometry(1.7,2.8,.2),new d.THREE.MeshBasicMaterial());blocker.position.set(-1.1,1.7,5.2);d.root.add(blocker);d.root.updateMatrixWorld(true);
      const injectedBlockedEntryDetected=!entryIsClear();blocker.removeFromParent();blocker.geometry.dispose();blocker.material.dispose();
      function frontDetails(){
        d.root.updateMatrixWorld(true);
        const bounds=o=>new d.THREE.Box3().setFromObject(o),l=d.landmarks;
        const roof=bounds(l.mainRoof),projecting=bounds(l.rightStairBlock),tec=bounds(l.sign),divider=bounds(l.signDivider),words=l.signWords.map(bounds);
        return roof.max.z>4.6&&roof.max.z<4.85&&roof.min.x< -6.4&&roof.max.x>8.1&&projecting.max.x>roof.max.x&&
          divider.min.x-tec.max.x>.12&&words.every(w=>w.min.x-divider.max.x>.12)&&
          divider.max.y>tec.max.y+.1&&divider.min.y<tec.min.y-.03&&words.every(w=>w.max.x<7.3)&&
          l.frontWindows.length===2&&l.frontWindows.every(w=>w.sash.rotation.x<-.2&&bounds(w.sash).max.z-w.group.position.z>.24);
      }
      const frontDetailsCorrect=frontDetails();
      const roofZ=d.landmarks.mainRoof.position.z;d.landmarks.mainRoof.position.z-=2.7;const injectedShortRoofDetected=!frontDetails();d.landmarks.mainRoof.position.z=roofZ;
      const sash=d.landmarks.frontWindows[0].sash,sashAngle=sash.rotation.x;sash.rotation.x=0;const injectedClosedWindowDetected=!frontDetails();sash.rotation.x=sashAngle;
      const dividerX=d.landmarks.signDivider.position.x;d.landmarks.signDivider.position.x-=.18;const injectedDividerOverlapDetected=!frontDetails();d.landmarks.signDivider.position.x=dividerX;d.root.updateMatrixWorld(true);
      function leftDetails(){
        d.root.updateMatrixWorld(true);const l=d.landmarks,bounds=o=>new d.THREE.Box3().setFromObject(o);
        const rear=bounds(l.leftRearWing),pier=bounds(l.leftWindowPier),near=bounds(l.leftFrontPier);
        const ray=new d.THREE.Raycaster(new d.THREE.Vector3(-8,1.6,zz(3.25)),new d.THREE.Vector3(1,0,0));
        const first=ray.intersectObject(d.root,true)[0];
        const gapOpen=[-1.45,-.32].every(z=>[1.5,2.7,3.7].every(y=>{
          const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-8,y,zz(z)),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
          return hit&&Math.abs(hit.point.x+6.11)<.03;
        }));
        return gapOpen&&rear.min.x< -5.9&&pier.min.x< -7.1&&pier.max.x-pier.min.x>1.3&&pier.max.z-pier.min.z>1.75&&near.max.z-near.min.z>2.5&&
          rear.max.z-rear.min.z>2.8&&rear.max.z<pier.min.z&&near.max.y>3.9&&
          first?.object===l.leftDoorGlass&&l.leftDoorGlass.material.color.getHex()===0x52737b&&
          l.leftUpperWindows.length===5&&l.leftLowerWindows.length===4&&l.leftRearWindows.length===2&&
          l.leftSunshades.length===5&&l.leftSunshades.every(s=>Math.abs(s.rotation.z)<.01&&bounds(s).max.y-bounds(s).min.y<.4);
      }
      const leftDetailsCorrect=leftDetails();
      const leftCenters=d.landmarks.leftUpperWindows.map(o=>new d.THREE.Box3().setFromObject(o).getCenter(new d.THREE.Vector3()).z);
      if(Math.abs(leftCenters[2]-leftCenters[1]-2.58)>.03||Math.abs(leftCenters[3]-leftCenters[2]-2.58)>.03)throw new Error('Upper window spacing must expand proportionally');
      const groundLength=new d.THREE.Box3().setFromObject(d.landmarks.groundFloor).getSize(new d.THREE.Vector3()).z;
      if(Math.abs(groundLength-13.68)>.03)throw new Error('Building length must increase by 20 percent');
      const shadeStart=Math.min(...d.landmarks.leftSunshades.map(o=>new d.THREE.Box3().setFromObject(o).min.z));
      if(shadeStart-new d.THREE.Box3().setFromObject(d.landmarks.leftRearWing).max.z<.1)throw new Error('Metal sunshade must clear the extruded pillar');
      const shades=d.landmarks.leftSunshades.map(o=>new d.THREE.Box3().setFromObject(o));
      if(shades.some(b=>b.max.x-b.min.x<1.7))throw new Error('Metal overhangs must extend outward to the marked depth');
      if(shades[4].min.z-shades[3].max.z<.3)throw new Error('Front sunshade must be separate from the four-panel run');
      const entranceLights=d.landmarks.entranceLights;
      if(entranceLights.length!==2||entranceLights.some(l=>Math.abs(l.getWorldPosition(new d.THREE.Vector3()).y-3.3)>.01)||entranceLights[0].getWorldDirection(new d.THREE.Vector3()).dot(entranceLights[1].getWorldDirection(new d.THREE.Vector3()))>-.99)throw new Error('Entrance lights must face each other at the raised height');
      const upperSills=[...d.landmarks.leftUpperWindows,...d.landmarks.leftRearWindows].map(o=>new d.THREE.Box3().setFromObject(o).min.y);
      if(upperSills.some(y=>Math.abs(y-4.385)>.025))throw new Error('Service-side upper windows must share the lowered sill line');
      const frontPipe=new d.THREE.Raycaster(new d.THREE.Vector3(-5.89,6,7),new d.THREE.Vector3(0,0,-1)).intersectObject(d.root,true)[0];
      if(frontPipe?.object.material.color.getHex()!==0xe9e9df||frontPipe.point.z<5.35)throw new Error('Service pipes must wrap onto the front face near its corner');
      for(const z of [-4.5,-2.5,0,1.8,2.65,3.3,3.6,4.5]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-8,7.6,zz(z)),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.x+6.11)>.015)throw new Error('Left upper wall and front blank corner must form one flush plane');
      }
      const cornerHits=[1.5,4].map(y=>new d.THREE.Raycaster(new d.THREE.Vector3(-8,y,zz(3.8)),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0]?.point.x);
      if(Math.abs(cornerHits[0]+6.1)>.03||Math.abs(cornerHits[1]+6.1)>.03)throw new Error('Door wall and upper corner must be flush');
      for(const y of [3.3,3.66,4.2,8.6,9.2]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-8,y,zz(-6.4)),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.x+6.85)>.03)throw new Error('Extruded rear side pillar must be continuous through both floors');
      }
      const roofHeights=[-4,0,6].map(x=>new d.THREE.Raycaster(new d.THREE.Vector3(x,15,0),new d.THREE.Vector3(0,-1,0)).intersectObject(d.root,true)[0]?.point.y);
      if(roofHeights.some(y=>!Number.isFinite(y))||Math.max(...roofHeights)-Math.min(...roofHeights)>.08)throw new Error('Main roof must be one continuous plane');
      const restoredFill=new d.THREE.Mesh(new d.THREE.BoxGeometry(1.04,3.3,1.25),new d.THREE.MeshBasicMaterial());
      restoredFill.position.set(-6.63,1.95,zz(-.95));d.root.add(restoredFill);d.root.updateMatrixWorld(true);
      const injectedFlatLeftDetected=!leftDetails();restoredFill.removeFromParent();restoredFill.geometry.dispose();restoredFill.material.dispose();
      for(const [x,y,z] of [[-6.11,3.425,-.90]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x-1,y,zz(z)),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
        if(hit?.object.material.color.getHex()!==0xe1d6a8)throw new Error('Left lights must align above their wall sections');
      }
      const elevationLights=d.landmarks.rightElevationLights;
      if(elevationLights.length!==6)throw new Error('Window elevation requires the six marked lights');
      for(const lamp of elevationLights) {
        const normal=new d.THREE.Vector3(0,0,1).transformDirection(lamp.matrixWorld),origin=lamp.getWorldPosition(new d.THREE.Vector3()).addScaledVector(normal,.8);
        origin.y-=.07;
        const hit=new d.THREE.Raycaster(origin,normal.negate()).intersectObject(d.root,true)[0];
        if(hit?.object.material.color.getHex()!==0xe1d6a8)throw new Error('Marked lights must face outward and remain visible on their wall faces');
      }
      const row=elevationLights.slice(1,4).map(l=>l.getWorldPosition(new d.THREE.Vector3()));
      if(!row.every(p=>Math.abs(p.x-6.525)<.01&&Math.abs(p.y-3.35)<.01)||row[0].z>=zz(1)||row[0].z<=zz(-.85)||row[1].z>=zz(-2.75)||row[1].z<=zz(-4.65)||row[2].z>=zz(-6.9)||row[2].z<=zz(-7.5))throw new Error('Three lower-wall lights must sit between the marked windows and at the rear end');
      for(const z of [1.1,-.9,-3,-5.1,-6.8]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(8,3.325,zz(z)),new d.THREE.Vector3(-1,0,0)).intersectObject(d.root,true)[0];
        if(hit?.object.material.color.getHex()!==0xc7c6bc)throw new Error('Old five-light row must be removed');
      }
      for(const [point,direction] of [[[1,3.28,-11.2],[-1,0,0]],[[-5,3.595,-10.9],[1,0,0]],[[-5.64,3.125,-9],[0,0,1]]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(point[0],point[1],zz(point[2])),new d.THREE.Vector3(...direction)).intersectObject(d.root,true)[0];
        if(hit?.object.material.color.getHex()!==0xe1d6a8)throw new Error('Rear and maintenance lights must occupy the marked walls with clearance above the doors');
      }
      const riseRay=new d.THREE.Raycaster(new d.THREE.Vector3(-6.2,15,zz(-6.4)),new d.THREE.Vector3(0,-1,0));
      const roofTop=riseRay.intersectObject(d.landmarks.mainRoof,true)[0],pillarTop=riseRay.intersectObject(d.landmarks.leftRearRise,true)[0];
      if(!roofTop||!pillarTop||Math.abs(roofTop.point.y-pillarTop.point.y-.237)>.03)throw new Error('Extended left pillar must meet roof underside');
      const shade=d.landmarks.leftSunshades[0],shadeTilt=shade.rotation.z;shade.rotation.z=.3;const injectedSlopingShadeDetected=!leftDetails();shade.rotation.z=shadeTilt;d.root.updateMatrixWorld(true);
      const planBounds=Object.fromEntries(['groundFloor','leftBlock','entryBackWall','chimneyBody','signWall','rightStairBlock'].map(id=>{const b=new d.THREE.Box3().setFromObject(d.landmarks[id]);return [id,{min:b.min.toArray(),max:b.max.toArray()}];}));
      let siteMeshes=0;d.assemblies.landscape.traverse(o=>{if(o.isMesh)siteMeshes++;});
      const plainBaseOnly=siteMeshes===1&&new d.THREE.Box3().setFromObject(d.assemblies.landscape).max.y<.31;
      for(const x of [6.75,6.95,7.2])for(const y of [.45,2,3.7]) {
        const ray=new d.THREE.Raycaster(new d.THREE.Vector3(x,y,zz(0)),new d.THREE.Vector3(0,0,1));
        const hit=ray.intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.z-zz(1.0))>.04)throw new Error('Open gap between right stairwell and lower window wall');
      }
      const boxOf=o=>new d.THREE.Box3().setFromObject(o);
      const rearBay=boxOf(d.landmarks.rearUpperBay),rearPier=boxOf(d.landmarks.rearLowerPier),rearTall=boxOf(d.landmarks.rearTallBlock),ground=boxOf(d.landmarks.groundFloor);
      if(d.landmarks.rearRoofACs.length!==7)throw new Error('Rear rooftops require all seven marked AC units');
      for(const [index,unit] of d.landmarks.rearRoofACs.entries()) {
        const facing=new d.THREE.Vector3(0,0,1).transformDirection(unit.matrixWorld),position=unit.getWorldPosition(new d.THREE.Vector3()),roof=index<3?rearBay:rearTall;
        if(index<5?facing.z>-.99:facing.x<.99)throw new Error('Rooftop AC units 1–5 must face forward and 6–7 must face left in the rear view');
        if(position.x<roof.min.x||position.x>roof.max.x||position.z<roof.min.z||position.z>roof.max.z||position.y<roof.max.y+.4||position.y>roof.max.y+.5)throw new Error('AC units must sit on their marked office or taller-block rooftops');
      }
      const chimney=boxOf(d.landmarks.chimneyBody);
      if(chimney.max.x-chimney.min.x<2.15||chimney.max.x-chimney.min.x>2.17||Math.abs(chimney.max.x-1.95)>.01||Math.abs(rearPier.max.x-rearPier.min.x-2.5)>.03||Math.abs(rearBay.max.x-rearBay.min.x-4.5)>.03)throw new Error('Chimney and rear offices must widen toward the service side while the opposite edges stay fixed');
      for(const glass of d.landmarks.frontDoorGlass) {
        const bounds=boxOf(glass);
        if(Math.abs(bounds.max.x-bounds.min.x-.69)>.01)throw new Error('Widening the structure must preserve door panel sizes');
      }
      const rearDoorPoint=d.landmarks.rearDoor.getWorldPosition(new d.THREE.Vector3()).toArray();
      const rearRay=new d.THREE.Raycaster(new d.THREE.Vector3(2.63,1.55,zz(-12)),new d.THREE.Vector3(0,0,1));
      const rearHit=rearRay.intersectObject(d.root,true)[0];
      let doorHit=false;for(let o=rearHit?.object;o;o=o.parent)if(o===d.landmarks.rearDoor)doorHit=true;
      if(!doorHit||ground.max.x-rearDoorPoint[0]-.51<3.0)throw new Error('Rear door requires the long blank wall from the right corner');
      for(const [x,z] of [[5,-7.6],[3.7,-7.6],[1.5,-10.1],[-.9,-12.5],[-3.5,-12.5],[-4.2,-12.5]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,1.2,zz(-14)),new d.THREE.Vector3(0,0,1)).intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.z-zz(z))>.15)throw new Error('Rear footprint differs from traced stepped plan');
      }
      const rearPlan=[[ground.max.x,-6.8],[ground.max.x,ground.min.z],[rearPier.max.x,ground.min.z],[rearPier.max.x,rearPier.min.z],[rearPier.min.x,rearPier.min.z],[rearTall.max.x,rearTall.min.z],[rearTall.min.x,rearTall.min.z],[rearTall.min.x,ground.min.z],[ground.min.x,ground.min.z],[ground.min.x,-6.8]];
      if(Math.abs(rearTall.min.x+4.3)>.03||Math.abs(rearTall.max.y-7.655)>.03||Math.abs(rearTall.min.y-.305)>.03||Math.abs(rearBay.min.y-3.65)>.03||Math.abs(rearBay.max.y-7.3)>.03||Math.abs(rearTall.min.z-zz(-12.5))>.03||Math.abs(rearTall.max.z-ground.min.z)>.03||Math.abs(rearBay.min.z-zz(-9.5))>.03||Math.abs(rearPier.min.z-zz(-10.1))>.03||d.landmarks.rearStep||Math.abs(rearPier.max.x-2.1)>.03||Math.abs(rearTall.max.x-rearPier.min.x)>.03)throw new Error('Rear blocks must shorten from the top while retaining their lower edges and extended stepped footprint');
      const upperWindows=d.landmarks.rearUpperWindows.map(boxOf).sort((a,b)=>a.min.x-b.min.x),lowerWindow=boxOf(d.landmarks.rearLowerWindow);
      if(Math.abs((upperWindows[0].min.x-rearBay.min.x)-(rearBay.max.x-upperWindows[1].max.x))>.01||Math.abs((lowerWindow.min.x-rearPier.min.x)-(rearPier.max.x-lowerWindow.max.x))>.01)throw new Error('Office windows must have balanced side margins within their wall faces');
      for(const [window,face] of [[upperWindows[0],rearBay],[upperWindows[1],rearBay],[lowerWindow,rearPier]]) {
        if(Math.abs((window.min.y-face.min.y)-(face.max.y-window.max.y))>.01)throw new Error('Office windows must have equal margins above and below their frames');
        if(Math.abs(window.max.x-window.min.x-.85)>.01||Math.abs(window.max.y-window.min.y-2.32)>.01)throw new Error('All three office windows must have identical frame and sill dimensions');
      }
      const balconySlab=boxOf(d.landmarks.rearBalconySlab);
      if(Math.abs(balconySlab.max.y-3.75)>.02||Math.abs(balconySlab.max.x-rearTall.min.x)>.03||Math.abs(balconySlab.max.z-ground.min.z)>.03||Math.abs(balconySlab.max.z-balconySlab.min.z-1.86)>.03)throw new Error('Rear balcony must be enlarged to 1.55 metres and meet both walls');
      if(d.landmarks.balconyDoor||d.landmarks.maintenanceDoors.length!==4||d.landmarks.rearServiceWindows.length!==2)throw new Error('Maintenance corner requires paired louvers, adjoining blue side doors and two side windows');
      for(const y of [1.58,5.02]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-5.35,y,zz(-10)),new d.THREE.Vector3(0,0,1)).intersectObject(d.root,true)[0];
        let doorVisible=false;for(let o=hit?.object;o;o=o.parent)if(d.landmarks.maintenanceDoors.includes(o))doorVisible=true;
        if(!doorVisible||hit.object.material.color.getHexString()!=='e9e9df')throw new Error('Paired white maintenance louvers must face onto balcony and ground landing');
      }
      for(const index of [1,3]) {
        const sideDoor=d.landmarks.maintenanceDoors[index],bounds=boxOf(sideDoor),center=sideDoor.getWorldPosition(new d.THREE.Vector3());
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-5,center.y,center.z),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
        let doorVisible=false;for(let o=hit?.object;o;o=o.parent)if(o===sideDoor)doorVisible=true;
        if(!doorVisible||hit.object.material.color.getHexString()!=='34465b'||Math.abs(center.x-(rearTall.min.x-.025))>.005||Math.abs(bounds.max.z-(zz(-8.27)+(index===1?.61:.51)))>.01||Math.abs(bounds.max.z-bounds.min.z-(index===1?1.22:1.02))>.01)throw new Error('Single blue side doors must sit flush against projecting block and adjoin louvered wall');
        if(sideDoor.children.some(o=>o.material.color.getHexString()==='d5d0bb')!==(index===1))throw new Error('Only the ground-level side door needs a step');
      }
      for(const y of [1.96,6.12]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-5,y,zz(-11.6)),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
        let windowVisible=false;for(let o=hit?.object;o;o=o.parent)if(d.landmarks.rearServiceWindows.includes(o))windowVisible=true;
        if(!windowVisible||hit.object.material.color.getHexString()!=='344b53')throw new Error('Rear tall windows need exposed dark recessed panes on the projecting block side');
      }
      const sideWindows=d.landmarks.rearServiceWindows.map(boxOf).sort((a,b)=>a.min.y-b.min.y),sideWindowGap=sideWindows[1].min.y-sideWindows[0].max.y;
      if(sideWindowGap<.25||sideWindowGap>.5||sideWindows.some(b=>(b.max.y-b.min.y)/(b.max.z-b.min.z)<4.1)||rearTall.max.y-sideWindows[1].max.y<.6)throw new Error('Rear side windows must be tall and narrow, closely stacked, with clearance below the coping');
      const returnWindowHit=new d.THREE.Raycaster(new d.THREE.Vector3(-2.85,1.96,zz(-14)),new d.THREE.Vector3(0,0,1)).intersectObject(d.root,true)[0];
      if(returnWindowHit?.object!==d.landmarks.rearTallBlock)throw new Error('Window 1 must be removed from the rear return');
      const catwalk=boxOf(d.landmarks.rearCatwalk),catwalkFloor=boxOf(d.landmarks.rearCatwalkFloor),rearCap=boxOf(d.landmarks.rearTallCap);
      if(d.landmarks.rearCatwalkSlab||Math.abs(catwalkFloor.max.y-rearCap.max.y)>.01||Math.abs(catwalk.max.y-catwalkFloor.max.y-1.09)>.03||catwalkFloor.max.z-catwalkFloor.min.z<2.82||catwalkFloor.max.z-catwalkFloor.min.z>2.96)throw new Error('Open upper platform must stay level with shortened block coping and retain its tall railings');
      for(const [x,solid] of [[-4.925,false],[-5,true]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,9,zz(-9.895)),new d.THREE.Vector3(0,-1,0)).intersectObject(d.landmarks.rearCatwalkFloor,true)[0];
        if(Boolean(hit)!==solid)throw new Error('Upper platform needs visible grating bars and open gaps without a solid base plate');
      }
      if(boxOf(d.landmarks.rearServiceBeam).min.y<6.5||d.landmarks.rearBalcony.children.filter(o=>o.isMesh&&o.geometry.type==='CylinderGeometry').some(o=>o.material.color.getHexString()!=='b7c4c5'))throw new Error('Maintenance corner needs concrete beam above doors and gray balcony rails');
      const ledge=boxOf(d.landmarks.rearServiceBeam);
      if(Math.abs(ledge.max.y-ledge.min.y-.24)>.01||Math.abs(ledge.min.x-balconySlab.min.x)>.01||Math.abs(ledge.min.z-(balconySlab.min.z-.144))>.01||Math.abs(catwalkFloor.min.y-ledge.max.y-.05)>.01)throw new Error('Concrete rim must follow the balcony edge just below the upper platform');
      for(const [x,z,solid] of [[-4.7,-9.15,true],[-6.73,-8.5,true],[-5.8,-8.4,false]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,8,zz(z)),new d.THREE.Vector3(0,-1,0)).intersectObject(d.landmarks.rearServiceBeam,true)[0];
        if(Boolean(hit)!==solid)throw new Error('Concrete overhang must be an open L-shaped rim, with no slab across its middle');
      }
      const belowRimHit=new d.THREE.Raycaster(new d.THREE.Vector3(-8,6.7,zz(-7.5)),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
      if(!belowRimHit||Math.abs(belowRimHit.point.x+6.85)>.01)throw new Error('Unwanted hanging block remains below the concrete rim');
      const removedBarHit=new d.THREE.Raycaster(new d.THREE.Vector3(-6.53,8.52,zz(-9)),new d.THREE.Vector3(0,0,1)).intersectObject(d.root,true)[0];
      if(removedBarHit?.object!==d.landmarks.rearServiceWall)throw new Error('Unwanted vertical strip remains beside upper catwalk');
      for(const x of [-6.4,-5.8,-5.1,-4.45,-4.1,-1.5,6.8])for(const y of [9.7]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,y,zz(-10)),new d.THREE.Vector3(0,0,1)).intersectObject(d.root,true)[0];
        if(hit?.object!==d.landmarks.rearServiceWall||Math.abs(hit.point.z-zz(-7.7))>.005)throw new Error('Rear wall must be continuous up to the roof, without overlapping seams');
      }
      const roofHit=(x,z)=>new d.THREE.Raycaster(new d.THREE.Vector3(x,15,z),new d.THREE.Vector3(0,-1,0)).intersectObject(d.landmarks.mainRoof,true)[0];
      if(!roofHit(.8,zz(2.8))||roofHit(.8,zz(3.4)))throw new Error('Roof must meet the back of the tower without covering it');
      const frontRoofY=roofHit(4,4).point.y,rearRoofY=roofHit(4,zz(-7)).point.y;
      if(frontRoofY<8.8||frontRoofY>8.95||rearRoofY-frontRoofY<1.95)throw new Error('Steeper roof must raise rear while holding front eave height');
      for(const x of [-5.6,-4.35])if(!roofHit(x,(catwalkFloor.min.z+catwalkFloor.max.z)/2)||roofHit(x,(catwalkFloor.min.z+catwalkFloor.max.z)/2).point.y-catwalk.max.y<1)throw new Error('Upper catwalk must retain clearance under the shorter rear roof');
      if(!roofHit(4,4.6)||roofHit(4,4.95)||!roofHit(-3,4.6)||roofHit(-3,4.95))throw new Error('Roof must extend to the marked front edge');
      for(const [x,z] of [[-7.3,0],[8.3,0],[3,-9.4]]) {
        const top=roofHit(x,zz(z));
        if(!top)throw new Error('Missing enlarged side or rear roof overhang');
        const below=new d.THREE.Raycaster(new d.THREE.Vector3(x,top.point.y-.35,zz(z)),new d.THREE.Vector3(0,-1,0),0,.5);
        if(below.intersectObject(d.root,true).length)throw new Error('Overhang must remain clear below the slab, outside wall line');
      }
      if(rearDoorPoint[0]-.51-rearPier.max.x<0||rearDoorPoint[0]-.51-rearPier.max.x>.04)throw new Error('Rear door must abut adjoining block');
      if(rearTall.min.z>rearPier.min.z-.8||rearBay.max.x>4.65||Math.abs(rearBay.min.x-rearTall.max.x)>.03)throw new Error('Tall rear block projects farthest and upper bay touches its side after blank wall');
      for(const [x,z] of [[6,-7.6],[3,-9.5]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,5,zz(-12)),new d.THREE.Vector3(0,0,1)).intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.z-zz(z))>.12)throw new Error('Upper bay overhang must start after blank return');
      }
      const wallFillHit=new d.THREE.Raycaster(new d.THREE.Vector3(10,8.55,0),new d.THREE.Vector3(-1,0,0)).intersectObject(d.root,true)[0];
      if(!wallFillHit||Math.abs(wallFillHit.point.x-7.3)>.03)throw new Error('Wall must connect up to roof underside');
      const supportHit=new d.THREE.Raycaster(new d.THREE.Vector3(4,8.35,10),new d.THREE.Vector3(0,0,-1)).intersectObject(d.root,true)[0];
      if(!supportHit||supportHit.point.z>4.1)throw new Error('Unwanted support below projecting roof');
      let vertices=0,finite=true;d.root.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;vertices+=p.count;for(let i=0;i<p.array.length;i++)if(!Number.isFinite(p.array[i]))finite=false;}});
      const projected=[];d.root.updateMatrixWorld(true);
      d.root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)projected.push(new d.THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(d.camera).toArray());});
      return {rearPlan,rearDoorPoint,complete,injectedMissingTowerDetected,elevationsCorrect,injectedWrongFacadeDetected,frontageCorrect,injectedFlattenedFrontDetected,entranceClear,injectedBlockedEntryDetected,frontDetailsCorrect,injectedShortRoofDetected,injectedClosedWindowDetected,injectedDividerOverlapDetected,leftDetailsCorrect,injectedFlatLeftDetected,injectedSlopingShadeDetected,plainBaseOnly,planBounds,vertices,finite,maxProjectedX:Math.max(...projected.map(p=>Math.abs(p[0]))),maxProjectedY:Math.max(...projected.map(p=>Math.abs(p[1]))),calls:d.renderer.info.render.calls,triangles:d.renderer.info.render.triangles,overflow:document.documentElement.scrollWidth>innerWidth,camera:d.camera.position.toArray()};
    });
    assert(metrics.complete&&metrics.injectedMissingTowerDetected,'Assembly coverage and negative injection');
    assert(metrics.elevationsCorrect&&metrics.injectedWrongFacadeDetected,'Correct facade orientation and wrong-facade injection');
    assert(metrics.frontageCorrect&&metrics.injectedFlattenedFrontDetected,'Stepped front matches annotated plan and rejects flattening');
    assert(metrics.entranceClear&&metrics.injectedBlockedEntryDetected,'Recessed door is reachable and rejects a blocking wall');
    assert(metrics.frontDetailsCorrect&&metrics.injectedShortRoofDetected&&metrics.injectedClosedWindowDetected&&metrics.injectedDividerOverlapDetected,'Extended continuous roof, open awning windows and spaced sign divider, with negative injections');
    assert(metrics.leftDetailsCorrect&&metrics.injectedFlatLeftDetected&&metrics.injectedSlopingShadeDetected,'Stepped left side, visible glazed door, window inventory and shallow sunshade panels, with negative injections');
    assert(metrics.plainBaseOnly,'No trees, railings or invented road on base');
    assert(metrics.finite&&metrics.vertices>1000,'Finite populated geometry');assert(!metrics.overflow,'No horizontal overflow');
    assert(metrics.maxProjectedX<.92&&metrics.maxProjectedY<.82,'Full subject fits viewport');
    const first=await page.screenshot();
    await page.evaluate(()=>window.__diorama.freeze(4));
    await page.evaluate(()=>window.__diorama.freeze(0));assert(first.equals(await page.screenshot()),'Freeze reproduces exact frame');
    await page.evaluate(()=>{const d=window.__diorama,offset=d.camera.position.clone().sub(d.orbit.heroTarget);offset.x=-Math.abs(offset.x);d.view(offset.add(d.orbit.heroTarget).toArray(),d.orbit.heroTarget.toArray());});
    const motionStart=await page.screenshot();
    await page.evaluate(()=>window.__diorama.freeze(4));
    const motion=await page.screenshot();assert(!motionStart.equals(motion),'Visible service-side fan motion changes frame');
    await page.evaluate(()=>{window.__diorama.freeze(0);window.__diorama.orbit.reset();});
    await page.evaluate(()=>{const d=window.__diorama,p=d.camera.position.clone().sub(d.orbit.controls.target);p.applyAxisAngle(new d.THREE.Vector3(0,1,0),.2);d.view(p.add(d.orbit.controls.target).toArray(),d.orbit.controls.target.toArray());});
    assert.equal(await page.locator('header,footer').count(),0,'Scene has no title or instruction text');
    assert.equal(await page.locator('#settings').isVisible(),false,'Settings start closed');
    await page.getByRole('button',{name:'Open settings'}).focus();await page.keyboard.press('Enter');
    assert.equal(await page.locator('#settings').isVisible(),true,'Keyboard opens settings');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.querySelector('#menu-toggle').getAttribute('aria-expanded')==='false');
    assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'),'false','Escape closes settings');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'menu-toggle','Closing settings restores focus');
    await page.getByRole('button',{name:'Open settings'}).click();
    await page.getByRole('button',{name:'About orbit'}).click();
    assert.equal(await page.locator('#tip-orbit').isVisible(),true,'Help opens on click');
    await page.getByRole('button',{name:'About night mode'}).click();
    assert.equal(await page.locator('#tip-night').isVisible(),true,'Another help message opens');
    assert.equal(await page.locator('#tip-orbit').isVisible(),false,'Opening another help message closes the previous one');
    await page.getByRole('button',{name:'Reset view'}).click();
    assert.deepEqual(await page.evaluate(()=>window.__diorama.camera.position.toArray()),metrics.camera,'Reset restores hero');
    await page.getByRole('button',{name:'Pause motion'}).click();assert.equal(await page.evaluate(()=>window.__diorama.playing),false);
    await page.getByRole('button',{name:'Play motion'}).click();assert.equal(await page.evaluate(()=>window.__diorama.playing),true);
    await page.evaluate(()=>window.__diorama.freeze(0));
    const background=page.locator('#background-color');
    await background.evaluate(input=>{input.value='#dce6e4';input.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await page.locator('main').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(220, 230, 228)','Color picker changes the whole scene background');
    await page.getByRole('button',{name:'Night mode',exact:true}).click();
    assert(await page.evaluate(()=>{
      const d=window.__diorama;
      return d.night&&d.nightLighting.effects.visible&&d.nightLighting.lights.length===16&&d.nightLighting.lights.every(l=>l.intensity>0&&!l.castShadow)&&
        d.nightLighting.beams.length===16&&d.nightLighting.beams.every((b,i)=>b.position.clone().add(new d.THREE.Vector3(0,.775,0)).distanceTo(d.nightLighting.lights[i].position)<.12)&&
        d.nightLighting.glows.slice(-16).every(g=>new d.THREE.Vector3(0,0,1).transformDirection(g.matrixWorld).y<-.2)&&
        d.nightLighting.signLight.color.getHex()===0xffffff&&d.nightLighting.signGlow.material.map.isCanvasTexture&&
        d.landmarks.frontDoorGlass.every(g=>g.material.emissiveIntensity>0)&&d.landmarks.leftDoorGlass.material.emissiveIntensity>0;
    }),'Night lights illuminate walls and glass doors emit interior light');
    assert.equal(await background.inputValue(),'#111c2a','Night uses its own background color');
    await background.evaluate(input=>{input.value='#1b2133';input.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.getByRole('button',{name:'Night mode',exact:true}).click();
    assert.equal(await background.inputValue(),'#dce6e4','Returning to day restores the chosen color');
    assert(await page.evaluate(()=>!window.__diorama.nightLighting.effects.visible&&window.__diorama.landmarks.frontDoorGlass.every(g=>g.material.emissiveIntensity===0)),'Day mode switches off glow and fixture lights');
    await page.getByRole('button',{name:'Night mode',exact:true}).click();
    assert.equal(await background.inputValue(),'#1b2133','Custom night color survives mode switches');
    await page.getByRole('button',{name:'Night mode',exact:true}).click();
    if(await page.evaluate(()=>document.fullscreenEnabled)) {
      await page.getByRole('button',{name:'Fullscreen',exact:true}).click();
      await page.waitForFunction(()=>document.fullscreenElement!==null);
      await page.waitForFunction(()=>document.querySelector('#fullscreen').getAttribute('aria-pressed')==='true');
      assert.equal(await page.locator('#menu-toggle').isVisible(),false,'Fullscreen hides controls');
      assert.equal(await page.locator('#settings').isVisible(),false,'Fullscreen closes the drawer');
      await page.evaluate(()=>document.exitFullscreen());
      await page.waitForFunction(()=>document.fullscreenElement===null);
      assert.equal(await page.locator('#menu-toggle').isVisible(),true,'Exiting fullscreen restores the menu button');
      await page.waitForFunction(()=>window.__diorama.camera.aspect===innerWidth/innerHeight);
    }
    if(!await page.locator('#settings').isVisible())await page.getByRole('button',{name:'Open settings'}).click();
    const autoButton=page.locator('#auto-orbit');
    const beforeOrbit=await page.evaluate(()=>({distance:window.__diorama.camera.position.distanceTo(window.__diorama.orbit.controls.target),zoom:window.__diorama.camera.zoom}));
    await autoButton.click();assert.equal(await autoButton.getAttribute('aria-pressed'),'true');
    const afterOrbit=await page.evaluate(()=>({distance:window.__diorama.camera.position.distanceTo(window.__diorama.orbit.controls.target),zoom:window.__diorama.camera.zoom}));
    assert(Math.abs(beforeOrbit.distance-afterOrbit.distance)<1e-7&&beforeOrbit.zoom===afterOrbit.zoom,'Starting auto orbit preserves current zoom');
    await page.evaluate(()=>{
      const d=window.__diorama,distance=d.camera.position.distanceTo(d.orbit.controls.target),zoom=d.camera.zoom;
      for(let i=0;i<16;i++){
        d.orbit.controls.autoRotate=true;d.orbit.controls.update(6.25);d.orbit.controls.autoRotate=false;
        if(Math.abs(d.camera.position.distanceTo(d.orbit.controls.target)-distance)>1e-7||d.camera.zoom!==zoom)throw new Error('Auto orbit must preserve camera distance and zoom');
      }
    });
    const autoStart=await page.evaluate(()=>window.__diorama.camera.position.toArray());
    await page.waitForFunction(start=>window.__diorama.camera.position.distanceTo(new window.__diorama.THREE.Vector3(...start))>.15,autoStart);
    await page.getByRole('button',{name:'Pause motion'}).click();
    const pausedCamera=await page.evaluate(()=>window.__diorama.camera.position.toArray());
    await page.waitForTimeout(150);
    assert.deepEqual(await page.evaluate(()=>window.__diorama.camera.position.toArray()),pausedCamera,'Pause stops camera orbit');
    await page.getByRole('button',{name:'Play motion'}).click();
    await page.getByRole('button',{name:'Reset view'}).click();
    assert.equal(await autoButton.getAttribute('aria-pressed'),'false','Reset stops auto orbit');
    assert.deepEqual(await page.evaluate(()=>window.__diorama.camera.position.toArray()),metrics.camera,'Reset restores hero after orbit');
    await autoButton.click();await page.getByRole('button',{name:'Close settings'}).click();await page.locator('canvas').dispatchEvent('pointerdown',{pointerId:1,pointerType:'mouse',button:0,clientX:150,clientY:200});
    assert.equal(await autoButton.getAttribute('aria-pressed'),'false','Pointer takes over auto orbit');
    await page.locator('canvas').dispatchEvent('pointerup',{pointerId:1,pointerType:'mouse',button:0,clientX:150,clientY:200});
    assert.deepEqual(errors,[],'No console/page errors');assert(requests.every(u=>u.startsWith(baseURL)||u.startsWith('data:')),'Viewer has no external network dependencies');
    report.viewports.push({name,width,height,...metrics,errors});
    console.log(`${name}: PASS — stepped footprint, clear recessed entrance, plain base, negative injections, geometry, framing, controls, local assets; ${metrics.calls} calls, ${metrics.triangles} triangles`);
    await page.close();
  }
  const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(baseURL);await reduced.waitForFunction(()=>window.__dioramaReady);assert.equal(await reduced.evaluate(()=>window.__diorama.playing),false);assert.equal(await reduced.evaluate(()=>window.__diorama.autoOrbit),false);await reduced.close();
  report.checks=['small roof overhang at both front walls with connected wall infill, stepped rear plan and long wall before door, equal side piers','left front at least 4.1 wide and two unobstructed glass entrance leaves','filled right stairwell connection across width and height','rear upper bay above clear doorway and separate projecting lower pier','left pillar meets roof, removed projecting connector + restored-connector rejection, aligned left lights and flush door wall','glazed side door is first actual raycast hit','left window inventory and five shallow shade panels + sloped-shade rejection','continuous roof extends to marked front edge + shortened-roof rejection','two outward-tilted awning windows + closed-window rejection','measured TEC/divider/subtitle gaps + overlap rejection','stepped front from actual mesh bounds + flattened-front rejection','recessed entrance raycast + blocking-wall rejection','plain base without trees or road; rear concrete balcony with metal railings','front sign/tower, left service, right windows, rear volumes + wrong-facade injection','assembly coverage + missing-tower injection','finite geometry','desktop/phone fit + overflow','exact deterministic freeze','visible fan motion','keyboard-accessible menu + reset + fullscreen toggle','pause/play and opt-in auto orbit with manual takeover and reset','hosted viewer without remote dependencies','reduced motion starts paused'];
  report.status='PASS';
  await writeFile('qa/report.json',JSON.stringify(report,null,2)+'\n');
} finally {await browser.close();await server.dispose();}
