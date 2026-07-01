import type { ScannerModule } from "./types.js";

const registry = new Map<string, ScannerModule>();

export function registerScanner(module: ScannerModule): void {
  registry.set(module.id, module);
}

export function getScanner(id: string): ScannerModule | undefined {
  return registry.get(id);
}

export function getAllScanners(): ScannerModule[] {
  return Array.from(registry.values());
}

export function getScannersByCategory(
  category: ScannerModule["category"]
): ScannerModule[] {
  return getAllScanners().filter((s) => s.category === category);
}

export function getCapabilityMatrix(): Array<{
  id: string;
  name: string;
  category: string;
  supportedInputs: string[];
  plannedPhase?: number;
}> {
  return getAllScanners().map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    supportedInputs: s.supportedInputs,
    plannedPhase: s.plannedPhase,
  }));
}
