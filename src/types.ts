export type CharacterScript = 'simplified' | 'traditional';
export type CharacterDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface CharacterExample {
  simplified: string;
  traditional: string;
  pinyin: string;
}

export interface Character {
  simplified: string;
  traditional: string;
  pinyin: string;
  jyutping: string;
  meaning: string;
  example: CharacterExample;
}

export interface SessionConfiguration {
  script: CharacterScript;
  difficulty: CharacterDifficulty;
  count: number;
}
