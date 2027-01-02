import type { Facts, Span } from "./facts.ts";
import { LEXICON, type Checked } from "./words.ts";

/**
 * Counting the "do nots" isn't enough: "Do not drive if you feel unwell" and "Drive if you do not feel well" have one each.
 * This file reads which part of a sentence a "no" belongs to, and what it forbids. It only ever holds more lines than the count does.
 * Where it can't tell whether an instruction kept its "no", it holds the line for a person.
 */
/** "stop?" is a "deje", which can mean "stop using it" and "leave it on". */
type Says = "no" | "yes" | "open" | "stop?";
type Turn = { from: Span[]; to: Span[] };
type Words = {
  /** Words that forbid. Each works on what comes after it. */
  no: string;
  /** "Keep away", "stay off", "out of reach": they forbid without a "not". */
  away: string;
  /** The plainest of those: the English must have one too. */
  far: string; farToo?: string;
  /** "No need to", "don't worry": a "no" that forbids nothing. */
  ease: string;
  only: string; onlyToo: string; unless: string; unlessToo: string;
  /** Where a condition, a time or a reason starts. */
  sub: string;
  /** These start one too, but "after surgery do not drive" goes back to the instruction at the "not". */
  lead: string;
  but: string; and: string; or: string; may: string;
  /** "With food" and "on an empty stomach" are two ends of one thing. */
  fed: string; fasting: string;
  well: string; unwell: string;
  concepts: Record<string, string>;
};
const L = "(?<![\\p{L}\\d])", R = "(?![\\p{L}\\d])";
/** Endings of a Spanish or Portuguese verb, with "it" and "yourself" behind it. */
const V = "\\p{L}*";

