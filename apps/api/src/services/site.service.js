import { getSite, replaceHandlers, updateSettings } from '../repositories/site.repo.js';
import { withSiteCache } from '../lib/site-cache.js';
import { ALLOWED_ICONS, NEWS_CATEGORIES } from '../db/seed-data.js';
import { NotFoundError, ValidationError } from '../lib/errors.js';
import {
  plainObject, str, num, bool, arr, stringArray, isoDate, iconKey, mediaUrl, safeId, oneOf
} from '../lib/validate.js';

const SETTINGS_TEXT = {
  brandName: 40, companyName: 120, phoneDisplay: 40, email: 120, supportEmail: 120,
  address: 200, icp: 80, heroEyebrow: 120, heroTitle: 200, heroSubtitle: 400,
  heroTypedDefault: 200, ctaTitle: 160, ctaSubtitle: 300,
  catalogToast: 300, afterSalesToast: 300, shippingToast: 300, downloadToast: 300,
  copyright: 160
};

async function validateSettings(input) {
  const data = plainObject(input, 'settings');
  const current = (await getSite()).settings;
  const next = { ...current };
  for (const [key, max] of Object.entries(SETTINGS_TEXT)) {
    if (key in data) next[key] = str(data[key], `settings.${key}`, { max });
  }
  if ('logo' in data) next.logo = mediaUrl(data.logo, 'settings.logo');
  if ('phoneHref' in data) {
    const v = str(data.phoneHref, 'settings.phoneHref', { max: 60 });
    if (v && !/^tel:[+0-9\s-]{5,25}$/.test(v)) throw new ValidationError('settings.phoneHref 需为 tel: 电话链接');
    next.phoneHref = v;
  }
  if ('icpUrl' in data) {
    const v = str(data.icpUrl, 'settings.icpUrl', { max: 300 });
    if (v && !/^https:\/\/[^\s]+$/.test(v)) throw new ValidationError('settings.icpUrl 需为 https 链接');
    next.icpUrl = v;
  }
  if ('typedStrings' in data) {
    next.typedStrings = stringArray(data.typedStrings, 'settings.typedStrings', { maxItems: 12, maxLen: 120 });
    if (!next.typedStrings.length) throw new ValidationError('至少保留一条打字机标语');
  }
  if ('units' in data) {
    // 产品计量单位候选池：后台「管理单位」里自由增删，随站点设置一起持久化
    next.units = stringArray(data.units, 'settings.units', { maxItems: 40, maxLen: 12 });
  }
  return next;
}

function validateStats(input) {
  return arr(input, 'stats', { min: 1, max: 8 }).map((it, i) => {
    const d = plainObject(it, `stats[${i}]`);
    return {
      eyebrow: str(d.eyebrow, `stats[${i}].eyebrow`, { max: 10 }),
      value: num(d.value, `stats[${i}].value`, { min: 0, max: 10000000 }),
      decimals: num(d.decimals ?? 0, `stats[${i}].decimals`, { min: 0, max: 2, integer: true }),
      suffix: str(d.suffix ?? '', `stats[${i}].suffix`, { max: 8 }),
      label: str(d.label, `stats[${i}].label`, { min: 1, max: 60 })
    };
  });
}

/** 产品详情扩展（弹框多标签内容），统一限制长度避免 JSON 膨胀 */
function validateProductExtra(input, field) {
  if (input === undefined || input === null || input === '') return {};
  const d = plainObject(input, field);
  const out = {};
  for (const k of ['shortName', 'notes', 'attention', 'references', 'faq', 'extInfo']) {
    if (k in d) out[k] = str(d[k] ?? '', `${field}.${k}`, { max: 10000 });
  }
  for (const k of ['extAttrs', 'faqItems']) {
    if (k in d) {
      out[k] = arr(d[k] ?? [], `${field}.${k}`, { max: 50 }).map((row, j) => {
        const r = arr(row, `${field}.${k}[${j}]`, { min: 2, max: 2 });
        return [str(r[0], `${field}.${k}[${j}][0]`, { max: 80 }), str(r[1], `${field}.${k}[${j}][1]`, { max: 1000 })];
      });
    }
  }
  return out;
}

