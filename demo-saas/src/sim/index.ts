/**
 * Simulator module: the simulator panel (board, toolbar, sensor controls, serial data) and the runtime API.
 */
export { SimulatorPanel } from "./ui/SimulatorPanel";
export type { SimulatorPanelProps } from "./ui/SimulatorPanel";
export { takeBoardScreenshot } from "./ui/screenshot";

export { checkCode, API_DECLARATIONS, analyzeUsage, startSimulation } from "./runtime";
export type * from "./runtime/types";
