import React from 'react';
import { APPS } from '../registry';
import type { AppId } from '../registry';

type StartMenuProps = {
    owner: string;
    onOpen: (id: AppId) => void;
};

const StartMenu: React.FC<StartMenuProps> = ({ owner, onOpen }) => {
    const main = APPS.filter((app) => app.onDesktop);
    const extra = APPS.filter((app) => !app.onDesktop);

    const item = (app: typeof APPS[number]) => (
        <button
            key={app.id}
            role="menuitem"
            className="dsk-menu-item"
            onClick={() => onOpen(app.id)}
        >
            <app.Icon size={20} />
            <span>{app.title}</span>
        </button>
    );

    return (
        <div className="dsk-menu" role="menu" aria-label="Start menu">
            <div className="dsk-menu-header">
                <span className="dsk-avatar" aria-hidden="true">
                    {owner.charAt(0)}
                </span>
                <div>
                    <strong>{owner}</strong>
                    <small>Personal workspace</small>
                </div>
            </div>
            <div className="dsk-menu-apps">
                {main.map(item)}
                <hr />
                {extra.map(item)}
            </div>
        </div>
    );
};

export default StartMenu;
