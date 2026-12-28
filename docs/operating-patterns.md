# Operating patterns

> **What this is:** Summary of the rules and workflows pattern used in a related operations repo · **Created:** 2026-12-28 · **Status:** summary only, no code here implements it

The pattern keeps two kinds of files apart.

**Rules** are standing limits that override any workflow. For an agent working an inbox:

- Nothing is sent without explicit approval for that send.
- Nothing is deleted.
- Unsubscribing needs approval.
- Only reversible actions happen without asking, and only after their criteria are written down.

**Workflows** are the steps for one job, written so they can be followed and checked:

- Triage: read, classify (priority, needs reply, information, noise), act by class. Replies are drafted, never sent.
- Daily digest: a short summary with no full message bodies, nothing repeated, and nothing sent when nothing arrived.
