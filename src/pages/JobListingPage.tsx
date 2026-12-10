import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Divider,
  EmptyJobSearch,
  JobBulkAction,
  JobCardV40,
  JobDetailStatsModalV2,
  JobModalBoost,
  JobModalProlong,
  JobModalTop,
  JobModalUnpublish,
  JobPageHeaderV2,
  JobPreviewModal,
  JobsFilterV2,
  SampleJobPreviewAdvertisement,
  PageTemplate,
  Tabs,
  TabsContent,
  Typography,
  jobDetailStatsFixtureForPeriod,
  type JobDetailStatsPeriod,
  type JobDetailStatsPublicationRow,
  type JobsFilterValue,
  type LeftMenuItemData,
} from '@teamio/starter/components'
import {
  DEFAULT_JOB_SORT,
  EMPTY_JOBS_FILTER,
  candidateListPath,
  JOB_SORT_OPTIONS,
  filterOptionsFromJobs,
  hasJobFacetFilters,
  hasJobSearchOrFilter,
  jobMatchesFilter,
  jobs,
  jobsForTab,
  partitionUnpublishedByEndedAge,
  shouldGroupUnpublishedByEndedAge,
  sortJobs,
  toJobCard,
  toJobDetailStatsPlaces,
  toJobPreviewPublications,
  toModalAdvertisementSections,
  toModalPlacesForAction,
  type Job,
  type JobAdAction,
  type JobListingTab,
  type JobSortKey,
} from '../data'

const leftMenuItems: LeftMenuItemData[] = [
  { id: 'prehled', label: 'Přehled', icon: 'home', href: '#prehled' },
  { id: 'nabory', label: 'Nábory', icon: 'file-text', href: '#nabory' },
  { id: 'uchazeci', label: 'Uchazeči', icon: 'user', href: '#uchazeci' },
  { id: 'reporty', label: 'Reporty', icon: 'bar-chart', href: '#reporty' },
]

const TABS: Array<{ value: JobListingTab; label: string; info?: string }> = [
  {
    value: 'open',
    label: 'Otevřený',
    info: 'Otevřený nábor, který má alespoň jeden inzerát',
  },
  {
    value: 'published',
    label: 'Zveřejněný',
    info: 'Otevřený nábor, na kterém běží vystavená inzerce',
  },
  {
    value: 'unpublished',
    label: 'Nezveřejněný',
    info: 'Otevřený nábor s ukončenou nebo vypršelou inzercí',
  },
  { value: 'draft', label: 'Rozpracovaný' },
  { value: 'archived', label: 'Archivní' },
]

const filterOptions = filterOptionsFromJobs(jobs)
const sortOptions = JOB_SORT_OPTIONS.map((option) => ({
  value: option.key,
  label: option.label,
  description: option.description,
}))

const noop = () => undefined

const jobCardNoops = {
  onEditJob: noop,
  onDuplicateJob: noop,
  onInviteColleagues: noop,
  onTransferJob: noop,
  onArchiveJob: noop,
  onEditAdvertisement: noop,
  onCreateAdvertisement: noop,
}

type JobModalState = {
  job: Job
  action: JobAdAction
  advertisementIds: string[]
}

type DetailStatsModalState = {
  job: Job
  period: JobDetailStatsPeriod
}

type PreviewModalState = {
  job: Job
}

function jobPublishedAt(job: Job): string {
  const dates = job.ads.flatMap((ad) => ad.placements.map((placement) => placement.publishedFrom))
  if (dates.length === 0) {
    return job.createdAt
  }

  return dates.reduce((earliest, date) => (date < earliest ? date : earliest))
}

function jobsOnTab(tab: JobListingTab, filter: JobsFilterValue) {
  return jobsForTab(jobs, tab).filter((job) => jobMatchesFilter(job, filter))
}

function openAdAction(job: Job, action: JobAdAction): JobModalState | null {
  if (job.ads.length === 0) {
    return null
  }

  return {
    job,
    action,
    advertisementIds: job.ads.map((ad) => ad.id),
  }
}

