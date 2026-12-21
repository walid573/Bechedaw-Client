import { Star } from "lucide-react"
import { getListingReviews, type ListingReview } from "@/lib/data/listing-reviews"

/**
 * Presentational reviews section (sync, testable with any component renderer).
 */
export function ListingReviewsList({
  reviews,
  meta,
}: {
  reviews: ListingReview[]
  meta: { total: number; averageRating: number | null }
}) {
  const average = meta.averageRating

  return (
    <section aria-label="Buyer reviews" className="mt-16">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold text-charcoal">Reviews</h2>
        {average !== null ? (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-charcoal shadow-xs border border-[#EFE2DC]"
            aria-label={`Average rating ${average} out of 5 from ${meta.total} ${meta.total === 1 ? "review" : "reviews"}`}
          >
            <Star className="size-3.5 fill-peach text-peach" aria-hidden="true" />
            {average}
            <span className="font-normal text-[#8B8585]">
              · {meta.total} {meta.total === 1 ? "review" : "reviews"}
            </span>
          </span>
        ) : null}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {reviews.map((review) => (
          <article
            key={review.id}
            className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]"
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className="inline-flex items-center gap-0.5"
                role="img"
                aria-label={`Rated ${review.rating} out of 5`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={
                      star <= review.rating ? "size-3.5 fill-peach text-peach" : "size-3.5 text-[#E3D6D0]"
                    }
                    aria-hidden="true"
                  />
                ))}
              </span>
              <time className="text-[11px] text-[#8B8585]" dateTime={review.createdAt}>
                {new Date(review.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </time>
            </div>

            {review.comment ? (
              <p className="mt-3 text-sm leading-relaxed text-charcoal">{review.comment}</p>
            ) : null}

            <div className="mt-3 flex items-center gap-2.5">
              {review.reviewer?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={review.reviewer.image}
                  alt=""
                  className="size-8 rounded-full border border-[#EFE2DC] object-cover"
                />
              ) : (
                <span className="flex size-8 items-center justify-center rounded-full bg-warm-ivory text-xs font-bold text-burgundy">
                  {(review.reviewer?.name ?? "B").charAt(0).toUpperCase()}
                </span>
              )}
              <span className="text-xs font-semibold text-charcoal">
                {review.reviewer?.name ?? "Bechedaw buyer"}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

/**
 * Public "Reviews" section for the listing detail page.
 *
 * Server-rendered from `GET /api/v1/reviews?listingId=...`. When the backend
 * is unreachable or there are no reviews yet the section hides itself —
 * no mock reviews are ever shown.
 */
export async function ListingReviews({ listingId }: { listingId: string }) {
  const result = await getListingReviews(listingId)

  if (!result || (result.meta.total === 0 && result.reviews.length === 0)) {
    return null
  }

  return <ListingReviewsList reviews={result.reviews} meta={result.meta} />
}
