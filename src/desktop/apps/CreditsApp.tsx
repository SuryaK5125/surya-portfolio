import React from 'react';
import { profile } from '../content/profile';
import { ExternalLink, Section } from '../components/ui';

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
                Desk and chair (temporary): from Henry Heffernan's portfolio
                (MIT License).
            </p>
            <p className="dsk-muted">
                The fragrance display is a temporary placeholder.
            </p>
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
