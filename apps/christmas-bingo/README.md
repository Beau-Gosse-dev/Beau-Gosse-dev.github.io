# Christmas Bingo

Someone asks for the scissors every Christmas. Put that on a bingo card and someone will ask on purpose. This game hides every square until the host sees or hears it happen.

Each player gets a shuffled card in a phone browser. The host taps **Reveal** once and the matching squares open automatically. The server checks every card, even if a player has put their phone away.

[Preview with a sample round](https://beau-gosse-dev.github.io/projects/christmas-bingo/) · [Download the game ZIP](https://beau-gosse-dev.github.io/downloads/christmas-bingo.zip)

## Setup

Use a computer with Python 3.9 or newer on a trusted home network. Players only need a browser. The fonts and QR code generator come with the game, so you can play offline. Unzip the download and keep the files together. Run commands from the extracted folder.

### Mac

Open **Start Christmas Bingo.command**. It starts the server, opens the host dashboard and keeps the Mac awake during play. If you use your own Python installation, or the launcher is unavailable, run this in Terminal instead.

```sh
python3 app/server.py --open
```

### Manual network setup

The Mac launcher discovers the network automatically. You can also set a specific private address and subnet prefix with `--lan`. Use the computer's Wi-Fi or Ethernet address and its actual prefix. For example, a mask of `255.255.255.0` means `/24`. Replace the example address below. Keep the computer awake and allow incoming connections only on the trusted home network.

On Linux, run `ip -4 addr` to find the address and prefix for your home network.

```sh
python3 app/server.py --lan 192.168.1.20/24 --open
```

On Windows, run `Get-NetIPAddress -AddressFamily IPv4` in PowerShell and use the IPAddress and PrefixLength of the home adapter.

```powershell
py -3 app/server.py --lan 192.168.1.20/24 --open
```

The game has been tested on macOS. The manual Windows and Linux commands are provided for people who want to try it on other systems.

### First game

1. On the host computer, open the address shown in the terminal. The default dashboard is [http://127.0.0.1:8787/host](http://127.0.0.1:8787/host). Leave the terminal open throughout the game.
2. Choose **Add items**, select a card size and enter one phrase or action per line. For a quick start, paste the contents of [sample-list.txt](sample-list.txt). Save the list.
3. To control the game from your phone, select **Host on phone**. Scan this private code yourself. It gives full access to the list and controls. It works once within five minutes. You can revoke paired phones from the host computer.
4. Choose **Show invitation** to cover the list. Players on the same home network scan the player QR code and enter distinct names. Use the full player URL shown in the terminal if the camera cannot scan it.
5. Select **Start round**. Search for an item and tap **Reveal** as soon as it happens. Players can tap an open square to read the full text. Tap **Undo** to correct a mistake, including a winning reveal.

| Card | Minimum items | Free center |
| --- | ---: | :---: |
| 3 × 3 | 8 | Yes |
| 4 × 4 | 16 | No |
| 5 × 5 | 24 | Yes |

With exactly the minimum, everyone gets the same items in different positions. Add extra items to vary which ones appear on each card. The first complete row, column or diagonal wins.

### Playing for second and third place

Once someone gets bingo, the host can select **Keep playing** to continue with the same cards and marks. Each player can place once. Players who finish on the same reveal share a place, so if two people tie for second, third is still up for grabs. Play ends at third place or when everyone has bingo.

A banner announces each new place on the host screen and player phones. Players can scroll below their cards to see the standings, even after refreshing. **Undo** recalculates the standings from the remaining reveals.

**New round** clears the marks. You can keep the players signed in and change the list before dealing again.

## Reconnecting and saving

- Use the same link and browser to get your card back. Keep cookies enabled. For a new device or missing cookie, the host can select the player in **Players** and choose **Restore on another device**. Only that player should scan the recovery code. The old sign-in ends.
- Use the main Wi-Fi. Guest networks can isolate phones from the computer. If a VPN is active, check whether it allows local access. On Android, check the browser's **Nearby devices** permission if present.
- Stop the server with Control-C. Restarting with the same data directory resumes the current round. If the computer moves networks, restart it and use the new invitation.
- To choose another port, pass `--port 8888`. Use `--data PATH` to select a separate private save folder.

## Privacy

The game uses plain HTTP on a trusted LAN. Anyone on that network with the player URL can join during an open round. Anyone using the host computer can access the local dashboard. Keep it off public networks and avoid port forwarding and public proxies. GitHub Pages hosts the preview and download. Your running game does not connect to GitHub.

The save file contains the secret list, names, session identifiers, cards and reveals. Keep it private. Default locations are listed below.

- macOS — `~/Library/Application Support/Christmas Bingo/game.json`
- Linux — `$XDG_DATA_HOME/christmas-bingo/game.json` or `~/.local/share/christmas-bingo/game.json`
- Windows — `%LOCALAPPDATA%\Christmas Bingo\game.json`

## License

The project uses the [MIT license](LICENSE). Bundled dependencies keep their own licenses.

- [Segno 1.6.6](app/vendor/segno/LICENSE) generates QR codes locally.
- [DM Sans](app/vendor/dm-sans-LICENSE.txt) and [Fraunces](app/vendor/fraunces-LICENSE.txt) are bundled under the SIL Open Font License.
