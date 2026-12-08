export type CharacterScript = 'simplified' | 'traditional';

export interface Character {
  simplified: string;
  traditional: string;
  pinyin: string;
  jyutping: string;
  meaning: string;
}

export interface SessionConfiguration {
  script: CharacterScript;
  count: number;
}
