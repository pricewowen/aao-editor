# AAO Editor

The trial editor and player from [Ace Attorney Online](https://aaonline.fr) (AAO), set
up to run on a Windows PC without the website.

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

You need 64-bit Windows.

1. Download the file ending in `windows-x64.zip` from the
   [Releases page](https://github.com/pricewowen/aao-editor/releases) and unzip it
   wherever you like.
2. Double-click **`Start Editor.bat`**. Windows may warn that the file came from the
   internet. Nothing is installed system-wide.
3. The trial manager opens in your browser at <http://localhost:8123/manager.php>.
4. Under **Create a new trial**, enter a title and create it. Then press **Edit**.

Keep the black window open while you work. To stop, save your trial and close it.

If you download the source code instead, the first start needs the internet. It gets a
portable copy of PHP from php.net (about 30 MB).

## What works offline

| Feature | Offline? |
| --- | --- |
| Creating, editing, saving and playing trials | Yes |
| Sprites, backgrounds and sounds included in AAO's code | Yes, a small sample of the site's library |
| Images and music linked from other websites | Only with an internet connection |
| The site's full library of default assets | Not included |
| Forums, accounts, collaboration and publishing | No, these need the website |

## Your trials

Everything you write is in `trials/`. **Keep that folder safe.** Each time the editor
starts, it copies your trials to `backups/` if anything has changed since the last copy.

### Restore a backup

1. Stop the editor.
2. Open `backups/` and pick a folder. Each is named after the date and time it was made,
   in UTC rather than your local time.
3. Copy everything in it, except `fingerprint`, into `trials/`.
4. Start the editor again.

### Bring in a trial from the website

You need the trial's data, saved from the website while it is up.

1. Create an empty trial here and open it in the editor.
2. Note its number, shown as `trial_id` in the address bar.
3. Open <http://localhost:8123/save.php>, enter that number, paste in the trial data and
   submit.

This replaces whatever is in that trial, so always use an empty one.

## Updating

1. Stop the editor.
2. Unzip the new version into a new folder. Don't unzip it over the old one.
3. Copy your old `trials/` folder into the new one. Copy `backups/` too if you want to keep it.
4. Start the new version and check your trials before deleting the old folder.

## Project layout

| Folder | Contents |
| --- | --- |
| `app/` | AAO's own code, with the small changes listed below |
| `local/` | The files that make it run offline |
| `trials/` | **Your trials** |
| `backups/` | Copies of your trials |
| `php/` | Portable PHP, only the parts the editor uses. Delete it to download a fresh copy. |

`app/` is based on the `develop` branch of the
[AAO Game Creation Engine](https://bitbucket.org/AceAttorneyOnline/aao-game-creation-engine),
commit `8d6357a`. The changes are:

- `db_op.php`: creating, renaming and deleting trials now works on Windows.
- `manager.php` and `layout/`: links and options that need the website are hidden.
- `config.php`: points to the folders used here.
- `Languages/`: the language menu shows names such as English instead of `language_en`.

To build a release zip, start the editor once so that PHP is there, then run this from the
main folder. The zip goes in `release/` and never includes your trials.

```
powershell -ExecutionPolicy Bypass -File local\make-release.ps1 0.1.0
```

## Troubleshooting

| Problem | What to do |
| --- | --- |
| PHP cannot start | Install the [Microsoft Visual C++ runtime](https://aka.ms/vs/17/release/vc_redist.x64.exe), then try again. |
| The page does not load | Run `Start Editor.bat` again and keep its window open. |
| A page is blank or shows an error | Look in `php/errors.log`. PHP writes its errors there. |
| Characters, backgrounds or music are missing | The trial uses files from the website's library or from a site that is unreachable. |
| Trials disappeared after adding an asset pack | The pack replaced `app/config.php`. Put back the one from this repository. Your trials are still in `trials/`. |

## Credits

Ace Attorney Online was founded in 2006 by **Unas**, its developer and administrator, and
**Spparrow**, who had the original idea. The editor and player are the work of Unas and
the AAO contributors. The full team is listed on the editor's **About** page.

Thanks also to **TimeAxis**, whose community guide to running AAO locally led to this setup.

Included third-party work: [howler.js](https://howlerjs.com) (MIT),
[PHP](https://www.php.net) (see `php/license.txt` and `php/readme-redist-bins.txt`) and the
[PW Extended](https://www.dafont.com/pw-extended.font) font by jeti (personal use only).

## Legal

This project is not sold and earns no money. Ace Attorney and its characters, artwork and
music are © Capcom Co., Ltd.

The code in `app/` belongs to its authors and came without a license, so this project
grants no rights to it. If you own something here and want it changed or removed, please
open an issue.