export function validateProducts(input) {
  const list = arr(input, 'products', { min: 1, max: 500 }).map((it, i) => {
    const d = plainObject(it, `products[${i}]`);
    const slug = str(d.slug ?? d.id, `products[${i}].slug`, { min: 1, max: 120 });
    if (!/^[a-z0-9-]+$/.test(slug)) throw new ValidationError(`products[${i}].slug 仅支持小写字母、数字与短横线`);
    const specs = arr(d.specs ?? [], `products[${i}].specs`, { max: 30 }).map((pair, j) => {
      const row = arr(pair, `products[${i}].specs[${j}]`, { min: 2, max: 2 });
      return [str(row[0], `products[${i}].specs[${j}][0]`, { min: 1, max: 40 }),
        str(row[1], `products[${i}].specs[${j}][1]`, { max: 200 })];
    });
    const views = stringArray(d.views ?? [], `products[${i}].views`, { maxItems: 12, maxLen: 40 });
    return {
      id: safeId(d.id, `products[${i}].id`),
      slug,
      icon: iconKey(d.icon ?? 'i-flask', `products[${i}].icon`, ALLOWED_ICONS),
      art: str(d.art ?? 'flask', `products[${i}].art`, { max: 40 }),
      title: str(d.title, `products[${i}].title`, { min: 1, max: 120 }),
      l1: str(d.l1 ?? '', `products[${i}].l1`, { max: 64 }),
      l2: str(d.l2 ?? '', `products[${i}].l2`, { max: 64 }),
      l3: str(d.l3 ?? '', `products[${i}].l3`, { max: 64 }),
      sub: str(d.sub ?? '', `products[${i}].sub`, { max: 80 }),
      summary: str(d.summary ?? '', `products[${i}].summary`, { max: 500 }),
      carouselSummary: str(d.carouselSummary ?? d.summary ?? '', `products[${i}].carouselSummary`, { max: 200 }),
      description: str(d.description ?? d.summary ?? '', `products[${i}].description`, { max: 2000 }),
      specs,
      views: views.length ? views : [d.art || 'flask'],
      price: num(d.price ?? 0, `products[${i}].price`, { min: 0, max: 100000000 }),
      unit: str(d.unit ?? '', `products[${i}].unit`, { max: 40 }),
      skuCode: str(d.skuCode ?? d.sku_code ?? '', `products[${i}].skuCode`, { max: 80 }),
      catalogNo: str(d.catalogNo ?? d.catalog_no ?? '', `products[${i}].catalogNo`, { max: 80 }),
      englishName: str(d.englishName ?? '', `products[${i}].englishName`, { max: 255 }),
      brandId: str(d.brandId ?? '', `products[${i}].brandId`, { max: 64 }),
      salesUnit: str(d.salesUnit ?? '', `products[${i}].salesUnit`, { max: 40 }),
      spec: str(d.spec ?? '', `products[${i}].spec`, { max: 120 }),
      listPrice: d.listPrice === null || d.listPrice === undefined || d.listPrice === ''
        ? null : num(d.listPrice, `products[${i}].listPrice`, { min: 0, max: 100000000 }),
      priceText: str(d.priceText ?? '', `products[${i}].priceText`, { max: 80 }),
      casNo: str(d.casNo ?? d.cas ?? '', `products[${i}].casNo`, { max: 40 }),
      stock: num(d.stock ?? 999, `products[${i}].stock`, { min: 0, max: 100000000, integer: true }),
      leadTime: str(d.leadTime ?? '1周内', `products[${i}].leadTime`, { max: 40 }),
      shippingRule: str(d.shippingRule ?? '', `products[${i}].shippingRule`, { max: 40 }),
      recommended: bool(d.recommended ?? false, `products[${i}].recommended`),
      promo: bool(d.promo ?? false, `products[${i}].promo`),
      imageUrl: mediaUrl(d.imageUrl ?? '', `products[${i}].imageUrl`),
      extra: validateProductExtra(d.extra, `products[${i}].extra`),
      tags: stringArray(d.tags ?? [], `products[${i}].tags`, { maxItems: 20, maxLen: 40 }),
      active: bool(d.active ?? true, `products[${i}].active`)
    };
  });
  const ids = new Set(), slugs = new Set();
  for (const p of list) {
    if (ids.has(p.id)) throw new ValidationError(`产品 ID 重复：${p.id}`);
    if (slugs.has(p.slug)) throw new ValidationError(`产品 slug 重复：${p.slug}`);
    ids.add(p.id); slugs.add(p.slug);
  }
  return list;
}