function JobCardList({
  tab,
  filter,
  sort,
  bulkActive,
  selectedIds,
  onBulkSelectChange,
  onAdAction,
  onAdvertisementDetail,
  onAdvertisementPreview,
  onResetFilters,
}: {
  tab: JobListingTab
  filter: JobsFilterValue
  sort: JobSortKey
  bulkActive: boolean
  selectedIds: string[]
  onBulkSelectChange: (jobId: string, selected: boolean) => void
  onAdAction: (job: Job, action: JobAdAction) => void
  onAdvertisementDetail: (job: Job) => void
  onAdvertisementPreview: (job: Job) => void
  onResetFilters: () => void
}) {
  const navigate = useNavigate()
  const items = sortJobs(jobsOnTab(tab, filter), sort)

  if (items.length === 0) {
    if (hasJobSearchOrFilter(filter)) {
      return (
        <EmptyJobSearch
          query={filter.query.trim()}
          hasFilters={hasJobFacetFilters(filter)}
          onResetFilters={onResetFilters}
        />
      )
    }

    return (
      <Typography variant="body" className="tm-text-secondary-default">
        Žádné nábory v tomto filtru.
      </Typography>
    )
  }

  function renderCard(job: Job) {
    return (
      <JobCardV40
        key={job.id}
        {...toJobCard(job)}
        {...jobCardNoops}
        isBulkAction={bulkActive}
        isSelected={selectedIds.includes(job.id)}
        onBulkSelectChange={(selected) => onBulkSelectChange(job.id, selected)}
        onCandidatesClick={(stat) => navigate(candidateListPath(job.id, stat))}
        onViewStatisticsClick={() => onAdvertisementDetail(job)}
        onAdvertisementDetailClick={() => onAdvertisementDetail(job)}
        onAdvertisementPreviewClick={() => onAdvertisementPreview(job)}
        {...(job.ads.length > 0
          ? {
              onExtendAndRepublish: () => onAdAction(job, 'prolong'),
              onEndPublication: () => onAdAction(job, 'unpublish'),
              onHighlightAdvertisement: () => onAdAction(job, 'boost'),
              onTopAdvertisement: () => onAdAction(job, 'top'),
            }
          : {})}
      />
    )
  }

  if (shouldGroupUnpublishedByEndedAge(tab, sort)) {
    const { recent, older } = partitionUnpublishedByEndedAge(items)

    return (
      <div className="tm-flex tm-flex-col tm-gap-6">
        {recent.length > 0 ? (
          <section className="tm-flex tm-flex-col tm-gap-4">
            <Typography as="h2" variant="h4">
              Nedávno ukončené
            </Typography>
            {recent.map(renderCard)}
          </section>
        ) : null}
        {older.length > 0 ? (
          <section className="tm-flex tm-flex-col tm-gap-4">
            <Typography as="h2" variant="h4">
              Starší než 30 dnů
            </Typography>
            {older.map(renderCard)}
          </section>
        ) : null}
      </div>
    )
  }

  return <div className="tm-flex tm-flex-col tm-gap-4">{items.map(renderCard)}</div>
}

function JobListingAdModals({
  modal,
  onClose,
}: {
  modal: JobModalState | null
  onClose: () => void
}) {
  const selectedAds =
    modal?.advertisementIds.flatMap((advertisementId) => {
      const ad = modal.job.ads.find((item) => item.id === advertisementId)
      return ad ? [ad] : []
    }) ?? []
  const advertisementSections =
    modal && selectedAds.length > 1
      ? toModalAdvertisementSections(modal.job, selectedAds, modal.action)
      : undefined
  const places = modal
    ? selectedAds.flatMap((ad) => toModalPlacesForAction(ad, modal.action))
    : []
  const placesKey = `${modal?.action ?? ''}-${modal?.advertisementIds?.join(',') ?? ''}`

  return (
    <>
      <JobModalUnpublish
        key={`unpublish-${placesKey}`}
        open={modal?.action === 'unpublish'}
        places={places}
        advertisementSections={advertisementSections}
        onOpenChange={(open) => {
          if (!open) {
            onClose()
          }
        }}
        onConfirm={onClose}
      />
      <JobModalProlong
        key={`prolong-${placesKey}`}
        open={modal?.action === 'prolong'}
        places={places}
        advertisementSections={advertisementSections}
        onOpenChange={(open) => {
          if (!open) {
            onClose()
          }
        }}
        onConfirm={onClose}
      />
      <JobModalBoost
        key={`boost-${placesKey}`}
        open={modal?.action === 'boost'}
        onOpenChange={(open) => {
          if (!open) {
            onClose()
          }
        }}
        onConfirm={onClose}
      />
      <JobModalTop
        key={`top-${placesKey}`}
        open={modal?.action === 'top'}
        onOpenChange={(open) => {
          if (!open) {
            onClose()
          }
        }}
        onConfirm={onClose}
      />
    </>
  )
}

