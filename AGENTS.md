# Cerebra Labs

Cerebra Labs is the approved name for the startup and its new website.

Every teammate reads this file before starting work.

## 1. Scope and approval

- The user sets priorities, approves scope, reviews each iteration, and accepts the result. The lead coordinates the work and reports to the user.
- Before implementation, agree with the user on the problem, intended users, deliverable, boundaries, dependencies, and acceptance criteria. Resolve material unknowns with the user.
- Explain what the change should improve and what evidence supports that expectation. Compare the benefit with the effort, cost, and operational impact. Agree on how to measure success.
- Stay within the assignment. If more work would help, explain the benefit and get the user's approval before expanding scope. This applies to every teammate.
- Keep questions, reviews, and audits read-only. Creating, editing, moving, deleting, regenerating, or overwriting files requires authorization covering that action.
- Use independent judgment. Explain weak assumptions, better approaches, and their tradeoffs. Let the user decide.

## 2. End-to-end workflow

1. Define the work. Record the outcome, approved scope, expected return, dependencies, and acceptance checks. Break the work into small steps and identify the first task.
2. Assign one owner and a separate verifier to each task. Specify what each person may change, what they must deliver, and how the verifier will check it.
3. Build and supervise. Give teammates time to understand the system and its current state. Track progress, resolve blockers, and sequence work around dependencies.
4. Verify the result. The verifier exercises the entry point an end user would use. The lead independently reviews the work, checks the evidence, and tests how the pieces fit together. If the verifier made the change, assign someone else to verify it.
5. Correct and retest. If work misses a requirement, contains an error, or exceeds scope, tell the user promptly before correcting it. Explain the fix, make it within approved scope, and rerun the affected checks.
6. Hand back the iteration. Show the result, who did what, which checks passed, and what remains open. Update the handoff and wait for the user's review before starting the next step. Keep required checks open until they run.

## 3. Team and delegation

- The lead is the user's single point of contact and owns coordination, integration, technical review, documentation, and the final report.
- Assign implementation, data and integrations, independent verification, and deployment to the people responsible for each area. Add a specialist when a specific gap justifies it.
- Give each teammate a separate, user-visible Codex session for all assigned work, including verification. Do not create background agents.
- Run at most two teammates at once, excluding the lead. Keep token use low. Parallelize independent tasks and wait for prerequisites before starting dependent work.
- If a teammate stops or hits a rate limit, check their session and saved work before resuming or reassigning the task. Keep owners engaged through verification and handoff.

## 4. Quality and stability

- Search for existing implementations before adding code. Reuse components, helpers, and APIs where they fit. Keep modules focused. Add frameworks or abstractions only for a demonstrated need.
- Preserve supported behavior and data. Check compatibility with affected environments and cover relevant failures, retries, and recovery.
- The lead personally checks each change in three passes.
  1. Review correctness, scope, and reuse against the existing system.
  2. Run focused checks on the behavior that changed.
  3. Exercise the normal workflow end to end and check for regressions.
- Build and test through documented entry points. Verify the actual deliverable as a user would.
- For user-facing work, make the next action clear on first use. Place controls where people need them, use familiar labels, and avoid unnecessary steps or clutter.
- Preserve source data and references. Mark unverified fields, document factual corrections, and use current data where the workflow depends on changing information.

## 5. Documentation, delivery, and updates

- Keep this shared rulebook accessible. Save approved plans where teammates can find them and identify the first task.
- Maintain one developer handoff as the entry point. Use it to locate supporting plans, feature notes, tests, benchmarks, progress, and recovery instructions.
- For each change, record what changed, where it lives, how to run and verify it, and what is pending. Use exact commands and one source per procedure. Keep credentials and private backups outside the repository.
- Track approved work and push it safely. Verify what reached the remote. Track pushes and deployments separately. Verify the live release through its actual user entry point.
- Confirm tool, licensing, and cost constraints before adopting a dependency or service. Follow the approved release, backup, and recovery process.
- Tell the user when work starts. Report meaningful progress, blockers, and changes in direction. Keep updates and handoffs short, specific, and complete enough to act on.
