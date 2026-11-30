import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  EmptyJobSearch,
  JobBulkAction,
  JobCardV40,
  JobDetailStatsModalV2,
  JobModalChooseAds,
  JobModalProlong,
  JobModalTop,
  JobModalUnpublish,
  JobPageHeader,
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
  toModalAdvertisements,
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
  onHighlightAdvertisement: noop,
  onCreateAdvertisement: noop,
}

type JobModalStep = 'chooseAd' | 'places'

type JobModalState = {
  job: Job
  action: JobAdAction
  step: JobModalStep
  advertisementIds?: string[]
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

  if (job.ads.length === 1) {
    return { job, action, step: 'places', advertisementIds: [job.ads[0].id] }
  }

  return { job, action, step: 'chooseAd' }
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
  onDismissChooseAd,
  onSelectAd,
}: {
  modal: JobModalState | null
  onClose: () => void
  onDismissChooseAd: () => void
  onSelectAd: (advertisementIds: string[]) => void
}) {
  const selectedAds =
    modal?.advertisementIds?.flatMap((advertisementId) => {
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
      <JobModalChooseAds
        open={modal?.step === 'chooseAd'}
        advertisements={modal ? toModalAdvertisements(modal.job) : []}
        onOpenChange={(open) => {
          if (!open) {
            onDismissChooseAd()
          }
        }}
        onConfirm={onSelectAd}
      />
      <JobModalUnpublish
        key={`unpublish-${placesKey}`}
        open={modal?.step === 'places' && modal.action === 'unpublish'}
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
        open={modal?.step === 'places' && modal.action === 'prolong'}
        places={places}
        advertisementSections={advertisementSections}
        onOpenChange={(open) => {
          if (!open) {
            onClose()
          }
        }}
        onConfirm={onClose}
      />
      <JobModalTop
        key={`top-${placesKey}`}
        open={modal?.step === 'places' && modal.action === 'top'}
        places={places}
        advertisementSections={advertisementSections}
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
      onHighlight={handlePlaceAction('top')}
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
        ? { job, action, step: 'places', advertisementIds: [advertisementId] }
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

  function selectAdvertisement(advertisementIds: string[]) {
    setModal((current) =>
      current ? { ...current, step: 'places', advertisementIds } : null,
    )
  }

  function dismissChooseAd() {
    setModal((current) => (current?.step === 'chooseAd' ? null : current))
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
            <JobPageHeader
              jobCount={visibleCount}
              tabCounts={{
                open: jobsOnTab('open', filter).length,
                published: jobsOnTab('published', filter).length,
                unpublished: jobsOnTab('unpublished', filter).length,
                draft: jobsOnTab('draft', filter).length,
                archived: jobsOnTab('archived', filter).length,
              }}
              bulkActionsActive={bulkActive}
              onBulkActionsToggle={() => {
                if (bulkActive) {
                  exitBulkMode()
                  return
                }
                setBulkActive(true)
              }}
            />
          }
        >
          <div className="tm--mx-6 tm--mt-6 tm-px-6">
            <div className="tm-mx-auto tm-w-full tm-max-w-[1300px]">
              <JobsFilterV2
                value={filter}
                onChange={setFilter}
                recruiters={filterOptions.recruiters}
                managers={filterOptions.managers}
                departments={filterOptions.departments}
                sortValue={sort}
                sortOptions={sortOptions}
                onSortChange={(next) => setSort(next as JobSortKey)}
              />
            </div>
          </div>
          <div className="tm-mx-auto tm-flex tm-w-full tm-max-w-[1300px] tm-flex-col tm-gap-4 tm-pt-6">
            {bulkActive ? (
              <JobBulkAction
                selectedCount={visibleSelectedIds.length}
                totalCount={visibleCount}
                onSelectAllChange={handleSelectAll}
                onArchive={exitBulkMode}
                onTransfer={exitBulkMode}
                onTurnOff={exitBulkMode}
              />
            ) : null}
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
        </PageTemplate>
      </Tabs>
      <JobListingAdModals
        modal={modal}
        onClose={closeModal}
        onDismissChooseAd={dismissChooseAd}
        onSelectAd={selectAdvertisement}
      />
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
