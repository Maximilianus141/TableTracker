export type SyncTable = 'characters' | 'inventory_items' | 'dice_rolls';

export type SyncOperation = 'insert' | 'update' | 'delete';

export interface NewQueuedOperation {
  table: SyncTable;
  operation: SyncOperation;
  recordId: string;
  payload: Record<string, unknown>;
}

export interface QueuedOperation extends NewQueuedOperation {
  id: string;
  createdAt: string;
}
