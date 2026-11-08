import React from 'react';
import { profile } from '../content/profile';
import { ExternalLink, Section } from '../components/ui';

const deskProps = [
    {"title": "Office Chair Modern", "author": "thethieme", "authorUrl": "https://sketchfab.com/thethieme", "source": "https://sketchfab.com/3d-models/office-chair-modern-675f34f7304e4d92812a41e9750539aa", "modifications": "Transforms baked; true size in millimetres; turned to face the desk and grounded; geometry unchanged; textures reduced from 2048px to 1024px colour and 512px metallic/roughness and normal maps."},
    {"title": "Rubik's Cubes Solved And Unsolved", "author": "Default Digital", "authorUrl": "https://sketchfab.com/defaultdigital", "source": "https://sketchfab.com/3d-models/rubiks-cubes-solved-and-unsolved-4906dda419924335b02332c69adb3d38", "modifications": "Only solved 2x2, 3x3 and 4x4 variants retained; normalized to 50, 56 and 60 mm edges. Original geometry and sticker colours preserved; merged to one material/draw call per cube using vertex colours; positions/normals quantized. No textures."},
    {"title": "Headphone with stand", "author": "Halil Kantarci", "authorUrl": "https://sketchfab.com/halilkantarci", "source": "https://sketchfab.com/3d-models/headphone-with-stand-4ffedc9bffad4a549f6e0a46b0f92b05", "modifications": "Geometry simplified; shared earcup finish; optional clearcoat/specular layers removed; colour maps limited to 1024px, normal and packed maps to 512px; grounded at 300 mm tall."},
    {"title": "Computer mouse A4Tech bloody V7", "author": "Prokyovec", "authorUrl": "https://sketchfab.com/fipro333", "source": "https://sketchfab.com/3d-models/computer-mouse-a4tech-bloody-v7-69e3f3ec5cc44b14afaa85c53db09c1f", "modifications": "Transforms baked; grounded in Y-up millimetres at 125 mm long; geometry simplified from 136,520 to 40,400 triangles; similar matte plastics shared in three material groups. Original colours and emissive logo/wheel retained; no textures."},
];

const CreditsApp: React.FC = () => (
    <div className="dsk-pane">
        <h2>About this site</h2>
        <p>
            {profile.name}'s interactive portfolio: a 3D desk scene with a
            working desktop on its screen.
        </p>

        <Section title="Built on">
            <p>
                The 3D scene builds on Henry Heffernan's open-source portfolio,
                used under the MIT License.{' '}
                <ExternalLink href="https://github.com/henryjeff/portfolio-website">
                    Original project
                </ExternalLink>
            </p>
        </Section>

        <Section title="3D models">
            <p>
                Laptop: “Laptop Dell Latitude 5400” by{' '}
                <ExternalLink href="https://sketchfab.com/Yolala1232">
                    Yolala1232
                </ExternalLink>
                , licensed under{' '}
                <ExternalLink href="http://creativecommons.org/licenses/by/4.0/">
                    CC BY 4.0
                </ExternalLink>
                .{' '}
                <ExternalLink href="https://sketchfab.com/3d-models/laptop-dell-latitude-5400-c3dfc53a600e427c9db9be83aec9860d">
                    Source
                </ExternalLink>
            </p>
            <p className="dsk-muted">
                Modified: materials converted and simplified, meshes merged,
                stickers and screen image removed, re-scaled for this scene.
                Dell is a trademark of Dell Inc.; this site is not affiliated
                with or endorsed by Dell.
            </p>
            <p>
                Speakers: “Speaker Bookshelf V2 - Optimized” by{' '}
                <ExternalLink href="https://sketchfab.com/ironmenleader">
                    rendysix
                </ExternalLink>
                , licensed under{' '}
                <ExternalLink href="http://creativecommons.org/licenses/by/4.0/">
                    CC BY 4.0
                </ExternalLink>
                .{' '}
                <ExternalLink href="https://sketchfab.com/3d-models/speaker-bookshelf-v2-optimized-cbb87dee55e84a389cbccb4ddc0036e0">
                    Source
                </ExternalLink>
            </p>
            <p className="dsk-muted">
                Modified: materials adjusted, meshes merged, textures
                downsampled, re-scaled for this scene.
            </p>
            <p>
                LEGO car: “LEGO 10295 Porsche 911 (Turbo)” by{' '}
                <ExternalLink href="https://sketchfab.com/sleepyseaotter">
                    Sleepy Sea Otter
                </ExternalLink>
                , licensed under{' '}
                <ExternalLink href="http://creativecommons.org/licenses/by/4.0/">
                    CC BY 4.0
                </ExternalLink>
                .{' '}
                <ExternalLink href="https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52">
                    Source
                </ExternalLink>
            </p>
            <p className="dsk-muted">
                Modified: stud logos and hidden parts removed, simplified,
                meshes merged by colour, colours adjusted, re-scaled for this
                scene. LEGO is a trademark of the LEGO Group; Porsche and the
                Porsche crest are trademarks of Dr. Ing. h.c. F. Porsche AG.
                This site is not affiliated with or endorsed by either.
            </p>
            <p>
                Desk (temporary): from Henry Heffernan's portfolio
                (MIT License).
            </p>
            {deskProps.map((asset) => (
                <React.Fragment key={asset.source}>
                    <p>
                        “{asset.title}” by <ExternalLink href={asset.authorUrl}>{asset.author}</ExternalLink>, licensed under{' '}
                        <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>.{' '}
                        <ExternalLink href={asset.source}>Source</ExternalLink>
                    </p>
                    <p className="dsk-muted">Modified: {asset.modifications}</p>
                </React.Fragment>
            ))}
            <p className="dsk-muted">The unbranded speedcubing timer, drawer mechanism, plain liner, mousepad and room surfaces are original scene geometry. No QiYi scan geometry, textures or logos are used. Henry's original desk front and baked texture are retained.</p>
        </Section>

        <Section title="Libraries">
            <p>
                three.js, React, framer-motion, tween.js, bezier-easing,
                lil-gui and stats.js (MIT License).
            </p>
        </Section>

        <Section title="This desktop">
            <p>The interface and icons are original work.</p>
            <p>No analytics or tracking.</p>
        </Section>
    </div>
);

export default CreditsApp;
