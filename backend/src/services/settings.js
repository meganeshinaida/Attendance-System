import SystemSetting from '../models/SystemSetting.js';
import { config } from '../config.js';

const DEFAULT_ALLOWED_IP_RANGE = '0.0.0.0/0';

export async function getAllowedIpRange() {
  const doc = await SystemSetting.findOne({ key: 'allowedIpRange' });
  if (!doc || !doc.value) {
    return config.allowedIpRange || DEFAULT_ALLOWED_IP_RANGE;
  }
  return doc.value;
}

export async function setAllowedIpRange(value) {
  const doc = await SystemSetting.findOneAndUpdate(
    { key: 'allowedIpRange' },
    { $set: { value } },
    { new: true, upsert: true }
  );
  return doc.value;
}
