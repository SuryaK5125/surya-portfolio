/** Instantiate the actual drawer class with the packaged meshes, then exercise
 * opening/closing and ray visibility. No implementation is copied into this test. */
const assert=require('assert'),fs=require('fs'),path=require('path'),Module=require('module');
const ts=require('typescript'),THREE=require('three');
const {readGltf,transformPoint}=require('./lib/gltf');
const root=path.resolve(__dirname,'../..');
const scale=263.53;
const HENRY_DESK={scale,position:new THREE.Vector3(0,.502*scale,-.834*scale)};
const application={scene:new THREE.Scene(),time:{delta:16},world:{deskAndChair:{}},sizes:{width:1280,height:720}};
application.camera={instance:new THREE.PerspectiveCamera(35,1280/720,5,20000),freeCam:false,currentKeyframe:'desk',targetKeyframe:undefined};
const transitions=[];
application.camera.transition=key=>{transitions.push(key);application.camera.currentKeyframe=key;application.camera.targetKeyframe=undefined;if(key==='drawer'){application.camera.instance.position.set(-670,930,1240);application.camera.instance.lookAt(-650,-60,350);application.camera.instance.updateMatrixWorld();}};
application.camera.inspectBottle=target=>{application.camera.inspectedTarget=target;application.camera.transition('bottle');};
application.camera.instance.position.set(-150,800,2050);application.camera.instance.lookAt(-150,160,-100);application.camera.instance.updateMatrixWorld();
const cache=new Map();
function load(name){
    const filename=path.join(root,`src/Application/World/${name}.ts`);
    if(cache.has(filename))return cache.get(filename);
    const mod=new Module(filename,module);mod.filename=filename;mod.paths=module.paths;
    mod.require=name=>{
        if(name==='../Application')return {default:class{constructor(){return application;}}};
        if(name==='../Camera/Camera')return {CameraKey:{IDLE:'idle',DESK:'desk',DRAWER:'drawer',BOTTLE:'bottle'}};
        if(name==='./SceneLayout')return {HENRY_DESK};
        if(name==='./DrawerGeometry')return load('DrawerGeometry');
        if(name==='./BottleCradle')return load('BottleCradle');
        return require(name);
    };
    mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2018}}).outputText,filename);
    cache.set(filename,mod.exports);return mod.exports;
}
function mesh(positions,indices){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions.flat(),3));g.setIndex(indices);return new THREE.Mesh(g,new THREE.MeshBasicMaterial());}
function model(name){
    const gl=readGltf(path.join(root,`static/models/Props/${name}.glb`)),scene=new THREE.Group();
    for(const{prim,world}of gl.primitives())scene.add(mesh(gl.readAccessor(prim.attributes.POSITION).map(p=>transformPoint(world,p)),gl.readAccessor(prim.indices)));
    return {scene};
}
application.resources={items:{gltfModel:{cartierModel:model('cartier'),tomFordModel:model('tom-ford')}}};
const gl=readGltf(path.join(root,'static/models/World/environment.glb'));
const prim=gl.primitives().find(p=>p.node==='desk').prim;
const desk=mesh(gl.readAccessor(prim.attributes.POSITION),gl.readAccessor(prim.indices));
desk.scale.setScalar(scale);desk.position.copy(HENRY_DESK.position);application.scene.add(desk);
const listeners=new Map();
function element(tag){return {tag,style:{},hidden:false,children:[],listeners:{},setAttribute(){},addEventListener(name,fn){this.listeners[name]=fn;},append(...items){this.children.push(...items);},appendChild(item){this.children.push(item);}};}
global.document={addEventListener:(name,fn)=>listeners.set(name,fn),createElement:element,body:element('body')};
const Drawer=load('FragranceDrawer').default,drawer=new Drawer(desk);
assert.equal(drawer.open,false);assert.equal(drawer.progress,0);assert.equal(drawer.contents.visible,false);assert.equal(drawer.moving.position.z,0);
application.scene.updateMatrixWorld(true);
const bottles=['CartierInDrawer','TomFordInDrawer'].map(name=>drawer.contents.getObjectByName(name));
const closed=bottles.map(b=>new THREE.Box3().setFromObject(b));
const top=-.68804*scale+HENRY_DESK.position.y, bottom=-1.1929*scale+HENRY_DESK.position.y;
closed.forEach((bounds,i)=>{
 assert(bounds.max.y<top-8,'tilted bottle hits cabinet roof');
 assert(bounds.min.y>bottom+18,'bottle penetrates floor');
 assert(bounds.min.z+290>(1.821-.834)*scale+20,'bottle is not fully revealed');
 assert(bounds.max.x-bounds.min.x<80,'bottle misses recess');
 const support=drawer.contents.getObjectByName(bottles[i].name+'ContouredSupport');
 assert(support,'missing shaped cradle');
 assert(Math.abs(bottles[i].children[0].rotation.x-THREE.MathUtils.degToRad(-75))<.001,'bottle must recline 15 degrees');
 const supportBounds=new THREE.Box3().setFromObject(support);
 assert(supportBounds.max.y>supportBounds.min.y+20,'cradle must have real sloped depth');
});
assert(!closed[0].intersectsBox(closed[1]),'bottles overlap');
const originalFront=new THREE.Vector3((-3.45813-1.76203)/2*scale,-.95*scale+HENRY_DESK.position.y,1.60541*scale+HENRY_DESK.position.z);
const eventAt=(point)=>{const p=point.clone().project(application.camera.instance);return {button:0,clientX:(p.x+1)*640,clientY:(1-p.y)*360,target:{closest:()=>null},preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};};
const closedClick=eventAt(originalFront);
listeners.get('mousemove')(closedClick);
assert.equal(global.document.body.style.cursor,'pointer','top front must advertise hover interactivity');
listeners.get('mousedown')(closedClick);
assert(drawer.open && closedClick.prevented && closedClick.stopped,'drawer click must open and consume the background camera click');
assert.equal(transitions.at(-1),'drawer','opening must focus camera');
assert.equal(drawer.controls.hidden,false);
const lowerClick=eventAt(originalFront.clone().add(new THREE.Vector3(0,-150,0)));
listeners.get('mousedown')(lowerClick);
assert.equal(lowerClick.stopped,undefined,'lower drawer must remain non-interactive');
for(let i=0;i<45;i++)drawer.update();application.scene.updateMatrixWorld(true);
assert.equal(drawer.progress,1);assert.equal(drawer.moving.position.z,290);assert.equal(drawer.contents.visible,true);
const ray=new THREE.Raycaster();
for(const[i,bottle]of bottles.entries()){
    const bounds=new THREE.Box3().setFromObject(bottle);
    assert(Math.abs(bounds.min.z-closed[i].min.z-290)<.001,'bottle did not move with the tray');
    const label=bounds.getCenter(new THREE.Vector3());label.y=bounds.max.y-.5;
    ray.set(application.camera.instance.position,label.clone().sub(application.camera.instance.position).normalize());
    const hit=ray.intersectObjects(application.scene.children,true).find(h=>{for(let p=h.object;p;p=p.parent)if(!p.visible)return false;return true;});
    assert(hit,`${bottle.name} has no visible intersection`);
    let own=false;for(let p=hit.object;p;p=p.parent)if(p===bottle)own=true;
    assert(own,`${bottle.name} label is blocked by ${hit.object.name||hit.object.type}`);
    console.log(`${bottle.name}: actual open bounds ${bounds.min.toArray().map(x=>x.toFixed(1))} .. ${bounds.max.toArray().map(x=>x.toFixed(1))}; label visible over original front`);
}
// A visible bottle enters inspection; back button and Escape provide exits.
const bottlePoint=closed[1].getCenter(new THREE.Vector3()).add(new THREE.Vector3(0,0,290));bottlePoint.y=closed[1].max.y-2;
const bottleClick=eventAt(bottlePoint);
listeners.get('mousedown')(bottleClick);
assert(bottleClick.stopped,'bottle click must consume background input');
assert.equal(transitions.at(-1),'bottle');
assert(application.camera.inspectedTarget,'inspection camera target missing');
assert.equal(drawer.backButton.hidden,false);
drawer.backButton.listeners.click();assert.equal(transitions.at(-1),'drawer');
listeners.get('mousedown')(eventAt(bottlePoint));assert.equal(transitions.at(-1),'bottle');
listeners.get('keydown')({key:'Escape'});assert.equal(transitions.at(-1),'drawer');assert(drawer.open);
const openClick=eventAt(originalFront.clone().add(new THREE.Vector3(0,0,290)));
listeners.get('mousedown')(openClick);
assert.equal(drawer.open,false,'the same moving front must close the drawer');
assert.equal(transitions.at(-1),'desk','closing must return normal desk framing');
assert.equal(drawer.controls.hidden,true);
assert(openClick.stopped,'close click must not toggle camera');
for(let i=0;i<45;i++)drawer.update();application.scene.updateMatrixWorld(true);
assert.equal(drawer.progress,0);assert.equal(drawer.contents.visible,false);assert.equal(drawer.moving.position.z,0);
bottles.forEach((b,i)=>assert(new THREE.Box3().setFromObject(b).min.distanceTo(closed[i].min)<.001,'close position drift'));
// Reverse an incomplete animation without snapping, then finish closed.
drawer.setOpen(true);for(let i=0;i<10;i++)drawer.update();const partial=drawer.moving.position.z;
assert(partial>0&&partial<290);drawer.setOpen(false);drawer.update();assert(drawer.moving.position.z<partial&&drawer.moving.position.z>0);
for(let i=0;i<45;i++)drawer.update();assert.equal(drawer.progress,0);
drawer.setOpen(true);listeners.get('keydown')({key:'Escape'});assert.equal(drawer.open,false);
delete global.document;
console.log('PASS: actual drawer starts closed, hides contents, moves both bottles, reveals labels, inspects bottles, returns focus and closes without drift');
