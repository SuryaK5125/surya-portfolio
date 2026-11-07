import { Contact } from './types';

// Professional contact methods only. Never add phone numbers, home addresses
// or institutional/employee IDs.
export const contact: Contact = {
    // TODO(Surya): e.g. { user: 'name', domain: 'example.com' }
    email: null,

    // TODO(Surya): fill in the URLs (and optional display handles), or
    // remove rows you don't want shown.
    links: [
        { label: 'GitHub', url: null },
        { label: 'LinkedIn', url: null },
    ],

    note: '',
};
