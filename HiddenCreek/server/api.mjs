// src/contact.ts
var nameKey = (value) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}]/gu, "");
function cleanPhone(value) {
  return value.normalize("NFKC").replace(/[\s().-]/g, "");
}
function phoneKey(value) {
  const digits = cleanPhone(value).replace(/^(?:\+|00)/, "");
  const kenya = digits.match(/^(?:2540?|0)?([17]\d{8})$/);
  return kenya ? "254" + kenya[1] : digits;
}
function contactErrors(data, sw, minor) {
  const errors = {};
  const name = nameKey(data.emergency || "");
  const t = (en, ki) => sw ? ki : en;
  if (!name || name === nameKey(data.rider || "") || minor && name === nameKey(data.guardian || "")) {
    errors.emergency = minor ? t("Please give the full name of someone other than the child or their guardian.", "Andika jina kamili la mtu mwingine tofauti na mtoto na mlezi wake.") : t("Please enter someone else\u2019s full name. We need a person we can call for you.", "Tafadhali andika jina kamili la mtu mwingine tunayoweza kumpigia simu kwa niaba yako.");
  }
  for (const k of ["phone", "contact"]) {
    const v = cleanPhone(data[k] || "");
    if (!/^\+?[0-9]{8,15}$/.test(v) || /^(\d)\1+$/.test(v.replace(/^\+/, ""))) errors[k] = t("Check this phone number. Include the country code for numbers outside Kenya.", "Hakiki namba hii. Kwa namba za nje ya Kenya, weka msimbo wa nchi.");
  }
  if (!errors.phone && !errors.contact && phoneKey(data.phone) === phoneKey(data.contact))
    errors.contact = t("Please use a different phone number for your emergency contact.", "Tafadhali tumia namba tofauti ya simu ya mtu wa kupigiwa wakati wa dharura.");
  return errors;
}

