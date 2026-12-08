// === Common building blocks ===
const CURRENCY = '(?:грн|[$€₽₴])';
const AMOUNT = `(?:${CURRENCY}\\s*\\d+|\\d+[\\s\\d]*\\s*${CURRENCY})`;
const DASH = '[—–-]'; // em/en/hyphen — spell variants differ per rule today; unify here
const TRC20 = 't[рr]c[\\s-]?20'; // token standard, Р Cyrillic or r Latin
// Homoglyph classes ([еe], [сc], [зz]) mix Cyrillic/Latin lookalikes on purpose:
// each catches a single-char obfuscation that mixed_rule (2+ chars) misses.

// === Rules by category ===
export const spamRules = {
  earnings: [
    new RegExp(`${AMOUNT}\\s*(?:в\\s+неделю|/неделя|на\\s+тиждень|/тиждень|щотижня|на\\s+день|в\\s+день|щодня)`, 'i'),
    new RegExp(`дам\\s+[\\d\\s]+${CURRENCY}\\s+за`, 'i'),
    /заробіток\s+\d+\s*(?:\$|\d+\$)/i,
    /\d+\s*тисяч\s+(?:в|на)\s+(?:неділю|тиждень)/i,
    /в[ыи]плат[ыи]\s+раз\s+(?:в|на)/i,
    new RegExp(`(?:ставк[ауеи]\\s+|бонус[ыи]?\\s+до\\s+)${AMOUNT}`, 'i'),
    new RegExp(`(?:от|від)\\s*\\d+[\\s\\d]*\\s*${CURRENCY}\\s+за\\s+(?:день|неделю|тиждень)`, 'i'),
    /зарабатывать\s+от\s+\d+\s+до\s+\d+\s+долларов/i,
    /\d+%\s*в\s+месяц/i,
    
    /виплат[а-яёіїє]*\s+щотижня/i,
    /еженедельные\s+выплат/i,
    /оплата\s+еженедельно/i,
    /оплатим\s+после\s+выполнения/i,
    /платим\s+за\s+результат/i,
    /подработка\s+с\s+доход/i,
    /с\s+доходом\s+около/i,
    /стабильн[а-яё]+\s+доход/i, // "В поисках стабильного дохода?" — covers стабильный/стабильного дохода
    /стабільний\s+заробіт/i,
    /тис\.\/тиждень/i, // abbreviation dot is literal
    /тысяч\s+рублей/i,
    /ежедневные\s+выплаты/i,
    /(?:хочешь|хотят)\s+зарабатыв/i, // "хочешь зарабатывать" / "хотят зарабатыв"
    /пропустіть\s+виплату/i,
    /пар[уа]\s+часов\s+(?:дела|работ)/i,
    /деньги\s+в\s+руки\s*\d+/i,
    new RegExp(`платим\\s+(?:после\\s+смены|${AMOUNT}\\s+за\\s+смен)`, 'i'), // "платим после смены" / "Мы платим 150$ за смену" (last word stemmed: смен)
    /на\s+карту\s+от\s*[\d.,]+/i,
    /за\s+выполнение\s+задани/i,
    /заплатим\s*\d+/i,
    /заработай\s*\d+/i,
    /работенк/i,
    /деньги\s+сразу\s+по\s+факту/i,
    /гроші\s+одразу\s+за\s+факт/i,
    /10к\s+за\s+10\s+мин/i,
    new RegExp(`${DASH}\\s*\\d[\\s\\d]*\\s*на\\s+руки`, 'i'), // "— 5 700 на руки"
    /расч[её]т\s+на\s+руки/i,
    /оплат[аы]\s+по\s+завершени/i,
    /выплат[ыи]\s+в\s+тот\s+же\s+день/i,
    new RegExp(`после\\s+(?:работы|выполнения)\\s*${DASH}\\s*\\d`, 'i'), // "после работы — 5 200"
    /подработка\s+на\s+пару\s+часов/i, // "есть подработка на пару часов" day-lure (existing rule needs дело/работ after "пару часов")
    /заплачу\s+по\s+[\d\s]+тысяч/i, // "заплачу по 3 тысячи" one-off payment lure
    /срочн\S*\s+заработ/i, // "🔥Срочный Заработок🔥" — closed phrase, last word open-stemmed via \S*
    /есть\s+способ\s+поднять/i, // "есть способ поднять 10 000 , тебе сюда" money lure + redirect
    /оплатимо\s+після\s+виконанн/i, // UA twin of "оплатим после выполнения" — moved from jobScam
    /₽/i, // standalone ruble sign = RU-income lure marker — moved from genericSpam
  ],

  housing: [
    /проживани[ея]\s+за\s+сч[её]т\s+компан/i,
    /(?:допоможу\s+з\s+житлом|житло\s+надаємо|надаємо\s+житло)/i,
    /(?:(?:помо(?:гаем|жем|щь)\s+с|предоставляем)\s+жиль)/i, // "помогаем с жильём" / "предоставляем жильё"
    /проживання\s+за\s+наш\s+рахунок/i,
  ],

  crypto: [
    /клейм.{0,5}токен/i,
    /забрать\s+токены\s+за\s+фарм/i,
    /конектим\s+кошел/i,
    /крипто-миллионер/i,
    /купить\s+токен/i,
    /курс\s+по\s+(?:крипт|трейдинг)/i,
    /материалы\s+по\s+крипте/i,
    /монетами/i,
    /поднимаю\s+монет/i,
    /получения\s+токен/i,
    /ми\s+знаємо,\s+як\s+повернути\s+ваші\s+кошт/i,
    /ви\s+нічим\s+не\s+ризику/i,
    /відстежуємо\s+гаманц/i,
    /викрадені\s+актив/i,
    /повернення\s+кошт/i,

    // Oct 23 2026: "Всем привет) Куплю U.S.D.T. Интересуют большие объемы."
    /u\.s\.d\.t/i, // dotted obfuscation — nobody types USDT legit with dots
    /куплю\s+u[\s.]*s[\s.]*d[\s.]*t/i, // buy CTA + USDT in any dot/spacing form
    /тезр/i, // gibberish token word in "Нужно докупить тезр TРC20" top-up scam — may rotate with campaign
    new RegExp(`докупить[\\s\\S]{0,25}${TRC20}`, 'i'), // "докупить … TРC20" purchase CTA + token standard (Р Cyrillic or r Latin)
    /uз[дd][тt]/i, // "Uздт" — USDT with Cyrillic з/д/т; mixed_rule misses it (only 1 Latin char in word)
    new RegExp(`${TRC20}[\\s\\S]{0,60}(?:пишите|напиш|пиши)`, 'i'), // "Нужен Uздт TRC20 … Пишите по условиям" — token standard + contact CTA
    // moved from genericSpam — token/chain names belong here (matching order within keyword rules is unaffected)
    /pump\s+fun/i,
    /solana/i,
    /yzi\s+labs/i,
    /claim\s+(?:free|here|it)/i,
    /nft/i,
    /opensea/i,
    /tghcoinru/i,
    /billions\s+network/i,
    /интересуют\s+большие\s+объ?[её]м/i, // USDT bulk-buy lure ("Интересуют большие объемы") — 3-word trade bait
  ],

  contactRequests: [
    /(?:[«»"'(\[]\++?|\+)[»"'\)\]]?,?\s*в\s*лс/i, // brace-wrapped + redirect «+» (+) [+] '+' (commit 396848c) + bare "+ в лс": old class listed + as opener yet \++? demanded a 2nd plus, so single "+ в лс" never matched; ASCII dupes deduped
    /(?:кинь|пиши|напишет).{0,3}\+.{0,3}в\s*лс/i, // "напиши" branch dropped (substring of "пиши"); "напишет" added — covers L103's "напишет + в лс" exactly
    /за\s+подробностями[\s\S]*?в\s*лс/i, // [лЛ][сС] class dropped — redundant under the i flag
    /деталі\s+в\s+особист/i,
    /(?:пиши|пишіть)\s+(?:в\s+(?:пп|особист)|якщо\s+цікаво)/i, // UA DM redirects: "напиши в ПП" / "пиши в особист" / "пиши якщо цікаво" — пишіть plural now covers all three (gap-fill)
    /кому\s+интересно\s+напишите/i,
    /пиш(?:ите|іть|и)\s+в\s+лс/i, // gap-fill: only "пиши в лс" existed — "Пишите в лс"/UA "пишіть в лс" matched nothing (напишите covered: contains пишите)
    /пишите\s+для\s+получения\s+подробност/i,
    /ставь\s+\+\s+в\s+директ/i,
    /axtar[ıi][sş]\S*\s+\S+\s+yaz/i, // "Axtarışa X yaz" + plain-s variant "Axtarisa ifsaoldbaku yaz"
    new RegExp(`если\\s+интересно\\s+${DASH}\\s+напиши`, 'i'),
    /(?:заходите\s+в|переходи\s+в\s+мой|чекай|в\s+моем)\s+профил/i, // profile redirects — last word stemmed: профиль/профиле both match
    /у\s+себя\s+на\s+канал/i,
    /скину\s+на\s+карту/i,
    /подробности\s+в\s+сообщен/i,
    new RegExp(`по\\s+\\d+\\s*(?:каждому\\s+)?(?:на\\s+руки\\s+)?${DASH}\\s*(?:пиши|лс|личка)`, 'i'), // leading (каждому|дам)? optional at left edge of unanchored search — no-op, dropped
    /подробности\s+в\s+лс/i,
    /все\s+вопросы\s+в\s+личн/i,
    /жми\s+на\s+ссылку/i,
    /ссылк[а-яё]+\s+в\s+описании/i,
    new RegExp(`впер[её]д\\s*${DASH}\\s*в\\s+шапку`, 'i'),
    /условия\s+у\s+меня\s+в\s+личк/i,
    /пишіть\s+у\s+приват/i,
    /пишіть\s+\+.{0,14}(?:тут|приват)/i, // "пишіть + тут або в приват" — UA "+ here" redirect
    new RegExp(`дальше\\s*${DASH}\\s*по\\s+ссылке`, 'i'),
    /(?<![а-яёіїє])писать\s+в\s+лс/i, // "писать в лс" — infinitive form of existing "пиши в лс"; lookbehind blocks "написать в лс" (substring match)
    /дивіться\s+у\s+мене\s+в\s+профіл/i, // "дивіться у мене в профілі 😉" counterfeits profile redirect (stem: профіл)
  ],

  jobScam: [
    /без\s+платежей\s+с\s+твоей\s+стороны/i,
    /без\s+регистрационных\s+сборов/i,
    /без\s+стартовых\s+расход/i,
    /бесплатное\s+обучение/i,
    /возможность\s+перейти\s+на\s+онлайн/i,
    /гибкий\s+график/i,
    /для\s+записи\s+на\s+собеседование\s+оставьте\s+отклик/i,
    /долгосрочные\s+рейс/i,
    /команду\s+чат-підтримки/i,
    /(?:менеджер\s+чат|чат\s+менеджер)/i,
    /набираем\s+(?:люд|на\s+вакансию)/i,
    /навчання\s+оплачуємо/i,
    /на\s+пол\s+дня\s+нужны\s+люди/i,
    /не\s+варефікації/i,
    /вкладень\s+не\s+потрібно/i,
    /нужны\s+(?:ребята|бабк)/i, // "НУЖНЫ БАБКИ? ПИСАТЬ МНЕ!" money-lure question (stem: бабки)
    /обробки\s+системного\s+трафіку/i,
    /онлайн\s+после\s+стажировки/i,
    /онлайн-(?:работ|заробіток)/i,
    /отсутствие\s+холодных\s+звонков/i,
    /обучение\s+(?:за\s+счет\s+компании|перед\s+старт)/i,
    /помощь\s+без\s+колл-центра/i,
    /работа\s+без\s+офиса/i,
    /работа,\s+на\s+которую\s+берут\s+даже\s+без\s+опыта/i,
    /работы\s+с\s+трафик/i,
    /(?:робота\s+на\s+дому|робота\s+не\s+віддален|робота\s+тільки\s+в\s+чаті|робота\s+в\s+онлайн-чат)/i, // RU "работа на дому" twin + UA chat-work lures ("Є робота в онлайн-чаті!")
    /сначала\s+объясню,\s+что\s+именно\s+нужно\s+делать/i,
    /требуется/i,
    /(?:удалённая\s+работ|удалённо|удалёнк)/i, // remote-work baits; "Есть удалёнка с оплатой от $560" (stem: удалёнк)
    /робот[ау]\s+без\s+офіс/i, // UA "роботу без офісу" — RU работа без офиса already covered
    /ніякої\s+заборонк/i, // UA "ніякої заборонки" — no-bans claim (RU никакой запрещенки covered)
    /потрібн[а-яёіїє]\s+відповідальн/i, // UA "Потрібна відповідальна людина" (RU нужен ответственный человек covered)
    /старт\s+в\s+hr\s+без\s+опыта/i,
    /требуетcя/i,
    /трeбуется/i,
    /требуeтся/i,
    /требуют[сc]я/i, // inflected "требуются" — /требуется/i misses the ю; Latin c obfuscated form
    /ищем\s+(?:сотрудника\s+в\s+чат|помощника\s+в\s+команду)/i,
    /срочно\s+ищем\s+помощник/i,
    /работа\s+на\s+ближайшее\s+время/i,
    /возраст\s+и\s+пол\s+не\s+важн/i,
    /работой\s+по\s+футболу/i,
    /реальные\s+перспективы\s+развития/i,
    /специалист\s+по\s+корпоративным\s+коммуникаци/i,
    /(?:спортивной\s+аналитик|футбольных\s+аналитиков)/i,
    /хоккейный\s+эксперт/i,
    /ворк\s+по\s+чат/i,
    /работа\s+в\s+переписке/i,
    /никаких\s+обзвон/i,
    /нужен\s+ответственный\s+человек/i,
    /нужен\s+быстрый\s+заработ/i, // "нужен быстрый заработок?" job-lure question
    /без\s+(?:опыта\s+и\s+вложени|вложений\s+без\s+опыта)/i, // "без опыта и вложений" no-barrier claim + reversed "Без Вложений / Без Опыта"
    /ваканси[а-яё]*\s+в\s+разн/i, // "Вакансии в разных сферах: доставка, склады…"
    /можна\s+без\s+досвід/i, // "Можна без досвіду" (UA staffing frame)
    /нужн[оы]\s+\d+\s+челове/i, // "нужны 2 человека" / "на завтра нужно 2 человека" staffing frame (num + человек)
    /просьба\s+на\s+физическую\s+работ/i,
    /нужен\s+человек\s+на\s+ваканси/i,
    /жду\s+отклика\s+в\s+лич/i,
    /у\s+тебя\s+проблемы\s+с\s+финансами/i,
    /задачи\s+разные,\s+несложные/i,
    /интернет\s+будет\s+летать/i,
    /оформлення\s+картки/i,
    /виplat/i,
    /платимо\s+за\s+навчання\s+з\s+перших\s+дн/i,
    /потрібні\s+люди\s+на/i,
    /отвечать\s+клиент/i,
    /работа\s+подстраивается\s+под\s+тебя/i, // "Работа подстраивается под тебя 😉" adaptive-schedule bait
    /нужны\s+деньги\s*\?.{0,30}(?:пиши|писать)/i, // "НУЖНЫ ДЕНЬГИ? ПИШИ МНЕ!" money-lure + redirect ("напиши" branch dropped — substring of "пиши")

    /не\s+оф[іи]с[,.]\s+не\s+скам/i,
    /(?:Л[её]гкий\s+кеш|крупный\s+к[её]ш)/i, // light/heavy cash lures
    /подойд[её]т\s+тот[ ,]*\s+кто\s+не\s+пропада/i,
    /опыт\s+работы\s+не\s+обязат/i,

    /никак(?:их|ой)\s+привяз(?:ок|ки)\s+кошельк/i,
    /(?:открыт[ае]\s+вакансия|відкрита\s+вакансія)/i,
    /никакой\s+запрещенк/i,
    /не\s+колл-центр/i,
    /непостоянн[а-яё]+\s+занятост/i,
    /халтур/i,
    /введу\s+в\s+курс\s+справи/i,
    /не\s+зникати\s+з\s+радарів/i,
    /хто\s+не\s+зник/i,
    /шабашк/i,
    /только\s+для\s+первых/i,
    /для\s+первых\s+отписавших/i,
    /для\s+одного\s+поручени/i,
    /адекватн[а-яё]+\s+исполнител/i,
    /за\s+гарантии\s+платить\s+не\s+придется/i,
    /платить\s+ни\s+за\s+что\s+не\s+надо/i,
    /платити\s+ні\s+за\s+що/i,
    /офіційне\s+працевлаштуванн/i,
    /шукаємо\s+(?:людей\s+на\s+робот|працівник)/i, // "Шукаємо людей на роботу" + "Шукаємо працівників на актуальні вакансії" (stem: працівник)
    /відкритий\s+набір/i,
    /лишилось\s+\d+\s+місц/i,
    /шукаємо\s+онлайн-адміністратор/i, // "Шукаємо онлайн-адміністратора" — job title no one legitimately recruits for in these chats
    /розповімо\s+більше\s+про\s+вакансі/i, // "Напиши нам — розповімо більше про вакансію/вакансії та умови" template shared by 2 bot-funnel messages (stem: вакансі)
    /болгарского\s+языка\s+обязательно/i, // Bulgarian-language tutor job lures — moved from genericSpam
    /болгарської\s+або\s+англійської/i,
    /репетитора\s+болгарского\s+языка/i,
  ],

  gambling: [
    /беттинг/i,
    /бу[кч]мекер/i,
    /фриспины/i,
    /casinoua/i,
    /победу\s+подряд/i, // moved from genericSpam — casino win-streak bait
  ],

  // War-themed spam: drone footage buyback, evasion/deferment services, etc.
  ukraineWar: [
    /content_bpla_bot/i,
    // Drone-cam pay spam ("Пл@чy д0 5к д0лар1в zа к@дрN приль0тів дp0н0в").
    // 2-3 word phrases, not single words: every phrase needs at least one
    // obfuscation signal (@, Latin lookalike, digit 0), so plain war talk
    // ("плачу за кадри", "прильоти, дрони") keeps passing while rewording one
    // phrase still leaves the others to catch the variant.
    /п[лl][@a][чc][yу][\s\S]{0,20}д0л/i,          // "Пл@чy … д0лар1в" (плачу … долар)
    /[зz]а\s+к[@a]др\S*\s+приль0т/i,               // "zа к@дрN приль0тів" (за кадри прильотів)
    /приль0т\S*\s+д[рp]0?н/i,                     // "приль0тів дp0н0в" (прильотів дронів)
    /booking,?\s+deferment\s+and\s+legal\s+exit/i,
    /legal\s+exit\s+from\s+(?:ukraine|ua)\b/i,
  ],

  sexualSpam: [
    /лежу\s+в\s+ліжку,?\s+показую\s+себе/i,
    /розважаємося\s+з\s+подругою\s+в\s+ліжку/i,
    /кому\s+показати,?\s+як\s+я\s+бавлюся\s+сама/i,
    /розважаюся\s+на\s+камеру,?\s+дивляться\s+вже\s+багато\s+людей/i,
    /показую\s+на\s+камеру,\s+як/i,
    /хто\s+хоче\s+подивитися\s+на\s+мене/i,
    /можу\s+зняти\s+для\s+вас\s+відео\s+з/i,
    /знімаю\s+відео\s+з\s+іграшками/i,
    /вокруг\s+сіновалу\s+так\s+темно,\s+але\s+я\s+боюся\s+що\s+все\s+було\s+видно\s+зі\s+сторони\s+магазину/i,
    /показую\s+себе\s+всю/i,
    /моя\s+нова\s+іграшка\s+приносить\s+мені\s+велике\s+задоволення/i,
    /з\s+подругою\s+сидимо\s+і\s+граємо\s+з\s+собою\s+на\s+камеру/i,
    /[ув]\s+гостях\s+у\s+свого\s+друга,?\s+займаємося\s+цим\s+на\s+камеру/i,
    /показуємо\s+всім,?\s+тож\s+не\s+соромтеся/i,
    /знімаємо\s+на\s+відео\s+і\s+показуємо\s+всім/i,
    /хлопець\s+пальчиками\s+доставляє\s+мені\s+задоволення/i,
    /знімаю\s+з\s+подругою\s+цікаве\s+відео\s+з\s+іграшками/i,
    /хто\s+хоче\s+оцінити\s+нашу\s+акторську\s+гру/i,
    /подруга\s+грає\s+зі\s+мною\s+язиком/i,
    /стою\s+на\s+колінах\s+і\s+роблю/i,
    /бавимося\s+одна\s+з\s+одною\s+на\s+дивані/i,
    /знімає(?:мо)?\s+на\s+відео\s+і\s+показує(?:мо)?\s+всім\s+прямо\s+зараз/i,
    /знімаємо\s+це\s+на\s+телефон/i,
    /az[əe]ri\s+ifşa/i,
    /ifşa\s+video/i, // "ifşa videoları üçün" AZ explicit-content lure (last word stemmed → video)
    /miss\s+ləm/i, // "Miss Ləman" recurring leak-content persona — may go stale when account rotates
    /покажу\s+себя\s+в\s+лс/i,
    /играюсь\s+с\s+подружк/i,
    /порадую\s+своим\s+красивым\s+тел/i,
    /военных\s+поощряю/i,
    /скину\s+киску/i,
    /интим\s+вирт/i,
    /горячий\s+видеозвон/i,
    /жаркая\s+перепис/i,
    /клубничк/i,
    /жаркий\s+предпоказ/i,
    /одно\s+видео\s+бесплатно/i,
    /зробила\s+приємно\s+своїй\s+подрузі/i,
    /доставляю\s+(?:с[ое]б[іе])\s+(?:задоволенн|удовольств)/i,
    /розважатися\s+на\s+камеру\s+з\s+іграшк/i,
    /дивляться\s+вже\s+\d+\s+осіб/i,
    /гарячі\s+відео/i, // adult-content lure — moved from jobScam (was misfiled)
  ],

  genericSpam: [
    /н(?:eд[еe]л|едeл)/i, // single-Latin-"е" obfuscated "недел" (нeдели/недeли): mixed_rule needs 2+ foreign chars, so the 1-char gap lands here; plain "неделя" is legit talk and must pass. Backstops earnings "в неделю"/"еженедельн" rules — do not narrow further without re-checking them
    /simple\s+money/i,
    /vladovahr/i,
    /даниила?\s+и\s+сэма?/i,
    /за\s+прості\s+дії/i,
    /joker_money/i,
    /online_service_tg_bot/i,
    /air_4ak/i,
    /alexareiko/i, // obfuscated text is caught by mixed/greek, handles are the clean-text fallback — may go stale when the campaign rotates
    /geranpp/i,
    /vladislavhr/i,
    /loganjimenez/i,
    /telelog/i, // clean fallback for @telelogfunnibot / telelog_link — obfuscated "тeⅼеłοg" copy is caught by mixed_rule
    /namios\.space/i, // clean-form scam landing domain (obfuscated copy flagged by mixed_rule)
    /joker_26/i, // @Joker_26_m — rotating numeric Joker handle (joker_money already covered) — may go stale
    /дам\s*[\d.,]+\s*на\s+пробу/i, // "Дам 05 на пробу любого товара мест всего 7 пиши" / "Дам 0.5 на пробу"
    /на\s+пробу\s+любого\s+товар/i, // shared phrase, stem: товар (товара/товару/товаров)
    /(?:\d+\s+мест[а-яё]*\s+пиши|мест[а-яё]*\s+всего\s+\d+\s+пиши)/i, // "5 мест пиши" / "мест всего 7 пиши"
    /мислення\s*\|\s*життя/i, // "Мислення | Життя | Психологія »" pipe-separated channel-title funnel header
    /judithlee/i, // @JudithLee6 job-lure handle — may go stale when campaign rotates
    /kiraworkkk/i, // @KIRAworkkk day-labor lure handle — may go stale when campaign rotates
    /преміум[-\s]?копі/i, // "преміум-копії люксу" counterfeit-goods funnel
    /копії\s+за\s+копійки/i, // "ношу такі ж копії за копійки" counterfeits wordplay lure
    /не\s+відмінн\S*\s+від\s+оригінал/i, // "якість, не відмінна від оригіналу" counterfeit quality claim (stem: відмінна)
    /onlinerobotaukr/i, // @OnlineRobotaUKRbot chat-work funnel bot — may go stale
    /robotainternational/i, // @RobotaInternationalbot vacancies funnel bot — may go stale
    /bairon_565/i, // @Bairon_565 "Срочный Заработок" redirect handle — may go stale
    /nick11224455/i, // @nick11224455 "способ поднять 10 000" redirect handle — may go stale
  ],
} as const;

export const allSpamRules: RegExp[] = Object.values(spamRules).flat();
