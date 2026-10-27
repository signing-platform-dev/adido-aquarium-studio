import {
  cloneDesign, externalVolumeLitres, validateDesign,
  type AquariumDesign
} from "../state/design";

/**
 * Offline, customer-controlled design-review handoff.
 * No identity, room photographs, screenshots, currency, pricing or payment data.
 * There is deliberately no networking in this module.
 */
export const REVIEW_PACK_SCHEMA_VERSION = 1 as const;

export interface ManufacturerReviewPack {
  schemaVersion: typeof REVIEW_PACK_SCHEMA_VERSION;
  format: "AQUAFORM_MANUFACTURER_CONCEPT";
  intent: "manual_review_only";
  designVersion: 3;
  design: AquariumDesign;
  envelope: {
    widthCm: number;
    depthCm: number;
    heightCm: number;
    externalBoundingVolumeLitres: number;
  };
  reviewRequired: readonly string[];
  notices: {
    noEngineeringApproval: true;
    noPriceOrOrder: true;
    noPrivateRoomData: true;
    noSubmission: true;
  };
}

const REVIEW_REQUIRED = Object.freeze([
  "Manufacturer to confirm dimensions, construction, glass specification and structural support.",
  "Manufacturer to verify filtration, water-system compatibility and actual equipment.",
  "Aquatic livestock suitability and welfare require independent specialist review.",
  "Decoration placement and exterior volume are illustrations, not manufacturing tolerances.",
  "Availability, lead times, installation scope, price and warranties are not confirmed."
]);

export function makeManufacturerReviewPack(input: AquariumDesign): ManufacturerReviewPack {
  const normalized = validateDesign(input);
  if (!normalized) throw new Error("A valid AQUAFORM design is required for export");
  return {
    schemaVersion: REVIEW_PACK_SCHEMA_VERSION,
    format: "AQUAFORM_MANUFACTURER_CONCEPT",
    intent: "manual_review_only",
    designVersion: 3,
    design: cloneDesign(normalized),
    envelope: {
      widthCm: normalized.widthCm,
      depthCm: normalized.depthCm,
      heightCm: normalized.heightCm,
      externalBoundingVolumeLitres: externalVolumeLitres(normalized)
    },
    reviewRequired: [...REVIEW_REQUIRED],
    notices: {
      noEngineeringApproval: true,
      noPriceOrOrder: true,
      noPrivateRoomData: true,
      noSubmission: true
    }
  };
}

/** Safe parser for an eventual offline-only review workflow.
 * Reject any extra outer field to prevent a bundled contact/photo/payment payload.
 */
export function parseManufacturerReviewPack(raw: unknown): ManufacturerReviewPack | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const payload = raw as Record<string,unknown>;
  if (Object.keys(payload).sort().join(",") !==
    ["schemaVersion","format","intent","designVersion","design","envelope","reviewRequired","notices"].sort().join(",")) return null;
  if (payload.schemaVersion !== REVIEW_PACK_SCHEMA_VERSION ||
      payload.format !== "AQUAFORM_MANUFACTURER_CONCEPT" ||
      payload.intent !== "manual_review_only" ||
      payload.designVersion !== 3) return null;
  const data=payload.design;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  // A handoff must contain current native V3 rather than a silently migrated V1/V2 draft.
  if ((data as {version?:unknown}).version !== 3) return null;
  const normalized=validateDesign(data);
  if (!normalized) return null;
  // Ensure the normalized native design contains exactly the intended fields.
  if (JSON.stringify(data)!==JSON.stringify(normalized)) return null;
  const canonical=makeManufacturerReviewPack(normalized);
  if (JSON.stringify(payload.envelope)!==JSON.stringify(canonical.envelope) ||
      JSON.stringify(payload.reviewRequired)!==JSON.stringify(canonical.reviewRequired) ||
      JSON.stringify(payload.notices)!==JSON.stringify(canonical.notices)) return null;
  return canonical;
}
