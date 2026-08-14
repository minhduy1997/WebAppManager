/** Map page path → i18n key under `nav.*` */
export function navLabelKey(path: string): string {
  if (path === '/') return 'nav.home'
  if (path === '/profile') return 'nav.profile'
  if (path === '/admin/users') return 'nav.users'
  if (path === '/admin/pages') return 'nav.pages'
  if (path === '/admin/roles') return 'nav.roles'
  if (path === '/admin/permissions') return 'nav.permissions'
  if (path === '/catalog/vehicle-categories') return 'nav.vehicleCategories'
  if (path === '/catalog/vehicle-models') return 'nav.vehicleModels'
  if (path === '/catalog/vehicles') return 'nav.vehicles'
  if (path === '/catalog/locations') return 'nav.locations'
  if (path === '/catalog/home-banners') return 'nav.homeBanners'
  if (path === '/ops/customers') return 'nav.customers'
  if (path === '/ops/customer-documents') return 'nav.customerDocuments'
  if (path === '/ops/bookings') return 'nav.bookings'
  return ''
}
