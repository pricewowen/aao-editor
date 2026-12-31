# Ace Attorney Offline Editor

The trial editor and player from [Ace Attorney Online](https://aaonline.fr) (AAO), set
up to run on a Windows PC without the website. Offline editor by **Owen Price**.

> [!NOTE]
> This is a free, non-profit fan project. It is unofficial and not affiliated with
> Capcom or the Ace Attorney Online team.

[Quick start](#quick-start) ·
[What works offline](#what-works-offline) ·
[Your trials](#your-trials) ·
[Updating](#updating) ·
[Troubleshooting](#troubleshooting) ·
[Credits](#credits)

## Overview

AAO is a fan-run website for making, sharing and playing courtroom adventures. Its
editor normally needs the website to be up. This project runs the same editor and player
on your own computer, so you can keep working when the site is down or you have no
connection.

- **Simple to run.** Double-click one file. There is no web server or database to set up.
- **Local.** Your trials are saved as files on your PC, and only your PC can open the editor.
- **Backed up.** The last 20 versions of your trials are kept automatically.
- **No ads or tracking.** The website's ad and analytics scripts are blocked.

## Quick start

You need 64-bit Windows and an up-to-date web browser.

1. Download the file ending in `windows-x64.zip` from the
   [Releases page](https://github.com/pricewowen/aao-editor/releases) and unzip it
   wherever you like.
2. Double-click **`Start Editor.bat`**. Windows may warn that the file came from the
   internet. Nothing is installed system-wide.
3. The trial manager opens in your browser at <http://localhost:8123/manager.php>.
4. Open **Settings** and enter your name. It is shown as the author of your trials.
5. In **Manager**, under **Create a new trial**, enter a title and create it. Then press
   **Edit**.

Keep the black window open while you work. To stop, save your trial and close it.

If you download the source code instead, the first start needs the internet. It gets a
portable copy of PHP from php.net (about 30 MB).

## What works offline

| Feature | Offline? |
| --- | --- |
| Creating, editing, saving and playing trials | Yes |
| Opening cases from AAO Offline Player, and making cases for it | Yes |
| Sprites, backgrounds and sounds included in AAO's code | Yes, a small sample of the site's library |
| Custom images and music, linked from other websites | Only with an internet connection |
| The site's full library of default assets | Not included. You can [add it yourself](#asset-library) |
| Forums, accounts, collaboration and publishing | No, these need the website |

## Your trials

Everything you write is in `trials/`. **Keep that folder safe.** Each time the editor
starts, it copies your trials to `backups/` if anything has changed since the last copy.

### Your name

Set your name and the menu language in **Settings**. You can change them at any time. All
your trials stay yours and show the new name.

### Custom files

Custom images and sounds must be links to files hosted online, starting with `http://` or
`https://`. The editor refuses files on your PC, because they would not load for anyone
else. AAO's built-in files are not affected. Files that come with an
[imported case](#import-a-trial-or-a-case) are the one exception.

### Asset library

The website has a large library of default sprites, backgrounds, music and sounds. It is not
part of this project. Without it, trials that use those files show blank images and play no
music.

If you have a copy of the library, make a folder named `library` next to `trials/` and put
its `images`, `music` and `sounds` folders inside:

```
library/
  images/
  music/
  sounds/
```

In a copy of AAO's own folders, these three are in `_test/test_install/resources`. Copy only
those three. Don't copy a `config.php` that comes with them. Reload the editor and the files
appear in its menus. If one of the three is missing, the included samples are used for it.

### Restore a backup

1. Stop the editor.
2. Open `backups/` and pick a folder. Each is named after the date and time it was made,
   in UTC rather than your local time.
3. Copy everything in it, except `fingerprint`, into `trials/`.
4. If images or sounds of an imported case are missing, copy `backups/files/` into `trials/` too.
5. Start the editor again.

### Import a trial or a case

In the trial manager, press **Import** and choose a file:

- A case file (`.aaocase`) from
  [AAO Offline Player](https://github.com/TheMystery28/aao-offline-player). It can hold one
  trial, a series or a whole collection.
- A trial's data (`.txt`), downloaded with **Export for Ace Attorney Online** or kept in
  `trials/deleted/`.

Everything is added as new trials, so the ones you have don't change. If someone else made
the trial, their name is added to its title.

A case file holds a copy of every image and sound. The import puts the original links back
where it can. Some links cannot be found again, for example in cases that were first
downloaded with Ace Attorney Offline (`aaoffline`). Those files are then kept in
`trials/files/`. They work on your PC, but won't load for other players, so host them online
and update their links before you publish the trial.

The next start copies those files to `backups/files/`, once for all backups. Deleting a trial
leaves its files in both places.

### Export for AAO Offline Player

1. Save the trial in the editor. In the trial manager, press **Edit**, then
   **Export for AAO Offline Player**.
2. If the trial is part of a series, choose whether to include all of it.
3. Press **Make case file**, then import the file in the player.

The case file includes the built-in images and sounds that the trial uses. Images and music
linked from websites stay links. The player may list them as failed. Press its **Retry**
button to download them. To update a case that is already in the player, delete it there
first.

In a series, the player goes on to the next part even after an ending that is set to do
nothing. In this editor, the trial just ends there.

### Get a deleted trial back

Deleting a trial leaves a copy of its last saved version in `trials/deleted/`, under its
title. To bring it back, use **Import** and choose that file. The trial's own backups are not
kept.

### Move a trial to the website

You need an AAO account, and the website has to be up.

1. Save the trial in the editor. In the trial manager, press **Edit**, then
   **Export for Ace Attorney Online**.
2. Follow the steps shown there. They copy the trial's data into a new, empty trial on the
   website.

The export page lists custom files that are not online, and jumps between the parts of a
series that you need to choose again on the website.

### Bring in a trial from the website

You need the trial's data, saved from the website while it is up as a `.txt` file. AAO
players use a bookmarklet by Ferdielance for this. Then use **Import** in the trial manager
and choose that file.

## Updating

1. Stop the editor.
2. Unzip the new version into a new folder. Don't unzip it over the old one.
3. Copy your old `trials/` folder into the new one. Copy `backups/` too if you want to keep it,
   and `library/` if you added one.
4. Start the new version and check your trials before deleting the old folder.

## Project layout

| Folder | Contents |
| --- | --- |
| `app/` | AAO's own code, with the small changes listed below |
| `local/` | The files that make it run offline |
| `trials/` | **Your trials**, deleted trials and files from imported cases |
| `backups/` | Copies of your trials |
| `library/` | AAO's default assets, if you [added them](#asset-library) |
| `php/` | Portable PHP, only the parts the editor uses. Delete it to download a fresh copy. |

`app/` is based on the `develop` branch of the
[AAO Game Creation Engine](https://bitbucket.org/AceAttorneyOnline/aao-game-creation-engine),
commit `8d6357a`. The changes are:

- `db_op.php`: creating, renaming and deleting trials now works on Windows.
- `manager.php` and `layout/`: links and options that need the website are hidden. Settings,
  Import and the two exports are added.
- `includes/TrialMetadataHandlerV5.class.php`: a copy is kept of every deleted trial that
  is not empty, whatever its size.
- `includes/TrialSequenceHandlerV5.class.php`: the parts of a series can be put in another
  order.
- `config.php`: points to the folders used here, uses `library/` when it is there and sets
  the page title.
- `default_data.js.php`: the browser no longer caches the asset menus, so a new library shows
  up at once.
- `editor.php`, `player.php`, `about.php`, `img/title_offline.svg` and the matching scripts:
  this version's title and credit.
- `Javascript/form_elements.js` and `web_links.js`: custom files must be web links.
- `Javascript/player_sound.js`: going from one part of a series to another no longer freezes,
  nor does loading a save made while no music was playing.
- `Javascript/export.js`, `export_player.js`, `import.js` and `case_files.js`: the import and
  export pages.
- `Languages/`: `offline.js` holds the text added here. The language menu shows names such
  as English instead of `language_en`.

To build a release zip, start the editor once so that PHP is there, then run this from the
main folder. The zip goes in `release/` and never includes your trials or
`library/`.

```
powershell -ExecutionPolicy Bypass -File local\make-release.ps1 0.1.0
```

## Troubleshooting

| Problem | What to do |
| --- | --- |
| PHP cannot start | Install the [Microsoft Visual C++ runtime](https://aka.ms/vs/17/release/vc_redist.x64.exe), then try again. |
| The page does not load | Run `Start Editor.bat` again and keep its window open. |
| A page is blank or shows an error | Look in `php/errors.log`. PHP writes its errors there. |
| A custom file's address turns red and is not saved | It has to be a link to a file hosted online. See [Custom files](#custom-files). |
| Characters, backgrounds or music are missing | The trial uses files from the website's library, which you can [add yourself](#asset-library), or from a site that is unreachable. |
| Trials disappeared after adding an asset pack | The pack replaced `app/config.php`. Put back the one from this repository. Your trials are still in `trials/`. |

## Credits

**Ace Attorney Offline Editor** was created by **Owen Price**. It is built on Ace Attorney
Online and would not exist without it.

Ace Attorney Online was founded in 2006 by **Unas**, its developer and administrator, and
**Spparrow**, who had the original idea. The editor and player are the work of Unas and
the AAO contributors. The full team is listed on the editor's **About** page.

Thanks also to:

- **TimeAxis**, whose community guide to running AAO locally led to this setup.
- **TheMystery28**, whose [AAO Offline Player](https://github.com/TheMystery28/aao-offline-player)
  defines the `.aaocase` format used for import and export.
- **falko17**, whose [Ace Attorney Offline](https://github.com/falko17/aaoffline) (`aaoffline`)
  names files in a way that lets the import find their original links.

No code from those two tools is included.

Third-party work included here, with license texts in `local/licenses/` where available:

- [howler.js](https://howlerjs.com) by James Simpson of GoldFire Studios (MIT).
- The [PW Extended](https://www.dafont.com/pw-extended.font) font by jeti (personal use only).
- A sample piano track by Steven Corteus.
- Small scripts in AAO's code from php.js (MIT) and webtoolkit.info, and code adapted from adiff
  and xdiff by Dominic Tarr (MIT).
- An empty [phpBB](https://www.phpbb.com) database (GPL-2.0), which stands in for the website's
  accounts.
- This product includes PHP software, freely available from <http://www.php.net/software/>. Its
  terms and those of its libraries are in `php/license.txt` and `php/readme-redist-bins.txt`.

## Legal

This project is not sold and earns no money. Ace Attorney and its characters, artwork and
music are © Capcom Co., Ltd.

AAO's code belongs to its authors and came without a license, so this project grants no
rights to it. That covers `app/`, and the stand-in login and empty database in `local/`, which
come from AAO's test setup. Third-party work listed above keeps its own terms.

This project is meant to support Ace Attorney Online, not replace it. If anyone who runs
Ace Attorney Online would like aao-editor changed, shut down or removed, I will gladly do
so. Please open an issue. The same goes for anyone else whose work is included here.
