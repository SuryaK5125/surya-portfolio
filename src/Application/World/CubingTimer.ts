import * as THREE from 'three';

/** The two hand sensors, in the timer's own frame (mm): centres and radius. */
export const SENSORS = { x: 91, radius: 34 };

const LCD = { width: 72, depth: 26, y: 6.44, z: -1, pitch: THREE.MathUtils.degToRad(7), lift: { y: 21, z: -7 } };
const LCD_COLOUR = '#a6b89a';
const SEGMENT_INK = '#29372e';
const DIGITS = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];

/**
 * The timer's readout: m:ss.cc in seven segments on canvas (unlit LCD
 * ghosts behind the lit segments), on a plane laid just over the LCD glass.
 */
export class TimerDisplay {
    mesh: THREE.Mesh;
    private canvas = document.createElement('canvas');
    private texture: THREE.CanvasTexture;
    private shown = '';

    constructor() {
        this.canvas.width = 576;
        this.canvas.height = Math.round(576 * LCD.depth / LCD.width);
        this.texture = new THREE.CanvasTexture(this.canvas);
        this.texture.colorSpace = THREE.SRGBColorSpace;
        this.texture.anisotropy = 8;
        const geometry = new THREE.PlaneGeometry(LCD.width, LCD.depth);
        geometry.rotateX(-Math.PI / 2);
        geometry.translate(0, LCD.y, LCD.z);
        const matrix = new THREE.Matrix4().makeRotationX(LCD.pitch);
        matrix.setPosition(0, LCD.lift.y, LCD.lift.z);
        geometry.applyMatrix4(matrix);
        this.mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: this.texture, roughness: .85 }));
        this.mesh.name = 'Timer readout';
        this.mesh.receiveShadow = true;
        this.show(0);
    }

    /** Shows a time in milliseconds (redraws only when the digits change). */
    show(ms: number) {
        const centis = Math.floor(ms / 10);
        const minutes = Math.floor(centis / 6000);
        const seconds = Math.floor(centis / 100) % 60;
        const hundredths = centis % 100;
        const text = `${minutes}:${seconds}.${hundredths}`;
        if (text === this.shown) return;
        this.shown = text;
        this.draw(minutes, seconds, hundredths);
    }

    private draw(minutes: number, seconds: number, hundredths: number) {
        const c = this.canvas.getContext('2d') as CanvasRenderingContext2D;
        const { width: w, height: h } = this.canvas;
        c.fillStyle = LCD_COLOUR;
        c.fillRect(0, 0, w, h);
        const digits: (number | null)[] = [minutes >= 10 ? Math.floor(minutes / 10) : null, minutes % 10,
            Math.floor(seconds / 10), seconds % 10, Math.floor(hundredths / 10), hundredths % 10];
        // Slots: m m : s s . c c (hundredths a little smaller, as on real timers)
        const big = { w: 56, h: 112 }, small = { w: 44, h: 88 };
        const xs = [40, 118, 220, 298, 398, 466];
        const top = (h - big.h) / 2;
        digits.forEach((digit, i) => {
            const size = i >= 4 ? small : big;
            this.digit(c, xs[i], top + (big.h - size.h), size.w, size.h, digit);
        });
        // Colon and decimal point
        c.fillStyle = SEGMENT_INK;
        [top + big.h * .3, top + big.h * .72].forEach(y => c.fillRect(188, y - 6, 12, 12));
        c.fillRect(372, top + big.h - 10, 12, 12);
        this.texture.needsUpdate = true;
    }

    /** One seven-segment digit; unlit segments show as faint ghosts. */
    private digit(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, value: number | null) {
        const on = value === null ? [] : DIGITS[value].split('').map(b => b === '1');
        const t = w * .2, half = h / 2;
        // a, b, c, d, e, f, g as [x, y, horizontal]
        const segments: [number, number, boolean][] = [
            [x, y, true], [x + w, y, false], [x + w, y + half, false], [x, y + h, true],
            [x, y + half, false], [x, y, false], [x, y + half, true],
        ];
        segments.forEach(([sx, sy, horizontal], i) => {
            const length = horizontal ? w : half;
            const g = 3; // the hairline gap between segments
            c.beginPath();
            if (horizontal) {
                c.moveTo(sx + g, sy); c.lineTo(sx + t / 2 + g, sy - t / 2); c.lineTo(sx + length - t / 2 - g, sy - t / 2);
                c.lineTo(sx + length - g, sy); c.lineTo(sx + length - t / 2 - g, sy + t / 2); c.lineTo(sx + t / 2 + g, sy + t / 2);
            } else {
                c.moveTo(sx, sy + g); c.lineTo(sx + t / 2, sy + t / 2 + g); c.lineTo(sx + t / 2, sy + length - t / 2 - g);
                c.lineTo(sx, sy + length - g); c.lineTo(sx - t / 2, sy + length - t / 2 - g); c.lineTo(sx - t / 2, sy + t / 2 + g);
            }
            c.closePath();
            c.fillStyle = on[i] ? SEGMENT_INK : 'rgba(41, 55, 46, 0.07)';
            c.fill();
        });
    }
}

