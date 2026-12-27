function normalizePuzzle(puzzle) {
  if (!puzzle || typeof puzzle !== 'object' || Array.isArray(puzzle)) {
    return createGatePuzzle();
  }

  const sequence = Array.isArray(puzzle.sequence)
    ? puzzle.sequence.filter(value => Number.isInteger(value) && value >= 0 && value <= 2).slice(0, 12)
    : [];
  const safeSequence = sequence.length > 0 ? sequence : [2, 0, 1];
  const input = Array.isArray(puzzle.input)
    ? puzzle.input.filter(value => Number.isInteger(value) && value >= 0 && value <= 2).slice(0, safeSequence.length)
    : [];
  const attempts = Number.isSafeInteger(puzzle.attempts) && puzzle.attempts >= 0
    ? puzzle.attempts
    : 0;

  return {
    ...puzzle,
    sequence: safeSequence,
    input,
    solved: puzzle.solved === true,
    attempts
  };
}

export function createGatePuzzle(seed = [2, 0, 1]) {
  const sequence = Array.isArray(seed)
    ? seed.filter(value => Number.isInteger(value) && value >= 0 && value <= 2).slice(0, 12)
    : [];
  return {
    sequence: sequence.length > 0 ? sequence : [2, 0, 1],
    input: [],
    solved: false,
    attempts: 0
  };
}

export function pressGateSymbol(puzzle, symbolIndex) {
  const state = normalizePuzzle(puzzle);
  if (state.solved || !Number.isInteger(symbolIndex) || symbolIndex < 0 || symbolIndex > 2) {
    return state;
  }

  const input = [...state.input, symbolIndex];
  if (input.length < state.sequence.length) return { ...state, input };

  const solved = input.every((value, index) => value === state.sequence[index]);
  return {
    ...state,
    input: solved ? input : [],
    solved,
    attempts: Math.min(Number.MAX_SAFE_INTEGER, state.attempts + 1)
  };
}

export function resetGatePuzzle(puzzle) {
  const state = normalizePuzzle(puzzle);
  return { ...state, input: [], solved: false };
}
