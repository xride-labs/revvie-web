import { TablePageSkeleton } from '@/components/loading/page-skeleton'

/** Rendered inside the admin shell's <main>, which already sets the page width. */
export default function Loading() {
  return <TablePageSkeleton className="max-w-none px-0 py-0 md:px-0 lg:px-0" />
}
