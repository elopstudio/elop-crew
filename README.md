# ELOP Crew

**AI Agent Monitor** for Claude Code (formerly Agent Monitor)

**English** | [한국어](README.ko.md)

A local dashboard for every Claude Code session running on this machine, grouped as
**project → leader → agents**. No dependencies (Node 18+), read-only, listens on `127.0.0.1` only.

![The dashboard: a leader robot with four agents below it (one run by the monitor, one with subagents at work), team chat on the right and the task board at the bottom](docs/screenshot.png)

<sub>Demo data: the project, names and tasks are made up.</sub>

```bash
npm start            # http://127.0.0.1:4777  (override with PORT=…)
```

Or install the [desktop app](#desktop-app): a window of its own and the tray, no terminal needed.
Downloads for Windows and macOS, and what the monitor does, are at **[crew.elopstudio.com](https://crew.elopstudio.com)**.

**Claude Code only, for now.** It reads Claude Code's own session files and hooks, and the agents it runs are Claude Code's
`claude` program; other coding agents (Codex, Gemini CLI, Cursor…) are not supported yet.

ELOP Crew is made by ELOP Studio and works with Claude Code. It is not affiliated with or endorsed by Anthropic;
Claude and Claude Code are trademarks of Anthropic.

**☰** at the right of the header opens the menu: the language, the theme, **Claude account**, **ELOP Crew Cloud**
(this PC's link to crew.elopstudio.com, for the phone app), **Connectors**, **Claude files** and **About**.

**Connectors** lists the MCP servers and claude.ai connectors Claude Code uses, each with its state as claude itself
checks it (`claude mcp list`): connected, needs signing in, or not working with the reason ("HTTP 404 — No MCP endpoint
was found at the URL provided."). Signing in to a claude.ai connector is done on claude.ai: **Connect on claude.ai** opens
its connector settings in the browser, and coming back to the window checks again. A server of this PC's own that needs
signing in is done with `/mcp` in claude in a terminal. Agents already running get a newly connected one when they next
start. Only a name, a host and a state reach the page — never a full address or a command line. The monitor's agents
are told the ones still to sign in to are listed here, so they do not end their answers reminding you of them.

**Claude files** shows Claude Code's own files and lets you edit them, in three tabs. **Yours**: `~/.claude/CLAUDE.md`,
`settings.json` and `settings.local.json`, your MCP servers (the `mcpServers` part of `~/.claude.json`, nothing else of
it), skills, subagents, commands and plans. **Projects**: for each project on the page, its `CLAUDE.md`,
`CLAUDE.local.md`, `.claude/CLAUDE.md`, `.claude/settings(.local).json`, `.mcp.json`, the MCP servers for that folder
only (in `~/.claude.json`) and its own skills, subagents and commands. **Memory**: what Claude Code noted down by itself
under `~/.claude/projects/<folder>/memory/`, every folder that has any, the projects on the page first, searchable by
name and description. Markdown is drawn and the rest shown as it is; **Edit** opens it in a box (Ctrl+S saves).
A file not there yet can be created, and **+ New** starts a skill, subagent or command with its frontmatter. JSON is
checked before it is saved; a file changed elsewhere after it was opened is not overwritten (load it again); every save
or delete can be undone straight after. Deleting a memory takes its line out of `MEMORY.md` too. Skills claude.ai keeps
in step with the account (`skills/synced/`) are read-only, since a change would be put back. Agents already running
mostly pick a change up when they next start. Artifacts and docs made on claude.ai are kept in the account, not on
this PC: **claude.ai artifacts** at the bottom of **Yours** opens them in the browser. Only those paths are opened, whatever is asked; nothing is copied or kept,
and these files never go to the phone app (they are not under `/api/`).

The page is in English by default. Switch to Korean with **EN / 한국어** in the menu (remembered in the browser) or open
`http://127.0.0.1:4777/?lang=ko`. The theme is **System** (as the computer is set), **Light** or **Dark**, also remembered;
in the desktop app its own header, title bar and settings window follow the pick too. Every list to pick from (mode,
model, effort, a folder, a sort, the hotkey…) opens as the page's own, in the theme's colours rather than the system's,
with its groups and a tick on the current one; ↑↓, Enter and Esc work as in a system list.

**About** in the menu says what the program is, its version, who makes it (ELOP Studio), where the source code
lives, where to report a problem, and its licence (PolyForm Noncommercial, with the full text). Its **Shortcuts** tab
lists every key the page answers to — approvals and questions, the agent dialog, the project tabs — and, in the desktop
app, the app's own (show or hide the window, zoom, reload, back and forward).

## What you see

- **One tab per project.** Each tab shows the leader's robot (its face says how the project is going) and, only when
  there are some, its pending requests (!); how many sessions are working, waiting or resting is in its tooltip.
  The selected tab is kept in the URL (`#project-name`) and in the browser. **Drag a tab** to reorder the projects (or
  **Ctrl + Shift + ← / →** on a focused tab); the all-agents view follows the same order, and it is saved as `order` in
  `config.json`.
- **Side by side.** Drag a tab (all agents too) onto the page: on its left or right edge it opens beside what is shown —
  two offices at once, say ELOP Crew on the left and works on the right — on its top or bottom edge above or below it,
  and onto the middle of a pane it is shown there; up to four panes, in columns of one pane or a few stacked (two
  side by side with the right one split in two, say). Drag a pane's head to move it (to an edge of another, beside,
  above or below it; onto its middle, the two swap), the lines between to size them (double-click: as big again),
  **×** to close it; with one left, the page is as before. A tab of the split clicked makes its pane the one in use
  (outlined); another tab clicked shows alone, as in a browser — the split is kept, its tabs stay marked in the tab
  bar, and one of them (or Back) brings it back. Each pane is the page itself without the header and tabs, drawn
  from the same poll and streaming over the page's own connection (a browser keeps six to a server: a pane's office
  could be left loading); the panes, their places and sizes are kept in the browser.
- **Long conversations.** A card's 🧠 (the conversation's size) turns amber from 300k tokens: every step an agent takes reads all of it again, which is most of what agents cost. The agent's dialog says so above the message box; for a monitor agent with **Run /compact**, which shortens it so the next turns cost less, and for a VS Code session it says to type /compact there.
- **How full the context is.** Beside the send button, as in VS Code, a ring and a percentage show how much of its model's context the conversation fills (1M tokens, or 200k for Haiku; for a monitor agent, what claude itself reports), with the tokens on hover. It turns amber from 300k and red past 80%, and follows the conversation as it grows — and as it shrinks: once compacted (here or in VS Code) it shows the shortened size at once, and the notice above the message box goes. A click opens a small card with the numbers and, for a monitor agent, **Run /compact** to shorten the conversation (a VS Code session is told to type /compact there).
- **The monitor's own messages are notes, not bubbles.** What the monitor tells an agent by itself — carry on after a restart, after logging in again or once the usage limit has reset, or the assistant's nudge — shows in the conversation as a faint one-line note ("↻ The monitor restarted and told it to carry on"), not as a message from you. What the assistant tells an agent shows the same way, in full, framed as the assistant's ("🤖 The assistant told it: …").
- **The header.** One line: the logo and the wordmark, then the counts in one capsule (on a narrower window only their numbers and symbols, the names on
  hover); beside them the tools are icons with a number — **Processes**, **Browsers**, **Artifacts**, in a browser
  the bell (**Notify me**, until notifications are allowed or blocked; if the browser shows no prompt it says to allow
  them from the lock icon in the address bar — the desktop app sends its own, so it has no bell) — then **☰**. "Live · updated" shows under the wordmark only while the connection is lost.
- **Counts in the header.** Beside working, the subagents running under the agents are counted in brackets
  ("Working 2 (10)"), only while there are any. Clicking working, waiting or resting shows only the agents in that state, on every tab
  (projects with none of them are left out); clicking it again, the ✕ chip by the counts above the agents, or sessions, shows them all.
  Pointing at (or focusing) a count — projects, sessions, working, waiting, resting —
  lists what it counts: the projects, or the agents with their project, each with its robot's face. A click on an agent opens its dialog, and a click on a
  project opens its tab. The list stays while the pointer goes down to it (and a moment after it slips off), and is not
  redrawn under it while it is open.
- **Project names.** A project is named after its folder. **✎** next to the name at the top of its section gives it another
  name on the page (up to 40 characters), saved as `name` in `config.json`; the folder stays as it is and shows when the name
  is pointed at. Emptied, the folder's name is back.
- **Org chart.** The leader (crowned robot) sits on top; the other agents hang below it.
  Each card shows the session's current action in a speech bubble, how long it has been in its state, and its uptime.
- **Office.** **Org chart | Office** at the top of a project shows its agents instead as clay robots at work in a 3D
  room (three.js, loaded the first time it is opened), filling the window, with a panel at its right. Each agent has a desk
  with its colour on the chair and mug; what it is doing takes it about the room: reading or searching to the library, the
  web to the shared browser on the wall, a message to the desk of the one it is for (the leader's corner for the leader). A
  request waits at its desk, hand up and turned to you, with a bubble: **Allow** and **Deny** answer a tool request right
  there, a question or a plan opens its dialog. A waiting agent dozes at its desk, after a minute goes to the pantry and
  after five to the lounge; a resting one (its session over) sleeps on the sofa, greyed. Running subagents (up to three) stand small beside
  the desk, in the building too; while they work it stays at its desk, awake, even with its own turn over (they run in
  the background), and the wait for the pantry counts from when they are done. One whose session is gone from the list packs a box where it is and carries it out of the door (in the building,
  down the corridor and out through the lobby) before it disappears; a new one comes in at the door with its box,
  walks to where it is to be and unpacks there. Each place is one robot's at a time, and an office opened afresh shows each where it already is. The rows of desks grow with the crew, always with one **+ New seat** free (a click starts a new agent).
  What a click does something to gets a blue outline under the pointer: a robot, a desk with someone at it (a click opens
  its conversation) or the free seat's, the bookcases, the way out; an empty desk does not.
  The panel shows the agent picked — what it is doing, where it is, uptime, today's tokens, how full its context is, with
  Allow / Deny for a request, and **Conversation** (with the message box ready) — then what just happened (moves, requests, state changes,
  subagents). Drag to move, the wheel or − + to zoom (the percentage fits it again); a
  click on a robot or its label (over its head; the desks carry no names, only the free one is marked **+ New seat**) picks it and opens its conversation with the message box ready; the browser and artifacts on the walls open
  theirs. The office has no project row: its name is at the room's top left, and **📋 Board**, **💬 Team chat**,
  **+ New agent** and **Org chart | Office** at its top right (too narrow for them all on one line — a pane of the split
  view, a small window — the room's look and these buttons go under **⋯**, and come back once there is room); the board and the team chat open over the page from there (the
  board on the wall opens it too), with a tab to switch and Esc to close; its left edge drags it wider (the board shows more
  columns), a double click there sets it back. A third tab, **📚 Library**, opened by a click on the bookcases (or the sign
  over them), looks through the project's working folder: its folders to go into, a file's contents beside them (text, a
  picture; a page or a PDF opens in Artifacts), **Show in folder** for Explorer. It only reads, never goes above the
  project's folder (links leading out of it included), and shows a secret's name (.env, a key) but never its contents. The choice is kept in the browser. Its light follows the
  local time, not the page's theme: dawn, morning, noon, afternoon, a golden hour and the sunset, evening and night, each
  easing into the next — the sky in the windows, the sun's way across it and the beams it casts, the city lit at night.
  A digital clock on the wall (the lobby's, in the building) shows the time, its colon blinking each second, and the
  temperature outside. The weather is real too: clouds, an overcast sky, fog, rain and snow falling past the windows,
  lightning in a storm, and the sunlight in the room as strong as they leave it; over the whole scene as well — rain or
  snow falling all round the building and past its edges, the backdrop grey under clouds, fog over everything, snow on
  the tops of the walls, the room lit up by the lightning. It comes from Open-Meteo (free, no key)
  for where the PC is, from Windows' location service, rounded to about 10 km before it is sent (the precise spot never
  leaves the PC); with the location service off, for the city in the PC's time zone name (Asia/Seoul → Seoul). Asked at
  most every 20 minutes (the place once an hour), kept in memory only; offline, the sky stays clear.
  The **🕒 Live** button over the room sets them by hand instead: the time of day (dawn, morning, noon, afternoon,
  sunset, evening, night) and the weather (clear, cloudy, overcast, fog, rain, storm, snow), each on its own — **Live**
  follows the real one again — and how much rain or snow falls (light, usual, heavy), the real weather's too. The choice
  is kept in the browser; the clock on the wall keeps the real time.
  The **🎨** button next to it decorates the office for a season: **Christmas** (a tree with lights, a star and presents,
  a wreath, garlands of twinkling lights along the tops of the walls, Santa hats on the robots), **Halloween**
  (jack-o'-lanterns, floating ghosts, orange and purple lights, witch's hats), **Cherry blossom** (blossoming trees
  shedding petals, a flower garland, flower crowns) or **Plain**. In the building, every room gets a small one too.
  The lights are spread through the room as well: bulbs strung along the tops of the glass, a candle on every desk,
  lanterns hung over the walkways and the corridor (stars at Christmas, pumpkins and purple ones at Halloween, pink paper
  ones in spring) and a glowing ball by the bean bags. In the evening and at night the room's own light dims and these
  light it: the bulbs glow and twinkle, the candles flicker on the desks, light pools on the floor under the lanterns
  and the tree, and bright lights bloom softly. Kept in the browser.
  On the all-agents tab the office is a building: each project a glass-fronted room off one corridor (a room grows with
  its crew; past four projects a second row faces the first), its robots at their desks, a teammate's desk with a message,
  a bean bag when idle for long or done; a blue sign over each room names it (❗ when one there asks; how its crew is doing in its tooltip),
  and a click on the sign — not on the room's floor, which was clicked by mistake — goes into that project's office (the door with the green exit sign by its reception desk goes back out). The assistant sits at the reception desk in the lobby (in a project's office, at a small
  desk by the way in): when it works on an agent — a message, a look at its conversation, a nudge, an answer to its
  request — it walks to that agent's desk and back; a click on it opens the assistant's chat. The chips of docked
  windows float over the room's corner, so the office still reaches the window's bottom.
  It stops drawing while it is not on screen.
- **Browsers.** **Browsers** (the globe) in the header — in the desktop app the globe in the title strip, beside the terminal — (or
  **🌐 N** on an agent's card) opens a panel over the page, which can be
  moved by its title and resized from its corner, or set to the full window and back by the button beside × or a double
  click on its title: the browsers the agents drive to look at what they build (headless
  Chrome, Edge, Playwright's Chromium), grouped by agent, with the pages open in each, and a live picture of the page
  picked (ten frames a second at most while you watch, up to 25 while you drive it, none while the window is out of
  view; sized to the panel, and asked again at the new size when you make the panel much bigger). A browser started with a DevTools port is watched as it is; one Playwright started over a pipe (its default)
  cannot be reached from outside, so the panel offers a **Shared browser**: a headless Chrome or Edge of the monitor's
  own, and while it runs every agent is told once, with its next message, to open its pages there (Playwright's
  `connectOverCDP`, Puppeteer's `connect`) instead of in a browser of its own. When an agent has only such a browser, the
  panel says there is no page to watch and points to the button. The page picked can be driven as in a browser of your
  own: **← → ⟳**, an address box (an address, a host such as `localhost:3000`, or words to search), **+** for a new tab
  in the shared browser and **×** to close the tab; click, drag, scroll and type on the picture (Korean and other IMEs
  compose here and the result is sent; Ctrl+V pastes from this PC). Only browsers the agents started and the shared one are contacted, on
  127.0.0.1 only; page titles and addresses come masked, and the picture is never stored or relayed to the phone, nor
  is driving a page.
- **Artifacts.** Pages an agent made for you to look at — a mockup, a report, a chart — open in the page. An agent puts
  one up with **show_artifact** (below); the artifacts icon in the header gets a dot, and opens a wide dialog: the list on
  the left (newest first; each with the robot and name of the agent that put it up, a 📄 for your own, and when) and the
  page on the right, drawn again each time its file is saved. The button beside × (or a double click on the title — on
  any dialog's) fills the window with it, above the agent chips at the bottom when there are some; the artifacts remember it.
  A file of your own opens by its path at the top (`.html`, `.svg`, a picture or `.pdf`); **Open in a window** and
  **Reload** are above the page, **×** on an item takes it off the list (the file stays). The file is read from where it
  is, with what sits beside it (styles, scripts, pictures) — only web files below its folder, never a dot file — and
  shown sandboxed, on an origin of its own, so nothing in it can reach the monitor's API or its token. Not relayed to
  the phone.
- **Skins.** Your own pictures in place of the robots, on the cards, the tabs, the org chart and everywhere else a
  robot stands, the office too: there the picture stands where the robot would, facing you, and moves as it would (the logo and the subagents by the desks stay robots). **Skins** in the menu (☰) lists them: **Make a skin** opens a new folder with a
  `skin.json` and a `README.txt` on what goes in it — the characters, one with `"leader": true` for the project leaders,
  and a picture for each state (working, waiting, resting, asking; .png .jpg .gif .webp .svg, 5 MB at most; a missing
  state uses another). **Use** picks one, **Robots** goes back; **Who is which character** gives an agent a character
  (else the leader gets the leader's, the others one picked by name, the same each time). Skins live only on this PC,
  in `skins/` in the data folder (`~/.claude-agent-monitor` for the installed app, or `MONITOR_HOME`): none comes with the
  app and none is sent anywhere, so a character someone else owns stays your own use. The pictures are served at
  `/skin/<folder>/<file>` with the token, only those kinds and only straight from the skin's folder, and never through
  the phone app's relay. A change to `skin.json` shows within seconds; a picture replaced under the same name, within a minute.
- **Processes.** **Processes** (⚙) in the header, with a count, opens what the agents have running: each agent
  itself (the claude process) and every shell, dev server, MCP server and background task it started, grouped by agent
  and heaviest first (CPU or memory), with how long each has been running. An agent's totals and its share of the chart
  count the agent and what it started. Each card shows **⚙ N** too, red when it uses a lot of CPU. **End** stops one (and what it
  started) after asking — only a session's own descendants, never the session itself or anything else on the PC. The
  monitor's own helpers (hooks, the permission tool) are left out unless asked for; command lines are masked. A chart
  above the list shows the last 15 minutes live, each agent's share stacked (the five busiest, the rest as one), with
  the whole PC as a dashed line to switch on; hover for the values at any moment. CPU is a share of the whole PC; memory
  is what Task Manager shows — what a process has to itself, not the shared system files counted again in each.
- **Working in another project.** A card started in one project that has just changed files in another git repository
  (within 30 minutes) gets **↗ other-project**; that project's tab lists it under *Working here from other projects*, and
  a click goes back to where it belongs. Only file-changing tools count, not reading; the page gets the project's folder
  name, never the file's path.
- **Names.** Every agent also gets a person's name — Tom, Mark, … in English, 민준, 서연, … in Korean — so
  `-7f` and `-74` are easy to tell apart. The name is derived from the session id, so it is the same in every
  browser and on every poll, and no two agents share one. Once given, an automatic name is kept
  (`.runtime/names.json`, by session id, names only, for a month after it was last seen): a restart, an agent coming or
  going, or a name picked for another agent leaves it alone. Only a name picked for another agent that is the very same
  moves it to a new one. Pin a name with `names` in `config.json`. There are 156 pairs, none a letter away from another
  (Mia and Mila, Ray and Rae are not both there).
- **Height and weight.** Each agent also gets a height and a weight, from its session id like its name (152–192 cm,
  most near the middle, and a weight for that height): the office's robot is that tall and that broad — a little more
  than to scale, so it shows — and the selected agent's card says them. Nothing is stored.
- **Board** (optional). The project's tasks in progress, queued (numbered), done, and decisions waiting on a human.
  **Auto-run** (the switch on the board) makes it the team's queue: an agent that finishes a turn is handed its next
  queued task, and ends it with `TASK DONE`, or with `TASK BLOCKED: <question>`, which puts the question under the
  decisions; answering it there sends the answer back and the task goes on. The leader is told how to write tasks for it.
  **Check before done** (under the switch) is a command such as `npm test`, run in the project folder when an agent says
  `TASK DONE`: if it fails, the agent gets the end of its output and tries again; after 3 failures you are asked. It is set
  on the page only (kept in `config.json`), so an agent writing the board cannot make the monitor run anything.
  A monitor agent whose conversation has grown past 200k tokens (or half its model's context) starts its next task in a
  new conversation, under the same name, with the tasks it finished and its last message handed over — every step
  re-reads the whole conversation, so this keeps long runs cheap; no turn is spent writing the hand-over.
- **Team chat.** Who messaged whom, as one-line summaries — VS Code sessions and agents the monitor runs alike. Two agents that sent each other 12 messages or more in
  half an hour are pointed out at the top (each message is a turn for the one it wakes, its whole conversation read
  again), and the assistant is told, once an hour for a pair.
- **Subagents.** A card shows `🤖 2` while that many of its subagents (the Agent tool) are running — until each
  writes its last answer (by why its lines stopped, not what they say), so one waiting on a long build still counts, up
  to ten minutes without a line; the agent's dialog has a
  **Subagents** tab listing the recent ones — kind, purpose, last action, tool calls — and opens any of them as its own
  live conversation (masked like the main one).
- **Agent talk.** What the agents say to each other has a tab of its own in an agent's dialog, **Agent talk** (with a
  count, shown once there is some): the messages other agents sent it and it sent them, oldest first, each with who to
  whom and when. A message another agent's own script sends through the monitor (`/api/agents/send` with the token, not
  from a page or the phone app) is told apart from the person's: the conversation keeps one dashed line for it (💬, the
  sender and its first words; a click opens the tab) and the tab has it in full. The sender is the agent it names —
  `"from"` in the request, or its first word in brackets (`[하은 …] …`) — when that is one on the page. Messages sent with
  SendMessage are there too, as the summary the sender gave. Each such message's fingerprint and sender are kept with the
  agent (`.runtime/agents.json`, never the words), so they are still told apart after a restart.
- **Terminal.** Once an agent (a monitor agent or a VS Code session) has run a command in a shell (Bash, PowerShell), its
  dialog has a **Terminal** tab: each command with when it ran and, once done, what it printed (✗ when it failed) — from
  its conversation, masked as the conversation view is (a long output shows its start). It follows as the agent works,
  with ⏳ on the tab while one runs. These are commands, not terminals left open: each one ends when it is done; what
  keeps running (a dev server, a background job) is in **Processes**.
- **Windows, side by side.** Each agent opens in a window of its own that floats over the page, so you can talk to
  several at once: up to four are open together (a fifth folds away the one used longest ago). Drag a window by its
  header, size it by its bottom-right corner, and a click anywhere in it brings it to the front (it gets a coloured
  edge); a double click on the header fills the screen and a second one brings it back. Windows stay above the band
  along the bottom where the chips and the assistant's button sit, so neither ever covers a window's message box. The page itself stays usable
  underneath — robot cards, tabs and requests still work. Clicking a robot whose window is open brings that window
  forward instead of opening another. On a phone-sized screen a window fills the screen and only one is open at a time.
  All the windows' conversations come over one connection to the monitor, however many are open or folded: a browser
  keeps only six open to a server, and one per window would leave the page's own requests waiting.
- **The bar of chips.** Every agent window has a chip in a bar along the bottom of the page, showing its robot, name and
  state (`!` while it waits for you). **_** (Minimise) at the top right of a window folds it into its chip;
  **Esc** closes it, chip and all (inside it, or with nothing else taking keys — the front one each time). A folded window keeps following its conversation: replies that arrive meanwhile show as a number on the chip.
  A click on a chip opens a folded window on the same tab with your unfinished message still in the box, brings an open
  one to the front, or folds the front one. With two or more open, **▦ Side by side** at the end of the bar lays them
  out: two in halves, three as one half and two quarters, four in quarters. **Ctrl + 1 … 9** does the same as a click on
  the chip with that number, even while you are typing (the approval keys use Alt, so the two never clash). **×** on a
  chip, or **✕** in the window, closes it; an agent whose session ends drops off by itself. **Drag a chip** to change
  the order (or **Ctrl + Shift + ← / →** on a focused chip); the numbers follow. The browser keeps the order, where each
  window was and how big, and which were open, and opens those again the next time the page loads. It stores session
  names and window sizes only; unsent messages stay in the page and are never saved.
- **Drafts.** A message started to an agent stays in its box when the dialog closes or shows another agent, on the bar
  or not: open that agent again and it is there, the cursor at its end, with the files attached to it. Sending it (or
  emptying the box) ends the draft.
  Kept in the page only — a reload loses it.
- **Message box.** Like the AI chat apps: it starts one line high and grows with the text (up to about eight lines, then
  it scrolls). **Enter** sends, **Shift + Enter** starts a new line (Ctrl + Enter sends too). Inside the box sit the
  attachments, **📎** to attach files, the monitor agent's **mode** and **model**, and the round **↑** send button, faint
  while there is nothing to send. While a monitor agent is working and nothing is typed, it is a **■** stop button
  (a click stops the turn; Enter in an empty box does nothing). In an agent's dialog the box stays at the bottom and grows upwards; the conversation
  above it scrolls with the dialog (one scrollbar), with **Stop** and **End agent** kept in view at its top. Where the
  message will be delivered (at once, after this turn) is on the send button's tooltip; only a problem shows, inside the
  box. The new-agent dialog takes its first message in the same box, files attached to it as well.
- **Copy.** A code block in a reply (a command, a snippet) has a copy button at its top right, and a whole reply has one
  at its bottom right when it is pointed at, for a command written in the text. The assistant's chat has them too.
- **Images from tools.** An image a tool returned (a screenshot read with Read, an image an MCP tool made) shows under that
  tool's result in the conversation; a click opens it full size. It is read from the session's transcript when the page
  asks for it and is not kept. It is shown on this PC only: an image cannot be masked, so the phone app's relay never
  carries it.
- **Attachments up close.** A click on an attached file — in the box before sending, or in the conversation — opens a
  preview: images and text files show in place, a PDF in the viewer, anything else can be downloaded; a double click on
  its title or on the picture fills the window, another puts it back. Sent files are
  read back through the page's token, only from the monitor's own uploads folder, and are kept there for a day.
- **Run a command.** A message that starts with `!` is run as a command, like `!` in Claude Code — for what an agent
  cannot do itself (a permission check blocks it, or a VS Code session whose mode the page cannot change). It runs on
  this PC in the agent's folder, as you, with no permission check: Git Bash on Windows (PowerShell if there is none),
  your login shell on macOS and Linux. It is stopped after 2 minutes and gets no input, so a command that asks for a
  password fails instead of waiting. The output shows above the box (× closes it), and the agent gets it as a message —
  `<bash-input>`, `<bash-stdout>`, `<bash-stderr>`, the way Claude Code hands over a command you ran; very long output
  keeps its start and end. Nothing of it is saved. This works for monitor agents and VS Code sessions alike.

The page polls every 3 seconds (every 15 seconds while the tab is hidden).

## What it reads

| Source | Used for |
|---|---|
| `~/.claude/sessions/<pid>.json` | Session name, working directory, busy/idle, start time. Entries whose process is gone are dropped |
| `~/.claude/projects/*/<sessionId>.jsonl` | **Only the last 768 KB** — the latest tool action and the summary line of messages sent to other sessions |
| the same transcripts, and their subagents' | Read through once a day, then only what is appended — **the token counts of replies and nothing else**, for “tokens today” |
| `boards/<project>.json` | The task board and per-session roles, written by the project's leader — optional |
| `config.json` | Project labels, leader assignment, tab order — optional (see `config.example.json`) |
| the process list (Windows: `Win32_Process`, with the private working set from `Win32_PerfRawData_PerfProc_Process`; macOS: `ps`) | What each session started — name, command line (masked), CPU, memory, start time — only while a page asks, at most every few seconds; the last 15 minutes of totals kept in memory for the chart |
| `~/.claude.json` | The signed-in account (name, e-mail, organisation) and the usage Claude Code last saved — only while the account dialog is open |
| `~/.claude/.credentials.json` | The Claude sign-in token and plan, to ask Anthropic for the usage — only while the account dialog is open |
| `~/.claude/CLAUDE.md`, `settings(.local).json`, `skills/`, `agents/`, `commands/`, `plans/`, `projects/*/memory/`; a project's `CLAUDE(.local).md`, `.claude/`, `.mcp.json`; the `mcpServers` of `~/.claude.json` | Shown and edited in **Claude files** — only while it is open, and written only when you save or delete there |
| `<data>/artifacts.json`, and the files put up there | Where each artifact is, its title, who put it up and when — never what is in it; the file (and what beside it it uses) is read only while it is shown |
| `~/.claude/settings.json` | `autoCompactWindow`, written when the compaction default is set to apply to every session; and the monitor's hooks, put in by the desktop app with your consent (a copy of the file as it was is kept as `settings.json.before-agent-monitor`) |

A project is the folder name of the git root above a session's working directory. The leader is the session
named in `config.json`; without one, it is the session that sent the most messages (at least 3).

The leader is told who its team is. When it gets a prompt, the `UserPromptSubmit` hook adds the project's other
sessions to it — the name to message each one with (what `ListAgents` and `SendMessage` use), its names on the page,
whether it is a monitor agent or a VS Code session, its state, role and last action. It is added only when the team or
a role changed since the leader was last told, and never to any other session.

Every agent can find a monitor agent by the name you call it. Its claude is started with its names on the page
(`claude --name 하영-Ted`: the name in the page's language, a dash, the other one; one name when both are the same), so
`ListAgents` and `SendMessage` show that instead of a name Claude Code makes up from the folder (`works-17`), and
each agent is told so — "ask 하영" or "ask Ted" finds it. A new agent's claude starts once the page has given it its
names (a couple of seconds); an agent renamed while its claude runs goes by the new name from its next start (a
restart, a change of mode or model). VS Code sessions keep Claude Code's names.

A message one session sends a monitor agent (`SendMessage`) reaches it whatever their permission modes. Claude Code
holds a message between sessions in different modes (say one on All OK and one that asks first) for the receiver's
user to approve, and a monitor agent's claude has no way to ask, so such messages used to expire undelivered. Its
claude is started with `crossSessionInbound: "accept"`; a repository's or the organization's `"hold"` still wins. A
message to a VS Code session in another mode is still held there for you to approve.

The monitor's agents also talk through the monitor itself, with the **crew tools** every one of them has
(`hooks/crew-mcp.mjs`, answered by `bus.mjs`): `agents` lists the Crew as the page shows it (each agent's names, project,
state and what it is on), and `send` hands one of them a message by any of its names. The recipient is told in a line
before it who sent it and how to answer, and the message is in both agents' **Agent talk** tab, from its sender. It works
whatever program runs the agent, so it is the one way for agents on other models too, and each agent is told to use it
for the monitor's agents (SendMessage stays for Claude sessions outside it). The tools need no approval, as they only
reach your own agents. A pair of agents can send each other 20 messages an hour each way; an agent stopped at the usage
limit or waiting for the login is not woken by one; VS Code sessions are listed but not reached (they have no crew tools
to answer with).

## What it never reads, and what it shows

- `~/.claude/sessions/*.key` are never opened. Settings files are opened only for what the table above says.
  `.credentials.json` is opened only by the
  account dialog (below); its token goes to `api.anthropic.com` and nowhere else, and is never stored or logged.
- The cards, tabs, board and state API carry no user prompts, conversation text, tool results or message bodies:
  a tool action is reduced to its kind plus a short label (a file name or the command's own description), and
  web lookups show neither the URL nor the query. Socket addresses never reach the page.
- The one exception is the **conversation view** in an agent's detail dialog, which follows that session's
  transcript live, like the VS Code panel. It is streamed only while the dialog is open, needs the page's token,
  is never stored or logged, and is masked on the way out: e-mail addresses, phone numbers, resident registration
  and card numbers, and anything that looks like a key, token or password become `[email]`, `[secret]` and so on.
  Long letter-and-digit runs (a full commit hash, say) are masked too.
- Requests whose `Host` is not `127.0.0.1`, `localhost` or `[::1]` are refused (421), so a web page cannot
  reach the API by pointing its own domain at this machine (DNS rebinding).
- All of this stays on the PC unless you link it for the [mobile app](#the-mobile-app-optional): then what the app
  asks for (the same API, conversation view included) goes through crew.elopstudio.com's relay.

## States

| Shown as | Meaning |
|---|---|
| ▶ Working | The session is busy — the robot is typing |
| ○ Waiting | Idle for less than 30 minutes — the robot is dozing |
| – Resting | Idle for 30 minutes or more — the robot is greyed out |
| ! Asking | A request or question waits for you (here or in VS Code) — the robot's eyes are wide open, it hops, and an orange **!** sits over its head instead of the dozing *z*; the card's border pulses |

State is never carried by colour alone: every state also has a symbol, a word, a face and a motion.

## Approvals from the page (optional)

Permission prompts can be answered from the monitor instead of VS Code. Claude Code runs `hooks/bridge.mjs`
on every `PermissionRequest`; the request shows up at the top of the page, naming the agent that asked:

- **Tool prompts** — Allow, "Always allow: …" (the same choices VS Code offers), Deny, Deny and stop.
- **Questions** (`AskUserQuestion`) — pick the options or type your own answer, then send.
- **Plans** (`ExitPlanMode`) — Approve plan or Keep planning.
- **Answer in VS Code** hands any of them back to the normal prompt.
- A card stays as you left it while other requests come and go or it moves into an agent's open dialog and back: the
  options you picked and what you typed are kept. A VS Code session's request goes back to VS Code after 60 seconds;
  if you had started answering it here, its card says so for a few seconds instead of vanishing.
- **Keys** — the first open request shows a number on each button; press it (Alt+number while typing a message).
  In a question, numbers pick options, ↑↓ moves between questions, and Enter sends.
The same hook, on `PostToolUse` and `Stop`, tells the page each session's permission mode (MANUAL, AUTO, …); on
`Notification` it notices a prompt VS Code is showing, and on `UserPromptSubmit` it tells a leader its team (above)
and tells every session the language the monitor is set to (EN / 한국어), so it writes to you in that language: in full
the first time and whenever you switch, and as a one-line reminder with every prompt after (told once, agents drifted
into English in their updates between tool calls, and a compaction dropped the line). A monitor agent also has it in
its system prompt, and the monitor's own messages to an agent (carry on, a board task, a failed check) end with it. The
page sends its language with each poll; the server keeps it in `config.json`.

Add this to `~/.claude/settings.json` (merge with any `hooks` you already have):

```json
"hooks": {
  "PermissionRequest": [{ "matcher": "*", "hooks": [{ "type": "command", "command": "node \"C:/dev/claude-agent-monitor/hooks/bridge.mjs\"", "timeout": 90 }] }],
  "PostToolUse": [{ "matcher": "*", "hooks": [{ "type": "command", "command": "node \"C:/dev/claude-agent-monitor/hooks/bridge.mjs\"", "async": true, "timeout": 10 }] }],
  "Notification": [{ "hooks": [{ "type": "command", "command": "node \"C:/dev/claude-agent-monitor/hooks/bridge.mjs\"", "async": true, "timeout": 10 }] }],
  "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node \"C:/dev/claude-agent-monitor/hooks/bridge.mjs\"", "timeout": 10 }] }],
  "Stop": [
    { "hooks": [{ "type": "command", "command": "node \"C:/dev/claude-agent-monitor/hooks/bridge.mjs\"", "async": true, "timeout": 10 }] },
    { "hooks": [{ "type": "command", "command": "node \"C:/dev/claude-agent-monitor/hooks/inbox.mjs\"", "asyncRewake": true, "timeout": 604800 }] }
  ]
}
```

- The second `Stop` hook (`inbox.mjs`) delivers messages typed on the page. After each turn it waits in the background
  for up to a week, so even a session resting for days wakes up when a message arrives; it stops when the session
  ends. Earlier installs waited 30 minutes (before 0.2.9) or a day (before 0.2.12), after which a resting session
  could not be reached — the desktop app offers to update them. A session with nobody waiting (its last turn ended
  under an older hook, or before the wait ran out) only gets the message when it next ends a turn: the message box
  says so, and saying something to it once in VS Code makes it reachable again.
- Nothing changes unless someone is looking at the page: with no visible page, or with the monitor not running,
  the hook answers nothing and the normal VS Code prompt appears right away.
- A request nobody answers goes back to VS Code after 60 seconds.
- Answers need a token the server creates at every start (in the page, and in `.runtime/bridge.json` for the hook).
  Another web page cannot read it, so it cannot approve anything.
- Pending requests live in memory only. The command or file path is shown on the page so you can judge it,
  and is never written to disk or logged.

## Claude account

**Claude account** in the menu shows who Claude Code on this PC is signed in as, the plan, and how much of its limits
is used: the current 5-hour session and the week, with when each resets. The numbers come from the same place as
Claude Code's `/usage`. Anthropic turns callers away when that is asked often, so the monitor asks at most every five
minutes (Refresh: once a minute), and after a refusal it waits longer each time, up to 30 minutes. Meanwhile — and
whenever Anthropic cannot be reached — it shows the newest numbers it has, with the time they are from. Those survive a
restart: `.runtime/usage.json` in the data folder keeps the percentages, reset times and when they were checked, tied to
the account by a one-way hash of its id — no e-mail, no token. A limit whose reset time has passed shows 0 % until the
new number comes in.

- **Switch account** signs out and opens `claude auth login` in a window of its own — a console on Windows, Terminal
  on macOS — which opens the browser; finish there. The page waits until you are signed in or that window is closed.
- **Sign out** runs `claude auth logout`. Every Claude Code session on the PC — VS Code and the monitor's
  agents — stops working until you sign in again.

Claude Code keeps its own credentials: the monitor stores no account, e-mail or token of its own.

In the desktop app the same numbers sit in the title strip (**세션 45% · 주간 29%**, a click opens this dialog) and the tray
tooltip, yellow past 80 % and red past 95 %; a desktop notification says so once at 80 % and once at 95 % for each limit, until it resets. Each card shows the tokens that
session and its subagents used today (**⚡ 11M**; the breakdown on hover and in the details), and the account dialog lists
the agents that used the most.

An agent that has shown no sign of activity for 10 minutes while working is marked **STUCK?** and notified once.
For the monitor's own agents the details offer **Stop and carry on**: the turn is stopped and the same session is asked
to continue. A VS Code session has to be stopped in its panel (Esc).

The page cannot set a VS Code session's permission mode, model or effort — VS Code runs it, and hooks have no way
to change them. **Take over in the monitor**, above its conversation, carries the conversation on as a monitor agent
in the same folder, under the same name and permission mode, where all of those can be set and the turn stopped. It
is a copy (`claude --resume <id> --fork-session`), so the VS Code session can stay open without the two writing to one
transcript; close it in VS Code if you will not use it. The monitor cannot close it, so it leaves the list once taken
over, and stays away after the monitor agent ends; **Hide from the list** above any VS Code session's conversation
does the same. It comes back if it is used in VS Code again: then its card says **IN MONITOR** while the copy runs, and its
dialog points to the monitor agent instead of offering to take it over again — a session is taken over once. It
cannot be taken over while it is working (the copy would start with a tool call still open); wait for the turn to
end. A copy taken over just before the monitor restarts, before its first turn, forks again on its next message.
Both copies work on the same folder, so keep to one of them.

## The mobile app (optional)

The ELOP Crew app on your phone reaches the monitor on your PCs through [crew.elopstudio.com](https://crew.elopstudio.com/account):
its agents as contacts, a chat with each, their conversations, and answers to permission requests and questions.
**ELOP Crew Cloud** in the menu links this PC to your account there; you sign in with GitHub or Google. The monitor
is free on any number of PCs; a plan is how many of them the app can reach (Free 1, Pro 3, Team 10).

- **Link this PC** makes a new Ed25519 key pair and shows a code such as `KXQ4-7MTR`, and opens
  `crew.elopstudio.com/activate` with it. Sign in, check the page shows the same code, and press **Link**. The monitor
  notices within a few seconds. A code lasts ten minutes. Only link a code your own monitor is showing.
- Once linked, every request to the server is signed with the private key. There is no password or token. The server
  keeps only the public key.
- **Unlink this PC** tells the server and deletes the key. A PC removed on the web account page finds out on its next
  check (at least every ten minutes) and deletes its key too.

`cloud.json` in the data folder keeps the server, the device id and the private key, and nothing about the person.
Their name and plan are asked for when the dialog is open and kept in memory only. The server is told only what kind of PC
it is ("Windows PC", "Mac"; not the hostname, which often carries a name, and you can rename it on the account page),
the operating system and the monitor's version.

**The relay.** While linked, the monitor keeps a WebSocket to crew.elopstudio.com (the desktop app, or Node 22 or
later; the dialog says whether the app can reach this PC now). The app's calls come through it and are answered by
this monitor's own API, as the page's are. What the app sees and sends — agents, conversations, messages, files,
approvals, commands, and the assistant's, processes', connectors' and browser tabs' lists (masked as on the page;
never a page's live picture) — therefore passes through that server, encrypted in transit (TLS) and not stored or logged
there, but not end-to-end encrypted. The monitor keeps two things to itself: its Claude sign-in (`/api/account/*`)
and its linking (`/api/cloud*`). It adds its local token to each call and takes it out of every answer, so the
token never leaves the PC. **Unlink this PC** stops the relay. The site's
[privacy page](https://crew.elopstudio.com/privacy) lists what it keeps.
Without a link the monitor never contacts crew.elopstudio.com. `CAM_URL` points it at another server (for development:
`http://127.0.0.1:8790`).

## Agents the monitor runs itself

**+ New agent** (in a project's header, in each project's section on the all-agents tab — that project's folder already picked — or at the top of that tab) starts an agent without VS Code, the way the
VS Code extension does it: the monitor runs the installed `claude` program in headless mode
(`claude -p --input-format stream-json --output-format stream-json --include-partial-messages`) in the folder you pick,
on your own Claude Code login. Its dialog's conversation tab is the full chat:

- **Folder**: a project on the page or a recent folder, or **Other folder…**. In the desktop app that (and **Browse**)
  opens the system's own folder dialog. On a page it opens a browser, one level at a time: shortcuts for home, the
  folders the projects sit in (`C:/dev` and the like) and the drives; the path in parts, each one a click away; a box
  that narrows a long list (Enter goes into the first one left); a double click takes a folder without going in. A
  path typed in the field and Enter shows what is in it.
- **Name** and **Look** in the dialog are optional. The name has a field per language, Korean and English: both empty
  gives an automatic name (a matched pair, so it follows the page's language), one filled gives that name in both, and
  two give one per language. The same fields are on every agent's info tab, which shows only names you picked, so
  saving something else there never fixes the automatic one. The look is one of eight
  colours and a headgear (antenna, twin, headphones, sprout, bolt), with a live preview. The crown is not on offer:
  it marks the leader, and a monitor agent that becomes the leader wears it in its own colour;
- **What it does** is one line of your own on what the agent is for (say, "infrastructure and CI/CD"), up to 80
  characters. It shows under the agent's name at the top of its dialog. Any agent's line, a VS Code session's too, can
  be written or changed on the dialog's info tab, next to its name and look, and a VS Code session that is taken
  over keeps it;
- replies stream in as they are written; tool calls open to show input and result;
- permission prompts and questions arrive in the conversation through `hooks/permission-mcp.mjs`
  (`--permission-prompt-tool`) and wait for your answer — there is no VS Code to fall back to;
- **Stop** ends the current turn (the process is ended; the next message resumes the same session with `--resume`);
- **Mode** and **Model** (the pills in the message box) change the running agent at once, even in the middle of a turn. **ALL OK**
  (`bypassPermissions`) works too: agents start with `--allow-dangerously-skip-permissions`, which makes that mode
  available without turning it on. Models: the default, the newest of a family (**Fable**, **Opus**, **Sonnet**,
  **Haiku**), a fixed version (Fable 5.1, Opus 5.5, Sonnet 5.5, Haiku 4.5), or **Other…** for any model name.
  **Effort** (low, medium, high, extra high, max, or Claude Code's default) is the third pill and changes at once too;
- attached images go into the message as images; other files by path;
- **Auto-compact**: a pill beside effort sets when Claude Code compacts the agent's conversation by itself (its
  `autoCompactWindow`): the default, `auto`, or 200k–800k tokens; it takes effect at once, without a restart. The
  default for every agent is in the app's Settings (300k unless changed). Every step reads the whole conversation
  again, and after an hour's rest (the prompt cache gone) it is written into the cache whole: left to `auto` on a 1M
  model, sessions grew to 970k, and six of them resuming after a usage limit used a fifth of a 5-hour session in three
  minutes. "For VS Code sessions too" in Settings writes the same value into `~/.claude/settings.json` for every
  Claude Code session on the PC (off by default; turned off, the value it wrote is taken out again);
- **Slash commands**: a message that starts with `/` opens a list of Claude Code's commands for the agent's folder,
  the same ones it offers in the terminal and in VS Code: the built-ins (`/compact`, `/context`, `/usage`,
  `/model`, `/effort`, `/clear`, `/init`, `/code-review`…), your own and the project's skills and commands, and
  plugins'. It filters as you type the name. ↑↓ pick, Tab puts the command in the box, Enter does too and sends one that
  takes nothing after its name, and Esc closes the list. Claude itself runs the command, and its answer shows in the
  conversation. `/model` and `/effort` move the pills, and `/clear` starts a new conversation (the old one stays on
  disk). The list comes from claude: a claude is started in that folder only to ask for it, without hooks, MCP servers
  or a message, so no session is made and nothing is used up, and the list is kept for 5 minutes. The commands that only
  mean something in a terminal (colours, the focus view) are left out. The assistant's chat has the same list. A VS
  Code session's box does not, since the text only reaches that session as a message;
- **Mods**: Claude Code plugins with a hooks module (ask Claude Code for a mod; its `plugin-authoring` skill writes
  one) work in these agents as in VS Code. **About → Mods** lists the ones found in its folders (`~/.claude/crew-mods` until
  you add your own; a folder is a mod or holds mods), each on or off, and the agents load the ones on (`--plugin-dir`).
  The agent's dialog draws what they show: a mod's band and status line just above the message box, its toasts,
  and its panes as tabs beside **Conversation** (× closes one). Buttons, text fields and selects in them
  work; links open in the browser. Commands a mod registers are in the "/" list. The page joins the agent's claude as
  a VS Code surface (`ui_attach`) and asks it for each drawing, which it builds from the tree the mod returned, as text
  only (an SVG as an image); `Client` modules, desktop-only, are not run. Turning a mod on or off, or changing the
  folders, restarts each agent at once when it is free, else after its turn; a mod edited while an agent runs is loaded
  again by itself, and the conversation says so. The assistant loads none;
- **Move to project** carries the conversation on in another project: one on the page, a recent folder, or another
  folder typed in. claude starts again in that folder on the same session (at once when it is free, else after its
  turn), so its next turns work there and use that folder's CLAUDE.md and memory; the transcript stays where it was, and
  the card goes to that project's tab. VS Code's sessions are not moved (take one over first);
- **End agent** asks first: **Keep in archive and end**, or **Just end**. Either way it stops and leaves the page, and its
  transcript stays in `~/.claude/projects`. The archive (`.runtime/archive.json`, up to 100) keeps who it was (name, look,
  what it does, folder, mode, model, effort) and which conversation it had, never what was said. Keeping it asks for a
  name and a note of your own (both optional, say "login bug, half done" and where it left off), so it is easy to find later;
- **Earlier conversations and archive** has its own dialog: **↺ Earlier** beside **+ New agent** (in a project's
  header, in the all-agents tab and in the office), in the menu, and **Carry on an earlier conversation…** in the New
  agent dialog (opened at its folder). It has two lists, **Earlier conversations** and **Archive**, each with its count, for
  all projects or the one picked, newest first under Today / Yesterday / This week / Older. Earlier conversations are each
  project's newest 30 with anything said in them, each with Claude's own title or the first thing asked (masked), read
  from the folder's transcripts and not kept. These can be VS Code's or a terminal's too. Picking one starts an agent on
  that conversation. One from the archive comes back under its old name and look, as itself, and leaves the
  archive (× takes one out without bringing it back). One still open in VS Code is copied, as **Take over** does, so
  the two never write to one transcript. One already open in the monitor cannot be picked. The search box at the top
  finds one by its name, note, agent, project or title;

The list of these agents survives a restart. `.runtime/agents.json` keeps who each one is (folder, name, what it does, look,
permission mode, model, session id) and never what was said. It and the other state files (`names.json`, `archive.json`,
the boards, the app's `settings.json` and `terminals.json`) are written to a file beside them, flushed to the disk and
then renamed in, with the last good copy kept as `.bak`: a PC that resets in the middle of a write cannot leave one
filled with NUL bytes. A file found broken anyway is set aside as `<file>.broken-<time>` and its `.bak` read instead, never an
empty list. A transcript that ends in NUL bytes or a cut-off line (Claude Code's, after a reset) has them taken out
before the agent carries on, the file as it was kept beside it as `.nul-<time>`. When the server starts again they come back stopped,
their conversation read back from the transcript, and the next message resumes the same session. One that was in the
middle of a turn when the monitor went away — quit, crash or an app update — carries on by itself: it is told the monitor
restarted and asked to pick up where it left off, in the language it was using with you. One whose turn had ended less
than 2 minutes before is asked whether that turn was waiting for this restart — say it started the installer of a new
version and ended its turn — and, if so, to check that it worked and tell you. Only an agent whose last turn could have
set the restart off is asked (it ran an installer, built or released the app, or spoke of a restart): any other paid a
reload of its whole conversation into a cold cache just to say "nothing to do with me". The list keeps when each
agent's last turn ended for this.
An agent whose turn fails because Claude Code is not logged in any more (a login that ran out, a switch to another
account) is stopped, since a claude that keeps running keeps the login it started with, and its conversation says it
will carry on by itself. Once Claude Code is logged in again, it is started afresh and told to pick up where it left
off. It is tried once with the login there is, in case it failed on an old one, and after that only when the login
changes, so a login that still does not work is not tried over and over. A message sent to it by hand goes at once. An agent whose turn fails at the usage limit ("You've hit your session limit · resets 4:50pm") is asked to carry on just after the time that message gives (without one: after half an hour, then longer each time) — or at once when Claude Code is logged in as another account meanwhile (limits are each account's; the same account logged in again keeps its limit, so it is not woken for that); one that ended on the limit before a restart is picked up from its conversation, at once if the reset has passed. The assistant, held by the same limit, cannot say so itself, so the monitor puts the reset time and the agents waiting for it in its chat.
Agents carrying on by themselves — after a limit reset, a restart or a login — go one at a time, 40 seconds apart, the
smallest conversation first and the assistant last: each, rested past the cache's few minutes, reads its whole
conversation in again. One that hits the limit again stops the line; the rest wait for that reset instead of each
failing on it. A message sent by hand to one waiting in line goes at once.
**End agent** also removes it from that list.

`claude` takes a while to start, so the monitor starts it as soon as an agent is created, and when the dialog of a
stopped agent is opened — by the time the first message is written it is ready. **Quick start** leaves out your MCP
servers and connectors, which starts faster still. Set `"claudePath"` in `config.json` if the program is not found.

## The assistant

The round button at the bottom right (labelled **Assistant** where there is room) opens a chat with the monitor's own
assistant: one fixed monitor agent (Sonnet by default) that looks after all the others. It is not shown with any
project and works in a folder of its own under `.runtime/assistant`, so it does not touch your code unless you ask.
Its message box is the conversation tab's, with files to attach. The settings button beside minimise, at the top of the
chat, opens its settings under the header: its permission mode, model and effort; **what it may do** (below); and its
**look**: one of the eight colours and a headgear, the crown it wears by default among them (an agent's crown means the
leader, but the assistant is never on the cards). The look is kept with it and drawn on the button, at the top of the
chat and on its requests.
Replies appear as they are written. Claude often hands a reply over in a few big pieces (after a tool call, hundreds of
characters at once), so the chat lets each piece out over a moment, as if typed, and catches up within about a second.

It works through tools only it has (`hooks/assistant-mcp.mjs`, used without a prompt): **status** (every project with
its folder, and every agent: what it is on, stuck, failed or waiting-for-login ones; the requests waiting, with how long
a VS Code session's has before it goes back to VS Code; whether Claude Code is logged in; the plan's usage),
**conversation** (the last of one agent's conversation: what it was asked, said and ran, and what failed),
**send_message** to an agent, **nudge** a stuck monitor agent, **answer_request** on a waiting permission request, and
**notify_user**. In the desktop app it also sees the **terminal panel**: **terminals** (each shell: its tab, name, the
folder it is in and when it last printed), **terminal_output** (the last lines one shows, keys, tokens and e-mail
addresses masked — so it can tell you whether a build, test or server there finished or failed) and **terminal_type**
(a command, or Ctrl+C, typed into one — each time only after you allow it on a card like a permission request, with its
reason; it can never allow its own) and **terminal_open** (new tabs, each a shell in a folder with one command run in
it, asked the same way). Anything else it wants to do asks you like any agent.

The monitor's agents have the same four terminal tools (`hooks/terminal-mcp.mjs`), so an agent asked to start your app
opens it in a tab of the panel — several at once, say backend, frontend and worker, as tabs or as panes of one tab
side by side or one under another (up to four), or as a pane beside a terminal already open — where you watch it and type into
it, instead of a separate window or a background job of its own. Opening a tab and typing into one ask you on the
agent's card every time; reading never does. Neither the tabs nor the agents get the monitor's own `PORT` (a dev
server such as Nuxt or Vite takes `PORT` over its own setting).

The same server gives them **shared_browser**: it starts the shared browser if it is not running and tells them how to
connect, so the pages they look at open where you watch them. Both are in their system prompt too, as the language is,
because Claude Code shows an MCP server's tools by name only until they are looked up: given only the tools, agents
started their dev servers as background jobs and launched browsers of their own.

And **show_artifact**: an agent that made a page for you to look at (an `.html`, `.svg`, picture or `.pdf` file) puts it
up in **Artifacts** by its path, with a title, instead of telling you to open the file.

- **Answering for you.** A permission request reaches it at once — a VS Code session's goes back to VS Code after a
  minute, and it used to hear of one only after two. It allows, without asking, work inside the agent's own project
  folder that can be undone: reading and editing the project's files, builds, tests and the project's own scripts, its
  dependencies, local git that can be undone (add, commit, a branch, stash), its dev server. It leaves to you, with what
  it recommends, any push or history rewrite, deletes beyond build output, anything outside the project, credentials,
  deploys, money and anything it cannot tell is safe, and every question or plan; it can never answer its own
  requests. Each answer it gives appears in the chat with its reason.
- **Speaking up.** The monitor tells it, at most every 15 seconds and only while it is free, about: each permission
  request; a question or plan waiting more than 2 minutes; an agent that finished a turn of a minute or more, failed
  one, or looks stuck; Claude Code logged out, back, or as another account, and the monitor agents waiting for it; the
  plan passing 80 % and 95 %. Each time is a turn, and one after a few minutes' rest reads its whole conversation in
  again, so a finished turn or a usage level waits until something urgent goes anyway, its last turn ended under 4 minutes
  ago, or 20 minutes have passed. It messages or nudges any one agent at most 3 times an hour, a turn it set off is not
  told back to it as news, and one agent's failed turns are told at most twice an hour. It reads the conversation where it matters, handles what it safely can, suggests the next
  step, and alerts you only when you are needed: a highlighted line, a badge on the button and a desktop notification
  with its face on it.
- **The login.** While Claude Code is logged out the assistant cannot work either, so the monitor itself puts the alert
  in its chat, and what happened meanwhile is passed on once the login is back. The account is known to it only as
  logged in or not, and whether it is the same as before (a hash kept in memory): no address or name reaches the model.
- **What it may do** (its settings; kept in `config.json` under `assistant`, and held by the monitor, not only told
  to it). **Answering requests:** *off* — it answers none and tells you what it recommends; *reading only* — it may
  allow only what changes nothing (reading, listing, searching, git status/diff/log/show, tests; one command, no
  chaining or redirection); *in the project* (the default) — as above. Whatever is picked, it can never allow a push or
  history rewrite, a recursive delete, a publish or deploy, or anything about secrets. It never denies: what it would
  not allow stays waiting for you, with its reason and an alert. **It is told about:** each of
  permission requests, questions and plans, finished work, failed turns, stuck agents, the login and the plan's usage
  can be switched off; each one it is told costs a turn.
- These events cost tokens only when one happens; nothing about them is written to disk.

## Desktop app

`desktop/` packages the monitor as a Windows and macOS app: no terminal, and nothing depends on VS Code staying open.
The notes below are written for Windows; what differs on a Mac is under **macOS**.

**Install.** Run `ELOP Crew Setup <version>.exe` (build it with `npm run dist`, below). It installs for the current
user — no admin rights — and starts. The installer is not code-signed, so Windows SmartScreen may warn: *More info → Run anyway*.

**First run.** If Claude Code's settings do not have the monitor's hooks yet, the app offers to add them
(`~/.claude/settings.json`; only the monitor's entries are added or replaced, a backup is kept as
`settings.json.before-agent-monitor`). With Node.js on the PATH the hooks run on it; without, they run on the app
itself. So a new PC needs only **Claude Code**, installed and signed in.

**The window.**
- No Windows title bar. A thin title strip on the window buttons' line holds **← → ⟳**, **− 100% +**, the browsers and the terminal panels' buttons and **⚙ settings**;
  drag it to move the window. Zooming (buttons, **Ctrl + wheel**, **Ctrl + − / 0 / =**) scales the page only — the strip
  stays put — and is remembered. **Alt + ← / →** and **F5** work too; project tabs are history entries.
- The window opens where it was left, at the same size, maximised if it was — after a restart or an update too. If
  that place is on no screen any more (a monitor unplugged), it opens at the default size on the main screen.
- Closing the window keeps the monitor in the tray, with its agents running (or quits, if you turn that off).
- **Memory:** a page past 2 GB, or a terminal panel past 1.5 GB, is drawn again from scratch once the window is not in
  front — the agents, the server and the shells go on as they were, and the shells' screens come back from what is kept
  of their output. Whenever a view passes 1 GB, `memory.log` in the app's folder (`%APPDATA%\Agent Monitor`) notes how
  much each one used (sizes only).
- **Something waiting for you:** while requests wait, the taskbar button and the tray icon carry an orange dot and the
  tray tooltip counts them. A new request flashes the taskbar and sends a desktop notification if the window is not in
  front; so do an agent that looks stuck and a limit passing 80 % or 95 %. Clicking a notification opens the window.
- **A terminal panel**, as in VS Code: the terminal button in the strip, or **Ctrl + `**, opens it under the page, with
  the shells installed here — PowerShell 7, Windows PowerShell, Command Prompt, Git Bash, WSL (on a Mac, the login
  shell and the others in `/etc/shells`). A new one (**+**, or **Ctrl + Shift + `**) starts in the folder of the project
  picked on the page; **⌄** picks the shell (it becomes the default) or another project's folder. The panel's position
  button (beside the keyboard button) puts it at the bottom, or beside the page on the left or right; its inner edge
  drags it taller or wider, and the side and both sizes are kept for the next start. Beside the page, its split button
  stacks the panes, and its tabs go in a column down the panel's outer side, one under another with the whole name —
  or, chosen in the same menu, on top as at the bottom. A tab per shell: double-click it or
  press **F2** to name it, drag it (or **Ctrl + Shift + PgUp / PgDn**) to move it, **Ctrl + PgUp / PgDn** to go to the next one;
  right-click for pin (kept on the left, no × — closed only from its menu), duplicate (same shell and folder), clear,
  close the others or those to the right (pinned ones stay). **Split** a tab (the split button, **Ctrl + Shift + 5**, or its
  menu: right or down) into up to four panes, each its own shell in the folder of the one split — both ways in one tab
  too (split right, then a pane split down: a stack beside a pane, or a grid of four); drag the lines between them to
  resize, **Alt + arrows** to go to the pane that way, × on a pane to close it. **Turn the panes** (its menu, or
  **Alt + Shift + R**) puts panes side by side one above another and back, as a narrow panel beside the page wants.
  The keyboard button at the top right of the panel lists its keys. The keys of Windows Terminal work too: **Ctrl + Shift + W** closes the pane (the tab with its last), **Ctrl + Shift + T**
  a new tab, **Ctrl + Shift + D** duplicates it, **Alt + Shift + = / -** splits right / down, **Alt + Shift + arrows** makes
  the pane bigger or smaller, **Ctrl + Shift + Z** shows it alone (and back), **Ctrl + Tab** / **Ctrl + Shift + Tab** and
  **Ctrl + Alt + 1…9** go to a tab, **Ctrl + = / - / 0** set the text size (kept). The app's stock menu is gone on Windows,
  so Ctrl + R, Ctrl + W and the like reach the shell. A link a program prints as one (claude's sign-in address, say) opens
  in the browser on a click, without asking first.
  The commands an agent ran are in its dialog's **Terminal** tab, not here. Drag the
  top edge for the height, **Ctrl + C** copies a selection (otherwise it goes to the shell), **Ctrl + V** or a right-click
  pastes. Hiding the panel keeps the shells running. A shell cannot outlive the app: when it starts again (an update, a
  restart), the panel comes back — under a `── ↻ 10:45 ──` line with the time — with the same tabs and panes — shell, name, and the folder each was last in (the shells
  say it at every prompt) — and their earlier output, a new shell under it. Each pane keeps its own command history
  (**↑**; a new pane starts with the last of the shared one), across restarts too, instead of the one every PowerShell shares (PowerShell and Git Bash; Command Prompt keeps none).
  A pane where `claude` was running carries it on: the app notes each pane's Claude Code session (and its model,
  permission mode and effort), and when the pane comes back it types `claude --resume <id> …` at the first prompt —
  unless that session is already open somewhere else. The tabs are kept as `terminals.json` written the safe way above;
  a pane whose tab was lost all the same (a file broken before this) comes back from its history file, as a PowerShell or
  Git Bash tab in your home folder with its **↑** history, its old output gone. Desktop app only — the page in a
  browser never reaches a shell.
- **A shortcut from anywhere** (**Ctrl + Alt + J** by default) brings the window up with the keys on the page, so the number
  keys answer the first request at once; pressing it again hides the window. If another program has it, the app takes
  the next free one — pick another in the settings.
- **Updates:** an installed app checks GitHub Releases at start and every six hours, downloads a new version in the
  background and installs it on the next restart — or at once, from the tray or the settings.

**Settings** (⚙ in the strip, or the tray): start at login · close to the tray · the window shortcut · the data folder
(open or change it) · the Claude Code hooks (state, install / update) · updates (check, install) · version, the about dialog,
and open the page in the browser.

**Tray:** open · settings · about · quit (quitting also stops the monitor agents).

- The server runs inside the app. If a monitor is already answering on the port (`npm start` in a terminal), the app
  shows that one instead of starting another.
- The data folder (`config.json`, `boards/`, `.runtime/`) defaults to `~/.claude-agent-monitor`; point it at the folder
  your leaders write their boards to. `MONITOR_HOME` does the same for `npm start`.
- The hooks find the running monitor through `~/.claude-agent-monitor/bridge.json`, wherever it runs from.
- **From Agent Monitor.** The app was called Agent Monitor before. An update keeps everything: the app's settings stay in
  the folder of the old name (`%APPDATA%\Agent Monitor`, on a Mac `~/Library/Application Support/Agent Monitor`), and on
  Windows the install folder, the program file (`Agent Monitor.exe`, which the hooks and the start-at-login entry point at)
  and the start-at-login entry stay as they were; the shortcuts are renamed.

**macOS.**
- **Install.** Open `ELOP-Crew-<version>-arm64.dmg` (Apple silicon) or `-x64.dmg` (Intel) and drag the app to
  Applications. Started from anywhere else, it offers to move itself there first: the hooks remember where the app is.
- **From Agent Monitor.** The new download is `ELOP Crew.app`, beside the old `Agent Monitor.app`; it uses the same
  settings. Once the old app is deleted, the new one offers to install the hooks again (they pointed into the old app);
  turn **start at login** on again in the settings if it was on.
- The app is not signed with an Apple Developer ID, so the first start is refused ("cannot verify the developer").
  Open it once with **right-click → Open**, or allow it in **System Settings → Privacy & Security → Open Anyway**.
- The window buttons (red, yellow, green) sit at the left of the title strip. The shortcuts use **⌘** where Windows uses
  **Ctrl** (**⌘ − / 0 / =**, **⌘R**); the window shortcut is **⌃⌥J** by default.
- The menu bar icon does what the tray does. Requests waiting show as a number on the Dock icon, and a new one bounces it.
  Clicking the Dock icon brings the window back; **⌘Q** quits and stops the monitor agents.
- **Updates:** macOS installs an update only into a signed app, so the Mac app checks GitHub Releases as on Windows but
  only tells you a new version is out (a notification, the menu, the settings) and opens the release page to download it.
- Hooks: an app started from the Finder does not see your shell's PATH, so it asks your login shell where `node` is
  (nvm, fnm, Homebrew). Without Node.js the hooks run on the app itself, as on Windows.

Build it yourself:

```bash
cd desktop
npm install          # Electron and electron-builder, only for the app — the monitor itself stays dependency-free
npm start            # run it from source
npm run try          # this checkout beside the installed app, to test before a release (below)
npm run dist         # dist/ELOP Crew Setup <version>.exe
npm run dist:mac     # on a Mac: dist/ELOP-Crew-<version>-{arm64,x64}.{dmg,zip}
```

`npm run try` opens a **test app** next to the installed one: its own port (4799), profile and data folder, marked
**TEST** in the header and the tray. It starts from a copy of the installed app's names, looks, tab order, boards and last
usage numbers, but not its agent list, and it sends no notifications, takes no global shortcut, installs no hooks and
does not ask Anthropic for usage. Its settings window leaves out start at login, the shortcut and the hook install, which
would change the installed app's. Approvals and page messages keep going to the installed app, whose hooks are untouched.

The Windows installer is built on Windows and the Mac app on a Mac.

To release a version the installed apps pick up: raise `version` in `desktop/package.json`, then
`GH_TOKEN=<a token that may write releases> npm run release`. It builds the installer and uploads it with `latest.yml`
to a GitHub release of that version; the apps find it within six hours, or at once with **Check now** in the settings.
For the Mac, run `GH_TOKEN=… npm run release:mac` on a Mac for the same version: it adds the disk images, the zips and
`latest-mac.yml` to that release.
Either one creates the release if it is not there yet (push the commit first: the tag is made from it on GitHub), and adds
to it however long ago it was published, so the two can be run hours apart.

## Demo reel

`tools/reel/` records the short vertical video (1080×1920, 18 s) used on Instagram: a pile of Claude windows, then the
robots up close, the team chat, a request waiting for an answer, and the name at the end. It runs the real page on made-up
data — no session, conversation or account of this PC appears in it.

```bash
cd tools/reel
npm install          # ffmpeg, only for this tool; Electron comes from desktop/
npm run record       # out/reel.mp4, and a few stills in out/stills/ to check it
```

The scenes, captions and timing are in `reel.html`; the demo projects and agents in `demo-server.js`.

The same folder records the YouTube walkthrough (1920×1080, about 4 min 40 s, Korean or English captions): the whole desktop app —
its title strip, the page, the terminal panel and the settings window, each the app's own file with its bridge stood in
for — driven scene by scene with a pointer: the dashboard, team chat and board, approvals and questions, an agent's
window, the assistant, the terminal panel with an agent's split tab, processes, usage and settings. Made-up data again.

```bash
npm run record:youtube              # out/youtube.mp4, a still every 3 s in out/yt-stills/
npm run record:youtube -- --thumb   # out/youtube-thumb.png, 1280×720
npm run record:youtube -- --lang=en # the English one: out/youtube-en.mp4 (and --thumb: out/youtube-thumb-en.png)
npm run record:youtube -- --from=7 --len=40 --stills-only   # one scene, stills only, to check it
```

Scenes, captions and the pretend shell are in `youtube.html`; the demo team, conversations and processes in `yt-demo.js`;
every Korean line of both, in English, in `yt-en.js` (the demo server puts its answers through it, the stage its captions).

And the office on its own (Korean captions, made-up data): a YouTube video, 1920×1080, about 2 min 40 s — the building,
a project's room and its robots, an approval over a head, the assistant walking to a desk, a conversation, the library,
the hours and the weather going by — and a vertical Short of it, 1080×1920, about 36 s.

```bash
npm run record:office                # out/office.mp4, a still every 3 s in out/office-stills/
npm run record:office -- --short     # out/office-short.mp4, out/office-short-stills/
npm run record:office -- --from=4 --len=20 --stills-only   # one scene, stills only, to check it
```

The scenes and captions are in `office.html` (it steers the office's camera, hour and weather through an `office-demo`
event); the room's made-up folder for the library in `yt-demo.js`.

## Board format

See `boards/example.json`.

- `status` is one of `running | queued | blocked | done`; `order` sets the queue position.
- `"auto": true` turns auto-run on. A task's `session` is the agent it is for (none: any agent but the leader takes it),
  `detail` is what the agent is told besides the title, and `needs` lists titles of tasks that must be done first.
  An agent is handed at most 40 tasks a day.
- `decisions` holds questions for a human, `{ "title": "…", "status": "open" }` (answered from the page:
  `answered` with an `answer`), and records of decisions already made, `{ "text": "…", "by": "-7f", "at": "<ISO time>" }`.
  Records are listed after the questions, newest first, as decided — who and when, nothing to answer — and the
  column's count is the questions still waiting.
- `roles` maps a session to a short role, e.g. `{ "-0f": "auth · simulation" }`.
- `session` and the keys of `roles` may be a short name (`-0f`), a full session name or a nickname (`Tom`, `민준`).
- `boards/*.json` and `config.json` are local state and are not committed.

## Testing

`npm run test:e2e` (`node test/e2e.mjs`) runs the monitor's agents end to end: a server of its own (its own data
folder, link file and port) and real claude processes on haiku in throwaway folders under the temp folder — a few cents
a run, a minute or so. It checks that an agent answers its first message; that its claude goes by the page's names;
that a tool it must ask for (Write) shows as a request and runs once allowed; that a message one agent sends another
by name reaches it though their permission modes differ; that one sent with the crew tools reaches it as from the sender, without an approval, and is answered the same way; that the arguments its claude starts with match
`test/args.baseline.txt`; that the "/" list comes back for its folder; that a new mode and effort are taken by its running
claude without a restart, and the mods' drawing requests are answered; that, the server killed hard and started again, the
agents are back and carry on the same conversation; and that with auto-run on an agent is handed its queued task and TASK
DONE marks it done. `--keep` leaves
the folders (and `server.log`) to look at, `--only=start,name,…` runs some of the checks, and `--save-args` writes the
baseline anew — only when the arguments were meant to change. Run it before and after a change to how agents run.

How an agent is run is its driver's: `drivers/claude.mjs` starts the installed claude, writes its messages, sends it
control requests and turns what it prints into the page's events, and says when a turn ended and when its process is
gone. `agents.mjs` keeps what every agent has whatever runs it — the list, events and state, carrying agents on after a
restart, a login back or a usage limit, the API. Every agent runs on the Claude driver for now; another model's CLI
would be a driver of its own beside it.

## Made by ELOP Studio

<a href="https://elopstudio.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/elop-logo-white.png">
    <img src="docs/elop-logo-black.png" alt="ELOP Studio" height="48">
  </picture>
</a>

Built and maintained by [ELOP Studio](https://elopstudio.com) (이롭스튜디오).

## License

[PolyForm Noncommercial 1.0.0](LICENSE). Free for personal use and for other noncommercial purposes — study,
hobby projects, research, and noncommercial organisations such as schools and charities. **Commercial use needs a
separate licence from [ELOP Studio](https://elopstudio.com).**

Versions up to 0.2.4 were released under MIT; a copy obtained under MIT keeps those terms. From 0.2.5 on, this
licence applies.
