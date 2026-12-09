import { useCallback, useRef, useState } from 'react'
import { ToastContext } from './toastContext'

const tones = {
  success: 'bg-leaf text-white',
  error: 'bg-berry text-white',
}

// Short confirmation messages ("Added to your shopping list") that fade after a few seconds.
// Screen readers announce them through the live region.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const showToast = useCallback(
    (message, tone = 'success') => {
      const id = nextId.current++
      // The same message twice in a row (e.g. a double tap) shows once
      setToasts((list) =>
        list.some((t) => t.message === message && t.tone === tone)
          ? list
          : [...list.slice(-2), { id, message, tone }],
      )
      setTimeout(() => dismiss(id), 4500)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl px-5 py-3 font-bold shadow-lg ${tones[toast.tone]}`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss message"
              className="cursor-pointer text-xl leading-none"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
