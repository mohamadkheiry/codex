# Contributing to the Codex community fork

**Anyone can propose a change to [mohamadkheiry/codex](https://github.com/mohamadkheiry/codex) through a pull request.** No invitation or prior issue is required. We welcome bug fixes, tests, documentation, accessibility improvements and new features for Studio, the CLI and the SDKs.

## Open a pull request

1. Sign in to GitHub and [fork this repository](https://github.com/mohamadkheiry/codex/fork). Create a branch from this project's `main`. If you already have a fork of `openai/codex`, use the commands below to start from the community version.
2. Make a focused change, run the relevant checks and push your branch to your fork.
3. [Open the comparison page](https://github.com/mohamadkheiry/codex/compare/main...main?expand=1) and select **compare across forks**. The page initially compares `main` to itself. Select your fork and branch to see your changes.
4. Confirm the settings below, review the diff and select **Create pull request**. You can also open a draft for early feedback.

| GitHub field    | Selection             |
| --------------- | --------------------- |
| Base repository | `mohamadkheiry/codex` |
| Base            | `main`                |
| Head repository | Your fork             |
| Compare         | Your branch           |

GitHub may suggest `openai/codex` as the base because the projects share a fork network. This community fork reviews changes independently. Merging here only updates this fork.

### Using Git and GitHub CLI

In a clean clone where `origin` points to your own fork, start a new branch from the latest community code.

```sh
git fetch https://github.com/mohamadkheiry/codex.git main
git switch -c my-change FETCH_HEAD
```

After committing your changes, replace `YOUR_USERNAME` with the owner of your fork and run the following commands.

```sh
git push -u origin my-change
gh pr create --repo mohamadkheiry/codex --base main --head YOUR_USERNAME:my-change
```

## Help reviewers verify your change

- Explain the problem and how the change affects users. For bug fixes, include reproduction steps and a regression test when practical.
- List the checks you ran, their results and any limitations. For Studio, see the [development guide](../studio/README.md#development). For UI changes, a screenshot of the affected view is helpful.
- Remove credentials, private paths and personal information from code, logs and screenshots.

<div dir="rtl" lang="fa">

### راهنمای کوتاه فارسی

برای ارسال پول‌ریکوئست نیازی به دعوت‌نامه ندارید. یک فورک بسازید و تغییرات را در شاخه‌ای از فورک خودتان قرار دهید. در [صفحهٔ مقایسه](https://github.com/mohamadkheiry/codex/compare/main...main?expand=1) گزینهٔ **compare across forks** را بزنید. مبدأ را فورک و شاخهٔ خودتان و مقصد را شاخهٔ `main` در مخزن `mohamadkheiry/codex` انتخاب کنید. تغییرات و نتیجهٔ آزمون‌ها را بنویسید و **Create pull request** را بزنید.

</div>

### Community values

- **Be kind and inclusive.** Treat others with respect and follow the [Contributor Covenant](https://www.contributor-covenant.org/).
- **Assume good intent.** Written communication is hard, so err on the side of generosity.
- **Share what you learn.** Reproduction details, logs, and analysis help the entire community.

### Security

Keep vulnerability details out of public pull requests. For upstream Codex vulnerabilities, follow the [security policy](../SECURITY.md).
