import type { ReactNode } from "react";
import brand from "../brand.json";
import "./style.css";

export const metadata = {
  title: brand.product,
  description: "Save your food preferences and simulated delivery address.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
