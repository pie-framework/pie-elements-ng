// A TypeScript port of pluralize 8.0.0 (MIT, see licenses/pluralize.txt): the same rules, applied in
// the same order. The UMD wrapper is gone, and the rule tables are fixed: the add*Rule functions
// remain for parity.

type Rule = [RegExp, string];
type WordMap = Record<string, string>;

const pluralRules: Rule[] = [];
const singularRules: Rule[] = [];
const uncountables: Record<string, true> = {};
const irregularPlurals: WordMap = {};
const irregularSingles: WordMap = {};

const has = (map: object, key: string): boolean => Object.hasOwn(map, key);

const sanitizeRule = (rule: RegExp | string): RegExp =>
  typeof rule === 'string' ? new RegExp(`^${rule}$`, 'i') : rule;

/** `token` in the case of `word`. */
const restoreCase = (word: string, token: string): string => {
  if (word === token) return token;
  if (word === word.toLowerCase()) return token.toLowerCase();
  if (word === word.toUpperCase()) return token.toUpperCase();
  if (word[0] === word[0].toUpperCase()) {
    return token.charAt(0).toUpperCase() + token.substr(1).toLowerCase();
  }
  return token.toLowerCase();
};

const interpolate = (str: string, args: unknown[]): string =>
  str.replace(/\$(\d{1,2})/g, (_match, index: string) => {
    const value = args[Number(index)];
    return typeof value === 'string' ? value : '';
  });

const replace = (word: string, rule: Rule): string =>
  // pluralize names the second replacer argument `index`: the first capture group when the rule
  // has one, the match offset when it has none. Only an empty match reads it, which only the
  // group-less rules produce.
  word.replace(rule[0], (...args: unknown[]) => {
    const match = args[0] as string;
    const result = interpolate(rule[1], args);
    if (match === '') return restoreCase(word[(args[1] as number) - 1], result);
    return restoreCase(match, result);
  });

const sanitizeWord = (token: string, word: string, rules: Rule[]): string => {
  if (!token.length || has(uncountables, token)) return word;
  let len = rules.length;
  while (len--) {
    const rule = rules[len];
    if (rule[0].test(word)) return replace(word, rule);
  }
  return word;
};

const replaceWord =
  (replaceMap: WordMap, keepMap: WordMap, rules: Rule[]) =>
  (word: string): string => {
    const token = word.toLowerCase();
    if (has(keepMap, token)) return restoreCase(word, token);
    if (has(replaceMap, token)) return restoreCase(word, replaceMap[token]);
    return sanitizeWord(token, word, rules);
  };

const checkWord =
  (replaceMap: WordMap, keepMap: WordMap, rules: Rule[]) =>
  (word: string): boolean => {
    const token = word.toLowerCase();
    if (has(keepMap, token)) return true;
    if (has(replaceMap, token)) return false;
    return sanitizeWord(token, token, rules) === token;
  };

const plural = replaceWord(irregularSingles, irregularPlurals, pluralRules);
const singular = replaceWord(irregularPlurals, irregularSingles, singularRules);

const addPluralRule = (rule: RegExp | string, replacement: string): void => {
  pluralRules.push([sanitizeRule(rule), replacement]);
};

const addSingularRule = (rule: RegExp | string, replacement: string): void => {
  singularRules.push([sanitizeRule(rule), replacement]);
};

const addUncountableRule = (word: RegExp | string): void => {
  if (typeof word === 'string') {
    uncountables[word.toLowerCase()] = true;
    return;
  }
  addPluralRule(word, '$0');
  addSingularRule(word, '$0');
};

const addIrregularRule = (single: string, pluralForm: string): void => {
  const p = pluralForm.toLowerCase();
  const s = single.toLowerCase();
  irregularSingles[s] = p;
  irregularPlurals[p] = s;
};

type Pluralize = {
  (word: string, count?: number, inclusive?: boolean): string;
  plural: (word: string) => string;
  singular: (word: string) => string;
  isPlural: (word: string) => boolean;
  isSingular: (word: string) => boolean;
  addPluralRule: typeof addPluralRule;
  addSingularRule: typeof addSingularRule;
  addUncountableRule: typeof addUncountableRule;
  addIrregularRule: typeof addIrregularRule;
};

