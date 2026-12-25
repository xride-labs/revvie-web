import { redirect } from 'next/navigation'

/** Business creation moved to the brand onboarding flow; this URL keeps working. */
export default function CreateBusinessRedirect() {
  redirect('/brand/onboard')
}
