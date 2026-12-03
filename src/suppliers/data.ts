import { Hotel, SupplierInfo } from '../types';

export interface Supplier extends SupplierInfo {
  hotels: Hotel[];
}

// mock inventory. names overlap across suppliers on purpose so dedupe/cheapest-wins
// has something to do (delhi "Holtin": A=6000 vs B=5340 -> B wins).
// to add a supplier just add an entry here; routes, /health and the workflow all read this.
const SUPPLIERS: Supplier[] = [
  {
    id: 'supplierA',
    label: 'Supplier A',
    hotels: [
      { hotelId: 'a1', name: 'Holtin', price: 6000, city: 'delhi', commissionPct: 10 },
      { hotelId: 'a2', name: 'Radison', price: 5900, city: 'delhi', commissionPct: 13 },
      { hotelId: 'a3', name: 'Taj Palace', price: 8000, city: 'delhi', commissionPct: 15 },
      { hotelId: 'a4', name: 'Oberoi', price: 7200, city: 'delhi', commissionPct: 12 },
      { hotelId: 'a5', name: 'Sea View', price: 4500, city: 'mumbai', commissionPct: 14 },
      { hotelId: 'a6', name: 'Gateway', price: 9000, city: 'mumbai', commissionPct: 11 },
    ],
  },
  {
    id: 'supplierB',
    label: 'Supplier B',
    hotels: [
      { hotelId: 'b1', name: 'Holtin', price: 5340, city: 'delhi', commissionPct: 20 },
      { hotelId: 'b2', name: 'Radison', price: 6100, city: 'delhi', commissionPct: 11 },
      { hotelId: 'b3', name: 'Taj Palace', price: 7500, city: 'delhi', commissionPct: 18 },
      { hotelId: 'b4', name: 'Leela', price: 6800, city: 'delhi', commissionPct: 9 },
      { hotelId: 'b5', name: 'Sea View', price: 4800, city: 'mumbai', commissionPct: 10 },
      { hotelId: 'b6', name: 'Marine Bay', price: 7600, city: 'mumbai', commissionPct: 13 },
    ],
  },
];

const byId = new Map<string, Supplier>(SUPPLIERS.map((s) => [s.id, s]));

export function getSupplier(id: string): Supplier | undefined {
  return byId.get(id);
}

export function listSuppliers(): SupplierInfo[] {
  return SUPPLIERS.map(({ id, label }) => ({ id, label }));
}

// filter a supplier's inventory by city (case-insensitive). no city => everything.
export function hotelsForCity(hotels: Hotel[], city?: string): Hotel[] {
  if (!city) return hotels;
  const needle = city.trim().toLowerCase();
  return hotels.filter((h) => h.city.toLowerCase() === needle);
}
