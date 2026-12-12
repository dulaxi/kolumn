import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor, act } from '@testing-library/react'

vi.mock('../lib/contextFiles', async (orig) => ({
  ...(await orig()),
  fetchContextFiles: vi.fn(async () => ({ ok: true, data: [{ id: 'f1', name: 'brief.pdf', size: 10, mime: 'application/pdf', storage_path: 'u/x' }] })),
  uploadContextFile: vi.fn(async () => ({ ok: true, file: { id: 'f2', name: 'new.pdf', size: 1, mime: 'application/pdf', storage_path: 'u/y' } })),
  deleteContextFile: vi.fn(async () => ({ ok: true })),
}))
vi.mock('../lib/supabase', () => ({ supabase: {} }))
vi.mock('../utils/toast', () => ({ showToast: { error: vi.fn(), success: vi.fn() } }))

import ContextRows from '../components/projects/ContextRows'
import { uploadContextFile, fetchContextFiles, bumpContextFiles } from '../lib/contextFiles'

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

  it.each([
    ['false', async () => false],
    ['{ok:false}', async () => ({ ok: false })],
    ['a throw', async () => { throw new Error('x') }],
  ])('a failed save (%s) keeps the editor open with the draft', async (_n, saver) => {
    const onSave = vi.fn(saver)
    render(<ContextRows scope={{}} instructions="old" onSaveInstructions={onSave} canEdit />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'my draft' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSave).toHaveBeenCalled())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' }).disabled).toBe(false))
    expect(screen.getByRole('textbox').value).toBe('my draft')
  })

  it('a save returning true or {ok:true} closes the editor', async () => {
    render(<ContextRows scope={{}} instructions="old" onSaveInstructions={async () => true} canEdit />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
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

describe('ContextRows refresh', () => {
  const two = { ok: true, data: [
    { id: 'f1', name: 'brief.pdf', size: 10, mime: 'application/pdf', storage_path: 'u/x' },
    { id: 'f3', name: 'late.pdf', size: 10, mime: 'application/pdf', storage_path: 'u/z' },
  ] }

  it('picks up a file uploaded elsewhere after it mounted', async () => {
    render(<ContextRows scope={{ projectId: 'p1' }} instructions="" canEdit />)
    await screen.findByText('brief.pdf')
    fetchContextFiles.mockResolvedValueOnce(two)
    act(() => bumpContextFiles({ projectId: 'p1' }))
    expect(await screen.findByText('late.pdf')).toBeTruthy()
    expect(screen.getByText('brief.pdf')).toBeTruthy()
  })

  it('ignores changes to another scope', async () => {
    render(<ContextRows scope={{ projectId: 'p1' }} instructions="" canEdit />)
    await screen.findByText('brief.pdf')
    const calls = fetchContextFiles.mock.calls.length
    act(() => bumpContextFiles({ projectId: 'p2' }))
    act(() => bumpContextFiles({}))
    expect(fetchContextFiles.mock.calls.length).toBe(calls)
  })

  it('two instances on one scope stay in sync', async () => {
    render(
      <>
        <ContextRows scope={{ projectId: 'p1' }} instructions="" canEdit />
        <ContextRows scope={{ projectId: 'p1' }} instructions="" canEdit />
      </>,
    )
    await waitFor(() => expect(screen.getAllByText('brief.pdf')).toHaveLength(2))
    fetchContextFiles.mockResolvedValueOnce(two).mockResolvedValueOnce(two)
    act(() => bumpContextFiles({ projectId: 'p1' }))
    await waitFor(() => expect(screen.getAllByText('late.pdf')).toHaveLength(2))
  })
})
