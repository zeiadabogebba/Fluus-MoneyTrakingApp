// Amounts written out in Egyptian Arabic, in Franco or Arabic script:
//   145 -> "Miya w 5amsa w arbe3een geneh" / "مية وخمسة وأربعين جنيه"
import { lang } from "../i18n.js";

const W = {
  fr: {
    ones: ["", "wa7ed", "etnein", "talata", "arba3a", "5amsa", "setta", "sab3a", "tamanya", "tes3a",
      "3ashara", "7edashar", "etnashar", "talatashar", "arba3tashar", "5amastashar", "settashar", "saba3tashar", "tamantashar", "tes3atashar"],
    tens: ["", "", "3eshreen", "talateen", "arbe3een", "5amseen", "setteen", "sab3een", "tamaneen", "tes3een"],
    hundreds: ["", "miya", "mitein", "toltomiya", "rob3omiya", "5omsomiya", "sottomiya", "sob3omiya", "tomnomiya", "tos3omiya"],
    counted: ["", "", "", "talat", "arba3", "5amas", "set", "saba3", "taman", "tesa3", "3ashar"],
    thousand: ["alf", "alfein", "alaf"], million: ["milyon", "milyonein", "malayeen"],
    and: " w ", zero: "sefr", pound: "geneh", twoPounds: "geneheen", piaster: "2ersh",
  },
  ar: {
    ones: ["", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة",
      "عشرة", "حداشر", "اتناشر", "تلتاشر", "أربعتاشر", "خمستاشر", "ستاشر", "سبعتاشر", "تمنتاشر", "تسعتاشر"],
    tens: ["", "", "عشرين", "تلاتين", "أربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"],
    hundreds: ["", "مية", "ميتين", "تلتمية", "ربعمية", "خمسمية", "ستمية", "سبعمية", "تمنمية", "تسعمية"],
    counted: ["", "", "", "تلات", "أربع", "خمس", "ست", "سبع", "تمن", "تسع", "عشر"],
    thousand: ["ألف", "ألفين", "آلاف"], million: ["مليون", "مليونين", "ملايين"],
    and: " و", zero: "صفر", pound: "جنيه", twoPounds: "جنيهين", piaster: "قرش",
  },
};

function below100(n, w) {
  if (n < 20) return w.ones[n];
  const tens = w.tens[Math.floor(n / 10)];
  const u = n % 10;
  return u ? `${w.ones[u]}${w.and}${tens}` : tens;
}

function below1000(n, w) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts = [];
  if (h) parts.push(w.hundreds[h]);
  if (r) parts.push(below100(r, w));
  return parts.join(w.and);
}

function scale(q, [one, two, plural], w) {
  if (q === 1) return one;
  if (q === 2) return two;
  if (q <= 10) return `${w.counted[q]} ${plural}`;
  return `${below1000(q, w)} ${one}`;
}

export function intWords(n, w = W[lang]) {
  if (n === 0) return w.zero;
  const parts = [];
  const mil = Math.floor(n / 1e6);
  const th = Math.floor((n % 1e6) / 1e3);
  const rest = n % 1e3;
  if (mil) parts.push(scale(mil, w.million, w));
  if (th) parts.push(scale(th, w.thousand, w));
  if (rest) parts.push(below1000(rest, w));
  return parts.join(w.and);
}

export function amountInWords(v, currency) {
  const w = W[lang];
  const egp = /^(le|egp|e£|ج\.?م|جنيه)$/i.test(String(currency).trim());
  const int = Math.floor(v + 1e-9);
  const piasters = Math.round((v - int) * 100);
  let out;
  if (!int && !piasters) out = `${w.zero} ${egp ? w.pound : currency}`;
  else {
    out = "";
    if (int) out = egp && int === 2 ? w.twoPounds : `${intWords(int, w)} ${egp ? w.pound : currency}`;
    if (piasters) out += `${int ? w.and : ""}${intWords(piasters, w)} ${w.piaster}`;
  }
  return lang === "fr" ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}
