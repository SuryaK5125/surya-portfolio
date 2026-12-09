/** Editable event names and Ao5 records. Use null for an untimed event. */
export const cubingPersonalBests: { format: string; records: { event: string; time: string | null }[] } = {
    format: 'Ao5',
    records: [
        { event: '2\u00d72', time: '13.62 s' },
        { event: '3\u00d73', time: '33.59 s' },
        { event: '4\u00d74', time: '2:41.31' },
        { event: 'Megaminx', time: '11:24.41' }, // Temporary, pending confirmation.
        { event: 'Mirror Cube', time: null },
    ],
};
