import { twMerge } from "tailwind-merge";
import { useEffect, useRef, useState } from "react";
import { fetch as fetchNative } from "@tauri-apps/plugin-http";
import { navigate } from "tauri-plugin-utils-api";
import * as turf from "@turf/turf";
import { interval } from "rxjs";
import Map, {
  GeolocateControl,
  NavigationControl,
  Layer,
  Source,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { Navigation2 } from "lucide-react";
import LogoSpiroMaps from "/assets/spiro-maps.png";
import { LastLocation, FrequentLocation, ParkingLocation } from "@/types";
import { SelectedAsset } from "@/types";
import "@/App.css";

// @ts-expect-error
const IS_NATIVE = !!window.__TAURI_INTERNALS__;

const fetch = IS_NATIVE ? fetchNative : window.fetch;

const ORIGIN = [0, 16] as [number, number];
// const ORIGIN = [6.25361586507, 1.21021270752] as [number, number];

function MapView({
  asset,
  goBack,
}: {
  asset: SelectedAsset;
  goBack: () => void;
}) {
  const mapRef = useRef<maplibregl.Map | null>(null);

  const geolocateControlRef = useRef<maplibregl.GeolocateControl | null>(null);

  const [lastLocation, setLastLocation] = useState<LastLocation | null>(null);

  const [frequentLocation, setFrequentLocation] = useState<FrequentLocation[]>(
    []
  );

  const [parkingLocation, setParkingLocation] =
    useState<ParkingLocation | null>(null);

  useEffect(() => {
    const interval$ = interval(60 * 1000); // Emits a value every (1 minute)

    const subscription = interval$.subscribe(async () => {
      if (!mapRef.current) return;
      const map = mapRef.current as maplibregl.Map;
      const padding = { top: 0, bottom: 120, left: 0, right: 0 };
      if (asset.type === "vehicle") {
        const { lon, lat } = await getVehicleData(asset.id);
        map.flyTo({ center: [lon, lat], zoom: 16, padding });
      } else if (asset.type === "battery") {
        const { lon, lat } = await getBatteryData(asset.id);
        map.flyTo({ center: [lon, lat], zoom: 16, padding });
      }
    });

    // Clean up the subscription when the component unmounts
    return () => subscription.unsubscribe();
  }, []);

  async function getVehicleData(vrn: string) {
    try {
      const res = await fetch(
        `${
          import.meta.env.VITE_BACKEND_ENDPOINT
        }/defaulters/location/frequent/${vrn}?key=${
          import.meta.env.VITE_SECRET_KEY
        }`
      );
      const { data } = await res.json();
      setFrequentLocation(data);
    } catch (error) {
      console.error(error);
      setFrequentLocation([]);
    }
    try {
      const res = await fetch(
        `${
          import.meta.env.VITE_BACKEND_ENDPOINT
        }/defaulters/location/parking/${vrn}?key=${
          import.meta.env.VITE_SECRET_KEY
        }`
      );
      const { data } = await res.json();
      setParkingLocation(data.at(0) || null);
    } catch (error) {
      console.error(error);
      setParkingLocation(null);
    }
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_ENDPOINT}/assets/vehicle/${vrn}?key=${
          import.meta.env.VITE_SECRET_KEY
        }`
      );
      const { data } = await res.json();
      // console.log({ data });
      setLastLocation(data || null);
      // TODO: Fix unnecessary return
      return data;
    } catch (error) {
      console.error(error);
      setLastLocation(null);
    }
  }

  async function getBatteryData(id: string) {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_ENDPOINT}/assets/battery/${id}?key=${
          import.meta.env.VITE_SECRET_KEY
        }`
      );
      const { data } = await res.json();
      // console.log({ data });
      setLastLocation(data || null);
      // TODO: Fix unnecessary return
      return data;
    } catch (error) {
      console.error(error);
      setLastLocation(null);
    }
  }

  async function onNavigation() {
    if (!lastLocation) throw new Error("Navigation location not found.");
    const { lon, lat } = lastLocation;
    if (IS_NATIVE) {
      await navigate(String(lat), String(lon));
    } else {
      window.location.href = `https://www.google.com/maps/dir/current+location/${lat},${lon}`;
    }
  }

  async function onMapLoaded({ target: map }: maplibregl.MapLibreEvent) {
    const padding = { top: 0, bottom: 120, left: 0, right: 0 };
    if (asset.type === "vehicle") {
      const { lon, lat } = await getVehicleData(asset.id);
      map.flyTo({ center: [lon, lat], zoom: 16, padding });
    } else if (asset.type === "battery") {
      const { lon, lat } = await getBatteryData(asset.id);
      map.flyTo({ center: [lon, lat], zoom: 16, padding });
    }
  }

  const VehicleCard = ({ data }: { data: LastLocation }) => (
    <div className="p-2">
      <div className="p-2">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center text-sm font-bold">
            {/* <!-- Truck Icon --> */}
            {/* <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4 mr-1 text-slate-700"
          >
            <path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"></path>
            <path d="M14 9h4l4 4v4c0 .6-.4 1-1 1h-2"></path>
            <circle cx="7" cy="18" r="2"></circle>
            <circle cx="17" cy="18" r="2"></circle>
          </svg> */}
            <span className="text-xs font-normal underline">Vehicle</span>
          </h3>
          <div className="flex items-center">
            <span className="inline-flex items-center rounded-sm border border-gray-200 px-1.5 py-0.5 text-xs font-medium mr-2">
              {String(data["model"])}
            </span>
            <div className="flex items-center">
              <div
                className={twMerge(
                  "h-2 w-2 rounded-full mr-1",
                  String(data["status"]) === "Active"
                    ? "bg-green-500"
                    : String(data["status"]) === "InActive"
                    ? "bg-red-500"
                    : "bg-gray-600"
                )}
              ></div>
              <span className="text-xs font-medium capitalize">
                {String(data["status"])}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="p-2">
        <div className="grid gap-2 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Vehicle No.</span>
              <span className="font-medium">{String(data["vehicle_no"])}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">IMEI No.</span>
              <span className="font-medium">{String(data["imeino"])}</span>
            </div>
          </div>

          <hr className="my-1 border-gray-100" />

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-start">
              {/* <!-- Battery Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <rect x="2" y="7" width="20" height="10" rx="2" ry="2"></rect>
                <line x1="22" x2="22" y1="11" y2="13"></line>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">BMS ID</span>
                <span className="font-medium">{String(data["bms_id"])}</span>
              </div>
            </div>
            <div className="flex items-start">
              {/* <!-- Power Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <path d="M12 2v8"></path>
                <path d="M12 22v-2"></path>
                <path d="M4.93 10.93 6.34 12.34"></path>
                <path d="M2 18h2"></path>
                <path d="M20 18h2"></path>
                <path d="M19.07 10.93 17.66 12.34"></path>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Boot Status</span>
                <div className="flex items-center">
                  <div
                    className={twMerge(
                      "h-1.5 w-1.5 rounded-full mr-0.5",
                      String(data["boot_status"]) === "1"
                        ? "bg-green-500"
                        : "bg-red-500"
                    )}
                  ></div>
                  <span className="font-medium capitalize">
                    {String(data["boot_status"]) === "1" ? "On" : "Off"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-start">
              {/* <!-- Shield Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Immobilization</span>
                <div className="flex items-center">
                  <div
                    className={twMerge(
                      "h-1.5 w-1.5 rounded-full mr-0.5",
                      String(data["immobilization"]) === "On"
                        ? "bg-green-500"
                        : "bg-red-500"
                    )}
                  ></div>
                  <span className="font-medium capitalize">
                    {String(data["immobilization"])}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-start">
              {/* <!-- Wifi Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <path d="M5 13a10 10 0 0 1 14 0"></path>
                <path d="M8.5 16.5a5 5 0 0 1 7 0"></path>
                <path d="M2 8.82a15 15 0 0 1 20 0"></path>
                <line x1="12" x2="12" y1="20" y2="20"></line>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">IoT Status</span>
                <div className="flex items-center">
                  {/* <div className="h-1.5 w-1.5 rounded-full mr-0.5 bg-green-500"></div> */}
                  <div
                    className={twMerge(
                      "h-1.5 w-1.5 rounded-full mr-0.5",
                      String(data["iot_status"]) === "Active"
                        ? "bg-green-500"
                        : "bg-red-500"
                    )}
                  ></div>
                  <span className="font-medium capitalize">
                    {String(data["iot_status"])}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <hr className="my-1 border-gray-100" />

          <div className="grid grid-cols-3 gap-2">
            <div className="flex items-start">
              {/* <!-- Map Pin Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Country</span>
                <span className="font-medium">{String(data["country"])}</span>
              </div>
            </div>
            <div className="flex items-start">
              {/* <!-- Route Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <circle cx="6" cy="19" r="3"></circle>
                <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"></path>
                <circle cx="18" cy="5" r="3"></circle>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Speed</span>
                <span className="font-medium">
                  {String(data["location_speed"] || "0") + " km/h"}
                </span>
              </div>
            </div>
            <div className="flex items-start">
              {/* <!-- Route Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <circle cx="6" cy="19" r="3"></circle>
                <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"></path>
                <circle cx="18" cy="5" r="3"></circle>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Distance</span>
                <span className="font-medium">
                  {String(data["total_distance_driven"]) + " km"}
                </span>
              </div>
            </div>
          </div>

          <hr className="my-1 border-gray-100" />

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-start">
              {/* <!-- Clock Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">GPS Time</span>
                <span className="font-medium">
                  {String(data["gps_receive_time"])}
                </span>
              </div>
            </div>
            <div className="flex items-start">
              {/* <!-- Calendar Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect>
                <line x1="16" x2="16" y1="2" y2="6"></line>
                <line x1="8" x2="8" y1="2" y2="6"></line>
                <line x1="3" x2="21" y1="10" y2="10"></line>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Last Updated</span>
                <span className="font-medium">
                  {String(data["last_updated_time"])}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="w-full p-2 space-y-2">
        <button
          className="flex items-center justify-center w-full px-2 py-1 text-white bg-blue-600 rounded-sm"
          onClick={onNavigation}
        >
          <Navigation2 className="mr-1 size-4" />
          Navigate
        </button>
        {/* <div className="w-full text-sm text-center text-indigo-600 underline">
          <a href={`https://www.google.com/maps/q?=${data.lat},${data.lon}`}>
            Open in Google
          </a>
        </div> */}
      </div>
    </div>
  );

  const BatteryCard = ({ data }: { data: LastLocation }) => (
    <div className="p-2">
      <div className="p-2">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center text-sm font-bold">
            {/* <!-- Battery Icon --> */}
            {/* <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 mr-1 text-slate-700"
              >
                <rect x="2" y="7" width="20" height="10" rx="2" ry="2"></rect>
                <line x1="22" x2="22" y1="11" y2="13"></line>
              </svg> */}
            <div className="text-xs font-normal underline">Battery</div>
          </h3>
          <div className="flex items-center">
            <span className="inline-flex items-center rounded-sm border border-gray-200 px-1.5 py-0.5 text-xs font-medium mr-2">
              {String(data["type"])}
            </span>
            <div className="flex items-center">
              <div
                className={twMerge(
                  "h-2 w-2 rounded-full mr-1",
                  String(data["status"]) === "Active"
                    ? "bg-green-500"
                    : String(data["status"]) === "InActive"
                    ? "bg-red-500"
                    : "bg-gray-600"
                )}
              ></div>
              <span className="text-xs font-medium capitalize">
                {String(data["status"])}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="p-2">
        <div className="grid gap-2 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col">
              <span className="text-gray-500">BMS ID</span>
              <span className="font-medium">{String(data["bms_id"])}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500">IMEI</span>
              <span className="font-medium">{String(data["imei"])}</span>
            </div>
          </div>

          <hr className="my-1 border-gray-100" />

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-start">
              {/* <!-- Zap Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Manufacturer</span>
                <span className="font-medium">
                  {String(data["manufacture_name"])}
                </span>
              </div>
            </div>
            <div className="flex items-start">
              {/* <!-- Map Pin Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Country</span>
                <span className="font-medium">{String(data["country"])}</span>
              </div>
            </div>
          </div>

          <hr className="my-1 border-gray-100" />

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-start">
              {/* <!-- Percent Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <line x1="19" x2="5" y1="5" y2="19"></line>
                <circle cx="6.5" cy="6.5" r="2.5"></circle>
                <circle cx="17.5" cy="17.5" r="2.5"></circle>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">SoC</span>
                <span className="font-medium">
                  {String(data["soc"] || "") + "%"}
                </span>
              </div>
            </div>
            <div className="flex items-start">
              {/* <!-- Battery Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <rect x="2" y="7" width="20" height="10" rx="2" ry="2"></rect>
                <line x1="22" x2="22" y1="11" y2="13"></line>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">SoH</span>
                <span className="font-medium">{String(data["soh"]) + "%"}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-start">
              {/* <!-- Route Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <circle cx="6" cy="19" r="3"></circle>
                <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"></path>
                <circle cx="18" cy="5" r="3"></circle>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Speed</span>
                <span className="font-medium">
                  {String(data["location_speed"] || "0") + " km/h"}
                </span>
              </div>
            </div>
            <div className="flex items-start">
              {/* <!-- Zap Icon --> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
              >
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
              </svg>
              <div className="flex flex-col">
                <span className="text-gray-500">Working Status</span>
                <div className="flex items-center">
                  <div
                    className={twMerge(
                      "h-1.5 w-1.5 rounded-full mr-0.5",
                      String(data["status"]) === "Active"
                        ? "bg-green-500"
                        : String(data["status"]) === "InActive"
                        ? "bg-red-500"
                        : "bg-gray-600"
                    )}
                  ></div>
                  <span className="text-xs font-medium capitalize">
                    {String(data["status"])}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <hr className="my-1 border-gray-100" />

          <div className="flex items-start">
            {/* <!-- Calendar Icon --> */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3 w-3 mr-1 mt-0.5 text-slate-700"
            >
              <rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect>
              <line x1="16" x2="16" y1="2" y2="6"></line>
              <line x1="8" x2="8" y1="2" y2="6"></line>
              <line x1="3" x2="21" y1="10" y2="10"></line>
            </svg>
            <div className="flex flex-col">
              <span className="text-gray-500">Last Updated</span>
              <span className="font-medium">
                {String(data["last_updated_time"])}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="w-full p-2 space-y-2">
        <button
          className="flex items-center justify-center w-full px-2 py-1 text-white bg-blue-600 rounded-sm"
          onClick={onNavigation}
        >
          <Navigation2 className="mr-1 size-4" />
          Navigate
        </button>
        {/* <div className="w-full text-sm text-center text-indigo-600 underline">
          <a href={`https://www.google.com/maps/q?=${data.lat},${data.lon}`}>
            Open in Google
          </a>
        </div> */}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col w-screen h-screen space-y-4 bg-black">
      <div className="flex items-center justify-between mx-4 mt-4">
        <button
          className="py-2 mr-2 text-white cursor-pointer"
          onClick={goBack}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
            className="w-5 h-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
            />
          </svg>
        </button>
        <div>
          <span className="p-1 text-sm text-white bg-black border border-white rounded-sm">
            {asset.id}
          </span>
        </div>
      </div>
      <div className="relative flex-grow overflow-x-hidden bg-gray-100 no-scrollbar">
        <div className="absolute inset-0 bg-amber-100">
          <Map
            // @ts-ignore next-line
            ref={mapRef}
            initialViewState={{
              latitude: ORIGIN[0],
              longitude: ORIGIN[1],
              zoom: 3,
            }}
            maxPitch={0}
            // onMove={(e) => setMapViewState(e.viewState)}
            style={{ position: "absolute", inset: 0 }}
            attributionControl={false}
            mapStyle={`${import.meta.env.VITE_MAPS_STYLE_URL}?key=${
              import.meta.env.VITE_SECRET_KEY
            }`}
            onLoad={onMapLoaded}
          >
            {/*  */}
            {/* <AttributionControl
              compact={false}
              customAttribution="<a>© Spiro</a>"
            /> */}
            {/*  */}
            <NavigationControl position="top-right" />
            {/*  */}
            <GeolocateControl
              ref={geolocateControlRef}
              // style={{ marginBottom: "4rem" }}
              position="top-right"
            />
            {/*  */}
            {/* side section */}
            <div className="absolute z-10 flex p-1 space-x-1 top right-2"></div>
            {/* Bottom Section */}
            <div className="absolute z-10 flex justify-center w-full p-1 space-x-1"></div>
            {/* Layers */}
            {/* Current Location */}
            {lastLocation && (
              <Source
                id="current-location"
                type="geojson"
                data={turf.helpers.featureCollection([
                  turf.point([lastLocation.lon, lastLocation.lat], {
                    lat: lastLocation.lat,
                    lon: lastLocation.lon,
                  }),
                ])}
              >
                <Layer
                  type="circle"
                  id="current-location-circle"
                  layout={{
                    visibility: "visible",
                  }}
                  paint={{
                    "circle-radius": 4,
                    "circle-color": "red",
                    // "circle-opacity": 1,
                  }}
                  source="current-location"
                />
                <Layer
                  type="circle"
                  id="current-location-circle-bg"
                  layout={{
                    visibility: "visible",
                  }}
                  paint={{
                    "circle-radius": 20,
                    "circle-color": "red",
                    "circle-opacity": 0.2,
                  }}
                  source="current-location"
                />
              </Source>
              // <Marker
              //   latitude={selectedDefaulter.location.current[1]}
              //   longitude={selectedDefaulter.location.current[0]}
              //   color="blue"
              // >
              // </Marker>
            )}
            {/* Frequently Visited Locations */}
            {frequentLocation && (
              <Source
                id="most-visited"
                type="geojson"
                data={turf.helpers.featureCollection(
                  frequentLocation.map(({ lat, lon, timestamp }) =>
                    turf.point([lon, lat], { lat, lon, timestamp })
                  )
                )}
              >
                {/* <Layer
              type=""
              id="most-visited-heatmap"
              layout={{
                visibility: "visible",
              }}
            /> */}
                <Layer
                  type="heatmap"
                  id="most-visited-heatmap"
                  layout={{
                    visibility: "visible",
                  }}
                />
              </Source>
            )}
            {/* Last Known Parking Location */}
            {parkingLocation && (
              <Source
                id="last-known-parking"
                type="geojson"
                data={turf.helpers.featureCollection([
                  turf.circle(
                    turf.point([parkingLocation.lon, parkingLocation.lat], {
                      lat: parkingLocation.lat,
                      lon: parkingLocation.lon,
                      timestamp: parkingLocation.timestamp,
                    }),
                    0.1
                  ),
                ])}
              >
                <Layer
                  type="fill"
                  id="last-known-parking-fill"
                  layout={{
                    visibility: "visible",
                  }}
                  paint={{
                    "fill-color": "green",
                    "fill-opacity": 0.3,
                  }}
                />
                <Layer
                  type="line"
                  id="last-known-parking-border"
                  layout={{
                    visibility: "visible",
                  }}
                  paint={{
                    "line-opacity": 0.8,
                    "line-color": "green",
                    "line-width": 1,
                  }}
                />
              </Source>
            )}
            {/*  */}
            <a
              href="https://www.spironet.com"
              className="absolute z-10 p-1 bottom-2 left-2"
            >
              <img src={LogoSpiroMaps} alt="Spiro Logo" className="h-10 mb-0" />
            </a>
            {/*  */}
            {/* <Toaster /> */}
          </Map>
        </div>
        <div className="absolute bottom-0 z-10 flex w-full">
          <div className="flex-grow m-4 bg-white rounded-md bg-opacity-90">
            {asset && asset.type === "vehicle" && lastLocation ? (
              <VehicleCard data={lastLocation} />
            ) : null}
            {/*  */}
            {asset && asset.type === "battery" && lastLocation ? (
              <BatteryCard data={lastLocation} />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );

  // return (
  // );
}

export default MapView;
