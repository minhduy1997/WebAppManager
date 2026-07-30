export function displayName(email: string, fullName?: string | null) {
  if (fullName?.trim()) return fullName.trim()

  const name = email.split('@')[0] ?? email
  return name
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function initials(email: string, fullName?: string | null) {
  const name = displayName(email, fullName)
  const parts = name.split(' ').filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

export function usernameFromEmail(email: string) {
  return email.split('@')[0] ?? email
}
