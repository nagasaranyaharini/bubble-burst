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
    { level: 1, bubbles: 5, speedMultiplier: 1.0 },
    { level: 2, bubbles: 6, speedMultiplier: 1.28 },
    { level: 3, bubbles: 7, speedMultiplier: 1.6 },
    { level: 4, bubbles: 8, speedMultiplier: 1.9 },
    { level: 5, bubbles: 10, speedMultiplier: 2.35 }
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
