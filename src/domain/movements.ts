export type Movement = {
  id: string;
  name: string;
  region: "Arms and hands" | "Trunk and legs";
  summary: string;
  scene: string;
  cue: string;
  goal: string;
  frequency: number;
  aliases: string[];
};

export const MOVEMENTS: Movement[] = [
  {
    id: "finger-grasp",
    name: "Finger grasp",
    region: "Arms and hands",
    summary: "Close the hand around a soft object.",
    scene: "your fingers curl around a soft towel, starting with the thumb and index finger",
    cue: "warm pressure gathering in the palm and fingertips",
    goal: "closing the hand with calm, even control",
    frequency: 392,
    aliases: ["grasp", "fingers", "grip", "hand"],
  },
  {
    id: "wrist-extension",
    name: "Wrist extension",
    region: "Arms and hands",
    summary: "Lift the wrist while the forearm stays steady.",
    scene: "the back of your hand floats upward as the forearm steadies",
    cue: "a light pull through the top of the wrist and forearm",
    goal: "lifting the wrist with clear alignment",
    frequency: 432,
    aliases: ["wrist"],
  },
  {
    id: "elbow-flexion",
    name: "Elbow flexion",
    region: "Arms and hands",
    summary: "Bring the forearm toward the shoulder.",
    scene: "your forearm glides toward the shoulder with smooth effort",
    cue: "firm support through the biceps and inner elbow",
    goal: "bringing the arm inward with steady confidence",
    frequency: 448,
    aliases: ["elbow"],
  },
  {
    id: "shoulder-flexion",
    name: "Shoulder flexion",
    region: "Arms and hands",
    summary: "Raise the arm forward.",
    scene: "your arm rises forward as if floating through warm water",
    cue: "space opening across the shoulder and upper chest",
    goal: "reaching forward without strain",
    frequency: 468,
    aliases: ["shoulder"],
  },
  {
    id: "trunk-activation",
    name: "Trunk activation",
    region: "Trunk and legs",
    summary: "Lengthen and steady the torso.",
    scene: "your torso grows taller and more centered over the spine",
    cue: "gentle firmness around the abdomen and lower back",
    goal: "holding upright balance with calm control",
    frequency: 384,
    aliases: ["trunk", "core", "posture"],
  },
  {
    id: "hip-flexion",
    name: "Hip flexion",
    region: "Trunk and legs",
    summary: "Lift the thigh as if starting a step.",
    scene: "the thigh begins to lift as the pelvis stays grounded and steady",
    cue: "warm engagement in the front of the hip and lower abdomen",
    goal: "initiating a clear upward step motion",
    frequency: 360,
    aliases: ["hip"],
  },
  {
    id: "knee-extension",
    name: "Knee extension",
    region: "Trunk and legs",
    summary: "Straighten the knee forward.",
    scene: "the knee lengthens forward and the lower leg straightens into space",
    cue: "steady pressure along the front of the thigh",
    goal: "extending the knee with smooth control",
    frequency: 352,
    aliases: ["knee"],
  },
  {
    id: "ankle-dorsiflexion",
    name: "Ankle dorsiflexion",
    region: "Trunk and legs",
    summary: "Lift the foot toward the shin.",
    scene: "your toes draw upward and the ankle clears the floor with ease",
    cue: "a crisp lift at the front of the ankle and shin",
    goal: "lifting the foot cleanly toward neutral",
    frequency: 336,
    aliases: ["ankle", "foot", "dorsiflexion"],
  },
];

export const REGIONS = ["Arms and hands", "Trunk and legs"] as const;

export function getMovement(id: string): Movement {
  return MOVEMENTS.find((movement) => movement.id === id) ?? MOVEMENTS[1];
}
