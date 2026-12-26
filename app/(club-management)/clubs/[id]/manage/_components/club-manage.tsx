'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChartBarIcon } from '@phosphor-icons/react'

import { ErrorState, PageHeader, describeError } from '@/components/patterns'
import { CountPill } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { clubViewerAccess, type ClubViewerAccess } from '@/features/club-console/lib'
import { useGetClubQuery } from '@/features/clubs/api'
import { useGetMyProfileQuery } from '@/features/user/api'

import { ClubsPage } from '../../../_components/club-ui'
import { DangerTab } from './danger-tab'
import { GroupsTab } from './groups-tab'
import { JoinFlowTab } from './join-flow-tab'
import { MembersTab } from './members-tab'
import { ModerationLogTab } from './moderation-log-tab'
import { RequestsTab } from './requests-tab'
import { RolesTab } from './roles-tab'
import { SettingsTab } from './settings-tab'

export const MANAGE_TABS = [
  'requests',
  'members',
  'roles',
  'groups',
  'join',
  'settings',
  'moderation',
  'danger',
] as const
export type ManageTab = (typeof MANAGE_TABS)[number]

const TAB_LABEL: Record<ManageTab, string> = {
  requests: 'Requests',
  members: 'Members',
  roles: 'Roles',
  groups: 'Groups',
  join: 'Joining',
  settings: 'Settings',
  moderation: 'Moderation log',
  danger: 'Delete club',
}

/** Which console tabs this viewer can use; the backend enforces the same rules per call. */
function visibleTabs(access: ClubViewerAccess): ManageTab[] {
  const tabs: ManageTab[] = []
  if (access.canReviewRequests) tabs.push('requests')
  tabs.push('members')
  tabs.push('roles')
  if (access.canManage) tabs.push('groups')
  if (access.canManageSettings) tabs.push('join', 'settings')
  if (access.canModerate) tabs.push('moderation')
  if (access.canDelete) tabs.push('danger')
  return tabs
}

/**
 * `/clubs/[id]/manage`: the club console. One tab per job, each backed by its own
 * endpoint. Viewers without a manage permission get an honest "no access" screen.
 */
export function ClubManage({ clubId, initialTab }: { clubId: string; initialTab: ManageTab | null }) {
  const { data, isLoading, isError, error, refetch, isFetching } = useGetClubQuery(clubId)
  const { data: me } = useGetMyProfileQuery()
  const [tab, setTab] = useState<ManageTab | null>(initialTab)

  if (isLoading) {
    return (
      <ClubsPage>
        <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading club console">
          <Skeleton className="h-11 w-28" />
          <Skeleton className="h-9 w-72 max-w-full" />
          <Skeleton className="h-11 w-full max-w-2xl" />
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      </ClubsPage>
    )
  }

  if (isError || !data) {
    const notFound = describeError(error).status === 404
    return (
      <ClubsPage>
        <ErrorState
          variant="screen"
          title={notFound ? 'Club not found' : undefined}
          what="load this club"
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

  if (!access.canManage) {
    return (
      <ClubsPage>
        <ErrorState
          variant="screen"
          title="You can't manage this club"
          description={`Only ${club.name}'s founder, admins and members with a manage role can open its console.`}
          actions={
            <Button asChild variant="secondary">
              <Link href={`/clubs/${clubId}`}>View club</Link>
            </Button>
          }
        />
      </ClubsPage>
    )
  }

  const tabs = visibleTabs(access)
  const active: ManageTab = tab && tabs.includes(tab) ? tab : tabs[0]
  const pending = club.pendingRequestCount ?? 0
  const memberTotal = club._count?.members ?? club.memberCount ?? null

  return (
    <ClubsPage>
      <Tabs value={active} onValueChange={(v) => setTab(v as ManageTab)}>
        <PageHeader
          back={{ href: `/clubs/${clubId}`, label: club.name }}
          eyebrow="Club console"
          title={`Manage ${club.name}`}
          actions={
            access.canViewAnalytics ? (
              <Button asChild variant="secondary">
                <Link href={`/clubs/${clubId}/analytics`}>
                  <ChartBarIcon aria-hidden className="size-[18px]" />
                  Analytics
                </Link>
              </Button>
            ) : null
          }
        >
          <div className="overflow-x-auto">
            <TabsList variant="line" aria-label="Club console sections">
              {tabs.map((t) => (
                <TabsTrigger key={t} value={t} className="gap-2">
                  {TAB_LABEL[t]}
                  {t === 'requests' && pending > 0 && (
                    <CountPill count={pending} aria-label={`${pending} pending`} />
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </PageHeader>

        <TabsContent value="requests">
          <RequestsTab clubId={clubId} />
        </TabsContent>
        <TabsContent value="members">
          <MembersTab
            clubId={clubId}
            ownerId={club.ownerId}
            memberTotal={memberTotal}
            currentUserId={me?.user?.id ?? null}
            access={access}
          />
        </TabsContent>
        <TabsContent value="roles">
          <RolesTab clubId={clubId} canEdit={access.canManageRoles} />
        </TabsContent>
        <TabsContent value="groups">
          <GroupsTab clubId={clubId} />
        </TabsContent>
        <TabsContent value="join">
          <JoinFlowTab clubId={clubId} />
        </TabsContent>
        <TabsContent value="settings">
          <SettingsTab club={club} />
        </TabsContent>
        <TabsContent value="moderation">
          <ModerationLogTab clubId={clubId} />
        </TabsContent>
        <TabsContent value="danger">
          <DangerTab clubId={clubId} clubName={club.name} />
        </TabsContent>
      </Tabs>
    </ClubsPage>
  )
}
