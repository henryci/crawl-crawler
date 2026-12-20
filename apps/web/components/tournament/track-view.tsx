"use client";

import { useEffect } from "react";
import { trackEvent, type TrackingEventName, type TrackingParams } from "@/lib/tracking";

interface TrackViewProps {
  event: TrackingEventName;
  /** Low-cardinality values only: never a player name, clan name or slug. */
  params?: TrackingParams;
}

/**
 * Fires one GA event when a server-rendered tournament page mounts. These
 * pages are reached by a choice (a search pick or a link), so the view
 * itself is the success event.
 */
export function TrackView({ event, params }: TrackViewProps) {
  const key = JSON.stringify(params ?? {});
  useEffect(() => {
    trackEvent(event, JSON.parse(key) as TrackingParams);
  }, [event, key]);
  return null;
}
