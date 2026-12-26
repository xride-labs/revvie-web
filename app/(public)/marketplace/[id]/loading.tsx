import { DetailFrame, ListingDetailSkeleton } from './_components/listing-detail-states'

export default function ListingLoading() {
  return (
    <DetailFrame>
      <ListingDetailSkeleton />
    </DetailFrame>
  )
}