function validateCategories(input) {
  const list = arr(input, 'categories', { min: 1, max: 300 }).map((it, i) => {
    const d = plainObject(it, `categories[${i}]`);
    const id = safeId(d.id, `categories[${i}].id`);
    const level = num(d.level, `categories[${i}].level`, { min: 1, max: 4, integer: true });
    return {
      id,
      parent_id: d.parent_id ? safeId(d.parent_id, `categories[${i}].parent_id`) : null,
      name: str(d.name, `categories[${i}].name`, { min: 1, max: 120 }),
      level,
      slug: str(d.slug ?? id, `categories[${i}].slug`, { max: 80 }),
      code: str(d.code ?? '', `categories[${i}].code`, { max: 60 }),
      description: str(d.description ?? '', `categories[${i}].description`, { max: 300 }),
      enabled: bool(d.enabled ?? true, `categories[${i}].enabled`),
      sort_order: num(d.sort_order ?? i, `categories[${i}].sort_order`, { min: 0, max: 100000, integer: true })
    };
  });
  const ids = new Set(list.map(c => c.id));
  if (ids.size !== list.length) throw new ValidationError('分类 ID 重复');
  for (const c of list) {
    if (c.level > 1 && (!c.parent_id || !ids.has(c.parent_id))) {
      throw new ValidationError(`分类 ${c.id} 的父级不存在`);
    }
    if (c.level === 1 && c.parent_id) throw new ValidationError(`一级分类 ${c.id} 不应有父级`);
  }
  return list;
}

function validateDocuments(input) {
  const list = arr(input, 'documents', { min: 0, max: 200 }).map((it, i) => {
    const d = plainObject(it, `documents[${i}]`);
    return {
      id: safeId(d.id ?? `DOC-${String(i + 1).padStart(3, '0')}`, `documents[${i}].id`),
      name: str(d.name, `documents[${i}].name`, { min: 1, max: 200 }),
      code: str(d.code ?? '', `documents[${i}].code`, { max: 60 }),
      type: oneOf(d.type ?? 'manual', `documents[${i}].type`, ['manual', 'guide', 'compliance']),
      date: str(d.date ?? '', `documents[${i}].date`, { max: 10 }),
      cats: stringArray(d.cats ?? [], `documents[${i}].cats`, { maxItems: 30, maxLen: 64 })
    };
  });
  return list;
}

function validateSolutions(input) {
  return arr(input, 'solutions', { min: 0, max: 100 }).map((it, i) => {
    const d = plainObject(it, `solutions[${i}]`);
    return {
      cat: str(d.cat ?? '', `solutions[${i}].cat`, { max: 80 }),
      title: str(d.title, `solutions[${i}].title`, { min: 1, max: 200 }),
      brief: str(d.brief ?? '', `solutions[${i}].brief`, { max: 500 }),
      detail: str(d.detail ?? '', `solutions[${i}].detail`, { max: 10000 }),
      date: str(d.date ?? '', `solutions[${i}].date`, { max: 10 })
    };
  });
}

function validateGallery(input) {
  return arr(input, 'gallery', { min: 0, max: 500 }).map((it, i) => {
    const d = plainObject(it, `gallery[${i}]`);
    return {
      title: str(d.title, `gallery[${i}].title`, { min: 1, max: 160 }),
      cat: str(d.cat ?? '', `gallery[${i}].cat`, { max: 64 }),
      art: str(d.art ?? 'flask', `gallery[${i}].art`, { max: 40 }),
      ratio: str(d.ratio ?? '1/1', `gallery[${i}].ratio`, { max: 16 }),
      description: str(d.description ?? d.desc ?? '', `gallery[${i}].description`, { max: 500 })
    };
  });
}

function validateMedia(input) {
  return arr(input, 'media', { min: 0, max: 500 }).map((it, i) => {
    const d = plainObject(it, `media[${i}]`);
    return {
      id: safeId(d.id, `media[${i}].id`),
      created_at: str(d.created_at ?? new Date().toISOString(), `media[${i}].created_at`, { max: 32 }),
      filename: str(d.filename, `media[${i}].filename`, { min: 1, max: 200 }),
      url: mediaUrl(d.url, `media[${i}].url`),
      mime: str(d.mime ?? '', `media[${i}].mime`, { max: 80 }),
      size: num(d.size ?? 0, `media[${i}].size`, { min: 0, max: 104857600, integer: true }),
      alt: str(d.alt ?? '', `media[${i}].alt`, { max: 200 }),
      group_name: str(d.group_name ?? '', `media[${i}].group_name`, { max: 80 }),
      sort_order: num(d.sort_order ?? i, `media[${i}].sort_order`, { min: 0, max: 100000, integer: true })
    };
  });
}

