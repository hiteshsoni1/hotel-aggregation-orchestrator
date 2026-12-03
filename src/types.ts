// raw record as returned by a supplier
export interface Hotel {
  hotelId: string;
  name: string;
  price: number;
  city: string;
  commissionPct: number;
}

// deduped result we return to the client
export interface BestHotel {
  name: string;
  price: number;
  supplier: string;
  commissionPct: number;
}

export interface SupplierInfo {
  id: string;
  label: string;
}
