'use client'

import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/**
 * The backend canonicalises these (src/lib/utils/rideEnums.ts): experience is Beginner /
 * Intermediate / Expert ("Advanced" is stored as Expert), pace is Leisurely / Moderate / Fast.
 * Offering only the canonical values keeps what riders pick equal to what is stored.
 */
export const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Expert'] as const
export const PACES = ['Leisurely', 'Moderate', 'Fast'] as const

export function LevelPaceFields({
  level,
  pace,
  onLevelChange,
  onPaceChange,
}: {
  level: string
  pace: string
  onLevelChange: (value: string) => void
  onPaceChange: (value: string) => void
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="ride-level">
          Experience <span className="font-sans font-normal text-text-muted">(optional)</span>
        </Label>
        <Select value={level || undefined} onValueChange={onLevelChange}>
          <SelectTrigger id="ride-level" className="w-full">
            <SelectValue placeholder="Any level" />
          </SelectTrigger>
          <SelectContent>
            {EXPERIENCE_LEVELS.map((l) => (
              <SelectItem key={l} value={l}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-[7px]">
        <Label htmlFor="ride-pace">
          Pace <span className="font-sans font-normal text-text-muted">(optional)</span>
        </Label>
        <Select value={pace || undefined} onValueChange={onPaceChange}>
          <SelectTrigger id="ride-pace" className="w-full">
            <SelectValue placeholder="Any pace" />
          </SelectTrigger>
          <SelectContent>
            {PACES.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
