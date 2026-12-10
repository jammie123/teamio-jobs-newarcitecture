import {
  jobPortalLogoTypeFromChannel,
  withJobDetailStatsResponseRates,
  type JobDetailStatsPublicationRow,
} from '@teamio/starter/components'
import { portalLabel } from './portals'
import type { Job } from './types'

/** One row per vystavení (ad × portal) of a nábor, for JobDetailStatsModalV3. */
export function toJobDetailStatsPlaces(job: Job): JobDetailStatsPublicationRow[] {
  const rows: JobDetailStatsPublicationRow[] = job.ads.flatMap((ad) =>
    ad.placements
      .filter((placement) => !placement.channelDisabled)
      .map((placement) => {
        const name = portalLabel(placement.portal)
        return {
          id: `${ad.id}-${placement.portal}`,
          placeName: name,
          logoType: jobPortalLogoTypeFromChannel(name),
          advertisementId: ad.id,
          advertisementTitle: ad.title,
          startDate: placement.publishedFrom,
          endDate: placement.publishedTo,
          views: placement.stats.views,
          reactions: placement.stats.applications,
        }
      }),
  )
  return withJobDetailStatsResponseRates(rows)
}
