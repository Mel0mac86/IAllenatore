export const MUSCLES = ["Petto", "Schiena", "Spalle", "Braccia", "Gambe", "Glutei", "Core", "Cardio", "Mobilità"] as const;
export const EQUIPMENT = ["Bilanciere", "Manubri", "Macchina", "Cavi", "Corpo libero", "Kettlebell", "Elastici", "Altro"] as const;

export type CatalogExercise = { name: string; muscle: string; equipment: string };
const e = (name: string, muscle: string, equipment: string): CatalogExercise => ({ name, muscle, equipment });

export const CATALOG: CatalogExercise[] = [
  e("Panca piana con bilanciere", "Petto", "Bilanciere"), e("Panca inclinata con manubri", "Petto", "Manubri"),
  e("Chest press", "Petto", "Macchina"), e("Croci ai cavi", "Petto", "Cavi"), e("Piegamenti sulle braccia", "Petto", "Corpo libero"),
  e("Stacco da terra", "Schiena", "Bilanciere"), e("Rematore con bilanciere", "Schiena", "Bilanciere"),
  e("Rematore con manubrio", "Schiena", "Manubri"), e("Lat machine", "Schiena", "Macchina"), e("Pulley basso", "Schiena", "Cavi"),
  e("Trazioni alla sbarra", "Schiena", "Corpo libero"), e("Lento avanti con bilanciere", "Spalle", "Bilanciere"),
  e("Lento avanti con manubri", "Spalle", "Manubri"), e("Alzate laterali", "Spalle", "Manubri"), e("Face pull", "Spalle", "Cavi"),
  e("Curl con manubri", "Braccia", "Manubri"), e("Curl con bilanciere", "Braccia", "Bilanciere"),
  e("Push down ai cavi", "Braccia", "Cavi"), e("French press", "Braccia", "Manubri"), e("Dip alle parallele", "Braccia", "Corpo libero"),
  e("Squat con bilanciere", "Gambe", "Bilanciere"), e("Front squat", "Gambe", "Bilanciere"), e("Goblet squat", "Gambe", "Kettlebell"),
  e("Leg press", "Gambe", "Macchina"), e("Leg extension", "Gambe", "Macchina"), e("Leg curl", "Gambe", "Macchina"),
  e("Affondi con manubri", "Gambe", "Manubri"), e("Split squat bulgaro", "Gambe", "Manubri"), e("Calf raise in piedi", "Gambe", "Macchina"),
  e("Stacco rumeno", "Glutei", "Bilanciere"), e("Hip thrust", "Glutei", "Bilanciere"), e("Ponte glutei", "Glutei", "Corpo libero"),
  e("Swing con kettlebell", "Glutei", "Kettlebell"), e("Plank", "Core", "Corpo libero"), e("Side plank", "Core", "Corpo libero"),
  e("Dead bug", "Core", "Corpo libero"), e("Pallof press", "Core", "Cavi"), e("Tapis roulant", "Cardio", "Macchina"),
  e("Vogatore", "Cardio", "Macchina"), e("Cyclette", "Cardio", "Macchina"), e("Mobilità anche 90/90", "Mobilità", "Corpo libero"),
  e("Cat-cow", "Mobilità", "Corpo libero"), e("Pull apart con elastico", "Mobilità", "Elastici"),
];
