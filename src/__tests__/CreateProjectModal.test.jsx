import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'

const navigate = vi.fn()
vi.mock('react-router-dom', async (orig) => ({ ...(await orig()), useNavigate: () => navigate }))
vi.mock('../lib/supabase', () => ({ supabase: {} }))
vi.mock('../lib/contextFiles', async (orig) => ({
  ...(await orig()),
  uploadContextFile: vi.fn(async () => ({ ok: true, file: { id: 'f' } })),
}))
vi.mock('../utils/toast', () => ({ showToast: { error: vi.fn(), success: vi.fn() } }))

import CreateProjectModal from '../components/projects/CreateProjectModal'
import { useProjectsStore } from '../store/projectsStore'
import { uploadContextFile } from '../lib/contextFiles'
import { showToast } from '../utils/toast'

const createProject = vi.fn(async () => 'new-id')
const setup = (props = {}) => {
  useProjectsStore.setState({ createProject })
  return render(<CreateProjectModal open onClose={vi.fn()} onCreated={vi.fn()} {...props} />)
}
const fileOf = (name, type, size = 10) => {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}
const fill = () => {
  fireEvent.change(screen.getByLabelText('What are you working on?'), { target: { value: ' Q4 ' } })
  fireEvent.change(screen.getByLabelText('What are you trying to achieve?'), { target: { value: 'Ship it' } })
}
const fileInput = () => document.querySelector('input[type="file"]')

afterEach(() => cleanup())
beforeEach(() => vi.clearAllMocks())

describe('CreateProjectModal', () => {
  it('caps the name at the DB limit (120)', () => {
    setup()
    expect(screen.getByLabelText('What are you working on?').maxLength).toBe(120)
  })

  it('Create is disabled until both fields are non-blank', () => {
    setup()
    const btn = screen.getByRole('button', { name: 'Create project' })
    expect(btn.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('What are you working on?'), { target: { value: 'Q4' } })
    expect(btn.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('What are you trying to achieve?'), { target: { value: '   ' } })
    expect(btn.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('What are you trying to achieve?'), { target: { value: 'Ship' } })
    expect(btn.disabled).toBe(false)
  })

  it('Add on Instructions opens a textarea and reads Done; both sections open together', () => {
    setup()
    const [addInstr, addFiles] = screen.getAllByRole('button', { name: 'Add' })
    fireEvent.click(addInstr)
    expect(screen.getByLabelText('Instructions')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Done' })).toHaveLength(1)
    fireEvent.click(addFiles)
    expect(screen.getAllByRole('button', { name: 'Done' })).toHaveLength(2)
    expect(screen.getByLabelText('Instructions')).toBeTruthy()
    expect(screen.getByText(/Drop files or/)).toBeTruthy()
  })

  it('submits, then uploads each held file with the new id and navigates', async () => {
    const onCreated = vi.fn()
    setup({ onCreated })
    fill()
    const [addInstr, addFiles] = screen.getAllByRole('button', { name: 'Add' })
    fireEvent.click(addInstr)
    fireEvent.change(screen.getByLabelText('Instructions'), { target: { value: 'Be brief' } })
    fireEvent.click(addFiles)
    fireEvent.change(fileInput(), { target: { files: [fileOf('a.pdf', 'application/pdf'), fileOf('b.png', 'image/png')] } })
    expect(screen.getByText('a.pdf')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Create project' }))
    await waitFor(() => expect(uploadContextFile).toHaveBeenCalledTimes(2))
    expect(createProject).toHaveBeenCalledWith({ name: 'Q4', goal: 'Ship it', instructions: 'Be brief' })
    expect(uploadContextFile.mock.calls[0][1]).toEqual({ projectId: 'new-id' })
    expect(onCreated).toHaveBeenCalledWith('new-id')
    expect(navigate).toHaveBeenCalledWith('/projects/new-id')
  })

  it('refuses a 40 MB file with a toast and never lists it', () => {
    setup()
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[1])
    fireEvent.change(fileInput(), { target: { files: [fileOf('big.pdf', 'application/pdf', 40 * 1024 * 1024)] } })
    expect(showToast.error).toHaveBeenCalledWith('That file is over 30 MB.')
    expect(screen.queryByText('big.pdf')).toBeNull()
  })

  it('holds uploads until the insert resolves', async () => {
    let resolve
    createProject.mockReturnValueOnce(new Promise((r) => { resolve = r }))
    setup()
    fill()
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[1])
    fireEvent.change(fileInput(), { target: { files: [fileOf('a.pdf', 'application/pdf')] } })
    fireEvent.click(screen.getByRole('button', { name: 'Create project' }))
    await new Promise((r) => setTimeout(r, 0))
    expect(uploadContextFile).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
    resolve('new-id')
    await waitFor(() => expect(uploadContextFile).toHaveBeenCalledWith(expect.anything(), { projectId: 'new-id' }))
    expect(navigate).toHaveBeenCalledWith('/projects/new-id')
  })

  it('a failed insert keeps the dialog open, keeps the input and uploads nothing', async () => {
    createProject.mockResolvedValueOnce(null)
    const onClose = vi.fn()
    const onCreated = vi.fn()
    setup({ onClose, onCreated })
    fill()
    fireEvent.click(screen.getAllByRole('button', { name: 'Add' })[1])
    fireEvent.change(fileInput(), { target: { files: [fileOf('a.pdf', 'application/pdf')] } })
    fireEvent.click(screen.getByRole('button', { name: 'Create project' }))
    await new Promise((r) => setTimeout(r, 0))
    expect(uploadContextFile).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    expect(onCreated).not.toHaveBeenCalled()
    expect(screen.getByLabelText('What are you working on?').value).toBe(' Q4 ')
    expect(screen.getByText('a.pdf')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Create project' }).disabled).toBe(false)
  })
})
