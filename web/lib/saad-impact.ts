export type SaadAchievement = {
  code: string;
  titleAr: string;
  unlocked: boolean;
  progress: number;
  target: number;
};

export type SaadImpactCard = {
  identity: {
    publicId: string;
    fullName: string;
    displayName: string;
    biography: string | null;
    location: {
      countryCode: string | null;
      city: string | null;
    };
    memberSince: string;
    roles: Array<{
      code: string;
      nameAr: string;
      nameEn: string;
    }>;
  };
  card: {
    level: number;
    totalPoints: number;
    nextLevelAt: number;
    levelProgress: number;
    frame: string;
  };
  quran: {
    bookmarks: number;
    completedWirds: number;
    completedKhatmahs: number;
    completedMemorizationSessions: number;
    completedMemorizationPlans: number;
    averageMemorizationGrade: number | null;
  };
  achievements: SaadAchievement[];
  unlockedAchievements: number;
  totalAchievements: number;
};

export type SaadGrowthStage = {
  code: 'SEED' | 'SPROUT' | 'SAPLING' | 'GROWING' | 'SHADE';
  title: string;
  description: string;
  minimumLevel: number;
  maximumLevel: number | null;
};

export const SAAD_GROWTH_STAGES: readonly SaadGrowthStage[] = [
  {
    code: 'SEED',
    title: 'بذرة الأثر',
    description: 'بداية هادئة؛ كل ورد وعلامة وخطوة نافعة تضع أول جذور الشجرة.',
    minimumLevel: 1,
    maximumLevel: 1,
  },
  {
    code: 'SPROUT',
    title: 'غرسة السعد',
    description: 'بدأ الأثر يظهر مع الاستمرار، وتفتح الغرسة أوراقها الأولى.',
    minimumLevel: 2,
    maximumLevel: 3,
  },
  {
    code: 'SAPLING',
    title: 'شتلة ثابتة',
    description: 'تكرار الورد والقراءة والحفظ صنع جذعًا أوضح ومراحل أكثر ثباتًا.',
    minimumLevel: 4,
    maximumLevel: 5,
  },
  {
    code: 'GROWING',
    title: 'شجرة نامية',
    description: 'رحلتك اتسعت، والإنجازات المفتوحة أصبحت فروعًا واضحة في شجرة الأثر.',
    minimumLevel: 6,
    maximumLevel: 8,
  },
  {
    code: 'SHADE',
    title: 'شجرة وارفة',
    description: 'مرحلة متقدمة تعبّر عن الاستمرار والتراكم الهادئ للأثر، بلا منافسة مزعجة.',
    minimumLevel: 9,
    maximumLevel: null,
  },
] as const;

export function growthStageForLevel(level: number): SaadGrowthStage {
  const safeLevel = Math.max(1, Math.floor(level));
  return (
    SAAD_GROWTH_STAGES.find((stage) =>
      safeLevel >= stage.minimumLevel &&
      (stage.maximumLevel === null || safeLevel <= stage.maximumLevel),
    ) ?? SAAD_GROWTH_STAGES[0]
  );
}

export function nextGrowthStage(level: number): SaadGrowthStage | null {
  const current = growthStageForLevel(level);
  const index = SAAD_GROWTH_STAGES.findIndex((stage) => stage.code === current.code);
  return index >= 0 ? SAAD_GROWTH_STAGES[index + 1] ?? null : null;
}

export function growthStageProgress(level: number, levelProgress: number): number {
  const current = growthStageForLevel(level);
  if (current.maximumLevel === null) return 100;
  const span = current.maximumLevel - current.minimumLevel + 1;
  const completedLevels = Math.max(0, level - current.minimumLevel);
  const value = ((completedLevels + Math.min(Math.max(levelProgress, 0), 100) / 100) / span) * 100;
  return Math.min(100, Math.max(0, Math.round(value)));
}
