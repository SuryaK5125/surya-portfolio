import React, { useContext } from 'react';
import { DesktopContext } from '../context';
import { profile } from '../content/profile';
import { Hint } from '../components/ui';
import { PersonIcon } from '../icons';

const AboutApp: React.FC = () => {
    const { openApp } = useContext(DesktopContext);
    const { name, headline, intro, photo } = profile;

    return (
        <div className="dsk-pane dsk-about">
            <figure className="dsk-photo">
                {photo ? (
                    <img src={photo.src} alt={photo.alt} />
                ) : (
                    <div
                        className="dsk-photo-placeholder"
                        role="img"
                        aria-label="Photo coming soon"
                    >
                        <PersonIcon size={56} />
                        <span>Photo coming soon</span>
                    </div>
                )}
            </figure>

            <div className="dsk-about-text">
                <h2>{name}</h2>
                {headline ? (
                    <p className="dsk-meta">{headline}</p>
                ) : (
                    <Hint>Add a headline in src/desktop/content/profile.ts</Hint>
                )}

                {intro.length > 0 ? (
                    intro.map((paragraph, i) => <p key={i}>{paragraph}</p>)
                ) : (
                    <Hint>
                        Add an introduction in src/desktop/content/profile.ts
                    </Hint>
                )}

                <div className="dsk-actions">
                    <button
                        className="dsk-button is-primary"
                        onClick={() => openApp('resume')}
                    >
                        View resume
                    </button>
                    <button
                        className="dsk-button"
                        onClick={() => openApp('contact')}
                    >
                        Get in touch
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AboutApp;
