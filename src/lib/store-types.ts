export interface ProductVariant {
  id: string;
  label: string;
  name?: string;
  image: string;
  images: string[];
}
export interface ProductReview {
  author: string;
  rating: number;
  date: string;
  title?: string;
  comment: string;
  images?: string[];
}
export interface Product {
  id: string;
  brand: string;
  name: string;
  image: string;
  images?: string[];
  price: number;
  stockQuantity?: number;
  oldPrice?: number;
  discount?: number;
  coupon?: string;
  installments?: string;
  shipping?: string;
  seller?: string;
  collection?: string;
  rating?: number;
  reviewsCount?: number;
  description?: string;
  sku?: string;
  video?: string;
  specTitle?: string;
  variants?: ProductVariant[];
  specs?: { title: string; items: { label: string; value: string }[] }[];
  reviews?: {
    average: number;
    total: number;
    distribution: { stars: number; count: number }[];
    items: ProductReview[];
  };
}
