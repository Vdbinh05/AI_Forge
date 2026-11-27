import type { Exercise } from '@/types/domain';

export interface HintLadderRevealState {
  exerciseId: string;
  highestLevelRevealed: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  usedSolutionReveal: boolean;
}

export function createInitialHintState(exerciseId: string): HintLadderRevealState {
  return {
    exerciseId,
    highestLevelRevealed: 0,
    usedSolutionReveal: false,
  };
}

export function revealNextHint(
  current: HintLadderRevealState,
  targetLevel: 1 | 2 | 3 | 4 | 5 | 6,
  confirmSolutionReveal: boolean,
): HintLadderRevealState {
  if (targetLevel === 6 && !confirmSolutionReveal) {
    return current;
  }
  const nextHighest = Math.max(current.highestLevelRevealed, targetLevel) as
    | 0
    | 1
    | 2
    | 3
    | 4
    | 5
    | 6;

  return {
    exerciseId: current.exerciseId,
    highestLevelRevealed: nextHighest,
    usedSolutionReveal: current.usedSolutionReveal || targetLevel === 6,
  };
}

export function getVisibleHints(exercise: Exercise, highestLevelRevealed: number) {
  return exercise.hints.filter((h) => h.level <= highestLevelRevealed);
}
