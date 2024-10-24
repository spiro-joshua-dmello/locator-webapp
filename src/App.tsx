import { useRef, useState } from "react";

import { navigate } from "tauri-plugin-utils-api";

import { faker } from "@faker-js/faker"
import * as turf from "@turf/turf";

import Map, { GeolocateControl, NavigationControl, Layer, Source } from 'react-map-gl/maplibre';
import "maplibre-gl/dist/maplibre-gl.css";

import { ParkingSquare, ChevronsUpDown, Navigation2 } from "lucide-react";

import "@/App.css";

// import { cn } from "@/lib/utils";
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

faker.seed(0);

// const ORIGIN = [6.58141758255837, 3.3224368436174805] as [number, number];
const ORIGIN = [6.25361586507, 1.21021270752] as [number, number];

const data = Array.from({ length: 10 }, () => ({
  id: faker.string.uuid(),
  vrn: faker.vehicle.vrm(),
  location: {
    current: faker.location.nearbyGPSCoordinate({
      origin: ORIGIN, radius: 10, isMetric: true
    }).reverse() as [number, number],
    lastKnownParking: faker.location.nearbyGPSCoordinate({
      origin: ORIGIN, radius: 10, isMetric: true
    }).reverse() as [number, number],
    mostVisited: Array.from({ length: 10 }, () => faker.location.nearbyGPSCoordinate({
      origin: ORIGIN, radius: 10, isMetric: true
    }).reverse() as [number, number]),
  }
}));

const getCurrentPosition = () => new Promise<{ lat: number, lon: number }>((resolve, reject) =>
  navigator.geolocation.getCurrentPosition(({ coords: { latitude, longitude } }) => {
    resolve({ lat: latitude, lon: longitude });
  }, reject));

