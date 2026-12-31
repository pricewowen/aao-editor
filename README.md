<div align="center">

<h1><img src="app/img/title_offline.svg" alt="Ace Attorney Offline Editor" width="480"></h1>

**Portable offline version of the [Ace Attorney Online](https://aaonline.fr) trial editor.**

Offline editor by **Owen Price** (**Aoiakaishioni**)

[Screenshots](#screenshots) ·
[Get started](#get-started) ·
[Compatibility](#compatibility) ·
[Your trials](#your-trials) ·
[Share and import](#share-and-import) ·
[Help](#help) ·
[Credits](#credits)

</div>

---

- **Easy to start.** Unzip it and double-click one file. Nothing gets installed.
- **The editor you know.** Create, edit and play trials just like on the website.
- **Saved on your PC.** Your last 20 backups are kept automatically.
- **Works with others.** Open and make cases for AAO Offline Player, or move a trial to the
  website.

> [!NOTE]
> This is a free, unofficial fan project. It is not affiliated with Capcom or the Ace Attorney
> Online team.

## Screenshots

<div align="center">

<img src="docs/images/editor.png" alt="The Storyboard tab of the trial editor" width="800"><br>
<b>Trial editor.</b> Write your case frame by frame, with characters, evidence, music and sounds.

<br>

<img src="docs/images/player.png" alt="A trial being played" width="800"><br>
<b>Player.</b> Test your trial, or play it from start to finish.

<br>

<img src="docs/images/manager.png" alt="The trial manager with a list of trials" width="800"><br>
<b>Trial manager.</b> Create, import and open all your trials in one place.

</div>

## Get started

1. **Download** the file ending in `windows-x64.zip` from the
   [Releases page](https://github.com/pricewowen/aao-editor/releases) and unzip it.
2. **Double-click `Start Editor.bat`.** Windows may warn you that the file came from the
   internet. The editor then opens in your browser.
3. **Set your name** in **Settings**. It is shown as the author of your trials.
4. **Create a trial** in **Manager**. Then press **Edit** and **Open in editor**.

> [!NOTE]
> The editor comes with only a small sample of AAO's images, music and sounds. To use AAO's full
> asset library, you need to [add it yourself](#your-trials).

> [!IMPORTANT]
> Keep the Command Prompt window open while you work. When you are done, save your trial and
> close that window.

## Compatibility

| | Details |
| --- | --- |
| **System** | 64-bit Windows, tested on Windows 11 |
| **Browser** | An up-to-date browser, tested in Edge and Chrome |
| **Ace Attorney Online** | Built from its public code [of December 23, 2024](https://bitbucket.org/AceAttorneyOnline/aao-game-creation-engine/commits/8d6357ab8e676c22d6627d624a801c2d429d9867) |
| **Trials** | AAO's version 6 format. Older formats can't be imported |
| **Languages** | English, French, German and Spanish |
| **Internet** | Not needed, except for images and sounds linked from websites |

## Your trials

Your trials are in the `trials` folder. **Keep it safe.** Each time the editor starts, it copies
them to the `backups` folder if anything has changed.

- **Your own images and sounds** must be links to files hosted online.
- **AAO's default images and sounds** are not all included. Add the full library below.

<details>
<summary><b>Add AAO's full set of images and sounds</b></summary>

<br>

1. Download [library.zip](https://drive.google.com/file/d/1Lu4cKtZB7ztY34Dk-NGzNb8RaT2Rcz-L/view?usp=sharing)
   (about 1 GB) and unzip it.
2. Put the `library` folder next to `Start Editor.bat`. The `images`, `music` and `sounds` folders
   must be directly inside it.
3. Reload the editor.

</details>

<details>
<summary><b>Restore a backup</b></summary>

<br>

This replaces your current trials with the ones in the backup.

1. Close the editor, and make a copy of your `trials` folder in case you change your mind.
2. Open `backups` and pick a folder by its date and time. The time is in UTC, so it may differ
   from your clock.
3. Copy everything in it into `trials`.
4. If there is a `backups/files` folder, copy that into `trials` too.
5. Start the editor again.

</details>

<details>
<summary><b>Update to a new version</b></summary>

<br>

1. Close the editor and unzip the new version into a **new** folder.
2. Copy your `trials` folder into it, and `backups` and `library` if you have them.
3. Start the new version and check your trials before you delete the old folder.

</details>

## Share and import

Save your trial first. The export buttons are in **Manager**, under **Edit**.

| I want to… | Do this |
| --- | --- |
| Open a case from [AAO Offline Player](https://github.com/TheMystery28/aao-offline-player) | Press **Import** in **Manager** and choose the `.aaocase` file. |
| Open a trial from the website | Save its data as a `.txt` file while the website is up, for example with Ferdielance's bookmarklet. Then **Import** it. |
| Play or share my trial in AAO Offline Player | Press **Export for AAO Offline Player**, then import the file in the player. |
| Put my trial on the website | Press **Export for Ace Attorney Online** and follow the steps. The website has to be up. |

Importing never changes the trials you already have. Some images and sounds of an imported case
may be only on your PC. Host those online before you put the trial on the website. The export
page lists them.

> [!TIP]
> If AAO Offline Player lists some files as failed, press its **Retry** button. To update a case
> that is already in the player, delete it there first.

## Help

| Problem | What to do |
| --- | --- |
| The page does not load | Run `Start Editor.bat` again and keep its window open. |
| "PHP cannot start" | Install the [Microsoft Visual C++ runtime](https://aka.ms/vs/17/release/vc_redist.x64.exe), then try again. |
| "trials.sqlite is empty or damaged" | Restore a backup, as explained in [Your trials](#your-trials). |
| A trial was deleted by mistake | Press **Import** in **Manager** and choose its file from the `trials/deleted` folder. |
| Images or music are missing | They may be [AAO files you don't have](#your-trials), or links that no longer work. |
| A link turns red and is not saved | It has to be a link to a file hosted online, starting with `http://` or `https://`. |
| Something else | [Open an issue](https://github.com/pricewowen/aao-editor/issues). If there is a file named `errors.log` in the `php` folder, include it. |

## Credits

**Ace Attorney Offline Editor** was created by **Owen Price** (**Aoiakaishioni** on
Ace Attorney Online). It is built on Ace Attorney Online and would not exist without it.

**Ace Attorney Online** was founded in 2006 by **Unas**, its developer and administrator, and
**Spparrow**, who had the original idea. The editor and player are the work of Unas and the AAO
contributors. The full team is on the editor's **About** page.

**Thanks to**

- **TimeAxis**, whose community guide to running AAO locally led to this project.
- **TheMystery28**, for [AAO Offline Player](https://github.com/TheMystery28/aao-offline-player)
  and its case file format.
- **falko17**, for [Ace Attorney Offline](https://github.com/falko17/aaoffline), whose file names
  help imports find their original links.

<details>
<summary><b>Other work included here</b></summary>

<br>

- A modified version of the
  [AAO Game Creation Engine](https://bitbucket.org/AceAttorneyOnline/aao-game-creation-engine).
- [howler.js](https://howlerjs.com) by James Simpson of GoldFire Studios (MIT).
- The [PW Extended](https://www.dafont.com/pw-extended.font) font by jeti (personal use only).
- A sample piano track by Steven Corteus.
- Small scripts from php.js (MIT) and webtoolkit.info, and code adapted from adiff and xdiff by
  Dominic Tarr (MIT).
- An empty [phpBB](https://www.phpbb.com) database (GPL-2.0).
- This product includes PHP software, freely available from <http://www.php.net/software/>.

License texts are in `local/licenses`, where available. Those for PHP are `license.txt` and
`readme-redist-bins.txt` in the `php` folder.

</details>

## Legal

This project is not sold and earns no money. Ace Attorney and its characters, artwork and music
are © Capcom Co., Ltd.

AAO's code belongs to its authors and came without a license, so this project grants no rights
to it. The other work listed above keeps its own terms.

This project is meant to support Ace Attorney Online, not replace it. If anyone who runs Ace
Attorney Online would like it changed, shut down or removed, I will gladly do so. Please
[open an issue](https://github.com/pricewowen/aao-editor/issues). The same goes for anyone else
whose work is included here.
