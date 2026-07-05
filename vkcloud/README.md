# Развертывание "ТыГыДыК" на VK Cloud

Это руководство поможет развернуть VK Mini App на VK Cloud с собственной базой PostgreSQL.

## Структура проекта

```
vkcloud/
├── sql/
│   └── init.sql          # SQL-скрипт для инициализации базы
├── api/
│   ├── index.js          # REST API сервер на Node.js
│   ├── package.json
│   └── Dockerfile        # Для развертывания в контейнере
└── README.md             # Это руководство
```

---

## Шаг 1: Создание базы PostgreSQL

1. Зайдите на [cloud.vk.com](https://cloud.vk.com)
2. Создайте проект (если ещё нет)
3. Перейдите в **Базы данных → Managed Databases**
4. Создайте кластер PostgreSQL:
   - Версия: 15 или выше
   - Тариф: минимальный (pay as you go)
   - Хосты: 1 нода в регионе Moscow
   - База данных: `poputchiki`
   - Пользователь: `poputchiki_user`
   - Пароль: придумайте надёжный

5. После создания кластера:
   - Сохраните **хост**, **порт**, **имя базы**, **пользователя**, **пароль**
   - В настройках кластера добавьте расширение `pg_cron` (если доступно)

6. Подключитесь к базе (через консоль или pgAdmin) и выполните скрипт `init.sql`:
   ```bash
   psql "postgresql://poputchiki_user:PASSWORD@HOST:PORT/poputchiki" -f vkcloud/sql/init.sql
   ```

---

## Шаг 2: Развертывание API сервера

### Вариант А: Виртуальная машина (VM)

1. Создайте виртуальную машину:
   - Образ: Ubuntu 22.04
   - Тариф: минимальный (1 vCPU, 1 GB RAM)
   - Регион: Moscow

2. Подключитесь по SSH и установите Node.js:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs
   ```

3. Скопируйте папку `vkcloud/api` на сервер:
   ```bash
   scp -r vkcloud/api user@VM_IP:/home/user/api
   ```

4. Создайте файл `.env` на сервере:
   ```bash
   cd /home/user/api
   echo "DATABASE_URL=postgresql://poputchiki_user:PASSWORD@HOST:PORT/poputchiki" > .env
   echo "DATABASE_SSL=true" >> .env
   echo "PORT=3000" >> .env
   ```

5. Установите зависимости и запустите:
   ```bash
   npm install
   npm start
   ```

6. Установите `pm2` для автозапуска:
   ```bash
   sudo npm install -g pm2
   pm2 start index.js --name api
   pm2 startup
   pm2 save
   ```

### Вариант Б: Docker контейнер

1. Создайте реестр контейнеров в VK Cloud
2. Соберите и загрузите образ:
   ```bash
   cd vkcloud/api
   docker build -t poputchiki-api .
   docker tag poputchiki-api cr.vk.com/ВАШ_РЕЕСТР/poputchiki-api
   docker push cr.vk.com/ВАШ_РЕЕСТР/poputchiki-api
   ```

3. Запустите контейнер с переменными окружения

---

## Шаг 3: Настройка HTTPS и домена

Для VK Mini App обязателен HTTPS!

### Вариант А: Через nginx + Let's Encrypt

1. Установите nginx на VM:
   ```bash
   sudo apt install nginx certbot python3-certbot-nginx
   ```

2. Настройте домен (A-запись指向 IP виртуальной машины)

3. Получите SSL сертификат:
   ```bash
   sudo certbot --nginx -d api.ваш-домен.ru
   ```

4. Настройте nginx как reverse proxy:
   ```nginx
   server {
       listen 443 ssl;
       server_name api.ваш-домен.ru;

       location / {
           proxy_pass http://localhost:3000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }
   }
   ```

### Вариант Б: VK Cloud Load Balancer

1. Создайте балансировщик нагрузки
2. Привяжите домен и SSL сертификат
3. Настройте переадресацию на API

---

## Шаг 4: Сборка фронтенда

В проекте приложения создайте файл `.env`:

```env
VITE_API_URL=https://api.ваш-домен.ru
```

Соберите приложение:
```bash
npm run build
```

Папка `dist/` готова для загрузки на любой статический хостинг.

---

## Шаг 5: Хостинг фронтенда

### Вариант А: VK Mini Apps (рекомендуется)

1. Зайдите в [VK Mini Apps](https://vk.com/editapp?act=create)
2. Создайте приложение
3. В настройках укажите:
   - Адрес iframe: `https://ваш-хостинг.ru/index.html`
   - Разрешённые домены: ваш домен

### Вариант Б: VK Cloud Static Hosting

1. Загрузите папку `dist` в объектное хранилище (S3)
2. Включите статический хостинг

### Вариант В: Любой статический хостинг

Netlify, Vercel, GitHub Pages — все подойдут.

---

## Переменные окружения

### Для API сервера (.env):
```env
DATABASE_URL=postgresql://user:pass@host:port/dbname
DATABASE_SSL=true
PORT=3000
```

### Для фронтенда (.env):
```env
VITE_API_URL=https://api.ваш-домен.ru
```

---

## Проверка

1. API должен отвечать на `/health`:
   ```bash
   curl https://api.ваш-домен.ru/health
   # {"status":"ok","time":"2024-..."}
   ```

2. Фронтенд должен открываться в браузере

3. VK Mini App должен работать в приложении ВКонтакте

---

## Стоимость (ориентировочно)

- PostgreSQL: ~200-500 руб/мес (минимальный тариф)
- Виртуальная машина: ~200-500 руб/мес (1 vCPU, 1 GB)
- Трафик: бесплатно до определённого лимита

**Итого: 400-1000 руб/мес**

---

## Поддержка

При возникновении проблем:
1. Проверьте логи API: `pm2 logs api`
2. Проверьте подключение к БД
3. Убедитесь, что HTTPS работает корректно
