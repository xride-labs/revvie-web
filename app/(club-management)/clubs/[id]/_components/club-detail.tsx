'use client'

import { useState } from 'react'
import Link from 'next/link'

import { ErrorState, StatStrip, describeError } from '@/components/patterns'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { clubViewerAccess } from '@/features/club-console/lib'
import {
  useCancelJoinRequestMutation,
  useGetClubQuery,
  useJoinClubMutation,
  useLeaveClubMutation,
} from '@/features/clubs/api'
import { useGetMyProfileQuery } from '@/features/user/api'

import { ClubsPage, errorText } from '../../_components/club-ui'
import { clubGroupCount } from './club-extras'
import { ClubHeader, type MembershipState } from './club-header'
import { EventsTab } from './events-tab'
import { GalleryTab } from './gallery-tab'
import { GroupsTab } from './groups-tab'
import { JoinDialog, type JoinRequestPayload } from './join-dialog'
import { MarketTab } from './market-tab'
import { MembersTab } from './members-tab'
import { OverviewTab } from './overview-tab'
import { RidesTab } from './rides-tab'

export const CLUB_DETAIL_TABS = [
  'overview',
  'members',
  'rides',
  'events',
  'groups',
  'market',
  'gallery',
] as const
export type ClubDetailTab = (typeof CLUB_DETAIL_TABS)[number]

/** Tabs that need club membership (the backend answers 403 otherwise). */
const MEMBER_ONLY: ReadonlySet<ClubDetailTab> = new Set(['groups', 'market'])

function DetailSkeleton() {
  return (
    <ClubsPage>
      <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading club">
        <Skeleton className="h-11 w-24" />
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-sm" />
          <Skeleton className="h-9 w-64" />
        </div>
        <Skeleton className="h-4 w-80 max-w-full" />
        <Skeleton className="h-[88px] w-full rounded-lg" />
        <Skeleton className="h-11 w-full max-w-xl" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    </ClubsPage>
  )
}

/**
 * `/clubs/[id]`: the club as managers and members see it. Membership actions go through
 * the frozen `features/clubs` mutations; the tabs read paginated lists from the API (the
 * club payload only carries the 20 newest members, so it is never used as the roster).
 */
