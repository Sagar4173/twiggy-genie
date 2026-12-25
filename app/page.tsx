import { cookies } from "next/headers";
import brand from "../brand.json";
import Account from "./account";

export default async function Home() {
  const hasCookie = (await cookies()).has("twiggy_session");
  return <Account hasCookie={hasCookie} wordmark={
      <div className="wordmark">
        <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
          <rect width="40" height="40" rx="13" fill="currentColor"/>
          <path d="M8 20Q20 18 21 6Q23 18 33 20Q22 22 20 34Q18 23 8 20Z" fill="#fff7df"/>
          <path d="M8 12h7m-3.5-3.5v7" stroke="#fff7df" strokeWidth="2" strokeLinecap="round"/>
        </svg>
        {brand.product}
      </div>
  } />;
}
