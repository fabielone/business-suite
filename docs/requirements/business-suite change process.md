---
updated: 2026-12-26
kind: procedure
lifecycle: current
aliases: ["Wezut change process"]
---
# Wezut code changes

← [Wezut hub](<business-suite hub.md>) · Working together (Obsidian reference)

Working together (Obsidian reference) is the single vault-wide process. This note contains only Wezut-specific code rules from the existing contribution workflow; the documentation cleanup does not change merge ownership or deploy anything.

1. Put a meaningful product change in its owning specification; use the existing `CR-NNN` request/`BS-DEC` decision IDs when applicable. A small fix need not create a new request/decision record.
2. Use one assigned task with acceptance criteria. Work on `note-NNN-short-name` from current source; do not commit directly to `main`.
3. Keep domain rules in shared code, add new immutable migrations, expose authorized API commands, then adapt clients. Change only layers the outcome requires.
4. Run repository-required checks appropriate to the change. Money, permissions, sync and schema changes need failure/concurrency checks as applicable; UI needs relevant browser/device checks. Read current repository commands instead of copying stale commands from a report.
5. Open a focused PR; Fabiel retains merge ownership under the current contribution process. Record local versus hosted checks accurately. A failed-to-start CI run is not a pass.
6. Update the owning spec and portable `docs/requirements` export/manifest when needed. Record detailed evidence in the task or report, one summary in Progress (Obsidian reference), and link the merged change from the project change log. Do not duplicate the whole report in every note.
7. Release only within the assigned scope and current release policy (Obsidian reference). Compatible tested releases may promote automatically; destructive operations require explicit approval. Old Mac mini deployment instructions are archived evidence.

Current product ownership map: [Wezut hub](<business-suite hub.md>). Working status: Current work (Obsidian reference). Detailed scope/acceptance belongs to the task, not a second checklist here.
