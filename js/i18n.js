// Two UI languages: Egyptian Franco ("fr", Latin script, LTR) and Egyptian
// Arabic ("ar", Arabic script, RTL). Strings are plain text unless they
// contain markup on purpose (a few insight sentences use <b>/<strong>);
// callers pass already-escaped values.

const LANG_KEY = "fluus-lang";

function readLang() {
  try { return localStorage.getItem(LANG_KEY) === "ar" ? "ar" : "fr"; } catch { return "fr"; }
}

export let lang = readLang();

const D = {
  fr: {
    brand: "Fluus",
    "greet.night": "Sahran lessa?", "greet.morning": "Saba7 el 5eir", "greet.noon": "Masa2 el 5eir", "greet.evening": "Masa2 el nour",

    "nav.overview": "Molakhas", "nav.history": "Segel", "nav.analytics": "Ta7lil", "nav.budget": "Mizaneya",
    "nav.add": "Saggel masrouf", "nav.settings": "El E3dadat", "nav.theme": "Ghayar el shakl",
    "nav.prev": "El shahr elly fat", "nav.next": "El shahr elly gay",

    "days.last": "A5er Yom", "days.left": ({ n }) => `Fadel ${n} ${n <= 10 ? "Ayam" : "Yom"}`, "days.upcoming": "Gay", "days.closed": "5eles",

    // hero + tiles
    "pace.under": "Mashy Tamam", "pace.on": "Mazbout", "pace.over": "Bel Ra7a", "pace.overspent": "3adeena el 7ad",
    "pace.closed": "5eles", "pace.future": "Gay", "pace.none": "Mafeesh Mizaneya",
    "hero.carry": ({ a, m }) => `Ra7el ${a} mn ${m}`,
    "hero.future": ({ m }) => `Bet5atat l ${m} badry?`, "hero.new": "Shahr gedid, ahlan!",
    "hero.setupP": "Zawed el felous gaya mnein el shahr da — mortab, freelance, el 3eila — w Fluus hay7seblak el fadel.",
    "hero.setupBtn": "Zabat el Mizaneya",
    "hero.spentSoFar": "Etsaraf l7ad dlwa2ty", "hero.remaining": "El Fadel mn el Mizaneya", "hero.planned": "Mizaneya Mo5atata", "hero.ended": "5alast be",
    "track.spent": ({ p, a }) => `${p}% etsaraf (${a})`, "track.over": ({ a }) => `zawedt ${a}`, "track.left": ({ p }) => `${p}% fadel`,
    "track.aria": ({ p }) => `${p}% mn el mizaneya etsaraf`,
    "pill.day": "Masrouf el Yom", "pill.dayAmt": ({ a }) => `Te2dar tesraf ${a}`, "pill.nothingLeft": ({ a }) => `Mafadelsh 7aga — zawedt ${a}`,
    "pill.run": "Sor3et el Saraf", "run.under": ({ a }) => `${a} ta7t el mo3adal`, "run.on": "Mazbout 3al mo3adal", "run.over": ({ a }) => `${a} fo2 el mo3adal`,
    "hero.setLink": "Zawed masader el da5l 3ashan tetabe3 el fadel",
    "hero.cap": "El Sa2f", "hero.capSet": "7aded", "hero.capAria": "3adel el mizaneya",
    "tile.budget": "El Mizaneya", "tile.spent": "Etsaraf", "tile.status": "El 7ala",
    "title.left": ({ a }) => `Fluus · fadel ${a}`, "title.plain": "Fluus",

    // quick vault
    "vault.title": "Ma7faza Saree3a", "vault.manage": "Ta3deel", "vault.done": "5alas",
    "vault.first": "E3mel awel fe2a", "vault.firstSub": "w dous 3aleha tsaggel be sor3a",
    "vault.remove": ({ n }) => `Shil ${n}`, "vault.log": ({ n }) => `Saggel ${n}`, "vault.new": "Gedid", "vault.newSub": "fe2a",
    "vault.removed": ({ n }) => `Etshalet ${n} — el masarif el adeema mawgouda`,

    // latest
    "latest.title": "A5er Masrouf", "latest.view": "Shouf el Segel", "latest.edit": ({ n }) => `3adel ${n}`,

    // history
    "hist.kicker": ({ m }) => `Arsheef • ${m}`, "hist.title": "Segel el Masarif", "hist.total": "Egmaly el Saraf",
    "hist.alloc": "Tawzee3 el Masarif", "hist.recorded": ({ n }) => `${n} Masrouf Metsaggel`, "hist.rest": "Kol 7aga Tanya",
    "hist.all": ({ n }) => `El Kol (${n})`, "hist.today": ({ d }) => `Enharda — ${d}`, "hist.yday": ({ d }) => `Embare7 — ${d}`,
    "hist.emptyNone": "Lessa masraftsh 7aga", "hist.emptyFilter": "Mafeesh 7aga hena",
    "hist.emptyNoneSub": "Estamte3 tool ma heya mawgouda — dous 3ala fe2a fel Ma7faza 3ashan tsaggel awel masrouf.",
    "hist.emptyFilterSub": "Mafeesh masarif bel filter da.",
    "hist.end": ({ n, c }) => `${n} masrouf etsaggel ${c ? `ta7t ${c}` : "el shahr da"}`,

    // analytics
    "an.export": "Tasdeer", "an.pace": "Mo2asher el Saraf",
    "an.chip.under": "Mashy Tamam", "an.chip.on": "Sabet", "an.chip.over": "Saree3", "an.chip.overspent": "3adeena", "an.chip.closed": "5eles", "an.chip.none": "Bensaggel",
    "an.head.under": "Mashy 3al 7elw", "an.head.on": "Mazbout 3al 5etta", "an.head.over": "Bel ra7a ya basha", "an.head.overspent": "3adeena el sa2f",
    "an.head.closed": "El shahr 5eles", "an.head.none": "Bensaggel el masarif",
    "an.body.under": ({ gap, day, a }) => `Saraf-ak <b>${gap}% a2al</b> mn el mo3adal le yom ${day}. Hatwaffar ta2reeban <b>~${a}</b> el shahr da.`,
    "an.body.on": ({ avg }) => `Bteseraf fel motawaset <b>${avg}/yom</b> — fe 7dood 5% mn el 5etta.`,
    "an.body.onOver": ({ a }) => ` Law kammelt keda hatezwed <b>${a}</b> 3al sa2f a5er el shahr, fa bel ra7a shewaya.`,
    "an.body.onEnd": ({ a }) => ` Hat5allas el shahr be <b>~${a}</b>.`,
    "an.body.over": ({ gap, a }) => `Enta <b>${gap}% fo2</b> el mo3adal — bteseraf asra3 mn el shahr. Bel sor3a di hat5allas be <b>${a}</b>.`,
    "an.body.overspent": ({ a }) => `Saraft <b>${a}</b> aktar mn el mizaneya el shahr da.`,
    "an.body.closed": ({ s, r }) => `Saraft <b>${s}</b> w 5alast be <b>${r}</b>.`,
    "an.body.none": ({ s }) => `<b>${s}</b> etsaggel l7ad dlwa2ty. Zawed el mizaneya 3ashan tshouf el mo3adal.`,
    "an.body.zeroToday": " Masraftsh 7aga enharda — ma7fooz level 100.",
    "an.body.top": ({ n, p }) => ` ${n} akalet ${p}% mno.`,
    "an.ledger": "Segel Ma7aly", "an.ledgerSub": "Mat7foz 3al gehaz da · e3mel backup ay wa2t",
    "an.noData": "Lessa mafeesh data", "an.fresh": ({ a }) => `Shahr gedid w el ma7faza malyana — ${a} gahzeen. Yalla!`,
    "an.logFew": "Saggel kam masrouf w el charts hatesha8al.",
    "an.projected": "El Metwa2a3", "an.underCap": ({ a }) => `Ta7t el sa2f (${a})`, "an.overCap": ({ a }) => `Fo2 el sa2f (${a})`,
    "an.ended": "5alast be", "an.final": "El rased el neha2y", "an.cats": "El Fe2at", "an.inUse": "Mosta5dama el shahr da",
    "an.total": "Egmaly el Saraf", "an.nTx": ({ n }) => `${n} masrouf`, "an.avg": "El Motawaset / Yom", "an.overDays": ({ n }) => `3ala ${n} yom`,
    "an.top": "Akter Fe2a", "an.share": ({ n, p }) => `${n} · ${p}% mn el saraf`, "an.restName": "Kol 7aga tanya",
    "an.where": "Ra7et Fein", "an.whereSub": "El fe2at bel tarteeb", "an.catCount": ({ n }) => (n === 1 ? "1 Fe2a" : `${n} Fe2at`),
    "an.daily": "El Saraf el Yomy", "an.spike": ({ d }) => `Yom ${d} ertefa3`, "an.axToday": ({ d }) => `Enharda (${d})`, "an.dayPill": ({ n }) => `Yom ${n} (Enharda)`,

    // add sheet
    "add.title": "Saggel Masrouf", "add.edit": "3adel el Masrouf", "add.after": "El fadel ba3d da",
    "add.cat": "El Fe2a", "add.pick": "e5tar wa7da", "add.paidFrom": "Dafa3t mnein", "add.none": "mafeesh", "add.defaultTag": " · asasy",
    "add.notePh": "Molaz7a — mesal: 2 latte ma3 el shabab", "add.confirm": "Akked el Masrouf", "add.deletedAcct": "7esab etmasa7",
    "add.moved": ({ m }) => `Etna2al l ${m}`, "add.added": ({ c, a }) => `${c} — etdaf ${a}`, "add.addedLeft": ({ a, r }) => `Etdaf ${a} · fadel ${r}`,
    "add.deleted": "Etmasa7 el masrouf", "add.date": "Tare5 el masrouf", "add.time": "Wa2t el masrouf",

    // shared
    "c.delete": "Emsa7", "c.sure": "Akeed?", "c.sureTap": "Akeed? Dous tany", "c.save": "E7faz", "c.new": "Gedid", "c.undo": "RAGGA3", "c.close": "2efel",
    "c.zero": "Sefr geneh",

    // income
    "inc.title": "Masdar Da5l", "inc.edit": "3adel el Da5l", "inc.sub": ({ m }) => `Goz2 mn mizaneyet ${m}.`,
    "inc.ph": "El masdar — mesal: Mortab, Freelance, El 3eila", "inc.into": "Da5el fein", "inc.add": "Zawed Da5l",
    "inc.adds": ({ a }) => `beyzawed ${a}`, "inc.noChange": "mesh beyghayar ay rased", "inc.notDeposit": "Mesh eda3",
    "inc.suggest": ["Mortab", "Freelance", "El 3eila", "Shoghl Ganby", "Bonus", "Tawfeer"],
    "inc.saved": ({ s, edited, a }) => `${s} ${edited ? "et3adel" : "etdaf"} · el mizaneya ${a}`,
    "inc.nowIn": ({ n, a }) => ` · ${n} ba2a ${a}`,
    "inc.removed": "Etshal masdar el da5l", "inc.carried": ({ a }) => `Etra7al ${a}`, "inc.carrySource": ({ m }) => `Ra7el mn ${m}`,
    "inc.carriedTop": ({ a, n, t }) => `Etra7al ${a} · ${n} etzawed ${t} 3ashan yeghatty`,

    // budget screen
    "bud.kicker": ({ m }) => `Mizaneya • ${m}`, "bud.title": "El Mizaneya", "bud.total": "Egmaly el Mizaneya",
    "bud.sources": "Masader el Da5l", "bud.nSources": ({ n }) => (n === 1 ? "1 Masdar" : `${n} Masader`),
    "bud.pct": ({ p }) => `${p}% mn el mizaneya`, "bud.into": ({ a }) => ` · fe ${a}`, "bud.outside": "Bara el mizaneya", "bud.alsoCount": "Te7seb kaman fel mizaneya",
    "bud.alsoHint": "El da5l w el masarif fel 7esabat di beyet7esbo fel mizaneya. El ta7weel leehom mn 7esab bara el mizaneya beyzawedha, w el ta7weel menhom beyshil menha.",
    "bud.alsoOn": ({ a }) => `${a} ba2a fel mizaneya`, "bud.alsoOff": ({ a }) => `${a} etshal mn el mizaneya`,
    "bud.trNet": ({ a }) => `Ta7weelat lel mizaneya: ${a}`,
    "bud.empty": ({ m }) => `Lessa mafeesh da5l l ${m}. Zawed el felous gaya mnein — mortab, freelance, el 3eila… w hayetgamma3o fel mizaneya.`,
    "bud.addIncome": "Zawed masdar da5l", "bud.payday": "Yom el Mortab",
    "bud.paydayNote": ({ n }) => `El felous betenzel yom <strong>${n}</strong>`,
    "bud.paydayHint": "El shahr byebda2 mn el yom da l7ad el yom elly 2ablo fel shahr el gay.",
    "bud.paydaySet": ({ n }) => `Yom el mortab ba2a ${n}`,
    "bud.fundFrom": "El Mizaneya betetsaref mn",
    "bud.fundHint": "Ay masrouf mlhoush 7esab tany beyetshal mn el 7esab da, w el ra7el mn el shahr elly fat beyetsagel feeh.",
    "bud.fundNone": "E5tar 7esab 3ashan el masarif teetdefe3 mno w el ra7el yetsagel feeh.",
    "bud.fundSet": ({ a }) => `El mizaneya ba2et betetsaref mn ${a}`, "bud.move": "7awel", "bud.transfers": "Ta7weelat", "bud.trPhone": "mn el iPhone", "bud.trRemoved": "Etshal el ta7weel",
    "mv.title": "7awel Felous", "mv.from": "Mn", "mv.to": "Le", "mv.amt": "El Mablagh", "mv.save": "7awel",
    "mv.has": ({ a }) => `Feeh dlwa2ty ${a}.`, "mv.hint": "Law el 7esab fedy, ay masrouf mno ba3d keda hayban bel salb.",
    "mv.done": ({ a, f, t }) => `Et7awel ${a} mn ${f} le ${t}`, "bud.fundCleared": "El mizaneya mesh marbouta b 7esab",
    "bud.accounts": "7esabat el Saraf", "bud.addShort": "Zawed", "bud.totalAccts": "Egmaly kol el 7esabat",
    "bud.nAccts": ({ n }) => `${n} ${n === 1 ? "7esab" : "7esabat"} ma3 ba3d`, "bud.tracked": ({ t, n }) => `${t} mn ${n} 7esabat leeha rased`,
    "bud.default": "Asasy", "bud.noPurpose": "Mafeesh hadaf", "bud.setBal": "7ot rased",
    "bud.spent": ({ a }) => `−${a} el shahr da`, "bud.nothing": "Lessa mafeesh saraf",
    "bud.funds": ({ m, a }) => `Momawel mizaneyet ${m} · <b>${a}</b>`, "bud.left": ({ a }) => `fadel ${a}`,
    "bud.firstAcct": "Zawed awel 7esab", "bud.firstAcctSub": "Cash, InstaPay, card… 3ala kol masrouf 7aded dafa3to mnein.",
    "bud.unassigned": ({ n, a }) => `${n} masrouf (${a}) el shahr da mlhomsh 7esab — eftah wa7ed 3ashan t7addedlo.`,

    // account sheet
    "acct.new": "7esab Gedid", "acct.edit": "3adel el 7esab", "acct.preview": "7esab gedid", "acct.name": "El Esm",
    "acct.namePh": "mesal: InstaPay, Cash, CIB, Vodafone Cash", "acct.purpose": "El Hadaf",
    "acct.purposePh": "mesal: masarif yomeya, fawateer, shopping online", "acct.balance": "Rased awel el shahr",
    "acct.balancePh": "mesal: 20000 — law fady, beyet7seb mn el da5l w el masarif",
    "acct.balanceHint": "El felous elly kanet fel 7esab f awel el shahr (yom el mortab). Kol masarif el shahr elly betetdefe3 mno betetshal mnha, w el da5l elly byedkhol feeh beyetzawed.",
    "acct.icon": "El Icon", "acct.default": "El 7esab el Asasy", "acct.defaultSub": "Ay masrouf gedid beyetdefe3 mno ela law ghayart",
    "acct.create": "E3mel el 7esab", "acct.exists": "Fe 7esab bel esm da 5alas", "acct.nan": "El rased lazem yekoon ra2am",
    "acct.updated": ({ n }) => `Et3adel ${n}`, "acct.added": ({ n, def }) => `Etdaf ${n}${def ? " ka 7esab asasy" : ""}`,
    "acct.removed": ({ n }) => `Etshal ${n} — el masarif el adeema 7afza esmo`,

    // category sheet
    "cat.new": "Fe2a Gedida", "cat.preview": "fe2a gedida", "cat.ph": "El esm — mesal: molo5eya, gym, shisha…", "cat.create": "E3mel el Fe2a",
    "cat.exists": "El fe2a di mawgouda 5alas", "cat.created": ({ n }) => `Et3amalet ${n}!`,

    // settings
    "set.title": "El E3dadat", "set.lang": "El Logha", "set.currency": "Ramz el 3omla", "set.export": "Tasdeer backup", "set.import": "Estirad",
    "set.cloud": "Sync 3al Cloud", "set.sendCode": "Ab3at code el do5ool", "set.sending": "Bab3at…", "set.codePh": "Code 6 ar2am",
    "set.verify": "Ta2keed", "set.synced": "Tamam", "set.syncNow": "Sync dlwa2ty", "set.signOut": "Tasgeel 5orog",
    "set.wipe": "Emsa7 data el shahr da", "set.wipeSure": "Akeed? Da hayemsa7 el shahr kolo",
    "set.about": "Fluus v2 · el data bta3tak 3al gehaz da — e3mel backup kol shewaya",
    "set.backupDone": "Et7amel el backup", "set.restored": "Ragga3na el backup", "set.badFile": "Hmm, el file da mesh shakl backup Fluus",
    "set.wiped": ({ m }) => `Etmasa7 ${m}`, "set.currencySet": ({ v }) => `El 3omla ba2et ${v}`,

    // sync
    "sync.noKeys": "Zawed mafateeh Supabase fe config.js 3ashan el backup w el sync yeshta8alo.",
    "sync.signedInAs": ({ e }) => `Da5el be ${e}`, "sync.hint": "Od5ol be code 3al email 3ashan te3mel backup w sync ben agheztak.",
    "sync.syncing": "Ba3mel sync…", "sync.failed": "El sync fesel — hay7awel tany ma3 awel ta8yeer", "sync.offline": "Mafeesh net — hay3mel sync lama yerga3",
    "sync.done": "Et3amal sync dlwa2ty",
    "pend.title": "Mestany Radak", "pend.more": ({ n }) => `1 mn ${n}`, "pend.what": "De eh?", "pend.note": "Note", "pend.skip": "Mesh 3ayez",
    "pend.income": "＋ Da5l", "pend.to": ({ a }) => `7awel le ${a}`, "pend.from": ({ a }) => `7awel mn ${a}`,
    "pend.err": "Ma3rafnash ne7faz — shouf el net w garrab tany",
    "inbox.added": ({ n }) => (n === 1 ? "Etdaf 7aga wa7da mn el iPhone" : `Etdaf ${n} 7agat mn el iPhone`),
    "short.hint": "El key da beyeshghal el Shortcut 3al iPhone: Apple Pay w SMS el bank beyetdafo hena lewa7dohom.",
    "short.title": "Shortcut el iPhone", "short.sub": "Apple Pay w SMS el bank yetdafo lewa7dohom",
    "short.cibSub": "SMS el kart w InstaPay", "short.teldaSub": "Apple Pay w SMS BDC",
    "short.get": "Key el Shortcut", "short.copy": "Ensa5", "short.renew": "Key gedid",
    "short.copied": "Etnasa5 el key", "short.err": "Ma3rafnash ngeeb el key — et2aked en el SQL bta3 el Shortcut etshaghal fe Supabase", "sync.cloudErr": "Ma3rafnash nousal lel cloud — shaghaleen bel data el ma7aleya",
    "sync.loaded": "Tamam — gebna a5er nos5a mn el cloud", "sync.codeErr": ({ m }) => `Ma3rafnash neb3at el code: ${m}`,
    "sync.codeSent": "Ba3atna el code — shouf el email", "sync.badCode": "El code da mesh shaghal — garrab tany",
    "sync.signedIn": "Da5alt — ba3mel sync", "sync.backupFail": "Ma3rafnash ne3mel backup l a5er ta8yeerat — shouf el net w garrab tany",
    "sync.signedOut": "5aragt — el gehaz da etmasa7. El data bta3tak amaan fel cloud.",

    "bar.nothing": "mafeesh saraf",
    "nudge": "Ahlan! Zabat el mizaneya w e3mel el fe2at bta3tak",
  },

  ar: {
    brand: "فلوس",
    "greet.night": "سهران لسه؟", "greet.morning": "صباح الخير", "greet.noon": "مساء الخير", "greet.evening": "مساء النور",

    "nav.overview": "الملخص", "nav.history": "السجل", "nav.analytics": "التحليل", "nav.budget": "الميزانية",
    "nav.add": "سجّل مصروف", "nav.settings": "الإعدادات", "nav.theme": "غيّر الشكل",
    "nav.prev": "الشهر اللي فات", "nav.next": "الشهر اللي جاي",

    "days.last": "آخر يوم", "days.left": ({ n }) => (n === 2 ? "فاضل يومين" : n <= 10 ? `فاضل ${n} أيام` : `فاضل ${n} يوم`),
    "days.upcoming": "جاي", "days.closed": "خلص",

    "pace.under": "ماشي تمام", "pace.on": "مظبوط", "pace.over": "بالراحة", "pace.overspent": "عدّينا الحد",
    "pace.closed": "خلص", "pace.future": "جاي", "pace.none": "مفيش ميزانية",
    "hero.carry": ({ a, m }) => `رحّل ${a} من ${m}`,
    "hero.future": ({ m }) => `بتخطط لـ${m} بدري؟`, "hero.new": "شهر جديد، أهلاً!",
    "hero.setupP": "زوّد الفلوس جاية منين الشهر ده — مرتب، فريلانس، العيلة — وفلوس هيحسبلك الباقي.",
    "hero.setupBtn": "ظبّط الميزانية",
    "hero.spentSoFar": "اتصرف لحد دلوقتي", "hero.remaining": "الباقي من الميزانية", "hero.planned": "ميزانية مخططة", "hero.ended": "خلّصت بـ",
    "track.spent": ({ p, a }) => `اتصرف ${p}% (${a})`, "track.over": ({ a }) => `زوّدت ${a}`, "track.left": ({ p }) => `فاضل ${p}%`,
    "track.aria": ({ p }) => `اتصرف ${p}% من الميزانية`,
    "pill.day": "مصروف اليوم", "pill.dayAmt": ({ a }) => `تقدر تصرف ${a}`, "pill.nothingLeft": ({ a }) => `مفضلش حاجة — زوّدت ${a}`,
    "pill.run": "سرعة الصرف", "run.under": ({ a }) => `${a} تحت المعدل`, "run.on": "مظبوط على المعدل", "run.over": ({ a }) => `${a} فوق المعدل`,
    "hero.setLink": "زوّد مصادر الدخل عشان تتابع الباقي",
    "hero.cap": "السقف", "hero.capSet": "حدّد", "hero.capAria": "عدّل الميزانية",
    "tile.budget": "الميزانية", "tile.spent": "اتصرف", "tile.status": "الحالة",
    "title.left": ({ a }) => `فلوس · فاضل ${a}`, "title.plain": "فلوس",

    "vault.title": "المحفظة السريعة", "vault.manage": "تعديل", "vault.done": "خلاص",
    "vault.first": "اعمل أول فئة", "vault.firstSub": "ودوس عليها تسجّل بسرعة",
    "vault.remove": ({ n }) => `شيل ${n}`, "vault.log": ({ n }) => `سجّل ${n}`, "vault.new": "جديد", "vault.newSub": "فئة",
    "vault.removed": ({ n }) => `اتشالت ${n} — المصاريف القديمة موجودة`,

    "latest.title": "آخر مصروف", "latest.view": "شوف السجل", "latest.edit": ({ n }) => `عدّل ${n}`,

    "hist.kicker": ({ m }) => `أرشيف • ${m}`, "hist.title": "سجل المصاريف", "hist.total": "إجمالي الصرف",
    "hist.alloc": "توزيع المصاريف", "hist.recorded": ({ n }) => `${n} مصروف متسجّل`, "hist.rest": "كل حاجة تانية",
    "hist.all": ({ n }) => `الكل (${n})`, "hist.today": ({ d }) => `النهارده — ${d}`, "hist.yday": ({ d }) => `إمبارح — ${d}`,
    "hist.emptyNone": "لسه مصرفتش حاجة", "hist.emptyFilter": "مفيش حاجة هنا",
    "hist.emptyNoneSub": "استمتع طول ما هي موجودة — دوس على فئة في المحفظة عشان تسجّل أول مصروف.",
    "hist.emptyFilterSub": "مفيش مصاريف بالفلتر ده.",
    "hist.end": ({ n, c }) => `${n} مصروف اتسجّل ${c ? `تحت ${c}` : "الشهر ده"}`,

    "an.export": "تصدير", "an.pace": "مؤشر الصرف",
    "an.chip.under": "ماشي تمام", "an.chip.on": "ثابت", "an.chip.over": "سريع", "an.chip.overspent": "عدّينا", "an.chip.closed": "خلص", "an.chip.none": "بنسجّل",
    "an.head.under": "ماشي على الحلو", "an.head.on": "مظبوط على الخطة", "an.head.over": "بالراحة يا باشا", "an.head.overspent": "عدّينا السقف",
    "an.head.closed": "الشهر خلص", "an.head.none": "بنسجّل المصاريف",
    "an.body.under": ({ gap, day, a }) => `صرفك <b>أقل بـ${gap}%</b> من المعدل ليوم ${day}. هتوفّر تقريباً <b>~${a}</b> الشهر ده.`,
    "an.body.on": ({ avg }) => `بتصرف في المتوسط <b>${avg}/يوم</b> — في حدود 5% من الخطة.`,
    "an.body.onOver": ({ a }) => ` لو كمّلت كده هتزوّد <b>${a}</b> على السقف آخر الشهر، فبالراحة شوية.`,
    "an.body.onEnd": ({ a }) => ` هتخلّص الشهر بـ<b>~${a}</b>.`,
    "an.body.over": ({ gap, a }) => `إنت <b>فوق المعدل بـ${gap}%</b> — بتصرف أسرع من الشهر. بالسرعة دي هتخلّص بـ<b>${a}</b>.`,
    "an.body.overspent": ({ a }) => `صرفت <b>${a}</b> أكتر من الميزانية الشهر ده.`,
    "an.body.closed": ({ s, r }) => `صرفت <b>${s}</b> وخلّصت بـ<b>${r}</b>.`,
    "an.body.none": ({ s }) => `<b>${s}</b> اتسجّل لحد دلوقتي. زوّد الميزانية عشان تشوف المعدل.`,
    "an.body.zeroToday": " مصرفتش حاجة النهارده — محفوظ ليفل 100.",
    "an.body.top": ({ n, p }) => ` ${n} أكلت ${p}% منه.`,
    "an.ledger": "سجل محلي", "an.ledgerSub": "متحفوظ على الجهاز ده · اعمل باك أب أي وقت",
    "an.noData": "لسه مفيش بيانات", "an.fresh": ({ a }) => `شهر جديد والمحفظة مليانة — ${a} جاهزين. يلا!`,
    "an.logFew": "سجّل كام مصروف والرسوم هتشتغل.",
    "an.projected": "المتوقع", "an.underCap": ({ a }) => `تحت السقف (${a})`, "an.overCap": ({ a }) => `فوق السقف (${a})`,
    "an.ended": "خلّصت بـ", "an.final": "الرصيد النهائي", "an.cats": "الفئات", "an.inUse": "مستخدمة الشهر ده",
    "an.total": "إجمالي الصرف", "an.nTx": ({ n }) => `${n} مصروف`, "an.avg": "المتوسط / يوم", "an.overDays": ({ n }) => `على ${n} يوم`,
    "an.top": "أكتر فئة", "an.share": ({ n, p }) => `${n} · ${p}% من الصرف`, "an.restName": "كل حاجة تانية",
    "an.where": "راحت فين", "an.whereSub": "الفئات بالترتيب", "an.catCount": ({ n }) => (n === 1 ? "فئة واحدة" : `${n} فئات`),
    "an.daily": "الصرف اليومي", "an.spike": ({ d }) => `ارتفاع يوم ${d}`, "an.axToday": ({ d }) => `النهارده (${d})`, "an.dayPill": ({ n }) => `يوم ${n} (النهارده)`,

    "add.title": "سجّل مصروف", "add.edit": "عدّل المصروف", "add.after": "الباقي بعد ده",
    "add.cat": "الفئة", "add.pick": "اختار واحدة", "add.paidFrom": "دفعت منين", "add.none": "مفيش", "add.defaultTag": " · الأساسي",
    "add.notePh": "ملاحظة — مثلاً: 2 لاتيه مع الشباب", "add.confirm": "أكّد المصروف", "add.deletedAcct": "حساب اتمسح",
    "add.moved": ({ m }) => `اتنقل لـ${m}`, "add.added": ({ c, a }) => `${c} — اتضاف ${a}`, "add.addedLeft": ({ a, r }) => `اتضاف ${a} · فاضل ${r}`,
    "add.deleted": "اتمسح المصروف", "add.date": "تاريخ المصروف", "add.time": "وقت المصروف",

    "c.delete": "امسح", "c.sure": "متأكد؟", "c.sureTap": "متأكد؟ دوس تاني", "c.save": "احفظ", "c.new": "جديد", "c.undo": "رجّع", "c.close": "اقفل",
    "c.zero": "صفر جنيه",

    "inc.title": "مصدر دخل", "inc.edit": "عدّل الدخل", "inc.sub": ({ m }) => `جزء من ميزانية ${m}.`,
    "inc.ph": "المصدر — مثلاً: مرتب، فريلانس، العيلة", "inc.into": "داخل فين", "inc.add": "زوّد دخل",
    "inc.adds": ({ a }) => `بيزوّد ${a}`, "inc.noChange": "مش بيغيّر أي رصيد", "inc.notDeposit": "مش إيداع",
    "inc.suggest": ["مرتب", "فريلانس", "العيلة", "شغل جانبي", "بونص", "توفير"],
    "inc.saved": ({ s, edited, a }) => `${s} ${edited ? "اتعدّل" : "اتضاف"} · الميزانية ${a}`,
    "inc.nowIn": ({ n, a }) => ` · ${n} بقى ${a}`,
    "inc.removed": "اتشال مصدر الدخل", "inc.carried": ({ a }) => `اترحّل ${a}`, "inc.carrySource": ({ m }) => `مترحّل من ${m}`,
    "inc.carriedTop": ({ a, n, t }) => `اترحّل ${a} · ${n} زاد ${t} عشان يغطيه`,

    "bud.kicker": ({ m }) => `ميزانية • ${m}`, "bud.title": "الميزانية", "bud.total": "إجمالي الميزانية",
    "bud.sources": "مصادر الدخل", "bud.nSources": ({ n }) => (n === 1 ? "مصدر واحد" : `${n} مصادر`),
    "bud.pct": ({ p }) => `${p}% من الميزانية`, "bud.into": ({ a }) => ` · في ${a}`, "bud.outside": "برا الميزانية", "bud.alsoCount": "تتحسب كمان في الميزانية",
    "bud.alsoHint": "الدخل والمصاريف في الحسابات دي بتتحسب في الميزانية. التحويل ليهم من حساب برا الميزانية بيزوّدها، والتحويل منهم بيقلّلها.",
    "bud.alsoOn": ({ a }) => `${a} بقى في الميزانية`, "bud.alsoOff": ({ a }) => `${a} اتشال من الميزانية`,
    "bud.trNet": ({ a }) => `تحويلات للميزانية: ${a}`,
    "bud.empty": ({ m }) => `لسه مفيش دخل لـ${m}. زوّد الفلوس جاية منين — مرتب، فريلانس، العيلة… وهيتجمعوا في الميزانية.`,
    "bud.addIncome": "زوّد مصدر دخل", "bud.payday": "يوم المرتب",
    "bud.paydayNote": ({ n }) => `الفلوس بتنزل يوم <strong>${n}</strong>`,
    "bud.paydayHint": "الشهر بيبدأ من اليوم ده لحد اليوم اللي قبله في الشهر الجاي.",
    "bud.paydaySet": ({ n }) => `يوم المرتب بقى ${n}`,
    "bud.fundFrom": "الميزانية بتتصرف من",
    "bud.fundHint": "أي مصروف ملوش حساب تاني بيتشال من الحساب ده، والمترحّل من الشهر اللي فات بيتسجّل فيه.",
    "bud.fundNone": "اختار حساب عشان المصاريف تتدفع منه والمترحّل يتسجّل فيه.",
    "bud.fundSet": ({ a }) => `الميزانية بقت بتتصرف من ${a}`, "bud.move": "حوّل", "bud.transfers": "التحويلات", "bud.trPhone": "من الآيفون", "bud.trRemoved": "اتشال التحويل",
    "mv.title": "حوّل فلوس", "mv.from": "من", "mv.to": "لـ", "mv.amt": "المبلغ", "mv.save": "حوّل",
    "mv.has": ({ a }) => `فيه دلوقتي ${a}.`, "mv.hint": "لو الحساب فضي، أي مصروف منه بعد كده هيبان بالسالب.",
    "mv.done": ({ a, f, t }) => `اتحوّل ${a} من ${f} لـ${t}`, "bud.fundCleared": "الميزانية مش مربوطة بحساب",
    "bud.accounts": "حسابات الصرف", "bud.addShort": "زوّد", "bud.totalAccts": "إجمالي كل الحسابات",
    "bud.nAccts": ({ n }) => (n === 1 ? "حساب واحد" : `${n} حسابات مع بعض`), "bud.tracked": ({ t, n }) => `${t} من ${n} حسابات ليها رصيد`,
    "bud.default": "أساسي", "bud.noPurpose": "مفيش هدف", "bud.setBal": "حط رصيد",
    "bud.spent": ({ a }) => `−${a} الشهر ده`, "bud.nothing": "لسه مفيش صرف",
    "bud.funds": ({ m, a }) => `مموّل ميزانية ${m} · <b>${a}</b>`, "bud.left": ({ a }) => `فاضل ${a}`,
    "bud.firstAcct": "زوّد أول حساب", "bud.firstAcctSub": "كاش، إنستاباي، كارت… على كل مصروف حدّد دفعته منين.",
    "bud.unassigned": ({ n, a }) => `${n} مصروف (${a}) الشهر ده ملهومش حساب — افتح واحد عشان تحدّده.`,

    "acct.new": "حساب جديد", "acct.edit": "عدّل الحساب", "acct.preview": "حساب جديد", "acct.name": "الاسم",
    "acct.namePh": "مثلاً: إنستاباي، كاش، CIB، فودافون كاش", "acct.purpose": "الهدف",
    "acct.purposePh": "مثلاً: مصاريف يومية، فواتير، شوبينج أونلاين", "acct.balance": "رصيد أول الشهر",
    "acct.balancePh": "مثلاً: 20000 — لو فاضي، بيتحسب من الدخل والمصاريف",
    "acct.balanceHint": "الفلوس اللي كانت في الحساب أول الشهر (يوم المرتب). كل مصاريف الشهر اللي بتتدفع منه بتتشال منها، والدخل اللي بيدخل فيه بيتزوّد.",
    "acct.icon": "الأيقونة", "acct.default": "الحساب الأساسي", "acct.defaultSub": "أي مصروف جديد بيتدفع منه إلا لو غيّرت",
    "acct.create": "اعمل الحساب", "acct.exists": "فيه حساب بالاسم ده خلاص", "acct.nan": "الرصيد لازم يكون رقم",
    "acct.updated": ({ n }) => `اتعدّل ${n}`, "acct.added": ({ n, def }) => `اتضاف ${n}${def ? " كحساب أساسي" : ""}`,
    "acct.removed": ({ n }) => `اتشال ${n} — المصاريف القديمة حافظة اسمه`,

    "cat.new": "فئة جديدة", "cat.preview": "فئة جديدة", "cat.ph": "الاسم — مثلاً: ملوخية، جيم، شيشة…", "cat.create": "اعمل الفئة",
    "cat.exists": "الفئة دي موجودة خلاص", "cat.created": ({ n }) => `اتعملت ${n}!`,

    "set.title": "الإعدادات", "set.lang": "اللغة", "set.currency": "رمز العملة", "set.export": "صدّر باك أب", "set.import": "استيراد",
    "set.cloud": "مزامنة على الكلاود", "set.sendCode": "ابعت كود الدخول", "set.sending": "بابعت…", "set.codePh": "كود 6 أرقام",
    "set.verify": "تأكيد", "set.synced": "تمام", "set.syncNow": "زامن دلوقتي", "set.signOut": "تسجيل خروج",
    "set.wipe": "امسح بيانات الشهر ده", "set.wipeSure": "متأكد؟ ده هيمسح الشهر كله",
    "set.about": "فلوس v2 · بياناتك على الجهاز ده — اعمل باك أب كل شوية",
    "set.backupDone": "اتحمّل الباك أب", "set.restored": "رجّعنا الباك أب", "set.badFile": "همم، الملف ده مش شكل باك أب فلوس",
    "set.wiped": ({ m }) => `اتمسح ${m}`, "set.currencySet": ({ v }) => `العملة بقت ${v}`,

    "sync.noKeys": "زوّد مفاتيح Supabase في config.js عشان الباك أب والمزامنة يشتغلوا.",
    "sync.signedInAs": ({ e }) => `داخل بـ ${e}`, "sync.hint": "ادخل بكود على الإيميل عشان تعمل باك أب ومزامنة بين أجهزتك.",
    "sync.syncing": "باعمل مزامنة…", "sync.failed": "المزامنة فشلت — هنحاول تاني مع أول تغيير", "sync.offline": "مفيش نت — هنزامن لما يرجع",
    "sync.done": "اتعملت مزامنة دلوقتي",
    "pend.title": "مستني ردك", "pend.more": ({ n }) => `1 من ${n}`, "pend.what": "دي إيه؟", "pend.note": "ملاحظة", "pend.skip": "مش عايز",
    "pend.income": "＋ دخل", "pend.to": ({ a }) => `حوّل لـ${a}`, "pend.from": ({ a }) => `حوّل من ${a}`,
    "pend.err": "معرفناش نحفظ — شوف النت وجرّب تاني",
    "inbox.added": ({ n }) => (n === 1 ? "اتضافت حاجة واحدة من الآيفون" : `اتضاف ${n} حاجات من الآيفون`),
    "short.hint": "المفتاح ده بيشغّل الـShortcut على الآيفون: Apple Pay ورسايل البنك بيتضافوا هنا لوحدهم.",
    "short.title": "Shortcut الآيفون", "short.sub": "Apple Pay ورسايل البنك يتضافوا لوحدهم",
    "short.cibSub": "رسايل الكارت وإنستاباي", "short.teldaSub": "Apple Pay ورسايل BDC",
    "short.get": "مفتاح الـShortcut", "short.copy": "انسخ", "short.renew": "مفتاح جديد",
    "short.copied": "اتنسخ المفتاح", "short.err": "معرفناش نجيب المفتاح — اتأكد إن ملف الـSQL بتاع الـShortcut اتشغّل في Supabase", "sync.cloudErr": "معرفناش نوصل للكلاود — شغالين بالبيانات المحلية",
    "sync.loaded": "تمام — جبنا آخر نسخة من الكلاود", "sync.codeErr": ({ m }) => `معرفناش نبعت الكود: ${m}`,
    "sync.codeSent": "بعتنا الكود — شوف الإيميل", "sync.badCode": "الكود ده مش شغال — جرّب تاني",
    "sync.signedIn": "دخلت — باعمل مزامنة", "sync.backupFail": "معرفناش نعمل باك أب لآخر تغييرات — شوف النت وجرّب تاني",
    "sync.signedOut": "خرجت — الجهاز ده اتمسح. بياناتك أمان في الكلاود.",

    "bar.nothing": "مفيش صرف",
    "nudge": "أهلاً! ظبّط الميزانية واعمل الفئات بتاعتك",
  },
};

export function t(key, vars = {}) {
  const v = D[lang][key] ?? D.fr[key];
  if (v === undefined) return key;
  return typeof v === "function" ? v(vars) : v;
}

// Apply language to the document: dir/lang plus every static [data-i18n*] node.
export function applyLang() {
  const root = document.documentElement;
  root.lang = lang === "ar" ? "ar-EG" : "ar-Latn-EG";
  root.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
}

export function setLang(next) {
  lang = next === "ar" ? "ar" : "fr";
  try { localStorage.setItem(LANG_KEY, lang); } catch {}
  applyLang();
}
