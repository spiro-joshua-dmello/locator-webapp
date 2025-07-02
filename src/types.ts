export type Defaulter = {
  vrn: string;
  vcuId: string;
  driverName: string;
  driverPhoneNumber: string;
  defaultDays: string;
  billDay: string;
};

export type LastLocation = {
  lat: number;
  lon: number;
} & Record<string, unknown>;

export type FrequentLocation = {
  lat: number;
  lon: number;
  timestamp: string;
};

export type ParkingLocation = {
  lat: number;
  lon: number;
  timestamp: string;
};

export type SelectedAsset = {
  type: "battery" | "vehicle";
  id: string;
};
