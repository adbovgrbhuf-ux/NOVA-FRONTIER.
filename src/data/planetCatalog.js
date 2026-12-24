export const PLANETS = [
  { id: 'kepler-outpost', name: 'Kepler Outpost', system: 'Kepler Reach', type: 'Rocky terrestrial', gravity: 0.92, atmosphere: 'Thin and breathable only with filtration support', climate: 'Cold, dusty, high wind variability', hazards: ['Dust fronts', 'Low-visibility terrain'], discoveries: ['Ancient signal beacon'], visited: true },
  { id: 'vesper-9', name: 'Vesper-9', system: 'Vesper System', type: 'Volcanic terrestrial', gravity: 1.08, atmosphere: 'Unbreathable; sealed suit required', climate: 'Volcanic activity and electrical storms', hazards: ['Ashfall', 'Thermal vents', 'Electrical storms'], discoveries: ['Abandoned research facility'], visited: false },
  { id: 'nacre', name: 'Nacre', system: 'Outer Veil', type: 'Ocean world', gravity: 0.84, atmosphere: 'Dense and moisture-rich', climate: 'Oceanic storms and deep cloud layers', hazards: ['Severe weather', 'Unstable ice shelves'], discoveries: [], visited: false },
  { id: 'orison', name: 'Orison', system: 'Outer Veil', type: 'Frozen moon', gravity: 0.31, atmosphere: 'Trace atmosphere', climate: 'Cryogenic surface temperatures', hazards: ['Extreme cold', 'Subsurface fractures'], discoveries: ['Subsurface cave network'], visited: false }
];

export const getPlanet = id => PLANETS.find(planet => planet.id === id) ?? null;
