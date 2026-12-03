// ============================================================
// GorkhaKart — Nepal Administrative Coverage & Kathmandu Road Reference
// 7 Provinces | 77 Districts | 753 Local Levels | 6,743 Wards | 125,587 Settlements
//
// Representative road distances & route classifications serve as initial
// planning baselines and are fully editable/overridable by Administrators
// or replaceable by external route-engine integrations.
// ============================================================

import type { NepalProvince } from "./customer-store";

export const NEPAL_COVERAGE_HIERARCHY = {
  provinces: 7,
  districts: 77,
  localLevels: 753,
  wards: 6743,
  settlements: 125587,
} as const;

export type DeliveryAccessStatus =
  | "BIKE_DOOR"
  | "BIKE_HUB"
  | "FOUR_WHEELER_ONLY"
  | "PORTER_REQUIRED"
  | "SEASONAL"
  | "UNSERVICEABLE";

export type DeliveryZoneCode = "ZONE_1" | "ZONE_2" | "ZONE_3" | "ZONE_4" | "CUSTOM";
export type TerrainType = "VALLEY" | "TERAI" | "HILLS" | "MOUNTAIN";
export type RouteType = "URBAN_ROAD" | "HIGHWAY" | "FEEDER_ROAD" | "GRAVEL_TRACK" | "TRAIL_PORTER";
export type RouteStatus =
  | "VERIFIED_ACTIVE"
  | "PENDING_VERIFICATION"
  | "SEASONAL_RESTRICTED"
  | "UNSAFE_DISABLED"
  | "UNSERVICEABLE";

export interface DeliveryPricingConfig {
  extraKgRateNpr: number;
  fuelSurchargePercentage: number;
  codPercentage: number;
  minimumCodChargeNpr: number;
  defaultItemWeightKg: number;
  remoteChargeNpr: number;
  fragileChargeNpr: number;
  insuranceRatePct: number;
  oversizedChargeNpr: number;
  returnToOriginChargeNpr: number;
  failedAttemptChargeNpr: number;
  hubToDoorChargeNpr: number;
  seasonalSurchargeNpr: number;
  returnRiskChargeNpr: number;
  quoteExpiryMinutes: number;
}

export function getDefaultPricingConfig(): DeliveryPricingConfig {
  return {
    extraKgRateNpr: 100,
    fuelSurchargePercentage: 4.5,
    codPercentage: 1.5,
    minimumCodChargeNpr: 25,
    defaultItemWeightKg: 0.5,
    remoteChargeNpr: 0,
    fragileChargeNpr: 0,
    insuranceRatePct: 0,
    oversizedChargeNpr: 0,
    returnToOriginChargeNpr: 0,
    failedAttemptChargeNpr: 0,
    hubToDoorChargeNpr: 0,
    seasonalSurchargeNpr: 0,
    returnRiskChargeNpr: 0,
    quoteExpiryMinutes: 30,
  };
}

export interface NepalDistrictMeta {
  province: NepalProvince;
  district: string;
  headquarters: string;
  defaultZoneCode: Exclude<DeliveryZoneCode, "CUSTOM">;
  terrainType: TerrainType;
  routeType: RouteType;
  roadDistanceKm: number;
  estimatedDurationMinutes: number;
  accessStatus: DeliveryAccessStatus;
  bikeAccessible: boolean;
  seasonalAccess: boolean;
  isRemote: boolean;
  nearestHubCode: string;
  nearestHubName: string;
  latitude: number;
  longitude: number;
  sampleLocalLevels: string[];
}

export interface DeliveryHubRecord {
  id: string;
  warehouseCode: string;
  name: string;
  province: NepalProvince;
  district: string;
  municipality: string;
  latitude: number;
  longitude: number;
  isOriginWarehouse: boolean;
  dispatchTime?: string;
  serviceCoverage?: string;
  active: boolean;
}

export interface DeliveryPointRecord {
  id: string;
  province: NepalProvince;
  district: string;
  localLevel: string;
  wardNumber: number | null;
  settlementName: string;
  latitude: number;
  longitude: number;
  nearestHubId: string;
  accessStatus: DeliveryAccessStatus;
  bikeAccessible: boolean;
  seasonalAccess: boolean;
  finalLegDistanceKm: number;
  active: boolean;
  lastVerifiedAt: string;
  adminOverridden: boolean;
  overrideReason?: string;
}

export interface RoadRouteRecord {
  id: string;
  originHubId: string;
  destinationPointId: string;
  district: string;
  localLevel?: string;
  roadDistanceKm: number;
  estimatedDurationMinutes: number;
  terrainType: TerrainType;
  routeType: RouteType;
  bikeAllowed: boolean;
  routeStatus: RouteStatus;
  seasonalRestriction?: string;
  checkedAt: string;
}

