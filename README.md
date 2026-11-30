# PagePilot — AI Page Copilot

A Chrome extension that puts a floating command box on every page. Type an instruction ("search for RMSNorm papers and open the first result", "fill the name field with Tong and submit"), and a Claude-powered agent inspects the page, then clicks, scrolls, types, and selects on your behalf until the task is done.

## Install

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select this folder
4. Click the PagePilot toolbar icon (or the ◈ bubble bottom-right of any page), hit ⚙, and paste your Anthropic API key from [console.anthropic.com](https://console.anthropic.com)

## Use

- Click the ◈ bubble (bottom-right) to open the panel, or use the toolbar icon
- Type a task, hit **Run on this page** (Ctrl/Cmd+Enter also works)
- Watch the event log: each step shows the agent's commentary and the action it executed; acted-on elements flash amber on the page
- **Stop** aborts mid-run; the panel is draggable by its header

## How it works

```
content.js  ──snapshot──►  background.js  ──HTTPS──►  Anthropic Messages API
   ▲                                                        │
   └────────── executes returned tool calls ◄───────────────┘
              (click / type_text / select_option / scroll / done)
```

1. The content script snapshots the page: URL, title, up to 160 visible interactive elements (each given a numeric id), and truncated visible text.
2. The snapshot + your task go to the Messages API with a tool schema (`click`, `type_text`, `select_option`, `scroll`, `done`). Tool use gives structured, validated actions instead of parsed prose.
3. Returned tool calls are executed with realistic event dispatch (pointer/mouse events for clicks; native value setters + `input`/`change` events so React/Vue apps register typing; key events for Enter).
4. Each result plus a **fresh snapshot** is fed back, and the loop repeats until the agent calls `done`, hits the step limit, or you press Stop.
5. **Navigation survival:** state is checkpointed to `chrome.storage.session` before each action; if a click navigates away (killing the content script), the script on the new page resumes the same conversation automatically.

## Notes & limits

- **Cost:** each step is one API call carrying a page snapshot; the max-steps setting (default 12) caps a run.
- **Prompt injection:** page text is untrusted input to the model. The system prompt instructs the agent to ignore instructions embedded in pages and to never enter credentials or complete purchases unless you explicitly asked — but treat this as best-effort, and don't run it on pages/tasks where a hijacked action would be costly. Keep an eye on the log.
- **Key storage:** the key lives in `chrome.storage.sync` and is only attached to requests to `api.anthropic.com` from the background worker (using the `anthropic-dangerous-direct-browser-access` header required for browser-context calls).
- Doesn't run on `chrome://` pages or the Chrome Web Store (Chrome blocks extensions there), and same-page iframes aren't snapshotted (`all_frames: false`).
- Sites with strict bot-detection, canvas-rendered UIs, or heavy shadow-DOM component libraries may need manual help; synthetic events are not literal trusted user input.
