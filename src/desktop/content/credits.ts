/**
 * Content of the Credits app. Edit freely: `madeHere` is what was made for
 * this portfolio; the other lists credit outside work, with links to where it
 * came from. Keep every outside asset listed here and in ASSETS.md.
 */

export type CreditLink = { label: string; url: string };

export type OutsideCredit = {
    name: string;
    /** Who made it */
    by?: string;
    byUrl?: string;
    /** e.g. 'CC BY 4.0' */
    license?: string;
    licenseUrl?: string;
    /** Where it came from */
    source: string;
    /** Optional note on what was changed or on trademarks; shown on request */
    notes?: string;
};

export type MadeHere = { title: string; text: string };

const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';
const CC_BY_NC_SA = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';

export const inspirationDescription = 'The original inspiration for this interactive workspace and its technical foundations. This portfolio builds upon that concept with its own environment, visual identity, Windows 7-inspired desktop, personal interests and interactions.';

export const madeHere: MadeHere[] = [
    {
        title: 'The Windows 7-style desktop',
        text: 'The window manager, taskbar, Start menu and Aero-style chrome were built for this portfolio. Applications include File Explorer with its virtual filesystem, Command Prompt, Projects, Experience, Who Am I?, Resume, Contact, Wallpaper Studio, Credits and a System Monitor that reads live renderer statistics.',
    },
    {
        title: 'Icons, wallpapers and the Minecraft-inspired theme',
        text: 'The desktop icons and Aero Arcs are drawn in SVG. Deep Water, Warm Dusk and Graphite use CSS. The Minecraft-inspired theme includes a custom pixel landscape and desktop character.',
    },
    {
        title: 'The room and its finish',
        text: 'The studio wall, floor, baseboard, walnut desktop finish and poster mounts were made for this scene, along with the golden-hour lighting, soft window and contact shadows, airborne dust, coffee mug and animated steam.',
    },
    {
        title: 'Desk details and interactions',
        text: 'Custom work includes both sliding drawer interactions, the liners and mousepad, the speedcubing timer and personal-best panel, the desk hotspots, and synthesized interaction sounds. The drawer fronts use the inherited desk finish.',
    },
    {
        title: 'Wiring, moon lamp and LCD finish',
        text: 'The cables, plugs and floor power strip are procedural. The moon lamp uses custom geometry, materials and levitation animation with credited NASA lunar maps. The laptop’s matte LCD finish responds to the window light and viewing angle.',
    },
    {
        title: 'The Who Am I? page, words and photographs',
        text: 'The page design, personal story, project and experience write-ups, and personal photographs are Surya K’s own.',
    },
];

export const inspiration: OutsideCredit[] = [
    {
        name: 'Website idea and 3D scene foundation',
        by: 'Henry Heffernan',
        byUrl: 'https://henryheffernan.com/',
        license: 'MIT License',
        licenseUrl: 'https://github.com/henryjeff/portfolio-website/blob/master/LICENSE.md',
        source: 'https://github.com/henryjeff/portfolio-website',
        notes: 'The project adapts the original application scaffold, resource loading, rendering, camera controls and mixed WebGL/CSS3D screen. Copyright 2024 Henry Heffernan. The desk model and its baked texture also come from the original repository. The baked texture was cleaned and the desktop surface refinished. Asset redistribution rights are unconfirmed.',
    },
];

