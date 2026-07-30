const API_BASE_URL = 'http://localhost:5259'

export interface LoginRequest {
  email: string
  password: string
}

export interface AuthResponse {
  token: string
  expiration: string
  email: string
  fullName?: string | null
  avatarUrl?: string | null
  roles: string[]
  allowedPages?: string[]
  customerProfileId?: string | null
  customerCode?: string | null
  verificationStatus?: string | null
}

export interface MeResponse {
  email: string
  userName?: string
  fullName?: string | null
  avatarUrl?: string | null
  roles: string[]
  allowedPages?: string[]
  customerProfileId?: string | null
  customerCode?: string | null
  verificationStatus?: string | null
}

export interface RegisterCustomerRequest {
  fullName: string
  email: string
  phoneNumber: string
  password: string
  confirmPassword: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface UpdateProfileRequest {
  email: string
  fullName: string
}

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

async function readErrorMessage(res: Response, fallback: string) {
  const err = await res.json().catch(() => null)
  if (Array.isArray(err)) {
    return (
      err
        .map((e: { description?: string }) => e.description)
        .filter(Boolean)
        .join(', ') || fallback
    )
  }
  return err?.message ?? fallback
}

export function resolveFileUrl(path?: string | null): string | null {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export async function loginApi(data: LoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Invalid email or password'))
  }

  return res.json()
}

/** Customer web self-registration → role Customer + CustomerProfile */
export async function registerCustomerApi(data: RegisterCustomerRequest): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/register-customer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Register failed'))
  }

  return res.json()
}

export async function getMeApi(token: string): Promise<MeResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!res.ok) {
    throw new Error('Failed to load user info')
  }

  return res.json()
}

export async function updateProfileApi(
  token: string,
  data: UpdateProfileRequest,
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Update profile failed'))
  }

  return res.json()
}

export async function uploadAvatarApi(token: string, file: File): Promise<AuthResponse> {
  const form = new FormData()
  form.append('file', file)

  const res = await fetch(`${API_BASE_URL}/api/auth/avatar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Upload avatar failed'))
  }

  return res.json()
}

export async function changePasswordApi(
  token: string,
  data: ChangePasswordRequest,
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  })

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Change password failed'))
  }
}
