// Prices from Mak (text to Robert, Dec 2026). This is the only place prices live: the Boarding
// and Training pages, the FAQs in local.ts and the structured data in seo.ts all read from here.

export interface Suite {
  name: string;
  /** Dollars per night. */
  price: number;
  /** How the size reads on the page (\u00a0 keeps a number with its unit). */
  size: string;
  /** Width in feet, for the to-scale floor plan. Every suite is 8 feet deep. */
  widthFt: number;
}

export const KENNEL = { name: 'Impact Kennel', price: 80, size: 'Various sizes' };

export const SUITES: Suite[] = [
  { name: 'Standard Suite', price: 100, size: '8\u00a0ft by 4\u00a0ft\u00a02\u00a0in', widthFt: 50 / 12 },
  { name: 'Luxury Suite', price: 130, size: '8\u00a0ft by 6\u00a0ft', widthFt: 6 },
  // "Just shy of 10 foot": drawn a touch under 10.
  { name: 'Executive Suite', price: 150, size: '8\u00a0ft by just under 10\u00a0ft', widthFt: 9.8 },
];

export const SUITE_DEPTH_FT = 8;

/** Each additional dog in a suite. */
export const EXTRA_DOG = 40;

/** Stays longer than this many days include a bath and blowout. */
export const LONG_STAY_DAYS = 5;

/** Per dog, per day. */
export const DAY_CARE = 50;

/** One-week board and train, training tools included. */
export const BOARD_AND_TRAIN = 2800;

export const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