const WORDS: Record<Checked, Words> = {
  en: {
    no: "(?:do|does|did|must|should|can|may|shall|will|would|could|might|need|is|are)\\s+not|not|never|cannot|no|nothing|none|neither|nor|avoid\\p{L}*|(?:do|does|did|ca|wo|should|would|could|must|is|are|has|have)n['’]?t|refrain\\p{L}*|abstain\\p{L}*|forbidden|prohibited|unsafe|npo|fast(?:ing)?(?=\\s+(?:for|before|from|after|overnight|until)|\\s*[.!]?$)|(?:instead of|rather than)",
    away: "(?:keep|stay|stand)(?:ing|s)?(?:\\s+(?!(?:and|or|until|if|when)\\s)[\\p{L}'’]+){0,4}?\\s+(?:away(?!\\s+with)|off|out(?:\\s+of(?:\\s+the)?\\s+reach|\\s+of)?|clear of|back from)|out of(?:\\s+the)?\\s+reach|hands off|refrain\\p{L}*|abstain\\p{L}*",
    far: "", farToo: "away|far|farther|further|distan\\p{L}*|off|out|outside|isolat\\p{L}*|separat\\p{L}*|refrain\\p{L}*|abstain\\p{L}*|abstinen\\p{L}*|apart|remote|protect\\p{L}*|leave|beyond",
    ease: "(?:do|does|did)(?:\\s+not|n['’]?t)\\s+(?:need|have)\\s+to|need\\s?n['’]?t|no need|not (?:necessary|needed|required)|(?:do(?:\\s+not|n['’]?t))\\s+(?:worry|hesitate|panic|be (?:afraid|scared|alarmed|worried|embarrassed))|no problem|no matter",
    only: "only(?!\\s+(?:about\\s+)?[\\d.]+\\s?%)", onlyToo: "only|alone|just|solely|exclusively|sole|single|limited|restrict\\p{L}*|need\\p{L}*|unless|except|nothing but|no other|by (?:it|your|them)sel\\p{L}+|simply|but|merely|until",
    unless: "unless|except if|except when", unlessToo: "unless|except|only|without|if not|until|otherwise|or else|but",
    sub: "if|when|whenever|unless|until|till|because|since|while|even if|even though|although|though|where|in case|so that|so|without|as long as|once", lead: "before|after|during|at|in|on|for|once|to",
    but: "but|however|instead|yet", and: "and|then", or: "or|nor", may: "can|may|could|please",
    fed: "(?:with|after)\\s+(?:some\\s+)?(?:food|meals?)|on a full stomach", fasting: "(?:on\\s+)?an?\\s+empty stomach|without\\s+(?:food|eating|a meal)|with no food",
    well: "(?:feel(?:s|ing)?|felt)\\s+(?:very\\s+|really\\s+)?(?:well|good|fine|ok|okay|all right|alright)",
    unwell: "(?:(?:do|does|did|are|is)(?:\\s+not|n['’]?t)|not|never)\\s+(?:feel(?:ing)?|felt)\\s+(?:\\p{L}+\\s+)?(?:well|good|right|fine|ok|okay)|(?:feel(?:s|ing)?|felt|are|is|get|gets|become|becomes)\\s+(?:very\\s+|really\\s+|at all\\s+)?(?:unwell|sick|ill|bad|poorly)|unwell|(?:are|is)(?:\\s+not|n['’]?t)\\s+well|not well",
    concepts: {
      drive: "driv(?:e|es|ing)", take: "tak(?:e|es|ing)(?!\\s+(?:a|an|off|out|care|your temperature|deep|part|place|it easy|blood|time|away|turns)(?!\\p{L}))|drink(?:ing)?", eat: "eat(?:ing|s)?", smoke: "smok(?:e|es|ing)", chew: "chew(?:ing)?", crush: "crush(?:ing)?", scratch: "scratch(?:ing)?", rub: "rub(?:bing)?", swim: "swim(?:ming)?",
      wash: "wash(?:ing)?", lift: "lift(?:ing)?", bend: "bend(?:ing)?", exercise: "exercis(?:e|es|ing)", touch: "touch(?:ing)?", remove: "remov(?:e|ing)|take off", open: "open(?:ing)?", shake: "shak(?:e|ing)", freeze: "freez(?:e|ing)", share: "shar(?:e|ing)", nurse: "breast-?feed(?:ing)?", sleep: "sleep(?:ing)?", walk: "walk(?:ing)?", run: "run(?:ning)?", swallow: "swallow(?:ing)?", shave: "shav(?:e|ing)", travel: "travel(?:l?ing)?", call: "call(?:ing)?", bathe: "bath(?:e|ing|s)?|(?:bath)?tub", shower: "shower(?:ing|s)?", wet: "wet", stop: "", press: "press(?:ing)?", pull: "pull(?:ing)?", squeeze: "squeez(?:e|ing)", cut: "cut(?:ting)?(?=\\s+(?:it|the|your|a|this)\\s)", dance: "danc(?:e|ing)",
      aspirin: "aspirin", ibuprofen: "ibuprofen|advil|motrin", acetaminophen: "acetaminophen|tylenol|paracetamol", naproxen: "naproxen|aleve", insulin: "insulin", metformin: "metformin", warfarin: "warfarin|coumadin", antibiotic: "antibiotics?", alcohol: "alcohol|beer|wine", milk: "milk", coffee: "coffee", juice: "juices?", water: "water", soap: "soap", salt: "salt", sugar: "sugar", ice: "ice", heat: "heat|heating pad|(?:hot|warm) (?:towel|compress)", cream: "creams?", lotion: "lotions?", blood: "",
    },
  },
  es: {
    no: "no|ni|nunca|jamás|tampoco|nada|ningun[oa]?|ningún|nadie|evit\\p{L}*|abst\\p{L}*|abstén\\p{L}*|proh[ií]b\\p{L}*|(?:haga|hacer|guarde|esté|estar|quédese)\\s+(?:en\\s+)?ayun\\p{L}*|ayun(?:e|en|ar)|en vez de|en lugar de",
    away: "lejos|alej\\p{L}*|apart(?:e|en|ar|ad[oa])\\p{L}*|fuera|aléj\\p{L}*|apárt\\p{L}*|absten\\p{L}*|abstén\\p{L}*|abstin\\p{L}*|proteg\\p{L}*|protej\\p{L}*|distancia\\p{L}*|distánci\\p{L}*|imp[ie]d\\p{L}*|salga\\p{L}*|aisl\\p{L}*|aísl\\p{L}*",
    far: "lejos|fuera (?:de su |del? )?alcance|aléj\\p{L}*|alejad[oa]s?|absten\\p{L}*|abstén\\p{L}*",
    ease: "no\\s+(?:es\\s+(?:necesario|obligatorio|preciso)|hace\\s+falta|(?:l[ea]s?\\s+)?necesit\\p{L}*|(?:se\\s+)?(?:tiene|tienen)\\s+que|hay\\s+(?:necesidad|problema|que preocuparse)|(?:se\\s+)?(?:pre)?ocup\\p{L}*|tenga\\s+(?:miedo|pena|vergüenza)|dude\\p{L}*|importa|se\\s+(?:alarme|asuste))|sin\\s+(?:miedo|problemas?|preocup\\p{L}*|dud\\p{L}*|temor|pena)",
    only: "s[oó]lo|solamente|únicamente|exclusivamente|nada más", onlyToo: "s[oó]l[oa]s?|solamente|únic\\p{L}*|exclusiv\\p{L}*|nada más|a menos que|a no ser que|salvo|excepto|más que|sino|apenas|tan s[oó]lo|hasta|simplemente|otr[oa]s?|por sí|si no",
    unless: "a menos que|a no ser que|salvo que|salvo si|excepto si|excepto cuando", unlessToo: "a menos que|a no ser que|salvo|excepto|s[oó]lo|solamente|únicamente|sin que|si no|sin|hasta|de lo contrario|pero|sino",
    sub: "si|cuando|aunque|porque|ya que|mientras|hasta|a menos que|a no ser que|salvo|excepto|en caso de|siempre que|para|sin|donde|una vez que|debido a", lead: "antes|después|luego|tras|durante|en|por|a|al",
    but: "pero|sino|sin embargo|en cambio|mas", and: "y|e|luego", or: "o|u|ni", may: "pued[ae]n?|por favor",
    fed: "(?:con|después de)\\s+(?:algo de\\s+|las?\\s+|un poco de\\s+)?(?:comidas?|alimentos?|comer)|con el estómago lleno", fasting: "(?:con\\s+|en\\s+)?(?:el\\s+|un\\s+)?estómago vacío|(?:en\\s+)?ayunas|sin\\s+(?:comida|comer|alimentos?|haber comido)",
    well: "(?:se\\s+|te\\s+|me\\s+)?(?:siente|sienta|sienten|sentirse|sintiendo|sintiéndose|encuentra)\\s+(?:muy\\s+)?bien|está\\s+bien",
    unwell: "no\\s+(?:se\\s+|te\\s+)?(?:est[aáé]\\s+)?(?:siente|sienta|sienten|sentirse|sintiendo|sintiéndose|encuentra)\\s*(?:se)?\\s+(?:\\p{L}+\\s+)?bien|(?:se\\s+|te\\s+)?(?:siente|sienta|sienten|sentirse|sintiendo|encuentra)\\s+(?:muy\\s+)?(?:mal|enferm[oa]s?|indispuest[oa]s?)|está\\s+(?:enferm[oa]|mal|indispuest[oa])|no está\\s+bien|malestar",
    concepts: {
      drive: `manej[aeo]${V}|conduzca${V}|conducir${V}`, take: `tom(?:e|en|ar|a|an|ando|árselo|arl[oae]s?|[eé]l[oae]s?|es|aba)|tóm(?:e|en)(?:se)?l[oae]s?|beb(?:a|an|er|iendo|erl[oa]s?)|béb(?:a|an)(?:se)?l[oa]s?`, eat: "coma|coman|comer|comiendo|comas|coma(?:l[oa]s?)", smoke: `fum(?:e|en|ar|ando)`, chew: `mastiqu${V}|mastíqu${V}|mastic${V}`, crush: `tritur${V}|tritúr${V}|aplast${V}|aplást${V}|machaqu${V}|machac${V}|machá${V}|muel[ae]${V}`, scratch: `rasqu${V}|rásqu${V}|rasc${V}`, rub: `frot${V}|fróte${V}|restrieg${V}|restrég${V}`, swim: "nad(?:e|en|ar|ando)",
      wash: `lav(?:e|en|ar|ando)${V}|láv${V}`, lift: `levante${V}|levantar(?:l[oa]s?)?|levánt${V}|cargue${V}|cargar`, bend: `dobl(?:e|ar|en)${V}|dóbl${V}|agach${V}|agách${V}`, exercise: "ejercicios?", touch: `toqu${V}|tóqu${V}|tocar${V}`, remove: `quit(?:e|en|ar|ando)${V}|quít${V}|retir(?:e|ar)${V}|retír${V}`, open: `abr(?:a|ir|an)${V}|ábr${V}`, shake: `agit${V}|agít${V}`, freeze: `congel(?:e|ar)${V}|congél${V}`, share: `compart(?:a|an|ir)${V}|compárt${V}`, nurse: `amamant${V}|dar pecho|dé pecho|lactancia`, sleep: "duerma|dormir|duerman", walk: "camin(?:e|ar|en|ando)", run: "corr(?:a|er|an)", swallow: `tragu${V}|trágu${V}|tragar${V}`, shave: `afeit${V}|aféit${V}|rasur${V}|rasúr${V}`, travel: "viaj(?:e|en|ar)", call: `llam(?:e|en|ar)(?:n?os)?|llám${V}`, bathe: `bañ(?:e|en|arse|ar|era)|báñ${V}|tina`, shower: `duch${V}|dúch${V}|regadera`, wet: `moj${V}|mój${V}`, press: `presion(?:e|ar)${V}|presión${V}l[oa]|apriet${V}|apriét${V}|apret${V}`, pull: `jal(?:e|ar)${V}|jál${V}|tir(?:e|ar) de`, squeeze: `exprim${V}|exprím${V}`, cut: `cort(?:e|ar)l[oa]s?|córt${V}`, dance: "bail(?:e|ar)",
      aspirin: "aspirinas?", ibuprofen: "ibuprofeno|advil|motrin", acetaminophen: "acetaminof[eé]n|paracetamol|tylenol", naproxen: "naproxeno|aleve", insulin: "insulina", metformin: "metformina", warfarin: "warfarina|coumadin", antibiotic: "antibióticos?", alcohol: "alcohol|cerveza|vino", milk: "leche", coffee: "café", juice: "jugos?|zumos?", water: "agua", soap: "jabón", salt: "sal", sugar: "azúcar", ice: "hielo", heat: "calor|almohadilla (?:térmica|eléctrica|caliente)|(?:toalla|compresa)s? (?:caliente|tibia)s?", cream: "cremas?|pomadas?", lotion: "lociones|loción",
    },
  },
  pt: {
    no: "não|nem|nunca|jamais|tampouco|nada|nenhum|nenhuma|ninguém|evit\\p{L}*|abst\\p{L}*|pro[ií]b\\p{L}*|(?:faça|fazer|fique|ficar|esteja|estar)\\s+(?:em\\s+|de\\s+)?jejum|jejue|jejuar|em vez de|ao invés de",
    away: "longe|afast\\p{L}*|fora|absten\\p{L}*|abstin\\p{L}*|proteg\\p{L}*|protej\\p{L}*|distância|distanci\\p{L}*|imp[ie][dç]\\p{L}*|saia|isol\\p{L}*",
    far: "longe|fora d[oe] alcance|afaste\\p{L}*|afastad[oa]s?|absten\\p{L}*",
    ease: "não\\s+(?:é\\s+(?:necessário|preciso|obrigatório)|precisa\\p{L}*|(?:tem|têm)\\s+(?:que|de)|há\\s+(?:necessidade|problema)|se\\s+preocup\\p{L}*|tenha\\s+(?:medo|vergonha|receio)|hesit\\p{L}*|importa|se\\s+assust\\p{L}*)|sem\\s+(?:medo|problemas?|preocup\\p{L}*|receio|hesitar)",
    only: "só|somente|apenas|unicamente|exclusivamente", onlyToo: "só|somente|apenas|unic\\p{L}*|únic\\p{L}*|exclusiv\\p{L}*|sozinh[oa]s?|a menos que|a não ser|salvo|exceto|até|simplesmente|outr[oa]s?|senão|se não|nada além",
    unless: "a menos que|a não ser que|salvo se|exceto se|exceto quando", unlessToo: "a menos que|a não ser|salvo|exceto|só|somente|apenas|sem que|se não|sem|até|caso contrário|mas",
    sub: "se|quando|embora|mesmo que|porque|já que|pois|enquanto|até|a menos que|a não ser que|salvo|exceto|em caso de|caso|desde que|para|sem|onde|assim que|devido a|que", lead: "antes|depois|após|durante|em|por|na|no|à|ao",
    but: "mas|porém|e sim|no entanto|em vez disso", and: "e|depois", or: "ou|nem", may: "pod[ea]m?|por favor",
    fed: "(?:com|após|depois de)\\s+(?:as?\\s+|um pouco de\\s+)?(?:comidas?|alimentos?|refeiç\\p{L}+|comer)|de estômago cheio", fasting: "(?:com\\s+o\\s+|de\\s+|em\\s+)?estômago vazio|(?:em\\s+)?jejum|sem\\s+(?:comida|comer|alimentos?|ter comido)",
    well: "(?:se\\s+)?(?:sente|sentir|sentindo|sentem|sentirem)(?:-se)?\\s+(?:muito\\s+)?bem|está\\s+bem|estiver\\s+bem",
    unwell: "não\\s+(?:se\\s+)?(?:est(?:á|iver|ão|iverem)\\s+)?(?:se\\s+)?(?:sente|sentir|sentindo|sentem|sentirem)(?:-se)?\\s+(?:\\p{L}+\\s+)?bem|(?:se\\s+)?(?:sente|sentir|sentindo|sentem|sentirem)(?:-se)?\\s+(?:muito\\s+)?(?:mal|doentes?|indispost[oa]s?)|(?:está|estiver)\\s+(?:doente|mal|indispost[oa])|não\\s+(?:está|estiver)\\s+bem|passar\\s+mal|passando\\s+mal|mal-estar",
    concepts: {
      drive: `dirij${V}|dirigir${V}|conduz${V}`, take: `tom(?:e|em|ar|ando)(?:-[oa]s?)?|tomá-l[oa]s?|beb(?:a|am|er|endo)(?:-[oa]s?)?|bebê-l[oa]s?`, eat: "coma|comam|comer|comendo", smoke: "fum(?:e|em|ar|ando)", chew: `mastig${V}`, crush: `tritur${V}|esmag${V}|amass${V}|moa`, scratch: `coc(?:e|ar|em)${V}|coç${V}`, rub: `esfreg${V}`, swim: "nad(?:e|em|ar|ando)",
      wash: `lav(?:e|em|ar|ando)${V}`, lift: `levant(?:e|ar)${V}|carregu${V}|carregar`, bend: `dobr(?:e|ar|em)${V}|curv(?:e|ar)${V}`, exercise: `exercícios?|exercite${V}`, touch: `toqu${V}|tocar${V}`, remove: `tir(?:e|em|ar)${V}|remov(?:a|er|am)${V}|retir(?:e|ar)${V}`, open: `abr(?:a|ir|am)${V}`, shake: `agit${V}`, freeze: `congel(?:e|ar)${V}`, share: `compartilh${V}`, nurse: `amament${V}`, sleep: "durma|dormir|durmam", walk: "caminh(?:e|ar|em|ando)|and(?:e|ar)", run: "corr(?:a|er|am)", swallow: `engol${V}|engul${V}`, shave: `depil${V}|raspe${V}|raspar`, travel: "viaj(?:e|em|ar)", call: `ligu${V}|ligar|telefon(?:e|ar)|cham(?:e|ar)`, bathe: "banheira|banhe-se", shower: "chuveiro|ducha", wet: `molh${V}`, press: `pression(?:e|ar)${V}|apert${V}`, pull: `pux${V}`, squeeze: `esprem${V}`, cut: `cort(?:e|á|ar)-l?[oa]s?`, dance: "danc(?:e|ar)|dançar",
      aspirin: "aspirinas?", ibuprofen: "ibuprofeno|advil", acetaminophen: "acetaminofeno|paracetamol|tylenol", naproxen: "naproxeno", insulin: "insulina", metformin: "metformina", warfarin: "varfarina", antibiotic: "antibióticos?", alcohol: "álcool|cerveja|vinho", milk: "leite", coffee: "café", juice: "sucos?", water: "água", soap: "sabão|sabonete", salt: "sal", sugar: "açúcar", ice: "gelo", heat: "calor|(?:toalha|compressa)s? (?:quente|morna)s?", cream: "cremes?|pomadas?", lotion: "loç(?:ão|ões)",
    },
  },
  zh: {
    no: "请勿|切勿|勿|不要|不得|不能|不可以?|不应该?|不该|不许|不宜|不准|不会|不再|别(?![人的处墅])|避免|禁止|严禁|禁食|禁酒|戒烟|戒酒|禁|忌|没有|没|未经|未(?!来)|无法|并非|而不是|而非|不(?!适|同|仅|但|良|断|过|管|论|久|安|舒服|一定|太|时|少|明|慎)",
    away: "远离|离开|拿不到|够不着|够不到|碰不到|接触不到|触及不到|无法(?:接触|拿)|以外|之外|保持距离|距离|隔离|防止|避开|躲开|保护|回避",
    far: "远离|拿不到|够不着|够不到|碰不到|接触不到|避开",
    ease: "无需|无须|不必|不用|不需要?|没必要|没有必要|没关系|没问题|没事|(?:不要|别|请勿|不)(?:担心|害怕|紧张|惊慌|着急|犹豫|客气)|不妨",
    only: "只有|只能|只可|只在|只(?!要)|仅|唯", onlyToo: "只(?!要)|仅|才|唯|除非|单独|单|否则|不过|以外|之外|直到",
    unless: "除非", unlessToo: "除非|除了|否则|只|才|未经|直到|不然|仅|但",
    sub: "如果|假如|倘若|若|万一|一旦|当|只要|除非|即使|虽然|尽管|因为|由于|直到|为了|以免|无论", lead: "",
    but: "但是?|不过|然而|而是|却|改为", and: "并且?|而且|然后|再|，|,", or: "或者?|和|及|、|也", may: "可以(?!吗)|可(?=[喝吃用服开])|能(?=喝|吃|开)|请(?!勿|不|别|避|远|停)",
    fed: "(?:随|和|与|同)(?:食物|餐|饭)(?:一起)?|饭后|餐后|进食后", fasting: "空腹|(?:不|没)吃(?:东西|饭)时",
    well: "(?:感觉|觉得|感到)(?:身体)?(?:很|非常|还)?(?:好(?![转些一])|舒服|良好|健康)|身体(?:很|还)?(?:好(?![转些一])|舒服)",
    unwell: "(?:感觉|觉得|感到)?(?:您|你)?(?:的)?(?:身体)?(?:感觉|觉得|感到)?(?:很|有些|有点)?(?:不太好|不好|不舒服|不适|不健康|难受|生病|恶心|不良|欠佳)|(?:并?没有|不)(?:感觉|觉得|感到)(?:身体)?(?:好|舒服)|生病|病了",
    concepts: {
      drive: "开车|驾驶|驾车", take: "服用|服药|吃药|口服|服(?!务|装|从|用)|喝|饮(?!食|料|水机|用水)", eat: "吃(?!药|喝)|进食|禁食|吃喝|饮食", smoke: "吸烟|抽烟|戒烟", chew: "咀嚼|嚼", crush: "压碎|碾碎|研碎|捣碎|磨碎", scratch: "抓挠|挠|搔", rub: "揉|搓|摩擦", swim: "游泳", wash: "洗(?!澡|衣)|清洗", lift: "提起|搬|举|提(?=重)", bend: "弯腰|弯曲", exercise: "锻炼|运动|健身", touch: "触摸|触碰|摸", remove: "取下|拆除|摘下|去掉|揭开|取出", open: "打开|拆开", shake: "摇晃|摇匀", freeze: "冷冻|冰冻", share: "共用|分享|共享", nurse: "母乳喂养|哺乳|喂奶", sleep: "睡觉|入睡", walk: "走路|行走|走动|步行", run: "跑步", swallow: "吞服|吞下|吞咽|整片吞", shave: "剃|刮", travel: "旅行|出行", call: "打电话|致电|拨打|联系", bathe: "泡澡|盆浴|浴缸", shower: "淋浴|冲澡|洗澡", wet: "弄湿|沾湿|打湿|沾水", press: "按压|挤压|按", pull: "拉扯|拉|拽", squeeze: "挤", cut: "切开|掰开|剪断", dance: "跳舞",
      aspirin: "阿司匹林", ibuprofen: "布洛芬", acetaminophen: "对乙酰氨基酚|扑热息痛|泰诺", naproxen: "萘普生", insulin: "胰岛素", metformin: "二甲双胍", warfarin: "华法林", antibiotic: "抗生素", alcohol: "酒(?!精)|饮酒|喝酒", milk: "牛奶|奶(?=送)", coffee: "咖啡", juice: "果汁|橙汁", water: "水(?!泡|肿|平)", soap: "肥皂|香皂", salt: "盐", sugar: "糖(?!尿)", ice: "冰敷|冰块|冰袋|用冰", heat: "热敷|热毛巾|加热垫|高温|热源", cream: "药膏|乳膏|软膏|面霜", lotion: "乳液|润肤露",
    },
  },
};
/** What a person does, against the things it is done with. */
const THINGS = new Set(["aspirin", "ibuprofen", "acetaminophen", "naproxen", "insulin", "metformin", "warfarin", "antibiotic", "alcohol", "milk", "coffee", "juice", "water", "soap", "salt", "sugar", "ice", "heat", "cream", "lotion"]);

