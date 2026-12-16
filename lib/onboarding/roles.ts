/** Roles a teammate can be invited as (membership.role values). Client-safe. */
export const ROLE_OPTIONS = [
  { id: "manager", label: "Manager" },
  { id: "estimator", label: "Estimator" },
  { id: "parts", label: "Parts" },
  { id: "front_desk", label: "Front desk" },
  { id: "painter", label: "Painter" },
  { id: "tech", label: "Tech" },
  { id: "bookkeeper", label: "Bookkeeper / office" },
  { id: "owner", label: "Owner / partner" },
] as const;
export const roleLabel = (id: string) => ROLE_OPTIONS.find((r) => r.id === id)?.label ?? id;
