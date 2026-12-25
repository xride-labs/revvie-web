import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ShoppingBag, Plus, Tag, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { getMyListings } from '@/features/marketplace/server'

/** Server Component: fetched before any HTML ships, no client-side loading flash. */
export default async function BrandMarketplacePage() {
  const data = await getMyListings()
  const listings = data.items

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Marketplace Listings</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your active listings on the Revvie marketplace
          </p>
        </div>
        <Button className="bg-brand-primary-fill hover:bg-brand-red text-text-on-accent" asChild>
          <Link href="/brand/products/create">
            <Plus className="w-4 h-4 mr-2" /> New Listing
          </Link>
        </Button>
      </div>

      {listings.length === 0 ? (
        <Card className="border-dashed border-2">
          <CardContent className="py-20 text-center">
            <ShoppingBag className="w-14 h-14 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No active listings</h3>
            <p className="text-muted-foreground text-sm max-w-xs mx-auto mb-6">
              Create a product listing to appear on the Revvie marketplace and reach
              riders across India.
            </p>
            <Button className="bg-brand-primary-fill hover:bg-brand-red text-text-on-accent" asChild>
              <Link href="/brand/products/create">
                <Plus className="w-4 h-4 mr-2" /> Create your first listing
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((l) => (
            <Card key={l.id} className="overflow-hidden">
              {l.images?.[0] ? (
                <img
                  src={l.images[0]}
                  alt={l.title}
                  className="w-full h-44 object-cover"
                />
              ) : (
                <div className="w-full h-44 bg-muted flex items-center justify-center">
                  <ShoppingBag className="w-10 h-10 text-muted-foreground/30" />
                </div>
              )}
              <CardContent className="p-4 space-y-2">
                <p className="font-medium truncate">{l.title}</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-brand-primary-text">
                    ₹{l.price.toLocaleString()}
                  </span>
                  <div className="flex items-center gap-2">
                    {l.status === 'SOLD' && (
                      <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                        Sold
                      </span>
                    )}
                    {l.condition && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Tag className="w-3 h-3" /> {l.condition}
                      </span>
                    )}
                  </div>
                </div>
                <Link
                  href={`/marketplace/${l.id}`}
                  className="flex items-center gap-1 text-xs text-brand-primary-text hover:underline"
                >
                  <ExternalLink className="w-3 h-3" /> View public listing
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
