const API_BASE_URL = 'http://localhost:5259'

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }
}

async function readError(res: Response, fallback: string) {
  const err = await res.json().catch(() => null)
  if (Array.isArray(err)) {
    return err.map((e: { description?: string }) => e.description).filter(Boolean).join(', ') || fallback
  }
  return err?.message ?? fallback
}

async function api<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...authHeaders(token),
      ...(init?.headers ?? {}),
    },
  })
  if (!res.ok) throw new Error(await readError(res, `Request failed: ${path}`))
  if (res.status === 204) return undefined as T
  return res.json()
}

export interface UserDto {
  id: string
  email: string
  fullName?: string | null
  avatarUrl?: string | null
  isActive: boolean
  roles: string[]
}

export interface PageDto {
  id: number
  name: string
  path: string
  description?: string | null
  sortOrder: number
  isActive: boolean
}

export interface RoleDto {
  id: string
  name: string
  userCount: number
}

export interface RolePagePermissionDto {
  roleId: string
  roleName: string
  pageIds: number[]
}

export const adminApi = {
  // Users
  getUsers: (token: string) => api<UserDto[]>(token, '/api/users'),
  createUser: (token: string, body: { email: string; password: string; fullName?: string; roles: string[] }) =>
    api<UserDto>(token, '/api/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUser: (token: string, id: string, body: { email: string; fullName?: string; isActive: boolean; roles: string[] }) =>
    api<UserDto>(token, `/api/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  resetPassword: (token: string, id: string, newPassword: string) =>
    api<{ message: string }>(token, `/api/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),
  setActive: (token: string, id: string, isActive: boolean) =>
    api<{ message: string; isActive: boolean }>(token, `/api/users/${id}/set-active`, {
      method: 'POST',
      body: JSON.stringify({ isActive }),
    }),
  deleteUser: (token: string, id: string) =>
    api<{ message: string }>(token, `/api/users/${id}`, { method: 'DELETE' }),

  // Pages
  getMyPages: (token: string) => api<PageDto[]>(token, '/api/pages/mine'),
  getPages: (token: string) => api<PageDto[]>(token, '/api/pages'),
  createPage: (token: string, body: Omit<PageDto, 'id'>) =>
    api<PageDto>(token, '/api/pages', { method: 'POST', body: JSON.stringify(body) }),
  updatePage: (token: string, id: number, body: Omit<PageDto, 'id'>) =>
    api<PageDto>(token, `/api/pages/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deletePage: (token: string, id: number) =>
    api<{ message: string }>(token, `/api/pages/${id}`, { method: 'DELETE' }),

  // Roles
  getRoles: (token: string) => api<RoleDto[]>(token, '/api/roles'),
  createRole: (token: string, name: string) =>
    api<RoleDto>(token, '/api/roles', { method: 'POST', body: JSON.stringify({ name }) }),
  updateRole: (token: string, id: string, name: string) =>
    api<RoleDto>(token, `/api/roles/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteRole: (token: string, id: string) =>
    api<{ message: string }>(token, `/api/roles/${id}`, { method: 'DELETE' }),
  setUserRoles: (token: string, userId: string, roles: string[]) =>
    api<{ id: string; email: string; roles: string[] }>(token, `/api/roles/users/${userId}/roles`, {
      method: 'PUT',
      body: JSON.stringify({ roles }),
    }),

  // Permissions
  getRolePages: (token: string) => api<RolePagePermissionDto[]>(token, '/api/permissions/role-pages'),
  setRolePages: (token: string, roleId: string, pageIds: number[]) =>
    api<{ message: string }>(token, '/api/permissions/role-pages', {
      method: 'PUT',
      body: JSON.stringify({ roleId, pageIds }),
    }),
  getUserPages: (token: string, userId: string) =>
    api<PageDto[]>(token, `/api/permissions/users/${userId}/pages`),
}

export interface VehicleCategoryDto {
  id: number
  name: string
  description: string
  isActive: boolean
}

export const vehicleApi = {
  getVehicleCategories: (token: string) =>
    api<VehicleCategoryDto[]>(token, '/api/VehicleCategories'),
  createVehicleCategory: (token: string, body: { name: string; description: string; isActive: boolean }) =>
    api<VehicleCategoryDto>(token, '/api/VehicleCategories', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateVehicleCategory: (token: string, id: number, body: { name: string; description: string; isActive: boolean }) =>
    api<VehicleCategoryDto>(token, `/api/VehicleCategories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteVehicleCategory: (token: string, id: number) =>
    api<{ message: string }>(token, `/api/VehicleCategories/${id}`, { method: 'DELETE' }),
}

export interface VehicleModelDto {
  id: string
  code: string
  brand: string
  modelName: string
  variantName?: string | null
  manufactureYear: number
  categoryId: number
  categoryName: string
  seatCount: number
  doorCount?: number | null
  transmissionType: string
  fuelType: string
  engineCapacity?: number | null
  drivetrain?: string | null
  luggageCapacity?: number | null
  fuelConsumption?: number | null
  baseDailyPrice: number
  weekendDailyPrice?: number | null
  holidayDailyPrice?: number | null
  depositAmount: number
  includedKmPerDay?: number | null
  extraKmPrice?: number | null
  lateHourPrice?: number | null
  thumbnailUrl?: string | null
  description?: string | null
  isPublished: boolean
  isActive: boolean
  sortOrder: number
}

export type VehicleModelRequest = {
  code: string
  brand: string
  modelName: string
  variantName?: string | null
  manufactureYear: number
  categoryId: number
  seatCount: number
  doorCount?: number | null
  transmissionType: string
  fuelType: string
  engineCapacity?: number | null
  drivetrain?: string | null
  luggageCapacity?: number | null
  fuelConsumption?: number | null
  baseDailyPrice: number
  weekendDailyPrice?: number | null
  holidayDailyPrice?: number | null
  depositAmount: number
  includedKmPerDay?: number | null
  extraKmPrice?: number | null
  lateHourPrice?: number | null
  thumbnailUrl?: string | null
  description?: string | null
  isPublished: boolean
  isActive: boolean
  sortOrder: number
}

export interface VehicleModelLookupsDto {
  categories: VehicleCategoryDto[]
  transmissionTypes: string[]
  fuelTypes: string[]
  drivetrains: string[]
}

export const vehicleModelApi = {
  getLookups: (token: string) =>
    api<VehicleModelLookupsDto>(token, '/api/VehicleModels/lookups'),
  getAll: (token: string) =>
    api<VehicleModelDto[]>(token, '/api/VehicleModels'),
  create: (token: string, body: VehicleModelRequest) =>
    api<VehicleModelDto>(token, '/api/VehicleModels', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (token: string, id: string, body: VehicleModelRequest) =>
    api<VehicleModelDto>(token, `/api/VehicleModels/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: (token: string, id: string) =>
    api<{ message: string }>(token, `/api/VehicleModels/${id}`, { method: 'DELETE' }),
}

export interface VehicleDto {
  id: string
  vehicleModelId: string
  vehicleModelCode: string
  vehicleModelName: string
  code: string
  licensePlate: string
  vinNumber?: string | null
  engineNumber?: string | null
  color?: string | null
  manufactureYear?: number | null
  registrationDate?: string | null
  currentOdometer: number
  fuelLevel?: number | null
  locationId?: string | null
  status: string
  registrationExpiredAt?: string | null
  insuranceExpiredAt?: string | null
  maintenanceDueAt?: string | null
  maintenanceDueOdometer?: number | null
  purchaseDate?: string | null
  purchasePrice?: number | null
  rentalDailyPriceOverride?: number | null
  note?: string | null
  isActive: boolean
  images: VehicleImageDto[]
}

export interface VehicleImageDto {
  id: string
  url: string
  originalFileName?: string | null
  sortOrder: number
  isPrimary: boolean
}

export type VehicleRequest = {
  vehicleModelId: string
  licensePlate: string
  vinNumber?: string | null
  engineNumber?: string | null
  color?: string | null
  manufactureYear?: number | null
  registrationDate?: string | null
  currentOdometer: number
  fuelLevel?: number | null
  locationId?: string | null
  status: string
  registrationExpiredAt?: string | null
  insuranceExpiredAt?: string | null
  maintenanceDueAt?: string | null
  maintenanceDueOdometer?: number | null
  purchaseDate?: string | null
  purchasePrice?: number | null
  rentalDailyPriceOverride?: number | null
  note?: string | null
  isActive: boolean
}

export interface VehicleModelLookupItemDto {
  id: string
  code: string
  brand: string
  modelName: string
  displayName: string
}

export interface VehicleLookupsDto {
  models: VehicleModelLookupItemDto[]
  statuses: string[]
}

export const fleetVehicleApi = {
  getLookups: (token: string) =>
    api<VehicleLookupsDto>(token, '/api/Vehicles/lookups'),
  getAll: (token: string) =>
    api<VehicleDto[]>(token, '/api/Vehicles'),
  create: (token: string, body: VehicleRequest) =>
    api<VehicleDto>(token, '/api/Vehicles', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (token: string, id: string, body: VehicleRequest) =>
    api<VehicleDto>(token, `/api/Vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: (token: string, id: string) =>
    api<{ message: string }>(token, `/api/Vehicles/${id}`, { method: 'DELETE' }),
  uploadImages: async (token: string, vehicleId: string, files: File[]) => {
    const form = new FormData()
    for (const file of files) form.append('files', file)
    const res = await fetch(`${API_BASE_URL}/api/Vehicles/${vehicleId}/images`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    })
    if (!res.ok) throw new Error(await readError(res, 'Upload images failed'))
    return res.json() as Promise<VehicleImageDto[]>
  },
  deleteImage: (token: string, vehicleId: string, imageId: string) =>
    api<{ message: string }>(token, `/api/Vehicles/${vehicleId}/images/${imageId}`, {
      method: 'DELETE',
    }),
}

export interface CustomerDocumentDto {
  id: string
  customerId: string
  customerCode: string
  customerName: string
  documentType: string
  documentNumber?: string | null
  frontImageUrl?: string | null
  backImageUrl?: string | null
  issuedDate?: string | null
  expiredAt?: string | null
  verificationStatus: string
  rejectionReason?: string | null
  createdAt: string
  updatedAt?: string | null
}

export interface CustomerProfileDto {
  id: string
  userId: string
  customerCode: string
  fullName: string
  dateOfBirth?: string | null
  gender?: string | null
  phoneNumber: string
  email: string
  addressLine?: string | null
  ward?: string | null
  province?: string | null
  verificationStatus: string
  verifiedAt?: string | null
  isBlacklisted: boolean
  blacklistReason?: string | null
  note?: string | null
  documents: CustomerDocumentDto[]
}

export const customerManagerApi = {
  getCustomers: (token: string, params?: { verificationStatus?: string; search?: string }) => {
    const q = new URLSearchParams()
    if (params?.verificationStatus) q.set('verificationStatus', params.verificationStatus)
    if (params?.search) q.set('search', params.search)
    const qs = q.toString()
    return api<CustomerProfileDto[]>(
      token,
      `/api/CustomerProfiles${qs ? `?${qs}` : ''}`,
    )
  },
  getCustomer: (token: string, id: string) =>
    api<CustomerProfileDto>(token, `/api/CustomerProfiles/${id}`),
  setBlacklist: (
    token: string,
    id: string,
    body: { isBlacklisted: boolean; blacklistReason?: string | null },
  ) =>
    api<CustomerProfileDto>(token, `/api/CustomerProfiles/${id}/blacklist`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  getPendingDocuments: (token: string) =>
    api<CustomerDocumentDto[]>(token, '/api/CustomerDocuments/pending'),
  getDocuments: (token: string, params?: { status?: string; customerId?: string }) => {
    const q = new URLSearchParams()
    if (params?.status) q.set('status', params.status)
    if (params?.customerId) q.set('customerId', params.customerId)
    const qs = q.toString()
    return api<CustomerDocumentDto[]>(
      token,
      `/api/CustomerDocuments${qs ? `?${qs}` : ''}`,
    )
  },
  reviewDocument: (
    token: string,
    id: string,
    body: { status: 'VERIFIED' | 'REJECTED'; rejectionReason?: string },
  ) =>
    api<CustomerDocumentDto>(token, `/api/CustomerDocuments/${id}/review`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
}
