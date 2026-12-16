import { createContext, useContext, useEffect, useState } from 'react';

// ---------------------------------------------------------------------------
// Trilingual dictionary: English (en), Uzbek (uz), Russian (ru).
// Flat dot-keyed strings. t(key) falls back to English, then the key itself.
// ---------------------------------------------------------------------------
export const LANGS = [
  { code: 'en', label: 'EN' },
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
];

const dict = {
  en: {
    'nav.signin': 'Sign in',
    'hero.badge': 'Made for little ones',
    'hero.a': 'Where every ', 'hero.b': 'child’s day', 'hero.c': ' feels like sunshine',
    'hero.subtitle': 'Bogcha brings children, attendance, staff and parents together in one warm, delightfully simple place.',
    'hero.cta': 'Get started — it’s free', 'hero.tour': 'Take a tour', 'hero.loved': 'Loved by 50+ kindergartens',
    'stats.kindergartens': 'Kindergartens', 'stats.children': 'Children cared for', 'stats.parents': 'Parents happy', 'stats.checkins': 'Check-ins logged',
    'features.title': 'Everything, in one happy place', 'features.subtitle': 'Powerful for staff, gentle for parents, delightful for everyone.',
    'feat.children.t': 'Children & groups', 'feat.children.d': 'Warm, organised records with privacy built in.',
    'feat.attendance.t': 'Daily attendance', 'feat.attendance.d': 'A tap to check kids in, out, or mark an absence.',
    'feat.finance.t': 'Invoices & payments', 'feat.finance.d': 'Clear monthly billing with friendly reminders.',
    'feat.sync.t': 'Everyone in sync', 'feat.sync.d': 'Admins, teachers and parents, one happy place.',
    'gallery.title': 'Life at Bogcha', 'gallery.subtitle': 'Bright rooms, happy faces, and plenty to explore.',
    'day.title': 'A day with Bogcha',
    'step1.t': 'Good morning!', 'step1.d': 'Teachers check children in with a single tap.',
    'step2.t': 'A day of play', 'step2.d': 'Activities, meals and moments — all tracked gently.',
    'step3.t': 'See you tomorrow', 'step3.d': 'Check-out, and parents get a tidy daily summary.',
    'role.admins.t': 'For admins', 'role.admins.d': 'Run the whole kindergarten — staff, groups, finances — from one calm dashboard.',
    'role.teachers.t': 'For teachers', 'role.teachers.d': 'Your group, your children, attendance and activities. Nothing you don’t need.',
    'role.parents.t': 'For parents', 'role.parents.d': 'Peace of mind: your child’s day, attendance and invoices in your pocket.',
    'cta.title': 'Ready to bring the sunshine in?', 'cta.subtitle': 'Set up your kindergarten in minutes. Your team and families will love it.', 'cta.button': 'Get started free',
    'footer.tagline': 'Demonstration project',
    'login.title': 'Sign in to Bogcha', 'login.subtitle': 'Welcome back. Enter your details.', 'login.phone': 'Phone', 'login.password': 'Password',
    'login.button': 'Sign in', 'login.signing': 'Signing in…', 'login.back': '← Back to home', 'login.demo': 'Demo admin',
    'nav.overview': 'Overview', 'nav.children': 'Children', 'nav.finance': 'Finance', 'nav.signout': 'Sign out',
    'ov.groups': 'Groups', 'ov.children': 'Children', 'ov.capacity': 'Capacity', 'ov.present': 'Present today', 'ov.filled': '% filled', 'ov.today': 'Today’s attendance',
    'tbl.name': 'Name', 'tbl.group': 'Group', 'tbl.today': 'Today', 'tbl.child': 'Child',
    'act.in': 'In', 'act.absent': 'Absent', 'act.invoices': 'Invoices', 'badge.present': 'Present', 'badge.absent': 'Absent',
    'btn.group': 'Group', 'btn.child': 'Child',
    'empty.children.t': 'No children yet', 'empty.children.d': 'Use + Child to add your first record.',
    'fin.manage': 'Manage invoices', 'fin.note': 'Manual payment records only — no card is charged.',
    'empty.billing.t': 'Nothing to bill yet', 'empty.billing.d': 'Add children first.',
    'form.cancel': 'Cancel', 'form.saving': 'Saving…',
    'form.addGroup': 'Add group', 'form.groupName': 'Group name', 'form.capacity': 'Capacity',
    'form.addChild': 'Add child', 'form.childDesc': 'PINFL is encrypted at rest and only shown masked.',
    'form.fullName': 'Full name', 'form.birthDate': 'Birth date', 'form.pinfl': 'PINFL (14 digits, optional)',
    'form.newInvoice': 'New invoice', 'form.month': 'Month (YYYY-MM)', 'form.amount': 'Amount (UZS)', 'form.dueDate': 'Due date',
    'form.create': 'Create', 'form.recordPayment': 'Record payment', 'form.paymentRef': 'Payment reference (receipt no.)',
    'inv.title': 'Invoices', 'inv.paid': 'Paid', 'inv.due': 'due', 'inv.none': 'No invoices yet.', 'common.loading': 'Loading…',
    'parent.title': 'My children', 'parent.recent': 'Recent attendance', 'parent.invoices': 'Invoices', 'parent.paidUp': 'Paid up',
    'parent.noRecords': 'No records yet.', 'parent.noInvoices': 'No invoices.',
    'parent.none.t': 'No children linked', 'parent.none.d': 'No children are linked to your account yet.',
    'err.noKg': 'No kindergarten is assigned to this account.',
  },
  uz: {
    'nav.signin': 'Kirish',
    'hero.badge': 'Kichkintoylar uchun',
    'hero.a': 'Har bir ', 'hero.b': 'bolaning kuni', 'hero.c': ' quyoshdek yorqin',
    'hero.subtitle': 'Bogcha bolalar, davomat, xodimlar va ota-onalarni bitta qulay va sodda joyda birlashtiradi.',
    'hero.cta': 'Boshlash — bepul', 'hero.tour': 'Tanishib chiqish', 'hero.loved': '50+ bog‘cha ishonadi',
    'stats.kindergartens': 'Bog‘chalar', 'stats.children': 'Bolalar soni', 'stats.parents': 'Mamnun ota-onalar', 'stats.checkins': 'Davomat belgilari',
    'features.title': 'Hammasi bitta qulay joyda', 'features.subtitle': 'Xodimlar uchun qulay, ota-onalar uchun oddiy, hamma uchun yoqimli.',
    'feat.children.t': 'Bolalar va guruhlar', 'feat.children.d': 'Maxfiylik bilan tartibli ma’lumotlar.',
    'feat.attendance.t': 'Kundalik davomat', 'feat.attendance.d': 'Bir teginishda kelish, ketish yoki yo‘qlikni belgilang.',
    'feat.finance.t': 'Hisob va to‘lovlar', 'feat.finance.d': 'Aniq oylik hisoblar va eslatmalar.',
    'feat.sync.t': 'Hamma birga', 'feat.sync.d': 'Administratorlar, tarbiyachilar va ota-onalar birga.',
    'gallery.title': 'Bogcha hayoti', 'gallery.subtitle': 'Yorug‘ xonalar, baxtli chehralar va ko‘plab qiziqarli narsalar.',
    'day.title': 'Bogcha bilan bir kun',
    'step1.t': 'Xayrli tong!', 'step1.d': 'Tarbiyachilar bolalarni bir teginishda belgilaydi.',
    'step2.t': 'O‘yinli kun', 'step2.d': 'Mashg‘ulotlar, taomlar va lahzalar — barchasi nazoratda.',
    'step3.t': 'Ertagacha', 'step3.d': 'Ketish, ota-onalar esa kunlik hisobotni oladi.',
    'role.admins.t': 'Administratorlar uchun', 'role.admins.d': 'Butun bog‘chani — xodimlar, guruhlar, moliya — bitta paneldan boshqaring.',
    'role.teachers.t': 'Tarbiyachilar uchun', 'role.teachers.d': 'Sizning guruhingiz, bolalar, davomat va mashg‘ulotlar. Ortiqcha narsa yo‘q.',
    'role.parents.t': 'Ota-onalar uchun', 'role.parents.d': 'Xotirjamlik: bolangiz kuni, davomati va hisoblari cho‘ntagingizda.',
    'cta.title': 'Quyoshni ichkariga olib kirishga tayyormisiz?', 'cta.subtitle': 'Bog‘changizni bir necha daqiqada sozlang. Jamoangiz va oilalar xursand bo‘ladi.', 'cta.button': 'Bepul boshlash',
    'footer.tagline': 'Namoyish loyihasi',
    'login.title': 'Bogcha’ga kirish', 'login.subtitle': 'Xush kelibsiz. Ma’lumotlaringizni kiriting.', 'login.phone': 'Telefon', 'login.password': 'Parol',
    'login.button': 'Kirish', 'login.signing': 'Kirilmoqda…', 'login.back': '← Bosh sahifaga', 'login.demo': 'Demo administrator',
    'nav.overview': 'Umumiy', 'nav.children': 'Bolalar', 'nav.finance': 'Moliya', 'nav.signout': 'Chiqish',
    'ov.groups': 'Guruhlar', 'ov.children': 'Bolalar', 'ov.capacity': 'Sig‘im', 'ov.present': 'Bugun kelganlar', 'ov.filled': '% to‘ldi', 'ov.today': 'Bugungi davomat',
    'tbl.name': 'Ism', 'tbl.group': 'Guruh', 'tbl.today': 'Bugun', 'tbl.child': 'Bola',
    'act.in': 'Keldi', 'act.absent': 'Yo‘q', 'act.invoices': 'Hisoblar', 'badge.present': 'Keldi', 'badge.absent': 'Yo‘q',
    'btn.group': 'Guruh', 'btn.child': 'Bola',
    'empty.children.t': 'Hozircha bolalar yo‘q', 'empty.children.d': 'Birinchi yozuvni qo‘shish uchun + Bola.',
    'fin.manage': 'Hisoblarni boshqarish', 'fin.note': 'Faqat qo‘lda to‘lov yozuvlari — kartadan pul yechilmaydi.',
    'empty.billing.t': 'Hozircha hisob yo‘q', 'empty.billing.d': 'Avval bolalarni qo‘shing.',
    'form.cancel': 'Bekor qilish', 'form.saving': 'Saqlanmoqda…',
    'form.addGroup': 'Guruh qo‘shish', 'form.groupName': 'Guruh nomi', 'form.capacity': 'Sig‘im',
    'form.addChild': 'Bola qo‘shish', 'form.childDesc': 'JSHSHIR shifrlab saqlanadi va faqat niqoblangan ko‘rinadi.',
    'form.fullName': 'To‘liq ism', 'form.birthDate': 'Tug‘ilgan sana', 'form.pinfl': 'JSHSHIR (14 raqam, ixtiyoriy)',
    'form.newInvoice': 'Yangi hisob', 'form.month': 'Oy (YYYY-MM)', 'form.amount': 'Summa (UZS)', 'form.dueDate': 'To‘lov sanasi',
    'form.create': 'Yaratish', 'form.recordPayment': 'To‘lovni qayd etish', 'form.paymentRef': 'To‘lov raqami (chek)',
    'inv.title': 'Hisoblar', 'inv.paid': 'To‘langan', 'inv.due': 'qarz', 'inv.none': 'Hozircha hisoblar yo‘q.', 'common.loading': 'Yuklanmoqda…',
    'parent.title': 'Mening bolalarim', 'parent.recent': 'So‘nggi davomat', 'parent.invoices': 'Hisoblar', 'parent.paidUp': 'To‘langan',
    'parent.noRecords': 'Hozircha yozuvlar yo‘q.', 'parent.noInvoices': 'Hisoblar yo‘q.',
    'parent.none.t': 'Bog‘langan bolalar yo‘q', 'parent.none.d': 'Hisobingizga hali bolalar bog‘lanmagan.',
    'err.noKg': 'Bu hisobga bog‘cha biriktirilmagan.',
  },
  ru: {
    'nav.signin': 'Войти',
    'hero.badge': 'Создано для малышей',
    'hero.a': 'Где каждый ', 'hero.b': 'день ребёнка', 'hero.c': ' похож на солнечный свет',
    'hero.subtitle': 'Bogcha объединяет детей, посещаемость, персонал и родителей в одном тёплом и простом месте.',
    'hero.cta': 'Начать — бесплатно', 'hero.tour': 'Обзор', 'hero.loved': 'Нам доверяют 50+ детских садов',
    'stats.kindergartens': 'Детские сады', 'stats.children': 'Детей под опекой', 'stats.parents': 'Довольных родителей', 'stats.checkins': 'Отметок посещения',
    'features.title': 'Всё в одном уютном месте', 'features.subtitle': 'Удобно для персонала, понятно для родителей, приятно для всех.',
    'feat.children.t': 'Дети и группы', 'feat.children.d': 'Аккуратные записи с защитой данных.',
    'feat.attendance.t': 'Ежедневная посещаемость', 'feat.attendance.d': 'Одно касание — приход, уход или отсутствие.',
    'feat.finance.t': 'Счета и платежи', 'feat.finance.d': 'Понятные ежемесячные счета и напоминания.',
    'feat.sync.t': 'Все на связи', 'feat.sync.d': 'Админы, воспитатели и родители вместе.',
    'gallery.title': 'Жизнь в Bogcha', 'gallery.subtitle': 'Светлые комнаты, счастливые лица и много интересного.',
    'day.title': 'День с Bogcha',
    'step1.t': 'Доброе утро!', 'step1.d': 'Воспитатели отмечают приход одним касанием.',
    'step2.t': 'День игр', 'step2.d': 'Занятия, еда и моменты — всё под рукой.',
    'step3.t': 'До завтра', 'step3.d': 'Уход, и родители получают сводку за день.',
    'role.admins.t': 'Для админов', 'role.admins.d': 'Управляйте всем садом — персонал, группы, финансы — с одной панели.',
    'role.teachers.t': 'Для воспитателей', 'role.teachers.d': 'Ваша группа, дети, посещаемость и занятия. Ничего лишнего.',
    'role.parents.t': 'Для родителей', 'role.parents.d': 'Спокойствие: день ребёнка, посещаемость и счета в вашем телефоне.',
    'cta.title': 'Готовы впустить солнце?', 'cta.subtitle': 'Настройте сад за минуты. Команда и семьи будут в восторге.', 'cta.button': 'Начать бесплатно',
    'footer.tagline': 'Демонстрационный проект',
    'login.title': 'Вход в Bogcha', 'login.subtitle': 'С возвращением. Введите данные.', 'login.phone': 'Телефон', 'login.password': 'Пароль',
    'login.button': 'Войти', 'login.signing': 'Вход…', 'login.back': '← На главную', 'login.demo': 'Демо-админ',
    'nav.overview': 'Обзор', 'nav.children': 'Дети', 'nav.finance': 'Финансы', 'nav.signout': 'Выйти',
    'ov.groups': 'Группы', 'ov.children': 'Дети', 'ov.capacity': 'Вместимость', 'ov.present': 'Сегодня присутствуют', 'ov.filled': '% заполнено', 'ov.today': 'Посещаемость сегодня',
    'tbl.name': 'Имя', 'tbl.group': 'Группа', 'tbl.today': 'Сегодня', 'tbl.child': 'Ребёнок',
    'act.in': 'Пришёл', 'act.absent': 'Нет', 'act.invoices': 'Счета', 'badge.present': 'Пришёл', 'badge.absent': 'Отсутствует',
    'btn.group': 'Группа', 'btn.child': 'Ребёнок',
    'empty.children.t': 'Пока нет детей', 'empty.children.d': 'Нажмите + Ребёнок, чтобы добавить запись.',
    'fin.manage': 'Счета', 'fin.note': 'Только ручной учёт платежей — карта не списывается.',
    'empty.billing.t': 'Пока нечего выставлять', 'empty.billing.d': 'Сначала добавьте детей.',
    'form.cancel': 'Отмена', 'form.saving': 'Сохранение…',
    'form.addGroup': 'Добавить группу', 'form.groupName': 'Название группы', 'form.capacity': 'Вместимость',
    'form.addChild': 'Добавить ребёнка', 'form.childDesc': 'ПИНФЛ хранится в зашифрованном виде и показывается скрытно.',
    'form.fullName': 'Полное имя', 'form.birthDate': 'Дата рождения', 'form.pinfl': 'ПИНФЛ (14 цифр, необязательно)',
    'form.newInvoice': 'Новый счёт', 'form.month': 'Месяц (ГГГГ-ММ)', 'form.amount': 'Сумма (UZS)', 'form.dueDate': 'Срок оплаты',
    'form.create': 'Создать', 'form.recordPayment': 'Внести оплату', 'form.paymentRef': 'Номер квитанции',
    'inv.title': 'Счета', 'inv.paid': 'Оплачено', 'inv.due': 'к оплате', 'inv.none': 'Пока нет счетов.', 'common.loading': 'Загрузка…',
    'parent.title': 'Мои дети', 'parent.recent': 'Недавняя посещаемость', 'parent.invoices': 'Счета', 'parent.paidUp': 'Оплачено',
    'parent.noRecords': 'Пока нет записей.', 'parent.noInvoices': 'Нет счетов.',
    'parent.none.t': 'Нет привязанных детей', 'parent.none.d': 'К вашему аккаунту пока не привязаны дети.',
    'err.noKg': 'К этому аккаунту не привязан детский сад.',
  },
};

dict.en['nav.attendance'] = 'Attendance';
dict.uz['nav.attendance'] = 'Davomat';
dict.ru['nav.attendance'] = 'Посещаемость';
const LangContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem('bogcha_lang') || 'en'; } catch { return 'en'; }
  });
  const setLang = (l) => { setLangState(l); try { localStorage.setItem('bogcha_lang', l); } catch { /* ignore */ } };
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const t = (key) => (dict[lang] && dict[lang][key]) || dict.en[key] || key;
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
}

export function LangSwitcher({ className = '' }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`inline-flex items-center gap-0.5 rounded-full border border-black/10 bg-white/70 p-0.5 text-xs font-bold ${className}`}>
      {LANGS.map((l) => (
        <button key={l.code} onClick={() => setLang(l.code)}
          className={`rounded-full px-2.5 py-1 transition-colors ${lang === l.code ? 'bg-grape text-white' : 'text-slate-500 hover:text-slate-800'}`}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