function JobListingDetailStatsModal({
  modal,
  onClose,
  onPeriodChange,
  onPlaceAction,
}: {
  modal: DetailStatsModalState | null
  onClose: () => void
  onPeriodChange: (period: JobDetailStatsPeriod) => void
  onPlaceAction: (job: Job, action: JobAdAction, advertisementId?: string) => void
}) {
  const fixture = modal
    ? jobDetailStatsFixtureForPeriod(modal.period, jobPublishedAt(modal.job))
    : { series: [], summary: undefined }
  const summary = fixture.summary
    ? { ...fixture.summary, places: modal ? toJobDetailStatsPlaces(modal.job) : [] }
    : undefined

  function handlePlaceAction(action: JobAdAction) {
    return (place: JobDetailStatsPublicationRow) => {
      if (modal) {
        onPlaceAction(modal.job, action, place.advertisementId)
      }
    }
  }

  return (
    <JobDetailStatsModalV2
      jobId={modal?.job.id ?? ''}
      jobTitle={modal?.job.title}
      open={modal !== null}
      period={modal?.period ?? 'sincePublication'}
      status="ready"
      series={fixture.series}
      summary={summary}
      onPeriodChange={onPeriodChange}
      onRepublish={handlePlaceAction('prolong')}
      onExtend={handlePlaceAction('prolong')}
      onHighlight={handlePlaceAction('boost')}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    />
  )
}

function JobListingPreviewModal({
  modal,
  onClose,
}: {
  modal: PreviewModalState | null
  onClose: () => void
}) {
  const publications = modal ? toJobPreviewPublications(modal.job) : []
  const jobTitle = modal?.job.title ?? ''

  return (
    <JobPreviewModal
      open={modal !== null}
      jobTitle={jobTitle}
      publications={publications}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      renderPreview={(publication) => (
        <SampleJobPreviewAdvertisement portalName={publication.name} />
      )}
    />
  )
}