// src/terms.ts
var version = "HC-2026-12-23.2";
function wording(sw, minor) {
  const t = (en, k) => sw ? k : en;
  return {
    terms: [
      [t("Who can ride and what it costs", "Vigezo na malipo"), t("One rider at a time. Registration starts at age 7. For ages 7\u201316, a parent or legal guardian must come along, give permission in person and stay until the ride is over. The same rule applies at 17. Each child must want to ride. A phone call, a signed note or a school booking alone won\u2019t do. Before you pay KSh 1,000, our team must check the approved age and weight limits and make sure the harness fits. We can only offer a ride if all checks pass. Please pay before registering.", "Mtu mmoja kwa kila safari. Usajili unaanza katika umri wa miaka 7. Kwa watoto wa miaka 7\u201316, mzazi au mlezi halali lazima aje na mtoto, atoe ruhusa ana kwa ana na abaki hadi safari iishe. Sharti hili linawahusu pia wenye miaka 17. Mtoto mwenyewe lazima akubali. Simu, barua au nafasi iliyowekwa na shule pekee haitoshi. Kabla ya kulipa KSh 1,000, wahudumu wetu lazima wahakikishe umri na uzito vinaruhusiwa na mikanda inamtosha mshiriki. Safari inaruhusiwa tu baada ya ukaguzi wote kupita. Tafadhali lipa kabla ya kujisajili.")],
      [t("What to expect on the ride", "Utakachotarajia safarini"), t("You\u2019ll travel about 200 metres over the river, up to 60 metres above the ground. Your guide will show you how to sit, what braking feels like and what to do if you stop along the way. Please ask questions before you set off.", "Utavuka mto kwa zipline yenye urefu wa takriban mita 200, hadi mita 60 kutoka ardhini. Mwongozaji atakuonyesha jinsi ya kukaa na kukueleza utakavyohisi wakati wa kufunga breki na la kufanya ukikwama njiani. Uliza maswali kabla ya kuanza.")],
      [t("Understanding the risks", "Kuelewa hatari"), t("Even with safety checks, you could slip on the approach, fall, collide with something or stop suddenly. Weather or equipment problems may leave you suspended over water while help arrives. These risks include serious injury, permanent disability, drowning or death.", "Hata baada ya ukaguzi wa usalama, unaweza kuteleza njiani, kuanguka, kugonga kitu au kusimama ghafla. Hali ya hewa au hitilafu ya vifaa inaweza kukuacha ukining\u2019inia juu ya mto ukisubiri msaada. Unaweza kujeruhiwa vibaya, kupata ulemavu wa kudumu, kuzama au kufa.")],
      [t("Getting ready for your ride", "Afya na maagizo"), t("Do not ride while impaired by alcohol, drugs or medication. If pregnant, unwell, recently injured or unsure about fitness, pause and seek medical advice privately. Wear closed shoes, secure hair and loose items and attend the briefing. Let staff fit and check the helmet and harness. Wait for the signal. Never unclip, touch the cable or attempt self-rescue. Report concerns or injuries immediately.", "Usishiriki ukiathiriwa na pombe, vilevi au dawa. Ukiwa mjamzito, mgonjwa, umejeruhiwa karibuni au una shaka kuhusu afya yako, subiri na upate ushauri wa kitabibu kwa faragha. Vaa viatu vinavyofunika miguu, funga nywele na vitu vinavyolegea. Sikiliza maagizo. Wahudumu wafunge na kukagua kofia na mikanda. Subiri ishara. Usifungue mikanda, kushika waya au kujaribu kujiokoa mwenyewe. Ripoti hatari au jeraha mara moja.")],
      [t("If you change your mind or we have to stop", "Uamuzi wako na marejesho"), t("You can change your mind any time before you set off. If you feel too nervous to ride, bring your receipt to reception. You can put the full unused ride fee towards other services here at Hidden Creek. If we stop your ride before you set off, you can choose a full refund or book again at no extra cost. Staff can stop activities for weather, equipment, unsafe behaviour or other safety concerns. Registration does not authorise launch.", "Unaweza kubadili uamuzi wako kabla ya safari kuanza. Ukiogopa kuendelea, leta risiti yako mapokezini. Unaweza kutumia ada yote ya safari ambayo hujatumia kulipia huduma nyingine hapa Hidden Creek. Hoteli ikisitisha safari kabla ya kuanza, chagua kurejeshewa pesa zote au kupanga safari nyingine bila malipo. Wahudumu wanaweza kusimamisha safari kutokana na hali ya hewa, vifaa, tabia au hatari nyingine. Usajili haukupi ruhusa ya kuanza.")],
      [t("Our responsibilities and how to reach us", "Wajibu na malalamiko"), t("We have a duty to take reasonable care of you, maintain our equipment, supervise riders and arrange help in an emergency. Staff may call rescuers and your nominated contact. Your legal rights, including claims for negligence, remain. Contact the resort with your reference for help or a complaint. You can also approach the relevant Kenyan authority or courts.", "Tuna wajibu wa kuchukua tahadhari zinazofaa, kutunza vifaa, kusimamia washiriki na kupanga msaada wa dharura. Wahudumu wanaweza kuita waokoaji na kumpigia mtu uliyemteua. Haki zako za kisheria, ikiwemo kudai fidia kwa uzembe, zinabaki. Wasiliana nasi na rejea yako kwa msaada au malalamiko. Unaweza pia kuwasiliana na mamlaka au mahakama za Kenya.")],
      [t("How we use your details", "Faragha na rekodi zako"), t("Hidden Creek Resort, Chepseon, Kericho, uses these details to register your ride, verify permission, respond to emergencies and retain evidence of your choices. Please let your emergency contact know before you share their number with us. The account owner can view the register. Necessary information may be shared with responders, insurers or authorities as required. Our web hosting provider processes these details for us. Processing may take place outside Kenya. We keep records only while needed for these purposes, claims or legal obligations. To request access, correction, deletion or withdrawal of consent call 0700 514 164. You may complain to Kenya\u2019s Data Commissioner. Ask staff for paper registration if you prefer.", "Hidden Creek Resort, Chepseon, Kericho, hutumia taarifa hizi kusajili safari, kuthibitisha idhini, kushughulikia dharura na kuhifadhi ushahidi wa maamuzi yako. Mjulishe mtu wa dharura kabla ya kutoa simu yake. Mmiliki wa akaunti anaweza kuona rekodi. Taarifa muhimu zinaweza kutolewa kwa waokoaji, bima au mamlaka inapohitajika. Mtoa huduma wa tovuti yetu huchakata taarifa hizi kwa niaba yetu. Taarifa zinaweza kuchakatwa nje ya Kenya. Tunatunza rekodi kwa muda unaohitajika tu kwa madhumuni haya, madai au matakwa ya sheria. Ili kuona, kusahihisha, kufuta au kuondoa idhini, piga simu kwa 0700 514 164. Unaweza kulalamika kwa Kamishna wa Ulinzi wa Data Kenya. Omba fomu ya karatasi ukipenda.")]
    ],
    agreement: t("Zipline participation and indemnity", "Makubaliano ya kushiriki zipline na wajibu wa kufidia"),
    responsibility: t("This agreement covers this zipline ride only. Our guides will brief you and check your equipment. We may stop a ride if someone acts unsafely or ignores instructions. You can change your mind before launch. If I deliberately or recklessly cause damage, I agree to reimburse Hidden Creek only for the share of proven loss I am legally responsible for under Kenyan law. This excludes loss caused by the resort or its staff. You keep your rights, including the right to claim for negligence by Hidden Creek or its staff. A child\u2019s rights are also protected.", "Makubaliano haya yanahusu safari hii ya zipline pekee. Waongozaji wetu watatoa maelekezo na kukagua vifaa. Tunaweza kusitisha safari ikiwa mtu anahatarisha usalama au anapuuza maagizo. Unaweza kubadili uamuzi kabla ya kuanza. Nikisababisha uharibifu kwa makusudi au kwa uzembe wa kupindukia, nakubali kufidia Hidden Creek kwa sehemu tu ya hasara iliyothibitishwa ambayo ninawajibikia kisheria nchini Kenya. Hii haihusishi hasara iliyosababishwa na hoteli au wahudumu wake. Haki zako, pamoja na haki ya kudai fidia kwa uzembe wa Hidden Creek au wahudumu wake, zinabaki. Haki za mtoto pia zinalindwa."),
    checks: [minor ? t("I\u2019m this child\u2019s parent or legal guardian. I\u2019m here with them and will stay until the ride is over. I\u2019ll confirm permission with staff in person. My child freely agrees to ride. I consent to this ride and the use of their details as described.", "Mimi ni mzazi au mlezi halali wa mtoto huyu. Niko naye hapa na nitabaki hadi safari iishe. Nitathibitisha ruhusa ana kwa ana na mhudumu. Mtoto amekubali kwa hiari. Ninaruhusu safari hii na matumizi ya taarifa zake kama ilivyoelezwa.") : t("I am 18 or older and choose to take this ride freely.", "Nina miaka 18 au zaidi na ninachagua kushiriki kwa hiari."), t("I understand the risks and accept the participation and indemnity terms above. I\u2019ll follow the guide\u2019s instructions and wait for approval.", "Ninaelewa hatari na nakubali masharti ya kushiriki na ya fidia yaliyo hapo juu. Nitafuata maagizo ya mwongozaji na kusubiri ruhusa."), t("I\u2019ve considered whether the rider can take part safely. If there\u2019s any doubt, we\u2019ll pause and seek medical advice before riding.", "Nimezingatia kama mshiriki anaweza kushiriki kwa usalama. Tukiwa na shaka, tutasubiri na kupata ushauri wa kitabibu kabla ya safari."), t("I agree to the described use and hosting of these details, including possible processing outside Kenya. I have informed my emergency contact.", "Nakubali matumizi na uhifadhi wa taarifa hizi kama ilivyoelezwa, ikiwemo uwezekano wa kuchakatwa nje ya Kenya. Nimemjulisha mtu wa dharura.")],
    media: t("Optional \u2022 I allow Hidden Creek to take photos and video of me for public resort posts on TikTok, Facebook and Instagram for 12 months. Others may copy posts. I can withdraw by contacting the resort. Declining does not affect my ride.", "Hiari \u2022 Naruhusu Hidden Creek kunipiga picha na video kwa matangazo ya hoteli kwenye TikTok, Facebook na Instagram kwa miezi 12. Wengine wanaweza kuzinakili. Naweza kuondoa idhini kwa kuwasiliana na hoteli. Kukataa hakuathiri safari.")
  };
}

