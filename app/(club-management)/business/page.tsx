import { redirect } from 'next/navigation'

/**
 * The old "Business Portal" list inside the club console duplicated the brand portal
 * (02 area 9). Business management lives at /brand; this URL keeps working.
 */
export default function BusinessPortalRedirect() {
  redirect('/brand/dashboard')
}
