/** The words the checker knows, one table per language. Only languages in this file are checked by the machine. */
export type Checked = "en" | "es" | "pt" | "zh";
export type Unit = string;
export type Lexicon = {
  numbers: Record<string, number>;
  times: Record<string, number>;
  /** "1.500" is 1500 where the point groups thousands. */
  point: "decimal" | "group" | "either";
  units: [Unit, string][];
  periods: [string, string][];
  max: string; min: string; over: string; under: string;
  /** Words that say "do not". Each one counts. */
  not: string;
  /** Negatives that only repeat an earlier one, as in "no coma nada". */
  repeat?: string;
  /** Words that carry a "do not" on to a second verb. */
  carry?: string;
  /** Words that another language often turns into a "do not": "is gone" becomes "ya no tiene". They allow one, they don't ask for one. */
  soft: string;
  /** Phrases that hold a negative word but say no "do not". */
  ignore: string;
  before: string; after: string; left: string; right: string;
};

const EN: Lexicon = {
  numbers: { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 },
  times: { hundred: 100, thousand: 1e3, million: 1e6, billion: 1e9 },
  point: "decimal",
  units: [["mcg", "mcg|µg|μg|ug|micrograms?"], ["mg", "mg|milligrams?"], ["kg", "kg|kilograms?|kilos?"], ["ml", "ml|cc|milliliters?|millilitres?"], ["g", "g|grams?"],
    ["l", "liters?|litres?|l"], ["tbsp", "tbsp|tablespoons?|tablespoonfuls?"], ["tsp", "tsp|teaspoons?|teaspoonfuls?"], ["oz", "oz|ounces?"], ["lb", "lbs?|pounds?"],
    ["cup", "cups?|glass(?:es)?"], ["tablet", "tablets?|pills?|capsules?|caplets?"], ["drop", "drops?"], ["puff", "puffs?|sprays?"], ["f", "°\\s?f|degrees fahrenheit|degrees f"], ["c", "°\\s?c|degrees celsius|degrees c"],
    ["%", "%|percent|per cent"], ["min", "minutes?|mins?"], ["sec", "seconds?|secs?"], ["hour", "hours?|hrs?"], ["day", "days?"], ["week", "weeks?|wks?"], ["month", "months?"], ["year", "years?"],
    ["in", "inches|inch"], ["ft", "feet|foot"], ["cm", "cm|centimeters?|centimetres?"], ["m", "meters?|metres?|m"], ["time", "times"]],
  periods: [["day", "(?:an?|per|each|every|in an?|one)\\s+day|daily|everyday"], ["week", "(?:an?|per|each|every|one)\\s+week|weekly"], ["month", "(?:an?|per|each|every|one)\\s+month|monthly"], ["hour", "(?:an?|per|each|every|one)\\s+hour|hourly"], ["year", "(?:an?|per|each|every|one)\\s+year|yearly|annually"]],
  max: "no more than|not more than|at most|up to|a maximum of|maximum of|maximum", min: "at least|no less than|no fewer than|a minimum of|minimum of|minimum", over: "more than|over|above|greater than|higher than|older than|longer than|>|≥", under: "less than|under|below|fewer than|lower than|younger than|<|≤",
  not: "not|cannot|never|no|without|avoid|avoiding|avoided|nothing|none|nobody|neither|impossible|unsafe|unable|non-\\p{L}+|(?:advis|recommend|warn)\\p{L}* against|non(?!e(?!\\p{L})|etheless|sense)\\p{L}{5,}|(?:do|does|did|is|are|was|were|ca|wo|should|would|could|has|have|had|must)n['’]?t",
  carry: "or|nor", soft: "(?:keep|stay)(?:ing|s)?(?:\\s+(?!(?:and|or|until|if|when)\\s)[\\p{L}'’]+){0,4}?\\s+(?:away|off|out)|refrain\\p{L}*|abstain\\p{L}*|fast|fasting|gone|unless|unlikely|fails?|lack|except|free|rather than|against|out of|other than|different|differs?|var(?:y|ies|ied)|exclude[ds]?|unclear|uncertain|unknown|informal|absent|un\\p{L}+able|unnecessar(?:y|ily)", ignore: "not only|not just|whether or not|no matter|no longer than",
  before: "before|prior to", after: "after", left: "left", right: "right(?!\\s+(?:away|now|after|before))",
};
const ES: Lexicon = {
  numbers: { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, "dieciséis": 16, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, "veintiún": 21, veintiuna: 21, "veintidós": 22, veintidos: 22, "veintitrés": 23, veintitres: 23, veinticuatro: 24, veinticinco: 25, "veintiséis": 26, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 },
  times: { mil: 1e3, "millón": 1e6, millones: 1e6 },
  point: "either",
  units: [["mcg", "mcg|µg|μg|ug|microgramos?"], ["mg", "mg|miligramos?"], ["kg", "kg|kilogramos?|kilos?"], ["ml", "ml|cc|mililitros?"], ["g", "g|gr|gramos?"], ["l", "litros?|l"],
    ["tbsp", "cucharadas?"], ["tsp", "cucharaditas?"], ["oz", "oz|onzas?"], ["lb", "lbs?|libras?"], ["cup", "tazas?|vasos?"], ["tablet", "tabletas?|pastillas?|píldoras?|comprimidos?|cápsulas?"], ["drop", "gotas?"], ["puff", "inhalaciones|inhalación|disparos?|pulverizaciones|rociadas?"],
    ["f", "°\\s?f|grados fahrenheit|grados f"], ["c", "°\\s?c|grados cent[ií]grados|grados celsius|grados c"], ["%", "%|por ciento"], ["min", "minutos?|min"], ["sec", "segundos?"], ["hour", "horas?|hrs?|h"], ["day", "días?|dias?"], ["week", "semanas?"], ["month", "mes(?:es)?"], ["year", "años?"],
    ["in", "pulgadas?"], ["ft", "pies?"], ["cm", "cm|centímetros?"], ["m", "metros?|m"], ["time", "veces|vez"]],
  periods: [["day", "(?:al|por|cada|un|en el|a el) día|todos los días|a diario|diari[oa]s?|diariamente"], ["week", "(?:a la|por|cada|una) semana|todas las semanas|semanal(?:es|mente)?"], ["month", "(?:al|por|cada|un) mes|todos los meses|mensual(?:es|mente)?"], ["hour", "(?:por|cada|una|a la) hora"], ["year", "(?:al|por|cada|un) año|todos los años|anual(?:es|mente)?"]],
  max: "no más de|como máximo|un máximo de|máximo de|máximo|hasta", min: "al menos|por lo menos|como mínimo|un mínimo de|mínimo de|mínimo|no menos de", over: "más del?|>|≥|mayor(?:es)? (?:de|a|que)|superior(?:es)? a|por encima de|sobre", under: "menos del?|<|≤|menor(?:es)? (?:de|a|que)|inferior(?:es)? a|por debajo de",
  not: "no|sin|evite|eviten|evitar|evitando|evita|evitad[oa]s?|tampoco", repeat: "nunca|jamás|nada|nadie|ningún|ninguno|ninguna", carry: "ni",
  soft: "se desconoce", ignore: "no s[oó]lo|no solamente|a no ser que|a menos que|sin embargo|no obstante|no importa|evitan? que",
  before: "antes", after: "después|despues|luego|tras", left: "izquierd[oa]s?", right: "derech[oa]s?",
};
const PT: Lexicon = {
  numbers: { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, "três": 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 },
  times: { mil: 1e3, "milhão": 1e6, "milhões": 1e6, "bilhão": 1e9, "bilhões": 1e9 },
  point: "group",
  units: [["mcg", "mcg|µg|μg|ug|microgramas?"], ["mg", "mg|miligramas?"], ["kg", "kg|quilogramas?|quilos?"], ["ml", "ml|cc|mililitros?"], ["g", "g|gramas?"], ["l", "litros?|l"],
    ["tbsp", "colher(?:es)? de sopa"], ["tsp", "colher(?:es)? de chá"], ["oz", "oz|onças?"], ["lb", "lbs?|libras?"], ["cup", "xícaras?|copos?"], ["tablet", "comprimidos?|pílulas?|cápsulas?"], ["drop", "gotas?"], ["puff", "jatos?|inalações|inalação|borrifadas?"],
    ["f", "°\\s?f|graus fahrenheit|graus f"], ["c", "°\\s?c|graus celsius|graus c"], ["%", "%|por cento"], ["min", "minutos?|min"], ["sec", "segundos?"], ["hour", "horas?|hrs?|h"], ["day", "dias?"], ["week", "semanas?"], ["month", "m[êe]s(?:es)?"], ["year", "anos?"],
    ["in", "polegadas?"], ["ft", "pés?"], ["cm", "cm|centímetros?"], ["m", "metros?|m"], ["time", "vezes|vez"]],
  periods: [["day", "(?:ao|por|cada|um|a cada) dia|todos os dias|diári[oa]s?|diariamente"], ["week", "(?:por|cada|uma|à) semana|todas as semanas|semanal(?:mente)?|semanais"], ["month", "(?:ao|por|cada|um) mês|todos os meses|mensal(?:mente)?|mensais"], ["hour", "(?:por|cada|uma) hora"], ["year", "(?:ao|por|cada|um|no) ano|todos os anos|anual(?:mente)?|anuais"]],
  max: "não mais (?:de|do que|que)|no máximo|um máximo de|máximo de|máximo|até", min: "pelo menos|ao menos|no mínimo|um mínimo de|mínimo de|mínimo", over: "mais (?:d[eoa]s?|que)|>|≥|maior(?:es)? (?:de|do que|que)|superior(?:es)? a|acima d[eoa]s?", under: "menos (?:d[eoa]s?|que)|<|≤|menor(?:es)? (?:de|do que|que)|inferior(?:es)? a|abaixo de",
  not: "não|sem|evite|evitem|evitar|evitando|evita|evitad[oa]s?|tampouco", repeat: "nunca|jamais|nada|ninguém|nenhum|nenhuma", carry: "nem",
  soft: "se desconhece", ignore: "não só|não apenas|não somente|a não ser que|a menos que|não importa|evitam? que",
  before: "antes", after: "depois|após", left: "esquerd[oa]s?", right: "direit[oa]s?",
};
const ZH: Lexicon = {
  numbers: { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 },
  times: { 十: 10, 百: 100, 千: 1e3, 万: 1e4, 亿: 1e8 },
  point: "decimal",
  units: [["mcg", "微克|mcg|µg|μg"], ["mg", "毫克|mg"], ["kg", "公斤|千克|kg"], ["ml", "毫升|ml"], ["g", "克|g"], ["l", "升|l"], ["tbsp", "汤匙|大匙"], ["tsp", "茶匙|小匙"], ["oz", "盎司"], ["lb", "磅"], ["cup", "杯"], ["tablet", "片|粒|颗"], ["drop", "滴"], ["puff", "喷|吸"],
    ["f", "°\\s?f|℉|华氏度"], ["c", "°\\s?c|℃|摄氏度"], ["%", "%"], ["min", "分钟"], ["sec", "秒钟|秒"], ["hour", "小时|个小时|个钟头"], ["day", "天|日"], ["week", "周|个星期|星期|个礼拜"], ["month", "个月|月"], ["year", "年|岁"], ["in", "英寸"], ["ft", "英尺"], ["cm", "厘米|cm"], ["m", "米"], ["time", "次|遍|回"]],
  periods: [["day", "每天|每日|一天|一日|日常"], ["week", "每周|每星期|每个星期|一周|一个星期|一星期"], ["month", "每月|每个月|一个月"], ["hour", "每小时|每个小时|一小时|一个小时"], ["year", "每年|一年|年度"]],
  max: "最多|最长|最高|最大|不超过|不要超过|不得超过|不应超过|不能超过|请勿超过|多达|至多", min: "至少|最少|不少于|不低于", over: ">|≥|超过|高于|多于|大于", under: "<|≤|低于|少于|不到|不足|小于",
  not: "不|勿|没有|没|无(?!论|线|疑|锡|症状)|未(?!来)|避免|禁止|(?<![特类性区分个级告识辨差派])别(?![人的处墅])|并非|非(?![常洲典])",
  soft: "尚不", ignore: "不适|不同|不仅|不但|不良|不断|不过|不管|不论|不久|不安|不舒服|不一定|除非|差不多|不只|不等|不太|不妨|不时|不常|不少|不得不|无论|不明|不慎|从未|未知",
  before: "之前|以前|前(?=服|吃|喝|用|洗|，|。|\\d|[一二两三])|饭前|餐前", after: "之后|以后|后", left: "左", right: "右",
};
export const LEXICON: Record<Checked, Lexicon> = { en: EN, es: ES, pt: PT, zh: ZH };

const name = (s: string) => s.split(" ");
export const MONTHS: Record<"en" | "es" | "pt", string[]> = {
  en: name("january february march april may june july august september october november december"),
  es: name("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre"),
  pt: name("janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro"),
};
export const WEEKDAYS: Record<Checked, string[]> = {
  en: ["sundays?", "mondays?", "tuesdays?", "wednesdays?", "thursdays?", "fridays?", "saturdays?"],
  es: ["domingos?", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados?"],
  pt: ["domingos?", "segundas?-feiras?", "terças?-feiras?", "quartas?-feiras?", "quintas?-feiras?", "sextas?-feiras?", "sábados?"],
  zh: ["(?:星期|周|礼拜)[日天]", "(?:星期|周|礼拜)一", "(?:星期|周|礼拜)二", "(?:星期|周|礼拜)三", "(?:星期|周|礼拜)四", "(?:星期|周|礼拜)五", "(?:星期|周|礼拜)六"],
};
/** Words that show English was left in a translation. None of them is also a common Spanish or Portuguese word. */
export const ENGLISH = new Set(name("the with your you is are and of to it not take twice day daily when after before every for from this that if or by at on in be do don't"));
