import { useEffect, useRef, useState } from 'react'
import { findTools } from '../../../lib/composerTools'
import { useSettingsStore } from '../../../store/settingsStore'
import { DIALOG_PANEL, DIALOG_ACTIONS } from '../../../constants/dialogStyles'
import Modal from '../../ui/Modal'
import Button from '../../ui/Button'
import Input from '../../ui/Input'
import Textarea from '../../ui/Textarea'
import Field from '../../ui/Field'

// "Kick Off!" → "/kickoff": lowercase, [a-z0-9-] only, one leading slash.
function normalizeCmd(raw) {
  const body = raw.toLowerCase().replace(/[^a-z0-9-]/g, '')
  return body ? `/${body}` : ''
}

/** Save a prompt you run often as your own /command. */
export default function CreateToolDialog({ open, onClose }) {
  const userTools = useSettingsStore((s) => s.userTools)
  const [name, setName] = useState('')
  const [cmd, setCmd] = useState('')
  const [prompt, setPrompt] = useState('')
  const nameRef = useRef(null)

  useEffect(() => {
    if (open) { setName(''); setCmd(''); setPrompt('') }
  }, [open])

  const taken = cmd && findTools('', userTools).some((t) => t.cmd === cmd)
  const ready = name.trim() && cmd && !taken && prompt.trim()

  const submit = (e) => {
    e.preventDefault()
    if (!ready) return
    const text = prompt.trim()
    useSettingsStore.getState().addUserTool({
      cmd, label: name.trim(), hint: text.slice(0, 60), icon: 'ChatCircleText', blanks: [], prompt: text,
    })
    onClose?.()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      contentClassName="grid items-center justify-items-center overflow-y-auto md:p-10 p-4"
      initialFocusRef={nameRef}
    >
      <form onSubmit={submit} className={`${DIALOG_PANEL} flex flex-col gap-4 text-left p-6 max-sm:p-5 w-full max-w-md`}>
        <h2 className="text-heading font-semibold text-[var(--text-primary)]">Create a tool</h2>
        <Field label="Name" htmlFor="tool-name">
          <Input ref={nameRef} id="tool-name" variant="large" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Command" htmlFor="tool-cmd" error={taken ? 'That command is already taken' : undefined}>
          <Input id="tool-cmd" variant="filled" value={cmd} placeholder="/kickoff" onChange={(e) => setCmd(normalizeCmd(e.target.value))} />
        </Field>
        <Field label="Prompt" htmlFor="tool-prompt">
          <Textarea id="tool-prompt" variant="filled" rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </Field>
        <div className={DIALOG_ACTIONS}>
          <Button size="sm" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" disabled={!ready}>Save</Button>
        </div>
      </form>
    </Modal>
  )
}
