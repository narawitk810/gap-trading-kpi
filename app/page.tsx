'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { DEPARTMENTS } from '@/types/kpi'

function getTodayDate() {
  const now = new Date()
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}

function getCurrentTime() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

const QUARTER_MS = 90 * 24 * 60 * 60 * 1000

function isCodeVerifiedLocally(department: string): boolean {
  try {
    const raw = localStorage.getItem(`code_verified_${department}`)
    if (!raw) return false
    return Date.now() - Number(raw) < QUARTER_MS
  } catch { return false }
}

function saveCodeVerified(department: string) {
  try { localStorage.setItem(`code_verified_${department}`, String(Date.now())) } catch { /* */ }
}

const DRAFT_KEY = 'kpi_draft'
const DEPT_KEY = 'kpi_dept'
function saveDraft(data: FormData) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)) } catch { /* */ }
}
function loadDraft(): FormData | null {
  try { const raw = localStorage.getItem(DRAFT_KEY); return raw ? JSON.parse(raw) : null } catch { return null }
}
function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY) } catch { /* */ }
}

interface ExtraData {
  // Sales Admin
  liveHours: string
  salesAmount: string
  // Creative
  clipLinks: string[]
  // การตลาด — เดิม (backward compat)
  adsShopee: string
  adsLazada: string
  adsTiktok: string
  adsFacebook: string
  // แพค
  packCount: string
}

const defaultExtraData: ExtraData = {
  liveHours: '',
  salesAmount: '',
  clipLinks: [''],
  adsShopee: '',
  adsLazada: '',
  adsTiktok: '',
  adsFacebook: '',
  packCount: '',
}

interface FormData {
  department: string
  date: string
  time: string
  nickname: string
  channelName: string[]
  bestRoiChannel: string
  tasks: string[]
  obstacles: string
  extraData: ExtraData
}

type PageState = 'form' | 'confirm' | 'submitting' | 'success'

interface LiveStaffMember {
  id: string
  name: string
  rank_name: string
  rank_emoji: string
  rank_order: number
  department?: string
  is_head?: number
  badge_emoji?: string
}

function ConfirmRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <p className="text-sm font-medium text-[#374151]">{value}</p>
    </div>
  )
}

