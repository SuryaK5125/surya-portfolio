import * as THREE from 'three';

/** Original unbranded timer. No geometry, textures or logos from the QiYi scan. */
export default function createCubingTimer() {
    const timer = new THREE.Group(); timer.name = 'OriginalCubingTimer';
    const material = (color: number, roughness = .65, metalness = 0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness, metalness });
    const shell = material(0x293337), bezel = material(0x171e20), sensor = material(0xa3aaa5, .45, .35);
    const accent = material(0x6c9c89, .5, .2), lcd = material(0xaab69b, .75);
    const rounded = (w: number, h: number, r: number) => {
        const s = new THREE.Shape(), x = -w/2, y = -h/2;
        s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r);
        s.lineTo(x+w,y+h-r); s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
        s.lineTo(x+r,y+h); s.quadraticCurveTo(x,y+h,x,y+h-r);
        s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y); return s;
    };
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(271, 82, 18), { depth: 16, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2, steps: 1, curveSegments: 6 }), shell);
    body.rotation.x = -Math.PI/2; body.position.y = 2; timer.add(body);
    const housing = new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(82, 43, 6), { depth: 6, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 1, curveSegments: 4 }), bezel);
    housing.rotation.x = -Math.PI/2; housing.position.set(0,20,-7); timer.add(housing);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(70,.5,27), lcd);
    screen.position.set(0,27.3,-7); timer.add(screen);
    // Bake repeated pieces into ordinary meshes: three.js r137 Box3 does not
    // include InstancedMesh transforms, which would give a false grounded pivot.
    const batch = (source: THREE.BufferGeometry, finish: THREE.Material, matrices: THREE.Matrix4[]) => {
        const positions: number[] = [], normals: number[] = [], indices: number[] = [];
        matrices.forEach(matrix => {
            const geometry = source.clone().applyMatrix4(matrix);
            const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), offset = positions.length/3;
            for (let i=0;i<p.count;i++) { positions.push(p.getX(i),p.getY(i),p.getZ(i)); normals.push(n.getX(i),n.getY(i),n.getZ(i)); }
            for (let i=0;i<geometry.index!.count;i++) indices.push(geometry.index!.getX(i)+offset);
            geometry.dispose();
        });
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
        geometry.setIndex(indices); geometry.computeBoundingBox(); geometry.computeBoundingSphere(); source.dispose();
        return new THREE.Mesh(geometry,finish);
    };
    const pads = batch(new THREE.CylinderGeometry(22,22,.8,32),sensor,[-91,91].map(x=>new THREE.Matrix4().makeTranslation(x,20.6,0)));
    const rings = batch(new THREE.TorusGeometry(24,.7,6,32),accent,[-91,91].map(x=>{
        const matrix = new THREE.Matrix4().makeRotationX(Math.PI/2); matrix.setPosition(x,21.2,0); return matrix;
    }));
    timer.add(pads,rings);
    timer.add(batch(new THREE.CylinderGeometry(3,3,1,16),accent,[-15,0,15].map(x=>new THREE.Matrix4().makeTranslation(x,20.5,26))));
    // A fixed 0:00.00 display, built from batched seven-segment bars, not a bitmap.
    const strokes: { x: number; z: number; w: number; h: number }[] = [];
    [-24,-11,-1,12,22].forEach(x => {
        strokes.push({x,z:-12,w:4.8,h:.7},{x,z:-2,w:4.8,h:.7});
        [-2.4,2.4].forEach(dx=>[-9.5,-4.5].forEach(z=>strokes.push({x:x+dx,z,w:.7,h:4.5})));
    });
    [{x:-17,z:-9},{x:-17,z:-5},{x:5,z:-2}].forEach(p=>strokes.push({...p,w:.9,h:.9}));
    timer.add(batch(new THREE.BoxGeometry(1,.15,1),material(0x26332c,.9),strokes.map(s=>{
        const matrix = new THREE.Matrix4().makeScale(s.w,1,s.h); matrix.setPosition(s.x,27.65,s.z); return matrix;
    })));
    timer.traverse(object=>{ if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;} });
    return timer;
}
