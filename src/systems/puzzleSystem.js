export function createGatePuzzle(seed = [2, 0, 1]) {
  return {
    sequence: [...seed],
    input: [],
    solved: false,
    attempts: 0
  };
}

export function pressGateSymbol(puzzle, symbolIndex) {
  if (puzzle.solved || !Number.isInteger(symbolIndex) || symbolIndex < 0 || symbolIndex > 2) {
    return { ...puzzle };
  }
  const input = [...puzzle.input, symbolIndex];
  if (input.length < puzzle.sequence.length) return { ...puzzle, input };
  const solved = input.every((value, index) => value === puzzle.sequence[index]);
  return {
    ...puzzle,
    input: solved ? input : [],
    solved,
    attempts: puzzle.attempts + 1
  };
}

export function resetGatePuzzle(puzzle) {
  return { ...puzzle, input: [], solved: false };
}
