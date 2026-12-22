# Contributing to the restaurant ordering app

All four of us work across the stack. Pick an available issue, work on a short-lived branch and ask a teammate to review the change.

## First time setup

```bash
git clone https://github.com/Keepas3/P3_FullStackJavaSpringAngularApp.git
cd P3_FullStackJavaSpringAngularApp
```

Use `frontend/` for Angular, `backend/` for Spring Boot and `docs/` for wireframes, diagrams and project notes.

## Pick a task

Choose an unassigned **Todo** issue in the current milestone. Assign yourself, replace **Todo** with **In Progress** and tell the group which files you expect to change.

## Start a branch

Use `feature/issue-number-task-name`. The commands below use issue #1 as an example. Substitute your own branch name, files and commit message.

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/1-angular-setup
```

## Commit and sync

After making your changes, stage only the files that belong to your issue. Review the staged diff before committing.

```bash
git status
git add frontend/
git diff --cached
git commit -m "Initialize Angular with routing and CSS"
git fetch origin
git merge origin/main
```

Resolve any conflicts with the teammate who worked on those files. Test the combined changes before pushing.

```bash
git push -u origin feature/1-angular-setup
```

## Open a pull request

1. On GitHub, choose **Compare & pull request** and set the base to `main`.
2. Explain the change and how you tested it. Include `Closes #1` with your actual issue number.
3. Ask another teammate to review. Address feedback before merging.

## After the merge

GitHub closes the linked issue when the pull request merges into the default branch. Replace **In Progress** with **Done** on the issue and delete the merged branch on GitHub. Update your local copy.

```bash
git switch main
git pull --ff-only origin main
git branch -d feature/1-angular-setup
```

If Git reports that the branch is unmerged after a squash merge, check the merged pull request before deleting anything.

## Avoid overlapping changes

- Keep each branch focused on one issue. Use clear commit messages.
- Coordinate changes to shared routes, global styles, dependency files, security settings, database configuration and `.gitignore` in the group chat.
- Use pull requests for changes to `main`. Never force-push to it.
- Keep passwords, API keys and database credentials out of Git.
