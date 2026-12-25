"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon, CalendarBlankIcon, MapPinIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

export interface RidePreviewProps {
  rideId: string;
  title: string;
  startLocation: string;
  endLocation?: string;
  scheduledAt: string;
}

function formatWhen(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** A ride the agent created this turn (from the stream's `done.rides`), linking to its page. */
export const RidePreviewCard: React.FC<RidePreviewProps> = ({
  rideId,
  title,
  startLocation,
  endLocation,
  scheduledAt,
}) => {
  const when = formatWhen(scheduledAt);
  return (
    <div
      role="group"
      aria-label={`Ride created: ${title}`}
      className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4"
    >
      <div className="flex flex-col gap-1">
        <p className="type-eyebrow">Ride created</p>
        <h4 className="type-title text-text-primary">{title}</h4>
      </div>
      <dl className="flex flex-col gap-1.5 type-body-dense text-text-secondary">
        <div className="flex items-start gap-2">
          <dt>
            <MapPinIcon size={16} aria-hidden className="mt-0.5 text-text-muted" />
            <span className="sr-only">Route</span>
          </dt>
          <dd>
            {startLocation}
            {endLocation ? ` → ${endLocation}` : ""}
          </dd>
        </div>
        {when && (
          <div className="flex items-start gap-2">
            <dt>
              <CalendarBlankIcon size={16} aria-hidden className="mt-0.5 text-text-muted" />
              <span className="sr-only">Starts</span>
            </dt>
            <dd className="tabular-nums">{when}</dd>
          </div>
        )}
      </dl>
      <Button asChild size="sm" variant="secondary" className="self-start">
        <Link href={`/rides/${encodeURIComponent(rideId)}`}>
          View ride
          <ArrowRightIcon aria-hidden />
        </Link>
      </Button>
    </div>
  );
};
