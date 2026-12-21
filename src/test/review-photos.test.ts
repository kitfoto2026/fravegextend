import { describe, expect, it } from "vitest";
import { getProduct, products } from "@/lib/store-data";

const reviewImages = products.flatMap((product) =>
  (product.reviews?.items ?? []).flatMap((review) => review.images ?? []),
);

describe("Original customer review photos", () => {
  it("loads all 79 photos from the 20 products that have them", () => {
    expect(reviewImages).toHaveLength(79);
    expect(
      products.filter((product) =>
        product.reviews?.items.some((review) => (review.images?.length ?? 0) > 0),
      ),
    ).toHaveLength(20);
    expect(reviewImages.every((src) => src.startsWith("/media/") || src.startsWith("data:image/"))).toBe(
      true,
    );
  });

  it("keeps each recovered photo associated with the original reviewer and order", () => {
    const reviews = getProduct("silla-ejecutiva-reclinable-apoyapies")?.reviews?.items;
    expect(reviews?.map((review) => review.author)).toEqual([
      "Gastón M.",
      "Verónica L.",
      "Martín D.",
      "Silvana R.",
    ]);
    expect(reviews?.slice(0, 3).map((review) => review.images?.[0])).toEqual([
      expect.stringContaining("review-new-silla-1-BQOElEzk.jpg"),
      expect.stringContaining("review-new-silla-2-qTwOGnXK.jpg"),
      expect.stringContaining("review-unique-silla-3-CP3JD8iA.jpg"),
    ]);
    expect(reviews?.[3]?.images).toBeUndefined();
  });

  it("does not reuse the same photo in different reviews", () => {
    expect(new Set(reviewImages).size).toBe(reviewImages.length);
  });
});
