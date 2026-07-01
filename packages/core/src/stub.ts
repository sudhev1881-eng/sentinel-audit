import type {
  InputType,
  ScanCategory,
  ScanContext,
  ScannerHealth,
  ScannerModule,
  ScannerResult,
} from "./types.js";

export function createStubScanner(options: {
  id: string;
  name: string;
  category: ScanCategory;
  supportedInputs: InputType[];
  plannedPhase: number;
}): ScannerModule {
  return {
    id: options.id,
    name: options.name,
    category: options.category,
    supportedInputs: options.supportedInputs,
    plannedPhase: options.plannedPhase,
    async healthCheck(): Promise<ScannerHealth> {
      return {
        status: "unavailable",
        message: `Planned for phase ${options.plannedPhase}`,
        lastChecked: new Date(),
      };
    },
    async run(_ctx: ScanContext): Promise<ScannerResult> {
      const start = Date.now();
      return {
        module: options.id,
        status: "not_implemented",
        plannedPhase: options.plannedPhase,
        findings: [],
        durationMs: Date.now() - start,
      };
    },
  };
}
