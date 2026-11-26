import { createHash } from 'node:crypto';

export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const escape = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function applyEdit(source, edit) {
  const result = structuredClone(source);
  const matches = result.items.filter(item => item.id === edit.itemId);
  if (matches.length !== 1 || !['question','passage','answer'].includes(edit.field))
    throw new Error('문항과 수정할 필드를 한 곳으로 지정하세요.');
  if (matches[0][edit.field] !== edit.before || typeof edit.after !== 'string' ||
      !edit.after.trim() || edit.after === edit.before) throw new Error('기존 문구와 수정 문구를 확인하세요.');
  matches[0][edit.field] = edit.after;
  return result;
}
