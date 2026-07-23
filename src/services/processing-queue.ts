import { documentProcessingService } from "@/src/services/document-processing-service";

export type QueueSnapshot = { waiting: number[]; active: number | null };

export interface ProcessingQueue {
  enqueue(documentId: number): QueueSnapshot;
  snapshot(): QueueSnapshot;
}

export class InMemoryProcessingQueue implements ProcessingQueue {
  private waiting: number[] = [];
  private active: number | null = null;

  enqueue(documentId: number) {
    if (this.active !== documentId && !this.waiting.includes(documentId)) {
      this.waiting.push(documentId);
      queueMicrotask(() => void this.drain());
    }
    return this.snapshot();
  }

  snapshot(): QueueSnapshot {
    return { waiting: [...this.waiting], active: this.active };
  }

  private async drain() {
    if (this.active !== null) return;
    const next = this.waiting.shift();
    if (!next) return;
    this.active = next;
    try {
      await documentProcessingService.process(next);
    } finally {
      this.active = null;
      if (this.waiting.length) queueMicrotask(() => void this.drain());
    }
  }
}

const queueGlobal = globalThis as typeof globalThis & {
  documentProcessingQueue?: InMemoryProcessingQueue;
};

export const processingQueue =
  queueGlobal.documentProcessingQueue ??= new InMemoryProcessingQueue();
