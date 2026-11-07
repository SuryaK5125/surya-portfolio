import React from 'react';
import type { AppId } from './registry';

export type DesktopContextValue = {
    openApp: (id: AppId) => void;
    /** Phone-sized layout: full-screen windows, no dragging. */
    compact: boolean;
};

export const DesktopContext = React.createContext<DesktopContextValue>({
    openApp: () => undefined,
    compact: false,
});
