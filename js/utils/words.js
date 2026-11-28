// Amounts written out in Egyptian Franco: 145 -> "Miya w 5amsa w arbe3een geneh"

const ONES = ["", "wa7ed", "etnein", "talata", "arba3a", "5amsa", "setta", "sab3a", "tamanya", "tes3a",
  "3ashara", "7edashar", "etnashar", "talatashar", "arba3tashar", "5amastashar", "settashar", "saba3tashar", "tamantashar", "tes3atashar"];
const TENS = ["", "", "3eshreen", "talateen", "arbe3een", "5amseen", "setteen", "sab3een", "tamaneen", "tes3een"];
const HUNDREDS = ["", "miya", "mitein", "toltomiya", "rob3omiya", "5omsomiya", "sottomiya", "sob3omiya", "tomnomiya", "tos3omiya"];
// 3..10 thousands / millions use the short counted form ("talat alaf")
const COUNTED = ["", "", "", "talat", "arba3", "5amas", "set", "saba3", "taman", "tesa3", "3ashar"];

function below100(n) {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)];
  const u = n % 10;
  return u ? `${ONES[u]} w ${t}` : t;
}

function below1000(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts = [];
  if (h) parts.push(HUNDREDS[h]);
  if (r) parts.push(below100(r));
  return parts.join(" w ");
}

function scale(q, one, two, plural) {
  if (q === 1) return one;
  if (q === 2) return two;
  if (q <= 10) return `${COUNTED[q]} ${plural}`;
  return `${below1000(q)} ${one}`;
}

export function intWords(n) {
  if (n === 0) return "sefr";
  const parts = [];
  const mil = Math.floor(n / 1e6);
  const th = Math.floor((n % 1e6) / 1e3);
  const rest = n % 1e3;
  if (mil) parts.push(scale(mil, "milyon", "milyonein", "malayeen"));
  if (th) parts.push(scale(th, "alf", "alfein", "alaf"));
  if (rest) parts.push(below1000(rest));
  return parts.join(" w ");
}

export function amountInWords(v, currency) {
  const egp = /^(le|egp|e£|ج\.?م)$/i.test(String(currency).trim());
  const int = Math.floor(v + 1e-9);
  const piasters = Math.round((v - int) * 100);
  let w = intWords(int);
  if (int) w += egp ? (int === 1 ? " geneh" : int === 2 ? "" : " geneh") : ` ${currency}`;
  if (egp && int === 2) w = "geneheen";
  if (piasters) w += `${int ? " w " : ""}${intWords(piasters)} 2ersh`;
  if (!int && !piasters) w = egp ? "Sefr geneh" : `sefr ${currency}`;
  return w.charAt(0).toUpperCase() + w.slice(1);
}
