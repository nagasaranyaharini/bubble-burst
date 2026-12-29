window.BubbleBurstConfig = {
  maxBubbles: 18,
  spawnIntervalMs: 750,
  minRadius: 22,
  maxRadius: 42,
  minSpeed: 28,
  maxSpeed: 58,
  pointsPerBubble: 10,
  levelBonusPoints: 50,
  bubblesPerLevel: 5,
  initialLives: 3,
  levels: [
    { level: 1, bubbles: 5, speedMultiplier: 1.0, sequence: [14, 3, 27, 9, 41] },
    { level: 2, bubbles: 6, speedMultiplier: 1.28, sequence: [22, 6, 35, 11, 48, 17] },
    { level: 3, bubbles: 7, speedMultiplier: 1.6, sequence: [53, 8, 29, 15, 44, 2, 61] },
    { level: 4, bubbles: 8, speedMultiplier: 1.9, sequence: [19, 64, 7, 38, 52, 13, 26, 75] },
    { level: 5, bubbles: 10, speedMultiplier: 2.35, sequence: [84, 12, 47, 5, 69, 31, 93, 18, 56, 24] }
  ],
  palette: [
    "#38bdf8",
    "#818cf8",
    "#f472b6",
    "#34d399",
    "#fbbf24",
    "#fb7185"
  ]
};
