import { redirect } from 'next/navigation'

/**
 * The old "Business Portal" list inside the club console duplicated the brand portal
 * (02 area 9). Business management lives at /brand; this URL keeps working.
 * These stubs sit outside the club console: its role gate hid them from brand owners who
 * run no club, so they never redirected.
 */
export default function BusinessPortalRedirect() {
  redirect('/brand/dashboard')
}