export const models: OutsideCredit[] = [
    {
        name: 'LEGO 10295 Porsche 911 (Turbo)',
        by: 'Sleepy Sea Otter',
        byUrl: 'https://sketchfab.com/sleepyseaotter',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52',
        notes: 'Changed: stud logos and hidden parts removed, simplified, meshes merged by colour, colours adjusted, re-scaled. LEGO is a trademark of the LEGO Group; Porsche and the Porsche crest are trademarks of Dr. Ing. h.c. F. Porsche AG. This site is not affiliated with or endorsed by either.',
    },
    {
        name: 'Headphone with stand',
        by: 'Halil Kantarci',
        byUrl: 'https://sketchfab.com/halilkantarci',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/headphone-with-stand-4ffedc9bffad4a549f6e0a46b0f92b05',
        notes: 'Changed: geometry simplified, shared earcup finish, optional layers removed, textures reduced, grounded at 300 mm tall.',
    },
    {
        name: 'Laptop Dell Latitude 5400',
        by: 'Yolala1232',
        byUrl: 'https://sketchfab.com/Yolala1232',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/laptop-dell-latitude-5400-c3dfc53a600e427c9db9be83aec9860d',
        notes: 'Materials were converted and simplified, meshes merged, stickers and screen artwork removed, and the model rescaled. The site adjusts the roughness of the casing and keys and adds a live desktop with a matte LCD overlay. Dell is a trademark of Dell Inc.',
    },
    {
        name: 'Speaker Bookshelf V2 - Optimized',
        by: 'rendysix',
        byUrl: 'https://sketchfab.com/ironmenleader',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/speaker-bookshelf-v2-optimized-cbb87dee55e84a389cbccb4ddc0036e0',
        notes: 'Changed: materials adjusted, meshes merged, textures downsampled, re-scaled.',
    },
    {
        name: 'Computer mouse A4Tech bloody V7',
        by: 'Prokyovec',
        byUrl: 'https://sketchfab.com/fipro333',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/computer-mouse-a4tech-bloody-v7-69e3f3ec5cc44b14afaa85c53db09c1f',
        notes: 'Changed: transforms baked, grounded at 125 mm long, geometry simplified from 136,520 to 40,400 triangles, similar plastics shared.',
    },
    {
        name: 'Office Chair Modern',
        by: 'thethieme',
        byUrl: 'https://sketchfab.com/thethieme',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/office-chair-modern-675f34f7304e4d92812a41e9750539aa',
        notes: 'Changed: transforms baked, true size, turned to face the desk and grounded, textures reduced.',
    },
    {
        name: "Rubik's Cubes Solved And Unsolved",
        by: 'Default Digital',
        byUrl: 'https://sketchfab.com/defaultdigital',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/rubiks-cubes-solved-and-unsolved-4906dda419924335b02332c69adb3d38',
        notes: 'Changed: only the solved 2x2, 3x3 and 4x4 kept, normalized to 50, 56 and 60 mm edges, merged with vertex colours.',
    },
    {
        name: 'Notepad',
        by: 'FractalSpace',
        byUrl: 'https://sketchfab.com/fractalspace',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/notepad-ece41dfea050460d962b09a2c2596147',
        notes: 'Converted to millimetres, grounded and batched by material. The source texture resolution was retained.',
    },
    {
        name: "Standard Mirror Rubik's Cube (Silver)",
        by: 'SonnyG1',
        byUrl: 'https://sketchfab.com/SonnyG1',
        license: 'CC BY-NC-SA 4.0',
        licenseUrl: CC_BY_NC_SA,
        source: 'https://sketchfab.com/3d-models/standard-mirror-rubiks-cube-silver-7d3e55b0dbc84a50bc6449f05a1f34e3',
        notes: 'Rescaled, grounded and batched by material, with two source maps resized. The adapted model is shared under the same NonCommercial–ShareAlike licence.',
    },
    {
        name: 'Megaminx',
        by: 'SonnyG1',
        byUrl: 'https://sketchfab.com/SonnyG1',
        license: 'CC BY-NC-SA 4.0',
        licenseUrl: CC_BY_NC_SA,
        source: 'https://sketchfab.com/3d-models/megaminx-d73b5fe48c4d481da66cdf24ee02708d',
        notes: 'Converted to millimetres and consolidated from 195 meshes to 13 material batches. Unused UVs were removed. The adapted model is shared under the same NonCommercial–ShareAlike licence.',
    },
    {
        name: 'Digital Camera',
        by: 'xxseany',
        byUrl: 'https://sketchfab.com/xxseany',
        license: 'CC BY 4.0',
        licenseUrl: CC_BY,
        source: 'https://sketchfab.com/3d-models/digital-camera-1fc28e2367594229a9f1f2e586a8cff3',
        notes: 'Rescaled, rotated lens-up and batched by material. Three textures were resized and the LCD emission was removed.',
    },
    {
        name: 'Potted palm and fern · Loft (13) Living Room Interior',
        by: 'dasy444',
        byUrl: 'https://sketchfab.com/dasy444',
        license: 'Sketchfab Standard',
        licenseUrl: 'https://sketchfab.com/licenses',
        source: 'https://sketchfab.com/3d-models/loft-13-living-room-interior-cfc0e5806d14415d9e9adaa08a59ddcf',
        notes: 'Two plants and their pots were extracted from the room, batched by material and positioned independently. The cutout foliage and three full-resolution textures were retained. Permission to distribute the extractable GLB is unconfirmed.',
    },
];