/** Phrases that words.ts leaves out of the count, but that say here where a condition starts, or that a "no" is harmless. */
const KEEP = new Set(["a no ser que", "a menos que", "a não ser que", "除非", "sin embargo", "no importa", "não importa", "no matter"]);

const made = new Map<string, RegExp>();
const find = (text: string, words: string, lang: Checked): Span[] => {
  if (!words) return [];
  const key = `${lang}|${words}`; let re = made.get(key);
  if (!re) made.set(key, re = new RegExp(lang === "zh" ? `(?:${words})` : `${L}(?:${words})${R}`, "gu"));
  return [...text.matchAll(re)].map((m) => [m.index!, m.index! + m[0].length]);
};
const blank = (text: string, at: Span) => text.slice(0, at[0]) + "\u0001".repeat(at[1] - at[0]) + text.slice(at[1]);
const inside = (at: Span, list: Span[]) => list.some((x) => at[0] >= x[0] && at[0] < x[1]);

/** "Unwell" and "no se siente bien" mean the same. Where both sides say it, its "no" isn't an instruction and is taken out of the count. */
export function unwell(english: string, other: string, lang: Checked): { a: Span[]; b: Span[]; turned: boolean } {
  const see = (text: string, l: Checked) => { const bad = find(text, WORDS[l].unwell, l); return { bad, good: find(text, WORDS[l].well, l).filter((g) => !bad.some((x) => g[0] < x[1] && x[0] < g[1])) }; };
  const a = see(english, "en"), b = see(other, lang), both = a.bad.length > 0 && b.bad.length > 0;
  return { a: both ? a.bad : [], b: both ? b.bad : [], turned: (a.bad.length > 0 && !a.good.length && b.good.length > 0 && !b.bad.length) || (a.good.length > 0 && !a.bad.length && b.bad.length > 0 && !b.good.length) };
}

