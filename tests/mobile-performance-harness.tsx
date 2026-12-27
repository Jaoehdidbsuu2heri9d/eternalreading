import { AppUpdate } from "../src/components/AppUpdate";
import { createRoot } from "react-dom/client";
import { ReaderImage } from "../src/components/ReaderImage";
import { PerformanceProvider, usePerformance } from "../src/components/PerformanceProvider";
import { PerformanceSettings } from "../src/components/PerformanceSettings";
import "../src/styles.css";
const image = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="640"><rect width="320" height="640" fill="#634ab0"/></svg>');
const pages = Array.from({ length: 40 }, (_, i) => ({ id: "page-" + i, page_number: i + 1, image_url: image }));
const refresh = async () => image;
function Harness() {
  const { mode, ready, device } = usePerformance();
  return <main className="mx-auto max-w-sm"><PerformanceSettings /><div data-testid="reader">{pages.map((page) => <ReaderImage key={page.id} page={page} eager={false} compactMemory={!ready || mode !== "full" || device.mobile} refreshPage={refresh} />)}</div></main>;
}
createRoot(document.getElementById("root")!).render(<PerformanceProvider><Harness />{new URLSearchParams(location.search).has("update") && <AppUpdate version="v1" />}</PerformanceProvider>);
