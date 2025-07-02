import { useEffect, useState } from "react";
import { useDebounce } from "use-debounce";
import DefaultersList from "@/components/DefaultersList";
import MapView from "@/components/MapViewModern";
import LogoSpiroMaps from "/assets/spiro-green.png";
//
import { SelectedAsset } from "@/types";

export default function AppView() {
  const [securityCode, setSecurityCode] = useState("");
  const [securityCodeDebounced] = useDebounce(securityCode, 1000);
  const [codeVerified, setCodeVerified] = useState(false);

  const [selectedAsset, setSelectedAsset] = useState<SelectedAsset | null>(
    null
  );

  useEffect(() => {
    (async () => {
      try {
        const { status } = await fetch(
          `${
            import.meta.env.VITE_BACKEND_ENDPOINT
          }/code-verification/${securityCodeDebounced}?key=${
            import.meta.env.VITE_SECRET_KEY
          }`
        );
        if (status !== 200) throw new Error("Failed Verification!");
        setCodeVerified(true);
      } catch (error) {
        setCodeVerified(false);
      }
    })();
  }, [securityCodeDebounced]);

  if (!(securityCodeDebounced && codeVerified)) {
    return (
      <main className="flex flex-col items-center justify-center w-screen h-screen bg-black">
        <img src={LogoSpiroMaps} alt="Spiro Logo" className="h-12" />
        <form className="inline-flex mt-5 space-x-1 text-sm font-medium text-gray-200">
          <input
            type="text"
            placeholder="Security Code"
            className="py-3 font-medium text-center placeholder-gray-400 bg-transparent border border-gray-500 rounded-sm max-w-32 focus:outline-0"
            maxLength={4}
            onChange={(e) => setSecurityCode(e.target.value.toUpperCase())}
            value={securityCode}
          />
        </form>
      </main>
    );
  }

  return (
    <main>
      {selectedAsset ? (
        <MapView asset={selectedAsset} goBack={() => setSelectedAsset(null)} />
      ) : (
        <DefaultersList selectAsset={(v) => setSelectedAsset(v)} />
      )}
    </main>
  );
}
