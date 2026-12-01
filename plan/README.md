# Plan Conventions

Plans turn the design docs in `design/` into implementation steps.

## Folders
- `wip/`: plans in progress.
- `completed/`: plans where every step is checked off.

## Naming
- Plans are numbered in creation order, starting at `000`: `000_plan_name.md`, then `001_plan_name.md`, `002_plan_name.md`, and so on.
- Use lowercase words joined by underscores for the name part.
- Numbers are never reused, even if a plan is abandoned.

## Format
Each plan has:
1. **Goal:** One or two sentences, linked to the design docs it implements.
2. **Scope:** What is in and out of this plan.
3. **Steps:** A checklist. Each step is small enough to finish and verify in one sitting.
4. **Verification:** How the work is confirmed (tests, manual check, or both).

Example step format:
```
- [ ] Create `client/src/components/atoms/UIButton/` with `UIButton.tsx`, `UIButton.test.tsx`, `UIButton.scss`
- [x] Add `$space-*` tokens to `styles/tokens/_spacing.scss`
```

## Workflow
1. Create a new plan in `wip/` from the next free number.
2. Work through the steps in order. Check off each step when it is done and verified.
3. When every step is checked, move the file from `wip/` to `completed/`. Do not change its number or name.
4. Only one plan should be active in `wip/` at a time unless the user asks otherwise.
5. If a design doc changes while a plan is in progress, update the design doc in the same change and note it in the plan.
