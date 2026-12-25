// Bounded vocabulary for discovery. Never pass normalized text to consent checks.
const hindi = new Map(Object.entries({
  मुझे: "mujhe", चाहिए: "chahiye", कुछ: "kuch", खाना: "khana", दिखाओ: "dikhao",
  एक: "ek", दो: "do", तीन: "teen", चार: "chaar", पांच: "paanch", सौ: "sau",
  प्लेट: "plate", लोगों: "logon", के: "ke", लिए: "liye", और: "aur", भी: "bhi",
  वेज: "veg", शाकाहारी: "veg", जैन: "jain", डोसा: "dosa", डोसे: "dosa", इडली: "idli",
  पनीर: "paneer", मसाला: "masala", थाली: "thali", चावल: "rice", बिरयानी: "biryani",
  कम: "kam", तीखा: "teekha", मिर्च: "mirchi", बिना: "bina", नहीं: "nahi",
  मूंगफली: "peanut", दूध: "milk", अंडा: "egg", सोया: "soy", एलर्जी: "allergy",
  है: "hai", से: "se", तक: "tak", मिनट: "minute", अंदर: "andar", में: "mein",
  रुपये: "rupaye", रुपए: "rupaye", जल्दी: "jaldi", सस्ता: "sasta", बजट: "budget",
}));