// src/api.ts
function stmt(db, sql) {
  const q = db.prepare(sql);
  return { bind: (...args) => ({ run: () => q.run(...args), get: () => q.get(...args), all: () => q.all(...args) }) };
}
var reply = (x, status = 200) => Response.json(x, { status, headers: { "Cache-Control": "no-store, private" } });
var localDay = () => new Date(Date.now() + 108e5).toISOString().slice(0, 10);
async function GET(req, db, owner) {
  if (!owner) return reply({}, 403);
  const u = new URL(req.url), day = u.searchParams.get("day") || localDay();
  if (u.searchParams.has("backup")) {
    const after = u.searchParams.get("after") || "";
    const page = await stmt(db, "SELECT * FROM registrations WHERE ref>? ORDER BY ref LIMIT 50").bind(after).all();
    return reply({ records: page });
  }
  const data = await stmt(db, "SELECT ref,created,rider,age,guardian,phone,contact,emergency,lang,ticket,media,status,log,version FROM registrations WHERE day=? ORDER BY created DESC").bind(day).all();
  return reply({ rows: data, day });
}
async function POST(req, db, owner) {
  if (!req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("sec-fetch-site") === "cross-site") return reply({}, 403);
  const raw = await req.text();
  if (raw.length > 4500) return reply({}, 413);
  const b = JSON.parse(raw);
  const now = (/* @__PURE__ */ new Date()).toISOString();
  if (b.action) {
    if (!owner) return reply({}, 403);
    if (b.action === "delete") {
      await stmt(db, "DELETE FROM registrations WHERE ref=?").bind(b.ref).run();
      return reply({ ok: true });
    }
    if (b.action === "Checked") {
      const row = await stmt(db, "SELECT age FROM registrations WHERE ref=?").bind(b.ref).get();
      if (!row || row.age !== "18+" && b.verified !== true) return reply({}, 400);
    }
    if (!["Checked", "Hold", "Completed", "Withdraw media"].includes(b.action)) return reply({}, 400);
    const entry = now + " " + b.action + (b.action === "Checked" && b.verified === true ? " \u2022 Guardian present, permission and age eligibility verified" : "") + "\n";
    const q = b.action === "Withdraw media" ? stmt(db, "UPDATE registrations SET media=0,log=log||? WHERE ref=?").bind(entry, b.ref) : stmt(db, "UPDATE registrations SET status=?,log=log||? WHERE ref=? AND status!='Completed' AND (?!='Completed' OR status='Checked')").bind(b.action, entry, b.ref, b.action);
    const r = await q.run();
    return reply({ ok: r.changes === 1 }, r.changes ? 200 : 409);
  }
  const minor = typeof b.age === "string" && /^(?:[7-9]|1[0-7])$/.test(b.age);
  const valid = (s) => typeof s === "string" && s.trim().length >= 2 && s.length <= 90 && !/[\x00-\x1f<>]/.test(s);
  if (typeof b.phone !== "string" || typeof b.contact !== "string") return reply({}, 400);
  b.phone = cleanPhone(b.phone);
  b.contact = cleanPhone(b.contact);
  const terms = wording(b.lang === "sw", minor);
  const phone = (s) => valid(s) && /^\+?[0-9]{8,15}$/.test(s);
  if (b.version !== version || !minor && b.age !== "18+" || !["en", "sw"].includes(b.lang) || !valid(b.rider) || !valid(b.emergency) || !phone(b.phone) || !phone(b.contact) || !valid(b.ticket) || minor && (!valid(b.guardian) || b.present !== true) || !b.id || !/^[a-f0-9-]{36}$/.test(b.id) || !Array.isArray(b.checks) || b.checks.length !== terms.checks.length || !b.checks.every((v) => v === true) || b.trap) return reply({}, 400);
  const errors = contactErrors(b, b.lang === "sw", minor);
  if (Object.keys(errors).length) return reply({ errors }, 422);
  const ref = "HC-" + crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
  const values = [ref, b.id, now, localDay(), b.rider.trim(), b.phone, b.age, minor ? b.guardian.trim() : "", b.emergency.trim(), b.contact, b.ticket.trim(), b.lang, JSON.stringify({ ...terms, accepted: b.checks, acceptedBy: minor ? b.guardian.trim() : b.rider.trim(), media: minor ? null : terms.media }), version, !minor && b.media === true ? 1 : 0, "Pending", ""];
  await stmt(db, "INSERT INTO registrations VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(requestId) DO NOTHING").bind(...values).run();
  const saved = await stmt(db, "SELECT ref,created FROM registrations WHERE requestId=?").bind(b.id).get();
  return saved ? reply(saved, 201) : reply({}, 503);
}
export {
  GET,
  POST
};
