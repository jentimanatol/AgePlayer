# Save a copy on GitHub

Only publish the project files. Keep your recordings, encrypted copies, passwords and private keys in a separate location. Use a private repository if you want to limit access.

## 1. Prepare an empty repository

1. Extract the ZIP. Open the folder containing `README.md`, `LICENSE` and `AgePlayer.html`.
2. Review the name in `LICENSE`. If you edit the license, follow the [build instructions](../README.md#build-and-test) to regenerate the copy embedded in the player.
3. Sign in to GitHub and [create a repository](https://github.com/new) named `age-player`. Choose its visibility. Leave the README, license and gitignore options unchecked because this project already includes those files.
4. Copy the HTTPS repository URL from GitHub.

## 2. Review the files before committing

With [Git for Windows](https://git-scm.com/downloads/win) installed, open PowerShell in the extracted project folder. For a new local repository, run the following commands.

```powershell
git init -b main
git add -- .gitignore .gitattributes README.md LICENSE THIRD_PARTY_NOTICES.txt AgePlayer.html package.json package-lock.json src scripts test docs
git diff --cached --name-only
git status --short
```

Check every staged filename. The list should contain the player, project files, documentation and a screenshot of the empty opening screen. If you see anything private, stop and remove it from the staging area before committing. The included [ignore rules](../.gitignore) help with common files. They cannot protect credentials pasted into source code, tracked files or items selected for a manual website upload.

Git commits also record a name and email. Review your [GitHub email privacy settings](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address) if you want to keep your email private.

## 3. Push the project

Replace `YOUR-USERNAME` with your GitHub username or use the HTTPS URL you copied. Proceed after checking the file list and repository visibility.

```powershell
git commit -m "Add Age Player and license notices"
git remote add origin https://github.com/YOUR-USERNAME/age-player.git
git remote -v
git push -u origin main
```

Refresh the GitHub repository. The README should display the player screenshot, and the root should include the MIT license, notices and ready-to-open HTML file.

For more details, see [GitHub’s guide to adding local code](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github).
