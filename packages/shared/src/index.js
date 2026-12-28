/**
 * DIB 帝博生物 · 三端共用契约
 *
 * 目的：官网（Nuxt）、后台（Vue）、API（Node）对「枚举值、字段命名、接口路径」只有一份定义，
 * 避免后端改字段、前端漏改这类只有运行时才暴露的问题。
 */

/** 咨询类型（对应 inquiries.type） */
export const INQUIRY_TYPES = ['quote', 'support', 'selection', 'other'];

/** 咨询处理状态（对应 inquiries.status） */
export const INQUIRY_STATUSES = ['new', 'processing', 'done', 'archived'];

/** 新闻分类（对应 news.category） */
export const NEWS_CATEGORIES = ['product', 'knowledge', 'company'];

/** 后台可选图标（对应 products.icon 等字段，与后台 Icon 组件一致） */
export const ALLOWED_ICONS = [
  'i-flask',
  'i-serum',
  'i-reagent',
  'i-consumable',
  'i-shield',
  'i-check',
  'i-consult',
  'i-truck',
  'i-support',
  'i-phone',
  'i-arrow'
];

/** 订单/价格展示：产品列表页分页上限，API 与前端保持一致 */
export const PAGE_SIZE_MAX = 48;

/**
 * 产品字段：数据库 snake_case → 接口 camelCase 的唯一映射表。
 * API 出参与前端读取都以此为准。
 */
export const PRODUCT_FIELD_MAP = {
  sku_code: 'skuCode',
  catalog_no: 'catalogNo',
  english_name: 'englishName',
  brand_id: 'brandId',
  sales_unit: 'salesUnit',
  list_price: 'listPrice',
  price_text: 'priceText',
  cas_no: 'casNo',
  lead_time: 'leadTime',
  shipping_rule: 'shippingRule',
  image_url: 'imageUrl',
  sort_order: 'sortOrder'
};

/** 接口路径常量：前端不需要硬编码字符串 */
export const API = {
  health: '/health',
  ready: '/ready',
  authStatus: '/api/auth/status',
  authSetup: '/api/auth/setup',
  authLogin: '/api/auth/login',
  authLogout: '/api/auth/logout',
  authPassword: '/api/auth/password',
  site: '/api/site',
  siteSection: section => `/api/site/${section}`,
  inquiries: '/api/inquiries',
  inquiry: id => `/api/inquiries/${id}`,
  search: '/api/search',
  searchSuggest: '/api/search/suggest',
  mediaUpload: '/api/media/upload',
  media: id => `/api/media/${id}`,
  catalogProducts: '/api/catalog/products',
  catalogProduct: id => `/api/catalog/products/${id}`,
  catalogRecords: kind => `/api/catalog/${kind}`,
  catalogRecord: (kind, id) => `/api/catalog/${kind}/${id}`,
  catalogImport: '/api/catalog/import',
  catalogImportRecords: '/api/catalog/import-records',
  catalogTemplate: '/api/catalog/template',
  catalogDictionary: '/api/catalog/dictionary',
  catalogCas: '/api/catalog/cas',
  attachmentUpload: '/api/catalog/attachments/upload'
};

/**
 * @typedef {Object} SiteSettings
 * @property {string} companyName
 * @property {string} brandName
 * @property {string} phoneDisplay
 * @property {string} phoneHref
 * @property {string} email
 * @property {string} address
 * @property {string} logo
 * @property {string} icp
 * @property {string} heroTitle
 * @property {string} heroSubtitle
 * @property {string[]} typedStrings
 */

/**
 * @typedef {Object} Product
 * @property {string} id
 * @property {string} slug
 * @property {string} title
 * @property {string} englishName
 * @property {string} catalogNo
 * @property {string} skuCode
 * @property {string} casNo
 * @property {number} price
 * @property {string} priceText
 * @property {string} unit
 * @property {string} summary
 * @property {string} description
 * @property {string[]} path
 * @property {Record<string, unknown>} extra
 */

/**
 * @typedef {Object} SiteData
 * @property {SiteSettings} settings
 * @property {Product[]} products
 * @property {Array<{key: string, name: string, children: unknown[]}>} categoryTree
 * @property {unknown[]} news
 * @property {unknown[]} documents
 * @property {unknown[]} solutions
 * @property {unknown[]} gallery
 * @property {unknown[]} stats
 * @property {string[]} brands
 */
