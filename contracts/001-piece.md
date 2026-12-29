# Contract: Сабти ном ва вуруд
Status: building
Base: 5456dbf3aa
Approved: 2026-12-29 by Mirmahmad Akhmedov
Tracker: https://app.notion.com/p/445fa6a3f38081f7af22c2aba241b03b

Owner's words: Сабти ном ва вуруд. Қисми аввал: ҳисоби корбар сохтан ва даромадан; дарсҳо баъдтар, from backlog, added 2026-12-29

## What users see

- Бо ном, email ва парол (на камтар аз 8 аломат) ҳисоб месозад.
- Бо email ва парол ворид мешавад.
- Пас аз вуруд саҳифаи худро бо номаш мебинад.
- Баромада метавонад.
- Агар email банд бошад ё парол нодуруст бошад, паёми фаҳмо мебинад.
- Пас аз чанд кӯшиши пайдарпайи нодуруст бояд каме интизор шавад.
- Забони саҳифаҳоро интихоб мекунад: тоҷикӣ ё русӣ.

## What's out

- Дарсҳо, flashcard-ҳо, рейтинг.
- Барқарор кардани парол.
- Тасдиқи email.
- Вуруд бо Google ё рақами телефон.
- Таҳрири профил ва нақши admin.

## How to check it

- When I бо маълумоти нав сабти ном мекунам, then I see саҳифаи худ бо номам.
- When I бо ҳамон email дубора сабти ном мекунам, then I see паём, ки email банд аст.
- When I мебароям ва бо email ва пароли дуруст медароям, then I see саҳифаи худ.
- When I пароли нодуруст менависам, then I see паёми хато ва ворид намешавам.
- When I пароли нодурустро 5 бор пайдарпай менависам, then I see паём, ки каме интизор шавам.
- When I бе вуруд /app-ро мекушоям, then I see саҳифаи вуруд.
- When I забонро ба русӣ иваз мекунам, then I see навиштаҷот ба русӣ.

## Size

Screens: 3

- /register
- /login
- /app

Endpoints: 4

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

Tables: 1

- users
