/* Offers, shipping and delivery zones. Read by the pages, the shopper's browser
 * and the order server alike. */
export const coupons = [
  { code: 'FIRST10', kind: 'percent', value: 10, maxDiscount: 150, minOrder: 499, prepaidOnly: true, label: 'First order, 10% off up to ₹150, prepaid only' },
  { code: 'BUNDLE2', kind: 'bundle', value: 8, minItems: 2, label: 'Two or more items: 8% off the lower-priced item' },
  { code: 'SHIP499', kind: 'shipping', minOrder: 499, label: 'Free shipping above ₹499' }
];

export const shippingRules = {
  freeAbove: 499,
  flat: 59,
  codFee: 35,
  codLimit: 2000,
  gstRate: 18
};

/* Pincode zones by first digit. The zone map is real Indian postal geography;
 * the day ranges are estimates and are labelled as such wherever they show. */
export const zones = {
  1: { name: 'Delhi, Haryana, Punjab, Himachal, J&K', days: [3, 6] },
  2: { name: 'Uttar Pradesh, Uttarakhand', days: [3, 6] },
  3: { name: 'Rajasthan, Gujarat', days: [4, 7] },
  4: { name: 'Maharashtra, Madhya Pradesh, Chhattisgarh', days: [4, 7] },
  5: { name: 'Telangana, Andhra Pradesh, Karnataka', days: [4, 8] },
  6: { name: 'Tamil Nadu, Kerala', days: [5, 8] },
  7: { name: 'West Bengal, Odisha, North East', days: [5, 9] },
  8: { name: 'Bihar, Jharkhand', days: [5, 9] },
  9: { name: 'Army Postal Service', days: [7, 12] }
};
