# 008 Editor Navigation and Card Layout

Status: implemented. Awaiting review in the browser.

## Goal
Move the section navigation from a tab bar into a collapsible left drawer, keep question cards at one fixed height, and make delete a confirmed action on a circular X button.

Design references: `07_frontend_structure.md` (atoms, molecules, organisms, three-file rule), `08_styling_tokens.md`, `09_guardrails.md`, `plan/wip/007_editor_question_carousel.md`.

## Scope
In scope:
- A left navigation drawer, collapsible, opened and closed with a hamburger button at the top left. It collapses to nothing on narrow screens.
- Question cards have one fixed height, set to the height of a true/false card. The multiple-choice options scroll inside the card. The Add option and Remove option buttons sit at the bottom of that scrolling area.
- Delete moves from a footer button to a circular X button at the top right of the card. Deleting asks for confirmation in a modal first.

Out of scope:
- Changes to the data model, the validation rules, or the game.
- Dark theme and brand colours.

## Decisions
1. **Drawer.** antd `Layout.Sider` with the hamburger in the header. On narrow screens (below antd's `md` breakpoint) it starts collapsed.
2. **Card height.** One token, `$size-question-card`, sets the height of every card. Its value is an estimate of a true/false card's height. Tune it in the browser.
3. **Delete.** A circular atom (`UICircleButton`) holds the X icon. The confirmation is a modal organism (`UIConfirmModal`). Nothing is removed until the editor confirms. The change still saves only when the editor presses Save.

## Steps
- [x] Tokens: `$size-question-card`, `$size-circle-button`, `$size-nav-width`.
- [x] Atom `UICircleButton` with tests.
- [x] Organism `UIConfirmModal` with tests.
- [x] `UIAppShell` uses a collapsible left sider with a hamburger toggle. Tests updated.
- [x] `UIQuestionCard` has a fixed height, an X delete button in the header, and no footer. Tests updated.
- [x] `UIQuestionFields` scrolls the multiple-choice options, with the add and remove buttons at the bottom of the scroll area.
- [x] `UIQuestionCarousel` asks for confirmation before deleting. Tests updated.
- [ ] Browser check on a phone and a desktop: drawer opens and closes, card heights match, options scroll, delete asks first.
