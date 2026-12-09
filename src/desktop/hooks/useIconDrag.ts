import React, { useCallback, useEffect, useRef, useState } from 'react';

type Offset = { x: number; y: number };
type Drag = {
    id: string;
    pointerId: number;
    startX: number;
    startY: number;
    from: Offset;
    /** The icon's untranslated box and the desktop surface, for clamping. */
    base: DOMRect;
    surface: DOMRect;
    moved: boolean;
};

// Movement before a press counts as a drag rather than a click
const DRAG_THRESHOLD = 5;

/**
 * Drag desktop icons anywhere on the desktop, like rearranging icons on a
 * real desktop. Positions live only in memory: a page refresh, or leaving
 * the laptop in the 3D scene, puts every icon back in its default place.
 * Nothing is stored. Disabled on the compact (phone) layout, where touch
 * must stay a tap.
 */
export function useIconDrag(enabled: boolean) {
    const [offsets, setOffsets] = useState<Record<string, Offset>>({});
    const drag = useRef<Drag | null>(null);

    const reset = useCallback(() => {
        drag.current = null;
        setOffsets({});
    }, []);

    // Leaving the laptop in the 3D scene (same-origin parent) resets the layout
    useEffect(() => {
        if (window.parent === window) return;
        let parentDocument: Document | null = null;
        try {
            parentDocument = window.parent.document;
        } catch {
            return;
        }
        parentDocument.addEventListener('leftMonitor', reset);
        return () => parentDocument?.removeEventListener('leftMonitor', reset);
    }, [reset]);

    // The phone layout always shows the default grid
    useEffect(() => {
        if (!enabled) reset();
    }, [enabled, reset]);

    /** Swallows the click that ends a drag, so the drop neither opens the app nor plays a tap. */
    const swallowNextClick = () => {
        const stop = (event: MouseEvent) => {
            event.stopPropagation();
            event.preventDefault();
        };
        window.addEventListener('click', stop, { capture: true, once: true });
        // A drop outside the icon produces no click: don't eat the next real one
        window.setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0);
    };

    const bind = (id: string) => {
        const offset = offsets[id];
        return {
            style: offset
                ? ({ position: 'relative', zIndex: 2, transform: `translate(${offset.x}px, ${offset.y}px)` } as React.CSSProperties)
                : undefined,
            'data-dragging': drag.current?.id === id && drag.current.moved ? 'true' : undefined,
            onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
                if (!enabled || event.button !== 0 || !event.isPrimary) return;
                const from = offsets[id] || { x: 0, y: 0 };
                const box = event.currentTarget.getBoundingClientRect();
                const surface = event.currentTarget.closest('.dsk-surface')?.getBoundingClientRect();
                if (!surface) return;
                drag.current = {
                    id,
                    pointerId: event.pointerId,
                    startX: event.clientX,
                    startY: event.clientY,
                    from,
                    base: new DOMRect(box.x - from.x, box.y - from.y, box.width, box.height),
                    surface,
                    moved: false,
                };
            },
            onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
                const current = drag.current;
                if (!current || current.id !== id || current.pointerId !== event.pointerId) return;
                const dx = event.clientX - current.startX;
                const dy = event.clientY - current.startY;
                if (!current.moved) {
                    if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
                    current.moved = true;
                    try {
                        event.currentTarget.setPointerCapture(event.pointerId);
                    } catch {
                        // The pointer already ended (e.g. a cancelled touch): drag without capture
                    }
                }
                const { base, surface } = current;
                const x = Math.min(Math.max(current.from.x + dx, surface.left - base.left), surface.right - base.right);
                const y = Math.min(Math.max(current.from.y + dy, surface.top - base.top), surface.bottom - base.bottom);
                setOffsets((previous) => ({ ...previous, [id]: { x, y } }));
            },
            onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
                const current = drag.current;
                if (!current || current.pointerId !== event.pointerId) return;
                if (current.moved) swallowNextClick();
                drag.current = null;
            },
            onPointerCancel: () => {
                drag.current = null;
            },
        };
    };

    return { bind, reset };
}
