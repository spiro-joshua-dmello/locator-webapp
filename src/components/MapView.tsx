import { useEffect, useRef, useState } from "react";
import { fetch as fetchNative } from "@tauri-apps/plugin-http";
import { navigate } from "tauri-plugin-utils-api";
import * as turf from "@turf/turf";
import Map, {
  AttributionControl,
  GeolocateControl,
  NavigationControl,
  Layer,
  Source,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  ParkingSquare,
  ChevronsUpDown,
  Navigation2,
  LockKeyhole,
  UnlockKeyhole,
} from "lucide-react";
import LogoSpiroMaps from "/assets/spiro-maps.png";
import "@/App.css";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Toaster } from "@/components/ui/toaster";
import { useToast } from "@/hooks/use-toast";

// @ts-expect-error
const fetch = !!window.__TAURI_INTERNALS__ ? fetchNative : window.fetch;

const ORIGIN = [6.25361586507, 1.21021270752] as [number, number];

type Defaulter = {
  vrn: string;
  vcuId: string;
  driverName: string;
  driverPhoneNumber: string;
  defaultDays: string;
  billDay: string;
};

type DefaulterLastLocation = {
  lat: number;
  lon: number;
  timestamp: string;
};

type DefaulterFrequentLocation = {
  lat: number;
  lon: number;
  timestamp: string;
};

type DefaulterParkingLocation = {
  lat: number;
  lon: number;
  timestamp: string;
};

const getCurrentPosition = () =>
  new Promise<{ lat: number; lon: number }>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        resolve({ lat: latitude, lon: longitude });
      },
      reject
    )
  );

// function timeAgo(timestamp: string) {
//   const milliseconds = (Date.now() - (+new Date(timestamp))) / 1000;
//   const seconds = Math.floor(milliseconds / 1000);
//   const minutes = Math.floor(seconds / 60);
//   const hours = Math.floor(minutes / 60);
//   const days = Math.floor(hours / 24);
//   //
//   if (days > 0) {
//     return days === 1 ? "1 day ago" : `${days} days ago`;
//   } else if (hours > 0) {
//     return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
//   } else if (minutes > 0) {
//     return minutes === 1 ? "1 minute ago" : `${minutes} minutes ago`;
//   } else {
//     return seconds === 1 ? "1 second ago" : `${seconds} seconds ago`;
//   }
// }

