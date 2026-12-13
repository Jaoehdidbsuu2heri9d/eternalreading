import { createContext, useContext } from "react";
import type { PremiumSkin, PremiumTheme } from "@/lib/premium/presentation";

// Kept independent of data fetching so Fagulha previews remain lightweight.
export const PremiumAppearanceContext = createContext<{ theme: PremiumTheme | null; skin: PremiumSkin | null }>({ theme: null, skin: null });
export const usePremiumAppearance = () => useContext(PremiumAppearanceContext);