function App() {
  const mapRef = useRef<maplibregl.Map | null>(null);

  // const [msg, setMsg] = useState(">>>>>>");

  const [open, setOpen] = useState(false);

  const [selectedVehicle, setSelectedVehicle] = useState<typeof data[0] | null>(null);

  const [navigationLocation, setNavigationLocation] = useState<{ lat: number, lon: number } | null>(null);

  // const [agentLocation, setAgentLocation] = useState<{ lat: number, lon: number } | null>(null);

  // async function greet() {
  //   // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
  //   setGreetMsg(await invoke("greet", { name }));
  // }

  function onSelection(vrn: string) {
    const vehicle = data.find((v) => v.vrn === vrn) || null;
    //
    setSelectedVehicle(vehicle);
    // 
    if (!vehicle) throw new Error("Vehicle not found.");
    //
    const map = mapRef.current as maplibregl.Map;
    if (map) {
      map.flyTo({
        center: vehicle.location.current,
        zoom: 16,
      });
    }
    //
    setOpen(false);
  }

  async function onNavigation() {
    if (!navigationLocation) throw new Error("Navigation location not found.");
    await navigate(String(navigationLocation.lat), String(navigationLocation.lon));
    // window.open(`https://www.google.com/maps/dir/?api=1&origin=${agentLocation.lat},${agentLocation.lon}&destination=${navigationLocation.lat},${navigationLocation.lon}`);
  }

  async function onMapLoaded(e: maplibregl.MapLibreEvent) {
    await getCurrentPosition();
    // setAgentLocation(currentPosition);
    // NOTE: Removing unnecessary layer
    e.target.removeLayer("Other border");
  }

  function onMapClicked(e: maplibregl.MapMouseEvent) {
    const features = e.target.queryRenderedFeatures(e.point, {
      layers: ["last-known-parking-fill", "current-location-circle-bg", "most-visited-heatmap"]
    });
    const firstFeature = features.at(0);
    if (firstFeature) {
      setNavigationLocation({ lat: firstFeature.properties.lat, lon: firstFeature.properties.lon });
    } else {
      setNavigationLocation(null);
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
          zoom: 10
        }}
        // onMove={(e) => setMapViewState(e.viewState)}
        style={{ position: "absolute", inset: 0 }}
        mapStyle={import.meta.env.VITE_MAPS_STYLE_URL}
        onClick={onMapClicked}
        onLoad={onMapLoaded}
      >
        {/* Top Section */}
        <div className="absolute z-10 flex justify-center w-full p-1 space-x-1 top-10">
          {/* Search & Dropdown */}
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={open}
                className="w-[200px] justify-between"
              >
                {selectedVehicle
                  ? data.find((v) => v.vrn === selectedVehicle.vrn)?.vrn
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
                    {data.map((v) => (
                      <CommandItem
                        key={v.vrn}
                        value={v.vrn}
                        onSelect={onSelection}
                      >
                        {/* <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          value === v.vrn ? "opacity-100" : "opacity-0"
                        )}
                      /> */}
                        {v.vrn}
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
            disabled={!selectedVehicle}
            onClick={() => {
              (selectedVehicle && (mapRef.current as maplibregl.Map))?.flyTo({
                center: selectedVehicle?.location.current,
                zoom: 16,
              });
            }}
          >
            <div className="w-1 h-1 bg-red-600 rounded-full"></div>
            Live
          </Button>
          {/*  */}
          <Button
            variant="outline"
            disabled={!selectedVehicle}
            onClick={() => {
              (selectedVehicle && (mapRef.current as maplibregl.Map))?.flyTo({
                center: selectedVehicle?.location.lastKnownParking,
                zoom: 16,
              });
            }}
          >
            <ParkingSquare color="green" size={4} />
            Parking
          </Button>
          {/*  */}
          {/* <Button
            variant="outline"
            onClick={() => {
              window.location = `https://www.google.com/maps/dir/?api=1&origin=${selectedVehicle?.location.current[1]},${selectedVehicle?.location.current[0]}&destination=${selectedVehicle?.location.lastKnownParking[1]},${selectedVehicle?.location.lastKnownParking[0]}`;
            }}
          >
            ^
          </Button> */}
        </div>
        {/*  */}
        <GeolocateControl
          position="bottom-right"
        />
        {/*  */}
        <NavigationControl
          position="bottom-right"
        />
        {/*  */}
        {/* <div className="absolute left-0 right-0 z-10 flex justify-center w-full p-1 space-x-1">
          <div className="text-lg text-red-600">
            {msg}
          </div>
        </div> */}
        {/* Bottom Section */}
        <div className="absolute z-10 flex justify-center w-full p-1 space-x-1 bottom-12">
          {navigationLocation && (
            <Button
              variant="outline"
              disabled={!navigationLocation}
              className="w-2/3 text-white bg-blue-700"
              onClick={onNavigation}
            >
              <Navigation2 />
              Navigate
            </Button>
          )}
        </div>
        {/* Layers */}
        {/* Current Location */}
        {selectedVehicle && (
          <Source id="current-location" type="geojson" data={
            turf.helpers.featureCollection([turf.point(selectedVehicle.location.current, { lat: selectedVehicle.location.current[1], lon: selectedVehicle.location.current[0] })])
          }>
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
          //   latitude={selectedVehicle.location.current[1]}
          //   longitude={selectedVehicle.location.current[0]}
          //   color="blue"
          // >
          // </Marker>
        )}
        {/* Frequently Visited Locations */}
        {selectedVehicle && (
          <Source id="most-visited" type="geojson" data={
            turf.helpers.featureCollection(selectedVehicle.location.mostVisited.map((coord) => turf.point(coord, { lat: coord[1], lon: coord[0] })))
          }>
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
        {selectedVehicle && (
          <Source id="last-known-parking" type="geojson" data={
            turf.helpers.featureCollection([turf.circle(turf.point(selectedVehicle.location.lastKnownParking, { lat: selectedVehicle.location.lastKnownParking[1], lon: selectedVehicle.location.lastKnownParking[0] }), 0.1)])
          }>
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
      </Map>
    </main>
  );
}

export default App;
