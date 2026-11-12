type AddressFields = {
  streetType: string;
  streetName: string;
  streetNumber: string;
  floor: string | null;
  door: string | null;
  postalCode: string;
  municipality: string;
  province: string;
};

/** "Calle Mayor 12, 2.º A · 28013 Madrid" */
export function formatAddress(p: AddressFields): string {
  const street = `${p.streetType} ${p.streetName} ${p.streetNumber}`;
  const unit = [p.floor, p.door].filter(Boolean).join(" ");
  return `${[street, unit].filter(Boolean).join(", ")} · ${p.postalCode} ${p.municipality}`;
}
