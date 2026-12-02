import { useEffect, useState } from 'react'
import { readSessionJson, removeSessionItem, writeSessionJson } from '../client/lib/sessionStorage.ts'
import type { UpdateSettingsInput, WorkspaceSettings } from '../shared/contracts.ts'

const SETTINGS_DRAFT_NAME_SESSION_KEY = 'khataa:settings-draft-name:v1'
const SETTINGS_LOCAL_SESSION_KEY = 'khataa:settings-local:v1'

type LocalSettingsState = {
  displayName: string
  email: string
  appearance: WorkspaceSettings['appearance']
  defaultNoteView: WorkspaceSettings['defaultNoteView']
  dailyReminder: boolean
}

const defaultLocalSettings: LocalSettingsState = {
  displayName: 'Alex Morgan',
  email: 'alex@example.com',
  appearance: 'light',
  defaultNoteView: 'comfortable',
  dailyReminder: false,
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isLocalSettingsState(value: unknown): value is LocalSettingsState {
  if (!value || typeof value !== 'object') return false
  const state = value as Partial<LocalSettingsState>
  return (
    typeof state.displayName === 'string' &&
    typeof state.email === 'string' &&
    (state.appearance === 'light' || state.appearance === 'dark' || state.appearance === 'system') &&
    (state.defaultNoteView === 'comfortable' || state.defaultNoteView === 'compact') &&
    typeof state.dailyReminder === 'boolean'
  )
}

export default function SettingsContent({
  settings,
  onUpdate,
}: {
  settings?: WorkspaceSettings
  onUpdate?: (patch: UpdateSettingsInput) => void
}) {
  const isLocalOnly = !settings && !onUpdate
  const [localState, setLocalState] = useState<LocalSettingsState>(() =>
    isLocalOnly
      ? (readSessionJson(SETTINGS_LOCAL_SESSION_KEY, isLocalSettingsState) ?? defaultLocalSettings)
      : defaultLocalSettings,
  )

  const current = settings ?? localState
  const [draftName, setDraftName] = useState<string | null>(() =>
    readSessionJson(SETTINGS_DRAFT_NAME_SESSION_KEY, isString),
  )
  const displayedName = draftName ?? current.displayName

  useEffect(() => {
    if (!isLocalOnly) return
    writeSessionJson(SETTINGS_LOCAL_SESSION_KEY, localState)
  }, [isLocalOnly, localState])

  useEffect(() => {
    if (draftName === null) removeSessionItem(SETTINGS_DRAFT_NAME_SESSION_KEY)
    else writeSessionJson(SETTINGS_DRAFT_NAME_SESSION_KEY, draftName)
  }, [draftName])

  const commit = (patch: UpdateSettingsInput) => {
    if (onUpdate) {
      onUpdate(patch)
      return
    }
    setLocalState((prev) => ({ ...prev, ...patch }))
  }

  return (
    <section className="settings-card">
      <h2>Your space</h2>
      <p>A few things to make Khataa feel like yours.</p>
      <div className="setting-row">
        <label htmlFor="settings-display-name">Your name</label>
        <input
          id="settings-display-name"
          aria-label="Your name"
          className="setting-input"
          value={displayedName}
          onChange={(event) => setDraftName(event.target.value)}
          onBlur={() => {
            const trimmed = displayedName.trim()
            setDraftName(null)
            if (trimmed && trimmed !== current.displayName) {
              commit({ displayName: trimmed })
            }
          }}
        />
      </div>
      <div className="setting-row">
        <span>Email address</span>
        <span className="setting-static">{current.email}</span>
      </div>
      <div className="setting-row">
        <label htmlFor="settings-appearance">Appearance</label>
        <select
          id="settings-appearance"
          aria-label="Appearance"
          className="setting-select"
          value={current.appearance}
          onChange={(event) =>
            commit({ appearance: event.target.value as WorkspaceSettings['appearance'] })
          }
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="system">System</option>
        </select>
      </div>
      <div className="setting-row">
        <label htmlFor="settings-default-view">Default note view</label>
        <select
          id="settings-default-view"
          aria-label="Default note view"
          className="setting-select"
          value={current.defaultNoteView}
          onChange={(event) =>
            commit({
              defaultNoteView: event.target.value as WorkspaceSettings['defaultNoteView'],
            })
          }
        >
          <option value="comfortable">Comfortable</option>
          <option value="compact">Compact</option>
        </select>
      </div>
      <div className="setting-row">
        <span>Daily reminder</span>
        <button
          type="button"
          aria-label="Daily reminder"
          aria-pressed={current.dailyReminder}
          className={`toggle ${current.dailyReminder ? '' : 'toggle-off'}`}
          onClick={() => commit({ dailyReminder: !current.dailyReminder })}
        >
          <i />
        </button>
      </div>
    </section>
  )
}
