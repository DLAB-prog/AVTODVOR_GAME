import {createHash} from 'node:crypto';

export function playerCode(storageId) {
  return createHash('sha256').update(storageId).digest('hex').slice(0, 10).toUpperCase();
}
