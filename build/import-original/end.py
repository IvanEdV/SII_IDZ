from pathlib import Path
p=Path('src/import.ts')
s=p.read_text().replace("const code=ru?line.match","let code=ru?line.match").replace("   let label='',tail='',key=-1","""   if(code){
     const before=line.slice(0,code.index).replace(/[|:]/g,' ').trim()
     const known=rowNames.findIndex(r=>r.test(before))
     if(known>=0&&known!==codes.indexOf(code[1]))code=null
   }
   let label='',tail='',key=-1""").replace("if(code&&/[а-яё]/i.test(line.slice(0,code.index)))","if(code&&/[а-яё]/i.test(line.slice(0,code.index)))")
s=s.replace("if(!line||line.length>500)continue","if(!line||line.length>500)continue")
s=s.replace("if(!Number.isFinite(nums[col]))continue","""if(!Number.isFinite(nums[col]))continue
   if(ru&&parts.length===1&&years.length>1&&nums.length===1&&/^[(−-]?\\d+ \\d{3}\\)?$/.test(parts[0]))continue""")
s=s.replace("if(!year&&years.length>1&&nums.length<years.length&&nums.length>1)continue","if(!year&&years.length>1&&nums.length<years.length&&nums.length>1)continue")
p.write_text(s)
p=Path('src/app.tsx')
s=p.read_text().replace("if(mode==='ai')throw Error(why+' Поля не заполнены. Повторите загрузку или выберите «Шаблоны».')","if(mode==='ai')throw Error(why+' Повторите загрузку или выберите «Шаблоны».')").replace("const tableMode=rows.filter(r=>r.key>=0).length>=4||lines.length>300","const tableMode=rows.filter(r=>r.key>=0).length>=4||lines.length>300||rows.length>0&&lines.some(l=>l.includes('|'))")
s=s.replace('Сверьте год, знаки и единицы по строкам документа. Пустые поля заполните вручную.', 'Проверьте год, знаки и единицы в разделе «Строки документа» под таблицей. Заполните пропуски.')
s=s.replace('Сейчас доступны шаблоны.', 'Сейчас доступны шаблоны.').replace('<p aria-live="polite">{origin}', '<p aria-live="polite">{origin}')
p.write_text(s)
p=Path('START.txt')
s=p.read_text()
s=s[:s.index('3. Выберите один год, очистите форму.')]+'''3. В разделе «Анализ компании» очистите форму. Выберите длину истории
   и «Qwen2.5 1.5B». Нажмите «Загрузить отчёт» и укажите исходный файл
   компании. Поддерживаются PDF с текстовым слоем, HTML/HTM, DOCX, XLSX и TXT.
   Загрузите по одному отчёту на год, начиная с последнего. Год 1 — последний.
   Для HTML сохраните страницу с таблицами, а не ссылку или страницу просмотра.
4. Под таблицей откройте «Строки документа». Сверьте источники, периоды,
   знаки и единицы измерения. Исправьте ошибки и заполните пропуски.
   Нажмите «Рассчитать финансовые показатели». Для остановки нажмите
   Control+C в Терминале. Вспомогательный тест подключения — node check-qwen.cjs.

КАК УСТРОЕН ИМПОРТ
Файл читает браузер. Для табличного отчёта он выделяет строки и столбцы
с суммами. Модель выбирает номера строк среди кандидатов. Для короткого
свободного текста модель выбирает номера сумм. В обоих случаях запросы
идут только в локальную Ollama. Значения извлекаются из самого документа.
Режим «Qwen2.5 1.5B» не заменяет недоступную модель шаблонами.
«Авто» допускает резервный разбор. В «Шаблонах» модель не вызывается.

При наличии исходных величин программа может рассчитать EBIT, итог
обязательств и валовую прибыль. Формулы показаны под таблицей. Сверяйте
единицы и периоды, особенно если строки взяты из разных примечаний.
Универсальная точность не гарантируется. Если в отчёте отсутствует
показатель, проверьте примечания или загрузите более полную версию.
Сканы требуют предварительного распознавания. Размер файла до 60 МБ.
Время ожидания обработки моделью до трёх минут.

'''+s[s.index('Qwen используется только для извлечения сумм.'):]
p.write_text(s)
