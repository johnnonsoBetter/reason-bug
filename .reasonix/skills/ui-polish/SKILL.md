---
name: ui-polish
description: Redesign or polish a screen or component so it looks sleek and intentional. Use for any UI or styling work.
---

# UI polish

## 1. Look first
Read the screen's code and theme. If the dev server is running, open the page with the
browser tools at 360px and 1440px wide.
If you cannot see images, say so. Never claim a page looks right without seeing it.

## 2. Plan, then wait for approval
- Who uses this screen and the one thing they must do on it
- The five worst problems, ranked
- Colours (4 to 6 hex values), one or two typefaces, type scale, spacing scale
- A short layout sketch

## 3. Build
- One primary action per view. Hierarchy comes from size, weight and space.
- Spacing steps of 4, 8, 12, 16, 24, 32, 48, 64px.
- At most two corner radii and two shadow levels. Prefer space over boxes and borders.
- Body text at least 16px, lines under 75 characters.
- Every control has hover, focus, active, disabled and loading states.
- Every data view has loading, empty and error states.
- Motion only in response to an action, 150 to 250ms, respecting reduced motion.
- Text contrast at least 4.5:1. Touch targets at least 44px.
- Mobile first. No sideways scrolling at 360px.

## 4. Avoid the generic AI look
No gradient washes for decoration, identical card grids, emoji as icons,
all-caps eyebrow labels, or fade-in on every section.

## 5. Check
Reopen the page at both widths, check the console, and fix what you find. Then report.
