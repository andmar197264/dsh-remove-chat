window.__ModuleLoader__.load({
  id: 'dsh-remove-chat',
  factory(require) {
    'use strict'

    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useState } = React

    const PACKAGE_NAME = 'dsh-remove-chat'
    const PANEL_ID = 'dsh-remove-chat'
    const NS = 'dshRemoveChat'

    const en = {
      sidebarLabel: 'Remove chat',
      heading: 'DSH Remove Chat',
      subheading: 'Delete archived chats',
      desc: 'Choose archived chats to remove from this computer. A backup is created before deletion.',
      refresh: 'Refresh',
      selectAll: 'Select all',
      clearSelection: 'Clear selection',
      deleteSelected: 'Delete selected',
      deleteAll: 'Delete all',
      loading: 'Loading…',
      emptyTitle: 'No archived chats',
      emptyBody: 'Chats appear here after you move them to the archive.',
      countLine: 'Archived chats: {n} · {size}',
      chatCol: 'Chat',
      workspaceCol: 'Workspace',
      sizeCol: 'Size',
      archivedSinceCol: 'In archive since',
      missingLogs: 'logs not found',
      autoTitle: 'Automatic deletion',
      autoHint: 'Delete an archived chat after it has been in the archive for this many days. The count starts when the plugin first sees the chat. 0 disables automatic deletion.',
      autoDaysLabel: 'Days',
      autoSave: 'Save',
      autoSaved: 'Automatic deletion setting saved.',
      autoInvalid: 'Enter a whole number from 0 to 3650.',
      autoLast: 'Last automatic deletion: {n} chat(s), {when}',
      confirmTitle: 'Delete archived chats?',
      confirmBody: '{n} chat(s), {size}. A backup will be created first. This cannot be undone.',
      confirmAction: 'Delete permanently',
      cancel: 'Cancel',
      deleting: 'Deleting…',
      done: 'Deleted {n} chat(s), freed {size}. Backup: {path}',
      doneFailed: 'Deleted {n} chat(s); {m} failed. Backup: {path}',
      errorPrefix: 'Error: {message}',
      noConnection: 'No connection to DSH.',
      requestFailed: 'Request failed.',
      selectedCount: 'Selected: {n}',
      note: 'Deletion removes session logs and their projection cache. Only archived sessions can be selected.',
    }

    const ru = {
      sidebarLabel: 'Удалить чат',
      heading: 'DSH Remove Chat',
      subheading: 'Удаление архивных чатов',
      desc: 'Выберите архивные чаты, которые нужно удалить с компьютера. Перед удалением создаётся бэкап.',
      refresh: 'Обновить',
      selectAll: 'Выбрать все',
      clearSelection: 'Сбросить выбор',
      deleteSelected: 'Удалить выбранные',
      deleteAll: 'Удалить все',
      loading: 'Загрузка…',
      emptyTitle: 'Архивных чатов нет',
      emptyBody: 'Когда вы отправите чат в архив, он появится здесь.',
      countLine: 'Архивных чатов: {n} · {size}',
      chatCol: 'Чат',
      workspaceCol: 'Рабочая область',
      sizeCol: 'Размер',
      archivedSinceCol: 'В архиве с',
      missingLogs: 'логи не найдены',
      autoTitle: 'Автоудаление',
      autoHint: 'Удалять архивный чат через указанное число дней после того, как плагин впервые его увидел. Отсчёт начинается с первого обнаружения. 0 — выключено.',
      autoDaysLabel: 'Дней',
      autoSave: 'Сохранить',
      autoSaved: 'Настройка автоудаления сохранена.',
      autoInvalid: 'Введите целое число от 0 до 3650.',
      autoLast: 'Последнее автоудаление: {n} чат(ов), {when}',
      confirmTitle: 'Удалить архивные чаты?',
      confirmBody: 'Будет удалено чатов: {n} ({size}). Сначала создастся бэкап. Отменить удаление будет нельзя.',
      confirmAction: 'Удалить навсегда',
      cancel: 'Отмена',
      deleting: 'Удаление…',
      done: 'Удалено чатов: {n}. Освобождено: {size}. Бэкап: {path}',
      doneFailed: 'Удалено: {n}, ошибок: {m}. Бэкап: {path}',
      errorPrefix: 'Ошибка: {message}',
      noConnection: 'Нет соединения с DSH.',
      requestFailed: 'Запрос не выполнен.',
      selectedCount: 'Выбрано: {n}',
      note: 'Удаление стирает логи сессии и её кэш проекций. Выбрать можно только архивные сессии.',
    }

    const dictionaries = { en, ru }

    const CSS = `
      .dsh-remove-chat-panel {
        max-width: 1040px;
        margin: 0 auto;
        padding: 28px 32px 64px;
        color: var(--dsw-alias-label-primary, inherit);
        font-family: inherit;
      }
      .dsh-remove-chat-panel * { box-sizing: border-box; }
      .dsh-remove-chat-head h1 { margin: 0; font-size: 24px; line-height: 1.25; }
      .dsh-remove-chat-head p { margin: 6px 0 0; color: var(--dsw-alias-label-secondary, inherit); }
      .dsh-remove-chat-header { margin-bottom: 22px; }
      .dsh-remove-chat-card {
        background: var(--dsw-alias-bg-layer-1, transparent);
        border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.35));
        border-radius: 14px;
        padding: 18px;
        margin-top: 18px;
      }
      .dsh-remove-chat-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .dsh-remove-chat-toolbar .dsh-remove-chat-spacer { flex: 1; min-width: 16px; }
      .dsh-remove-chat-btn {
        font: inherit; color: inherit; cursor: pointer;
        border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.5));
        background: var(--dsw-alias-bg-layer-2, transparent);
        border-radius: 8px; padding: 7px 11px;
      }
      .dsh-remove-chat-btn:hover:not(:disabled) { background: var(--dsw-alias-fill-hover, rgba(127,127,127,.16)); }
      .dsh-remove-chat-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d8cff); outline-offset: 2px; }
      .dsh-remove-chat-btn:disabled { opacity: .45; cursor: default; }
      .dsh-remove-chat-btn-danger { color: var(--dsw-alias-state-error-primary, #d66052); border-color: var(--dsw-alias-state-error-secondary, #d66052); }
      .dsh-remove-chat-summary { color: var(--dsw-alias-label-secondary, inherit); margin: 0 0 12px; }
      .dsh-remove-chat-table { width: 100%; border-collapse: collapse; font-size: 14px; }
      .dsh-remove-chat-table th { text-align: left; font-weight: 600; color: var(--dsw-alias-label-secondary, inherit); padding: 8px 8px 10px; }
      .dsh-remove-chat-table td { padding: 10px 8px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.25)); vertical-align: top; }
      .dsh-remove-chat-table input[type="checkbox"] { width: 16px; height: 16px; accent-color: var(--dsw-alias-brand-primary, #4d8cff); }
      .dsh-remove-chat-title { font-weight: 500; overflow-wrap: anywhere; }
      .dsh-remove-chat-id { color: var(--dsw-alias-label-tertiary, inherit); font-family: var(--dsw-alias-font-mono, ui-monospace, monospace); font-size: 12px; margin-top: 3px; }
      .dsh-remove-chat-muted { color: var(--dsw-alias-label-secondary, inherit); }
      .dsh-remove-chat-error { color: var(--dsw-alias-state-error-primary, #d66052); margin: 12px 0 0; }
      .dsh-remove-chat-notice { margin: 12px 0 0; padding: 10px 12px; border-radius: 8px; background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.12)); overflow-wrap: anywhere; }
      .dsh-remove-chat-empty { text-align: center; color: var(--dsw-alias-label-secondary, inherit); padding: 44px 12px; }
      .dsh-remove-chat-empty strong { display: block; color: var(--dsw-alias-label-primary, inherit); font-size: 16px; margin-bottom: 5px; }
      .dsh-remove-chat-auto-row { display: flex; flex-wrap: wrap; align-items: end; gap: 10px; margin-top: 12px; }
      .dsh-remove-chat-auto-input { width: 115px; font: inherit; color: inherit; background: var(--dsw-alias-bg-layer-2, transparent); border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.5)); border-radius: 8px; padding: 7px 8px; }
      .dsh-remove-chat-auto-input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d8cff); outline-offset: 2px; }
      .dsh-remove-chat-label { display: flex; flex-direction: column; gap: 5px; font-size: 13px; color: var(--dsw-alias-label-secondary, inherit); }
      .dsh-remove-chat-note { color: var(--dsw-alias-label-tertiary, inherit); font-size: 12px; margin: 14px 0 0; }
      .dsh-remove-chat-confirm { border-color: var(--dsw-alias-state-error-secondary, #d66052); }
      .dsh-remove-chat-confirm h2 { margin: 0 0 8px; font-size: 18px; }
      .dsh-remove-chat-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
      .dsh-remove-chat-small { font-size: 12px; }
    `

    function formatBytes(value) {
      const n = Number(value) || 0
      if (n < 1024) return `${n} B`
      const units = ['KB', 'MB', 'GB', 'TB']
      let size = n / 1024
      let i = 0
      while (size >= 1024 && i < units.length - 1) { size /= 1024; i += 1 }
      return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[i]}`
    }

    function formatDate(value) {
      if (!Number.isFinite(value)) return ''
      try {
        return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
      } catch {
        return new Date(value).toLocaleString()
      }
    }

    function fill(text, values) {
      let result = text
      for (const [key, value] of Object.entries(values || {})) result = result.split(`{${key}}`).join(String(value))
      return result
    }

    function apply(ctx) {
      const t = ctx.locale.bind(NS)
      ctx.effect(() => ctx.locale.register(NS, dictionaries), 'dsh-remove-chat: dictionaries')
      if (typeof document !== 'undefined') {
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = PACKAGE_NAME
          style.textContent = CSS
          document.head.appendChild(style)
          return () => style.remove()
        }, 'dsh-remove-chat: styles')
      }

      function SidebarIcon({ size }) {
        const edge = typeof size === 'number' && size > 0 ? size : 16
        return h('svg', {
          width: edge, height: edge, viewBox: '0 0 24 24', fill: 'none',
          stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
          'aria-hidden': 'true', focusable: 'false',
        },
        h('path', { d: 'M4.5 7.5h15' }),
        h('path', { d: 'M9.5 7.5V5.3c0-.4.4-.8.8-.8h3.4c.4 0 .8.4.8.8v2.2' }),
        h('path', { d: 'm6.5 7.5.7 11.2c.1.7.7 1.3 1.5 1.3h6.6c.8 0 1.4-.6 1.5-1.3l.7-11.2' }),
        h('path', { d: 'M10 11v5.5M14 11v5.5' }),
        )
      }

      function Panel(props) {
        const [data, setData] = useState(null)
        const [loading, setLoading] = useState(true)
        const [error, setError] = useState('')
        const [selected, setSelected] = useState(() => new Set())
        const [confirm, setConfirm] = useState(null)
        const [busy, setBusy] = useState(false)
        const [notice, setNotice] = useState(null)
        const [autoDraft, setAutoDraft] = useState('0')
        const [autoBusy, setAutoBusy] = useState(false)
        const [autoNotice, setAutoNotice] = useState('')

        const call = useCallback(async (method, payload) => {
          const connection = ctx && typeof ctx.get === 'function' ? ctx.get('connection') : undefined
          const rpc = connection && connection.rpc
          if (!rpc || typeof rpc.call !== 'function') throw new Error(t('noConnection'))
          const result = await rpc.call('/api', `dsh-remove-chat/${method}`, payload ?? {})
          if (!result || result.ok !== true) throw new Error(result?.error?.message || t('requestFailed'))
          return result.value
        }, [ctx, t])

        const refresh = useCallback(async (keepNotice) => {
          setLoading(true)
          setError('')
          try {
            const value = await call('list', {})
            setData(value)
            setAutoDraft(String(value.autoDays ?? 0))
            setSelected((old) => new Set(Array.from(old).filter((id) => value.sessions.some((row) => row.id === id))))
            if (!keepNotice) { setNotice(null); setAutoNotice('') }
          } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setLoading(false)
          }
        }, [call])

        useEffect(() => { void refresh(false) }, [refresh])

        const rows = data?.sessions ?? []
        const selectedRows = useMemo(() => rows.filter((row) => selected.has(row.id)), [rows, selected])
        const selectedBytes = useMemo(() => selectedRows.reduce((sum, row) => sum + (Number(row.sizeBytes) || 0), 0), [selectedRows])
        const totalBytes = useMemo(() => rows.reduce((sum, row) => sum + (Number(row.sizeBytes) || 0), 0), [rows])

        const toggle = (id) => setSelected((old) => {
          const next = new Set(old)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })

        const askDelete = (ids) => {
          if (!ids.length) return
          setConfirm({ ids, bytes: rows.filter((row) => ids.includes(row.id)).reduce((sum, row) => sum + (Number(row.sizeBytes) || 0), 0) })
          setNotice(null)
        }

        const doDelete = async () => {
          if (!confirm || busy) return
          setBusy(true)
          setError('')
          try {
            const result = await call('delete', { ids: confirm.ids })
            const removed = result.removed?.length ?? 0
            const failed = result.failed?.length ?? 0
            const backup = result.backup?.path ?? ''
            const freed = formatBytes(result.freedBytes ?? 0)
            setNotice({
              kind: failed ? 'warn' : 'ok',
              text: failed
                ? fill(t('doneFailed'), { n: removed, m: failed, path: backup })
                : fill(t('done'), { n: removed, size: freed, path: backup }),
            })
            setConfirm(null)
            setSelected(new Set())
            await refresh(true)
          } catch (err) {
            setConfirm(null)
            setError(err instanceof Error ? err.message : String(err))
          } finally {
            setBusy(false)
          }
        }

        const saveAuto = async () => {
          const days = Number(autoDraft)
          if (!Number.isInteger(days) || days < 0 || days > 3650) {
            setAutoNotice(t('autoInvalid'))
            return
          }
          setAutoBusy(true)
          setAutoNotice('')
          try {
            await call('settings', { autoDays: days })
            setAutoNotice(t('autoSaved'))
            await refresh(true)
          } catch (err) {
            setAutoNotice(err instanceof Error ? err.message : String(err))
          } finally {
            setAutoBusy(false)
          }
        }

        const head = h('header', { className: 'dsh-remove-chat-head dsh-remove-chat-header' },
          h('h1', null, t('heading')),
          h('p', null, t('desc')),
        )

        if (!data) {
          return h('div', { className: 'dsh-remove-chat-panel', 'data-dsh-remove-chat': 'panel' },
            head,
            h('div', { className: 'dsh-remove-chat-card', role: 'status' }, t('loading')),
            error ? h('p', { className: 'dsh-remove-chat-error', role: 'alert' }, fill(t('errorPrefix'), { message: error })) : null,
          )
        }

        const toolbar = h('div', { className: 'dsh-remove-chat-toolbar' },
          h('button', { type: 'button', className: 'dsh-remove-chat-btn', onClick: () => void refresh(false), disabled: loading || busy }, t('refresh')),
          h('span', { className: 'dsh-remove-chat-spacer' }),
          h('span', { className: 'dsh-remove-chat-muted' }, fill(t('selectedCount'), { n: selectedRows.length })),
          h('button', { type: 'button', className: 'dsh-remove-chat-btn', onClick: () => setSelected(new Set(rows.map((row) => row.id))), disabled: !rows.length || busy }, t('selectAll')),
          h('button', { type: 'button', className: 'dsh-remove-chat-btn', onClick: () => setSelected(new Set()), disabled: !selectedRows.length || busy }, t('clearSelection')),
          h('button', { type: 'button', className: 'dsh-remove-chat-btn dsh-remove-chat-btn-danger', onClick: () => askDelete([...selected]), disabled: !selectedRows.length || busy }, `${t('deleteSelected')}${selectedRows.length ? ` (${selectedRows.length})` : ''}`),
          h('button', { type: 'button', className: 'dsh-remove-chat-btn dsh-remove-chat-btn-danger', onClick: () => askDelete(rows.map((row) => row.id)), disabled: !rows.length || busy }, t('deleteAll')),
        )

        const list = rows.length
          ? h('div', { className: 'dsh-remove-chat-card' },
              h('p', { className: 'dsh-remove-chat-summary' }, fill(t('countLine'), { n: rows.length, size: formatBytes(totalBytes) })),
              h('table', { className: 'dsh-remove-chat-table' },
                h('thead', null,
                  h('tr', null,
                    h('th', { 'aria-label': t('selectAll') }, h('input', {
                      type: 'checkbox',
                      'aria-label': t('selectAll'),
                      checked: rows.length > 0 && rows.every((row) => selected.has(row.id)),
                      onChange: (event) => setSelected(event.target.checked ? new Set(rows.map((row) => row.id)) : new Set()),
                      disabled: busy,
                    })),
                    h('th', null, t('chatCol')),
                    h('th', null, t('workspaceCol')),
                    h('th', null, t('sizeCol')),
                    h('th', null, t('archivedSinceCol')),
                  ),
                ),
                h('tbody', null, rows.map((row) => h('tr', { key: row.id },
                  h('td', null, h('input', {
                    type: 'checkbox',
                    checked: selected.has(row.id),
                    onChange: () => toggle(row.id),
                    disabled: busy,
                    'aria-label': row.title,
                  })),
                  h('td', null,
                    h('div', { className: 'dsh-remove-chat-title' }, row.title || row.id),
                    h('div', { className: 'dsh-remove-chat-id' }, row.id, row.missingLogs ? ` · ${t('missingLogs')}` : ''),
                  ),
                  h('td', { className: 'dsh-remove-chat-muted' }, row.workspace || '—'),
                  h('td', null, formatBytes(row.sizeBytes)),
                  h('td', { className: 'dsh-remove-chat-muted' }, formatDate(row.archivedAt)),
                ))),
              ),
            )
          : h('div', { className: 'dsh-remove-chat-card dsh-remove-chat-empty' },
              h('strong', null, t('emptyTitle')),
              h('span', null, t('emptyBody')),
            )

        const auto = h('div', { className: 'dsh-remove-chat-card' },
          h('h2', { className: 'dsh-remove-chat-title' }, t('autoTitle')),
          h('p', { className: 'dsh-remove-chat-summary' }, t('autoHint')),
          h('div', { className: 'dsh-remove-chat-auto-row' },
            h('label', { className: 'dsh-remove-chat-label' }, t('autoDaysLabel'),
              h('input', {
                className: 'dsh-remove-chat-auto-input', type: 'number', min: 0, max: 3650, step: 1,
                value: autoDraft, onChange: (event) => setAutoDraft(event.target.value), disabled: autoBusy || busy,
              }),
            ),
            h('button', { type: 'button', className: 'dsh-remove-chat-btn', onClick: () => void saveAuto(), disabled: autoBusy || busy }, autoBusy ? '…' : t('autoSave')),
          ),
          autoNotice ? h('p', { className: 'dsh-remove-chat-notice', role: 'status' }, autoNotice) : null,
          data.lastAutoAt ? h('p', { className: 'dsh-remove-chat-note' }, fill(t('autoLast'), { n: data.lastAutoRemoved, when: formatDate(data.lastAutoAt) })) : null,
        )

        const confirmCard = confirm ? h('div', { className: 'dsh-remove-chat-card dsh-remove-chat-confirm', role: 'alertdialog', 'aria-modal': 'false', 'aria-labelledby': 'dsh-remove-chat-confirm-title' },
          h('h2', { id: 'dsh-remove-chat-confirm-title' }, t('confirmTitle')),
          h('p', null, fill(t('confirmBody'), { n: confirm.ids.length, size: formatBytes(confirm.bytes) })),
          h('div', { className: 'dsh-remove-chat-actions' },
            h('button', { type: 'button', className: 'dsh-remove-chat-btn dsh-remove-chat-btn-danger', onClick: () => void doDelete(), disabled: busy }, busy ? t('deleting') : t('confirmAction')),
            h('button', { type: 'button', className: 'dsh-remove-chat-btn', onClick: () => setConfirm(null), disabled: busy }, t('cancel')),
          ),
        ) : null

        return h('div', { className: 'dsh-remove-chat-panel', 'data-dsh-remove-chat': 'panel' },
          head,
          confirmCard,
          h('div', { className: 'dsh-remove-chat-card' }, toolbar),
          error ? h('p', { className: 'dsh-remove-chat-error', role: 'alert' }, fill(t('errorPrefix'), { message: error })) : null,
          notice ? h('p', { className: `dsh-remove-chat-notice${notice.kind === 'warn' ? ' dsh-remove-chat-error' : ''}`, role: 'status' }, notice.text) : null,
          list,
          auto,
          h('p', { className: 'dsh-remove-chat-note' }, t('note')),
        )
      }

      const PanelView = (props) => h(Panel, { ctx, t: typeof props.t === 'function' ? props.t : t })

      ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: PANEL_ID, locale: NS,
      }, PanelView)), 'dsh-remove-chat: main panel')

      ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: PANEL_ID, order: 46,
        label: () => ctx.locale.bind(NS)('sidebarLabel'), locale: NS,
      }, SidebarIcon)), 'dsh-remove-chat: sidebar entry')
    }

    const inject = ['slots', 'locale']
    return { inject, apply, __test: { formatBytes, formatDate, fill, dictionaries } }
  },
})
