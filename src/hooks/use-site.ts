"use client";

import { useSyncExternalStore } from "react";
import { site, type SiteState } from "@/lib/site";

export function useSite(): SiteState {
  return useSyncExternalStore(site.subscribe, site.get, site.getServer);
}
