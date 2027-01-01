'use client'

import * as React from 'react'
import { DownloadSimpleIcon } from '@phosphor-icons/react'

import { ErrorState, KeyValueList, SectionHeader, StatStrip } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { toast } from '@/components/ui/sonner'
import { useGetRideStatsQuery } from '@/features/rides/api'
import { RIDE_ENDPOINTS } from '@/features/rides/endpoints'
import { formatDurationMinutes } from '@/features/rides/format'
import { downloadFromGateway } from '@/features/trip-links/download'
import { slugifyFileName } from '@/features/trip-links/ics'

const oneDecimal = (v: number) => (Math.round(v * 10) / 10).toLocaleString('en-IN')

/**
 * Post-ride summary from `GET /rides/:id/stats` (creator and participants only). Numbers are
 * what the app recorded during the ride; when nothing was recorded we say so instead of
 * showing zeros as if they were measurements.
 */
export function RideSummaryPanel({
  rideId,
  rideTitle,
  canView,
}: {
  rideId: string
  rideTitle: string
  canView: boolean
}) {
  const { data, isLoading, isFetching, isError, error, refetch } = useGetRideStatsQuery(rideId, {
    skip: !canView,
  })
  const [downloading, setDownloading] = React.useState(false)

  if (!canView) return null

  const s = data?.summary
  const recorded = !!data && (!!data.trackingData || !!data.rideSummary)
  const hasRoute = !!data?.trackingData?.routeGeoJson

  const downloadGpx = async () => {
    setDownloading(true)
    try {
      await downloadFromGateway(
        RIDE_ENDPOINTS.gpx(rideId),
        `${slugifyFileName(rideTitle, 'revvie-ride')}.gpx`,
      )
    } catch (err) {
      toast.error("Couldn't export the GPX file", {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section aria-labelledby="ride-summary">
      <SectionHeader
        id="ride-summary"
        title="How the ride went"
        description="Recorded by the Revvie app during the ride."
        action={
          hasRoute ? (
            <Button size="sm" variant="secondary" onClick={downloadGpx} loading={downloading}>
              <DownloadSimpleIcon aria-hidden />
              GPX
              <span className="sr-only"> file of the recorded route</span>
            </Button>
          ) : undefined
        }
      />
      {isError ? (
        <ErrorState what="load the ride summary" error={error} onRetry={refetch} retrying={isFetching} />
      ) : isLoading || !s ? (
        <StatStrip
          items={[
            { label: 'Distance', value: null, loading: true },
            { label: 'Moving time', value: null, loading: true },
            { label: 'Average speed', value: null, loading: true },
            { label: 'Top speed', value: null, loading: true },
          ]}
        />
      ) : !recorded ? (
        <Card>
          <p className="type-body-dense text-text-muted">
            No ride data was recorded for this ride. Summaries appear when the ride is run live in
            the Revvie app.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          <StatStrip
            items={[
              { label: 'Distance', value: s.totalDistanceKm, unit: 'km', format: oneDecimal },
              {
                label: 'Moving time',
                value: formatDurationMinutes(s.rideTimeMin),
              },
              { label: 'Average speed', value: s.avgSpeedKmh, unit: 'km/h', format: oneDecimal },
              { label: 'Top speed', value: s.maxSpeedKmh, unit: 'km/h', format: oneDecimal },
            ]}
          />
          <Card className="pt-1">
            <KeyValueList
              columns={3}
              items={[
                { label: 'Total time', value: formatDurationMinutes(s.totalTimeMin) },
                {
                  label: 'Breaks',
                  value:
                    s.breakCount > 0
                      ? `${s.breakCount} · ${formatDurationMinutes(s.totalBreakMin) ?? 'under a minute'}`
                      : 'None',
                },
                {
                  label: 'Elevation gain',
                  value:
                    s.elevationGainM == null
                      ? null
                      : `${Math.round(s.elevationGainM).toLocaleString('en-IN')} m`,
                },
                ...(data.rideSummary
                  ? [
                      { label: 'Ride score', value: `${data.rideSummary.score} / 100` },
                      { label: 'Detours', value: String(s.detourCount) },
                    ]
                  : []),
              ]}
            />
          </Card>
          {hasRoute && (
            <p className="type-caption text-text-muted">
              GPX export is part of Revvie Pro. It opens in Strava, Komoot and most GPS apps.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