export const texturesAndFonts: OutsideCredit[] = [
    {
        name: 'CGI Moon Kit lunar maps',
        by: 'NASA’s Scientific Visualization Studio',
        license: 'NASA media guidelines',
        licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
        source: 'https://svs.gsfc.nasa.gov/4720/',
        notes: 'Visualization by Ernie Wright, science by Noah Petro. The lamp uses the LROC colour map and a tangent-space normal map made from LOLA elevation data.',
    },
    {
        name: 'Inter Tight',
        by: 'The Inter Project Authors',
        license: 'SIL OFL 1.1',
        licenseUrl: 'https://github.com/google/fonts/blob/main/ofl/intertight/OFL.txt',
        source: 'https://github.com/rsms/inter-tight',
        notes: 'Self-hosted Latin-subset WOFF2 served by Google Fonts.',
    },
    {
        name: 'JetBrains Mono',
        by: 'The JetBrains Mono Project Authors',
        license: 'SIL OFL 1.1',
        licenseUrl: 'https://github.com/google/fonts/blob/main/ofl/jetbrainsmono/OFL.txt',
        source: 'https://github.com/JetBrains/JetBrainsMono',
        notes: 'Self-hosted Latin-subset WOFF2 served by Google Fonts.',
    },
];

export const posters: OutsideCredit[] = [
    { name: 'Ferrari F40 poster', source: 'https://in.pinterest.com/pin/1003176885757825280/' },
    { name: 'BMW E30 M3 poster', source: 'https://in.pinterest.com/pin/899312619346044827/' },
    { name: 'Porsche 911 poster', source: 'https://in.pinterest.com/pin/1003247254494803816/' },
    { name: 'Imperial Star Destroyer poster', source: 'https://www.pinterest.com/pin/559853797398470802/' },
    { name: 'Ghost of Tsushima poster', source: 'https://www.pinterest.com/ideas/ghost-of-tsushima-logo-no-background/946215481571/' },
    { name: 'Resident Evil 4 poster', source: 'https://in.pinterest.com/pin/1031535489645022539/' },
    { name: 'Blue Orchid poster', source: 'https://in.pinterest.com/pin/1108096683334616913/' },
    { name: 'Tsubaki poster', source: 'https://in.pinterest.com/pin/909304981044055269/' },
];

export const wallpapers: OutsideCredit[] = [
    { name: 'Windows 7 Default (Img0)', by: 'Chuck Anderson and Erik Attkisson', source: 'https://nopattern.com/Microsoft-Windows-7', notes: 'Created for Microsoft Windows 7. The artwork includes the Windows logo.' },
    { name: 'Autumn Leaves (Img6)', by: 'Will Austin', source: 'https://willaustinphoto.com/microsoft-windows-7-wallpaper/' },
    { name: 'Sky Turtle (Img19)', by: 'Yuko Kondo', source: 'https://yukokondo.com/', notes: 'Created for Microsoft Windows 7. Stored as img1.jpg in this portfolio.' },
];

export const libraries = 'Three.js, React, React DOM, Framer Motion, Tween.js, bezier-easing, lil-gui, stats.js and meshoptimizer (MIT).';
