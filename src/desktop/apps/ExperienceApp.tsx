import React from 'react';
import { experience } from '../content/experience';
import { Bullets, Chips, Hint, PlaceholderTag } from '../components/ui';

const ExperienceApp: React.FC = () => {
    if (experience.length === 0) {
        return (
            <div className="dsk-pane">
                <Hint>Add experience in src/desktop/content/experience.ts</Hint>
            </div>
        );
    }

    return (
        <div className="dsk-pane">
            <ol className="dsk-timeline">
                {experience.map((item) => (
                    <li key={item.id} className="dsk-timeline-item">
                        <header>
                            <h2>
                                {item.role}
                                <PlaceholderTag show={item.placeholder} />
                            </h2>
                            <p className="dsk-meta">
                                {item.organization} · {item.period}
                            </p>
                        </header>
                        {item.summary && <p>{item.summary}</p>}
                        {item.responsibilities.length > 0 && (
                            <Bullets items={item.responsibilities} />
                        )}
                        {item.technologies && item.technologies.length > 0 && (
                            <Chips items={item.technologies} />
                        )}
                    </li>
                ))}
            </ol>
        </div>
    );
};

export default ExperienceApp;
