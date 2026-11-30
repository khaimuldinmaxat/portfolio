# Вспомогательные скрипты сайта

Запускать из корня репозитория.

## stamp.py — номер версии к стилям и скриптам

Перед каждой выкладкой:

```
python3 tools/stamp.py
```

Дописывает `?v=<время>` к ссылкам на `assets/css/*.css` и `assets/js/*.js` в `index.html` и `spots/index.html`, чтобы браузер не брал старые файлы из кэша. Картинкам и фавикону номер версии ставится вручную (`?v=…`).

## Выкладка

```
python3 tools/stamp.py
git add -A && git commit -m "…"
git push origin site-v2 && git push origin site-v2:main
```

GitHub Pages собирает сайт из `main` за 1–2 минуты.

## phrases.py — реплики лягушки шрифтом GNF

Реплики в шапке — SVG-пути, собранные из шрифта GNF (кегль 15, базовая линия 14). Шрифт в репозиторий не кладём: его нужно прислать в чат (`GNF.ttf`) или указать путь:

```
GNF_TTF=/путь/к/GNF.ttf python3 -c "
import sys; sys.path.insert(0, 'tools'); import phrases as P
r = P.build('...метко!', 0); print(r['width']); print(P.adv_list('...метко!', 0))"
```

`build()` возвращает `d` (путь), `edges` и `width`; `adv_list()` — сдвиги букв для печатающейся анимации. Готовая реплика — `<svg data-phrase="…" data-left="681" data-when="…" data-edges="…" data-adv="…">` в `index.html` рядом с остальными, логика показа — в `assets/js/pond.js`.