function validateAdvantages(input) {
  return arr(input, 'advantages', { min: 1, max: 12 }).map((it, i) => {
    const d = plainObject(it, `advantages[${i}]`);
    return {
      title: str(d.title, `advantages[${i}].title`, { min: 1, max: 80 }),
      description: str(d.description ?? '', `advantages[${i}].description`, { max: 400 })
    };
  });
}

function validateProcessSteps(input) {
  return arr(input, 'processSteps', { min: 1, max: 8 }).map((it, i) => {
    const d = plainObject(it, `processSteps[${i}]`);
    return {
      icon: iconKey(d.icon, `processSteps[${i}].icon`, ALLOWED_ICONS),
      stepLabel: str(d.stepLabel, `processSteps[${i}].stepLabel`, { min: 1, max: 30 }),
      title: str(d.title, `processSteps[${i}].title`, { min: 1, max: 60 }),
      description: str(d.description ?? '', `processSteps[${i}].description`, { max: 400 })
    };
  });
}

function validateQcSeries(input) {
  const d = plainObject(input, 'qcSeries');
  const out = {};
  for (const key of ['7', '30', '90']) {
    out[key] = arr(d[key], `qcSeries.${key}`, { min: 2, max: 30 }).map((pt, i) => {
      const p = plainObject(pt, `qcSeries.${key}[${i}]`);
      return {
        label: str(p.label, `qcSeries.${key}[${i}].label`, { min: 1, max: 40 }),
        v: num(p.v, `qcSeries.${key}[${i}].v`, { min: 0, max: 100 })
      };
    });
  }
  return out;
}

function validateRingMetrics(input) {
  return arr(input, 'ringMetrics', { min: 1, max: 8 }).map((it, i) => {
    const d = plainObject(it, `ringMetrics[${i}]`);
    return {
      percent: num(d.percent, `ringMetrics[${i}].percent`, { min: 0, max: 100 }),
      title: str(d.title, `ringMetrics[${i}].title`, { min: 1, max: 80 }),
      description: str(d.description ?? '', `ringMetrics[${i}].description`, { max: 200 })
    };
  });
}

function validateCertifications(input) {
  return arr(input, 'certifications', { min: 1, max: 30 }).map((it, i) => {
    const d = plainObject(it, `certifications[${i}]`);
    return {
      icon: iconKey(d.icon, `certifications[${i}].icon`, ALLOWED_ICONS),
      title: str(d.title, `certifications[${i}].title`, { min: 1, max: 80 }),
      description: str(d.description ?? '', `certifications[${i}].description`, { max: 400 })
    };
  });
}

function validateNews(input) {
  const list = arr(input, 'news', { min: 0, max: 100 }).map((it, i) => {
    const d = plainObject(it, `news[${i}]`);
    return {
      id: safeId(d.id, `news[${i}].id`),
      category: oneOf(d.category, `news[${i}].category`, NEWS_CATEGORIES),
      date: isoDate(d.date, `news[${i}].date`),
      title: str(d.title, `news[${i}].title`, { min: 1, max: 200 }),
      summary: str(d.summary ?? '', `news[${i}].summary`, { max: 1000 }),
      detail: str(d.detail ?? '', `news[${i}].detail`, { max: 10000 }),
      published: bool(d.published ?? true, `news[${i}].published`)
    };
  });
  const ids = new Set();
  for (const n of list) {
    if (ids.has(n.id)) throw new ValidationError(`资讯 ID 重复：${n.id}`);
    ids.add(n.id);
  }
  return list;
}

export function validateBrands(input) {
  const list = arr(input, 'brands', { min: 0, max: 500 }).map((it, i) => {
    const d = plainObject(it, `brands[${i}]`);
    return {
      id: safeId(d.id, `brands[${i}].id`),
      name: str(d.name, `brands[${i}].name`, { min: 1, max: 120 }),
      enName: str(d.enName ?? '', `brands[${i}].enName`, { max: 120 }),
      code: str(d.code ?? '', `brands[${i}].code`, { max: 60 }),
      logo: mediaUrl(d.logo ?? '', `brands[${i}].logo`),
      sort_order: num(d.sort_order ?? i, `brands[${i}].sort_order`, { min: 0, max: 100000, integer: true }),
      enabled: bool(d.enabled ?? true, `brands[${i}].enabled`),
      certified: bool(d.certified ?? false, `brands[${i}].certified`),
      shippingRule: oneOf(d.shippingRule ?? '全国包邮', `brands[${i}].shippingRule`, ['全国包邮', '运费', '']),
      description: str(d.description ?? '', `brands[${i}].description`, { max: 500 }),
      createdAt: str(d.createdAt ?? d.created_at ?? new Date().toISOString(), `brands[${i}].createdAt`, { max: 32 })
    };
  });
  const ids = new Set();
  for (const b of list) {
    if (ids.has(b.id)) throw new ValidationError(`品牌 ID 重复：${b.id}`);
    ids.add(b.id);
  }
  return list;
}

