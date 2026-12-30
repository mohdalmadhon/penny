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
two sections. a list with the change requests and detail screen showing what changed and ability to reject with a reason or approve. 

**What each component remembers**

- **App:** which request is open, and how wide the list is.
- **List:** the requests and the selected status filter.
- **Detail:** the open request, the reject reason, and what is happening with Approve or Reject (waiting, done or failed).

The list and detail also remember if they are loading, loaded, empty or showing an error. This is called `ViewState`, and the page uses it to decide what to show.

Some things are not saved, because they can be worked out when needed:

- **List:** the filtered rows.
- **Detail:** the changes, the sorted timeline, and whether the user can approve or reject.

This way they always match the latest data.

**How the data flows**

1. The component sets `state` to `loading` and calls `CrApiService`.
2. When the API answers, `state` becomes `loaded`, `empty` or `error`, and the template shows the matching part.
3. Clicking a row in the list sends its id to `AppComponent`, which passes it to the detail screen to load.
4. After an approve or reject, the detail screen shows the updated request and sends a `changed` event, so the list updates that row without loading again.

-

## 3. Invariants I keep
| Invariant | How / where |
| Only an allowed user can approve or reject, and only when the request is PENDING_APPROVAL | `canApprove` and `canReject` in `cr-detail.component.ts`, using `canApproveRequest`. The template disables or hides the buttons, and `approve()` and `reject()` check again before calling the API. |
| A request can't be rejected without a valid reason | The validators on `rejectControl`, checked by the dialog and again in `reject()`. |
| Filtering never loses data | `visibleRows` returns a filtered list and leaves `state.data` as it is. |
| A late response never appears on another request | `load()` and `submit()` compare the request's `id` with the open one before updating the page. |

## 4. Testing strategy
- for logic such as formatting, diff, permissions pure testing is used as they do not need any running a page, just testing on a function.
- **Component tests** for what the user sees like loading, empty and error states, timeline. we use this simulating a real user
- **Slow and failed responses** use latencyMs and failNext on the mock API so the tests give the same result every time. latencyMs and failNext are used because they let you choose when it fail or becomes slow.
- **Edge cases I focused on:** approving twice, a reason with only spaces, a failed action, and opening another request while waiting.
- **What I skipped:** real browser tests

## 5. Assumptions

- A line counts as changed if its price, quantity or description is different, because a new supplier matters to the approver even when the total stays the same.
- A request has no owner field, so its owner is the user who did `CREATE` in the timeline.
- A request has no workspace field, so `cr_a_w` cannot be checked properly. It works like `cr_a_o` for now.

## 6. Where I used AI
- implementing the UI/UX plan given to it based on a set of instractions. 
- doing post development tests to find bugs and unseen errors.
- helping in understanding the overall structer and idea before start on coding.

## 7. What I'd improve with more time
- The header Navigations. Would need more informations on the current page and the page leading to the CR page
  to know which navigations to add. currently there is no navigations.

- write more tests such as
  - Tests for slow or failed responses when the user opens another request while waiting.

- a search bar could be added to the section with the list of the CR's
- handle of page stretch or adding a debounce method to the list of the requests. 
