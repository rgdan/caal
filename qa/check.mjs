import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={buildHash:createHash('sha256').update(await readFile('dist/tec-caal.html')).digest('hex'),viewports:[],checks:[],limits:['Proportions estimated from photographic references; no measured plans supplied.','Sampled presence and framing checks do not certify continuous collision freedom.','Browser uses software rendering; real phone hardware performance unverified.']};
try {
  for(const [name,width,height] of [['desktop',1440,1000],['phone',390,844]]) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>requests.push(r.url()));
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(resolve('dist/tec-caal.html')).href);
    await page.waitForFunction(()=>window.__dioramaReady===true);
    await page.evaluate(()=>window.__diorama.freeze(0));
    const metrics=await page.evaluate(()=>{
      const d=window.__diorama;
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
      for(const x of [-.98,-.22]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,1.6,7),new d.THREE.Vector3(0,0,-1)).intersectObject(d.root,true)[0];
        if(!d.landmarks.frontDoorGlass.includes(hit?.object))throw new Error('Double entrance glass obscured');
      }
      const frontageCorrect=frontage(),leftZ=d.landmarks.leftBlock.position.z;
      d.landmarks.leftBlock.position.z-=1.3;const injectedFlattenedFrontDetected=!frontage();d.landmarks.leftBlock.position.z=leftZ;d.root.updateMatrixWorld(true);
      function entryIsClear(){
        const ray=new d.THREE.Raycaster(new d.THREE.Vector3(-.6,1.5,7),new d.THREE.Vector3(0,0,-1));
        const hit=ray.intersectObject(d.root,true)[0];
        for(let o=hit?.object;o;o=o.parent)if(o===d.landmarks.frontDoor)return true;
        return false;
      }
      const entranceClear=entryIsClear();
      const blocker=new d.THREE.Mesh(new d.THREE.BoxGeometry(1.7,2.8,.2),new d.THREE.MeshBasicMaterial());blocker.position.set(-.6,1.7,5.2);d.root.add(blocker);d.root.updateMatrixWorld(true);
      const injectedBlockedEntryDetected=!entryIsClear();blocker.removeFromParent();blocker.geometry.dispose();blocker.material.dispose();
      function frontDetails(){
        d.root.updateMatrixWorld(true);
        const bounds=o=>new d.THREE.Box3().setFromObject(o),l=d.landmarks;
        const roof=bounds(l.mainRoof),projecting=bounds(l.rightStairBlock),tec=bounds(l.sign),divider=bounds(l.signDivider),words=l.signWords.map(bounds);
        return roof.max.z>4.1&&roof.max.z<4.3&&roof.min.x< -6.4&&roof.max.x>8.1&&projecting.max.x>roof.max.x&&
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
        const ray=new d.THREE.Raycaster(new d.THREE.Vector3(-8,1.6,1.45),new d.THREE.Vector3(1,0,0));
        const first=ray.intersectObject(d.root,true)[0];
        const gapOpen=[-2.1,-1.8].every(z=>[.6,1.8,3.3].every(y=>{
          const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-6.7,y,z),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
          return hit&&Math.abs(hit.point.x+5.6)<.03;
        }));
        return gapOpen&&rear.min.x< -5.9&&pier.min.x< -6.3&&pier.max.z-pier.min.z>1.3&&near.max.z-near.min.z>1.9&&
          Math.abs(rear.max.z+5.2)<.03&&Math.abs(pier.min.z+4.5)<.03&&Math.abs(near.max.z-.425)<.03&&Math.abs((pier.max.z-pier.min.z)-(near.max.z-near.min.z))<.02&&
          first?.object===l.leftDoorGlass&&l.leftDoorGlass.material.color.getHex()===0x52737b&&
          l.leftUpperWindows.length===5&&l.leftLowerWindows.length===3&&l.leftRearWindows.length===2&&
          l.leftSunshades.length===5&&l.leftSunshades.every(s=>Math.abs(s.rotation.z)<.01&&bounds(s).max.y-bounds(s).min.y<.4);
      }
      const leftDetailsCorrect=leftDetails();
      const shadeStart=Math.min(...d.landmarks.leftSunshades.map(o=>new d.THREE.Box3().setFromObject(o).min.z));
      if(shadeStart-new d.THREE.Box3().setFromObject(d.landmarks.leftRearWing).max.z<.1)throw new Error('Metal sunshade must clear the extruded pillar');
      for(const z of [-4.5,-2.5,0,1.8,3.3,3.6,4.5]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-8,7.6,z),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.x+5.6)>.015)throw new Error('Left upper wall and front blank corner must form one flush plane');
      }
      const cornerHits=[1.5,4].map(y=>new d.THREE.Raycaster(new d.THREE.Vector3(-8,y,2.2),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0]?.point.x);
      if(Math.abs(cornerHits[0]+5.6)>.03||Math.abs(cornerHits[1]+5.6)>.03)throw new Error('Door wall and upper corner must be flush');
      for(const y of [3.3,3.66,4.2,8.6,9.2]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(-8,y,-6.4),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.x+6.35)>.03)throw new Error('Extruded rear side pillar must be continuous through both floors');
      }
      const roofHeights=[-4,0,6].map(x=>new d.THREE.Raycaster(new d.THREE.Vector3(x,15,0),new d.THREE.Vector3(0,-1,0)).intersectObject(d.root,true)[0]?.point.y);
      if(roofHeights.some(y=>!Number.isFinite(y))||Math.max(...roofHeights)-Math.min(...roofHeights)>.08)throw new Error('Main roof must be one continuous plane');
      const restoredFill=new d.THREE.Mesh(new d.THREE.BoxGeometry(1.05,3.3,1.025),new d.THREE.MeshBasicMaterial());
      restoredFill.position.set(-5.825,1.95,-2.0375);d.root.add(restoredFill);d.root.updateMatrixWorld(true);
      const injectedFlatLeftDetected=!leftDetails();restoredFill.removeFromParent();restoredFill.geometry.dispose();restoredFill.material.dispose();
      for(const [x,z] of [[-6.39,-3.525],[-5.61,3.5]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x-1,3.2,z),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
        if(hit?.object.material.color.getHex()!==0xe1d6a8)throw new Error('Left lights must align above their wall sections');
      }
      const riseRay=new d.THREE.Raycaster(new d.THREE.Vector3(-6.2,15,-6.4),new d.THREE.Vector3(0,-1,0));
      const roofTop=riseRay.intersectObject(d.landmarks.mainRoof,true)[0],pillarTop=riseRay.intersectObject(d.landmarks.leftRearRise,true)[0];
      if(!roofTop||!pillarTop||Math.abs(roofTop.point.y-pillarTop.point.y-.237)>.03)throw new Error('Extended left pillar must meet roof underside');
      const shade=d.landmarks.leftSunshades[0],shadeTilt=shade.rotation.z;shade.rotation.z=.3;const injectedSlopingShadeDetected=!leftDetails();shade.rotation.z=shadeTilt;d.root.updateMatrixWorld(true);
      const planBounds=Object.fromEntries(['groundFloor','leftBlock','entryBackWall','chimneyBody','signWall','rightStairBlock'].map(id=>{const b=new d.THREE.Box3().setFromObject(d.landmarks[id]);return [id,{min:b.min.toArray(),max:b.max.toArray()}];}));
      let siteMeshes=0;d.assemblies.landscape.traverse(o=>{if(o.isMesh)siteMeshes++;});
      const plainBaseOnly=siteMeshes===1&&new d.THREE.Box3().setFromObject(d.assemblies.landscape).max.y<.31;
      for(const x of [6.75,6.95,7.2])for(const y of [.45,2,3.7]) {
        const ray=new d.THREE.Raycaster(new d.THREE.Vector3(x,y,0),new d.THREE.Vector3(0,0,1));
        const hit=ray.intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.z-1.74)>.04)throw new Error('Open gap between right stairwell and lower window wall');
      }
      const boxOf=o=>new d.THREE.Box3().setFromObject(o);
      const rearBay=boxOf(d.landmarks.rearUpperBay),rearPier=boxOf(d.landmarks.rearLowerPier),rearTall=boxOf(d.landmarks.rearTallBlock),ground=boxOf(d.landmarks.groundFloor);
      const rearDoorPoint=d.landmarks.rearDoor.getWorldPosition(new d.THREE.Vector3()).toArray();
      const rearRay=new d.THREE.Raycaster(new d.THREE.Vector3(2.63,1.55,-12),new d.THREE.Vector3(0,0,1));
      const rearHit=rearRay.intersectObject(d.root,true)[0];
      let doorHit=false;for(let o=rearHit?.object;o;o=o.parent)if(o===d.landmarks.rearDoor)doorHit=true;
      if(!doorHit||ground.max.x-rearDoorPoint[0]-.51<3.0)throw new Error('Rear door requires the long blank wall from the right corner');
      for(const [x,z] of [[5,-7.6],[3.7,-7.6],[1.5,-9.2],[-.4,-11.6],[-3,-11.6],[-3.7,-11.6]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,1.2,-12),new d.THREE.Vector3(0,0,1)).intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.z-z)>.15)throw new Error('Rear footprint differs from traced stepped plan');
      }
      const rearPlan=[[ground.max.x,-6.8],[ground.max.x,ground.min.z],[rearPier.max.x,ground.min.z],[rearPier.max.x,rearPier.min.z],[rearPier.min.x,rearPier.min.z],[rearTall.max.x,rearTall.min.z],[rearTall.min.x,rearTall.min.z],[rearTall.min.x,ground.min.z],[ground.min.x,ground.min.z],[ground.min.x,-6.8]];
      if(Math.abs(rearTall.min.x+3.8)>.03||Math.abs(rearTall.max.y-8.305)>.03||d.landmarks.rearStep||Math.abs(rearPier.max.x-2.1)>.03||Math.abs(rearTall.max.x-rearPier.min.x)>.03)throw new Error('Shortened rear box must pull outer edge inward and keep its adjoining edge fixed');
      const balconySlab=boxOf(d.landmarks.rearBalconySlab),balcony=boxOf(d.landmarks.rearBalcony);
      if(Math.abs(balconySlab.max.y-3.75)>.02||Math.abs(balconySlab.max.x-rearTall.min.x)>.03||Math.abs(balconySlab.max.z-ground.min.z)>.03||balcony.max.y<4.8)throw new Error('Rear balcony slab must join rear block and side wall, with raised metal railings');
      const balconyDoorHit=new d.THREE.Raycaster(new d.THREE.Vector3(-5,4.9,-8.14),new d.THREE.Vector3(1,0,0)).intersectObject(d.root,true)[0];
      let balconyDoorVisible=false;for(let o=balconyDoorHit?.object;o;o=o.parent)if(o===d.landmarks.balconyDoor)balconyDoorVisible=true;
      if(!balconyDoorVisible||balconyDoorHit.object.material.color.getHexString()!=='34465b'||Math.abs(balconySlab.min.x+6.35)>.03)throw new Error('Balcony needs an unobstructed solid blue door and outer edge aligned to side wall');
      const doorBounds=boxOf(d.landmarks.balconyDoor);
      if(Math.abs(rearTall.min.z+11.6)>.03||Math.abs(doorBounds.max.z-ground.min.z)>.04||Math.abs(doorBounds.min.y-balconySlab.max.y)>.02||d.landmarks.balconyDoor.children.some(o=>o.isMesh&&o.material===d.landmarks.rearBalconySlab.material))throw new Error('Extended rear block needs door against adjoining wall with no raised doorstep');
      const rails=d.landmarks.rearBalcony.children.filter(o=>o.isMesh&&o.geometry.type==='CylinderGeometry');
      if(!rails.length||rails.some(o=>o.material.color.getHexString()!=='b7c4c5'))throw new Error('Balcony rails must be light gray metal');
      const roofHit=(x,z)=>new d.THREE.Raycaster(new d.THREE.Vector3(x,15,z),new d.THREE.Vector3(0,-1,0)).intersectObject(d.landmarks.mainRoof,true)[0];
      const frontRoofY=roofHit(4,4).point.y,rearRoofY=roofHit(4,-7).point.y;
      if(frontRoofY<8.8||frontRoofY>8.95||rearRoofY-frontRoofY<1.25)throw new Error('Steeper roof must raise rear while holding front eave height');
      if(!roofHit(4,4.1)||roofHit(4,4.4)||!roofHit(-3,4.1)||roofHit(-3,4.4))throw new Error('Roof requires only a small overhang at each front wall');
      for(const [x,z] of [[-6.3,0],[7.95,0],[3,-8.3]]) {
        const top=roofHit(x,z);
        if(!top)throw new Error('Missing left, right or rear roof overhang');
        const below=new d.THREE.Raycaster(new d.THREE.Vector3(x,top.point.y-.35,z),new d.THREE.Vector3(0,-1,0),0,.5);
        if(below.intersectObject(d.root,true).length)throw new Error('Overhang must remain clear below the slab, outside wall line');
      }
      if(rearDoorPoint[0]-.51-rearPier.max.x<0||rearDoorPoint[0]-.51-rearPier.max.x>.04)throw new Error('Rear door must abut adjoining block');
      if(rearTall.min.z>rearPier.min.z-.8||rearBay.max.x>4.65||Math.abs(rearBay.min.x-rearTall.max.x)>.03)throw new Error('Tall rear block projects farthest and upper bay touches its side after blank wall');
      for(const [x,z] of [[6,-7.6],[3,-8.6]]) {
        const hit=new d.THREE.Raycaster(new d.THREE.Vector3(x,5,-12),new d.THREE.Vector3(0,0,1)).intersectObject(d.root,true)[0];
        if(!hit||Math.abs(hit.point.z-z)>.12)throw new Error('Upper bay overhang must start after blank return');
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
    await page.locator('canvas').focus();await page.keyboard.press('ArrowLeft');
    assert.notDeepEqual(await page.evaluate(()=>window.__diorama.camera.position.toArray()),metrics.camera,'Keyboard orbit');
    await page.getByRole('button',{name:'Reset view'}).click();
    assert.deepEqual(await page.evaluate(()=>window.__diorama.camera.position.toArray()),metrics.camera,'Reset restores hero');
    await page.getByRole('button',{name:'Pause motion'}).click();assert.equal(await page.evaluate(()=>window.__diorama.playing),false);
    await page.getByRole('button',{name:'Play motion'}).click();assert.equal(await page.evaluate(()=>window.__diorama.playing),true);
    if(await page.evaluate(()=>document.fullscreenEnabled)) {
      await page.getByRole('button',{name:'Fullscreen',exact:true}).click();
      await page.waitForFunction(()=>document.fullscreenElement!==null);
      await page.waitForFunction(()=>document.querySelector('#fullscreen').getAttribute('aria-pressed')==='true');
      assert.equal(await page.locator('footer').isVisible(),false,'Fullscreen hides controls');
      await page.evaluate(()=>document.exitFullscreen());
      await page.waitForFunction(()=>document.fullscreenElement===null);
      assert.equal(await page.locator('footer').isVisible(),true,'Exiting fullscreen restores controls');
      await page.waitForFunction(()=>window.__diorama.camera.aspect===innerWidth/innerHeight);
    }
    assert.equal(await page.locator('header').innerText(),'TEC CAAL','Header displays TEC CAAL');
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
    await autoButton.click();await page.locator('canvas').focus();await page.keyboard.press('ArrowRight');
    assert.equal(await autoButton.getAttribute('aria-pressed'),'false','Keyboard takes over auto orbit');
    await autoButton.click();await page.locator('canvas').dispatchEvent('pointerdown',{pointerId:1,pointerType:'mouse',button:0,clientX:150,clientY:200});
    assert.equal(await autoButton.getAttribute('aria-pressed'),'false','Pointer takes over auto orbit');
    await page.locator('canvas').dispatchEvent('pointerup',{pointerId:1,pointerType:'mouse',button:0,clientX:150,clientY:200});
    assert.deepEqual(errors,[],'No console/page errors');assert(requests.every(u=>u.startsWith('file:')||u.startsWith('data:')),'Standalone has no network dependencies');
    report.viewports.push({name,width,height,...metrics,errors});
    console.log(`${name}: PASS — stepped footprint, clear recessed entrance, plain base, negative injections, geometry, framing, controls, offline; ${metrics.calls} calls, ${metrics.triangles} triangles`);
    await page.close();
  }
  const reduced=await browser.newPage({reducedMotion:'reduce'});await reduced.goto(pathToFileURL(resolve('dist/tec-caal.html')).href);await reduced.waitForFunction(()=>window.__dioramaReady);assert.equal(await reduced.evaluate(()=>window.__diorama.playing),false);assert.equal(await reduced.evaluate(()=>window.__diorama.autoOrbit),false);await reduced.close();
  report.checks=['small roof overhang at both front walls with connected wall infill, stepped rear plan and long wall before door, equal side piers','left front at least 4.1 wide and two unobstructed glass entrance leaves','filled right stairwell connection across width and height','rear upper bay above clear doorway and separate projecting lower pier','left pillar meets roof, removed projecting connector + restored-connector rejection, aligned left lights and flush door wall','glazed side door is first actual raycast hit','left window inventory and five shallow shade panels + sloped-shade rejection','continuous roof extends to marked front edge + shortened-roof rejection','two outward-tilted awning windows + closed-window rejection','measured TEC/divider/subtitle gaps + overlap rejection','stepped front from actual mesh bounds + flattened-front rejection','recessed entrance raycast + blocking-wall rejection','plain base without trees or road; rear concrete balcony with metal railings','front sign/tower, left service, right windows, rear volumes + wrong-facade injection','assembly coverage + missing-tower injection','finite geometry','desktop/phone fit + overflow','exact deterministic freeze','visible fan motion','keyboard orbit + reset + fullscreen toggle','pause/play and opt-in auto orbit with manual takeover and reset','offline standalone without remote dependencies','reduced motion starts paused'];
  report.status='PASS';
  await writeFile('qa/report.json',JSON.stringify(report,null,2)+'\n');
} finally {await browser.close();}
