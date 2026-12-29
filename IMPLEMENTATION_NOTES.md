# Implementation Notes

> Fill this in as part of your submission. 1–2 pages, bullet points are fine. Delete these
> instructions before submitting.

## 1. What I changed

### Bugs fixed

- **Diff showed changed items as "unchanged"** (`src/components/diff.util.ts`)
  - **Cause:** `computeDiff` only checked if the price had changed.
  - **Fix:** it now checks both the price and the quantity.

- **A changed supplier showed as "unchanged"** (`src/components/diff.util.ts`, `src/components/cr-detail/cr-detail.component.html`)
  - **Cause:** `computeDiff` ignored the description, and the page never showed it. In CR-2 only the description changes ("Widget B" to "Widget B (new supplier)"), so the approver could not see the change.
  - **Fix:** a different description now counts as a change, and the description is shown under Before and After.

- **Users with own-only permission could approve any request** (`src/common/permissions.ts`)
  - **Cause:** the page only checked if the user had any approve permission. It treated `cr_a_u` (own requests) the same as `cr_a_o` (whole org).
  - **Fix:** `canApproveRequest` checks the request too. With `cr_a_u`, the user must be the one who created it. Everyone else sees why they cannot act.

- **List Filter does work now** (`src/components/cr-list/cr-list-component.ts`)
  - **Cause** `visibleRows` function always returned all the rows avilable
  - **fix** now it filter by status or return all if selected

- **Switching to a user from another org showed an error** (`src/app/app.component.ts`)
  - **Cause:** the page kept the old request (CR-1) selected after switching users. CR-1 belongs to `org-alpha`, so the API answered "Not found" for a user from `org-beta`. Retry asked for the same request again, so it always failed.
  - **Fix:** when the org changes, the selection is cleared, and the first request in the new user's list is opened. Switching between users in the same org keeps the open request.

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

- A line counts as changed if its price, quantity or description is different, because a new supplier matters to the approver even when the total stays the same.
- A request has no owner field, so its owner is the user who did `CREATE` in the timeline.
- A request has no workspace field, so `cr_a_w` cannot be checked properly. It works like `cr_a_o` for now.

## 6. Where I used AI
-

## 7. What I'd improve with more time
-
