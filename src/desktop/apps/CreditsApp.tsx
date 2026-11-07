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
