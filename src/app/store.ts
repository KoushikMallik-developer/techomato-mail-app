import { combineReducers, configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import { RECENT_SEARCHES_KEY } from '@/components/layout/SearchBox'
import auth, { logout, sessionExpired } from '@/features/auth/authSlice'
import compose from '@/features/compose/composeSlice'
import { mailApi } from '@/features/mail/mailApi'
import toasts from '@/features/ui/toastSlice'

const rootReducer = combineReducers({ auth, toasts, compose, [mailApi.reducerPath]: mailApi.reducer })

export const makeStore = (preloadedState?: Partial<RootState>) => {
  // Cached mail and recent searches must never outlive the session (shared computers, account switches).
  const signOut = createListenerMiddleware()
  signOut.startListening({
    matcher: isAnyOf(logout.fulfilled, logout.rejected, sessionExpired),
    effect: (_, { dispatch }) => {
      dispatch(mailApi.util.resetApiState())
      try {
        localStorage.removeItem(RECENT_SEARCHES_KEY)
      } catch {
        // blocked storage: nothing was saved either
      }
    },
  })
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().prepend(signOut.middleware).concat(mailApi.middleware),
  })
}

export const store = makeStore()

export type RootState = ReturnType<typeof rootReducer>
export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
