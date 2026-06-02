# 🚗 نظام إدارة مطعم درايف إن — Drive-In POS System

نظام متكامل لإدارة مطعم خدمة السيارات مع دعم التحديثات الفورية والعديد من الأدوار.

---

## 🛠️ المتطلبات

- [Node.js](https://nodejs.org/) v20+
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- npm v9+

---

## 🚀 تشغيل النظام للمرة الأولى

### الخيار الأول: Docker (للإنتاج)

```bash
cd drive-in-pos
docker-compose up --build
```

سيتاح النظام على:
- **الواجهة الأمامية:** http://localhost:3000
- **الـ API:** http://localhost:3001/api

---

### الخيار الثاني: تطوير محلي (Development)

#### 1. تشغيل قاعدة البيانات فقط عبر Docker

```bash
cd drive-in-pos
docker run -d \
  --name drivein-db \
  -e POSTGRES_DB=drivein_pos \
  -e POSTGRES_USER=posuser \
  -e POSTGRES_PASSWORD=pospassword123 \
  -p 5432:5432 \
  -v drivein-pgdata:/var/lib/postgresql/data \
  postgres:16-alpine
```

ثم قم بتشغيل SQL الأساسي:
```bash
docker exec -i drivein-db psql -U posuser -d drivein_pos < backend/src/database/init.sql
```

#### 2. تشغيل Backend (NestJS)

```bash
cd drive-in-pos/backend
cp .env .env.local  # أو تعديل .env مباشرة
npm run start:dev
```

Backend يعمل على: **http://localhost:3001**

#### 3. تشغيل Frontend (Next.js)

```bash
cd drive-in-pos/frontend
npm run dev
```

Frontend يعمل على: **http://localhost:3000**

---

## 👥 حسابات تسجيل الدخول الافتراضية

| الدور | اسم المستخدم | كلمة المرور |
|-------|-------------|------------|
| مدير النظام | `admin` | `admin123` |

---

## 🔑 إنشاء مستخدمين جدد

بعد تسجيل الدخول كمدير:
1. انتقل إلى `/admin/users`
2. اضغط "مستخدم جديد"
3. حدد الدور المناسب

### الأدوار المتاحة:
| الدور | الواجهة | الوصف |
|-------|---------|-------|
| `admin` | `/admin` | لوحة الإدارة الكاملة |
| `waiter` | `/waiter` | إنشاء وإرسال الطلبات |
| `sandwiches_staff` | `/kitchen/sandwiches` | شاشة قسم الساندويشات |
| `pizza_staff` | `/kitchen/pizza` | شاشة قسم البيتزا |
| `grills_staff` | `/kitchen/grills` | شاشة قسم المشويات |
| `cashier` | `/cashier` | شاشة الكاشير والدفع |

---

## 📱 الشاشات المتاحة

| الشاشة | الرابط | الوصف |
|--------|--------|-------|
| تسجيل الدخول | `/login` | جميع المستخدمين |
| الويتر | `/waiter` | إنشاء الطلبات |
| مطبخ الساندويشات | `/kitchen/sandwiches` | قسم الساندويشات |
| مطبخ البيتزا | `/kitchen/pizza` | قسم البيتزا |
| مطبخ المشويات | `/kitchen/grills` | قسم المشويات |
| المتابعة | `/expediter` | متابعة الطلبات |
| الكاشير | `/cashier` | الدفع والفواتير |
| التسليم | `/delivery` | تسليم الطلبات |
| الإدارة | `/admin` | لوحة الإدارة |
| التقارير | `/admin/reports` | التقارير والتحليلات |

---

## 🏗️ التقنيات المستخدمة

| الطبقة | التقنية |
|--------|---------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Backend | NestJS, TypeORM |
| Database | PostgreSQL 16 |
| Realtime | Socket.IO |
| Auth | JWT |
| Charts | Recharts |
| State | Zustand, TanStack Query |

---

## 📁 هيكل المشروع

```
drive-in-pos/
├── backend/          # NestJS API (Port 3001)
│   └── src/
│       ├── modules/  # Auth, Users, Depts, Products, Orders, Payments, Reports
│       └── gateway/  # Socket.IO Gateway
├── frontend/         # Next.js App (Port 3000)
│   └── src/
│       ├── app/      # Pages (POS + Admin)
│       ├── components/
│       ├── hooks/
│       ├── store/    # Zustand stores
│       └── lib/      # API, Socket, Utils
└── docker-compose.yml
```

---

## 🔧 تخصيص كلمة المرور الافتراضية

إذا أردت تغيير كلمة المرور الافتراضية، قم بتوليد bcrypt hash جديد:

```js
// في Node.js REPL:
const bcrypt = require('bcrypt');
bcrypt.hash('كلمة_المرور_الجديدة', 10).then(console.log);
```

ثم استبدل القيمة في `backend/src/database/init.sql`.
