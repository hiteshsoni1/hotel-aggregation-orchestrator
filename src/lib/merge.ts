import { Hotel, BestHotel } from '../types';

export interface SupplierHotels {
  supplier: string;
  hotels: Hotel[];
}

// dedupe hotels across suppliers by name, keeping the cheapest. ties keep the
// first supplier in the list. sorted by price asc. pure, so it's safe in a workflow.
export function mergeCheapest(groups: SupplierHotels[]): BestHotel[] {
  const best = new Map<string, BestHotel>();

  for (const { supplier, hotels } of groups) {
    for (const hotel of hotels) {
      const key = hotel.name.trim().toLowerCase();
      const existing = best.get(key);
      if (!existing || hotel.price < existing.price) {
        best.set(key, { name: hotel.name, price: hotel.price, supplier, commissionPct: hotel.commissionPct });
      }
    }
  }

  return [...best.values()].sort((a, b) => a.price - b.price);
}
