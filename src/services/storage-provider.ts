import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getEnv } from "@/src/config/env";

export interface StorageProvider {
  saveTemporary(buffer: Buffer, extension: string): Promise<string>;
  read(key: string): Promise<Buffer>;
  move(key: string, destination: string): Promise<string>;
  remove(key: string): Promise<void>;
}

export class LocalStorageProvider implements StorageProvider {
  constructor(private readonly root = path.resolve(getEnv().STORAGE_PATH)) {}

  private resolveKey(key: string) {
    const normalized = key.replaceAll("\\", "/").replace(/^\/+/, "");
    const fullPath = path.resolve(this.root, normalized);
    if (fullPath !== this.root && !fullPath.startsWith(`${this.root}${path.sep}`)) {
      throw new Error("Ruta de almacenamiento no válida.");
    }
    return fullPath;
  }

  async saveTemporary(buffer: Buffer, extension: string) {
    const key = `temp/${randomUUID()}.${extension}`;
    const fullPath = this.resolveKey(key);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, buffer, { flag: "wx" });
    return key;
  }

  read(key: string) {
    return readFile(this.resolveKey(key));
  }

  async move(key: string, destination: string) {
    const current = this.resolveKey(key);
    const target = this.resolveKey(destination);
    await mkdir(path.dirname(target), { recursive: true });
    await rename(current, target);
    return destination.replaceAll("\\", "/");
  }

  async remove(key: string) {
    await unlink(this.resolveKey(key)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

export const storageProvider: StorageProvider = new LocalStorageProvider();

