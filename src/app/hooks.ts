import { phaseById, tasksForPhase, type Phase, type Task } from "../data/tasks";
import { rateForPhase } from "../lib/speech";
import { useStore } from "./store";

export function useCurrentTask(): { task: Task; phase: Phase; level: string; rate: number } {
  const { state } = useStore();
  const tasks = tasksForPhase(state.track.phase);
  const task = tasks[state.track.taskIndex % tasks.length];
  const phase = phaseById(state.track.phase);
  return { task, phase, level: phase.levelForAi, rate: rateForPhase(state.settings.speechRate, state.track.phase) };
}
