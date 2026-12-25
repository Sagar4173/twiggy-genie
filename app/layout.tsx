import type { ReactNode } from "react";
import brand from "../brand.json";
import "./style.css";

export const metadata = {
  title: brand.product,
  description: `Find meals that fit your preferences, compare options and review a simulated order with ${brand.assistant}.`,
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
