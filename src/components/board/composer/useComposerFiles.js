import { useRef, useState } from 'react'
import { uploadContextFile, validateContextFile } from '../../../lib/contextFiles'
import { showToast } from '../../../utils/toast'

const WHY = { 'too-large': 'is over the 30 MB limit', type: 'isn’t a supported file type' }

/**
 * Files attached to the bar. An upload starts the moment a file is picked;
 * its chip shows a spinner until it lands, and a failure toasts and removes
 * the chip. Only the names go to the prompt.
 */
export default function useComposerFiles(boardId) {
  const [files, setFiles] = useState([]) // { key, name, mime, uploading }
  const seq = useRef(0)

  const add = (list) => {
    for (const file of list) {
      const problem = validateContextFile(file)
      if (problem) {
        showToast.error(`${file.name} ${WHY[problem]}`)
        continue
      }
      seq.current += 1
      const key = `f${seq.current}`
      setFiles((fs) => [...fs, { key, name: file.name, mime: file.type, uploading: true }])
      uploadContextFile(file, { boardId }).then((res) => {
        if (res?.ok) {
          setFiles((fs) => fs.map((f) => (f.key === key ? { ...f, uploading: false } : f)))
        } else {
          showToast.error(`Couldn’t upload ${file.name}`)
          setFiles((fs) => fs.filter((f) => f.key !== key))
        }
      })
    }
  }

  return {
    files,
    add,
    remove: (key) => setFiles((fs) => fs.filter((f) => f.key !== key)),
    reset: () => setFiles([]),
    uploading: files.some((f) => f.uploading),
    names: files.filter((f) => !f.uploading).map((f) => f.name),
  }
}
