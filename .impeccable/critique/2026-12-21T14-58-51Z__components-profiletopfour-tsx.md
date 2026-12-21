---
target: Top 4 picker compared with show detail pages
total_score: 22
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:C:\\Users\\sweet\\OneDrive\\Documentos\\GitHub\\showboxd\\components\\profileTopFour.tsx"
target_fingerprint: "sha256:13f98e475b7d503bbe6c94cbc8ac16aa7ed038c72ac2a7edeb80f0e4783c41fc"
target_path: "C:\\Users\\sweet\\OneDrive\\Documentos\\GitHub\\showboxd\\components\\profileTopFour.tsx"
timestamp: 2026-12-21T14-58-51Z
slug: components-profiletopfour-tsx
---
Method: dual-agent (design_review and detector_review)

The public Top 4 shelf looks like Showboxd. The picker loses the show's identity when it replaces posters with plain title rows, and editing a full Top 4 is harder than choosing the initial four. The show detail page uses 2:3 posters with inset rings as visual anchors, and its log dialog gives Save a clear primary treatment. Browse search provides a matching control pattern.

| Heuristic | Score | Evidence |
|---|---:|---|
| System status | 2 | Pending and empty states exist. Capacity and saved state lack clear feedback. |
| Match with the real world | 3 | Add, remove, and order are familiar. The editing surface hides visible positions. |
| User control | 3 | Cancel and labelled reorder controls work. Replacing a full list takes extra steps. |
| Consistency | 2 | The public shelf shares Showboxd's visual language. The picker uses generic form rows. |
| Error prevention | 3 | Duplicate picks and a fifth entry are blocked. Saving an empty selection looks like any other save. |
| Recognition | 2 | Results show the year. Selected rows lose both artwork and year. |
| Efficiency | 1 | Finding several shows requires repeated searches. Full-list replacement requires removal and reordering. |
| Minimalist design | 2 | Reorder, remove, and Add controls compete across repeated rows. |
| Error recovery | 3 | Search and save failures keep the draft available for retry. |
| Contextual help | 1 | Empty and full states give little guidance on choosing or replacing shows. |
| Total | 22/40 | Acceptable |

The owner-only editing entry, public placement above the shelves, duplicate prevention, and cancellable draft work well. The largest shift in cognitive load occurs after searching, when the user may see several repeated Add actions and up to twelve reorder and removal controls at once. The first pick should feel like assembling the public shelf. Today the fourth pick abruptly removes the result list.

1. P1. Keep poster identity while editing. Use four 2:3 positions with the existing inset ring, and add poster thumbnails beside title and year in results. Suggested command is impeccable layout.
2. P1. Make replacement explicit. The fourth pick disables search and removes results. Show remaining capacity and let the owner replace a chosen position. Suggested command is impeccable harden.
3. P2. Match Showboxd's action hierarchy. Use the rounded search field from Browse and the solid pill Save from the show log. Lower the emphasis on reorder and removal while keeping usable targets. Suggested command is impeccable polish.
4. P2. Preserve keyboard focus and feedback. Focus search when editing starts, move focus predictably when the fourth Add disappears, announce changes, and return focus to the edit trigger on exit. Suggested command is impeccable harden.

First-time owners may see Save before understanding how to fill the shelf. Mobile users must fit long titles beside three controls and navigate a nested results list. Keyboard users have labelled reorder arrows, but focus can disappear after the fourth pick. A search-specific input and keyboard hint are smaller ways to match Browse.

Should editing begin from four visible poster positions or from one catalog search? Should the next pass cover visual alignment only or visual alignment plus replacement and focus behavior?

The CLI detector reported zero mechanical findings. Source was the basis for judging the owner-only picker.
