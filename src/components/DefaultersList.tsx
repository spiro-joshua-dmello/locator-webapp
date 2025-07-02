import { useEffect, useMemo, useState } from "react";
import { fetch as fetchNative } from "@tauri-apps/plugin-http";
import { Defaulter, SelectedAsset } from "@/types";
import {
  FlagBenin,
  FlagTogo,
  FlagKenya,
  FlagRwanda,
  FlagUganda,
  FlagNigeria,
} from "@/icons";
import LogoSpiroMaps from "/assets/spiro-green.png";
import type { ReactNode } from "react";

// @ts-expect-error
const fetch = !!window.__TAURI_INTERNALS__ ? fetchNative : window.fetch;

export default function DefaultersList({
  selectAsset,
}: {
  selectAsset: (a: SelectedAsset) => void;
}) {
  const [msg, setMsg] = useState<{
    text: string;
    type: "info" | "error";
  } | null>(null);

  const [loading, setLoading] = useState(false);

  const [country, setCountry] = useState("KE");

  const [searchText, setSearchText] = useState("");

  const [defaulters, setDefaulters] = useState<Defaulter[]>([]);

  const filteredDefaulters = useMemo(
    () =>
      defaulters.filter((d) =>
        d.vrn.toLocaleLowerCase().startsWith(searchText.toLocaleLowerCase())
      ),
    [defaulters, searchText]
  );

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        setDefaulters([]);
        // if (defaulters.length > 0) return; // NOTE: Prevent fetch
        const res = await fetch(
          `${import.meta.env.VITE_BACKEND_ENDPOINT}/defaulters?key=${
            import.meta.env.VITE_SECRET_KEY
          }&country=${country}`
        );
        const { data } = await res.json();
        setDefaulters(data);
        setMsg(
          data.length > 0 ? null : { type: "info", text: "No data found!" }
        );
      } catch (error) {
        const message =
          (error as Error).message || "Failed to fetch defaulters list";
        setMsg({ type: "error", text: message + " | Try again later!" });
        console.error(error);
      }
      setLoading(false);
    })();
  }, [country]);

  async function findAsset() {
    try {
      const res = await fetch(
        `${
          import.meta.env.VITE_BACKEND_ENDPOINT
        }/assets/vehicle/${searchText}?key=${import.meta.env.VITE_SECRET_KEY}`
      );
      if (!(res.status === 200)) throw new Error("Failed to get vehicle!");
      selectAsset({ id: searchText, type: "vehicle" });
      setSearchText("");
      return;
    } catch (error) {}
    try {
      const res = await fetch(
        `${
          import.meta.env.VITE_BACKEND_ENDPOINT
        }/assets/battery/${searchText}?key=${import.meta.env.VITE_SECRET_KEY}`
      );
      if (!(res.status === 200)) throw new Error("Failed to get battery!");
      selectAsset({ id: searchText, type: "battery" });
      setSearchText("");
      return;
    } catch (error) {}
    //
  }

  const CountrySelection = ({
    selected,
    onSelect,
  }: {
    selected: string;
    onSelect: (c: string) => void;
  }) => {
    const regions: Record<
      string,
      { flag: ReactNode; name: string; center: [number, number]; zoom: number }
    > = {
      BJ: {
        flag: <FlagBenin className="w-4 h-4" />,
        name: "Benin",
        center: [2.3638, 6.5103],
        zoom: 9,
      },
      TG: {
        flag: <FlagTogo className="w-4 h-4" />,
        name: "Togo",
        center: [1.214, 6.1889],
        zoom: 10,
      },
      KE: {
        flag: <FlagKenya className="w-4 h-4" />,
        name: "Kenya",
        center: [36.8303, -1.2977],
        zoom: 11,
      },
      RW: {
        flag: <FlagRwanda className="w-4 h-4" />,
        name: "Rwanda",
        center: [30.1004, -1.9633],
        zoom: 10,
      },
      UG: {
        flag: <FlagUganda className="w-4 h-4" />,
        name: "Uganda",
        center: [32.6005, 0.3204],
        zoom: 10,
      },
      NG: {
        flag: <FlagNigeria className="w-4 h-4" />,
        name: "Nigeria",
        center: [3.4014, 6.5464],
        zoom: 9,
      },
    };

    return (
      <select
        className="bg-white"
        onChange={(e) => onSelect(e.target.value)}
        value={selected}
      >
        {Object.entries(regions).map(([code, { name }]) => (
          <option
            key={`selection-regions-${code}`}
            value={code}
            className="text-xl cursor-pointer"
            title={name}
          >
            {name.toUpperCase()}
            {/* <div className="flex items-center justify-center space-x-1 text-sm">
              {flag}
              <span className="font-mono">{name}</span>
            </div> */}
          </option>
        ))}
      </select>
    );
  };

  return (
    <div className="flex flex-col w-screen h-screen bg-black">
      <div className="flex items-center justify-between mx-4 mt-4">
        <div className="px-2.5 pt-2 pb-1.5">
          <img src={LogoSpiroMaps} alt="Spiro Logo" className="h-5" />
        </div>
        {/*  */}
        <CountrySelection selected={country} onSelect={setCountry} />
      </div>
      <div className="mx-4 mt-4">
        <div className="flex items-center w-full p-2 bg-white border border-gray-300 rounded-sm">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4 mr-2 stroke-gray-400"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            className="w-full text-sm placeholder-gray-400 focus:outline-0"
            type="text"
            placeholder="Search by VRN (Vehicle Number) or BMS Identifier"
            onChange={(e) => setSearchText(e.target.value.toUpperCase())}
            value={searchText}
            disabled={loading}
          />
        </div>
      </div>
      <div className="mt-4 border-b border-gray-300"></div>
      {/*  */}
      {filteredDefaulters.length === 0 && searchText ? (
        <div className="p-4 bg-gray-200">
          <div className="flex items-start p-2 space-x-1 border border-yellow-500 rounded-sm bg-yellow-50">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="mt-0.5 h-4 w-4 stroke-yellow-600"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"
              />
            </svg>
            <div className="space-y-1.5">
              <div className="text-sm text-yellow-600">
                Vehicle/Battery ID "{searchText}" not found in current list.
              </div>
              <button
                className="px-3 py-1 text-xs text-white bg-blue-600 cursor-pointer rounded-xs"
                onClick={findAsset}
              >
                TRACK
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {/*  */}
      <div className="relative flex-grow p-2 overflow-x-hidden overflow-y-scroll bg-gray-200 no-scrollbar">
        {/* Loader */}
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-gray-200 bg-opacity-90">
            <div role="status">
              <svg
                aria-hidden="true"
                className="inline w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-gray-600 dark:fill-gray-300"
                viewBox="0 0 100 101"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                  fill="currentColor"
                />
                <path
                  d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                  fill="currentFill"
                />
              </svg>
              {/* <span className="sr-only">Loading...</span> */}
            </div>
          </div>
        ) : null}
        {/* Defaulters List */}
        {!msg ? (
          <ul className="flex flex-col space-y-2">
            {filteredDefaulters.map((v) => (
              <li key={`vrn-${v.vrn}`} className="bg-white rounded-sm">
                <div
                  className="flex flex-col p-2 space-y-2 cursor-pointer"
                  onClick={() => selectAsset({ type: "vehicle", id: v.vrn })}
                >
                  <div className="flex">
                    <div className="flex-grow">
                      <h2 className="text-sm">{v.driverName}</h2>
                      <p className="text-xs text-gray-500">
                        {v.driverPhoneNumber}
                      </p>
                    </div>
                    <div>
                      <span className="inline-flex rounded-sm bg-gray-700 px-2 py-1 text-xs leading-1.5 font-medium text-white">
                        {v.vcuId}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <div className="rounded-sm">
                      <h5 className="text-xs text-gray-500">
                        Registration Number
                      </h5>
                      <p className="text-sm">{v.vrn}</p>
                    </div>
                    <div className="rounded-sm">
                      <h5 className="text-xs text-gray-500">Default Days</h5>
                      <p className="text-sm">{v.defaultDays} days</p>
                    </div>
                    <div className="rounded-sm">
                      <h5 className="text-xs text-gray-500">Bill Day</h5>
                      <p className="text-sm">{v.billDay}</p>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        {/* Error/Message */}
        {msg && !loading ? (
          <div className="absolute inset-0 flex items-center justify-center px-4">
            <div
              className={`flex justify-center items-center space-x-1 text-sm px-3 py-1.5 rounded border ${
                msg.type === "error"
                  ? "bg-red-50 text-red-500 border-red-300"
                  : "bg-gray-50 text-gray-700 border-gray-300"
              }`}
              role={msg.type === "error" ? "alert" : "status"}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className={`w-4 h-4 ${
                  msg.type === "error" ? "text-red-500" : "text-gray-700"
                }`}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"
                />
              </svg>
              <span>
                {(msg.type === "error" ? "ERR:" : "INFO:") + " " + msg.text}
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