/** Cuts a text at its full stops, but not after "a. m.", "Dr." or inside a number. */
export function sentences(text: string): Span[] {
  const out: Span[] = []; let from = 0;
  for (const m of text.matchAll(/[。！？；;]|[.!?]+(?=\s|$)|\n/gu)) {
    const end = m.index! + m[0].length, tail = text.slice(Math.max(0, m.index! - 5), end);
    if (m[0] === "." && end < text.length && /(?<!\p{L})(?:[ap]\.?\s?m|dra?|sra?|mrs?|ms|no|st|vs|e\.g|i\.e|\p{L})\.$/u.test(tail) && !/^\s+\p{Lu}/u.test(text.slice(end)) ) continue;
    if (/\p{L}|\d/u.test(text.slice(from, end))) out.push([from, end]); from = end;
  }
  if (/\p{L}|\d/u.test(text.slice(from))) out.push([from, text.length]);
  return out;
}

type Read = { nos: Span[]; /** A "stop" or a "do not stop". Those have their own rule in stop.ts. */ stop: boolean; order: boolean; any: boolean; far: Span[]; away: Span[]; ease: Span[]; no: number; yes: number; says: Map<string, { how: Set<Says>; at: Span[] }>; food: Set<Says>; foodAt: Span[]; but: boolean };
/** Reads one sentence. Conditions ("if", "until", "before") are left out: only what is said in the instruction counts. */
function read(text: string, lang: Checked, f: Facts, from: number): Read {
  const w = WORDS[lang], zh = lang === "zh", here = (at: Span): Span => [at[0] - from, at[1] - from], mine = (at: Span) => at[0] >= from && at[0] < from + text.length;
  const out: Read = { nos: [], stop: false, order: false, any: false, far: find(text, w.far, lang), away: [], ease: [], no: 0, yes: 0, says: new Map(), food: new Set(), foodAt: [], but: false };
  type Event = { at: Span; is: Says | "sub" | "lead" | "comma" | "and" | "but" | "may" | "end" };
  const events: Event[] = []; let s = text;
  const put = (words: string, is: Event["is"], keep?: Span[]) => { for (const at of find(s, words, lang)) { events.push({ at, is }); keep?.push(at); s = blank(s, at); } };
  for (const at of find(s, LEXICON[lang].ignore.split("|").filter((x) => !KEEP.has(x)).join("|"), lang)) s = blank(s, at);
  out.any = find(s, w.no, lang).length > 0;
  const fasting = find(s, w.fasting, lang), fed = find(s, w.fed, lang);
  for (const at of fasting) s = blank(s, at);
  for (const x of f.stops) if (mine(x.at)) { const at = here(x.at); events.push({ at, is: x.bare && !x.not ? "stop?" : x.missed || (!x.sure && !x.not) ? "open" : x.way === "stop" ? "no" : "yes" }); if (x.sure && x.way === "stop" || x.not) out.stop = true; s = blank(s, at); }
  for (const x of f.limits) if (mine(x.at)) { const at = here(x.at); events.push({ at, is: "open" }); if (x.negated || x.way === "down") out.nos.push(at); s = blank(s, at); }
  put(w.ease, "open", out.ease);
  // "Out of reach" before "no": 拿不到 holds a 不.
  for (const at of find(s, w.away, lang)) { out.away.push(at); events.push({ at, is: "no" }); s = blank(s, at); }
  const nots: Span[] = []; put(w.no, "no", nots);
  // "没有X时": the "no" belongs to the time and not to the instruction.
  const subs: Span[] = [];
  if (zh) for (const m of s.matchAll(/(?<=^|[，,。；])[^，,。；]*?(?:时候?(?!间)|的话|之前|之后|以前|以后)/gu)) subs.push([m.index!, m.index! + m[0].length]);
  put(w.sub, "sub"); if (w.lead) put(w.lead, "lead"); put(w.but, "but"); put(w.may, "may");
  for (const m of s.matchAll(zh ? /[，,]/gu : /(?<!\d),|,(?!\d)|[:;()–—]/gu)) events.push({ at: [m.index!, m.index! + 1], is: "comma" });
  if (!zh) put(w.and, "and");
  out.but = events.some((e) => e.is === "but");
  const words: { at: Span; what: string }[] = [];
  for (const [what, re] of Object.entries(w.concepts)) for (const at of find(s, re, lang)) words.push({ at, what });
  for (const at of fasting) words.push({ at, what: "fasting" }); for (const at of fed) words.push({ at, what: "fed" });

  // Walk from left to right: what does the sentence say at this point, and is it still in the instruction?
  let state: Says = "yes", sub = false, soon = false, trailing = false, seen = 0, subAt = 0; const clause: { thing: string; at: Span }[] = [];
  const first = s.search(/[\p{L}\u0001]/u), ors = find(text, w.or, lang);
  const note = (what: string, how: Says, at: Span) => {
    if (what === "fasting" || what === "fed") { out.food.add(how === "open" ? how : (how === "no") === (what === "fed") ? "no" : "yes"); out.foodAt.push(at); return; }
    const had = out.says.get(what) ?? { how: new Set<Says>(), at: [] }; had.how.add(how); had.at.push(at); out.says.set(what, had);
    if (how === "no") out.no++; if (how === "yes") out.yes++;
  };
  const flush = (how: Says) => { for (const c of clause.splice(0)) note(c.thing, how, c.at); };
  const all = [...events.map((e) => ({ ...e, what: "" })), ...words.map((x) => ({ at: x.at, is: "word" as const, what: x.what }))].sort((a, b) => a.at[0] - b.at[0] || (a.is === "word" ? 1 : -1));
  for (const e of all) {
    const at = e.at, lost = zh && inside(at, subs);
    if (e.is === "word") {
      if (sub || lost) continue;
      if (e.what === "fasting" || e.what === "fed") note(e.what, state, at);
      else if (THINGS.has(e.what) && state === "yes" && !seen) clause.push({ thing: e.what, at });
      else { note(e.what, state, at); if (!THINGS.has(e.what)) { seen++; flush(state); } }
      continue;
    }
    if (e.is === "sub" || e.is === "lead") {
      if (e.is === "lead" && (sub || at[0] > first)) { continue; }
      // "so" and "that" after an instruction, and "sin" before a thing, all start something that is not the instruction itself.
      flush(state); sub = true; soon = e.is === "lead"; trailing = at[0] > first + 1; subAt = at[1]; continue;
    }
    if (sub || lost) {
      if (lost) continue;
      if (e.is === "comma") { sub = false; state = trailing && state !== "yes" ? "open" : "yes"; seen = 0; continue; }
      if (e.is === "but") { sub = false; state = "yes"; seen = 0; continue; }
      // "If you feel dizzy do not drive" has no comma. The "not" is far enough from the "if" to be the instruction.
      if (/^(?:avoid|never|evite|eviten|nunca|jam[aá]s)$/u.test(text.slice(...at)) && e.is === "no") { sub = false; state = "no"; if (nots.includes(at)) out.nos.push(at); out.order = true; seen = 0; continue; }
      const between = text.slice(subAt, at[0]), near = zh ? between.length < 4 : between.trim().split(/\s+/).filter(Boolean).length < (soon ? 1 : lang === "en" ? 3 : 2) || events.some((x) => x.is === "comma" && x.at[0] > at[0]) || /(?:\b(?:you|they|it|he|she|we|i|who|and|or)|(?<!\p{L})(?:y|e|o|ou|que))\s*$/iu.test(between);
      if (e.is === "no" && !trailing && !near) { sub = false; state = "no"; if (nots.includes(at)) out.nos.push(at); seen = 0; }
      continue;
    }
    if (e.is === "no") { if (clause.length) flush("no"); state = "no"; if (nots.includes(at)) out.nos.push(at); }
    else if (e.is === "yes" || e.is === "open" || e.is === "stop?") { flush(e.is); state = e.is; }
    else if (e.is === "may") { if (state !== "no") state = "yes"; else if (zh) { state = "yes"; seen = 0; } }
    else if (e.is === "but") { flush(state); state = "yes"; seen = 0; }
    else {
      flush(state); seen = 0;
      if (state === "no") {
        // "Do not eat, drink or smoke": an "or" later on carries the "no" over the comma.
        const rest = all.find((x) => x.at[0] > at[0] && ["sub", "but", "no", "yes"].includes(x.is))?.at[0] ?? text.length;
        if (!(e.is === "comma" && ors.some((o) => o[0] >= at[1] && o[0] <= rest))) state = "open";
      } else if (state !== "yes") state = e.is === "comma" ? "yes" : "open";
    }
  }
  flush(state);
  // "Do not", "you must not" and "no milk" are instructions. "It is not known" and "patients who do not cough" are statements.
  out.order ||= out.away.length > 0 || out.nos.some((at) => {
    const word = text.slice(...at), front = text.slice(0, at[0]).trim();
    if (/^(?:(?:is|are|may|might|would|could|did|does|will|need|has|have)(?: not|n['’]?t)|neither|none|nor|instead of|rather than|unsafe)$/.test(word)) return false;
    if (word === "avoid" && /(?<!\p{L})to$/u.test(front)) return false;
    return !/^(?:do not|do?n['’]?t|not|no|nothing)$/.test(word) || !front || /(?:[,:;(]|(?<!\p{L})(?:you|please|and|or|but|then|also|just|to|so|children|patients|people|adults|it|them|now|today|first|water|food))$/u.test(front) || front.split(/\s+/).length > 2 && word === "do not" && !/(?<!\p{L})(?:who|that|they|we|i|which|\p{L}+s)$/u.test(front);
  });
  // An "away" in a condition is no instruction, but then it isn't missing either.
  return out;
}

const only = (set: Set<Says>, how: Says) => set.size > 0 && [...set].every((x) => x === how);
/** Every place where an instruction lost its "no", or got one. `a` is the English. */
export function turned(a: string, b: string, lang: Exclude<Checked, "en">, fa: Facts, fb: Facts, masked: { a: string; b: string }): Turn[] {
  const x = WORDS.en, y = WORDS[lang], out: Turn[] = [], sa = sentences(a), sb = sentences(b);
  const paired = sa.length === sb.length, pairs: [Span, Span][] = paired ? sa.map((s, i) => [s, sb[i]]) : [[[0, a.length], [0, b.length]]];
  for (const [p, q] of pairs) {
    const r = read(masked.a.slice(...p), "en", fa, p[0]), t = read(masked.b.slice(...q), lang, fb, q[0]);
    const A = (list: Span[]): Span[] => list.slice(0, 2).map(([i, j]) => [i + p[0], j + p[0]]), B = (list: Span[]): Span[] => list.slice(0, 2).map(([i, j]) => [i + q[0], j + q[0]]);
    const noA = [...r.nos, ...r.away], noB = [...t.nos, ...t.away];
    // "Do not take it with food" and "tómelo sin comida" say the same.
    if (r.food.size === 1 && t.food.size === 1 && !r.food.has("open") && [...r.food][0] === [...t.food][0] && noA.length + noB.length === 1) continue;
    // 1. The instruction forbids something, and the other side forbids nothing.
    if (noA.length && !noB.length && !t.stop && r.order) { out.push({ from: A(noA.slice(0, 1)), to: B(t.ease) }); continue; }
    if (!noA.length && !r.stop && ((t.nos.length && (r.any || r.ease.length) && (r.ease.length || !t.ease.length)) || (t.far.length && !find(a.slice(...p), x.farToo!, "en").length))) { out.push({ from: A(r.ease), to: B(noB.slice(0, 1)) }); continue; }
    // 2. The same word is forbidden on one side and not on the other.
    for (const [what, m] of r.says) {
      const n = t.says.get(what); if (!n || n.how.has("stop?")) continue;
      if ((only(m.how, "no") && (n.how.has("yes") || !n.how.has("no"))) || (only(m.how, "yes") && only(n.how, "no"))) { out.push({ from: A(only(m.how, "no") && noA.length ? noA.slice(0, 1) : m.at), to: B(n.at) }); break; }
    }
    if ((only(r.food, "no") && only(t.food, "yes")) || (only(r.food, "yes") && only(t.food, "no"))) out.push({ from: A(r.foodAt), to: B(t.foodAt) });
    // 3. "No coma, pero beba": a "but" that the English doesn't have, behind a "no".
    if (noA.length && r.order && t.but && !r.but && !r.yes) out.push({ from: A(noA.slice(0, 1)), to: [] });
  }
  // 4. One "do not" sentence became two, and the second one forbids nothing.
  if (!paired && sb.length > sa.length && !out.length) {
    const ra = sa.map((s) => read(masked.a.slice(...s), "en", fa, s[0])), rb = sb.map((s) => read(masked.b.slice(...s), lang, fb, s[0]));
    const free = (l: Read[]) => l.filter((z) => !z.nos.length && !z.away.length && !z.ease.length && !z.stop).length;
    if (ra.some((z) => z.order && z.nos.length + z.away.length) && free(rb) > free(ra)) out.push({ from: ra.flatMap((z, i) => [...z.nos, ...z.away].map(([c, d]): Span => [c + sa[i][0], d + sa[i][0]])).slice(0, 1), to: [] });
  }
  const lost = (words: string, too: string, back: string, backToo: string) => {
    const m = find(a, words, "en"), n = find(b, back, lang);
    if (m.length && !find(b, too, lang).length) out.push({ from: m.slice(0, 1), to: [] });
    else if (n.length && !find(a, backToo, "en").length) out.push({ from: [], to: n.slice(0, 1) });
  };
  if (!out.length) lost(x.only, y.onlyToo, y.only, x.onlyToo);
  if (!out.length) lost(x.unless, y.unlessToo, y.unless, x.unlessToo);
  return out;
}
