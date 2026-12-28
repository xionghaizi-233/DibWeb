import { createInquiry, listInquiries, updateInquiry, deleteInquiry } from '../repositories/inquiry.repo.js';
import { INQUIRY_TYPES, INQUIRY_STATUSES } from '../db/seed-data.js';
import { TooManyRequestsError, NotFoundError } from '../lib/errors.js';
import { plainObject, str, oneOf, safeId } from '../lib/validate.js';

const submitAttempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMITS = 10;
const MAX_TRACKED_IPS = 5000;

function sweepSubmitAttempts() {
  if (submitAttempts.size < MAX_TRACKED_IPS) return;
  const now = Date.now();
  for (const [key, entry] of submitAttempts) {
    if (now - entry.start > WINDOW_MS) submitAttempts.delete(key);
  }
}

const TYPE_EXTRA_LABEL = {
  quote: '预计采购量',
  support: '实验方向',
  selection: '目标产品类别',
  other: '补充说明'
};

export async function submitInquiry(body, ip) {
  sweepSubmitAttempts();
  const now = Date.now();
  const entry = submitAttempts.get(ip);
  if (!entry || now - entry.start > WINDOW_MS) submitAttempts.set(ip, { start: now, count: 1 });
  else {
    if (entry.count >= MAX_SUBMITS) throw new TooManyRequestsError('提交次数过多，请稍后再试或直接电话联系');
    entry.count++;
  }
  const d = plainObject(body);
  const type = oneOf(d.type || 'quote', '咨询类型', INQUIRY_TYPES);
  return createInquiry({
    type,
    name: str(d.name, '称呼', { min: 1, max: 80 }),
    contact: str(d.contact, '联系方式', { min: 3, max: 120 }),
    extraLabel: str(d.extraLabel || TYPE_EXTRA_LABEL[type], '补充标签', { max: 60 }),
    extra: str(d.extra ?? '', '补充信息', { max: 500 }),
    message: str(d.message ?? '', '需求描述', { max: 3000 })
  });
}

export async function getInquiries(query) {
  const status = query.status ? oneOf(query.status, '状态', INQUIRY_STATUSES) : undefined;
  const limit = Math.min(200, Math.max(1, Number(query.limit) || 100));
  return listInquiries({ status, limit });
}

export async function patchInquiry(id, body) {
  const d = plainObject(body);
  const status = d.status !== undefined ? oneOf(d.status, '状态', INQUIRY_STATUSES) : undefined;
  const note = d.note !== undefined ? str(d.note, '备注', { max: 1000 }) : undefined;
  const updated = await updateInquiry(safeId(id), { status, note });
  if (!updated) throw new NotFoundError('咨询记录不存在');
  return updated;
}

export async function removeInquiry(id) {
  if (!(await deleteInquiry(safeId(id)))) throw new NotFoundError('咨询记录不存在');
  return { ok: true };
}
