import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { isOutage, setCsrfToken } from '@/lib/api'
import { authApi } from './authApi'
import type { SessionResponse, User } from './types'

interface AuthState {
  /** unreachable: the server couldn't be asked */
  status: 'unknown' | 'authenticated' | 'anonymous' | 'unreachable'
  user: User | null
}

const initialState: AuthState = { status: 'unknown', user: null }

/** Restores the session after a page load (the refresh interceptor runs if the access cookie expired). */
export const restoreSession = createAsyncThunk('auth/restore', async (_: void, { rejectWithValue }) => {
  try {
    const data = await authApi.session()
    setCsrfToken(data.csrf_token)
    return data.user
  } catch (e) {
    return rejectWithValue(isOutage(e))
  }
})

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    await authApi.logout()
  } finally {
    setCsrfToken(null)
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<SessionResponse>) {
      setCsrfToken(action.payload.csrf_token)
      state.status = 'authenticated'
      state.user = action.payload.user
    },
    userUpdated(state, action: PayloadAction<User>) {
      state.user = action.payload
    },
    sessionExpired(state) {
      setCsrfToken(null)
      state.status = 'anonymous'
      state.user = null
    },
  },
  extraReducers: (b) => {
    b.addCase(restoreSession.fulfilled, (s, a) => {
      s.status = 'authenticated'
      s.user = a.payload
    })
    b.addCase(restoreSession.rejected, (s, a) => {
      if (a.payload === true) {
        if (s.status !== 'authenticated') s.status = 'unreachable'
        return
      }
      s.status = 'anonymous'
      s.user = null
    })
    // Signed out locally even if the network call failed.
    b.addCase(logout.fulfilled, (s) => {
      s.status = 'anonymous'
      s.user = null
    })
    b.addCase(logout.rejected, (s) => {
      s.status = 'anonymous'
      s.user = null
    })
  },
})

export const { signedIn, userUpdated, sessionExpired } = authSlice.actions
export default authSlice.reducer
