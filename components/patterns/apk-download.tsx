import { getApkManifest } from '@/lib/apk-manifest.server'
import { ApkDownloadView, type ApkDownloadViewProps } from './apk-download-view'

/**
 * Server component: fetches the APK manifest (cached, revalidated every 60s) and renders the
 * download block. Use in server pages (marketing, /download). In client components use
 * <ApkDownloadClient> instead. Import from this path, not from the patterns barrel (it is
 * server-only).
 */
export async function ApkDownload(props: Omit<ApkDownloadViewProps, 'manifest'>) {
  const manifest = await getApkManifest()
  return <ApkDownloadView manifest={manifest} {...props} />
}