const CAP = 20 * 60 * 1000; // a hard stop at 20:00.00

/**
 * The timer's sensors as a plain stopwatch: press either pad to start, again
 * to stop, again to clear to zero. Stops by itself at 20 minutes. Nothing is
 * kept: every visit starts from 0:00.00.
 */
export class Stopwatch {
    private state: 'ready' | 'running' | 'stopped' = 'ready';
    private startedAt = 0;
    private elapsed = 0;
    private display: TimerDisplay;

    constructor(display: TimerDisplay) {
        this.display = display;
    }

    press() {
        if (this.state === 'ready') {
            this.state = 'running';
            this.startedAt = performance.now();
        } else if (this.state === 'running') {
            this.elapsed = Math.min(CAP, performance.now() - this.startedAt);
            this.state = 'stopped';
        } else {
            this.elapsed = 0;
            this.state = 'ready';
        }
        this.display.show(this.elapsed);
        return this.state;
    }

    update() {
        if (this.state !== 'running') return;
        this.elapsed = performance.now() - this.startedAt;
        if (this.elapsed >= CAP) {
            this.elapsed = CAP;
            this.state = 'stopped';
        }
        this.display.show(this.elapsed);
    }
}

/** Original unbranded timer, in mm. All details are geometry, with no image maps. */
export default function createCubingTimer() {
    const timer = new THREE.Group(); timer.name = 'OriginalCubingTimer';
    const material = (name: string, color: number, roughness = .65, metalness = 0) => {
        const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness, metalness });
        m.name = name; return m;
    };
    const rubber = material('Soft black underside', 0x191d20, .95);
    const casing = material('Graphite blue moulded shell', 0x485866, .57);
    const trim = material('Recessed seams and display surround', 0x222a30, .6);
    const metal = material('Satin hand sensors', 0x9da9b0, .42, .65);
    const keys = material('Ivory button caps', 0xd0d4cb, .65);
    const lcd = material('Unlit olive LCD', 0xa6b89a, .85);
    const ink = material('LCD segments and legends', 0x29372e, .9);
    const indicator = material('Muted amber power key', 0xb49762, .55);
    const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
    // Bake all transforms before batching. r137 Box3 cannot account for instance
    // offsets; ordinary meshes keep grounding, clearance and ray picking exact.
    const part = (geometry: THREE.BufferGeometry, finish: THREE.Material, x = 0, y = 0, z = 0, rx = 0) => {
        const matrix = new THREE.Matrix4().makeRotationX(rx); matrix.setPosition(x,y,z);
        geometry.applyMatrix4(matrix);
        const list = batches.get(finish) || []; list.push(geometry); batches.set(finish,list);
    };
    const rounded = (w: number, h: number, r: number) => {
        const s = new THREE.Shape(), x = -w/2, y = -h/2;
        s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r);
        s.lineTo(x+w,y+h-r); s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
        s.lineTo(x+r,y+h); s.quadraticCurveTo(x,y+h,x,y+h-r);
        s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y); return s;
    };
    // Broad rounded sensor wings taper into a narrower central waist. This is
    // an original silhouette rather than the outline of a commercial timer.
    const outline = () => {
        const s = new THREE.Shape();
        s.moveTo(-132,-24); s.bezierCurveTo(-147,8,-126,43,-96,43);
        s.bezierCurveTo(-60,43,-54,27,-32,28); s.quadraticCurveTo(0,33,32,28);
        s.bezierCurveTo(54,27,60,43,96,43); s.bezierCurveTo(126,43,147,8,132,-24);
        s.bezierCurveTo(123,-46,103,-45,80,-40); s.quadraticCurveTo(51,-30,36,-35);
        s.quadraticCurveTo(0,-48,-36,-35); s.quadraticCurveTo(-51,-30,-80,-40);
        s.bezierCurveTo(-103,-45,-123,-46,-132,-24); return s;
    };
    const extrude = (shape: THREE.Shape, depth: number, bevel: number) => new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel,
        bevelSegments: 2, steps: 1, curveSegments: 7,
    });
    part(extrude(outline(), 3, 1),rubber,0,2,0,-Math.PI/2);
    const shell = extrude(outline(), 9, 2); shell.scale(.985,.985,1);
    part(shell,casing,0,7,0,-Math.PI/2);
    [-91,91].forEach(x => {
        // A dark moulded collar, inset metal disc and two concentric tool lines.
        part(new THREE.CylinderGeometry(32,34,3,40),trim,x,18,0);
        part(new THREE.CylinderGeometry(27.5,28,1.6,40),metal,x,20.2,0);
        [23.8,25.5].forEach(r => part(new THREE.TorusGeometry(r,.22,4,40),trim,x,21.1,0,Math.PI/2));
        // Low rubber ribs outside the discs are tactile, not printed decoration.
        [-1,1].forEach(side => [-10,-5,0,5,10].forEach(z => {
            part(new THREE.BoxGeometry(1.1,.65,2.5),rubber,x+side*30.5,19.5,z);
        }));
        // Recessed screw seats and a tiny slotted head at the wing tips.
        part(new THREE.CylinderGeometry(2.2,2.2,.3,12),trim,x,17.9,34);
        part(new THREE.CylinderGeometry(1.3,1.3,.35,12),metal,x,18.1,34);
        part(new THREE.BoxGeometry(1.8,.12,.35),trim,x,18.32,34);
    });
    // A pitched instrument housing faces the person at the open drawer. Its LCD
    // sits within a raised lip; a narrow secondary rule reads as the status row.
    const pitch = THREE.MathUtils.degToRad(7);
    const instrument = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
        g.translate(x,y,z); part(g,m,0,21,-7,pitch);
    };
    instrument(extrude(rounded(85,43,5),5,1).rotateX(-Math.PI/2),trim,0,0,0);
    instrument(new THREE.BoxGeometry(72,.6,28),lcd,0,6.1,-1);
    // The digits are a live seven-segment readout (TimerDisplay), drawn on the
    // LCD just above its surface; the status-row legends stay geometry.
    instrument(new THREE.BoxGeometry(8,.12,.5),ink,-25,6.5,-12);
    [20,23,26].forEach(x => instrument(new THREE.BoxGeometry(1.5,.12,1.6),ink,x,6.5,-12));
    // Three distinct physical buttons in recessed seats: power / mode / reset.
    [-16,0,16].forEach((x,i) => {
        part(new THREE.CylinderGeometry(5.3,5.3,.6,20),trim,x,17.7,24);
        part(new THREE.CylinderGeometry(3.9,4.3,1.8,20),i===0?indicator:keys,x,18.7,24);
    });
    part(new THREE.TorusGeometry(1.6,.25,4,16,Math.PI*1.65),ink,-16,19.66,24,Math.PI/2);
    part(new THREE.BoxGeometry(.45,.12,1.7),ink,-16,19.7,22.6);
    part(new THREE.BoxGeometry(2.5,.12,.5),ink,0,19.7,24);
    part(new THREE.BoxGeometry(.5,.12,2.5),ink,16,19.7,24);
    part(new THREE.BoxGeometry(2.5,.12,.5),ink,16,19.7,24);
    // Four contact feet keep the casing off the fabric, grounded at y=0.
    [-103,103].forEach(x => [-24,24].forEach(z => part(new THREE.CylinderGeometry(7,7,2,16),rubber,x,1,z)));
    batches.forEach((geometries,finish) => {
        const positions: number[] = [], normals: number[] = [], indices: number[] = [];
        geometries.forEach(g => {
            const p=g.getAttribute('position'), n=g.getAttribute('normal'), offset=positions.length/3;
            for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));}
            if(g.index) for(let i=0;i<g.index.count;i++) indices.push(g.index.getX(i)+offset);
            else for(let i=0;i<p.count;i++) indices.push(i+offset);
            g.dispose();
        });
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
        geometry.setIndex(indices); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
        const mesh=new THREE.Mesh(geometry,finish); mesh.name=finish.name;
        mesh.castShadow=true; mesh.receiveShadow=true; timer.add(mesh);
    });
    const display = new TimerDisplay();
    timer.add(display.mesh);
    timer.userData.stopwatch = new Stopwatch(display);
    return timer;
}