export const DISTRICT_ALIASES: Record<string, string> = {
  pokhara: "Kaski",
  biratnagar: "Morang",
  birgunj: "Parsa",
  butwal: "Rupandehi",
  bhairahawa: "Rupandehi",
  siddharthanagar: "Rupandehi",
  nepalgunj: "Banke",
  kohalpur: "Banke",
  dhangadhi: "Kailali",
  tikapur: "Kailali",
  bharatpur: "Chitwan",
  narayangadh: "Chitwan",
  ratnanagar: "Chitwan",
  hetauda: "Makwanpur",
  itahari: "Sunsari",
  dharan: "Sunsari",
  inaruwa: "Sunsari",
  janakpur: "Dhanusha",
  jomsom: "Mustang",
  damak: "Jhapa",
  birtamod: "Jhapa",
  bhadrapur: "Jhapa",
  ghorahi: "Dang",
  tulsipur: "Dang",
  birendranagar: "Surkhet",
  chandannath: "Jumla",
  simikot: "Humla",
  chame: "Manang",
  dunai: "Dolpa",
  banepa: "Kavrepalanchok",
  dhulikhel: "Kavrepalanchok",
  kavre: "Kavrepalanchok",
  patan: "Lalitpur",
  bhimdatta: "Kanchanpur",
  mahendranagar: "Kanchanpur",
  nawalparasi: "Nawalpur",
  "nawalparasi east": "Nawalpur",
  "nawalparasi west": "Parasi",
  "eastern rukum": "Rukum East",
  "western rukum": "Rukum West",
};

/**
 * All 77 official districts of Nepal organized with Kathmandu-centric
 * representative road-route distances, terrain classifications, and initial zone mappings.
 */
