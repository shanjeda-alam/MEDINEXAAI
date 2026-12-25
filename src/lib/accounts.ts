/** Work-email domain for staff. Doctors sign up with username@<domain>; patients use any personal email. Mirrored by is_staff_email() in the database. */
export const STAFF_EMAIL_DOMAIN = "medinexa-ai.tech";

export function isStaffEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const at = email.lastIndexOf("@");
  return at > 0 && email.slice(at + 1).trim().toLowerCase() === STAFF_EMAIL_DOMAIN;
}

/** Where an account lands after signing in: admins on the admin dashboard, staff addresses on the doctor workspace, everyone else on the patient dashboard. */
export function homeFor(account: { email: string | null | undefined; isAdmin: boolean }): "/admin" | "/dashboard/doctor" | "/dashboard" {
  if (account.isAdmin) return "/admin";
  if (isStaffEmail(account.email)) return "/dashboard/doctor";
  return "/dashboard";
}
