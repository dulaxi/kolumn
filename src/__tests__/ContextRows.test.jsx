import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'

vi.mock('../lib/contextFiles', async (orig) => ({
  ...(await orig()),
  fetchContextFiles: vi.fn(async () => ({ ok: true, data: [{ id: 'f1', name: 'brief.pdf', size: 10, mime: 'application/pdf', storage_path: 'u/x' }] })),
  uploadContextFile: vi.fn(async () => ({ ok: true, file: { id: 'f2', name: 'new.pdf', size: 1, mime: 'application/pdf', storage_path: 'u/y' } })),
  deleteContextFile: vi.fn(async () => ({ ok: true })),
}))
vi.mock('../lib/supabase', () => ({ supabase: {} }))
vi.mock('../utils/toast', () => ({ showToast: { error: vi.fn(), success: vi.fn() } }))

import ContextRows from '../components/projects/ContextRows'
import { uploadContextFile } from '../lib/contextFiles'

afterEach(() => cleanup())
beforeEach(() => vi.clearAllMocks())

describe('ContextRows', () => {
  it('canEdit=false has no Edit or Add', async () => {
    render(<ContextRows scope={{ projectId: 'p1' }} instructions="hi" canEdit={false} />)
    await screen.findByText('brief.pdf')
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull()
  })

  it('shows instructions and files', async () => {
    render(<ContextRows scope={{ projectId: 'p1' }} instructions="Keep titles short" canEdit />)
    expect(screen.getByText('Keep titles short')).toBeTruthy()
    expect(await screen.findByText('brief.pdf')).toBeTruthy()
  })

  it('Edit, type, Save calls onSaveInstructions', async () => {
    const onSave = vi.fn(async () => {})
    render(<ContextRows scope={{ projectId: 'p1' }} instructions="old" onSaveInstructions={onSave} canEdit />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'new text' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('new text'))
  })

  it('Cancel leaves instructions untouched', () => {
    const onSave = vi.fn()
    render(<ContextRows scope={{}} instructions="old" onSaveInstructions={onSave} canEdit />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText('old')).toBeTruthy()
  })

  it('Add picks files through a hidden multiple input', async () => {
    const { container } = render(<ContextRows scope={{ projectId: 'p1' }} instructions="" canEdit />)
    const input = container.querySelector('input[type="file"]')
    expect(input.multiple).toBe(true)
    const f = new File(['x'], 'new.pdf', { type: 'application/pdf' })
    fireEvent.change(input, { target: { files: [f] } })
    await waitFor(() => expect(uploadContextFile).toHaveBeenCalledWith(f, { projectId: 'p1' }))
    expect(await screen.findByText('new.pdf')).toBeTruthy()
  })
})