export function JobListingPage() {
  const [filter, setFilter] = useState<JobsFilterValue>(EMPTY_JOBS_FILTER)
  const [sort, setSort] = useState<JobSortKey>(DEFAULT_JOB_SORT)
  const [tab, setTab] = useState<JobListingTab>('published')
  const [modal, setModal] = useState<JobModalState | null>(null)
  const [detailStats, setDetailStats] = useState<DetailStatsModalState | null>(null)
  const [preview, setPreview] = useState<PreviewModalState | null>(null)
  const [bulkActive, setBulkActive] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const visibleJobs = jobsOnTab(tab, filter)
  const visibleIds = visibleJobs.map((job) => job.id)
  const visibleCount = visibleJobs.length
  const visibleSelectedIds = selectedIds.filter((id) => visibleIds.includes(id))

  function exitBulkMode() {
    setBulkActive(false)
    setSelectedIds([])
  }

  function handleBulkSelectChange(jobId: string, selected: boolean) {
    setSelectedIds((current) => {
      if (selected) {
        return current.includes(jobId) ? current : [...current, jobId]
      }
      return current.filter((id) => id !== jobId)
    })
  }

  function handleSelectAll(checked: boolean) {
    setSelectedIds((current) => {
      const others = current.filter((id) => !visibleIds.includes(id))
      return checked ? [...others, ...visibleIds] : others
    })
  }

  function handleAdAction(job: Job, action: JobAdAction) {
    setModal(openAdAction(job, action))
  }

  function handlePlaceAction(job: Job, action: JobAdAction, advertisementId?: string) {
    setDetailStats(null)
    setModal(
      advertisementId
        ? { job, action, advertisementIds: [advertisementId] }
        : openAdAction(job, action),
    )
  }

  function openDetailStats(job: Job) {
    setDetailStats({ job, period: 'sincePublication' })
  }

  function openPreview(job: Job) {
    setPreview({ job })
  }

  function closeModal() {
    setModal(null)
  }

  return (
    <>
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as JobListingTab)}
        className="tm-contents"
      >
        <PageTemplate
          leftMenu={{
            items: leftMenuItems,
            activeItemId: 'nabory',
          }}
          headerTop={{
            user: {
              name: 'Jan Fuxa',
              company: 'LMCTEST_Teamio s.r.o.',
            },
          }}
          pageHeader={
            <JobPageHeaderV2
              jobCount={visibleCount}
              tabCounts={{
                open: jobsOnTab('open', filter).length,
                published: jobsOnTab('published', filter).length,
                unpublished: jobsOnTab('unpublished', filter).length,
                draft: jobsOnTab('draft', filter).length,
                archived: jobsOnTab('archived', filter).length,
              }}
            />
          }
        >
          <div className="tm--mx-6 tm--mt-6 tm-px-6">
            <div className="tm-mx-auto tm-flex tm-w-full tm-max-w-[1300px] tm-flex-col">
              <div className="tm-flex tm-flex-wrap tm-items-center tm-gap-4 tm-pt-8">
                <JobsFilterV2
                  className="tm-min-w-0 tm-flex-1 !tm-pt-0"
                  value={filter}
                  onChange={setFilter}
                  recruiters={filterOptions.recruiters}
                  managers={filterOptions.managers}
                  departments={filterOptions.departments}
                  sortValue={sort}
                  sortOptions={sortOptions}
                  onSortChange={(next) => setSort(next as JobSortKey)}
                />
                <Divider
                  aria-orientation="vertical"
                  className="tm-h-6 tm-w-0 tm-shrink-0 tm-self-center tm-border-t-0 tm-border-l"
                />
                <Button
                  variant="tertiary"
                  size="medium"
                  className={
                    bulkActive
                      ? 'tm-shrink-0 tm-text-sm !tm-bg-teamio-dark/10'
                      : 'tm-shrink-0 tm-text-sm'
                  }
                  aria-pressed={bulkActive}
                  data-testid="job-listing-select-jobs"
                  onClick={() => {
                    if (bulkActive) {
                      exitBulkMode()
                      return
                    }
                    setBulkActive(true)
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                    className="tm-size-4 tm-shrink-0"
                  >
                    <path
                      d="M21 10.5V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H17.5"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      stroke="currentColor"
                    />
                    <path
                      d="M9 11L12 14L22 4"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      stroke="currentColor"
                    />
                  </svg>
                  Vybrat nábory
                </Button>
              </div>
              {bulkActive ? (
                <JobBulkAction
                  className="tm-sticky tm-top-0 tm-z-20 tm-mt-4"
                  selectedCount={visibleSelectedIds.length}
                  totalCount={visibleCount}
                  onSelectAllChange={handleSelectAll}
                  onArchive={exitBulkMode}
                  onTransfer={exitBulkMode}
                  onTurnOff={exitBulkMode}
                />
              ) : null}
              <div className="tm-flex tm-flex-col tm-gap-4 tm-pt-6">
                {TABS.map((item) => (
                  <TabsContent key={item.value} value={item.value} className="tm-mt-0">
                    <JobCardList
                      tab={item.value}
                      filter={filter}
                      sort={sort}
                      bulkActive={bulkActive}
                      selectedIds={selectedIds}
                      onBulkSelectChange={handleBulkSelectChange}
                      onAdAction={handleAdAction}
                      onAdvertisementDetail={openDetailStats}
                      onAdvertisementPreview={openPreview}
                      onResetFilters={() => setFilter(EMPTY_JOBS_FILTER)}
                    />
                  </TabsContent>
                ))}
              </div>
            </div>
          </div>
        </PageTemplate>
      </Tabs>
      <JobListingAdModals modal={modal} onClose={closeModal} />
      <JobListingDetailStatsModal
        modal={detailStats}
        onClose={() => setDetailStats(null)}
        onPeriodChange={(period) =>
          setDetailStats((current) => (current ? { ...current, period } : null))
        }
        onPlaceAction={handlePlaceAction}
      />
      <JobListingPreviewModal modal={preview} onClose={() => setPreview(null)} />
    </>
  )
}