export function validateAttachmentTypes(input) {
  const list = arr(input, 'attachmentTypes', { min: 0, max: 100 }).map((it, i) => {
    const d = plainObject(it, `attachmentTypes[${i}]`);
    return {
      id: safeId(d.id, `attachmentTypes[${i}].id`),
      name: str(d.name, `attachmentTypes[${i}].name`, { min: 1, max: 120 }),
      code: safeId(d.code, `attachmentTypes[${i}].code`).toUpperCase(),
      description: str(d.description ?? '', `attachmentTypes[${i}].description`, { max: 300 }),
      sort_order: num(d.sort_order ?? i, `attachmentTypes[${i}].sort_order`, { min: 0, max: 100000, integer: true }),
      enabled: bool(d.enabled ?? true, `attachmentTypes[${i}].enabled`),
      createdAt: str(d.createdAt ?? d.created_at ?? new Date().toISOString(), `attachmentTypes[${i}].createdAt`, { max: 32 })
    };
  });
  const codes = new Set();
  for (const t of list) {
    if (codes.has(t.code)) throw new ValidationError(`附件类型编码重复：${t.code}`);
    codes.add(t.code);
  }
  return list;
}

export function validateProductAttachments(input) {
  const list = arr(input, 'productAttachments', { min: 0, max: 2000 }).map((it, i) => {
    const d = plainObject(it, `productAttachments[${i}]`);
    const url = str(d.url, `productAttachments[${i}].url`, { min: 1, max: 500 });
    if (!/^(\/(?:uploads|assets)\/[A-Za-z0-9._/-]+|https:\/\/[^\s]+)$/.test(url)) {
      throw new ValidationError(`productAttachments[${i}].url 必须是站内上传路径或 https 链接`);
    }
    return {
      id: safeId(d.id, `productAttachments[${i}].id`),
      productId: safeId(d.productId ?? d.product_id, `productAttachments[${i}].productId`),
      typeCode: safeId(d.typeCode ?? d.type_code ?? 'MANUAL', `productAttachments[${i}].typeCode`).toUpperCase(),
      name: str(d.name, `productAttachments[${i}].name`, { min: 1, max: 200 }),
      filename: str(d.filename ?? '', `productAttachments[${i}].filename`, { max: 200 }),
      url,
      mime: str(d.mime ?? '', `productAttachments[${i}].mime`, { max: 80 }),
      size: num(d.size ?? 0, `productAttachments[${i}].size`, { min: 0, max: 104857600, integer: true }),
      enabled: bool(d.enabled ?? true, `productAttachments[${i}].enabled`),
      sort_order: num(d.sort_order ?? i, `productAttachments[${i}].sort_order`, { min: 0, max: 100000, integer: true }),
      createdAt: str(d.createdAt ?? d.created_at ?? new Date().toISOString(), `productAttachments[${i}].createdAt`, { max: 32 })
    };
  });
  const ids = new Set();
  for (const a of list) {
    if (ids.has(a.id)) throw new ValidationError(`附件 ID 重复：${a.id}`);
    ids.add(a.id);
  }
  return list;
}

const VALIDATORS = {
  settings: validateSettings,
  stats: validateStats,
  products: validateProducts,
  advantages: validateAdvantages,
  processSteps: validateProcessSteps,
  qcSeries: validateQcSeries,
  ringMetrics: validateRingMetrics,
  certifications: validateCertifications,
  news: validateNews,
  categories: validateCategories,
  documents: validateDocuments,
  solutions: validateSolutions,
  gallery: validateGallery,
  media: validateMedia,
  brands: validateBrands,
  attachmentTypes: validateAttachmentTypes,
  productAttachments: validateProductAttachments
};

export async function getPublicSite() {
  return withSiteCache(() => getSite());
}

export async function updateSiteSection(section, body) {
  const validate = VALIDATORS[section];
  if (!validate) throw new NotFoundError(`未知的内容模块：${section}`);
  const data = plainObject(body);
  const value = await validate(data[section] !== undefined ? data[section] : data);
  if (section === 'settings') await updateSettings(value);
  else await replaceHandlers[section](value);
  return { section, updatedAt: new Date().toISOString(), value };
}

export function listSections() {
  return Object.keys(VALIDATORS);
}
