export const API_BASE_URL = 'http://localhost:5259'

const API_BASE = API_BASE_URL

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
  const res = await fetch(`${API_BASE}${path}`, {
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
  locationName?: string | null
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
  locations: LocationLookupItemDto[]
  statuses: string[]
}

export interface LocationLookupItemDto {
  id: string
  code: string
  name: string
  displayName: string
}

export interface LocationDto {
  id: string
  code: string
  name: string
  addressLine?: string | null
  ward?: string | null
  province?: string | null
  phoneNumber?: string | null
  latitude?: number | null
  longitude?: number | null
  note?: string | null
  isActive: boolean
  sortOrder: number
}

export type LocationRequest = {
  code: string
  name: string
  addressLine?: string | null
  ward?: string | null
  province?: string | null
  phoneNumber?: string | null
  latitude?: number | null
  longitude?: number | null
  note?: string | null
  isActive: boolean
  sortOrder: number
}

export const locationApi = {
  getAll: (token: string) => api<LocationDto[]>(token, '/api/Locations'),
  create: (token: string, body: LocationRequest) =>
    api<LocationDto>(token, '/api/Locations', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (token: string, id: string, body: LocationRequest) =>
    api<LocationDto>(token, `/api/Locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: (token: string, id: string) =>
    api<{ message: string }>(token, `/api/Locations/${id}`, { method: 'DELETE' }),
}

export type HomeBannerDto = {
  id: string
  title?: string | null
  subtitle?: string | null
  imageUrl?: string | null
  linkUrl?: string | null
  sortOrder: number
  isActive: boolean
}

export type HomeBannerRequest = {
  title?: string | null
  subtitle?: string | null
  linkUrl?: string | null
  sortOrder: number
  isActive: boolean
}

export const homeBannerApi = {
  getAll: (token: string) => api<HomeBannerDto[]>(token, '/api/home-banners'),
  create: (token: string, body: HomeBannerRequest) =>
    api<HomeBannerDto>(token, '/api/home-banners', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (token: string, id: string, body: HomeBannerRequest) =>
    api<HomeBannerDto>(token, `/api/home-banners/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  delete: (token: string, id: string) =>
    api<{ message: string }>(token, `/api/home-banners/${id}`, { method: 'DELETE' }),
  uploadImage: async (token: string, id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`${API_BASE_URL}/api/home-banners/${id}/image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    })
    if (!res.ok) throw new Error(await readError(res, 'Upload failed'))
    return (await res.json()) as HomeBannerDto
  },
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

export type BookingDto = {
  id: string
  bookingCode: string
  customerId: string
  customerCode: string
  customerName: string
  vehicleModelId: string
  vehicleModelCode: string
  vehicleModelName: string
  vehicleId?: string | null
  vehicleCode?: string | null
  licensePlate?: string | null
  vehicleColor?: string | null
  vehicleThumbnailUrl?: string | null
  pickupLocationId: string
  pickupLocationName: string
  returnLocationId: string
  returnLocationName: string
  pickupAt: string
  expectedReturnAt: string
  actualReturnAt?: string | null
  status: string
  quotedAmount: number
  depositRequired: number
  depositPaid: number
  discountAmount: number
  deliveryFee: number
  finalAmount?: number | null
  currencyCode: string
  customerNote?: string | null
  internalNote?: string | null
  expiredAt?: string | null
  confirmedAt?: string | null
  depositSubmittedAt?: string | null
  cancelledAt?: string | null
  cancellationReason?: string | null
  createdAt: string
}

export type AssignableVehicleDto = {
  id: string
  code: string
  licensePlate: string
  color?: string | null
  status: string
  locationName?: string | null
}

export type OpsPendingSummary = {
  bookingsDepositToConfirm: number
  bookingsNew: number
  customerDocumentsPending: number
  returnsToConfirm: number
  total: number
}

export const opsNotificationsApi = {
  getPendingSummary: (token: string) =>
    api<OpsPendingSummary>(token, '/api/ops/pending-summary'),
}

export type OpsMonthlyStats = {
  year: number
  month: number
  completedTrips: number
  totalRevenue: number
  newBookings: number
  cancelledBookings: number
}

export type OpsDashboard = {
  selectedMonth: OpsMonthlyStats
  recentMonths: OpsMonthlyStats[]
}

export const opsDashboardApi = {
  getDashboard: (token: string, year?: number, month?: number) => {
    const q = new URLSearchParams()
    if (year != null) q.set('year', String(year))
    if (month != null) q.set('month', String(month))
    const qs = q.toString()
    return api<OpsDashboard>(token, `/api/ops/dashboard${qs ? `?${qs}` : ''}`)
  },
}

export const bookingManagerApi = {
  getAll: (token: string, status?: string) => {
    const q = status ? `?status=${encodeURIComponent(status)}` : ''
    return api<BookingDto[]>(token, `/api/Bookings${q}`)
  },
  getById: (token: string, id: string) => api<BookingDto>(token, `/api/Bookings/${id}`),
  confirmDeposit: (
    token: string,
    id: string,
    body?: { depositPaid?: number; internalNote?: string | null },
  ) =>
    api<BookingDto>(token, `/api/Bookings/${id}/confirm-deposit`, {
      method: 'PUT',
      body: JSON.stringify(body ?? {}),
    }),
  getAssignableVehicles: (token: string, id: string) =>
    api<AssignableVehicleDto[]>(token, `/api/Bookings/${id}/assignable-vehicles`),
  assignVehicle: (token: string, id: string, vehicleId: string) =>
    api<BookingDto>(token, `/api/Bookings/${id}/assign-vehicle`, {
      method: 'PUT',
      body: JSON.stringify({ vehicleId }),
    }),
  updateStatus: (
    token: string,
    id: string,
    body: {
      status: string
      depositPaid?: number
      finalAmount?: number
      internalNote?: string | null
      actualReturnAt?: string | null
    },
  ) =>
    api<BookingDto>(token, `/api/Bookings/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  cancel: (token: string, id: string, cancellationReason?: string) =>
    api<BookingDto>(token, `/api/Bookings/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ cancellationReason: cancellationReason || null }),
    }),
  listInspections: (token: string, bookingId: string) =>
    api<BookingInspectionDto[]>(token, `/api/Bookings/${bookingId}/inspections`),
  createInspection: (
    token: string,
    bookingId: string,
    body: {
      type: 'PICKUP' | 'RETURN'
      odometer?: number | null
      fuelLevel?: number | null
      hasDamage?: boolean
      conditionNote?: string | null
      staffNote?: string | null
    },
  ) =>
    api<BookingInspectionDto>(token, `/api/Bookings/${bookingId}/inspections`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateInspection: (
    token: string,
    bookingId: string,
    inspectionId: string,
    body: {
      odometer?: number | null
      fuelLevel?: number | null
      hasDamage?: boolean
      conditionNote?: string | null
      staffNote?: string | null
    },
  ) =>
    api<BookingInspectionDto>(token, `/api/Bookings/${bookingId}/inspections/${inspectionId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  uploadInspectionMedia: async (
    token: string,
    bookingId: string,
    inspectionId: string,
    files: File[],
  ) => {
    const form = new FormData()
    for (const file of files) form.append('files', file)
    const res = await fetch(
      `${API_BASE_URL}/api/Bookings/${bookingId}/inspections/${inspectionId}/media`,
      { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form },
    )
    if (!res.ok) {
      const err = await res.json().catch(() => null)
      throw new Error(err?.message || 'Upload failed')
    }
    return res.json() as Promise<BookingInspectionMediaDto[]>
  },
  deleteInspectionMedia: (token: string, bookingId: string, inspectionId: string, mediaId: string) =>
    api<{ message: string }>(
      token,
      `/api/Bookings/${bookingId}/inspections/${inspectionId}/media/${mediaId}`,
      { method: 'DELETE' },
    ),
  submitInspection: (token: string, bookingId: string, inspectionId: string) =>
    api<BookingInspectionDto>(
      token,
      `/api/Bookings/${bookingId}/inspections/${inspectionId}/submit`,
      { method: 'POST' },
    ),
  confirmInspection: (token: string, bookingId: string, inspectionId: string) =>
    api<BookingInspectionDto>(
      token,
      `/api/Bookings/${bookingId}/inspections/${inspectionId}/confirm`,
      { method: 'POST' },
    ),
  getRentalContract: (token: string, bookingId: string) =>
    api<RentalContractDto>(token, `/api/Bookings/${bookingId}/rental-contract`),
  getSettlement: (token: string, bookingId: string) =>
    api<BookingSettlementDto>(token, `/api/Bookings/${bookingId}/settlement`),
  saveSettlement: (
    token: string,
    bookingId: string,
    body: SaveBookingSettlementRequest,
  ) =>
    api<BookingSettlementDto>(token, `/api/Bookings/${bookingId}/settlement`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  finalizeSettlement: (token: string, bookingId: string) =>
    api<BookingSettlementDto>(token, `/api/Bookings/${bookingId}/settlement/finalize`, {
      method: 'POST',
    }),
}

export type RentalContractPartyDto = {
  name: string
  taxCode?: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  identityNumber?: string | null
  driverLicenseNumber?: string | null
  driverLicenseClass?: string | null
  representativeName?: string | null
  representativeTitle?: string | null
  bankName?: string | null
  bankAccountNumber?: string | null
  bankAccountName?: string | null
  customerCode?: string | null
}

export type RentalContractDto = {
  contractNo: string
  issuedAt: string
  partyA: RentalContractPartyDto
  partyB: RentalContractPartyDto
  bookingId: string
  bookingCode: string
  vehicleModelName: string
  licensePlate?: string | null
  vehicleColor?: string | null
  vehicleCode?: string | null
  pickupLocationName: string
  returnLocationName: string
  pickupAt: string
  expectedReturnAt: string
  rentalDays: number
  quotedAmount: number
  depositRequired: number
  depositPaid: number
  discountAmount: number
  deliveryFee: number
  currencyCode: string
  customerNote?: string | null
  status: string
}

export type BookingInspectionMediaDto = {
  id: string
  url: string
  originalFileName?: string | null
  mediaType: string
  sortOrder: number
}

export type BookingInspectionDto = {
  id: string
  bookingId: string
  type: string
  status: string
  odometer?: number | null
  fuelLevel?: number | null
  hasDamage: boolean
  conditionNote?: string | null
  staffNote?: string | null
  submittedAt?: string | null
  confirmedAt?: string | null
  createdAt: string
  media: BookingInspectionMediaDto[]
}

export type BookingSettlementLineDto = {
  id?: string
  kind: 'CHARGE' | 'DEDUCTION'
  category: string
  description: string
  quantity?: number | null
  unitPrice?: number | null
  amount: number
  sortOrder: number
}

export type BookingSettlementDto = {
  id?: string | null
  bookingId: string
  status?: string | null
  pickupOdometer?: number | null
  returnOdometer?: number | null
  rentalDays: number
  includedKmPerDay: number
  includedKm: number
  drivenKm: number
  extraKm: number
  extraKmRate: number
  extraKmAmount: number
  lateHours: number
  lateHourRate: number
  lateHourAmount: number
  baseRentalAmount: number
  deliveryFee: number
  discountAmount: number
  otherCharges: number
  deductions: number
  subtotal: number
  depositApplied: number
  amountDue: number
  refundAmount: number
  finalAmount: number
  note?: string | null
  finalizedAt?: string | null
  lines: BookingSettlementLineDto[]
}

export type SaveBookingSettlementRequest = {
  pickupOdometer?: number | null
  returnOdometer?: number | null
  extraKm?: number | null
  lateHours?: number | null
  depositApplied?: number | null
  note?: string | null
  lines: Array<{
    id?: string | null
    kind: string
    category: string
    description: string
    quantity?: number | null
    unitPrice?: number | null
    amount: number
    sortOrder: number
  }>
}