function InputField({
  label,
  required,
  error,
  children,
}: {
  label: string
  required?: boolean
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[#374151] mb-2">
        {label} {required && <span className="text-[#DC2626]">*</span>}
      </label>
      {children}
      {error && <p className="text-[#DC2626] text-xs mt-1">{error}</p>}
    </div>
  )
}

const inputClass =
  'w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]'

const CHANNEL_DEPTS = ['ไลฟ์สด', 'Sales Admin', 'การตลาด', 'Creative']
const CHANNEL_LIST = [
  'gap7cardbreak', 'pokedex', 'nanatoshop', 'jokercardshop',
  'ninjabearcardshop', 'rabbitcardshop', 'littleponycardshop', 'stadiumbreaks',
  'crazycardshop', 'catramencardshop', 'dekocardshop', 'phoenixcardshop',
  'pandacollectorshop', 'huskkycardshop', 'kingdomcardshop',
  'corgi card TCG', 'mojiko card TCG',
]
const LIVE_DEPTS = ['ไลฟ์สด', 'Sales Admin']
const ALL_RANKS = [
  { rank_order: 1, rank_name: 'Junior Live Sales', rank_emoji: '🥉' },
  { rank_order: 2, rank_name: 'Live Sales', rank_emoji: '🥈' },
  { rank_order: 3, rank_name: 'Senior Live Sales', rank_emoji: '🥇' },
  { rank_order: 4, rank_name: 'Expert Live Sales', rank_emoji: '🏅' },
  { rank_order: 5, rank_name: 'Master Live Sales', rank_emoji: '🏆' },
  { rank_order: 6, rank_name: 'Elite Live Sales', rank_emoji: '💠' },
  { rank_order: 7, rank_name: 'Legend Live Sales', rank_emoji: '💎' },
  { rank_order: 8, rank_name: 'Grandmaster Live Sales', rank_emoji: '👑' },
]
const CREATIVE_RANKS = [
  { rank_order: 1, rank_name: 'Junior Creative', rank_emoji: '🥉' },
  { rank_order: 2, rank_name: 'Creative', rank_emoji: '🥈' },
  { rank_order: 3, rank_name: 'Senior Creative', rank_emoji: '🥇' },
  { rank_order: 4, rank_name: 'Expert Creative', rank_emoji: '🏅' },
  { rank_order: 5, rank_name: 'Master Creative', rank_emoji: '🏆' },
  { rank_order: 6, rank_name: 'Elite Creative', rank_emoji: '💠' },
  { rank_order: 7, rank_name: 'Legend Creative', rank_emoji: '💎' },
  { rank_order: 8, rank_name: 'Grandmaster Creative', rank_emoji: '👑' },
]
const MARKETING_RANKS = [
  { rank_order: 1, rank_name: 'Junior Marketing', rank_emoji: '🥉' },
  { rank_order: 2, rank_name: 'Marketing', rank_emoji: '🥈' },
  { rank_order: 3, rank_name: 'Senior Marketing', rank_emoji: '🥇' },
  { rank_order: 4, rank_name: 'Expert Marketing', rank_emoji: '🏅' },
  { rank_order: 5, rank_name: 'Master Marketing', rank_emoji: '🏆' },
  { rank_order: 6, rank_name: 'Elite Marketing', rank_emoji: '💠' },
  { rank_order: 7, rank_name: 'Legend Marketing', rank_emoji: '💎' },
  { rank_order: 8, rank_name: 'Grandmaster Marketing', rank_emoji: '👑' },
]
const SALE_ADMIN_RANKS = [
  { rank_order: 1, rank_name: 'Junior Sales Admin', rank_emoji: '🥉' },
  { rank_order: 2, rank_name: 'Sales Admin', rank_emoji: '🥈' },
  { rank_order: 3, rank_name: 'Senior Sales Admin', rank_emoji: '🥇' },
  { rank_order: 4, rank_name: 'Expert Sales Admin', rank_emoji: '🏅' },
  { rank_order: 5, rank_name: 'Master Sales Admin', rank_emoji: '🏆' },
  { rank_order: 6, rank_name: 'Elite Sales Admin', rank_emoji: '💠' },
  { rank_order: 7, rank_name: 'Legend Sales Admin', rank_emoji: '💎' },
  { rank_order: 8, rank_name: 'Grandmaster Sales Admin', rank_emoji: '👑' },
]
const STORE_RETAIL_RANKS = [
  { rank_order: 1, rank_name: 'Junior Store Retail', rank_emoji: '🥉' },
  { rank_order: 2, rank_name: 'Store Retail', rank_emoji: '🥈' },
  { rank_order: 3, rank_name: 'Senior Store Retail', rank_emoji: '🥇' },
  { rank_order: 4, rank_name: 'Expert Store Retail', rank_emoji: '🏅' },
  { rank_order: 5, rank_name: 'Master Store Retail', rank_emoji: '🏆' },
  { rank_order: 6, rank_name: 'Elite Store Retail', rank_emoji: '💠' },
  { rank_order: 7, rank_name: 'Legend Store Retail', rank_emoji: '💎' },
  { rank_order: 8, rank_name: 'Grandmaster Store Retail', rank_emoji: '👑' },
]
const STORE_MANAGER_RANKS = [
  { rank_order: 1, rank_name: 'Junior Store Manager', rank_emoji: '🥉' },
  { rank_order: 2, rank_name: 'Store Manager', rank_emoji: '🥈' },
  { rank_order: 3, rank_name: 'Senior Store Manager', rank_emoji: '🥇' },
  { rank_order: 4, rank_name: 'Expert Store Manager', rank_emoji: '🏅' },
  { rank_order: 5, rank_name: 'Master Store Manager', rank_emoji: '🏆' },
  { rank_order: 6, rank_name: 'Elite Store Manager', rank_emoji: '💠' },
  { rank_order: 7, rank_name: 'Legend Store Manager', rank_emoji: '💎' },
  { rank_order: 8, rank_name: 'Grandmaster Store Manager', rank_emoji: '👑' },
]
const STOCK_PURCHASING_RANKS = [
  { rank_order: 1, rank_name: 'Junior Stock & Purchasing', rank_emoji: '🥉' },
  { rank_order: 2, rank_name: 'Stock & Purchasing', rank_emoji: '🥈' },
  { rank_order: 3, rank_name: 'Senior Stock & Purchasing', rank_emoji: '🥇' },
  { rank_order: 4, rank_name: 'Expert Stock & Purchasing', rank_emoji: '🏅' },
  { rank_order: 5, rank_name: 'Master Stock & Purchasing', rank_emoji: '🏆' },
  { rank_order: 6, rank_name: 'Elite Stock & Purchasing', rank_emoji: '💠' },
  { rank_order: 7, rank_name: 'Legend Stock & Purchasing', rank_emoji: '💎' },
  { rank_order: 8, rank_name: 'Grandmaster Stock & Purchasing', rank_emoji: '👑' },
]
const FULFILLMENT_RANKS = [
  { rank_order: 1, rank_name: 'Junior Fulfillment', rank_emoji: '🥉' },
  { rank_order: 2, rank_name: 'Fulfillment', rank_emoji: '🥈' },
  { rank_order: 3, rank_name: 'Senior Fulfillment', rank_emoji: '🥇' },
  { rank_order: 4, rank_name: 'Expert Fulfillment', rank_emoji: '🏅' },
  { rank_order: 5, rank_name: 'Master Fulfillment', rank_emoji: '🏆' },
  { rank_order: 6, rank_name: 'Elite Fulfillment', rank_emoji: '💠' },
  { rank_order: 7, rank_name: 'Legend Fulfillment', rank_emoji: '💎' },
  { rank_order: 8, rank_name: 'Grandmaster Fulfillment', rank_emoji: '👑' },
]
const ACCOUNTING_RANKS = [
  { rank_order: 1, rank_name: 'Accounting Lead', rank_emoji: '🗂️' },
  { rank_order: 2, rank_name: 'Accounting Supervisor', rank_emoji: '📋' },
  { rank_order: 3, rank_name: 'Accounting Manager', rank_emoji: '📊' },
  { rank_order: 4, rank_name: 'Finance Manager', rank_emoji: '🏢' },
  { rank_order: 5, rank_name: 'Finance Director', rank_emoji: '🌐' },
]
const ADMINISTRATION_RANKS = [
  { rank_order: 1, rank_name: 'Administration Officer', rank_emoji: '🗂️' },
  { rank_order: 2, rank_name: 'Senior Administration Officer', rank_emoji: '📋' },
  { rank_order: 3, rank_name: 'Administration Supervisor', rank_emoji: '📊' },
  { rank_order: 4, rank_name: 'Administration Manager', rank_emoji: '🏢' },
  { rank_order: 5, rank_name: 'Senior Administration Manager', rank_emoji: '🌐' },
  { rank_order: 6, rank_name: 'Administration Director', rank_emoji: '🏛️' },
]
const HR_RANKS = [
  { rank_order: 1, rank_name: 'HR Lead', rank_emoji: '👔' },
  { rank_order: 2, rank_name: 'HR Supervisor', rank_emoji: '🧑‍💼' },
  { rank_order: 3, rank_name: 'HR Manager', rank_emoji: '👨‍💼' },
  { rank_order: 4, rank_name: 'Senior HR Manager', rank_emoji: '💼' },
  { rank_order: 5, rank_name: 'HR Director', rank_emoji: '👑' },
]
const LIVE_MANAGER_RANKS = [
  { rank_order: 1, rank_name: 'Live Team Leader', rank_emoji: '👥' },
  { rank_order: 2, rank_name: 'Live Supervisor', rank_emoji: '🗂️' },
  { rank_order: 3, rank_name: 'Assistant Live Manager', rank_emoji: '📋' },
  { rank_order: 4, rank_name: 'Live Manager', rank_emoji: '📊' },
  { rank_order: 5, rank_name: 'Senior Live Manager', rank_emoji: '🏢' },
  { rank_order: 6, rank_name: 'Head of Live', rank_emoji: '🌐' },
  { rank_order: 7, rank_name: 'Director of Live Commerce', rank_emoji: '🏛️' },
]
const TAX_INVOICE_DEPTS = ['บัญชี&การเงิน', 'สต๊อค&จัดซื้อ', 'ธุรการ']
const VIP_BIRTHDAY_DEPTS = ['ไลฟ์สด', 'การตลาด', 'ผู้จัดการไลฟ์สด', 'ผู้จัดการหน้าร้าน']
const TCG_DEPTS = ['ผู้จัดการหน้าร้าน', 'ธุรการ']
const PROMO_THRESHOLD_DEPTS = ['การตลาด']
const PROMO_LIST_DEPTS = ['ไลฟ์สด', 'การตลาด']
const ANNOUNCE_DEPTS = ['ไลฟ์สด', 'สต๊อค&จัดซื้อ', 'Creative', 'การตลาด', 'ผู้จัดการไลฟ์สด', 'บุคคล', 'ผู้จัดการหน้าร้าน']

const DEPT_GROUPS = [
  { label: 'กองหน้า', icon: '⚡', depts: ['ไลฟ์สด', 'Sales Admin', 'Store Retail'] },
  { label: 'กองกลาง', icon: '🎯', depts: ['การตลาด', 'Creative', 'สต๊อค&จัดซื้อ'] },
  { label: 'กองหลัง', icon: '🛡️', depts: ['ธุรการ', 'บัญชี&การเงิน', 'แพค', 'บุคคล', 'ผู้จัดการไลฟ์สด', 'ผู้จัดการหน้าร้าน', 'กฎหมาย', 'Audit'] },
] as const

interface ChannelRow {
  id: string
  channel: string
  shift: 'เช้า' | 'บ่าย'
  liveStaffName: string
  liveHours: string
  adsCost: string
  grossRevenue: string
  roi: string
  costPerOrder: string
  costPer10SecView: string
  avgViewDuration: string
  newFollowers: string
}

interface BestRoiEntry {
  shift: '' | 'เช้า' | 'บ่าย'
  liveStaffName: string
  liveHours: string
  adsCost: string
  grossRevenue: string
  roi: string
  costPerOrder: string
  costPer10SecView: string
  avgViewDuration: string
  newFollowers: string
}

const emptyBestRoiEntry: BestRoiEntry = {
  shift: '',
  liveStaffName: '',
  liveHours: '',
  adsCost: '',
  grossRevenue: '',
  roi: '',
  costPerOrder: '',
  costPer10SecView: '',
  avgViewDuration: '',
  newFollowers: '',
}

function buildExtraDataPayload(dept: string, extra: ExtraData, channelRows: ChannelRow[] = []): Record<string, unknown> | undefined {
  if (dept === 'Sales Admin') {
    const payload: Record<string, unknown> = {}
    if (extra.salesAmount.trim()) payload.sales_amount = extra.salesAmount.trim()
    return Object.keys(payload).length > 0 ? payload : undefined
  }
  if (dept === 'แพค') {
    if (extra.packCount.trim()) return { pack_count: extra.packCount.trim() }
    return undefined
  }
  if (dept === 'Creative') {
    const validLinks = extra.clipLinks.filter((l) => l.trim())
    return validLinks.length > 0 ? { clip_links: validLinks } : undefined
  }
  if (dept === 'การตลาด') {
    const channels = channelRows.map((row) => ({
      channel: row.channel,
      shift: row.shift,
      ...(row.liveStaffName && { live_staff_name: row.liveStaffName }),
      ...(row.adsCost && { ads_cost: row.adsCost }),
      ...(row.grossRevenue && { gross_revenue: row.grossRevenue }),
      ...(row.roi && { roi: row.roi }),
      ...(row.costPerOrder && { cost_per_order: row.costPerOrder }),
      ...(row.costPer10SecView && { cost_per_10sec_view: row.costPer10SecView }),
      ...(row.avgViewDuration && { avg_view_duration: row.avgViewDuration }),
      ...(row.newFollowers && { new_followers: row.newFollowers }),
      ...(row.liveHours && { live_hours: row.liveHours }),
    }))
    return channels.length > 0 ? { channels } : undefined
  }
  return undefined
}

export default function Home() {
  const [formData, setFormData] = useState<FormData>({
    department: '',
    date: getTodayDate(),
    time: getCurrentTime(),
    nickname: '',
    channelName: [],
    bestRoiChannel: '',
    tasks: [''],
    obstacles: '',
    extraData: { ...defaultExtraData, clipLinks: [''] },
  })
  const [pageState, setPageState] = useState<PageState>('form')
  const [submittedId, setSubmittedId] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [channelRows, setChannelRows] = useState<ChannelRow[]>([])
  const [pendingChannel, setPendingChannel] = useState('')
  const [bestRoiEntry, setBestRoiEntry] = useState<BestRoiEntry>({ ...emptyBestRoiEntry })

  const [hasDraft, setHasDraft] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)
  const [liveStaff, setLiveStaff] = useState<LiveStaffMember[]>([])
  const [pickerOpen, setPickerOpen] = useState(true)
  const [creativeStaff, setCreativeStaff] = useState<LiveStaffMember[]>([])
  const [creativePickerOpen, setCreativePickerOpen] = useState(true)
  const [loadingCreative, setLoadingCreative] = useState(false)
  const [marketingStaff, setMarketingStaff] = useState<LiveStaffMember[]>([])
  const [marketingPickerOpen, setMarketingPickerOpen] = useState(true)
  const [loadingMarketing, setLoadingMarketing] = useState(false)
  const [marketingChecklist, setMarketingChecklist] = useState({ newProductDiscount: false, tiktokAiPromo: false, topFiveProducts: false })
  const [storeManagerChecklist, setStoreManagerChecklist] = useState({ postNewProduct: false, postTournament: false, postTournamentResult: false, genAiUsed: false })
  const [liveManagerChecklist, setLiveManagerChecklist] = useState({ callLowRoi: false })
  const [liveManagerImages, setLiveManagerImages] = useState<string[]>([])
  const [liveManagerUploading, setLiveManagerUploading] = useState(false)
  const [liveManagerReporting, setLiveManagerReporting] = useState(false)
  const [liveManagerReported, setLiveManagerReported] = useState(false)
  const [showLMHistory, setShowLMHistory] = useState(false)
  const [lmHistory, setLmHistory] = useState<{ id: string; created_at: string }[]>([])
  const [lmHistoryLoading, setLmHistoryLoading] = useState(false)
  const [hrChecklist, setHrChecklist] = useState({ interviewNewStaff: false })
  const [hrImages, setHrImages] = useState<string[]>([])
  const [hrReporting, setHrReporting] = useState(false)
  const [hrReported, setHrReported] = useState(false)
  const [showHRHistory, setShowHRHistory] = useState(false)
  const [hrHistory, setHrHistory] = useState<{ id: string; created_at: string }[]>([])
  const [hrHistoryLoading, setHrHistoryLoading] = useState(false)
  const [packChecklist, setPackChecklist] = useState({ restockSchedule: false, cleanWarehouse: false, organizeShelf: false })
  const [stockChecklist, setStockChecklist] = useState({ newStockFirst: false })
  const [priceCheckOpen, setPriceCheckOpen] = useState(false)
  const [priceCheckImage, setPriceCheckImage] = useState('')
  const [priceCheckLoading, setPriceCheckLoading] = useState(false)
  const [liveChecklist, setLiveChecklist] = useState({ promo5: false, reviewReply: false, chatReply: false, prepareForPack: false, story1Post: false, content1Clip: false, content1FBPost: false, uniqueLiveLayout: false })
  const [thurakarnChecklist, setThurakarnChecklist] = useState({ storeDocs: false, checkDocInOut: false, followUpDocs: false, checkEquipment: false, dailyExpenses: false })
  const [creativeChecklist, setCreativeChecklist] = useState({ prepare: false, shootClip: false, breakTime: false, editClip: false, reportResult: false })
  const [creativeMonthlyChecklist, setCreativeMonthlyChecklist] = useState({ openchatActivity: false })
  const [saleAdminStaff, setSaleAdminStaff] = useState<LiveStaffMember[]>([])
  const [saleAdminPickerOpen, setSaleAdminPickerOpen] = useState(true)
  const [loadingSaleAdmin, setLoadingSaleAdmin] = useState(false)
  const [storeRetailStaff, setStoreRetailStaff] = useState<LiveStaffMember[]>([])
  const [storeRetailPickerOpen, setStoreRetailPickerOpen] = useState(true)
  const [loadingStoreRetail, setLoadingStoreRetail] = useState(false)
  const [stockPurchasingStaff, setStockPurchasingStaff] = useState<LiveStaffMember[]>([])
  const [stockPurchasingPickerOpen, setStockPurchasingPickerOpen] = useState(true)
  const [loadingStockPurchasing, setLoadingStockPurchasing] = useState(false)
  const [stockInquiryOpen, setStockInquiryOpen] = useState(false)
  const [stockInquiryNickname, setStockInquiryNickname] = useState('')
  const [stockInquiryProduct, setStockInquiryProduct] = useState('')
  const [stockInquiryNote, setStockInquiryNote] = useState('')
  const [stockInquiryImage, setStockInquiryImage] = useState('')
  const [stockInquiryStatus, setStockInquiryStatus] = useState<'idle' | 'confirm' | 'submitting' | 'done'>('idle')
  const [stockInquiryError, setStockInquiryError] = useState('')
  const [packStaff, setPackStaff] = useState<LiveStaffMember[]>([])
  const [packPickerOpen, setPackPickerOpen] = useState(true)
  const [loadingPack, setLoadingPack] = useState(false)
  const [accountingStaff, setAccountingStaff] = useState<LiveStaffMember[]>([])
  const [accountingPickerOpen, setAccountingPickerOpen] = useState(true)
  const [loadingAccounting, setLoadingAccounting] = useState(false)
  const [administrationStaff, setAdministrationStaff] = useState<LiveStaffMember[]>([])
  const [administrationPickerOpen, setAdministrationPickerOpen] = useState(true)
  const [loadingAdministration, setLoadingAdministration] = useState(false)
  const [hrStaff, setHrStaff] = useState<LiveStaffMember[]>([])
  const [hrPickerOpen, setHrPickerOpen] = useState(true)
  const [loadingHr, setLoadingHr] = useState(false)
  const [liveManagerStaff, setLiveManagerStaff] = useState<LiveStaffMember[]>([])
  const [liveManagerPickerOpen, setLiveManagerPickerOpen] = useState(true)
  const [loadingLiveManager, setLoadingLiveManager] = useState(false)
  const [storeManagerStaff, setStoreManagerStaff] = useState<LiveStaffMember[]>([])
  const [storeManagerPickerOpen, setStoreManagerPickerOpen] = useState(true)
  const [loadingStoreManager, setLoadingStoreManager] = useState(false)
  const [showKpiMenu, setShowKpiMenu] = useState(false)
  const [smActivities, setSmActivities] = useState([{ activityName: '', eventDate: '', startTime: '', facebookUrl: '' }])
  const addSmActivity = () => { if (smActivities.length < 10) setSmActivities(prev => [...prev, { activityName: '', eventDate: '', startTime: '', facebookUrl: '' }]) }
  const removeSmActivity = (i: number) => setSmActivities(prev => prev.filter((_, idx) => idx !== i))
  const updateSmActivity = (i: number, field: 'activityName' | 'eventDate' | 'startTime' | 'facebookUrl', value: string) => setSmActivities(prev => prev.map((a, idx) => idx === i ? { ...a, [field]: value } : a))
  useEffect(() => {
    setLoadingCreative(true)
    setLoadingMarketing(true)
    setLoadingSaleAdmin(true)
    setLoadingStoreRetail(true)
    setLoadingStockPurchasing(true)
    setLoadingPack(true)
    setLoadingAccounting(true)
    setLoadingAdministration(true)
    setLoadingHr(true)
    setLoadingLiveManager(true)
    setLoadingStoreManager(true)
    fetch('/api/live-staff')
      .then((r) => r.json())
      .then((d) => {
        const all: LiveStaffMember[] = d.staff || []
        setLiveStaff(all.filter((s) => s.department === 'ไลฟ์สด'))
        setCreativeStaff(all.filter((s) => s.department === 'Creative'))
        setMarketingStaff(all.filter((s) => s.department === 'การตลาด'))
        setSaleAdminStaff(all.filter((s) => s.department === 'Sales Admin'))
        setStoreRetailStaff(all.filter((s) => s.department === 'Store Retail'))
        setStockPurchasingStaff(all.filter((s) => s.department === 'สต๊อค&จัดซื้อ'))
        setPackStaff(all.filter((s) => s.department === 'แพค'))
        setAccountingStaff(all.filter((s) => s.department === 'บัญชี&การเงิน'))
        setAdministrationStaff(all.filter((s) => s.department === 'ธุรการ'))
        setHrStaff(all.filter((s) => s.department === 'บุคคล'))
        setLiveManagerStaff(all.filter((s) => s.department === 'ผู้จัดการไลฟ์สด'))
        setStoreManagerStaff(all.filter((s) => s.department === 'ผู้จัดการหน้าร้าน'))
      })
      .catch(() => {})
      .finally(() => {
        setLoadingCreative(false)
        setLoadingMarketing(false)
        setLoadingSaleAdmin(false)
        setLoadingStoreRetail(false)
        setLoadingStockPurchasing(false)
        setLoadingPack(false)
        setLoadingAccounting(false)
        setLoadingAdministration(false)
        setLoadingHr(false)
        setLoadingLiveManager(false)
        setLoadingStoreManager(false)
      })

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetch('/api/live-staff')
          .then((r) => r.json())
          .then((d) => {
            const all: LiveStaffMember[] = d.staff || []
            setLiveStaff(all.filter((s) => s.department === 'ไลฟ์สด'))
            setCreativeStaff(all.filter((s) => s.department === 'Creative'))
            setMarketingStaff(all.filter((s) => s.department === 'การตลาด'))
            setSaleAdminStaff(all.filter((s) => s.department === 'Sales Admin'))
            setStoreRetailStaff(all.filter((s) => s.department === 'Store Retail'))
            setStockPurchasingStaff(all.filter((s) => s.department === 'สต๊อค&จัดซื้อ'))
            setPackStaff(all.filter((s) => s.department === 'แพค'))
            setAccountingStaff(all.filter((s) => s.department === 'บัญชี&การเงิน'))
            setAdministrationStaff(all.filter((s) => s.department === 'ธุรการ'))
            setHrStaff(all.filter((s) => s.department === 'บุคคล'))
            setLiveManagerStaff(all.filter((s) => s.department === 'ผู้จัดการไลฟ์สด'))
            setStoreManagerStaff(all.filter((s) => s.department === 'ผู้จัดการหน้าร้าน'))
          })
          .catch(() => {})
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  useEffect(() => {
    if (!formData.department) return
    const open = !formData.nickname
    setPickerOpen(open)
    setCreativePickerOpen(open)
    setMarketingPickerOpen(open)
    setSaleAdminPickerOpen(open)
    setStoreRetailPickerOpen(open)
    setStockPurchasingPickerOpen(open)
    setPackPickerOpen(open)
    setAccountingPickerOpen(open)
    setAdministrationPickerOpen(open)
    setHrPickerOpen(open)
    setLiveManagerPickerOpen(open)
    setStoreManagerPickerOpen(open)
  }, [formData.department])

  useEffect(() => {
    if (loadDraft()) setHasDraft(true)
    try {
      const saved = localStorage.getItem(DEPT_KEY)
      if (saved) {
        setFormData(prev => ({ ...prev, department: saved }))
        if (isCodeVerifiedLocally(saved)) setCodeVerified(true)
      }
    } catch { /* */ }
  }, [])

  useEffect(() => {
    if (formData.department) {
      try { localStorage.setItem(DEPT_KEY, formData.department) } catch { /* */ }
    }
  }, [formData.department])

  function handleSaveDraft() {
    saveDraft(formData)
    setDraftSaved(true)
    setTimeout(() => setDraftSaved(false), 2000)
  }
  function handleRestoreDraft() {
    const draft = loadDraft()
    if (draft) { setFormData(draft); setHasDraft(false) }
  }
  function handleDiscardDraft() {
    clearDraft(); setHasDraft(false)
  }

  // Department access code
  const [codeVerified, setCodeVerified] = useState(false)
  const [codeInput, setCodeInput] = useState('')
  const [codeError, setCodeError] = useState('')
  const [verifying, setVerifying] = useState(false)

  async function handleVerifyCode() {
    if (codeInput.length !== 4) { setCodeError('กรุณากรอกรหัส 4 หลัก'); return }
    setVerifying(true)
    setCodeError('')
    try {
      const res = await fetch('/api/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ department: formData.department, code: codeInput }),
      })
      const data = await res.json()
      if (data.valid) {
        if (data.isMaster) {
          DEPARTMENTS.forEach(dept => saveCodeVerified(dept))
        } else {
          saveCodeVerified(formData.department)
        }
        setCodeVerified(true); setCodeInput(''); setCodeError('')
      } else setCodeError('รหัสไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง')
    } catch { setCodeError('เกิดข้อผิดพลาด กรุณาลองใหม่') }
    finally { setVerifying(false) }
  }

  function validate() {
    const e: Record<string, string> = {}
    if (!formData.department) e.department = 'กรุณาเลือกแผนก'
    if (!formData.date) e.date = 'กรุณาเลือกวันที่'
    if (!formData.nickname.trim()) e.nickname = (formData.department === 'ไลฟ์สด' || formData.department === 'Creative') ? 'กรุณาเลือกชื่อ' : 'กรุณากรอกชื่อเล่น'
    if (CHANNEL_DEPTS.includes(formData.department) && (formData.department === 'การตลาด' ? channelRows.length === 0 : formData.channelName.length === 0)) e.channelName = 'กรุณาเลือกช่องที่ดูแลอย่างน้อย 1 ช่อง'
    if (formData.department === 'การตลาด' && !formData.bestRoiChannel) e.bestRoiChannel = 'กรุณาเลือกช่องที่ ROI สูงสุด 1 ช่อง'
    if (formData.department === 'การตลาด' && (!marketingChecklist.newProductDiscount || !marketingChecklist.tiktokAiPromo || !marketingChecklist.topFiveProducts)) e.marketingChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department === 'ผู้จัดการหน้าร้าน' && (!storeManagerChecklist.postNewProduct || !storeManagerChecklist.postTournament || !storeManagerChecklist.postTournamentResult || !storeManagerChecklist.genAiUsed)) e.storeManagerChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department === 'ผู้จัดการไลฟ์สด' && !liveManagerChecklist.callLowRoi) e.liveManagerChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department === 'ผู้จัดการไลฟ์สด' && liveManagerImages.length === 0) e.liveManagerImage = 'กรุณาแนบรูปอย่างน้อย 1 รูปก่อนส่ง'
    if (formData.department === 'บุคคล' && !hrChecklist.interviewNewStaff) e.hrChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department === 'บุคคล' && hrImages.length === 0) e.hrImage = 'กรุณาแนบรูปอย่างน้อย 1 รูปก่อนส่ง'
    if (formData.department === 'แพค' && (!packChecklist.restockSchedule || !packChecklist.cleanWarehouse || !packChecklist.organizeShelf)) e.packChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department === 'สต๊อค&จัดซื้อ' && !stockChecklist.newStockFirst) e.stockChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department === 'ไลฟ์สด' && (!liveChecklist.promo5 || !liveChecklist.reviewReply || !liveChecklist.chatReply || !liveChecklist.prepareForPack || !liveChecklist.story1Post || !liveChecklist.content1Clip || !liveChecklist.content1FBPost || !liveChecklist.uniqueLiveLayout)) e.liveChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department === 'ธุรการ' && (!thurakarnChecklist.storeDocs || !thurakarnChecklist.checkDocInOut || !thurakarnChecklist.followUpDocs || !thurakarnChecklist.checkEquipment || !thurakarnChecklist.dailyExpenses)) e.thurakarnChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department === 'Creative' && !Object.values(creativeChecklist).every(Boolean)) e.creativeChecklist = 'กรุณาติ๊ก checklist ให้ครบก่อนส่ง'
    if (formData.department !== 'ไลฟ์สด' && !formData.tasks.some((t) => t.trim())) e.tasks = 'กรุณากรอกสิ่งที่ทำอย่างน้อย 1 รายการ'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmitClick() {
    if (validate()) setPageState('confirm')
  }

  async function handleConfirm() {
    setPageState('submitting')
    const validTasks = formData.tasks.filter((t) => t.trim())
    let extra_data = buildExtraDataPayload(formData.department, formData.extraData, channelRows)
    if (formData.department === 'ผู้จัดการหน้าร้าน') {
      const filledActivities = smActivities.filter(a => a.eventDate || a.activityName)
      if (filledActivities.length > 0) {
        extra_data = { activities: filledActivities }
      }
    }
    if (formData.department === 'การตลาด' && formData.bestRoiChannel && extra_data) {
      extra_data.best_roi = {
        channel: formData.bestRoiChannel,
        ...(bestRoiEntry.shift && { shift: bestRoiEntry.shift }),
        ...(bestRoiEntry.liveStaffName && { live_staff_name: bestRoiEntry.liveStaffName }),
        ...(bestRoiEntry.adsCost && { ads_cost: bestRoiEntry.adsCost }),
        ...(bestRoiEntry.grossRevenue && { gross_revenue: bestRoiEntry.grossRevenue }),
        ...(bestRoiEntry.roi && { roi: bestRoiEntry.roi }),
        ...(bestRoiEntry.costPerOrder && { cost_per_order: bestRoiEntry.costPerOrder }),
        ...(bestRoiEntry.costPer10SecView && { cost_per_10sec_view: bestRoiEntry.costPer10SecView }),
        ...(bestRoiEntry.avgViewDuration && { avg_view_duration: bestRoiEntry.avgViewDuration }),
        ...(bestRoiEntry.newFollowers && { new_followers: bestRoiEntry.newFollowers }),
        ...(bestRoiEntry.liveHours && { live_hours: bestRoiEntry.liveHours }),
      }
    }
    if (formData.department === 'การตลาด' && extra_data) {
      extra_data.checklist = marketingChecklist
    }
    if (formData.department === 'ผู้จัดการหน้าร้าน' && extra_data) {
      extra_data.checklist = storeManagerChecklist
    }
    if (formData.department === 'ผู้จัดการไลฟ์สด' && extra_data) {
      extra_data.checklist = liveManagerChecklist
      if (liveManagerImages.length > 0) extra_data.image_data = liveManagerImages[0]
    }
    if (formData.department === 'บุคคล' && extra_data) {
      extra_data.checklist = hrChecklist
      if (hrImages.length > 0) extra_data.image_data = hrImages[0]
    }
    if (formData.department === 'แพค' && extra_data) {
      extra_data.checklist = packChecklist
    }
    if (formData.department === 'Creative' && extra_data) {
      extra_data.checklist = creativeChecklist
      extra_data.monthly_checklist = creativeMonthlyChecklist
    }
    if (formData.department === 'สต๊อค&จัดซื้อ' && extra_data) {
      extra_data.checklist = stockChecklist
    }
    if (formData.department === 'ไลฟ์สด' && extra_data) {
      extra_data.checklist = liveChecklist
    }
    if (formData.department === 'ธุรการ' && extra_data) {
      extra_data.checklist = thurakarnChecklist
    }
    try {
      const res = await fetch('/api/kpi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          department: formData.department,
          date: formData.date,
          time: formData.time,
          nickname: formData.nickname.trim(),
          channel_name: formData.department === 'การตลาด'
            ? channelRows.map(r => `${r.channel}(${r.shift})`).join(', ')
            : formData.channelName.join(', '),
          tasks: validTasks,
          obstacles: formData.obstacles.trim(),
          extra_data,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setSubmittedId(data.id)
        clearDraft()
        setHasDraft(false)
        setPageState('success')
      } else {
        alert(data.error || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง')
        setPageState('confirm')
      }
    } catch {
      alert('เกิดข้อผิดพลาด กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต')
      setPageState('confirm')
    }
  }

  function handleAddTask() {
    if (formData.tasks.length < 10) {
      setFormData((prev) => ({ ...prev, tasks: [...prev.tasks, ''] }))
    }
  }

  function handleRemoveTask(index: number) {
    if (formData.tasks.length > 1) {
      setFormData((prev) => ({ ...prev, tasks: prev.tasks.filter((_, i) => i !== index) }))
    }
  }

  function handleTaskChange(index: number, value: string) {
    setFormData((prev) => {
      const tasks = [...prev.tasks]
      tasks[index] = value
      return { ...prev, tasks }
    })
  }

  function setExtra(patch: Partial<ExtraData>) {
    setFormData((prev) => ({ ...prev, extraData: { ...prev.extraData, ...patch } }))
  }

  function handleAddClipLink() {
    if (formData.extraData.clipLinks.length < 10) {
      setExtra({ clipLinks: [...formData.extraData.clipLinks, ''] })
    }
  }

  function handleRemoveClipLink(index: number) {
    if (formData.extraData.clipLinks.length > 1) {
      setExtra({ clipLinks: formData.extraData.clipLinks.filter((_, i) => i !== index) })
    }
  }

  function handleClipLinkChange(index: number, value: string) {
    const links = [...formData.extraData.clipLinks]
    links[index] = value
    setExtra({ clipLinks: links })
  }


  async function openHRHistory() {
    setShowHRHistory(true)
    setHrHistoryLoading(true)
    try {
      const res = await fetch(`/api/hr-report?list=1&nickname=${encodeURIComponent(formData.nickname)}`)
      setHrHistory(await res.json())
    } catch { setHrHistory([]) }
    setHrHistoryLoading(false)
  }

  async function openLMHistory() {
    setShowLMHistory(true)
    setLmHistoryLoading(true)
    try {
      const res = await fetch(`/api/live-manager-report?list=1&nickname=${encodeURIComponent(formData.nickname)}`)
      setLmHistory(await res.json())
    } catch { setLmHistory([]) }
    setLmHistoryLoading(false)
  }

  function resetForm() {
    setFormData({
      department: '',
      date: getTodayDate(),
      time: getCurrentTime(),
      nickname: '',
      channelName: [],
      bestRoiChannel: '',
      tasks: [''],
      obstacles: '',
      extraData: { ...defaultExtraData, clipLinks: [''] },
    })
    setChannelRows([])
    setPendingChannel('')
    setBestRoiEntry({ ...emptyBestRoiEntry })
    setSmActivities([{ activityName: '', eventDate: '', startTime: '', facebookUrl: '' }])
    setMarketingChecklist({ newProductDiscount: false, tiktokAiPromo: false, topFiveProducts: false })
    setStoreManagerChecklist({ postNewProduct: false, postTournament: false, postTournamentResult: false, genAiUsed: false })
    setLiveManagerChecklist({ callLowRoi: false })
    setLiveManagerImages([])
    setPackChecklist({ restockSchedule: false, cleanWarehouse: false, organizeShelf: false })
    setStockChecklist({ newStockFirst: false })
    setCreativeMonthlyChecklist({ openchatActivity: false })
    setLiveChecklist({ promo5: false, reviewReply: false, chatReply: false, prepareForPack: false, story1Post: false, content1Clip: false, content1FBPost: false, uniqueLiveLayout: false })
    setErrors({})
    setPageState('form')
    setSubmittedId('')
  }

  if (pageState === 'success') {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full text-center">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-[#1E3A5F] mb-2">บันทึกข้อมูลสำเร็จ</h2>
          <p className="text-gray-500 text-sm mb-1">เลขอ้างอิง</p>
          <p className="text-xl font-bold text-[#16A34A] mb-8">#{submittedId}</p>
          <button
            onClick={resetForm}
            className="w-full bg-[#1E3A5F] text-white py-3.5 rounded-xl font-semibold text-base"
          >
            กรอกข้อมูลอีกครั้ง
          </button>
        </div>
      </div>
    )
  }

  const validTaskCount = formData.tasks.filter((t) => t.trim()).length
  const extra = formData.extraData
  const extraPayload = buildExtraDataPayload(formData.department, extra, channelRows)

  return (
    <div className="min-h-screen bg-[#F5F6F8]">
      {/* Header */}
      <div className="bg-[#1E3A5F] text-white px-4 py-5 text-center shadow-md relative">
        <h1 className="text-xl font-bold tracking-wide">GAP TRADING & NAKAMA</h1>
        <p className="text-sm mt-1" style={{ opacity: 0.75 }}>
          Every Pack Every Box Every Smile
        </p>
        <p className="text-xs mt-0.5" style={{ opacity: 0.55 }}>
          ทุกซอง ทุกกล่อง ทุกความสุข
        </p>
        <button
          onClick={() => window.location.reload()}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors opacity-70"
          title="รีเฟรชหน้า"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-5 pb-10">
        {/* Draft banner */}
        {hasDraft && pageState === 'form' && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
            <span className="text-xl">📝</span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-700">มีข้อมูลที่บันทึกไว้</p>
              <p className="text-xs text-amber-500 mt-0.5">กู้คืนต่อจากที่ค้างไว้</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={handleRestoreDraft}
                className="text-xs bg-amber-500 text-white px-3 py-1.5 rounded-lg font-semibold">
                กู้คืน
              </button>
              <button onClick={handleDiscardDraft}
                className="text-xs border border-amber-200 text-amber-600 px-3 py-1.5 rounded-lg">
                ล้าง
              </button>
            </div>
          </div>
        )}

        {/* Department */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <label className="block text-sm font-semibold text-[#374151] mb-3">
            แผนก <span className="text-[#DC2626]">*</span>
          </label>
          <div className="space-y-2.5">
            {DEPT_GROUPS.map((group, gi) => (
              <div key={group.label}>
                {gi > 0 && <div className="border-t border-[#E2E8F0] pt-2.5" />}
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  {group.icon} {group.label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {group.depts.map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          department: dept,
                          nickname: '',
                          channelName: [],
                          bestRoiChannel: '',
                          extraData: { ...defaultExtraData, clipLinks: [''] },
                        }))
                        setChannelRows([])
                        setPendingChannel('')
                        setBestRoiEntry({ ...emptyBestRoiEntry })
                        setPickerOpen(true)
                        setCreativePickerOpen(true)
                        setSmActivities([{ activityName: '', eventDate: '', startTime: '', facebookUrl: '' }])
                        setErrors((prev) => ({ ...prev, department: '', nickname: '' }))
                        setCodeVerified(isCodeVerifiedLocally(dept))
                        setCodeInput('')
                        setCodeError('')
                      }}
                      className={`py-1.5 px-2.5 text-xs rounded-lg border-2 font-semibold transition-all ${
                        formData.department === dept
                          ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                          : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                      }`}
                    >
                      {dept}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {errors.department && (
            <p className="text-[#DC2626] text-xs mt-2">{errors.department}</p>
          )}
        </div>

        {/* สต๊อค&จัดซื้อ — quick links */}
        {formData.department === 'สต๊อค&จัดซื้อ' && (
          <div className="space-y-2">
            <button
              onClick={() => { setStockInquiryOpen(true); setStockInquiryStatus('idle'); setStockInquiryNickname(formData.nickname || ''); setStockInquiryProduct(''); setStockInquiryNote(''); setStockInquiryImage(''); setStockInquiryError('') }}
              className="flex items-center gap-3 w-full bg-[#1E3A5F]/5 border border-[#1E3A5F]/30 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
            >
              <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                🔍
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-[#1E3A5F]">สอบถาม Stock เร่งด่วน</p>
                <p className="text-xs text-gray-400 mt-0.5">ส่งคำถามไปที่กลุ่ม LINE Stock ทันที</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <Link
              href="/disbursement"
              className="flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-2xl p-4 hover:bg-orange-100 transition-colors"
            >
              <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                💸
              </div>
              <div>
                <p className="text-sm font-bold text-orange-800">ระบบเบิกจ่าย</p>
                <p className="text-xs text-gray-400 mt-0.5">ยืนยันสั่งซื้อ · รายการที่บัญชีอนุมัติแล้ว</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-orange-600 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/restock"
              className="flex items-center gap-3 bg-[#DC2626]/5 border border-[#DC2626]/20 rounded-2xl p-4 hover:bg-[#DC2626]/10 transition-colors"
            >
              <div className="w-10 h-10 bg-[#DC2626] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                ⚠️
              </div>
              <div>
                <p className="text-sm font-bold text-[#DC2626]">แจ้งสินค้าต้อง Restock (เฉพาะบอสที่สั่งได้)</p>
                <p className="text-xs text-gray-400 mt-0.5">แนบรูปสินค้า → Admin รับทราบและสั่งซื้อด่วน</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#DC2626] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/stock-arrival"
              className="flex items-center gap-3 bg-[#16A34A]/5 border border-[#16A34A]/20 rounded-2xl p-4 hover:bg-[#16A34A]/10 transition-colors"
            >
              <div className="w-10 h-10 bg-[#16A34A] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                📦
              </div>
              <div>
                <p className="text-sm font-bold text-[#16A34A]">แจ้งสินค้าเข้า</p>
                <p className="text-xs text-gray-400 mt-0.5">บันทึกสินค้าที่รับเข้าสต๊อควันนี้</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#16A34A] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/stock-prices"
              className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
            >
              <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                📋
              </div>
              <div>
                <p className="text-sm font-bold text-[#1E3A5F]">ดูราคาขายสินค้า</p>
                <p className="text-xs text-gray-400 mt-0.5">ราคาขายที่ Admin กำหนดแล้ว</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/preorder"
              className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
            >
              <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                🛍️
              </div>
              <div>
                <p className="text-sm font-bold text-[#1E3A5F]">Pre-Order 📈</p>
                <p className="text-xs text-gray-400 mt-0.5">สั่งจองสินค้าล่วงหน้าก่อนปิดรับออเดอร์</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/preorder/admin"
              className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
            >
              <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                ⚙️
              </div>
              <div>
                <p className="text-sm font-bold text-[#1E3A5F]">จัดการ Pre-Order (Admin)</p>
                <p className="text-xs text-gray-400 mt-0.5">เพิ่ม/แก้ไขสินค้า · ดูออเดอร์ · เปิด-ปิดรับ</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
            <button
              onClick={() => setPriceCheckOpen(true)}
              className="w-full flex items-center gap-3 bg-purple-50 border border-purple-200 rounded-2xl p-4 hover:bg-purple-100 transition-colors"
            >
              <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">🔍</div>
              <div className="text-left">
                <p className="text-sm font-bold text-purple-800">วิเคราะห์ราคา</p>
                <p className="text-xs text-gray-400 mt-0.5">ส่งรูปสินค้า → เปิด Taobao / eBay / Shopee</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-purple-600 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <Link
              href="/tournament-promo"
              className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 hover:bg-amber-100 transition-colors"
            >
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                📢
              </div>
              <div>
                <p className="text-sm font-bold text-amber-800">แจ้งโปรโมงานแข่ง+เอกสาร</p>
                <p className="text-xs text-gray-400 mt-0.5">ส่งรูปโปรโมชั่น/เอกสารไปยังกลุ่มงานแข่ง</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-500 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        )}

        {/* Date + Time */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="grid grid-cols-2 gap-3">
            <InputField label="วันที่" required error={errors.date}>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, date: e.target.value }))
                  setErrors((prev) => ({ ...prev, date: '' }))
                }}
                className={inputClass}
              />
            </InputField>
            <InputField label="เวลา">
              <input
                type="time"
                value={formData.time}
                onChange={(e) => setFormData((prev) => ({ ...prev, time: e.target.value }))}
                className={inputClass}
              />
            </InputField>
          </div>
        </div>

        {/* Nickname + Channel */}
        <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
          <InputField label={(formData.department === 'ไลฟ์สด' || formData.department === 'Creative' || formData.department === 'การตลาด' || formData.department === 'Sales Admin' || formData.department === 'Store Retail' || formData.department === 'สต๊อค&จัดซื้อ' || formData.department === 'แพค' || formData.department === 'บัญชี&การเงิน' || formData.department === 'ธุรการ' || formData.department === 'บุคคล' || formData.department === 'ผู้จัดการไลฟ์สด' || formData.department === 'ผู้จัดการหน้าร้าน') ? 'เลือกชื่อ (สิทธิพิเศษเริ่มใช้ 2570)' : 'ชื่อเล่น'} required error={errors.nickname}>
            {formData.department === 'ไลฟ์สด' ? (
              !pickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {liveStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : ALL_RANKS.map((rank) => {
                    const members = liveStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'Creative' ? (
              !creativePickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCreativePickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingCreative ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : creativeStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : CREATIVE_RANKS.map((rank) => {
                    const members = creativeStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setCreativePickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'การตลาด' ? (
              !marketingPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMarketingPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingMarketing ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : marketingStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : MARKETING_RANKS.map((rank) => {
                    const members = marketingStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setMarketingPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'Sales Admin' ? (
              !saleAdminPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSaleAdminPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingSaleAdmin ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : saleAdminStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อ���ูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : SALE_ADMIN_RANKS.map((rank) => {
                    const members = saleAdminStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setSaleAdminPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'Store Retail' ? (
              !storeRetailPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStoreRetailPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingStoreRetail ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : storeRetailStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : STORE_RETAIL_RANKS.map((rank) => {
                    const members = storeRetailStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setStoreRetailPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'สต๊อค&จัดซื้อ' ? (
              !stockPurchasingPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStockPurchasingPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingStockPurchasing ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : stockPurchasingStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : STOCK_PURCHASING_RANKS.map((rank) => {
                    const members = stockPurchasingStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setStockPurchasingPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'แพค' ? (
              !packPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPackPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingPack ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : packStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : FULFILLMENT_RANKS.map((rank) => {
                    const members = packStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setPackPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'บัญชี&การเงิน' ? (
              !accountingPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAccountingPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingAccounting ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : accountingStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : ACCOUNTING_RANKS.map((rank) => {
                    const members = accountingStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setAccountingPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'ธุรการ' ? (
              !administrationPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdministrationPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingAdministration ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : administrationStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : ADMINISTRATION_RANKS.map((rank) => {
                    const members = administrationStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setAdministrationPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'บุคคล' ? (
              !hrPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHrPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingHr ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : hrStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : HR_RANKS.map((rank) => {
                    const members = hrStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setHrPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'ผู้จัดการไลฟ์สด' ? (
              !liveManagerPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLiveManagerPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingLiveManager ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : liveManagerStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : LIVE_MANAGER_RANKS.map((rank) => {
                    const members = liveManagerStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setLiveManagerPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : formData.department === 'ผู้จัดการหน้าร้าน' ? (
              !storeManagerPickerOpen && formData.nickname ? (
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="px-4 py-2 rounded-full bg-[#1E3A5F] text-white text-sm font-semibold">
                    ✓ {formData.nickname}
                  </span>
                  <button
                    type="button"
                    onClick={() => setStoreManagerPickerOpen(true)}
                    className="text-xs text-[#1E3A5F] underline underline-offset-2"
                  >
                    เปลี่ยน
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {loadingStoreManager ? (
                    <div className="py-4 text-center text-xs text-gray-400">กำลังโหลด...</div>
                  ) : storeManagerStaff.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400">ไม่พบข้อมูลพนักงาน — กรุณาแจ้ง Admin</div>
                  ) : STORE_MANAGER_RANKS.map((rank) => {
                    const members = storeManagerStaff.filter((s) => s.rank_order === rank.rank_order)
                    const isEmpty = members.length === 0
                    return (
                      <div key={rank.rank_order} className={isEmpty ? 'opacity-40' : ''}>
                        <p className="text-xs font-semibold text-gray-400 mb-1.5">
                          {rank.rank_emoji} {rank.rank_name}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {isEmpty ? (
                            <span className="text-xs text-gray-300 italic">— ยังไม่มีสมาชิก</span>
                          ) : members.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setFormData((prev) => ({ ...prev, nickname: m.name }))
                                setErrors((prev) => ({ ...prev, nickname: '' }))
                                setStoreManagerPickerOpen(false)
                              }}
                              className={`px-4 py-2 rounded-full text-sm border transition-colors ${
                                formData.nickname === m.name
                                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] font-semibold'
                                  : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                              }`}
                            >
                              {`${formData.nickname === m.name ? '✓ ' : ''}${m.is_head ? '⚜️ ' : ''}${m.name}${m.badge_emoji ? ' ' + m.badge_emoji : ''}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : (
              <input
                type="text"
                value={formData.nickname}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, nickname: e.target.value }))
                  setErrors((prev) => ({ ...prev, nickname: '' }))
                }}
                placeholder="ชื่อเล่นของคุณ"
                className={inputClass}
              />
            )}
          </InputField>
          {formData.department === 'การตลาด' && (
            <InputField label="ช่องที่ ROI ต่ำกว่า 15" required error={errors.channelName}>
              {/* Selected rows — compact tags */}
              {channelRows.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {channelRows.map(row => (
                    <span
                      key={row.id}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        row.shift === 'เช้า' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {row.channel} {row.shift === 'เช้า' ? '🌅' : '🌙'} {row.shift}
                      <button
                        type="button"
                        onClick={() => setChannelRows(prev => prev.filter(r => r.id !== row.id))}
                        className="ml-0.5 opacity-60 hover:opacity-100 hover:text-red-500 leading-none"
                      >×</button>
                    </span>
                  ))}
                </div>
              )}
              {/* Channel pills */}
              <div className="flex flex-wrap gap-2 mb-2">
                {CHANNEL_LIST.map(ch => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setPendingChannel(ch === pendingChannel ? '' : ch)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      pendingChannel === ch
                        ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                        : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
              {/* Shift selector */}
              {pendingChannel && (
                <div className="flex items-center gap-2 bg-[#1E3A5F]/5 rounded-xl px-3 py-2">
                  <span className="text-xs text-[#374151] font-semibold flex-1 min-w-0 truncate">
                    กะของ {pendingChannel}:
                  </span>
                  {(['เช้า', 'บ่าย'] as const).map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setChannelRows(prev => [...prev, {
                          id: `${pendingChannel}_${s}_${Date.now()}`,
                          channel: pendingChannel, shift: s,
                          liveStaffName: '', liveHours: '', adsCost: '', grossRevenue: '',
                          roi: '', costPerOrder: '', costPer10SecView: '', avgViewDuration: '', newFollowers: '',
                        }])
                        setErrors(prev => ({ ...prev, channelName: '' }))
                        setPendingChannel('')
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                        s === 'เช้า'
                          ? 'bg-amber-400 hover:bg-amber-500 text-white'
                          : 'bg-indigo-500 hover:bg-indigo-600 text-white'
                      }`}
                    >
                      {s === 'เช้า' ? '🌅 เช้า' : '🌙 บ่าย'}
                    </button>
                  ))}
                </div>
              )}
            </InputField>
          )}
          {formData.department === 'การตลาด' && (
            <InputField label="ช่องที่ ROI สูงสุดวันนี้" required error={errors.bestRoiChannel}>
              <p className="text-xs text-gray-400 mb-2">เลือกได้ 1 ช่องเท่านั้น</p>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {CHANNEL_LIST.map((ch) => {
                  const selected = formData.bestRoiChannel === ch
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, bestRoiChannel: selected ? '' : ch }))
                        if (selected) setBestRoiEntry((prev) => ({ ...prev, shift: '' }))
                        setErrors((prev) => ({ ...prev, bestRoiChannel: '' }))
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        selected
                          ? 'bg-[#16A34A] text-white border-[#16A34A]'
                          : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#16A34A]'
                      }`}
                    >
                      {ch}
                    </button>
                  )
                })}
              </div>
              {formData.bestRoiChannel && (
                <div className="flex items-center gap-2 mt-2.5 pl-1">
                  <span className="text-xs text-gray-500 shrink-0">กะของ {formData.bestRoiChannel}:</span>
                  {(['เช้า', 'บ่าย'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setBestRoiEntry((prev) => ({ ...prev, shift: s }))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        bestRoiEntry.shift === s
                          ? s === 'เช้า' ? 'bg-amber-400 text-white' : 'bg-indigo-500 text-white'
                          : 'bg-white border border-[#E2E8F0] text-gray-400'
                      }`}
                    >
                      {s === 'เช้า' ? '🌅 เช้า' : '🌙 บ่าย'}
                    </button>
                  ))}
                </div>
              )}
            </InputField>
          )}
          {['ไลฟ์สด', 'Sales Admin', 'Creative'].includes(formData.department) && (
            <InputField label="ช่องที่ดูแล" required error={errors.channelName}>
              <div className="flex gap-2 pt-0.5 overflow-x-auto pb-2">
                {CHANNEL_LIST.map((ch) => {
                  const selected = formData.channelName.includes(ch)
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          channelName: selected
                            ? prev.channelName.filter((c) => c !== ch)
                            : [...prev.channelName, ch],
                        }))
                        setErrors((prev) => ({ ...prev, channelName: '' }))
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        selected
                          ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                          : 'bg-white text-[#374151] border-[#E2E8F0] hover:border-[#1E3A5F]'
                      }`}
                    >
                      {ch}
                    </button>
                  )
                })}
              </div>
            </InputField>
          )}
        </div>

        {/* Tasks */}
        {formData.department !== 'ไลฟ์สด' && <div className="bg-white rounded-2xl p-4 shadow-sm">
          <label className="block text-sm font-semibold text-[#374151] mb-3">
            สิ่งที่ทำวันนี้ <span className="text-[#DC2626]">*</span>
            <span className="text-xs font-normal text-gray-400 ml-2">
              ({validTaskCount}/{formData.tasks.length} รายการ)
            </span>
          </label>
          <div className="space-y-2">
            {formData.tasks.map((task, index) => (
              <div key={index} className="flex gap-2 items-center">
                <span className="text-xs text-gray-400 w-5 text-right shrink-0">{index + 1}.</span>
                <input
                  type="text"
                  value={task}
                  onChange={(e) => {
                    handleTaskChange(index, e.target.value)
                    if (errors.tasks) setErrors((prev) => ({ ...prev, tasks: '' }))
                  }}
                  placeholder={`รายการที่ ${index + 1}`}
                  className="flex-1 border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                />
                {formData.tasks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveTask(index)}
                    className="text-[#DC2626] text-xl w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 shrink-0"
                    aria-label="ลบรายการ"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
          {errors.tasks && <p className="text-[#DC2626] text-xs mt-2">{errors.tasks}</p>}
          {formData.tasks.length < 10 && (
            <button
              type="button"
              onClick={handleAddTask}
              className="mt-3 text-sm text-[#1E3A5F] font-semibold flex items-center gap-1 hover:underline"
            >
              + เพิ่มรายการ
            </button>
          )}
        </div>}

        {/* ไลฟ์สด — checklist */}
        {formData.department === 'ไลฟ์สด' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">Checklist 2 ชม.ก่อนขึ้นไลฟ์ <span className="text-[#DC2626]">*</span></p>
            <div className="space-y-2.5">
              {([
                { key: 'promo5', label: 'คิดโปรโมชั่น 5 โปรไม่ซ้ำ' },
                { key: 'reviewReply', label: 'ตอบรีวิวดาวลูกค้าในระบบ' },
                { key: 'chatReply', label: 'ตอบลูกค้าในแชท tiktok facebook openchat และช่องทางอื่นๆ' },
                { key: 'prepareForPack', label: 'เตรียมของส่งให้ทีมแพค' },
                { key: 'story1Post', label: 'ลง story 1 โพส' },
                { key: 'content1Clip', label: 'ลงคอนเทนต์ 1 คลิป' },
                { key: 'content1FBPost', label: 'ลงคอนเทนต์ 1 โพสลง FB' },
                { key: 'uniqueLiveLayout', label: 'จัดหน้าไลฟ์ไม่ซ้ำในแต่ละวัน' },
              ] as { key: keyof typeof liveChecklist; label: string }[]).map(({ key, label }) => (
                <label key={key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={liveChecklist[key]}
                    onChange={(e) => setLiveChecklist(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                  />
                  <span className="text-sm text-[#374151]">{label}</span>
                </label>
              ))}
            </div>
            {errors.liveChecklist && (
              <p className="text-[#DC2626] text-xs mt-2">{errors.liveChecklist}</p>
            )}
          </div>
        )}

        {/* ไลฟ์สด — ปุ่มขอสินค้าเร่งด่วน */}
        {formData.department === 'ไลฟ์สด' && (
          <Link href="/live-request" className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#DC2626] text-white font-bold text-sm shadow-sm">
            🚨 ขอสินค้าเร่งด่วนขณะไลฟ์สด
          </Link>
        )}

        {/* ไลฟ์สด / HR / ผู้จัดการไลฟ์สด — ปุ่มบทเรียนออนไลน์ */}
        {['ไลฟ์สด', 'บุคคล', 'ผู้จัดการไลฟ์สด'].includes(formData.department) && (
          <Link href="/live-lessons" className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-bold text-sm shadow-sm">
            📚 บทเรียนออนไลน์ + ข้อสอบ
          </Link>
        )}

        {/* การตลาด — checklist */}
        {formData.department === 'การตลาด' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">Checklist <span className="text-[#DC2626]">*</span></p>
            <div className="space-y-2.5">
              {([
                { key: 'newProductDiscount', label: 'สินค้าเข้าใหม่ทำส่วนลด 10%' },
                { key: 'tiktokAiPromo', label: 'กดโปรโมชั่น AI ใน TikTok Seller' },
                { key: 'topFiveProducts', label: 'จัดอันดับสินค้าขายดี 5 ชิ้น ในวันนี้ลงไลน์ 15.00 น.' },
              ] as { key: keyof typeof marketingChecklist; label: string }[]).map(({ key, label }) => (
                <label key={key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marketingChecklist[key]}
                    onChange={(e) => setMarketingChecklist(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                  />
                  <span className="text-sm text-[#374151]">{label}</span>
                </label>
              ))}
            </div>
            {errors.marketingChecklist && (
              <p className="text-[#DC2626] text-xs mt-2">{errors.marketingChecklist}</p>
            )}
          </div>
        )}

        {formData.department === 'ผู้จัดการหน้าร้าน' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">Checklist <span className="text-[#DC2626]">*</span></p>
            <div className="space-y-2.5">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storeManagerChecklist.postNewProduct}
                  onChange={(e) => setStoreManagerChecklist(prev => ({ ...prev, postNewProduct: e.target.checked }))}
                  className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                />
                <span className="text-sm text-[#374151]">โพสสินค้าเข้าร้านในเพจหน้าร้าน ทั้ง 3 เพจ วันละ 1 โพส</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storeManagerChecklist.postTournament}
                  onChange={(e) => setStoreManagerChecklist(prev => ({ ...prev, postTournament: e.target.checked }))}
                  className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                />
                <span className="text-sm text-[#374151]">โพสจัดงานแข่งอย่างน้อยวันละ 1-2 งาน</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storeManagerChecklist.postTournamentResult}
                  onChange={(e) => setStoreManagerChecklist(prev => ({ ...prev, postTournamentResult: e.target.checked }))}
                  className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                />
                <span className="text-sm text-[#374151]">โพสผลการแข่งขันอย่างน้อยวันละ 1 โพสลงเพจ</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storeManagerChecklist.genAiUsed}
                  onChange={(e) => setStoreManagerChecklist(prev => ({ ...prev, genAiUsed: e.target.checked }))}
                  className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                />
                <span className="text-sm text-[#374151]">
                  ยืนยันว่าได้ใช้ Gen AI
                  <span className="block text-xs text-gray-400 mt-0.5">ห้ามให้ AI จับได้ว่าใช้ AI ในแพลทฟอร์มต่างๆ</span>
                </span>
              </label>
            </div>
            {errors.storeManagerChecklist && (
              <p className="text-[#DC2626] text-xs mt-2">{errors.storeManagerChecklist}</p>
            )}
          </div>
        )}

        {formData.department === 'ผู้จัดการไลฟ์สด' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">Checklist รายวัน <span className="text-[#DC2626]">*</span></p>
            <div className="space-y-2.5">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={liveManagerChecklist.callLowRoi}
                  onChange={(e) => setLiveManagerChecklist(prev => ({ ...prev, callLowRoi: e.target.checked }))}
                  className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                />
                <span className="text-sm text-[#374151]">เรียกคุยพนักงานไลฟ์สดที่ได้ roi ต่ำกว่า 15 รายคน</span>
              </label>
            </div>
            {(errors as Record<string, string>).liveManagerChecklist && (
              <p className="text-[#DC2626] text-xs mt-2">{(errors as Record<string, string>).liveManagerChecklist}</p>
            )}
            <div className="mt-3 pt-3 border-t border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#374151] mb-1">แนบรูป (เซลฟี่กับพนักงานลดความตึงเครียด) <span className="text-[#DC2626]">*</span> <span className="font-normal text-gray-400">1–4 รูป</span></p>
              <button type="button" onClick={openLMHistory} className="text-xs text-[#1E3A5F] underline mb-2 block">📋 ดูประวัติการส่งรูป</button>
              {(errors as Record<string, string>).liveManagerImage && (
                <p className="text-[#DC2626] text-xs mb-2">{(errors as Record<string, string>).liveManagerImage}</p>
              )}
              <div className="grid grid-cols-2 gap-2 mb-2">
                {liveManagerImages.map((img, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-[#E2E8F0] aspect-square">
                    <img src={img} alt={`รูป ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setLiveManagerImages((prev) => prev.filter((_, i) => i !== idx)); setLiveManagerReported(false) }}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/50 text-white text-xs flex items-center justify-center"
                    >✕</button>
                  </div>
                ))}
                {liveManagerImages.length < 4 && (
                  <label className="flex flex-col items-center justify-center cursor-pointer border-2 border-dashed border-[#E2E8F0] rounded-xl aspect-square hover:border-[#1E3A5F]/40 transition-colors">
                    <span className="text-2xl">📷</span>
                    <span className="text-xs text-gray-400 mt-1">เพิ่มรูป</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        setLiveManagerReported(false)
                        const reader = new FileReader()
                        reader.onload = (ev) => {
                          const img = new Image()
                          img.onload = () => {
                            const MAX = 800
                            let w = img.width, h = img.height
                            if (w > MAX || h > MAX) {
                              if (w > h) { h = Math.round((h * MAX) / w); w = MAX }
                              else { w = Math.round((w * MAX) / h); h = MAX }
                            }
                            const canvas = document.createElement('canvas')
                            canvas.width = w; canvas.height = h
                            canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
                            const compressed = canvas.toDataURL('image/jpeg', 0.7)
                            setLiveManagerImages((prev) => [...prev, compressed])
                          }
                          img.src = ev.target!.result as string
                        }
                        reader.readAsDataURL(file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
              </div>
              {liveManagerImages.length > 0 && (
                <button
                  type="button"
                  disabled={liveManagerReporting}
                  onClick={async () => {
                    setLiveManagerReporting(true)
                    try {
                      const res = await fetch('/api/live-manager-report', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ images: liveManagerImages, nickname: formData.nickname }),
                      })
                      if (res.ok) {
                        setLiveManagerReported(true)
                      } else {
                        const d = await res.json()
                        alert(d.error || 'ส่ง LINE ไม่สำเร็จ กรุณาลองใหม่')
                      }
                    } catch (err) {
                      alert('เกิดข้อผิดพลาด: ' + (err instanceof Error ? err.message : String(err)))
                    } finally {
                      setLiveManagerReporting(false)
                    }
                  }}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition-colors ${liveManagerReported ? 'bg-[#16A34A] text-white' : 'bg-[#1E3A5F] text-white active:bg-[#1E3A5F]/80'} disabled:opacity-50`}
                >
                  {liveManagerReporting ? 'กำลังส่ง...' : liveManagerReported ? '✓ ส่งรูปแล้ว' : `📤 รายงาน (${liveManagerImages.length} รูป)`}
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── Department-specific fields ── */}

        {/* ผู้จัดการหน้าร้าน — โพสงานแข่ง Facebook */}
        {formData.department === 'ผู้จัดการหน้าร้าน' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">
              📢 โพสงานแข่ง Facebook
              <span className="ml-2 text-xs font-normal text-gray-400">(ถ้ามี — ไม่บังคับ)</span>
            </p>
            <div className="flex flex-col gap-3">
              <div className="space-y-2">
                {smActivities.map((act, i) => (
                  <div key={i} className="bg-[#F5F6F8] rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#374151]">กิจกรรมที่ {i + 1}</span>
                      {smActivities.length > 1 && (
                        <button type="button" onClick={() => removeSmActivity(i)}
                          className="text-xs text-[#DC2626] font-semibold">ลบ</button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={act.activityName}
                      onChange={(e) => updateSmActivity(i, 'activityName', e.target.value)}
                      placeholder="ชื่อกิจกรรม"
                      className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                    <input
                      type="url"
                      value={act.facebookUrl}
                      onChange={(e) => updateSmActivity(i, 'facebookUrl', e.target.value)}
                      placeholder="ลิ้งโพส Facebook (ถ้ามี)"
                      className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={act.eventDate}
                        onChange={(e) => updateSmActivity(i, 'eventDate', e.target.value)}
                        className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                      />
                      <input
                        type="time"
                        value={act.startTime}
                        onChange={(e) => updateSmActivity(i, 'startTime', e.target.value)}
                        className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                      />
                    </div>
                  </div>
                ))}
              </div>
              {smActivities.length < 10 && (
                <button type="button" onClick={addSmActivity}
                  className="w-full py-2.5 rounded-xl border-2 border-dashed border-[#E2E8F0] text-sm font-semibold text-[#1E3A5F] hover:border-[#1E3A5F] transition-colors">
                  + เพิ่มกิจกรรม ({smActivities.length}/10)
                </button>
              )}
              {smActivities.some(a => a.eventDate) && (
                <p className="text-[11px] text-[#1E3A5F] bg-[#1E3A5F]/5 rounded-lg px-3 py-1.5">
                  ✓ ข้อมูลนี้จะบันทึกเป็นปฏิทินงานแข่งในระบบ Admin
                </p>
              )}
            </div>
          </div>
        )}

        {/* ระบบเบิกจ่าย — บัญชี / ธุรการ / บุคคล / การตลาด / Creative */}
        {['บัญชี&การเงิน', 'ธุรการ', 'บุคคล', 'การตลาด', 'Creative', 'Sales Admin'].includes(formData.department) && (
          <Link
            href="/disbursement"
            className="flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-2xl p-4 hover:bg-orange-100 transition-colors"
          >
            <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              💸
            </div>
            <div>
              <p className="text-sm font-bold text-orange-800">ระบบเบิกจ่าย</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {formData.department === 'สต๊อค&จัดซื้อ'
                  ? 'ยืนยันสั่งซื้อ · รายการที่บัญชีอนุมัติแล้ว'
                  : 'ติดตามการเบิกจ่าย · ดำเนินการแต่ละขั้นตอน'}
              </p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-orange-600 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* บัญชี — ลิงก์ใบกำกับภาษี */}
        {formData.department === 'บัญชี&การเงิน' && (
          <Link
            href="/tax-invoice"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🧾
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">รวมใบกำกับภาษีซื้อ (เฉพาะของบอส)</p>
              <p className="text-xs text-gray-400 mt-0.5">อัปโหลดใบกำกับ → สรุป VAT ซื้อรายเดือน</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {formData.department === 'บัญชี&การเงิน' && (
          <Link
            href="/workflow"
            className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 hover:bg-emerald-100 transition-colors"
          >
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              📋
            </div>
            <div>
              <p className="text-sm font-bold text-emerald-800">Workflow รายวัน</p>
              <p className="text-xs text-gray-400 mt-0.5">บันทึกการขาย · บันทึกการซื้อ · ค้นเอกสาร</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-emerald-600 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {formData.department === 'บัญชี&การเงิน' && (
          <Link
            href="/workflow-monthly"
            className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-2xl p-4 hover:bg-indigo-100 transition-colors"
          >
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              📅
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-800">Workflow รายเดือน</p>
              <p className="text-xs text-gray-400 mt-0.5">เงินเดือน · VAT · ประกันสังคม · ปิดงบ</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-indigo-600 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {formData.department === 'บัญชี&การเงิน' && (
          <Link
            href="/workflow-yearly"
            className="flex items-center gap-3 bg-purple-50 border border-purple-200 rounded-2xl p-4 hover:bg-purple-100 transition-colors"
          >
            <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🗓️
            </div>
            <div>
              <p className="text-sm font-bold text-purple-800">Workflow รายปี</p>
              <p className="text-xs text-gray-400 mt-0.5">ภาษีนิติบุคคล · งบการเงิน · ประกันสังคม</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-purple-600 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* ไลฟ์สด — Blacklist ลูกค้า */}
        {formData.department === 'ไลฟ์สด' && (
          <Link
            href="/blacklist"
            className="flex items-center gap-3 bg-[#DC2626]/5 border border-[#DC2626]/20 rounded-2xl p-4 hover:bg-[#DC2626]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#DC2626] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🚫
            </div>
            <div>
              <p className="text-sm font-bold text-[#DC2626]">แจ้งรายชื่อ Blacklist ลูกค้า</p>
              <p className="text-xs text-gray-400 mt-0.5">บันทึกลูกค้าที่ต้องระวัง พร้อมรูปหลักฐาน</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#DC2626] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {VIP_BIRTHDAY_DEPTS.includes(formData.department) && (
          <Link
            href="/vip-birthday/index.html"
            className="flex items-center gap-3 bg-[#534AB7]/5 border border-[#534AB7]/20 rounded-2xl p-4 hover:bg-[#534AB7]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#534AB7] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🎂
            </div>
            <div>
              <p className="text-sm font-bold text-[#534AB7]">VIP Birthday 📈</p>
              <p className="text-xs text-gray-400 mt-0.5">จัดการข้อมูลวันเกิดลูกค้า VIP</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#534AB7] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {formData.department === 'ผู้จัดการไลฟ์สด' && (
          <Link
            href="/manager"
            target="_blank"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              📊
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">ดูรายงานการตลาดวันนี้</p>
              <p className="text-xs text-gray-400 mt-0.5">ข้อมูล ROI, ยอดขาย และช่องไลฟ์สดทั้งหมด</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}



        {formData.department === 'บุคคล' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">Checklist รายสัปดาห์ <span className="text-[#DC2626]">*</span></p>
            <div className="space-y-2.5">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hrChecklist.interviewNewStaff}
                  onChange={(e) => setHrChecklist(prev => ({ ...prev, interviewNewStaff: e.target.checked }))}
                  className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                />
                <span className="text-sm text-[#374151]">สัมภาษณ์พนักงานใหม่ อย่างน้อยอาทิตย์ละ 2 คน</span>
              </label>
            </div>
            {(errors as Record<string, string>).hrChecklist && (
              <p className="text-[#DC2626] text-xs mt-2">{(errors as Record<string, string>).hrChecklist}</p>
            )}
            <div className="mt-3 pt-3 border-t border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#374151] mb-1">แนบรูป <span className="text-[#DC2626]">*</span></p>
              <button type="button" onClick={openHRHistory} className="text-xs text-[#1E3A5F] underline mb-2 block">📋 ดูประวัติการส่งรูป</button>
              {(errors as Record<string, string>).hrImage && (
                <p className="text-[#DC2626] text-xs mb-2">{(errors as Record<string, string>).hrImage}</p>
              )}
              <div className="grid grid-cols-2 gap-2 mb-2">
                {hrImages.map((img, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-[#E2E8F0] aspect-square">
                    <img src={img} alt={`รูป ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setHrImages((prev) => prev.filter((_, i) => i !== idx)); setHrReported(false) }}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/50 text-white text-xs flex items-center justify-center"
                    >✕</button>
                  </div>
                ))}
                {hrImages.length < 4 && (
                  <label className="flex flex-col items-center justify-center cursor-pointer border-2 border-dashed border-[#E2E8F0] rounded-xl aspect-square hover:border-[#1E3A5F]/40 transition-colors">
                    <span className="text-2xl">📷</span>
                    <span className="text-xs text-gray-400 mt-1">เพิ่มรูป</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        setHrReported(false)
                        const reader = new FileReader()
                        reader.onload = (ev) => {
                          const img = new Image()
                          img.onload = () => {
                            const MAX = 800
                            let w = img.width, h = img.height
                            if (w > MAX || h > MAX) {
                              if (w > h) { h = Math.round((h * MAX) / w); w = MAX }
                              else { w = Math.round((w * MAX) / h); h = MAX }
                            }
                            const canvas = document.createElement('canvas')
                            canvas.width = w; canvas.height = h
                            canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
                            const compressed = canvas.toDataURL('image/jpeg', 0.7)
                            setHrImages((prev) => [...prev, compressed])
                          }
                          img.src = ev.target!.result as string
                        }
                        reader.readAsDataURL(file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
              </div>
              {hrImages.length > 0 && (
                <button
                  type="button"
                  disabled={hrReporting}
                  onClick={async () => {
                    setHrReporting(true)
                    try {
                      const res = await fetch('/api/hr-report', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ images: hrImages, nickname: formData.nickname }),
                      })
                      if (res.ok) {
                        setHrReported(true)
                      } else {
                        const d = await res.json()
                        alert(d.error || 'ส่ง LINE ไม่สำเร็จ กรุณาลองใหม่')
                      }
                    } catch (err) {
                      alert('เกิดข้อผิดพลาด: ' + (err instanceof Error ? err.message : String(err)))
                    } finally {
                      setHrReporting(false)
                    }
                  }}
                  className={`w-full py-2 rounded-xl text-xs font-semibold transition-colors ${hrReported ? 'bg-[#16A34A] text-white' : 'bg-[#1E3A5F] text-white active:bg-[#1E3A5F]/80'} disabled:opacity-50`}
                >
                  {hrReporting ? 'กำลังส่ง...' : hrReported ? '✓ ส่งรูปแล้ว' : `📤 รายงาน (${hrImages.length} รูป)`}
                </button>
              )}
            </div>
          </div>
        )}

        {formData.department === 'บุคคล' && (
          <Link
            href="/hr-system"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              👥
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">ระบบทรัพยากรบุคคล</p>
              <p className="text-xs text-gray-400 mt-0.5">จัดการเอกสาร HR, อบรม, นโยบาย</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {formData.department === 'บุคคล' && (
          <Link
            href="/leave"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🏖️
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">ระบบขอแจ้งลา</p>
              <p className="text-xs text-gray-400 mt-0.5">ยื่นคำขอลา, ดูสิทธิ์, ติดตามสถานะ</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {(formData.department === 'บุคคล' || formData.department === 'ผู้จัดการไลฟ์สด') && (
          <Link
            href="/evidence"
            target="_blank"
            className="flex items-center gap-3 bg-[#DC2626]/5 border border-[#DC2626]/20 rounded-2xl p-4 hover:bg-[#DC2626]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#DC2626] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              📋
            </div>
            <div>
              <p className="text-sm font-bold text-[#DC2626]">หลักฐานรอลงทัณฑ์</p>
              <p className="text-xs text-gray-400 mt-0.5">บันทึกและดาวน์โหลดหลักฐาน</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#DC2626] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {formData.department === 'บุคคล' && (
          <Link
            href="/live-lessons/admin"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🎓
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">Admin — จัดการบทเรียน/ข้อสอบ</p>
              <p className="text-xs text-gray-400 mt-0.5">เพิ่ม แก้ไข บทเรียนและคำถามข้อสอบ</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {PROMO_THRESHOLD_DEPTS.includes(formData.department) && (
          <Link
            href="/promo-threshold"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🎁
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">โปรซื้อครบ</p>
              <p className="text-xs text-gray-400 mt-0.5">แจ้งโปรซื้อครบสินค้า พร้อมรูปและช่วงเดือน</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {PROMO_LIST_DEPTS.includes(formData.department) && (
          <Link
            href="/promo-list"
            className="flex items-center gap-3 bg-[#16A34A]/5 border border-[#16A34A]/20 rounded-2xl p-4 hover:bg-[#16A34A]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#16A34A] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              📋
            </div>
            <div>
              <p className="text-sm font-bold text-[#16A34A]">รายการโปรซื้อครบ 📈</p>
              <p className="text-xs text-gray-400 mt-0.5">ดูโปรที่ Admin อนุมัติแล้ว</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#16A34A] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* ผู้จัดการหน้าร้าน — Match Making TCG */}
        {TCG_DEPTS.includes(formData.department) && (
          <Link
            href="/tcg"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl shrink-0 overflow-hidden">
              <img src="/IMG_3291.JPG" alt="GAP7 Card Shop" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">Match Making TCG</p>
              <p className="text-xs text-gray-400 mt-0.5">จับคู่เกมการ์ด — gap7card 9 โต๊ะ</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* ผู้จัดการหน้าร้าน — Swiss Round */}
        {TCG_DEPTS.includes(formData.department) && (
          <Link
            href="/swiss"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🏆
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">Swiss Round</p>
              <p className="text-xs text-gray-400 mt-0.5">ทัวร์นาเมนต์แบบสากล — gap7card</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* ผู้จัดการหน้าร้าน — ระบบจัดการหน้าร้าน */}
        {TCG_DEPTS.includes(formData.department) && (
          <Link
            href="/store-management"
            className="flex items-center gap-3 bg-[#16A34A]/5 border border-[#16A34A]/20 rounded-2xl p-4 hover:bg-[#16A34A]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#16A34A] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">🏪</div>
            <div>
              <p className="text-sm font-bold text-[#16A34A]">ระบบจัดการหน้าร้าน</p>
              <p className="text-xs text-gray-400 mt-0.5">เลือกร้าน แล้วเข้าระบบทัวร์นาเมนต์</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#16A34A] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* ไลฟ์สด — เมนู "ลง KPI" */}
        {formData.department === 'ไลฟ์สด' && (
          <div className="rounded-2xl overflow-hidden border border-[#1E3A5F]/20">
            <button
              type="button"
              onClick={() => setShowKpiMenu(p => !p)}
              className="w-full flex items-center gap-3 bg-[#1E3A5F]/5 p-4 hover:bg-[#1E3A5F]/10 transition-colors"
            >
              <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                📋
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-[#1E3A5F]">ลง KPI</p>
                <p className="text-xs text-gray-400 mt-0.5">ประวัติ KPI และรายงานการขาย</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 text-[#1E3A5F] ml-auto shrink-0 transition-transform ${showKpiMenu ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            {showKpiMenu && (
              <div className="border-t border-[#1E3A5F]/10 divide-y divide-[#E2E8F0]">
                <Link href="/kpi-history" className="flex items-center gap-3 bg-white p-4 hover:bg-[#1E3A5F]/5 transition-colors">
                  <div className="w-9 h-9 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-base">
                    📅
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#1E3A5F]">ประวัติ KPI ของฉัน</p>
                    <p className="text-xs text-gray-400 mt-0.5">ดูย้อนหลังรายเดือน — checklist / งานที่ทำ</p>
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link href="/live-report" className="flex items-center gap-3 bg-white p-4 hover:bg-green-50 transition-colors">
                  <div className="w-9 h-9 bg-[#16A34A] rounded-xl flex items-center justify-center shrink-0 text-white text-base">
                    📊
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#16A34A]">รายงานการขาย-ของแถม</p>
                    <p className="text-xs text-gray-400 mt-0.5">บันทึกยอดขายสินค้าและของแถมรายวัน</p>
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#16A34A] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* ไลฟ์สด / sale admin — ลิงก์ขอสินค้า */}
        {LIVE_DEPTS.includes(formData.department) && (
          <Link
            href="/request"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              📦
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">ขอสินค้าสำหรับไลฟ์ 📈</p>
              <p className="text-xs text-gray-400 mt-0.5">แนบรูปสินค้าและรายละเอียด → Admin อนุมัติ</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* เว็บไซต์ประกาศ */}
        {formData.department && (
          <Link
            href={process.env.NEXT_PUBLIC_ANNOUNCEMENTS_URL || '/announcements'}
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              📢
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">เว็บไซต์ประกาศ</p>
              <p className="text-xs text-gray-400 mt-0.5">ประกาศสำคัญ + สินค้าเข้า</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* ไลฟ์สด / ธุรการ — Pre-Order */}
        {['ไลฟ์สด', 'ธุรการ'].includes(formData.department) && (
          <Link
            href="/preorder"
            className="flex items-center gap-3 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-2xl p-4 hover:bg-[#1E3A5F]/10 transition-colors"
          >
            <div className="w-10 h-10 bg-[#1E3A5F] rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              🛍️
            </div>
            <div>
              <p className="text-sm font-bold text-[#1E3A5F]">Pre-Order 📈</p>
              <p className="text-xs text-gray-400 mt-0.5">สั่งจองสินค้าล่วงหน้าก่อนปิดรับออเดอร์</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}

        {/* Sales Admin — quick links */}
        {formData.department === 'Sales Admin' && (
          <div className="space-y-2">
            <Link
              href="/tournament-promo"
              className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 hover:bg-amber-100 transition-colors"
            >
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                📢
              </div>
              <div>
                <p className="text-sm font-bold text-amber-800">แจ้งโปรโมงานแข่ง+เอกสาร</p>
                <p className="text-xs text-gray-400 mt-0.5">ส่งรูปโปรโมชั่น/เอกสารไปยังกลุ่มงานแข่ง</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-500 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        )}
        {/* Sales Admin — ยอดขาย */}
        {formData.department === 'Sales Admin' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
            <p className="text-sm font-bold text-[#1E3A5F]">ข้อมูลการขาย</p>
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-2">ยอดขายวันนี้</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  value={extra.salesAmount}
                  onChange={(e) => setExtra({ salesAmount: e.target.value })}
                  placeholder="0"
                  className={inputClass + ' pr-10'}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">บาท</span>
              </div>
            </div>
          </div>
        )}

        {/* Creative — ปุ่มผลิตคอนเทนต์ */}
        {formData.department === 'Creative' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <a
              href="/content-production"
              className="w-full py-2.5 rounded-xl text-sm font-semibold border border-[#1E3A5F] text-[#1E3A5F] bg-white text-center block hover:bg-[#1E3A5F] hover:text-white transition-colors"
            >
              ผลิตคอนเทนต์ →
            </a>
          </div>
        )}

        {/* Creative Checklist */}
        {formData.department === 'Creative' && (
          <div className="grid grid-cols-2 gap-3 items-start">
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-sm font-semibold text-[#374151] mb-3">Checklist <span className="text-[#DC2626]">*</span></p>
              <div className="space-y-2.5">
                {[
                  { key: 'prepare', label: '30 นาที เตรียมตัว' },
                  { key: 'shootClip', label: '3 ชม. 30 นาที ถ่ายคลิป (ห้ามนั่งที่โต๊ะ)' },
                  { key: 'breakTime', label: '1 ชม. พักเบรค' },
                  { key: 'editClip', label: '3 ชม. 30 นาที ตัดคลิปและงานอื่นๆ' },
                  { key: 'reportResult', label: '30 นาที เตรียงานและรายงานผล' },
                ].map(item => (
                  <label key={item.key} className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={creativeChecklist[item.key as keyof typeof creativeChecklist]}
                      onChange={e => setCreativeChecklist(prev => ({ ...prev, [item.key]: e.target.checked }))}
                      className="w-4 h-4 mt-0.5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer shrink-0"
                    />
                    <span className="text-xs text-[#374151] leading-snug">{item.label}</span>
                  </label>
                ))}
              </div>
              {errors.creativeChecklist && <p className="text-[#DC2626] text-xs mt-2">{errors.creativeChecklist}</p>}
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-sm font-semibold text-[#374151] mb-3">Checklist รายเดือน</p>
              <div className="space-y-2.5">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={creativeMonthlyChecklist.openchatActivity}
                    onChange={e => setCreativeMonthlyChecklist(prev => ({ ...prev, openchatActivity: e.target.checked }))}
                    className="w-4 h-4 mt-0.5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer shrink-0"
                  />
                  <span className="text-xs text-[#374151] leading-snug">แจกซองทำกิจกรรมใน openchat อาทิตย์ละ 1 ครั้ง (เดือนละ 4 ครั้ง)</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Creative */}
        {formData.department === 'Creative' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-bold text-[#1E3A5F] mb-3">
              ลิ้งคลิปที่ทำเสร็จวันนี้
              <span className="text-xs font-normal text-gray-400 ml-2">
                ({extra.clipLinks.filter((l) => l.trim()).length}/{extra.clipLinks.length} คลิป)
              </span>
            </p>
            <div className="space-y-2">
              {extra.clipLinks.map((link, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <span className="text-xs text-gray-400 w-5 text-right shrink-0">{i + 1}.</span>
                  <input
                    type="url"
                    value={link}
                    onChange={(e) => handleClipLinkChange(i, e.target.value)}
                    placeholder="https://..."
                    className="flex-1 border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                  />
                  {extra.clipLinks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveClipLink(i)}
                      className="text-[#DC2626] text-xl w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 shrink-0"
                      aria-label="ลบลิ้งค์"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
            {extra.clipLinks.length < 10 && (
              <button
                type="button"
                onClick={handleAddClipLink}
                className="mt-3 text-sm text-[#1E3A5F] font-semibold hover:underline"
              >
                + เพิ่มลิ้งคลิป
              </button>
            )}
          </div>
        )}

        {/* การตลาด — ตาราง metrics (แถว=ช่อง, คอลัมน์=metrics) */}
        {formData.department === 'การตลาด' && (formData.bestRoiChannel || channelRows.length > 0) && (() => {
          type MetricKey = 'liveStaffName' | 'adsCost' | 'grossRevenue' | 'roi' | 'costPerOrder' | 'costPer10SecView' | 'avgViewDuration' | 'newFollowers' | 'liveHours'
          const COLS: { key: MetricKey; label: string; unit: string; type: string }[] = [
            { key: 'liveStaffName',    label: 'พนักงาน', unit: '',     type: 'text'   },
            { key: 'adsCost',          label: 'ads',      unit: 'บาท',  type: 'number' },
            { key: 'grossRevenue',     label: 'รายได้',   unit: 'บาท',  type: 'number' },
            { key: 'roi',              label: 'ROI',      unit: 'บาท',  type: 'number' },
            { key: 'costPerOrder',     label: '/order',   unit: 'บาท',  type: 'number' },
            { key: 'costPer10SecView', label: '/10วิ',   unit: 'บาท',  type: 'number' },
            { key: 'avgViewDuration',  label: 'ดูเฉลี่ย', unit: 'วิ',   type: 'number' },
            { key: 'newFollowers',     label: 'ติดตาม',  unit: 'user', type: 'number' },
            { key: 'liveHours',        label: 'ชม.',      unit: 'ชม.',  type: 'number' },
          ]
          const renderCell = (value: string, onChange: (v: string) => void, type: string) => (
            <input
              type={type}
              min={type === 'number' ? '0' : undefined}
              value={value}
              onChange={e => onChange(e.target.value)}
              className="w-full text-xs text-center bg-transparent outline-none border-b border-gray-200 focus:border-[#1E3A5F] py-1.5 placeholder-gray-300"
              placeholder={type === 'number' ? '0' : '-'}
            />
          )
          return (
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <p className="text-sm font-bold text-[#1E3A5F] px-4 pt-4 pb-2">📊 ข้อมูล metrics แต่ละช่อง</p>
              <div className="overflow-x-auto">
                <table className="text-xs border-collapse" style={{ width: 'max-content', minWidth: '100%' }}>
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F5F6F8]">
                      <th className="sticky left-0 z-10 bg-[#F5F6F8] px-3 py-2 text-left font-semibold text-[#374151] whitespace-nowrap" style={{ minWidth: 88 }}>ช่อง</th>
                      {COLS.map(c => (
                        <th key={c.key} className="px-2 py-2 text-center font-semibold text-[#374151] whitespace-nowrap" style={{ minWidth: c.key === 'liveStaffName' ? 72 : 60 }}>
                          {c.label}
                          {c.unit && <span className="block text-[10px] font-normal text-gray-400">{c.unit}</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {formData.bestRoiChannel && (
                      <tr className="bg-green-50 border-b border-green-100">
                        <td className="sticky left-0 z-10 bg-green-50 px-3 py-2 font-semibold text-green-700 whitespace-nowrap" style={{ minWidth: 88 }}>
                          <span className="block leading-tight">⭐ {formData.bestRoiChannel}</span>
                          {bestRoiEntry.shift && (
                            <span className={`block text-[10px] font-semibold mt-0.5 ${bestRoiEntry.shift === 'เช้า' ? 'text-amber-500' : 'text-indigo-500'}`}>
                              {bestRoiEntry.shift === 'เช้า' ? '🌅 เช้า' : '🌙 บ่าย'}
                            </span>
                          )}
                        </td>
                        {COLS.map(c => (
                          <td key={c.key} className="px-1 py-1">
                            {renderCell(
                              bestRoiEntry[c.key],
                              v => setBestRoiEntry(prev => ({ ...prev, [c.key]: v })),
                              c.type
                            )}
                          </td>
                        ))}
                      </tr>
                    )}
                    {channelRows.map((row, idx) => {
                      const bg = idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F6F8]/60'
                      return (
                        <tr key={row.id} className={`${bg} border-b border-[#E2E8F0]`}>
                          <td className={`sticky left-0 z-10 ${bg} px-3 py-2 font-medium text-[#374151] whitespace-nowrap`} style={{ minWidth: 88 }}>
                            <span className="block leading-tight">{row.channel}</span>
                            <span className={`block text-[10px] font-semibold mt-0.5 ${row.shift === 'เช้า' ? 'text-amber-500' : 'text-indigo-500'}`}>
                              {row.shift === 'เช้า' ? '🌅 เช้า' : '🌙 บ่าย'}
                            </span>
                          </td>
                          {COLS.map(c => (
                            <td key={c.key} className="px-1 py-1">
                              {renderCell(
                                row[c.key],
                                v => setChannelRows(prev => prev.map(r => r.id === row.id ? { ...r, [c.key]: v } : r)),
                                c.type
                              )}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })()}

        {/* แพค — quick links */}
        {formData.department === 'แพค' && (
          <div className="space-y-2">
            <Link
              href="/tournament-promo"
              className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 hover:bg-amber-100 transition-colors"
            >
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
                📢
              </div>
              <div>
                <p className="text-sm font-bold text-amber-800">แจ้งโปรโมงานแข่ง+เอกสาร</p>
                <p className="text-xs text-gray-400 mt-0.5">ส่งรูปโปรโมชั่น/เอกสารไปยังกลุ่มงานแข่ง</p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-500 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        )}
        {/* แพค */}
        {formData.department === 'แพค' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-bold text-[#1E3A5F] mb-3">ยอดการแพควันนี้</p>
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-2">
                จำนวนชิ้นที่แพคได้
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  value={extra.packCount}
                  onChange={(e) => setExtra({ packCount: e.target.value })}
                  placeholder="0"
                  className={inputClass + ' pr-10'}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  ชิ้น
                </span>
              </div>
            </div>
          </div>
        )}
        {formData.department === 'แพค' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">Checklist <span className="text-[#DC2626]">*</span></p>
            <div className="space-y-2.5">
              {([
                { key: 'restockSchedule', label: 'เติม stock ทุกๆ 11.30 น. และ 16.30 น. ของทุกวัน' },
                { key: 'cleanWarehouse', label: 'ทำความสะอาดคลังสินค้าสม่ำเสมอ' },
                { key: 'organizeShelf', label: 'จัดชั้นวางให้สวยงาม' },
              ] as { key: keyof typeof packChecklist; label: string }[]).map(({ key, label }) => (
                <label key={key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={packChecklist[key]}
                    onChange={(e) => setPackChecklist(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                  />
                  <span className="text-sm text-[#374151]">{label}</span>
                </label>
              ))}
            </div>
            {errors.packChecklist && (
              <p className="text-[#DC2626] text-xs mt-2">{errors.packChecklist}</p>
            )}
          </div>
        )}
        {formData.department === 'สต๊อค&จัดซื้อ' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">Checklist <span className="text-[#DC2626]">*</span></p>
            <div className="space-y-2.5">
              {([
                { key: 'newStockFirst', label: 'หากมีสินค้าเข้าใหม่ จะต้องลงระบบเป็นอันดับแรก (ละทิ้งงานอื่นๆ)' },
              ] as { key: keyof typeof stockChecklist; label: string }[]).map(({ key, label }) => (
                <label key={key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stockChecklist[key]}
                    onChange={(e) => setStockChecklist(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                  />
                  <span className="text-sm text-[#374151]">{label}</span>
                </label>
              ))}
            </div>
            {errors.stockChecklist && (
              <p className="text-[#DC2626] text-xs mt-2">{errors.stockChecklist}</p>
            )}
          </div>
        )}
        {/* กองหลัง — แจ้งโปรโมงานแข่ง (ทุกแผนกที่ยังไม่มีปุ่มแยก) */}
        {(['ธุรการ', 'บัญชี&การเงิน', 'บุคคล', 'ผู้จัดการไลฟ์สด', 'ผู้จัดการหน้าร้าน', 'กฎหมาย', 'Audit'] as string[]).includes(formData.department) && (
          <Link
            href="/tournament-promo"
            className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 hover:bg-amber-100 transition-colors"
          >
            <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center shrink-0 text-white text-lg">
              📢
            </div>
            <div>
              <p className="text-sm font-bold text-amber-800">แจ้งโปรโมงานแข่ง+เอกสาร</p>
              <p className="text-xs text-gray-400 mt-0.5">ส่งรูปโปรโมชั่น/เอกสารไปยังกลุ่มงานแข่ง</p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-500 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}
        {formData.department === 'ธุรการ' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-[#374151] mb-3">Checklist <span className="text-[#DC2626]">*</span></p>
            <div className="space-y-2.5">
              {([
                { key: 'storeDocs', label: 'จัดเก็บเอกสาร' },
                { key: 'checkDocInOut', label: 'ตรวจเอกสารเข้า-ออก' },
                { key: 'followUpDocs', label: 'ติดตามเอกสารค้างแต่ละแผนก' },
                { key: 'checkEquipment', label: 'ตรวจอุปกรณ์สำนักงาน' },
                { key: 'dailyExpenses', label: 'รวมรายจ่ายทั้งหมดในบริษัทต่อวัน' },
              ] as { key: keyof typeof thurakarnChecklist; label: string }[]).map(({ key, label }) => (
                <label key={key} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={thurakarnChecklist[key]}
                    onChange={(e) => setThurakarnChecklist(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="w-5 h-5 rounded border-[#E2E8F0] accent-[#1E3A5F] cursor-pointer"
                  />
                  <span className="text-sm text-[#374151]">{label}</span>
                </label>
              ))}
            </div>
            {errors.thurakarnChecklist && (
              <p className="text-[#DC2626] text-xs mt-2">{errors.thurakarnChecklist}</p>
            )}
          </div>
        )}


        <Link
          href="/meeting-report"
          target="_blank"
          className="flex items-center gap-2.5 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-xl px-3 py-2.5 hover:bg-[#1E3A5F]/10 transition-colors"
        >
          <div className="w-8 h-8 bg-[#1E3A5F] rounded-lg flex items-center justify-center shrink-0 text-white text-sm">
            📝
          </div>
          <div>
            <p className="text-xs font-bold text-[#1E3A5F]">รายงานการประชุม</p>
            <p className="text-[10px] text-gray-400 mt-0.5">บันทึกและส่งรายงานให้ทีมงาน</p>
          </div>
          <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>

        {/* Obstacles — hidden for ไลฟ์สด (handled in custom card above) */}
        {formData.department !== 'ไลฟ์สด' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-[#374151] mb-2">
              อุปสรรคที่เจอวันนี้
              <span className="text-xs font-normal text-gray-400 ml-2">(ไม่บังคับ)</span>
            </label>
            <textarea
              value={formData.obstacles}
              onChange={(e) => setFormData((prev) => ({ ...prev, obstacles: e.target.value }))}
              placeholder="อธิบายอุปสรรคที่พบ หากมี"
              rows={3}
              className="w-full border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] resize-none"
            />
          </div>
        )}


        <Link
          href="/equipment"
          target="_blank"
          className="flex items-center gap-2 border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-gray-500 hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition-colors"
        >
          <span>🔧</span>
          <span>แจ้งเบิกทุกอย่าง (ลัง/สินค้า/ค่าads/เสีย/เบิก/ซ่อม และอื่นๆ)</span>
          <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>

        {/* Submit */}
        <button
          type="button"
          onClick={handleSaveDraft}
          className="w-full border-2 border-[#1E3A5F] text-[#1E3A5F] py-3.5 rounded-xl font-bold text-base active:opacity-80"
        >
          บันทึกชั่วคราว
        </button>
        <button
          type="button"
          onClick={handleSubmitClick}
          className="w-full bg-[#1E3A5F] text-white py-4 rounded-xl font-bold text-base shadow-md active:opacity-90"
        >
          ตรวจสอบและส่งข้อมูล
        </button>

        <div className="text-center">
          <Link href="/complaint" className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2">
            ร้องเรียนด้านการทำงานร่วมกัน
          </Link>
        </div>
      </div>

      {/* Draft saved toast */}
      {draftSaved && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-[#1E3A5F] text-white text-sm font-semibold px-5 py-3 rounded-full shadow-lg z-50">
          บันทึกแบบร่างแล้ว ✓
        </div>
      )}

      {/* Code Verification Modal */}
      {formData.department && !codeVerified && pageState === 'form' && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xs shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="bg-[#1E3A5F] text-white px-5 py-4 text-center">
              <div className="text-2xl mb-1">🔒</div>
              <h3 className="font-bold text-base">ยืนยันตัวตน</h3>
              <p className="text-xs opacity-70 mt-0.5">แผนก {formData.department}</p>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#374151] mb-2 text-center">
                  กรอกรหัสผ่านแผนก (4 หลัก)
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  maxLength={4}
                  value={codeInput}
                  onChange={(e) => {
                    const v = e.target.value.slice(0, 4)
                    setCodeInput(v)
                    setCodeError('')
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleVerifyCode() }}
                  placeholder="● ● ● ●"
                  className="w-full border-2 border-[#E2E8F0] rounded-xl px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] focus:outline-none focus:border-[#1E3A5F] text-[#1E3A5F]"
                  autoFocus
                />
                {codeError && (
                  <p className="text-[#DC2626] text-xs mt-2 text-center">{codeError}</p>
                )}
              </div>
              <button
                onClick={handleVerifyCode}
                disabled={verifying || codeInput.length < 4}
                className="w-full bg-[#1E3A5F] text-white py-3 rounded-xl font-semibold text-sm disabled:opacity-50"
              >
                {verifying ? 'กำลังตรวจสอบ...' : 'ยืนยัน'}
              </button>
              <button
                onClick={() => {
                  setFormData((prev) => ({ ...prev, department: '' }))
                  setCodeInput('')
                  setCodeError('')
                }}
                className="w-full text-gray-400 text-xs py-1 hover:text-gray-600"
              >
                เปลี่ยนแผนก
              </button>

              {/* Quick links สำหรับ สต๊อค&จัดซื้อ */}
              {formData.department === 'สต๊อค&จัดซื้อ' && (
                <div className="pt-1 border-t border-[#E2E8F0] space-y-2">
                  <p className="text-xs text-gray-400 text-center">หรือไปที่</p>
                  <Link
                    href="/restock"
                    className="flex items-center gap-2 bg-[#DC2626]/5 border border-[#DC2626]/20 rounded-xl px-3 py-2.5 hover:bg-[#DC2626]/10 transition-colors"
                  >
                    <span className="text-base">⚠️</span>
                    <p className="text-xs font-bold text-[#DC2626]">แจ้งสินค้าต้อง Restock (เฉพาะบอสที่สั่งได้)</p>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-[#DC2626] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                  <Link
                    href="/stock-arrival"
                    className="flex items-center gap-2 bg-[#16A34A]/5 border border-[#16A34A]/20 rounded-xl px-3 py-2.5 hover:bg-[#16A34A]/10 transition-colors"
                  >
                    <span className="text-base">📦</span>
                    <p className="text-xs font-bold text-[#16A34A]">แจ้งสินค้าเข้า</p>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-[#16A34A] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                  <Link
                    href="/stock-prices"
                    className="flex items-center gap-2 bg-[#1E3A5F]/5 border border-[#1E3A5F]/20 rounded-xl px-3 py-2.5 hover:bg-[#1E3A5F]/10 transition-colors"
                  >
                    <span className="text-base">📋</span>
                    <p className="text-xs font-bold text-[#1E3A5F]">ดูราคาขายสินค้า</p>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-[#1E3A5F] ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {(pageState === 'confirm' || pageState === 'submitting') && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-[#E2E8F0]">
              <h3 className="text-lg font-bold text-[#1E3A5F]">ตรวจสอบข้อมูลก่อนส่ง</h3>
              <p className="text-xs text-gray-400 mt-0.5">กรุณาตรวจสอบความถูกต้องก่อนยืนยัน</p>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <ConfirmRow label="แผนก" value={formData.department} />
                <ConfirmRow label="วันที่ / เวลา" value={`${formData.date}  ${formData.time} น.`} />
                <ConfirmRow label="ชื่อเล่น" value={formData.nickname} />
                {(formData.department === 'การตลาด' ? channelRows.length > 0 : formData.channelName.length > 0) && (
                  <ConfirmRow
                    label={formData.department === 'การตลาด' ? 'ช่องที่ ROI ต่ำกว่า 15' : 'ช่องที่ดูแล'}
                    value={formData.department === 'การตลาด'
                      ? channelRows.map(r => `${r.channel}(${r.shift})`).join(', ')
                      : formData.channelName.join(', ')}
                  />
                )}
                {formData.department === 'การตลาด' && formData.bestRoiChannel && (
                  <ConfirmRow label="ช่องที่ ROI สูงสุด" value={formData.bestRoiChannel} />
                )}
              </div>

              {/* Extra fields in confirm — Sales Admin */}
              {formData.department === 'Sales Admin' && extra.salesAmount && (
                <div className="pt-1 border-t border-[#E2E8F0]">
                  <ConfirmRow label="ยอดขาย" value={`${Number(extra.salesAmount).toLocaleString()} บาท`} />
                </div>
              )}

              {/* Extra fields in confirm — แพค */}
              {formData.department === 'แพค' && extra.packCount && (
                <div className="grid grid-cols-2 gap-4 pt-1 border-t border-[#E2E8F0]">
                  <ConfirmRow label="จำนวนชิ้นที่แพคได้" value={`${Number(extra.packCount).toLocaleString()} ชิ้น`} />
                </div>
              )}


              {/* Extra fields in confirm — Creative */}
              {formData.department === 'Creative' &&
                extra.clipLinks.some((l) => l.trim()) && (
                  <div className="pt-1 border-t border-[#E2E8F0]">
                    <p className="text-xs text-gray-500 mb-2">ลิ้งคลิปที่ทำเสร็จ</p>
                    <ul className="space-y-1">
                      {extra.clipLinks
                        .filter((l) => l.trim())
                        .map((link, i) => (
                          <li key={i} className="text-xs text-[#1E3A5F] truncate">
                            {i + 1}. {link}
                          </li>
                        ))}
                    </ul>
                  </div>
                )}

              {/* Extra fields in confirm — การตลาด */}
              {formData.department === 'การตลาด' && channelRows.length > 0 && (
                <div className="pt-1 border-t border-[#E2E8F0]">
                  <p className="text-xs text-gray-500 mb-2">ข้อมูลช่อง ({channelRows.length} แถว)</p>
                  <div className="space-y-2">
                    {channelRows.map((row) => (
                      <div key={row.id} className="bg-[#F5F6F8] rounded-xl p-2.5">
                        <p className="text-xs font-bold text-[#1E3A5F]">
                          {row.channel}
                          <span className={`ml-1.5 text-[10px] font-semibold ${row.shift === 'เช้า' ? 'text-amber-500' : 'text-indigo-500'}`}>
                            {row.shift === 'เช้า' ? '🌅 เช้า' : '🌙 บ่าย'}
                          </span>
                        </p>
                        {row.liveStaffName && (
                          <p className="text-xs text-gray-500 mt-0.5">พนักงานไลฟ์: {row.liveStaffName}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs text-gray-500 mb-2">สิ่งที่ทำวันนี้</p>
                <ul className="space-y-1.5">
                  {formData.tasks
                    .filter((t) => t.trim())
                    .map((task, i) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <span className="text-gray-400 shrink-0">{i + 1}.</span>
                        <span className="text-[#374151]">{task}</span>
                      </li>
                    ))}
                </ul>
              </div>
              {formData.obstacles.trim() && (
                <div>
                  <p className="text-xs text-gray-500 mb-1">อุปสรรคที่เจอ</p>
                  <p className="text-sm text-[#374151] bg-[#F5F6F8] rounded-xl p-3">
                    {formData.obstacles}
                  </p>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t border-[#E2E8F0] flex gap-3">
              <button
                type="button"
                onClick={() => setPageState('form')}
                disabled={pageState === 'submitting'}
                className="flex-1 py-3 rounded-xl border-2 border-[#E2E8F0] text-[#374151] font-semibold text-sm disabled:opacity-50"
              >
                แก้ไข
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={pageState === 'submitting'}
                className="flex-1 py-3 rounded-xl bg-[#16A34A] text-white font-bold text-sm disabled:opacity-70"
              >
                {pageState === 'submitting' ? 'กำลังส่งข้อมูล...' : 'ยืนยันส่งข้อมูล'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Price Check Modal */}
      {priceCheckOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4" onClick={(e) => { if (e.target === e.currentTarget) { setPriceCheckOpen(false); setPriceCheckImage('') } }}>
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <p className="font-bold text-[#1E3A5F]">🔍 วิเคราะห์ราคา</p>
              <button onClick={() => { setPriceCheckOpen(false); setPriceCheckImage('') }} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
            </div>
            <div className="px-5 py-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-2">อัปโหลดรูปสินค้า</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const reader = new FileReader()
                    reader.onload = (ev) => setPriceCheckImage(ev.target?.result as string || '')
                    reader.readAsDataURL(file)
                  }}
                  className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700"
                />
              </div>
              {priceCheckImage && (
                <img src={priceCheckImage} alt="preview" className="w-full h-40 object-contain rounded-xl border border-[#E2E8F0]" />
              )}
              <p className="text-xs text-gray-400">AI จะวิเคราะห์รูปและเปิด Taobao / eBay / Shopee พร้อมกัน</p>
            </div>
            <div className="px-5 pb-5">
              <button
                disabled={!priceCheckImage || priceCheckLoading}
                onClick={async () => {
                  setPriceCheckLoading(true)
                  try {
                    const res = await fetch('/api/price-check', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ image_data: priceCheckImage }),
                    })
                    const data = await res.json()
                    if (data.error) { alert('วิเคราะห์ไม่สำเร็จ: ' + data.error); return }
                    window.open(`https://s.taobao.com/search?q=${encodeURIComponent(data.keywords_zh || '')}`, '_blank')
                    window.open(`https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(data.keywords_en || '')}`, '_blank')
                    window.open(`https://shopee.co.th/search?keyword=${encodeURIComponent(data.keywords_th || '')}`, '_blank')
                    setPriceCheckOpen(false)
                    setPriceCheckImage('')
                  } catch { alert('เกิดข้อผิดพลาด กรุณาลองใหม่') }
                  finally { setPriceCheckLoading(false) }
                }}
                className="w-full bg-purple-600 text-white py-3 rounded-xl font-semibold text-sm disabled:opacity-50"
              >
                {priceCheckLoading ? '⏳ กำลังวิเคราะห์...' : '🔍 เปิด Taobao / eBay / Shopee'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal สอบถาม Stock เร่งด่วน */}
      {stockInquiryOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget && stockInquiryStatus !== 'submitting') { setStockInquiryOpen(false) } }}
        >
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <p className="font-bold text-[#1E3A5F]">🔍 สอบถาม Stock เร่งด่วน</p>
              {stockInquiryStatus !== 'submitting' && (
                <button onClick={() => setStockInquiryOpen(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
              )}
            </div>

            {stockInquiryStatus === 'done' ? (
              <div className="px-5 py-8 text-center space-y-3">
                <div className="text-5xl">✅</div>
                <p className="text-base font-bold text-[#16A34A]">ส่งคำถามเรียบร้อย</p>
                <p className="text-sm text-gray-500">ระบบแจ้ง LINE กลุ่ม Stock แล้ว พนักงานจะนับและกรอกกลับมาทาง link ที่ส่งไป</p>
                <button onClick={() => setStockInquiryOpen(false)} className="mt-2 w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-semibold text-sm">ปิด</button>
              </div>
            ) : stockInquiryStatus === 'submitting' ? (
              <div className="px-5 py-8 text-center text-gray-400 text-sm">กำลังส่ง...</div>
            ) : stockInquiryStatus === 'confirm' ? (
              <div className="px-5 py-5 space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1 text-sm text-amber-800">
                  <p className="font-bold mb-2">ยืนยันข้อมูลก่อนส่ง</p>
                  <p>ผู้สอบถาม: <span className="font-semibold">{stockInquiryNickname || '-'}</span></p>
                  <p>สินค้า: <span className="font-semibold">{stockInquiryProduct}</span></p>
                  {stockInquiryNote && <p>หมายเหตุ: {stockInquiryNote}</p>}
                  {stockInquiryImage && (
                    <img src={stockInquiryImage} alt="preview" className="w-full h-32 object-contain rounded-xl border border-amber-200 mt-2" />
                  )}
                </div>
                {stockInquiryError && <p className="text-xs text-red-500">{stockInquiryError}</p>}
                <div className="flex gap-2">
                  <button onClick={() => setStockInquiryStatus('idle')} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600">แก้ไข</button>
                  <button
                    onClick={async () => {
                      setStockInquiryStatus('submitting')
                      setStockInquiryError('')
                      try {
                        const res = await fetch('/api/stock-inquiry', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ inquirer_nickname: stockInquiryNickname || 'ไม่ระบุ', product_name: stockInquiryProduct, note: stockInquiryNote, image_data: stockInquiryImage || undefined }),
                        })
                        const data = await res.json()
                        if (!res.ok || !data.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด')
                        setStockInquiryStatus('done')
                      } catch (err) {
                        setStockInquiryError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่')
                        setStockInquiryStatus('confirm')
                      }
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#1E3A5F] text-white text-sm font-bold"
                  >
                    ยืนยันส่ง
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-5 py-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">ชื่อผู้สอบถาม <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                  <input
                    type="text"
                    value={stockInquiryNickname}
                    onChange={(e) => setStockInquiryNickname(e.target.value)}
                    placeholder="เช่น น้องต้น"
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">ชื่อสินค้าที่ต้องการตรวจนับ <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={stockInquiryProduct}
                    onChange={(e) => setStockInquiryProduct(e.target.value)}
                    placeholder="เช่น บัตรโฟกัสพลังงาน / โปสเตอร์ไม้"
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">รูปสินค้า <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const reader = new FileReader()
                      reader.onload = (ev) => {
                        const dataUrl = ev.target?.result as string
                        const img = new Image()
                        img.onload = () => {
                          const MAX = 800
                          let { width, height } = img
                          if (width > MAX || height > MAX) {
                            if (width > height) { height = Math.round((height * MAX) / width); width = MAX }
                            else { width = Math.round((width * MAX) / height); height = MAX }
                          }
                          const canvas = document.createElement('canvas')
                          canvas.width = width; canvas.height = height
                          canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
                          setStockInquiryImage(canvas.toDataURL('image/jpeg', 0.7))
                        }
                        img.src = dataUrl
                      }
                      reader.readAsDataURL(file)
                    }}
                    className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#1E3A5F]/10 file:text-[#1E3A5F]"
                  />
                  {stockInquiryImage && (
                    <div className="relative mt-2">
                      <img src={stockInquiryImage} alt="preview" className="w-full h-32 object-contain rounded-xl border border-[#E2E8F0]" />
                      <button onClick={() => setStockInquiryImage('')} className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-5 h-5 text-xs leading-none flex items-center justify-center">✕</button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">หมายเหตุ <span className="text-gray-400 font-normal">(ไม่บังคับ)</span></label>
                  <input
                    type="text"
                    value={stockInquiryNote}
                    onChange={(e) => setStockInquiryNote(e.target.value)}
                    placeholder="เช่น ต้องรู้ภายใน 1 ชม."
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
                  />
                </div>
                <button
                  disabled={!stockInquiryProduct.trim()}
                  onClick={() => setStockInquiryStatus('confirm')}
                  className="w-full py-3 rounded-xl bg-[#1E3A5F] text-white font-semibold text-sm disabled:opacity-40"
                >
                  ถัดไป
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal ประวัติการส่งรูป บุคคล (HR) */}
      {showHRHistory && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center" onClick={(e) => { if (e.target === e.currentTarget) setShowHRHistory(false) }}>
          <div className="bg-white rounded-t-2xl w-full max-w-sm shadow-2xl flex flex-col" style={{ maxHeight: '75vh' }}>
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between flex-shrink-0">
              <p className="font-bold text-[#1E3A5F]">📷 ประวัติการส่งรูป</p>
              <button onClick={() => setShowHRHistory(false)} className="text-gray-400 text-xl leading-none">✕</button>
            </div>
            <div className="overflow-y-auto flex-1 px-4 py-3 space-y-3">
              {hrHistoryLoading && (
                <p className="text-sm text-gray-400 text-center py-8">กำลังโหลด...</p>
              )}
              {!hrHistoryLoading && hrHistory.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-8">ยังไม่มีประวัติการส่งรูป</p>
              )}
              {!hrHistoryLoading && hrHistory.map((row) => {
                const d = new Date(row.created_at)
                const dateStr = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
                const timeStr = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
                return (
                  <div key={row.id} className="flex items-center gap-3 bg-[#F5F6F8] rounded-xl p-3">
                    <img
                      src={`/api/hr-report?id=${row.id}`}
                      alt="thumbnail"
                      className="w-14 h-14 rounded-lg object-cover flex-shrink-0 border border-[#E2E8F0]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#374151]">{dateStr}</p>
                      <p className="text-xs text-gray-400">{timeStr}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal ประวัติการส่งรูป ผู้จัดการไลฟ์สด */}
      {showLMHistory && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center" onClick={(e) => { if (e.target === e.currentTarget) setShowLMHistory(false) }}>
          <div className="bg-white rounded-t-2xl w-full max-w-sm shadow-2xl flex flex-col" style={{ maxHeight: '75vh' }}>
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between flex-shrink-0">
              <p className="font-bold text-[#1E3A5F]">📷 ประวัติการส่งรูป</p>
              <button onClick={() => setShowLMHistory(false)} className="text-gray-400 text-xl leading-none">✕</button>
            </div>
            <div className="overflow-y-auto flex-1 px-4 py-3 space-y-3">
              {lmHistoryLoading && (
                <p className="text-sm text-gray-400 text-center py-8">กำลังโหลด...</p>
              )}
              {!lmHistoryLoading && lmHistory.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-8">ยังไม่มีประวัติการส่งรูป</p>
              )}
              {!lmHistoryLoading && lmHistory.map((row) => {
                const d = new Date(row.created_at)
                const dateStr = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })
                const timeStr = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
                return (
                  <div key={row.id} className="flex items-center gap-3 bg-[#F5F6F8] rounded-xl p-3">
                    <img
                      src={`/api/live-manager-report?id=${row.id}`}
                      alt="thumbnail"
                      className="w-14 h-14 rounded-lg object-cover flex-shrink-0 border border-[#E2E8F0]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#374151]">{dateStr}</p>
                      <p className="text-xs text-gray-400">{timeStr}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
