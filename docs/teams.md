# Teams, work queues and access

A workspace owner links a sign-in to one active member in People. That link, the account role and the team assignments have separate purposes. A person's position is a descriptive label. It never grants access. Changing an email does not transfer assignments between live accounts.

## Configure access

1. In People, add each worker as a member, with an optional position such as Designer or Installer.
2. In Settings, link the person's workspace account to their member record and choose a role. Use **production** for workers or **lead** for a production supervisor.
3. In Teams, select the people in each department. Mark the people who should receive unclaimed-task alerts as leads. Supervising the team also requires the **lead** role or manager access.
4. In **Access preview**, choose a member and compare roles. The preview uses the same visibility rules as the operations API. It never changes membership or signs in as the selected person.

For example, Sam can lead Production and work in Sales. Sam can assign Production jobs to Production members. In Sales, Sam can claim an available job and cannot manage another person's job. An owner or manager can assign work across teams.

## What each person can see and change

| Role | Jobs and tasks | Hours |
|---|---|---|
| Production | Personally assigned jobs and open jobs waiting for their teams. Members see their own teams' tasks, including who holds them. They can claim work for themselves and manage the tasks they hold. | Their own shifts. An order or job on a time entry must be assigned to them. |
| Lead | Production access plus supervision of jobs and tasks explicitly assigned to teams they lead. A personal assignment without a team remains personal. | Their own shifts and unambiguous team hours. General shifts for another person require supervision of all that person's teams. Order-linked shifts require supervision of the relevant assigned jobs. |
| Owner or manager | All orders, jobs and task queues, including work without a team. Can export the entire workspace. Only the owner manages accounts. | Can review and correct shifts across the workspace. |
| Finance | All orders and financial records within enabled modules. Full workspace backup is restricted to owners and managers. | Can review and correct shifts across the workspace. |

Production workers and leads receive no quotes, agreed amounts, release reasons, handover evidence, payment history or workspace budget. The API filters out private sales notes, company records and other people's personal contact details. Job instructions and task descriptions are shared with the people doing that work. Keep commercial or private notes out of those fields.

## Assigning and claiming work

- An owner or manager can edit an order's individual jobs, choose a team, and leave the member unassigned. A team lead can reassign existing jobs within a supervised team. A previous job without a team remains available to its assigned person.
- In **My work** or **Production**, a worker or lead can claim a waiting job in their team. The first claim wins. A claimed job disappears from other workers' queues. Its holder, an authorized lead or a manager can return it. Claiming or returning a job requires connectivity.
- Tasks support the same queue pattern in **My work** and **Tasks**. Members still see their teammates' claimed tasks. Unclaimed tasks must be claimed before a worker can complete them. Task claims captured offline stay pending until the server accepts them. A competing claim becomes a visible conflict.
- Move or finish open work before archiving a team or removing a member with active team assignments. Account revocation is separate and can block sign-in access immediately.
- A manager chooses business hours and unclaimed-task alert timing per team. Defaults for signage workspaces are 4 business hours for Production, 2 for Sales and 1 business day for Marketing and Office. An earlier due date can bring an alert forward. Up to four daily reminders follow. A team with no lead routes alerts to managers and owners with linked member records.

## Implementation and checks

Teams are stored in workspace settings. Jobs and tasks have an optional team ID. The server re-evaluates current membership and assignment on writes. The browser preview and server share the scope checks through `@suite/core`, maintained in `backend/platform/packages/core/src/operations/production.ts`. Only explicit local examples retain the legacy email-based match and ambiguous matches receive no assignments.

The test cases in `backend/platform/packages/core/test/production-access.test.ts`, `teams.test.ts`, `time.test.ts` and `crm-workflow.test.ts` cover permission and transition boundaries. The browser walkthrough in `tests/demo/team-access.spec.ts` uses fictional data. It cannot establish a hosted login or a live deployment.

Automatic round-robin assignment, automatic routing to teams, job queue reminders, custom per-person permission templates and holiday calendars remain outside this implementation.
