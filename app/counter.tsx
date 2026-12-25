import brand from "../brand.json";
import Bowl from "./bowl";

const paths = {
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6",
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  settings: "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  close: "m6 6 12 12M18 6 6 18",
  send: "M12 20V4m-7 7 7-7 7 7",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2",
  bag: "M5 8h14l2 13H3L5 8Zm3 2V7a4 4 0 1 1 8 0v3",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-10-1v6m0-10v.4",
  rupee: "M5 4h14M5 9h14M6 4h3a5 5 0 0 1 0 10H6l9 7",
  leaf: "M4 18C-1 5 14 8 20 3c1 15-5 19-16 15Zm-1 3 12-10",
  note: "M5 3h14v18l-3-2-4 2-4-2-3 2V3Zm4 5h6m-6 4h6",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg className="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export function Opening() {
  const words = brand.opening.split(" ");
  return <div className="opening">
    <h1>{words.slice(0, -1).join(" ")} <em>{words.at(-1)}</em></h1>
    <Bowl />
  </div>;
}
