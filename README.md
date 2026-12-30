# AAO Editor

An offline copy of the trial editor from [Ace Attorney Online](https://aaonline.fr),
for making and playing trials on a Windows PC without the website.

## Getting started

1. Double-click `Start Editor.bat`. The first start downloads PHP (about 30 MB), so
   it needs the internet once.
2. The editor opens in your browser at <http://127.0.0.1:8123/manager.php>.
3. To stop it, close the black window.

If PHP cannot start, install the
[Microsoft Visual C++ runtime](https://aka.ms/vs/17/release/vc_redist.x64.exe).

## Folders

| Folder | Contents |
| --- | --- |
| `app/` | Ace Attorney Online's own code, unchanged except for `config.php` |
| `local/` | The small files that make it run offline |
| `trials/` | **Your trials. Keep this folder.** |
| `backups/` | Copies of your trials (last 20) |
| `php/` | Portable PHP from php.net. Delete it to download a fresh copy. |

## Your trials

**Backups.** A backup is made at each start if something changed since the last one.

**Restore a backup.** Stop the editor, then copy everything in the backup folder,
except `fingerprint`, into `trials/`.

**Bring in a trial from the website.** Create an empty trial here first and note its
number (`trial_id` in the editor's address). Paste the trial data into
<http://127.0.0.1:8123/save.php> with that number.

**Asset zip.** Do not extract it over `app/` yourself. It contains its own
`config.php`, which would replace the one here and hide your trials.

## Credits

`app/` comes from the
[AAO Game Creation Engine](https://bitbucket.org/AceAttorneyOnline/aao-game-creation-engine),
`develop` branch, commit `8d6357a`.
