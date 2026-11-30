import type { Coffee } from "./types";

export const builtInCoffees: Coffee[] = [
  {
    id: "native-golden-hour",
    builtIn: true,
    name: "Golden Hour",
    roaster: "Native",
    origin: "Colombia",
    producer: "Alex Bermudez",
    variety: "Castillo",
    process: "Double Anaerobic Thermal Shock",
    roast: "Light",
    tastingNotes: ["Lychee", "Yellow fruits", "Peach", "Apple"],
    notes: [
      "Very soluble processed coffee, so it uses a coarser grind and cooler water than a typical light roast.",
      "Best after 2-3 weeks off roast; may taste closed or harsh earlier.",
      "Settings may drift as it rests, so log the dialed-in grind.",
    ],
    adjustments: {
      pourover: [
        "Sour, thin, or under 2:30: grind finer (74-76 clicks).",
        "Bitter, dry, or over 3:30: grind coarser (84-86 clicks).",
        "Harsh or boozy at a normal time: lower the temp to 88-89°C before changing grind.",
        "Change grind 3-4 clicks at a time.",
      ],
    },
    dialIn: {
      pourover: { grinder: "Kingrinder K6", grinderId: "k6", grind: 80, unit: "clicks", step: { min: 3, max: 4 }, temp: 91 },
    },
  },
];
