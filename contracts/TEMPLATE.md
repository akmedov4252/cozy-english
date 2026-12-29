# Contract: <piece name>
Status: ready
Approved: <date> by <owner>

<Client's words | From my notes on the client | Users' words | Owner's words> (<client>, when the request names one): <the words, exactly as said or written>, from <meeting YYYY-MM-DD, or backlog, added YYYY-MM-DD>

## What users see
- <One line per thing a user can now do or see. Nothing the user can't see belongs here.>

## What's out
- <What this piece does not do, so nobody builds it by accident.>

## How to check it
- <"When I … then I see …" — one line per check. Each traces to a words line above.>

## Size
Screens: 0
- <route or page, one per line>
Endpoints: 0
- <METHOD /path, one per line>
Tables: 0
- <table name, one per line>

## Reuse
- <A chain head only (D73); leave the section out of a piece. One line per capability: "<capability>: adopt <package> (python|node, <licence>)", adding "— ok: <the owner's words>" when the licence isn't permissive (D74), or "<capability>: build — <why>".>

<!-- One screen, no more. Contracts are written in chat (ship-spec) into the Notion tracker, from Backlog rows
(the label follows the row's Source); /mg-ship-kit:next saves them here and adds Base and Tracker.
Status: ready → building → on-dev → done, or dropped.
After pickup this file is the original and the tracker shows a copy. Only the owner's one-line approval
changes it; Claude never edits it on its own.
A chain (D61): a head contract from chat carries `Chain: head` and the whole feature's Size. /mg-ship-kit:chain
splits it into sub-contracts that carry `Head: <head contract>` and open with "From the head: <piece>", each naming
only what the head names; they are draft until the owner's go, then build one after another. The client's one
verdict is on the head.
A head's Reuse block comes from chat's reuse search (D72). Approving the contract approves the packages it adopts:
pickup adds them to the stack list, and refuses a licence outside reference/licences.json without the owner's ok. -->
