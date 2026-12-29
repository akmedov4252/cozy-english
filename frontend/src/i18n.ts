import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const tg = {
  name: "Ном",
  email: "Email",
  password: "Парол",
  passwordHint: "На камтар аз 8 аломат",
  register: "Ҳисоб сохтан",
  login: "Ворид шудан",
  logout: "Баромадан",
  haveAccount: "Аллакай ҳисоб доред?",
  noAccount: "Ҳанӯз ҳисоб надоред?",
  welcome: "Хуш омадед, {{name}}!",
  language: "Забон",
  loading: "Боргирӣ…",
  admin: "Admin",
  adminTitle: "Бахши admin",
  adminPlaceholder: "Идоракунии сатҳ, дарс ва дигар мундариҷа дар piece-и оянда илова мешавад.",
  error: {
    email_taken: "Ин email банд аст.",
    invalid_credentials: "Email ё парол нодуруст аст.",
    too_many_attempts: "Кӯшиши нодуруст зиёд шуд. Як дақиқа интизор шавед.",
    invalid_input: "Маълумотро санҷед: email дуруст ва парол аз 8 аломат кам набошад.",
    unknown: "Хатое рӯй дод. Баъдтар боз кӯшиш кунед.",
  },
};

const ru: typeof tg = {
  name: "Имя",
  email: "Email",
  password: "Пароль",
  passwordHint: "Не менее 8 символов",
  register: "Создать аккаунт",
  login: "Войти",
  logout: "Выйти",
  haveAccount: "Уже есть аккаунт?",
  noAccount: "Ещё нет аккаунта?",
  welcome: "Добро пожаловать, {{name}}!",
  language: "Язык",
  loading: "Загрузка…",
  admin: "Admin",
  adminTitle: "Раздел admin",
  adminPlaceholder: "Управление уровнями, уроками и остальным контентом появится в следующей части.",
  error: {
    email_taken: "Этот email уже занят.",
    invalid_credentials: "Неверный email или пароль.",
    too_many_attempts: "Слишком много неверных попыток. Подождите минуту.",
    invalid_input: "Проверьте данные: нужен верный email и пароль не короче 8 символов.",
    unknown: "Что-то пошло не так. Попробуйте позже.",
  },
};

const STORAGE_KEY = "language";

i18n.use(initReactI18next).init({
  resources: { tg: { translation: tg }, ru: { translation: ru } },
  lng: localStorage.getItem(STORAGE_KEY) === "ru" ? "ru" : "tg",
  fallbackLng: "tg",
  interpolation: { escapeValue: false }, // React escapes text itself
});

i18n.on("languageChanged", (language) => {
  localStorage.setItem(STORAGE_KEY, language);
  document.documentElement.lang = language;
});
document.documentElement.lang = i18n.language;