export function mealText(text: string) {
  return text.replace(/[०-९]/g, n => String(n.charCodeAt(0) - 0x966))
    .replace(/[ऀ-ॣ॰-ॿ]+/gu, word => hindi.get(word) ?? word)
    .replace(/\bi['’]d like\b/g, "i want")
    .replace(/\b(?:mujhey|muje|mujko|mujhko|meko|mere liye|hamein|humein|hume)\b/g, "mujhe")
    .replace(/\b(?:cha+h[iy]+[ey]+|chaiye|chahie|chahye|chahiye)\b/g, "chahiye")
    .replace(/\b(?:dikha+o|dikha do|dikhana|bata+o|suggest karo|recommend karo|bata do)\b/g, "dikhao")
    .replace(/\b(?:deliver kar do|de dena|dena|kuch bhi|hona chahiye)\b/g, " ")
    .replace(/\b(?:aaj|abhi|bhai|yaar|plz|pls|sirf|bas|khaana|kuchh|ke liye|aa jaa?ye|mil jaa?ye|mil sakta hai|bhejo|bhej do|raat ke khane|nashta|naashta)\b/g, " ")
    .replace(/\bsha+ka+ha+ri\b/g, "veg")
    .replace(/\b(?:logon|logo)\b/g, "log")
    .replace(/\b(?:nhi|nahee|nahin|nai)\b/g, "nahi")
    .replace(/\b(?:binaa|bagair|bager)\b/g, "bina")
    .replace(/\b(?:mo{1,2}ng|mung|muung)(?:ph|f)[ai]l[iy]e?\b/g, "peanut")
    .replace(/\b(?:dudh|doodh)\b/g, "milk")
    .replace(/\b(?:kaju|badaam|badam)\b/g, "tree_nut")
    .replace(/\b(?:anda|ande)\b/g, "egg")
    .replace(/\b(?:allergy|alergy|allergi)\b/g, "allergy")
    .replace(/\bmat (?:daalna|dalna|daalo|dalo|rakhna)\b/g, "nahi")
    .replace(/\b(?:mirch[iy]?|teekhi|tikhi|teekhe)\b/g, "teekha")
    .replace(/\b(?:halka|thoda) (?:teekha|tikha|spicy)\b|\b(?:teekha|tikha|spicy) mat banana\b/g, "mild")
    .replace(/\b(teekha kam|kam teekha|kam tikha) rakhna\b/g, "$1")
    .replace(/\b(?:bilkul|ekdum) (?:teekha|tikha|spicy) nahi\b|\b(?:teekha|tikha|spicy) bilkul nahi\b/g, "no spice")
    .replace(/\b(?:zyada|jyada|zada) (?:teekha|tikha|spicy) nahi\b|\b(?:teekha|tikha|spicy) kam\b|\bkam spicy\b/g, "mild")
    .replace(/\b(?:sasti|saste|sastaa|sabse sasta)\b/g, "sasta")
    .replace(/\b(?:jaldi se|jaldi aane wala|jaldi aane wali|jldi)\b/g, "jaldi")
    .replace(/\b(?:rupay|rupey|rupaiye|rupye|rupe|rupaya|rupee)\b/g, "rupaye")
    .replace(/\b(\d+)(?: (?:rs|rupaye))? ke (?:under|neeche)\b/g, "under $1")
    .replace(/\b(ek|do|teen|chaar|char|paanch|panch|[1-9]) sau\b/g, (_, n: string) =>
      `${({ ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5 } as Record<string, number>)[n] ?? n}00`)
    .replace(/\b(\d+) (?:se kam|ke neeche|se (?:zyada|jyada|zada) nahi)\b/g, "$1 tak")
    .replace(/\b(\d+) (min(?:ute)?s?|rupaye|rs) (?:mein|me|se kam|se (?:zyada|jyada|zada) nahi)\b/g, "$1 $2")
    .replace(/\b(\d{3,}) (?:mein|me)\b/g, "$1 tak")
    .replace(/\b(\d+) ka budget\b/g, "budget $1")
    .replace(/\b(?:budget hai|budget mera)\b/g, "budget")
    .replace(/\bya\b/g, "or")
    .replace(/\s+/g, " ").trim();
}

// Match the whole utterance; a limit, negation or second action invalidates the command.
export function cartPhrase(value: string) {
  const s = value.replace(/\s+/g, " ").replace(/^(?:please|pls) /, "").replace(/ please$/, "");
  if (/^(?:cart|mera cart) (?:dikhao|dikha do|batao)$/.test(s)) return "cart";
  if (/^cart (?:khaali|khali|clear) (?:karo|kar do)$/.test(s)) return "clear cart";
  if (/^(?:bill|total|order preview|preview) (?:dikhao|dikha do|batao)$|^(?:checkout|order place) (?:karo|kar do)$/.test(s)) return "checkout";
  if (/^(?:mera )?order (?:kaha+n? hai\??|track karo|ka status batao)$/.test(s)) return "track";
  if (/^order cancel (?:karo|kar do)$/.test(s)) return "cancel order";
  if (/^(?:nahi[n]?|nhi|rehne do|ruk jao|nahi rehne do|नहीं)$/.test(s)) return "no";
  if (/^nay[ai] (?:request|search)$/.test(s)) return "new request";
  const normalized = s.replace(/\b(?:pehl[ae]|pahl[ae])\b/g, "first")
    .replace(/\b(?:doosr[ae]|dusr[ae]|doosri)\b/g, "second").replace(/\b(?:teesr[ae]|tisr[ae])\b/g, "third")
    .replace(/\b(?:isko|ise|iski quantity|iska)\b/g, "it");
  const add = /^(?:cart (?:me|mein) )?(d\d{4}|first|second|third|it)(?: wal[ae])?(?: ki)?(?: (\w+)(?: plates?)?)?(?: cart (?:me|mein))? (?:add (?:kar do|karo|kar dena)|daa?l do|daalo)$/.exec(normalized);
  if (add && (!add[2] || /^(?:\d{1,2}|ek|do|teen|cha?ar|pa?anch|one|two|three|four|five)$/.test(add[2])))
    return `add ${add[2] ? add[2] + " " : ""}${add[1]}`;
  const set = /^(d\d{4}|it)(?: ko| ki quantity)? (\w+)(?: plates?)? (?:kar do|kar dena|karo)$/.exec(normalized);
  if (set) return `make ${set[1]} ${set[2]}`;
  const remove = /^(?:cart se )?(d\d{4}|it)(?: ko)?(?: cart se)? (?:hata do|hatao|nikaal do|remove karo)$/.exec(normalized);
  if (remove) return `remove ${remove[1]}`;
  const swap = /^(d\d{4}|it) ki jagah (d\d{4}) (?:daa?l do|add karo)$/.exec(normalized);
  return swap ? `swap ${swap[1]} for ${swap[2]}` : value;
}

export function comparisonPhrase(text: string) {
  return text.toLowerCase().trim().replace(/\b(?:chalegaa|chlega|chalegi)\b/g, "chalega")
    .replace(/\b(?:zaruri|jaruri|zaroori|jaroori)\b/g, "zaroori")
    .replace(/\b(?:jldi|jaldi se)\b/g, "jaldi").replace(/\b(?:sastaa|saste)\b/g, "sasta")
    .replace(/\b(?:magar|pr|but ab)\b/g, "lekin")
    .replace(/^(?:sabse )?sast[ai](?: wal[ai])?[.!]?$/, "price")
    .replace(/^jaldi(?: wal[ai])?[.!]?$/, "speed");
}
