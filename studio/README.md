# Codex Studio

An independent desktop and local web client for the open-source Codex app server. This is a community fork with its own UI. It is not an official OpenAI desktop release.

## Start here

Install [Codex CLI](https://github.com/openai/codex) and sign in with `codex login` if needed. The client uses your existing local CLI configuration. You can point `CODEX_BIN` at a trusted, absolute Codex executable, including one built from this fork. This client has no account sign-in form and does not bundle model weights.

- **Windows x64** — Run `Codex-Studio-0.2.0-Setup-x64.exe` to install for the current user, or extract a portable build and open `Codex Studio.exe`. These independent Windows builds are unsigned.
- **Linux x64** — Extract the archive while preserving Unix permissions and run `./codex-studio` from the extracted directory. Use a graphical session with support for Electron's sandbox.
- **Local web** — From the Web-Desktop archive, use Node.js 22.12 or newer and run `node server.mjs "/absolute/path/to/your/project"`. On Windows use a path such as `node server.mjs "D:\Projects\demo"`. Open [the local client](http://127.0.0.1:4317). Stop the process with Ctrl+C. The compiled web app needs no npm install.
- **macOS and other supported Electron platforms** — In the extracted Web-Desktop directory run `npm ci`, then `npm run desktop`. This uses the local OS and CPU architecture. From a repository checkout run `npm run build` first. Use `npm run pack` from a checkout to create a native package on the target OS. Signing and notarization are separate release steps.

The desktop client opens the last project or a dedicated Codex Studio folder in Documents. Use **Open** to choose another folder. Set `STUDIO_ROOT` to choose a startup directory. The web server's default when started in the repository is the parent of the studio folder. We recommend specifying a project path explicitly.

## [Link a chat to Android](LINK-DEVICES.md)

In the desktop app, choose **Link devices** to display a QR code or scan one from another device. This opens a temporary connection on the selected private network interface. Pairing is separate from the loopback HTTP server. The host reviews and approves each guest prompt.

To package the Windows installer on Windows x64, run `npm run pack`, then `python setup.py` with Python 3.11+ and NSIS 3 on PATH. You can also set `MAKENSIS` to its executable path. The installer targets a version-specific folder under the current user's Programs directory.

### Pairing tests

Run `npm test` in the studio directory. After `npm run build`, set `CHROME_BIN` to Chromium and `STUDIO_ANDROID` to the Android source root. Run `node test/link-ui.mjs` to test the two renderers against a test provider and loopback TLS. Set `STUDIO_EXE` to a packaged binary and run `node test/link-ui.mjs --desktop` to check Electron's IPC, QR display and virtual camera. Use a disposable machine or test profile for UI tests.

## Working in Studio

Choose a trusted project, select a model and reasoning effort, then type a message. Enter sends and Shift+Enter inserts a line break. Chat history comes from the chosen local folder. Pin frequently used chats or use Ctrl+K to search loaded titles. Ctrl+B toggles the sidebar. Use the plus button to attach UTF-8 text files, up to 150 KB each, six per turn. The original prompt and attachments are sent to the configured model provider when you press Send.

Sessions start in read-only mode. Choose Workspace write for edits. Standard command and file approvals are displayed one at a time. Unsupported server requests are rejected. The review panel uses Git status and a tracked diff against HEAD. It lists untracked files without their contents. Start with a clean working copy and inspect resulting changes. Settings offers light, dark and system themes. Persian text uses automatic direction detection.

## Model, reasoning and speed

Open the model control next to Send. Drag the slider or use the arrow keys to set reasoning effort. On models that offer Low, Medium, High, Extra High and Max, the fourth stop selects Extra High. Click the model name to switch models or select Ultra or Persistent when supported.

The lightning button switches between standard speed and Fast for subsequent Studio requests. Fast can increase usage. The reset arrow restores the current project's CLI defaults. Studio saves overrides in its own preferences and leaves the CLI configuration file unchanged.

## Scope of this release

The UI shares one codebase across web and desktop. It supports a single active turn per chat, streaming, interruption, project switching, permissions, history, file attachments and Git review. Some features of the official client, including cloud tasks, audio, browser control, plugin management and scheduled jobs, are outside this release. The Python and TypeScript SDK fixes are in separate commits. Studio communicates with the installed CLI over stdio directly.

The HTTP server listens on IPv4 loopback, checks Host, Origin and an instance token, and does not enable CORS. It can reach projects and execute actions with your local Codex privileges. Use on a trusted local machine only. Never expose the port through a proxy or tunnel. Remote images in chat are suppressed. The desktop shell prevents new windows and external navigation.

## Development

From this repository's `studio` directory use Node.js 22.12+ and npm.

```sh
npm ci
npm run build
npm test
node test/cli.mjs
npm start
```

The CLI integration test starts a temporary local model endpoint and Codex home. No paid inference is needed. The responsive UI test uses an isolated headless Chromium and an empty Codex home. Set `CHROME_BIN` to a Chromium executable and run `node test/ui.mjs`. Set `STUDIO_EXE` to a packaged binary and run `node test/desktop.mjs` to test the packaged shell. Set `SHOTS` to choose a screenshot directory.

Run `node test/picker.mjs` with the same Chromium configuration to verify the slider, model options and submitted parameters using a local fixture. Packaged apps are written under `out/<version>/`.

The repository license and NOTICE apply. Vite generates third-party notices under dist during production builds.
