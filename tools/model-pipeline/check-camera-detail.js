/** Exercise the real camera transition methods, especially switching bottles
 * while the camera is already in the bottle keyframe. */
const assert=require('assert'),fs=require('fs'),path=require('path'),Module=require('module');
const ts=require('typescript'),THREE=require('three'),TWEEN=require('@tweenjs/tween.js');
const root=path.resolve(__dirname,'../..'),filename=path.join(root,'src/Application/Camera/Camera.ts');
const mod=new Module(filename,module);mod.filename=filename;mod.paths=module.paths;
mod.require=name=>{
 if(name==='three')return THREE;
 if(name==='@tweenjs/tween.js')return {default:TWEEN};
 if(name==='../Utils/EventEmitter'||name==='../Application')return {default:class{}};
 if(name==='three/examples/jsm/controls/OrbitControls')return {};
 if(name==='./CameraKeyframes')return {};
 if(name==='../World/SceneLayout')return {CAMERA:{}};
 if(name==='../UI/EventBus')return {default:{}};
 return require(name);
};
mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2018}}).outputText,filename);
const camera=Object.create(mod.exports.default.prototype);
camera.position=new THREE.Vector3(-650,930,1240);camera.focalPoint=new THREE.Vector3(-650,-60,350);
camera.currentKeyframe='drawer';camera.keyframes={bottle:{setView(position,focalPoint){this.position=position;this.focalPoint=focalPoint;}}};
const targets=[new THREE.Vector3(-770,-110,350),new THREE.Vector3(-606,-110,350)];
for(const target of targets){
 const before=camera.position.clone();camera.inspectBottle(target);
 assert.equal(camera.targetKeyframe,'bottle');assert.equal(camera.currentKeyframe,undefined,'same-key inspection must animate rather than jump');
 assert(camera.position.equals(before),'camera jumped before animation');assert.equal(TWEEN.getAll().length,2);
 TWEEN.update(TWEEN.now()+450);assert(camera.position.distanceTo(before)>1,'camera never moved');
 TWEEN.update(TWEEN.now()+1000);TWEEN.removeAll();assert.equal(camera.currentKeyframe,'bottle');
 assert(camera.focalPoint.distanceTo(target)<.001);
 assert(camera.position.distanceTo(target.clone().add(new THREE.Vector3(25,320,235)))<.001);
}
camera.transition('bottle');assert.equal(TWEEN.getAll().length,0,'unchanged view should not restart a tween');
console.log('PASS: actual camera smoothly enters and switches bottle views without a snap');
