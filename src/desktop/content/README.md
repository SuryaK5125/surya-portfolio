# Desktop content

Everything visitors read on the desktop comes from these files. Edit them, and the apps update with no UI changes.

| File | App |
|---|---|
| `profile.ts` | **Who Am I?**, plus the name in the taskbar and the 3D overlay. `headline` also shows in the overlay; it falls back to "Portfolio" while empty. |
| `projects.ts` | **Projects**: list and detail (architecture, technologies, results, GitHub/demo links) |
| `experience.ts` | **Experience** timeline, also summarised in **Resume** |
| `resume.ts` | **Resume**: PDF download and skills |
| `contact.ts` | **Contact**: email and profile links |

The field types are documented in `types.ts`.

## Placeholders
- Template entries carry `placeholder: true`, which shows a "Placeholder" tag. Remove the flag once an entry holds real content.
- Empty fields (`''`, `[]`, `null`) show a short hint telling you which file to edit.

## Adding your photo and resume
1. Put the files in `static/desktop/`, which is served at `/desktop/`:
   - `static/desktop/photo.jpg`: a real photograph of you (no AI-generated or AI-edited images). About 800 px on the long edge is plenty.
   - `static/desktop/resume.pdf`: the public version, with **no phone number, home address, date of birth or institutional/employee IDs**.
2. Strip metadata before adding them, for example:
   - `exiftool -all= static/desktop/photo.jpg`
   - `qpdf --remove-info --remove-metadata resume-original.pdf static/desktop/resume.pdf` (qpdf 11+), or re-export the PDF with its document properties cleared
3. Point the content at them:
   - `profile.ts` → `photo: { src: 'photo.jpg', alt: 'Portrait of Surya K' }`
   - `resume.ts` → `file: 'resume.pdf'`
4. Record both files in [ASSETS.md](../../../ASSETS.md).

## Links
Only `https:`, `http:` and `mailto:` URLs are rendered. Anything else is treated as not provided. External links open in a new tab.