/** `word` in the singular when `count` is 1, else in the plural, prefixed by `count` if `inclusive`. */
export const pluralize: Pluralize = Object.assign(
  (word: string, count?: number, inclusive?: boolean): string =>
    (inclusive ? `${count} ` : '') + (count === 1 ? singular(word) : plural(word)),
  {
    plural,
    singular,
    isPlural: checkWord(irregularSingles, irregularPlurals, pluralRules),
    isSingular: checkWord(irregularPlurals, irregularSingles, singularRules),
    addPluralRule,
    addSingularRule,
    addUncountableRule,
    addIrregularRule,
  }
);

const IRREGULAR: Array<[string, string]> = [
  // Pronouns.
  ['I', 'we'],
  ['me', 'us'],
  ['he', 'they'],
  ['she', 'they'],
  ['them', 'them'],
  ['myself', 'ourselves'],
  ['yourself', 'yourselves'],
  ['itself', 'themselves'],
  ['herself', 'themselves'],
  ['himself', 'themselves'],
  ['themself', 'themselves'],
  ['is', 'are'],
  ['was', 'were'],
  ['has', 'have'],
  ['this', 'these'],
  ['that', 'those'],
  // Words ending in with a consonant and `o`.
  ['echo', 'echoes'],
  ['dingo', 'dingoes'],
  ['volcano', 'volcanoes'],
  ['tornado', 'tornadoes'],
  ['torpedo', 'torpedoes'],
  // Ends with `us`.
  ['genus', 'genera'],
  ['viscus', 'viscera'],
  // Ends with `ma`.
  ['stigma', 'stigmata'],
  ['stoma', 'stomata'],
  ['dogma', 'dogmata'],
  ['lemma', 'lemmata'],
  ['schema', 'schemata'],
  ['anathema', 'anathemata'],
  // Other irregular rules.
  ['ox', 'oxen'],
  ['axe', 'axes'],
  ['die', 'dice'],
  ['yes', 'yeses'],
  ['foot', 'feet'],
  ['eave', 'eaves'],
  ['goose', 'geese'],
  ['tooth', 'teeth'],
  ['quiz', 'quizzes'],
  ['human', 'humans'],
  ['proof', 'proofs'],
  ['carve', 'carves'],
  ['valve', 'valves'],
  ['looey', 'looies'],
  ['thief', 'thieves'],
  ['groove', 'grooves'],
  ['pickaxe', 'pickaxes'],
  ['passerby', 'passersby'],
];

const PLURAL: Array<[RegExp | string, string]> = [
  [/s?$/i, 's'],
  // A word ending in a non-ASCII character stays as it is.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the range spans ASCII, as upstream's does
  [/[^\u0000-\u007F]$/i, '$0'],
  [/([^aeiou]ese)$/i, '$1'],
  [/(ax|test)is$/i, '$1es'],
  [/(alias|[^aou]us|t[lm]as|gas|ris)$/i, '$1es'],
  [/(e[mn]u)s?$/i, '$1s'],
  [/([^l]ias|[aeiou]las|[ejzr]as|[iu]am)$/i, '$1'],
  [
    /(alumn|syllab|vir|radi|nucle|fung|cact|stimul|termin|bacill|foc|uter|loc|strat)(?:us|i)$/i,
    '$1i',
  ],
  [/(alumn|alg|vertebr)(?:a|ae)$/i, '$1ae'],
  [/(seraph|cherub)(?:im)?$/i, '$1im'],
  [/(her|at|gr)o$/i, '$1oes'],
  [
    /(agend|addend|millenni|dat|extrem|bacteri|desiderat|strat|candelabr|errat|ov|symposi|curricul|automat|quor)(?:a|um)$/i,
    '$1a',
  ],
  [
    /(apheli|hyperbat|periheli|asyndet|noumen|phenomen|criteri|organ|prolegomen|hedr|automat)(?:a|on)$/i,
    '$1a',
  ],
  [/sis$/i, 'ses'],
  [/(?:(kni|wi|li)fe|(ar|l|ea|eo|oa|hoo)f)$/i, '$1$2ves'],
  [/([^aeiouy]|qu)y$/i, '$1ies'],
  [/([^ch][ieo][ln])ey$/i, '$1ies'],
  [/(x|ch|ss|sh|zz)$/i, '$1es'],
  [/(matr|cod|mur|sil|vert|ind|append)(?:ix|ex)$/i, '$1ices'],
  [/\b((?:tit)?m|l)(?:ice|ouse)$/i, '$1ice'],
  [/(pe)(?:rson|ople)$/i, '$1ople'],
  [/(child)(?:ren)?$/i, '$1ren'],
  [/eaux$/i, '$0'],
  [/m[ae]n$/i, 'men'],
  ['thou', 'you'],
];

