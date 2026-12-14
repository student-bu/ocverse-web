<p align="center">
  <img src="docs/images/cover-en.jpg" width="100%" alt="OCverse · Your characters and the stories they carry. Luna overlooks the harbor at night.">
</p>

<p align="center">
  <a href="README.md">简体中文</a>　·　<b>English</b>　　✦　　<a href="#start">Run locally</a>　·　<a href="docs/changes.md">Product updates</a>　·　<a href="#privacy">Data and privacy</a>
</p>

**OCverse is a private studio for original characters.** Keep portraits, outfit references, and scraps of story in one place. Give each chapter of a character’s life its own profile, then choose what to share with an artist, a friend, or a co-writer.

> **Desktop v0.1.3** · Watch five characters make their entrance and explore twenty illustrations. Arrange images and notes on the inspiration board, then review what goes into each profile. [Read the changelog (Chinese)](docs/changes.md)

## Who takes the lead tonight?

Choose a portrait from the row below the main card. Move your pointer across the card to see the foreground and background shift, then open the character’s profile. Press `⌘ K` or `Ctrl K` to find someone by name, title, or world.

[![The character collection with Luna selected and five portraits below](docs/images/collection.jpg)](docs/images/collection.jpg)

## One character, two chapters

At fifteen, Luna stood her first solo watch at the tide tower in an oversized purple hoodie. At nineteen, she wears a moon-embroidered cloak and walks the coast in search of a missing messenger.

Switch between those two eras to edit each story independently. Each has its own text revision history. Use the arrows below Luna to change her outfit, or choose `＋` to pair a new look with a backdrop and accent color.

[![Luna’s adult profile with her portrait, traits, backstory, and reference gallery](docs/images/profile.jpg)](docs/images/profile.jpg)

## Start with one detail

> She called it a nuisance. She still left a light on for Kai.

Is that a personality trait or the start of a scene? Save the thought to Luna’s inspiration library. Pick a category when you’re ready. It only becomes part of her active profile after you confirm. To try out her voice, open the full-screen conversation and step into the harbor.

| [![Luna’s inspiration board with notes and images](docs/images/idea-canvas.jpg)](docs/images/idea-canvas.jpg) | [![Luna speaking at the harbor](docs/images/conversation.jpg)](docs/images/conversation.jpg) |
|:---:|:---:|
| **Inspiration** · Save first, decide later | **Conversation** · Press `Esc` to bring the controls back |

## Choose what leaves the studio

- **Commission an artist** with a brief that includes appearance notes, a palette, and reference art.
- **Introduce a character to friends** by selecting the fields they can see. Check the guest preview, then download a standalone HTML page.
- **Write together** with a profile that includes the current era’s backstory and relationships. Print to PDF or export JSON.

<a id="start"></a>

## Run locally

Version **v0.1.3** includes five sample characters. The **app interface is in Simplified Chinese**. No account or API key is required to run it. Dialogue uses simulated replies, and simple local rules suggest categories and flag a few profile conflicts. No online model is connected.

Install Node.js 22.12 or later. You’ll need access to this private repository to clone it.

```sh
git clone https://github.com/student-bu/ocverse-web.git
cd ocverse-web
npm ci
npm run dev
```

Open [OCverse](http://127.0.0.1:5186/) and select Luna. Open **灵感库** (Inspiration), find **留给 Kai 的灯** (A light for Kai), then choose **融合至设定** to review the changes and **确认融合并写入设定** to save them. Return to **修改历史** (Revision history) to see what changed.

<details>
<summary>Setup and development notes</summary>

- Already have the source? Run `npm ci` and `npm run dev` in the project root. On macOS you can double-click `启动 OCverse.command` after installing dependencies.
- Covers, backgrounds and references support PNG, JPEG, WebP or AVIF up to 8 MB each. For the character layer, use a transparent PNG, WebP or AVIF. Your original cover stays on the character card.
- Press Esc to skip the reveal. In the character profile, switch between motion and the original artwork or use the film icon to attach separate MP4 or WebM clips for the entrance and idle loop of the current look. Playback depends on browser codec support. Keep a copy of the video. It stays in this browser and is excluded from exports and shares.
- Built with React 19, Vite 7, and IndexedDB. Use `npm run check` for type checking, `npm test` for tests, `npm run build` for production builds, and `npm run preview` to preview a build. Development and preview share port 5186.
- The [Figma interaction map](https://www.figma.com/design/Uzz9JIYLbSwL9NMXLPUFIl/OC?node-id=72-1383) requires access to the design file.

</details>

<a id="privacy"></a>

## Data and privacy

**Your work stays in this browser.** Use the same browser, host, and port to return to your data. There’s no cloud sync. Clearing site data removes your records. Profile and idea drafts survive navigation and reloads in the same tab. Save them before closing the tab. Conflicting edits are kept as a separate copy. Export important work regularly. Exports leave out drafts, conversations, and revision history, so they can’t restore a complete library.

Local preview links work only in the same browser. Downloaded HTML pages can be opened offline and cannot be revoked once sent. Review the text and artwork before sharing.
