import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface Toast {
  id: number
  message: string
  tone?: 'default' | 'error'
  /** Label of the action button; its callback lives in `toastActions` so the store stays serializable. */
  action?: string
  /** ms before auto-dismiss; 0 keeps it until dismissed or replaced */
  duration?: number
}

let nextId = 1
export const toastActions = new Map<number, () => void>()

const toastSlice = createSlice({
  name: 'toasts',
  initialState: [] as Toast[],
  reducers: {
    showToast: {
      reducer(state, action: PayloadAction<Toast>) {
        state.push(action.payload)
      },
      prepare(message: string, tone: Toast['tone'] = 'default', extra: Pick<Toast, 'action' | 'duration'> & { id?: number } = {}) {
        return { payload: { id: extra.id ?? nextId++, message, tone, action: extra.action, duration: extra.duration } }
      },
    },
    dismissToast(state, action: PayloadAction<number>) {
      toastActions.delete(action.payload)
      return state.filter((t) => t.id !== action.payload)
    },
  },
})

export const { showToast, dismissToast } = toastSlice.actions

/** A snackbar with a button, e.g. "Message sent. [Undo]". */
export function actionToast(message: string, label: string, onAction: () => void, duration = 6000) {
  const id = nextId++
  toastActions.set(id, onAction)
  return showToast(message, 'default', { id, action: label, duration })
}

export default toastSlice.reducer
