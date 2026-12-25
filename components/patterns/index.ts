/**
 * Shared building blocks for every area (docs/web-redesign/07-foundation-api.md).
 * Server-only <ApkDownload> is NOT exported here (import '@/components/patterns/apk-download').
 */
export { PageHeader, type PageHeaderProps } from './page-header'
export { SectionHeader, type SectionHeaderProps } from './section-header'
export { EmptyState, type EmptyStateProps } from './empty-state'
export { ErrorState, describeError, type ErrorStateProps } from './error-state'
export {
  SceneArt,
  SCENE_ART_FOR,
  type SceneArtName,
  type SceneArtProps,
} from './scene-art'
export { StatCard, StatStrip, formatStatValue, type StatCardProps } from './stat-card'
export {
  SortableTableHead,
  TablePagination,
  RowActions,
  TableSkeletonRows,
  TableMessageRow,
  type RowAction,
  type SortState,
  type SortDirection,
} from './data-table'
export { Toolbar, FilterBar, SearchInput } from './toolbar'
export { ConfirmDialog, type ConfirmDialogProps } from './confirm-dialog'
export { KeyValueList, type KeyValueItem } from './key-value'
export { Timeline, type TimelineItem } from './timeline'
export {
  CHART_SERIES,
  CHART_SEMANTIC,
  RIDE_STATUS_CHART_COLOR,
  chartGridProps,
  chartAxisProps,
  chartBarRadius,
  chartLineProps,
  chartPieProps,
  chartTooltipProps,
  ChartTooltip,
  ChartLegend,
} from './chart-theme'
export { ColorSchemePicker } from './color-scheme-picker'
export { CopyButton, copyToClipboard, type CopyButtonProps } from './copy-button'
export { ShareButton, type ShareButtonProps } from './share-button'
export { Logo, LogoMark, type LogoProps } from './logo'
export { ApkDownloadView, type ApkDownloadViewProps } from './apk-download-view'
export { ApkDownloadClient, useApkManifest } from './apk-download-client'
export { NoConsoleAccess, type NoConsoleAccessProps } from './no-console-access'
export { PhotoBackdrop, PHOTOS, type PhotoName } from './photo'
export { SidebarNav, SidebarNavLink } from './sidebar-nav'
