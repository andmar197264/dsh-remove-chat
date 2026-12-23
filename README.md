# DSH Remove Chat

Adds **DSH Remove Chat** to the DSH sidebar. The page lists the sessions in the
Workspace registry's archive set. Select rows and delete them, or turn on
automatic deletion after a chosen number of days.

## Install

Requires DeepSeek Harness `0.3.0-rc.4` or a compatible 0.3.x release.

```sh
dsh plugin --profile desktop add dsh-remove-chat
```

In DSH Desktop, open **Plugins → Add plugin**, enter `dsh-remove-chat`, and
confirm. The sidebar then shows **«Удалить чат» / Remove chat**.

## Use

1. Move the chats you no longer need to the archive with DSH's normal
   **Archive session** action.
2. Open **«Удалить чат» / Remove chat** in the sidebar.
3. Tick the chats to remove (or **Select all** / **Delete all**) and confirm.
4. Enter a number of days in **Automatic deletion** to let the plugin clean the
   archive automatically, or leave `0` to disable that.

To delete a chat permanently, DSH 0.3.0-rc.4 has no supported deletion API. The
plugin keeps its own tiny ledger for the automatic-deletion countdown because
DSH stores archive IDs without archive dates.

## What deletion does

DSH 0.3.0-rc.4 has no supported Session deletion API: the standard session
storage keeps logs until they are removed externally. This plugin performs that
external removal explicitly:

1. writes a `.tar.gz` backup under `~/.dsh/dsh-remove-chat/backups/`;
2. detaches the session from its Workspace and removes the archive flag;
3. deletes the session log directory under `~/.dsh/sessions/` and its
   `storages/session_projcache/sessions/<id>.json` projection cache.

Only sessions that are in the archive set can be selected. The current session
and all non-archived sessions are untouched. The operation is destructive;
restore the backup while DSH is closed if needed.

## Automatic deletion

DSH stores archived IDs but not the time when a session was archived. The plugin
therefore remembers the first time it sees an archived ID in its own ledger.
`Автоудаление` / `Auto deletion` deletes an archived chat only after it has been
continuously present in the archive for the chosen number of days. `0` turns it
off. The ledger is `~/.dsh/dsh-remove-chat/state.json`.

## Limitations

- Verified against DSH 0.3.0-rc.4 and its profile APIs. A future DSH version can
  change its storage layout; review the plugin before upgrading.
- Backups are not rotated automatically. Delete old files under `backups/`
  yourself when they are no longer needed.
- Deletion bypasses the DSH Session persistence seam because that seam has no
  delete operation.
- The automatic-deletion count starts the first time this plugin sees an
  archived ID. It cannot recover the date from before the plugin was used.