export const NEPAL_77_DISTRICTS: NepalDistrictMeta[] = [
  // ======================== KOSHI PROVINCE (14) ========================
  { province: "Koshi", district: "Jhapa", headquarters: "Bhadrapur", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 410, estimatedDurationMinutes: 600, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRT", nearestHubName: "Biratnagar-Jhapa Corridor Hub", latitude: 26.5455, longitude: 88.0942, sampleLocalLevels: ["Birtamod Municipality", "Damak Municipality", "Mechinagar Municipality", "Bhadrapur Municipality"] },
  { province: "Koshi", district: "Morang", headquarters: "Biratnagar", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 390, estimatedDurationMinutes: 570, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRT", nearestHubName: "Biratnagar Regional Hub", latitude: 26.4525, longitude: 87.2718, sampleLocalLevels: ["Biratnagar Metropolitan", "Sundarharaicha Municipality", "Urlabari Municipality"] },
  { province: "Koshi", district: "Sunsari", headquarters: "Inaruwa", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 375, estimatedDurationMinutes: 540, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRT", nearestHubName: "Itahari-Biratnagar Hub", latitude: 26.6646, longitude: 87.2718, sampleLocalLevels: ["Itahari Sub-Metropolitan", "Dharan Sub-Metropolitan", "Inaruwa Municipality"] },
  { province: "Koshi", district: "Udayapur", headquarters: "Gaighat", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 280, estimatedDurationMinutes: 480, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRT", nearestHubName: "Biratnagar-Gaighat Hub", latitude: 26.7918, longitude: 86.6992, sampleLocalLevels: ["Triyuga Municipality", "Katari Municipality"] },
  { province: "Koshi", district: "Ilam", headquarters: "Ilam", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 445, estimatedDurationMinutes: 720, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRT", nearestHubName: "Ilam-Birtamod Dispatch Point", latitude: 26.9094, longitude: 87.9282, sampleLocalLevels: ["Ilam Municipality", "Suryodaya Municipality"] },
  { province: "Koshi", district: "Dhankuta", headquarters: "Dhankuta", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 425, estimatedDurationMinutes: 660, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRT", nearestHubName: "Dharan-Dhankuta Hub", latitude: 26.9833, longitude: 87.3333, sampleLocalLevels: ["Dhankuta Municipality", "Pakhribas Municipality"] },
  { province: "Koshi", district: "Panchthar", headquarters: "Phidim", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 495, estimatedDurationMinutes: 810, accessStatus: "BIKE_HUB", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-BRT", nearestHubName: "Phidim Hub", latitude: 27.1436, longitude: 87.7654, sampleLocalLevels: ["Phidim Municipality"] },
  { province: "Koshi", district: "Terhathum", headquarters: "Myanglung", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 480, estimatedDurationMinutes: 780, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-BRT", nearestHubName: "Dhankuta-Myanglung Hub", latitude: 27.1292, longitude: 87.5356, sampleLocalLevels: ["Myanglung Municipality"] },
  { province: "Koshi", district: "Bhojpur", headquarters: "Bhojpur", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "GRAVEL_TRACK", roadDistanceKm: 465, estimatedDurationMinutes: 840, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-BRT", nearestHubName: "Bhojpur Collection Hub", latitude: 27.1714, longitude: 87.0512, sampleLocalLevels: ["Bhojpur Municipality"] },
  { province: "Koshi", district: "Khotang", headquarters: "Diktel", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 265, estimatedDurationMinutes: 600, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-KTM", nearestHubName: "Diktel-Ghurmi Hub", latitude: 27.2116, longitude: 86.7918, sampleLocalLevels: ["Diktel Rupakot Majhuwagadhi Municipality"] },
  { province: "Koshi", district: "Okhaldhunga", headquarters: "Okhaldhunga", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 215, estimatedDurationMinutes: 480, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-KTM", nearestHubName: "Okhaldhunga Collection Hub", latitude: 27.3167, longitude: 86.5000, sampleLocalLevels: ["Siddhicharan Municipality"] },
  { province: "Koshi", district: "Sankhuwasabha", headquarters: "Khandbari", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 525, estimatedDurationMinutes: 960, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-BRT", nearestHubName: "Khandbari Hub", latitude: 27.3765, longitude: 87.2036, sampleLocalLevels: ["Khandbari Municipality", "Chainpur Municipality"] },
  { province: "Koshi", district: "Solukhumbu", headquarters: "Salleri", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "TRAIL_PORTER", roadDistanceKm: 275, estimatedDurationMinutes: 660, accessStatus: "PORTER_REQUIRED", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-KTM", nearestHubName: "Salleri Mountain Hub", latitude: 27.4981, longitude: 86.5872, sampleLocalLevels: ["Solududhkunda Municipality", "Khumbu Pasanglhamu Rural Municipality"] },
  { province: "Koshi", district: "Taplejung", headquarters: "Phungling", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 585, estimatedDurationMinutes: 1080, accessStatus: "SEASONAL", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-BRT", nearestHubName: "Phungling Hub", latitude: 27.3547, longitude: 87.6697, sampleLocalLevels: ["Phungling Municipality"] },

  // ======================== MADHESH PROVINCE (8) ========================
  { province: "Madhesh", district: "Parsa", headquarters: "Birgunj", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 135, estimatedDurationMinutes: 240, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRG", nearestHubName: "Birgunj Corridor Hub", latitude: 27.0104, longitude: 84.8777, sampleLocalLevels: ["Birgunj Metropolitan"] },
  { province: "Madhesh", district: "Bara", headquarters: "Kalaiya", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 145, estimatedDurationMinutes: 255, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRG", nearestHubName: "Simara-Birgunj Hub", latitude: 27.0315, longitude: 85.0029, sampleLocalLevels: ["Kalaiya Sub-Metropolitan", "Jitpur Simara Sub-Metropolitan"] },
  { province: "Madhesh", district: "Rautahat", headquarters: "Gaur", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 205, estimatedDurationMinutes: 340, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-JNK", nearestHubName: "Chandrapur-Gaur Hub", latitude: 26.7642, longitude: 85.2768, sampleLocalLevels: ["Gaur Municipality", "Chandrapur Municipality"] },
  { province: "Madhesh", district: "Sarlahi", headquarters: "Malangwa", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 235, estimatedDurationMinutes: 375, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-JNK", nearestHubName: "Lalbandi-Janakpur Hub", latitude: 26.8622, longitude: 85.5612, sampleLocalLevels: ["Malangwa Municipality", "Lalbandi Municipality"] },
  { province: "Madhesh", district: "Mahottari", headquarters: "Jaleshwar", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 225, estimatedDurationMinutes: 360, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-JNK", nearestHubName: "Bardibas-Janakpur Hub", latitude: 26.6486, longitude: 85.8005, sampleLocalLevels: ["Bardibas Municipality", "Jaleshwar Municipality"] },
  { province: "Madhesh", district: "Dhanusha", headquarters: "Janakpur", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 230, estimatedDurationMinutes: 360, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-JNK", nearestHubName: "Janakpur Regional Hub", latitude: 26.7271, longitude: 85.9407, sampleLocalLevels: ["Janakpurdham Sub-Metropolitan", "Dhalkebar Municipality"] },
  { province: "Madhesh", district: "Siraha", headquarters: "Siraha", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 275, estimatedDurationMinutes: 420, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-JNK", nearestHubName: "Lahan Hub", latitude: 26.6548, longitude: 86.2089, sampleLocalLevels: ["Lahan Municipality", "Siraha Municipality"] },
  { province: "Madhesh", district: "Saptari", headquarters: "Rajbiraj", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 325, estimatedDurationMinutes: 480, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRT", nearestHubName: "Rajbiraj Hub", latitude: 26.5396, longitude: 86.7483, sampleLocalLevels: ["Rajbiraj Municipality"] },

  // ======================== BAGMATI PROVINCE (13) ========================
  { province: "Bagmati", district: "Kathmandu", headquarters: "Kathmandu", defaultZoneCode: "ZONE_1", terrainType: "VALLEY", routeType: "URBAN_ROAD", roadDistanceKm: 12, estimatedDurationMinutes: 45, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "WH-KTM-01", nearestHubName: "Kathmandu Central Dispatch Hub", latitude: 27.7172, longitude: 85.3240, sampleLocalLevels: ["Kathmandu Metropolitan", "Kirtipur Municipality", "Budhanilkantha Municipality", "Tokha Municipality"] },
  { province: "Bagmati", district: "Lalitpur", headquarters: "Patan", defaultZoneCode: "ZONE_1", terrainType: "VALLEY", routeType: "URBAN_ROAD", roadDistanceKm: 11, estimatedDurationMinutes: 40, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "WH-KTM-01", nearestHubName: "Kathmandu Central Dispatch Hub", latitude: 27.6588, longitude: 85.3247, sampleLocalLevels: ["Lalitpur Metropolitan", "Mahalaxmi Municipality", "Godawari Municipality"] },
  { province: "Bagmati", district: "Bhaktapur", headquarters: "Bhaktapur", defaultZoneCode: "ZONE_1", terrainType: "VALLEY", routeType: "URBAN_ROAD", roadDistanceKm: 18, estimatedDurationMinutes: 55, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "WH-KTM-01", nearestHubName: "Kathmandu Central Dispatch Hub", latitude: 27.6710, longitude: 85.4298, sampleLocalLevels: ["Bhaktapur Municipality", "Madhyapur Thimi Municipality", "Suryabinayak Municipality"] },
  { province: "Bagmati", district: "Chitwan", headquarters: "Bharatpur", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 165, estimatedDurationMinutes: 300, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BHR", nearestHubName: "Bharatpur Highway Hub", latitude: 27.6833, longitude: 84.4333, sampleLocalLevels: ["Bharatpur Metropolitan", "Ratnanagar Municipality", "Khairahani Municipality"] },
  { province: "Bagmati", district: "Makwanpur", headquarters: "Hetauda", defaultZoneCode: "ZONE_2", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 92, estimatedDurationMinutes: 195, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BRG", nearestHubName: "Hetauda Transit Hub", latitude: 27.4291, longitude: 85.0322, sampleLocalLevels: ["Hetauda Sub-Metropolitan", "Thaha Municipality"] },
  { province: "Bagmati", district: "Kavrepalanchok", headquarters: "Dhulikhel", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 32, estimatedDurationMinutes: 75, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "WH-KTM-01", nearestHubName: "Banepa-Dhulikhel Hub", latitude: 27.6253, longitude: 85.5561, sampleLocalLevels: ["Banepa Municipality", "Dhulikhel Municipality", "Panauti Municipality"] },
  { province: "Bagmati", district: "Dhading", headquarters: "Nilkantha", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 88, estimatedDurationMinutes: 180, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "WH-KTM-01", nearestHubName: "Dhading Besi Hub", latitude: 27.9125, longitude: 84.8975, sampleLocalLevels: ["Nilkantha Municipality", "Galchhi Rural Municipality"] },
  { province: "Bagmati", district: "Nuwakot", headquarters: "Bidur", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 72, estimatedDurationMinutes: 165, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "WH-KTM-01", nearestHubName: "Bidur Trishuli Hub", latitude: 27.9124, longitude: 85.1436, sampleLocalLevels: ["Bidur Municipality", "Belkotgadhi Municipality"] },
  { province: "Bagmati", district: "Sindhuli", headquarters: "Kamalamai", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 138, estimatedDurationMinutes: 270, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-JNK", nearestHubName: "Sindhuli Madi Hub", latitude: 27.2116, longitude: 85.9189, sampleLocalLevels: ["Kamalamai Municipality"] },
  { province: "Bagmati", district: "Sindhupalchok", headquarters: "Chautara", defaultZoneCode: "ZONE_3", terrainType: "MOUNTAIN", routeType: "FEEDER_ROAD", roadDistanceKm: 86, estimatedDurationMinutes: 210, accessStatus: "BIKE_HUB", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "WH-KTM-01", nearestHubName: "Chautara-Melamchi Hub", latitude: 27.7711, longitude: 85.7133, sampleLocalLevels: ["Chautara Sangachokgadhi Municipality", "Melamchi Municipality"] },
  { province: "Bagmati", district: "Ramechhap", headquarters: "Manthali", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 142, estimatedDurationMinutes: 300, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "WH-KTM-01", nearestHubName: "Manthali Hub", latitude: 27.3921, longitude: 86.0617, sampleLocalLevels: ["Manthali Municipality"] },
  { province: "Bagmati", district: "Dolakha", headquarters: "Charikot", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "FEEDER_ROAD", roadDistanceKm: 135, estimatedDurationMinutes: 300, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "WH-KTM-01", nearestHubName: "Charikot Hub", latitude: 27.6681, longitude: 86.0503, sampleLocalLevels: ["Bhimeshwar Municipality"] },
  { province: "Bagmati", district: "Rasuwa", headquarters: "Dhunche", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 118, estimatedDurationMinutes: 310, accessStatus: "SEASONAL", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "WH-KTM-01", nearestHubName: "Dhunche Hub", latitude: 28.1114, longitude: 85.2917, sampleLocalLevels: ["Gosaikunda Rural Municipality"] },

  // ======================== GANDAKI PROVINCE (11) ========================
  { province: "Gandaki", district: "Kaski", headquarters: "Pokhara", defaultZoneCode: "ZONE_2", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 200, estimatedDurationMinutes: 390, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-PKR", nearestHubName: "Pokhara Lakeside Regional Hub", latitude: 28.2096, longitude: 83.9856, sampleLocalLevels: ["Pokhara Metropolitan", "Annapurna Rural Municipality"] },
  { province: "Gandaki", district: "Nawalpur", headquarters: "Kawasoti", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 192, estimatedDurationMinutes: 330, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BHR", nearestHubName: "Kawasoti Highway Hub", latitude: 27.6486, longitude: 84.1228, sampleLocalLevels: ["Kawasoti Municipality", "Gaindakot Municipality"] },
  { province: "Gandaki", district: "Tanahun", headquarters: "Damauli", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 152, estimatedDurationMinutes: 290, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-PKR", nearestHubName: "Damauli Hub", latitude: 27.9772, longitude: 84.2683, sampleLocalLevels: ["Vyas Municipality", "Shuklagandaki Municipality"] },
  { province: "Gandaki", district: "Gorkha", headquarters: "Gorkha", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 142, estimatedDurationMinutes: 270, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-PKR", nearestHubName: "Gorkha Bazar Hub", latitude: 28.0000, longitude: 84.6333, sampleLocalLevels: ["Gorkha Municipality", "Palungtar Municipality", "Chumanuwri Rural Municipality"] },
  { province: "Gandaki", district: "Lamjung", headquarters: "Besisahar", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 175, estimatedDurationMinutes: 330, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-PKR", nearestHubName: "Besisahar Hub", latitude: 28.2344, longitude: 84.3772, sampleLocalLevels: ["Besisahar Municipality"] },
  { province: "Gandaki", district: "Syangja", headquarters: "Putalibazar", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 238, estimatedDurationMinutes: 440, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-PKR", nearestHubName: "Putalibazar Hub", latitude: 28.1000, longitude: 83.8667, sampleLocalLevels: ["Putalibazar Municipality", "Waling Municipality"] },
  { province: "Gandaki", district: "Parbat", headquarters: "Kusma", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 256, estimatedDurationMinutes: 465, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-PKR", nearestHubName: "Kusma Hub", latitude: 28.2194, longitude: 83.6797, sampleLocalLevels: ["Kusma Municipality"] },
  { province: "Gandaki", district: "Baglung", headquarters: "Baglung", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 272, estimatedDurationMinutes: 500, accessStatus: "BIKE_HUB", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-PKR", nearestHubName: "Baglung Bazar Hub", latitude: 28.2667, longitude: 83.6000, sampleLocalLevels: ["Baglung Municipality"] },
  { province: "Gandaki", district: "Myagdi", headquarters: "Beni", defaultZoneCode: "ZONE_3", terrainType: "MOUNTAIN", routeType: "FEEDER_ROAD", roadDistanceKm: 285, estimatedDurationMinutes: 540, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-PKR", nearestHubName: "Beni Gateway Hub", latitude: 28.3447, longitude: 83.5686, sampleLocalLevels: ["Beni Municipality"] },
  { province: "Gandaki", district: "Mustang", headquarters: "Jomsom", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 360, estimatedDurationMinutes: 720, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-PKR", nearestHubName: "Jomsom Mountain Hub", latitude: 28.7806, longitude: 83.7222, sampleLocalLevels: ["Gharpajhong Rural Municipality", "Lo-Ghekar Damodarkunda Rural Municipality"] },
  { province: "Gandaki", district: "Manang", headquarters: "Chame", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 242, estimatedDurationMinutes: 600, accessStatus: "SEASONAL", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-PKR", nearestHubName: "Chame High-Altitude Hub", latitude: 28.5553, longitude: 84.2378, sampleLocalLevels: ["Chame Rural Municipality"] },

  // ======================== LUMBINI PROVINCE (12) ========================
  { province: "Lumbini", district: "Rupandehi", headquarters: "Siddharthanagar", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 265, estimatedDurationMinutes: 420, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BTW", nearestHubName: "Butwal-Bhairahawa Hub", latitude: 27.6866, longitude: 83.4323, sampleLocalLevels: ["Butwal Sub-Metropolitan", "Siddharthanagar Municipality", "Tilottama Municipality"] },
  { province: "Lumbini", district: "Parasi", headquarters: "Ramgram", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 245, estimatedDurationMinutes: 390, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BTW", nearestHubName: "Butwal-Sunwal Hub", latitude: 27.5305, longitude: 83.6714, sampleLocalLevels: ["Ramgram Municipality", "Sunwal Municipality"] },
  { province: "Lumbini", district: "Kapilvastu", headquarters: "Taulihawa", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 315, estimatedDurationMinutes: 465, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BTW", nearestHubName: "Taulihawa-Butwal Hub", latitude: 27.5476, longitude: 83.0537, sampleLocalLevels: ["Kapilvastu Municipality", "Banganga Municipality"] },
  { province: "Lumbini", district: "Dang", headquarters: "Ghorahi", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 410, estimatedDurationMinutes: 570, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-NPJ", nearestHubName: "Ghorahi-Tulsipur Hub", latitude: 28.0405, longitude: 82.4883, sampleLocalLevels: ["Ghorahi Sub-Metropolitan", "Tulsipur Sub-Metropolitan"] },
  { province: "Lumbini", district: "Banke", headquarters: "Nepalgunj", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 520, estimatedDurationMinutes: 660, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-NPJ", nearestHubName: "Nepalgunj Mid-West Hub", latitude: 28.0500, longitude: 81.6167, sampleLocalLevels: ["Nepalgunj Sub-Metropolitan", "Kohalpur Municipality"] },
  { province: "Lumbini", district: "Bardiya", headquarters: "Gulariya", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 555, estimatedDurationMinutes: 700, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-NPJ", nearestHubName: "Kohalpur-Bardiya Hub", latitude: 28.2089, longitude: 81.3458, sampleLocalLevels: ["Gulariya Municipality", "Bansgadhi Municipality"] },
  { province: "Lumbini", district: "Palpa", headquarters: "Tansen", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 285, estimatedDurationMinutes: 480, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-BTW", nearestHubName: "Tansen Hill Hub", latitude: 27.8667, longitude: 83.5500, sampleLocalLevels: ["Tansen Municipality"] },
  { province: "Lumbini", district: "Gulmi", headquarters: "Tamghas", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 355, estimatedDurationMinutes: 600, accessStatus: "BIKE_HUB", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-BTW", nearestHubName: "Tamghas Hub", latitude: 28.0672, longitude: 83.2500, sampleLocalLevels: ["Resunga Municipality"] },
  { province: "Lumbini", district: "Arghakhanchi", headquarters: "Sandhikharka", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 345, estimatedDurationMinutes: 580, accessStatus: "BIKE_HUB", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-BTW", nearestHubName: "Sandhikharka Hub", latitude: 27.9717, longitude: 83.1361, sampleLocalLevels: ["Sandhikharka Municipality"] },
  { province: "Lumbini", district: "Pyuthan", headquarters: "Pyuthan", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 385, estimatedDurationMinutes: 630, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Bijuwar Hub", latitude: 28.0833, longitude: 82.8500, sampleLocalLevels: ["Pyuthan Municipality"] },
  { province: "Lumbini", district: "Rolpa", headquarters: "Liwang", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "GRAVEL_TRACK", roadDistanceKm: 425, estimatedDurationMinutes: 720, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Liwang Collection Hub", latitude: 28.3033, longitude: 82.6336, sampleLocalLevels: ["Rolpa Municipality"] },
  { province: "Lumbini", district: "Rukum East", headquarters: "Rukumkot", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 445, estimatedDurationMinutes: 840, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Rukumkot Hub", latitude: 28.6000, longitude: 82.6167, sampleLocalLevels: ["Sisne Rural Municipality"] },

  // ======================== KARNALI PROVINCE (10) ========================
  { province: "Karnali", district: "Surkhet", headquarters: "Birendranagar", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 590, estimatedDurationMinutes: 780, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-NPJ", nearestHubName: "Birendranagar-Surkhet Hub", latitude: 28.6019, longitude: 81.6339, sampleLocalLevels: ["Birendranagar Municipality", "Bheriganga Municipality"] },
  { province: "Karnali", district: "Salyan", headquarters: "Khalanga", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 470, estimatedDurationMinutes: 720, accessStatus: "BIKE_HUB", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Salyan Khalanga Hub", latitude: 28.3750, longitude: 82.1619, sampleLocalLevels: ["Sharada Municipality"] },
  { province: "Karnali", district: "Dailekh", headquarters: "Narayan", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 655, estimatedDurationMinutes: 900, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Dailekh Hub", latitude: 28.8444, longitude: 81.7100, sampleLocalLevels: ["Narayan Municipality"] },
  { province: "Karnali", district: "Jajarkot", headquarters: "Khalanga", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "GRAVEL_TRACK", roadDistanceKm: 620, estimatedDurationMinutes: 900, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Jajarkot Khalanga Hub", latitude: 28.7000, longitude: 82.2000, sampleLocalLevels: ["Bheri Municipality"] },
  { province: "Karnali", district: "Rukum West", headquarters: "Musikot", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 550, estimatedDurationMinutes: 840, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Musikot Khalanga Hub", latitude: 28.6131, longitude: 82.4631, sampleLocalLevels: ["Musikot Municipality"] },
  { province: "Karnali", district: "Kalikot", headquarters: "Manma", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 625, estimatedDurationMinutes: 960, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-JML", nearestHubName: "Manma-Jumla Highway Hub", latitude: 29.1500, longitude: 81.6167, sampleLocalLevels: ["Khandachakra Municipality"] },
  { province: "Karnali", district: "Jumla", headquarters: "Chandannath", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "FEEDER_ROAD", roadDistanceKm: 680, estimatedDurationMinutes: 1080, accessStatus: "BIKE_HUB", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-JML", nearestHubName: "Jumla Chandannath Collection Hub", latitude: 29.2747, longitude: 82.1838, sampleLocalLevels: ["Chandannath Municipality", "Patarasi Rural Municipality"] },
  { province: "Karnali", district: "Mugu", headquarters: "Gamgadhi", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "TRAIL_PORTER", roadDistanceKm: 755, estimatedDurationMinutes: 1320, accessStatus: "PORTER_REQUIRED", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-JML", nearestHubName: "Gamgadhi Mountain Hub", latitude: 29.5500, longitude: 82.1500, sampleLocalLevels: ["Chhayanath Rara Municipality"] },
  { province: "Karnali", district: "Dolpa", headquarters: "Dunai", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "TRAIL_PORTER", roadDistanceKm: 730, estimatedDurationMinutes: 1380, accessStatus: "SEASONAL", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Dunai Remote Dispatch Hub", latitude: 28.9622, longitude: 82.9036, sampleLocalLevels: ["Thuli Bheri Municipality"] },
  { province: "Karnali", district: "Humla", headquarters: "Simikot", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "TRAIL_PORTER", roadDistanceKm: 810, estimatedDurationMinutes: 1560, accessStatus: "PORTER_REQUIRED", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-NPJ", nearestHubName: "Simikot Remote Hub", latitude: 29.9692, longitude: 81.8256, sampleLocalLevels: ["Simikot Rural Municipality"] },

  // ======================== SUDURPASHCHIM PROVINCE (9) ========================
  { province: "Sudurpashchim", district: "Kailali", headquarters: "Dhangadhi", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 685, estimatedDurationMinutes: 840, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-DHG", nearestHubName: "Dhangadhi Far-West Hub", latitude: 28.7061, longitude: 80.5881, sampleLocalLevels: ["Dhangadhi Sub-Metropolitan", "Tikapur Municipality", "Lamkichuha Municipality"] },
  { province: "Sudurpashchim", district: "Kanchanpur", headquarters: "Bhimdatta", defaultZoneCode: "ZONE_2", terrainType: "TERAI", routeType: "HIGHWAY", roadDistanceKm: 735, estimatedDurationMinutes: 900, accessStatus: "BIKE_DOOR", bikeAccessible: true, seasonalAccess: false, isRemote: false, nearestHubCode: "HUB-DHG", nearestHubName: "Mahendranagar-Dhangadhi Hub", latitude: 28.9631, longitude: 80.1772, sampleLocalLevels: ["Bhimdatta Municipality", "Krishnapur Municipality"] },
  { province: "Sudurpashchim", district: "Dadeldhura", headquarters: "Amargadhi", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "HIGHWAY", roadDistanceKm: 785, estimatedDurationMinutes: 990, accessStatus: "BIKE_HUB", bikeAccessible: true, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-DHG", nearestHubName: "Amargadhi Hub", latitude: 29.3000, longitude: 80.5833, sampleLocalLevels: ["Amargadhi Municipality"] },
  { province: "Sudurpashchim", district: "Doti", headquarters: "Dipayal", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 815, estimatedDurationMinutes: 1050, accessStatus: "BIKE_HUB", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-DHG", nearestHubName: "Dipayal Silgadhi Hub", latitude: 29.2667, longitude: 80.9333, sampleLocalLevels: ["Dipayal Silgadhi Municipality"] },
  { province: "Sudurpashchim", district: "Achham", headquarters: "Mangalsen", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 845, estimatedDurationMinutes: 1140, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-DHG", nearestHubName: "Sanphebagar-Mangalsen Hub", latitude: 29.1389, longitude: 81.2500, sampleLocalLevels: ["Mangalsen Municipality", "Sanphebagar Municipality"] },
  { province: "Sudurpashchim", district: "Baitadi", headquarters: "Dasharathchand", defaultZoneCode: "ZONE_3", terrainType: "HILLS", routeType: "FEEDER_ROAD", roadDistanceKm: 865, estimatedDurationMinutes: 1140, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: false, isRemote: true, nearestHubCode: "HUB-DHG", nearestHubName: "Dasharathchand Hub", latitude: 29.5333, longitude: 80.4167, sampleLocalLevels: ["Dasharathchand Municipality"] },
  { province: "Sudurpashchim", district: "Bajhang", headquarters: "Chainpur", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 905, estimatedDurationMinutes: 1260, accessStatus: "FOUR_WHEELER_ONLY", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-DHG", nearestHubName: "Chainpur Bajhang Hub", latitude: 29.5500, longitude: 81.1833, sampleLocalLevels: ["Jaya Prithvi Municipality"] },
  { province: "Sudurpashchim", district: "Bajura", headquarters: "Martadi", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "TRAIL_PORTER", roadDistanceKm: 925, estimatedDurationMinutes: 1320, accessStatus: "PORTER_REQUIRED", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-DHG", nearestHubName: "Martadi Remote Hub", latitude: 29.4500, longitude: 81.4833, sampleLocalLevels: ["Badimalika Municipality"] },
  { province: "Sudurpashchim", district: "Darchula", headquarters: "Khalanga", defaultZoneCode: "ZONE_4", terrainType: "MOUNTAIN", routeType: "GRAVEL_TRACK", roadDistanceKm: 960, estimatedDurationMinutes: 1350, accessStatus: "SEASONAL", bikeAccessible: false, seasonalAccess: true, isRemote: true, nearestHubCode: "HUB-DHG", nearestHubName: "Darchula Khalanga Hub", latitude: 29.8400, longitude: 80.5500, sampleLocalLevels: ["Mahakali Municipality"] },
];

export function resolveDistrictMeta(districtOrCity?: string, province?: string): NepalDistrictMeta | null {
  const raw = (districtOrCity || "").trim().toLowerCase();
  if (!raw) return null;

  const normalized = (DISTRICT_ALIASES[raw] || raw).toLowerCase();

  // Exact match on official district name or alias target
  let match = NEPAL_77_DISTRICTS.find((d) => d.district.toLowerCase() === normalized);
  if (!match) {
    match = NEPAL_77_DISTRICTS.find(
      (d) =>
        d.headquarters.toLowerCase() === raw ||
        d.sampleLocalLevels.some((l) => l.toLowerCase() === raw || l.toLowerCase().includes(raw))
    );
  }
  if (match && province && province.trim()) {
    const provLower = province.trim().toLowerCase();
    // Accept province match cleanly, or return match when province matches or alias was explicit
    if (match.province.toLowerCase() === provLower) return match;
    // Allow matching district even if customer picked neighboring province label accidentally, keeping accurate meta
    return match;
  }
  return match || null;
}

export function buildDefaultDeliveryHubs(): DeliveryHubRecord[] {
  return [
    {
      id: "hub-ktm-01",
      warehouseCode: "WH-KTM-01",
      name: "Kathmandu Central Dispatch Hub",
      province: "Bagmati",
      district: "Kathmandu",
      municipality: "Kathmandu Metropolitan",
      latitude: 27.6915,
      longitude: 85.342,
      isOriginWarehouse: true,
      dispatchTime: "Same-day dispatch before 2:00 PM NPT",
      serviceCoverage: "7 Provinces / 77 Districts / 753 Local Levels",
      active: true,
    },
    {
      id: "hub-pkr-01",
      warehouseCode: "HUB-PKR",
      name: "Pokhara Lakeside Regional Hub",
      province: "Gandaki",
      district: "Kaski",
      municipality: "Pokhara Metropolitan",
      latitude: 28.2096,
      longitude: 83.9856,
      isOriginWarehouse: false,
      active: true,
    },
    {
      id: "hub-bhr-01",
      warehouseCode: "HUB-BHR",
      name: "Bharatpur Highway Hub",
      province: "Bagmati",
      district: "Chitwan",
      municipality: "Bharatpur Metropolitan",
      latitude: 27.6833,
      longitude: 84.4333,
      isOriginWarehouse: false,
      active: true,
    },
    {
      id: "hub-brt-01",
      warehouseCode: "HUB-BRT",
      name: "Biratnagar Eastern Hub",
      province: "Koshi",
      district: "Morang",
      municipality: "Biratnagar Metropolitan",
      latitude: 26.4525,
      longitude: 87.2718,
      isOriginWarehouse: false,
      active: true,
    },
    {
      id: "hub-jnk-01",
      warehouseCode: "HUB-JNK",
      name: "Janakpur Central Terai Hub",
      province: "Madhesh",
      district: "Dhanusha",
      municipality: "Janakpurdham Sub-Metropolitan",
      latitude: 26.7271,
      longitude: 85.9407,
      isOriginWarehouse: false,
      active: true,
    },
    {
      id: "hub-brg-01",
      warehouseCode: "HUB-BRG",
      name: "Birgunj-Hetauda Corridor Hub",
      province: "Madhesh",
      district: "Parsa",
      municipality: "Birgunj Metropolitan",
      latitude: 27.0104,
      longitude: 84.8777,
      isOriginWarehouse: false,
      active: true,
    },
    {
      id: "hub-btw-01",
      warehouseCode: "HUB-BTW",
      name: "Butwal-Bhairahawa Lumbini Hub",
      province: "Lumbini",
      district: "Rupandehi",
      municipality: "Butwal Sub-Metropolitan",
      latitude: 27.6866,
      longitude: 83.4323,
      isOriginWarehouse: false,
      active: true,
    },
    {
      id: "hub-npj-01",
      warehouseCode: "HUB-NPJ",
      name: "Nepalgunj Mid-West Hub",
      province: "Lumbini",
      district: "Banke",
      municipality: "Nepalgunj Sub-Metropolitan",
      latitude: 28.05,
      longitude: 81.6167,
      isOriginWarehouse: false,
      active: true,
    },
    {
      id: "hub-jml-01",
      warehouseCode: "HUB-JML",
      name: "Jumla Chandannath Collection Hub",
      province: "Karnali",
      district: "Jumla",
      municipality: "Chandannath Municipality",
      latitude: 29.2747,
      longitude: 82.1838,
      isOriginWarehouse: false,
      active: true,
    },
    {
      id: "hub-dhg-01",
      warehouseCode: "HUB-DHG",
      name: "Dhangadhi Far-West Hub",
      province: "Sudurpashchim",
      district: "Kailali",
      municipality: "Dhangadhi Sub-Metropolitan",
      latitude: 28.7061,
      longitude: 80.5881,
      isOriginWarehouse: false,
      active: true,
    },
  ];
}

export function buildDefaultDeliveryPointsAndRoutes(): {
  deliveryPoints: DeliveryPointRecord[];
  roadRoutes: RoadRouteRecord[];
} {
  const now = new Date().toISOString();
  const hubs = buildDefaultDeliveryHubs();
  const hubByCode = new Map(hubs.map((h) => [h.warehouseCode, h.id]));

  const deliveryPoints: DeliveryPointRecord[] = [];
  const roadRoutes: RoadRouteRecord[] = [];

  for (const d of NEPAL_77_DISTRICTS) {
    const safeSlug = d.district.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const pointId = `dp-${safeSlug}`;
    const nearestHubId = hubByCode.get(d.nearestHubCode) || "hub-ktm-01";
    const localLevel = d.sampleLocalLevels[0] || d.headquarters;

    deliveryPoints.push({
      id: pointId,
      province: d.province,
      district: d.district,
      localLevel,
      wardNumber: null,
      settlementName: d.headquarters,
      latitude: d.latitude,
      longitude: d.longitude,
      nearestHubId,
      accessStatus: d.accessStatus,
      bikeAccessible: d.bikeAccessible,
      seasonalAccess: d.seasonalAccess,
      finalLegDistanceKm: d.terrainType === "VALLEY" ? 4 : d.isRemote ? 18 : 6,
      active: true,
      lastVerifiedAt: now,
      adminOverridden: false,
    });

    roadRoutes.push({
      id: `route-${safeSlug}`,
      originHubId: "hub-ktm-01",
      destinationPointId: pointId,
      district: d.district,
      localLevel,
      roadDistanceKm: d.roadDistanceKm,
      estimatedDurationMinutes: d.estimatedDurationMinutes,
      terrainType: d.terrainType,
      routeType: d.routeType,
      bikeAllowed: d.bikeAccessible,
      routeStatus: d.seasonalAccess ? "SEASONAL_RESTRICTED" : "VERIFIED_ACTIVE",
      seasonalRestriction: d.seasonalAccess
        ? "Transit subject to weather, snowfall, or monsoon road clearance."
        : undefined,
      checkedAt: now,
    });
  }

  return { deliveryPoints, roadRoutes };
}

/**
 * Haversine distance in km — strictly used ONLY to locate the nearest physical
 * collection hub when picking hub tie-breakers, NEVER as final road distance.
 */
export function calculateCoordinateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