const SINGULAR: Array<[RegExp | string, string]> = [
  [/s$/i, ''],
  [/(ss)$/i, '$1'],
  [/(wi|kni|(?:after|half|high|low|mid|non|night|[^\w]|^)li)ves$/i, '$1fe'],
  [/(ar|(?:wo|[ae])l|[eo][ao])ves$/i, '$1f'],
  [/ies$/i, 'y'],
  [/\b([pl]|zomb|(?:neck|cross)?t|coll|faer|food|gen|goon|group|lass|talk|goal|cut)ies$/i, '$1ie'],
  [/\b(mon|smil)ies$/i, '$1ey'],
  [/\b((?:tit)?m|l)ice$/i, '$1ouse'],
  [/(seraph|cherub)im$/i, '$1'],
  [
    /(x|ch|ss|sh|zz|tto|go|cho|alias|[^aou]us|t[lm]as|gas|(?:her|at|gr)o|[aeiou]ris)(?:es)?$/i,
    '$1',
  ],
  [/(analy|diagno|parenthe|progno|synop|the|empha|cri|ne)(?:sis|ses)$/i, '$1sis'],
  [/(movie|twelve|abuse|e[mn]u)s$/i, '$1'],
  [/(test)(?:is|es)$/i, '$1is'],
  [
    /(alumn|syllab|vir|radi|nucle|fung|cact|stimul|termin|bacill|foc|uter|loc|strat)(?:us|i)$/i,
    '$1us',
  ],
  [
    /(agend|addend|millenni|dat|extrem|bacteri|desiderat|strat|candelabr|errat|ov|symposi|curricul|quor)a$/i,
    '$1um',
  ],
  [
    /(apheli|hyperbat|periheli|asyndet|noumen|phenomen|criteri|organ|prolegomen|hedr|automat)a$/i,
    '$1on',
  ],
  [/(alumn|alg|vertebr)ae$/i, '$1a'],
  [/(cod|mur|sil|vert|ind)ices$/i, '$1ex'],
  [/(matr|append)ices$/i, '$1ix'],
  [/(pe)(rson|ople)$/i, '$1rson'],
  [/(child)ren$/i, '$1'],
  [/(eau)x?$/i, '$1'],
  [/men$/i, 'man'],
];

const UNCOUNTABLE: Array<RegExp | string> = [
  // Singular words with no plurals.
  'adulthood',
  'advice',
  'agenda',
  'aid',
  'aircraft',
  'alcohol',
  'ammo',
  'analytics',
  'anime',
  'athletics',
  'audio',
  'bison',
  'blood',
  'bream',
  'buffalo',
  'butter',
  'carp',
  'cash',
  'chassis',
  'chess',
  'clothing',
  'cod',
  'commerce',
  'cooperation',
  'corps',
  'debris',
  'diabetes',
  'digestion',
  'elk',
  'energy',
  'equipment',
  'excretion',
  'expertise',
  'firmware',
  'flounder',
  'fun',
  'gallows',
  'garbage',
  'graffiti',
  'hardware',
  'headquarters',
  'health',
  'herpes',
  'highjinks',
  'homework',
  'housework',
  'information',
  'jeans',
  'justice',
  'kudos',
  'labour',
  'literature',
  'machinery',
  'mackerel',
  'mail',
  'media',
  'mews',
  'moose',
  'music',
  'mud',
  'manga',
  'news',
  'only',
  'personnel',
  'pike',
  'plankton',
  'pliers',
  'police',
  'pollution',
  'premises',
  'rain',
  'research',
  'rice',
  'salmon',
  'scissors',
  'series',
  'sewage',
  'shambles',
  'shrimp',
  'software',
  'species',
  'staff',
  'swine',
  'tennis',
  'traffic',
  'transportation',
  'trout',
  'tuna',
  'wealth',
  'welfare',
  'whiting',
  'wildebeest',
  'wildlife',
  'you',
  /pok[eé]mon$/i,
  // Regexes.
  /[^aeiou]ese$/i, // "chinese", "japanese"
  /deer$/i, // "deer", "reindeer"
  /fish$/i, // "fish", "blowfish", "angelfish"
  /measles$/i,
  /o[iu]s$/i, // "carnivorous"
  /pox$/i, // "chickpox", "smallpox"
  /sheep$/i,
];

for (const [single, pluralForm] of IRREGULAR) addIrregularRule(single, pluralForm);
for (const [rule, replacement] of PLURAL) addPluralRule(rule, replacement);
for (const [rule, replacement] of SINGULAR) addSingularRule(rule, replacement);
for (const word of UNCOUNTABLE) addUncountableRule(word);