function MapView() {
  const mapRef = useRef<maplibregl.Map | null>(null);

  const { toast } = useToast();

  const geolocateControlRef = useRef<maplibregl.GeolocateControl | null>(null);
  // const [msg, setMsg] = useState("");

  const [open, setOpen] = useState(false);

  const [defaulters, setDefaulters] = useState<Defaulter[]>([]);

  const [selectedDefaulter, setSelectedDefaulter] = useState<Defaulter | null>(
    null
  );

  const [agentLocation, setAgentLocation] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  // const [agentLocationStatus, setAgentLocationStatus] = useState<AgentLocationStatus>(AgentLocationStatus.INIT);

  const [selectedDefaulterLastLocation, setSelectedDefaulterLastLocation] =
    useState<DefaulterLastLocation | null>(null);

  const [
    selectedDefaulterFrequentLocation,
    setSelectedDefaulterFrequentLocation,
  ] = useState<DefaulterFrequentLocation[]>([]);

  const [
    selectedDefaulterParkingLocation,
    setSelectedDefaulterParkingLocation,
  ] = useState<DefaulterParkingLocation | null>(null);

  const [navigationLocation, setNavigationLocation] = useState<{
    lat: number;
    lon: number;
  } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (defaulters.length > 0) return; // NOTE: Prevent fetch
        // if (defaulters.length > 0 || (agentLocationStatus === AgentLocationStatus.INIT || agentLocationStatus === AgentLocationStatus.LOADING)) return;
        if (!agentLocation) throw new Error("Navigation location not found.");
        const { lon, lat } = agentLocation;
        // console.log(
        //   `${import.meta.env.VITE_MAPS_REVERSE_ENDPOINT}?key=${
        //     import.meta.env.VITE_SECRET_KEY
        //   }&point.lat=${lat}&point.lon=${lon}&sources=wof`
        // );
        const reverseGeocodeResponse = await fetch(
          `${import.meta.env.VITE_MAPS_REVERSE_ENDPOINT}?key=${
            import.meta.env.VITE_SECRET_KEY
          }&point.lat=${lat}&point.lon=${lon}&sources=wof`,
          {
            method: "GET",
          }
        );
        const { features } = await reverseGeocodeResponse.json();
        const locality = features.at(0)?.properties || null;
        const country = locality.country_code || null;
        if (!locality || !country) {
          throw new Error("Locality not found.");
        }
        // const country = "TG";
        const defaultersListResponse = await fetch(
          `${import.meta.env.VITE_BACKEND_ENDPOINT}/defaulters?key=${
            import.meta.env.VITE_SECRET_KEY
          }&country=${country}`
        );
        const { data } = await defaultersListResponse.json();
        // TODO: Remove after develoopment
        setDefaulters(data.slice(0, 10));
      } catch (error) {
        console.error(error);
      }
    })();
  }, [agentLocation]);

  function onOpenChange(v: boolean) {
    setOpen(v);
    setNavigationLocation(null);
  }

  async function onSelection(vrn: string) {
    setOpen(false);
    const defaulter = defaulters.find((v) => v.vrn === vrn) || null;
    setSelectedDefaulter(defaulter);
    if (!defaulter) throw new Error("Vehicle not found.");
    try {
      const res = await fetch(
        `${
          import.meta.env.VITE_BACKEND_ENDPOINT
        }/defaulters/location/frequent/${defaulter.vrn}?key=${
          import.meta.env.VITE_SECRET_KEY
        }`
      );
      const { data } = await res.json();
      setSelectedDefaulterFrequentLocation(data);
    } catch (error) {
      console.error(error);
      setSelectedDefaulterFrequentLocation([]);
    }
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_ENDPOINT}/defaulters/location/parking/${
          defaulter.vrn
        }?key=${import.meta.env.VITE_SECRET_KEY}`
      );
      const { data } = await res.json();
      setSelectedDefaulterParkingLocation(data.at(0) || null);
    } catch (error) {
      console.error(error);
      setSelectedDefaulterParkingLocation(null);
    }
    try {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_ENDPOINT}/defaulters/location/live/${
          defaulter.vrn
        }?key=${import.meta.env.VITE_SECRET_KEY}`
      );
      const { data } = await res.json();
      setSelectedDefaulterLastLocation(data || null);
    } catch (error) {
      console.error(error);
      setSelectedDefaulterLastLocation(null);
    }
  }

  async function onNavigation() {
    if (!navigationLocation) throw new Error("Navigation location not found.");
    await navigate(
      String(navigationLocation.lat),
      String(navigationLocation.lon)
    );
  }

  function onGotoLastLocation() {
    if (selectedDefaulterLastLocation) {
      const { lat, lon } = selectedDefaulterLastLocation;
      if (mapRef.current)
        (mapRef.current as maplibregl.Map)?.flyTo({
          center: [lon, lat],
          zoom: 16,
        });
      setNavigationLocation({ lat, lon });
    } else {
      setNavigationLocation(null);
    }
  }

  function onGotoParkingLocation() {
    if (selectedDefaulterParkingLocation) {
      const { lat, lon } = selectedDefaulterParkingLocation;
      if (mapRef.current)
        (mapRef.current as maplibregl.Map)?.flyTo({
          center: [lon, lat],
          zoom: 16,
        });
      setNavigationLocation({ lat, lon });
    } else {
      setNavigationLocation(null);
    }
  }

  // async function onMapLoaded(e: maplibregl.MapLibreEvent) {
  async function onMapLoaded() {
    if (geolocateControlRef.current) {
      geolocateControlRef.current.trigger();
    }
    setAgentLocation(await getCurrentPosition());
    // NOTE: Removing unnecessary layer
    // e.target.removeLayer("Other border");
    // setAgentLocationStatus(AgentLocationStatus.LOADING);
    // const location = await getCurrentPosition();
    // if (location && location.lon && location.lat) {
    //   setAgentLocation(location);
    //   setAgentLocationStatus(AgentLocationStatus.SUCCESS);
    // } else {
    //   setAgentLocation(null);
    //   setAgentLocationStatus(AgentLocationStatus.FAILED);
    // }
  }

  // @ts-ignore next-line
  function onMapClicked(e: maplibregl.MapMouseEvent) {
    setNavigationLocation(null);
    // const features = e.target.queryRenderedFeatures(e.point, {
    //   layers: [
    //     "last-known-parking-fill",
    //     "current-location-circle-bg",
    //     "most-visited-heatmap",
    //   ],
    // });
    // const firstFeature = features.at(0);
    // if (firstFeature) {
    //   setNavigationLocation({
    //     lat: firstFeature.properties.lat,
    //     lon: firstFeature.properties.lon,
    //   });
    // } else {
    //   setNavigationLocation(null);
    // }
  }

  async function triggerVehicleLock() {
    try {
      if (!selectedDefaulter) return;
      // await fetch(
      //   `${import.meta.env.VITE_BACKEND_ENDPOINT}/defaulters/lock/${
      //     selectedDefaulter.vcuId
      //   }?key=${import.meta.env.VITE_SECRET_KEY}`
      // );
      toast({ description: `Locked vehicle: ${selectedDefaulter.vrn}` });
    } catch (error) {
      console.error(error);
      if (!selectedDefaulter) return;
      toast({
        variant: "destructive",
        description: `Failed to lock vehicle: ${selectedDefaulter.vrn}`,
      });
    }
  }

  async function triggerVehicleUnlock() {
    try {
      if (!selectedDefaulter) return;
      // await fetch(
      //   `${import.meta.env.VITE_BACKEND_ENDPOINT}/defaulters/unlock/${
      //     selectedDefaulter.vcuId
      //   }?key=${import.meta.env.VITE_SECRET_KEY}`
      // );
      toast({ description: `Unlocked vehicle: ${selectedDefaulter.vrn}` });
    } catch (error) {
      console.error(error);
      if (!selectedDefaulter) return;
      toast({
        variant: "destructive",
        description: `Failed to lock vehicle: ${selectedDefaulter.vrn}`,
      });
    }
  }

  return (
    <main>
      <Map
        // @ts-ignore next-line
        ref={mapRef}
        initialViewState={{
          latitude: ORIGIN[0],
          longitude: ORIGIN[1],
          zoom: 10,
        }}
        // onMove={(e) => setMapViewState(e.viewState)}
        style={{ position: "absolute", inset: 0 }}
        attributionControl={false}
        mapStyle={`${import.meta.env.VITE_MAPS_STYLE_URL}?key=${
          import.meta.env.VITE_SECRET_KEY
        }`}
        onClick={onMapClicked}
        onLoad={onMapLoaded}
      >
        {/*  */}
        <AttributionControl
          compact={false}
          customAttribution="<a>© Spiro</a>"
        />
        {/* Top Section */}
        <div className="absolute z-10 flex flex-col w-full p-2 top-2">
          <div className="flex justify-center p-2 space-x-1">
            {/* Search & Dropdown */}
            <Popover open={open} onOpenChange={onOpenChange}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={open}
                  className="w-[200px] justify-between"
                >
                  {selectedDefaulter
                    ? defaulters.find((v) => v.vrn === selectedDefaulter.vrn)
                        ?.vrn
                    : "Select Vehicle.."}
                  <ChevronsUpDown className="w-4 h-4 ml-2 opacity-50 shrink-0" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[200px] p-0">
                <Command>
                  <CommandInput placeholder="Search.." />
                  <CommandList>
                    <CommandEmpty>No vehicles found.</CommandEmpty>
                    <CommandGroup>
                      {defaulters.map((v) => (
                        <CommandItem
                          key={v.vrn}
                          value={v.vrn}
                          onSelect={onSelection}
                        >
                          <span className="pr-2">{v.vrn}</span>
                          <span className="text-sm text-gray-600">{`(T: ${v.defaultDays} days)`}</span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            {/* Zoom To */}
            <Button
              variant="outline"
              disabled={!selectedDefaulterLastLocation}
              onClick={onGotoLastLocation}
            >
              <div className="w-1 h-1 bg-red-600 rounded-full"></div>
              Last
            </Button>
            {/*  */}
            <Button
              variant="outline"
              disabled={!selectedDefaulterParkingLocation}
              onClick={onGotoParkingLocation}
            >
              <ParkingSquare color="green" size={4} />
              Parking
            </Button>
            {/*  */}
            {/* <Button
            variant="outline"
            onClick={() => {
              window.location = `https://www.google.com/maps/dir/?api=1&origin=${selectedDefaulter?.location.current[1]},${selectedDefaulter?.location.current[0]}&destination=${selectedDefaulter?.location.lastKnownParking[1]},${selectedDefaulter?.location.lastKnownParking[0]}`;
            }}
          >
            ^
          </Button> */}
          </div>
          <div className="flex justify-end w-full">
            <div className="flex flex-col mt-8 space-y-0.5">
              <Button
                variant="outline"
                disabled={!selectedDefaulter}
                onClick={triggerVehicleLock}
              >
                <LockKeyhole />
              </Button>
              {/* TODO: Add alert to lock/unlock */}
              {/* <Dialog>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    disabled={!selectedDefaulter}
                  >
                    <LockKeyhole />
                  </Button>
                </DialogTrigger>
                <DialogContent className="w-[150px] rounded-md">
                  <DialogCancel>
                    NO
                  </DialogCancel>
                  <DialogAction>
                    YES
                  </DialogAction>
                </DialogContent>
              </Dialog> */}
              <Button
                variant="outline"
                disabled={!selectedDefaulter}
                onClick={triggerVehicleUnlock}
              >
                <UnlockKeyhole />
                {/* UCK */}
              </Button>
              <Button
                variant="outline"
                disabled={!navigationLocation}
                // className="text-white bg-blue-700"
                onClick={onNavigation}
              >
                <Navigation2 />
                {/* NAV */}
              </Button>
            </div>
          </div>
        </div>
        {/*  */}
        <GeolocateControl
          ref={geolocateControlRef}
          style={{ marginBottom: "4rem" }}
          position="bottom-right"
        />
        {/*  */}
        <NavigationControl position="bottom-right" />
        {/*  */}
        {/* <div className="absolute left-0 right-0 z-10 flex justify-center w-full p-1 space-x-1">
          <div className="text-lg text-red-600">
            {msg}
          </div>
        </div> */}
        {/* side section */}
        <div className="absolute z-10 flex p-1 space-x-1 top right-2"></div>
        {/* Bottom Section */}
        <div className="absolute z-10 flex justify-center w-full p-1 space-x-1"></div>
        {/* Layers */}
        {/* Current Location */}
        {selectedDefaulterLastLocation && (
          <Source
            id="current-location"
            type="geojson"
            data={turf.helpers.featureCollection([
              turf.point(
                [
                  selectedDefaulterLastLocation.lon,
                  selectedDefaulterLastLocation.lat,
                ],
                {
                  lat: selectedDefaulterLastLocation.lat,
                  lon: selectedDefaulterLastLocation.lon,
                }
              ),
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
        {selectedDefaulterFrequentLocation && (
          <Source
            id="most-visited"
            type="geojson"
            data={turf.helpers.featureCollection(
              selectedDefaulterFrequentLocation.map(({ lat, lon, timestamp }) =>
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
        {selectedDefaulterParkingLocation && (
          <Source
            id="last-known-parking"
            type="geojson"
            data={turf.helpers.featureCollection([
              turf.circle(
                turf.point(
                  [
                    selectedDefaulterParkingLocation.lon,
                    selectedDefaulterParkingLocation.lat,
                  ],
                  {
                    lat: selectedDefaulterParkingLocation.lat,
                    lon: selectedDefaulterParkingLocation.lon,
                    timestamp: selectedDefaulterParkingLocation.timestamp,
                  }
                ),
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
          <img src={LogoSpiroMaps} alt="Spiro Logo" className="h-10" />
        </a>
        {/*  */}
        <Toaster />
      </Map>
    </main>
  );
}

export default MapView;
