import {
  jobPortalLogoTypeFromChannel,
  type JobDetailStatsPublicationRow,
} from '@teamio/starter/components'
import { portalLabel } from './portals'
import type { Job } from './types'

/** One row per vystavení (ad × portal) of a nábor, for JobDetailStatsModalV2. */
export function toJobDetailStatsPlaces(job: Job): JobDetailStatsPublicationRow[] {
  return job.ads.flatMap((ad) =>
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
}
