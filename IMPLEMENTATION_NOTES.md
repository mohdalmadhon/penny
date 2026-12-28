# Implementation Notes

> Fill this in as part of your submission. 1–2 pages, bullet points are fine. Delete these
> instructions before submitting.

## 1. What I changed

### Bugs fixed

- **Diff showed changed items as "unchanged"** (`src/components/diff.util.ts`)
  - **Cause:** `computeDiff` only checked if the price had changed.
  - **Fix:** it now checks both the price and the quantity.

- **List Filter does work now** (`src/components/cr-list/cr-list-component.ts`)
  - **Cause** `visibleRows` function always returned all the rows avilable
  - **fix** now it filter by status or return all if selected
-

### Features Added
- **Message when the filter has no results** (`src/components/cr-list/cr-list.component.html`)
  - Shows "No change requests with this status" instead of an empty table.

## 2. Component & state model
<!-- The screens, the view-state each component exposes, and how data flows from the mock API into the
template. -->

-

## 3. Invariants I keep
<!-- Which properties the UI guarantees, and where in the component/template each is enforced. -->

| Invariant | How / where |
|---|---|

## 4. Testing strategy
<!-- What you tested (component/DOM vs pure) and why; what you deliberately skipped given the budget. -->

-

## 5. Assumptions
<!-- Where the requirements left room for interpretation, the calls you made and why. -->

-

## 6. Where I used AI
-

## 7. What I'd improve with more time
-
