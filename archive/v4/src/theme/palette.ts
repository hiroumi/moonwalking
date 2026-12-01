// 月面基地シリーズ共通の色。色数は絞る: インク・紙・月面の灰・藍の空 + 灯りの黄 + 差し色の錆色。
export const C = {
  /** ペン（currentColor として svg に設定する）。純黒ではなく藍を帯びた墨。 */
  ink: '#262a40',
  /** 宇宙服などの「紙」。 */
  paper: '#f6f3ea',
  regolith: '#e4e1d8',
  shadow: '#c3bfb5',
  skyTop: '#10153a',
  skyBottom: '#2c3470',
  star: '#f3eedb',
  /** 暖かい灯り。 */
  lamp: '#f2c04c',
  /** 差し色（面積は小さく）。 */
  rust: '#c06a43',
  visor: '#2b3158',
  glass: '#dfe7f2',
} as const;