export function ClubDetail({
  clubId,
  initialTab,
}: {
  clubId: string
  initialTab: ClubDetailTab
}) {
  const [tab, setTab] = useState<ClubDetailTab>(initialTab)
  const [joinOpen, setJoinOpen] = useState(false)

  const { data, isLoading, isError, error, refetch, isFetching } = useGetClubQuery(clubId)
  const { data: me } = useGetMyProfileQuery()
  const [joinClub, joinState] = useJoinClubMutation()
  const [leaveClub, leaveState] = useLeaveClubMutation()
  const [cancelJoin, cancelState] = useCancelJoinRequestMutation()

  if (isLoading) return <DetailSkeleton />

  if (isError || !data) {
    const notFound = describeError(error).status === 404
    return (
      <ClubsPage>
        <ErrorState
          variant="screen"
          title={notFound ? 'Club not found' : undefined}
          what="load this club"
          description={notFound ? 'It may have been deleted, or the link is wrong.' : undefined}
          error={error}
          onRetry={notFound ? undefined : refetch}
          retrying={isFetching}
          actions={
            <Button asChild variant="secondary">
              <Link href="/clubs">Back to clubs</Link>
            </Button>
          }
        />
      </ClubsPage>
    )
  }

  const club = data.club
  const access = clubViewerAccess(club)
  const membership: MembershipState = access.isMember
    ? 'member'
    : club.joinRequestStatus === 'PENDING'
      ? 'pending'
      : 'none'
  const memberTotal = club._count?.members ?? club.memberCount ?? null
  const groupCount = clubGroupCount(club)
  const busy = joinState.isLoading || leaveState.isLoading || cancelState.isLoading
  const activeTab: ClubDetailTab =
    MEMBER_ONLY.has(tab) && !access.isMember ? 'overview' : tab

  const submitJoin = async (payload?: JoinRequestPayload) => {
    try {
      await joinClub(payload ? { clubId, data: payload } : clubId).unwrap()
      toast.success(
        club.joinPolicy === 'OPEN' ? `You joined ${club.name}` : 'Request sent',
        club.joinPolicy === 'OPEN'
          ? undefined
          : { description: 'The managers will review it.' },
      )
      setJoinOpen(false)
      return true
    } catch (err) {
      toast.error("Couldn't join the club", { description: errorText(err, 'Try again.') })
      return false
    }
  }

  const handleJoin = () => {
    const hasQuestions = Array.isArray(club.joinQuestions) && club.joinQuestions.length > 0
    if (club.joinPolicy === 'OPEN' && !hasQuestions) void submitJoin()
    else setJoinOpen(true)
  }

  const handleLeave = async () => {
    try {
      await leaveClub(clubId).unwrap()
      toast.success(`You left ${club.name}`)
      return true
    } catch (err) {
      toast.error("Couldn't leave the club", { description: errorText(err, 'Try again.') })
      return false
    }
  }

  const handleWithdraw = async () => {
    try {
      await cancelJoin(clubId).unwrap()
      toast.success('Request withdrawn')
      return true
    } catch (err) {
      toast.error("Couldn't withdraw the request", { description: errorText(err, 'Try again.') })
      return false
    }
  }

  const stats = [
    { key: 'members', label: 'Members', value: memberTotal },
    { key: 'rides', label: 'Rides', value: club.rideCount ?? null },
    { key: 'groups', label: 'Groups', value: groupCount },
    ...(access.canReviewRequests
      ? [{ key: 'pending', label: 'Pending requests', value: club.pendingRequestCount ?? null }]
      : []),
  ]

  return (
    <ClubsPage>
      <ClubHeader
        club={club}
        access={access}
        membership={membership}
        busy={busy}
        onJoin={handleJoin}
        onLeave={handleLeave}
        onWithdraw={handleWithdraw}
      />

      <StatStrip items={stats} className="mb-6" />

      <Tabs value={activeTab} onValueChange={(v) => setTab(v as ClubDetailTab)}>
        <div className="mb-5 overflow-x-auto">
          <TabsList variant="line" aria-label="Club sections">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="rides">Rides</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
            {access.isMember && <TabsTrigger value="groups">Groups</TabsTrigger>}
            {access.isMember && <TabsTrigger value="market">Market</TabsTrigger>}
            <TabsTrigger value="gallery">Gallery</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview">
          <OverviewTab club={club} />
        </TabsContent>
        <TabsContent value="members">
          <MembersTab clubId={clubId} memberCount={memberTotal} canManage={access.canManageMembers} />
        </TabsContent>
        <TabsContent value="rides">
          <RidesTab clubId={clubId} canCreate={access.isMember} />
        </TabsContent>
        <TabsContent value="events">
          <EventsTab clubId={clubId} canCreate={access.canManage} />
        </TabsContent>
        {access.isMember && (
          <TabsContent value="groups">
            <GroupsTab
              clubId={clubId}
              currentUserId={me?.user?.id ?? null}
              canManage={access.canManage}
            />
          </TabsContent>
        )}
        {access.isMember && (
          <TabsContent value="market">
            <MarketTab clubId={clubId} />
          </TabsContent>
        )}
        <TabsContent value="gallery">
          <GalleryTab
            clubId={clubId}
            clubName={club.name}
            gallery={club.gallery ?? []}
            canEdit={access.canManageSettings}
          />
        </TabsContent>
      </Tabs>

      <JoinDialog
        open={joinOpen}
        onOpenChange={setJoinOpen}
        clubName={club.name}
        requiresLicense={club.requiresLicense}
        joinQuestions={club.joinQuestions}
        submitting={joinState.isLoading}
        onSubmit={submitJoin}
      />
    </ClubsPage>
  )
}
