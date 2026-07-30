import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  getMeApi,
  loginApi,
  updateProfileApi,
  uploadAvatarApi,
  type AuthResponse,
  type UpdateProfileRequest,
} from '../api/auth'

const STORAGE_KEY = 'webapp_auth'

export interface AuthUser {
  email: string
  fullName?: string | null
  avatarUrl?: string | null
  roles: string[]
  allowedPages?: string[]
  token: string
  expiration: string
}

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  updateProfile: (data: UpdateProfileRequest) => Promise<void>
  uploadAvatar: (file: File) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function loadStoredAuth(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as AuthUser
    if (new Date(data.expiration) <= new Date()) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return data
  } catch {
    return null
  }
}

function saveAuth(data: AuthResponse): AuthUser {
  const user: AuthUser = {
    email: data.email,
    fullName: data.fullName,
    avatarUrl: data.avatarUrl,
    roles: data.roles,
    allowedPages: data.allowedPages ?? [],
    token: data.token,
    expiration: data.expiration,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  return user
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const stored = loadStoredAuth()
    if (!stored) {
      setIsLoading(false)
      return
    }

    getMeApi(stored.token)
      .then((me) => {
        const next: AuthUser = {
          ...stored,
          email: me.email,
          fullName: me.fullName,
          avatarUrl: me.avatarUrl,
          roles: me.roles,
          allowedPages: me.allowedPages ?? stored.allowedPages ?? [],
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        setUser(next)
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_KEY)
        setUser(null)
      })
      .finally(() => setIsLoading(false))
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const data = await loginApi({ email, password })
    setUser(saveAuth(data))
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (data: UpdateProfileRequest) => {
    const stored = loadStoredAuth()
    if (!stored) throw new Error('Not authenticated')

    const result = await updateProfileApi(stored.token, data)
    setUser(saveAuth(result))
  }, [])

  const uploadAvatar = useCallback(async (file: File) => {
    const stored = loadStoredAuth()
    if (!stored) throw new Error('Not authenticated')

    const result = await uploadAvatarApi(stored.token, file)
    setUser(saveAuth(result))
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      logout,
      updateProfile,
      uploadAvatar,
    }),
    [user, isLoading, login, logout, updateProfile, uploadAvatar],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
