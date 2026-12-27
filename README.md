# Discord Mini Mode

A Chrome extension that strips Discord down to just the chat. Hide the server list, the channel list, the toolbars and the GIF, sticker and gift buttons, and get the full width back.

**[Add it from the Chrome Web Store](https://chromewebstore.google.com/detail/discord-mini-mode/hbjfomcdlmkadkhaeamebgkcmkkbcgff)**. It's free, with more than 300 users and a 5.0 average from 2 ratings (December 2026).

![Discord in a narrow window before and after Mini Mode](docs/before-and-after.png)

## Why I Made It

I was travelling with just one laptop, and I needed a small Discord window beside my work to talk to my AI agent. In a narrow window, Discord's sidebars take up most of the space and the chat is squeezed to a word or two a line. I wanted the conversation and nothing else.

## What It Does

- **One switch** in Discord's title bar, or in the extension's popup, turns Mini Mode on and off.
- **A channel drawer** slides out when you need to change channel, then gets out of the way.
- **You choose what goes.** Eight parts of Discord can be shown or hidden one by one.
- **It remembers** your choices when you reload.

![The controls for choosing what to hide](docs/controls.png)

## Privacy

It collects nothing. Your settings stay in your browser, and it only runs on discord.com. The full policy is in [privacy_policy.html](privacy_policy.html).

## Running It From The Code

There is no build step.

1. Download this project.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Open or reload Discord in Chrome.

## How It's Built

Plain HTML, CSS and JavaScript, with no libraries.

- `content.js` runs on Discord and does the work: the title bar switch, the drawer, and hiding each part.
- `popup.html` and `popup.js` are the controls.
- `background.js` starts it in Discord tabs that were already open when you installed it.

Discord changes its page often and gives its parts generated names. Wherever it can, the extension finds them by their accessibility labels, which change far less.

If something stops hiding, please [open an issue](https://github.com/couriard/discord-mini-mode/issues).

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE). You can use, change and share this for free, but you can't sell it or use it to make money. Want to use it commercially? Get in touch through GitHub.

This is an independent project and isn't connected to Discord.
