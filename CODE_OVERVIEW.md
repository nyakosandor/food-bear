# FoodBear — Kódáttekintés

Ez a dokumentum a FoodBear admin alkalmazás részletes technikai leírása. Kiegészítője a felhasználói `README.md`-nek: a `README.md` azt írja le, hogyan kell *futtatni* az alkalmazást, ez a fájl pedig azt, hogy *hogyan* van felépítve a kód és *miért* éppen így.

A projekt egy full-stack TypeScript alkalmazás:

- **REST API** Express, TypeORM és SQLite alapokon.
- **Single-page admin webalkalmazás** Angular 21-gyel (standalone komponensek, signalek) és Angular Material-lel.
- A kommunikáció sima HTTP-n, JSON payloadokkal megy az `/api` alatt. Az Angular dev szerver az `/api/*` kéréseket proxyzza a backend 3000-es portjára.

Az alkalmazás teljes egészében megvalósítja a feladatkiírást, és a felhasználókezelést is tartalmazza (5-ös jegyhez szükséges követelmény): a regisztrált felhasználók írási műveleteket végezhetnek, regisztráció nélkül bárki böngészhet a read-only adatok között.

---

## 1. Repository szerkezet

```
food-bear/
├── backend/                Express + TypeORM API
│   ├── src/
│   │   ├── entities/       TypeORM entity osztályok (egy fájl entity-nként)
│   │   ├── middleware/     auth middleware (JWT parsing + requireAuth)
│   │   ├── routes/         Express routerek, erőforrásonként egy
│   │   ├── data-source.ts  TypeORM DataSource (SQLite + entity lista)
│   │   ├── seed.ts         npm run seed — demo adatok betöltése
│   │   └── index.ts        Express bootstrap (middleware + routerek bekötése)
│   ├── tsconfig.json
│   ├── package.json
│   ├── .env.example
│   └── foodbear.sqlite     (generált, gitignore-olva)
│
├── frontend/               Angular 21 SPA
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/
│   │   │   │   ├── guards/         AuthGuard (route védelem)
│   │   │   │   ├── interceptors/   authInterceptor (JWT hozzáadása)
│   │   │   │   ├── models/         TS interfészek az entity-knek
│   │   │   │   └── services/       HttpClient wrapperek + AuthService
│   │   │   ├── features/           egy mappa minden funkciós területhez
│   │   │   │   ├── auth/           login, register
│   │   │   │   ├── partners/       partner-list, partner-form dialog
│   │   │   │   ├── foods/          food-list, food-form dialog
│   │   │   │   ├── couriers/       courier-list, courier-form, courier-orders
│   │   │   │   └── orders/         order-list, order-create, assignment, daily-stats
│   │   │   ├── app.ts              gyökér komponens (toolbar + router-outlet)
│   │   │   ├── app.html / app.scss
│   │   │   ├── app.config.ts       providerek (router, http, animations, locale)
│   │   │   └── app.routes.ts       lazy-loaded route-ok
│   │   ├── styles.scss             Material téma + apró layout segédosztályok
│   │   └── index.html              Roboto + Material Icons betöltése
│   ├── proxy.conf.json             /api → http://localhost:3000
│   ├── angular.json                build / serve konfiguráció
│   └── package.json
│
├── README.md               felhasználói telepítési és futtatási útmutató
├── CODE_OVERVIEW.md        ez a dokumentum
└── .gitignore
```

---

## 2. Tech stack és fontosabb döntések

### Backend

| Réteg        | Könyvtár                              | Miért                                                                            |
| ------------ | ------------------------------------- | -------------------------------------------------------------------------------- |
| Futtató      | Node.js + TypeScript                  | A gyakorlat TypeScript-et ír elő a backenden.                                    |
| HTTP szerver | Express.js                            | A gyakorlat által bemutatott keretrendszer. Ismerős, minimalista.               |
| ORM          | TypeORM                               | Dekorátor-alapú entity-k, jól illeszkednek TS-osztályokhoz; a gyakorlat választása. |
| Adatbázis    | SQLite a `better-sqlite3`-mal         | Telepítés nélküli fájl-DB — beadandóhoz a legegyszerűbb reprodukálható setup.   |
| Auth         | `bcryptjs` + `jsonwebtoken`           | Standard kombináció: hashed jelszó + stateless JWT session.                      |
| Validáció    | `zod`                                 | Tömör, típusbiztos runtime validáció POST/PUT bodykra.                            |
| Dev runner   | `ts-node-dev`                         | Fájlváltozásra újraindít, közbenső build lépés nélkül.                            |
| CORS         | `cors`                                | Az Angular dev szerver gond nélkül hívhatja az API-t.                            |

### Frontend

| Réteg         | Könyvtár                          | Miért                                                                     |
| ------------- | --------------------------------- | ------------------------------------------------------------------------- |
| Keretrendszer | Angular 21                        | A feladat előírja.                                                       |
| Komponensek   | Standalone + signalek             | Modern Angular 21 stílus: nincs NgModule, finomszemcsés reaktivitás.    |
| UI            | Angular Material + CDK            | Kifinomult, akadálymentes widgetek dobozból.                              |
| HTTP          | `HttpClient` + functional interceptor | A JWT-t minden `/api/*` kéréshez hozzáteszi, ha létezik.                   |
| Űrlapok       | Reactive forms                    | Erősen típusosak (`fb.nonNullable.group(...)`).                          |
| Állapot       | Komponens-szintű signalek         | Minden oldal önállóan él; ekkora projekthez nem kell globális store.    |
| Locale        | `@angular/common/locales/hu`      | Pénznem így `1 290 Ft`-ként, dátum `2026.05.12.` formában jelenik meg.   |

---

## 3. Backend részletesen

### 3.1 Bootstrap (`backend/src/index.ts`)

Az entry point négy dolgot csinál, ebben a sorrendben:

1. Inicializálja a TypeORM `DataSource`-t (amely a `synchronize: true` miatt létrehozza/frissíti a sémát).
2. Beállítja az Expresst: JSON parsing, `cors`, és a globális `authMiddleware` (amely *próbálja* parsolni a `Bearer` tokent, de soha nem utasít el; csak beállítja a `req.user`-t, ha létezik).
3. Bekötés `/api` alá: `auth`, `partners`, `foods`, `couriers`, `orders` routerek, plusz `/api/health` ping.
4. Hozzáad egy fall-through hibakezelőt, ami `500 { error: 'Internal server error' }`-t ad vissza.

Ennek a felosztásnak köszönhetően az egyes írási kezelők egyszerűen meghívják a `requireAuth`-t a bejelentkezés kikényszerítésére, a read-only végpontok pedig alapból nyitva maradnak.

### 3.2 Adatmodell (`backend/src/entities/*`)

Hat entity, mindegyik TypeORM dekorátorokkal:

```mermaid
classDiagram
  class Partner {
    +id: number
    +name: string
    +address: string
    +taxNumber: string
    +phone: string
  }
  class Food {
    +id: number
    +name: string
    +photoUrl: string
    +price: number
    +partnerId: number
  }
  class Courier {
    +id: number
    +name: string
    +capacity: number
    +isBusy: boolean
  }
  class Order {
    +id: number
    +customerName: string
    +customerAddress: string
    +orderedAt: Date
    +deliveredAt: Date
    +status: PENDING|ASSIGNED|DELIVERED
    +courierId: number
  }
  class OrderItem {
    +id: number
    +orderId: number
    +foodId: number
    +quantity: number
    +unitPrice: number
  }
  class User {
    +id: number
    +username: string
    +passwordHash: string
  }

  Partner "1" --> "*" Food
  Order "1" --> "*" OrderItem
  OrderItem "*" --> "1" Food
  Order "*" --> "0..1" Courier
```

Fontos modellezési döntések:

- **`OrderItem.unitPrice`** árpillanatkép, amit a rendelés létrehozásakor rögzítünk. Ha egy partner később megváltoztatja egy étel árát, a napi statisztika végpont történeti bevételei akkor is helyesek maradnak.
- **`Order.status`** sima `varchar` diszkriminátor három értékkel. A TypeScript-only enum helyett szöveget tárolunk, hogy a nyers SQLite-ban is olvashatóan jelenjen meg debug közben.
- **`Order.deliveredAt`** nullable; akkor populáljuk, amikor a `PATCH /orders/:id/complete` lefut.
- **`Courier.isBusy`** egyszerű boolean. A kiosztó algoritmus `true`-ra állítja, amíg a futár legalább egy `ASSIGNED` rendelést cipel; a complete handler visszaállítja `false`-ra, amikor a futárnál már nincs aktív rendelés.
- Az idegen kulcsok mindenhol természetes módon viselkednek: `onDelete: 'CASCADE'` ahol logikus (egy törölt partnerrel mennek az ételei is, egy törölt renderléssel az item-ek), `'SET NULL'` az `Order.courier`-en (egy futár törlése ne semmisítse meg a rendelést), és `'RESTRICT'` az `OrderItem.food`-on (ne lehessen olyan ételt törölni, amit történeti rendelések referálnak).

### 3.3 Auth (`backend/src/middleware/auth.ts`, `routes/auth.routes.ts`)

- **`authMiddleware`** globális. Megnézi a `Authorization: Bearer <jwt>` headert. Ha van és érvényes, beállítja a `req.user = { id, username }`-t. Az érvénytelen tokent csendben figyelmen kívül hagyja — egyszerűen marad a `req.user` undefined.
- **`requireAuth`** route-onként van bekapcsolva minden írási kezelőre. `401`-et ad vissza, ha `req.user` hiányzik. Ez kényszeríti ki azt a szabályt, hogy "regisztráció nélküli felhasználók olvashatnak, bejelentkezettek írhatnak".
- **`signToken`** 7 napos JWT-t állít elő, amit a `JWT_SECRET`-tel ír alá (a `.env`-ből olvasva).
- **`/api/auth/register`** bcrypt-tel hash-eli a jelszót (10 round), létrehozza a felhasználót, és visszaadja a tokent + user objektumot.
- **`/api/auth/login`** `bcrypt.compare`-rel ellenőrzi a jelszót, és sikerre ugyanazt a payloadot adja vissza.

### 3.4 CRUD routerek

A `partners.routes.ts`, `foods.routes.ts` és `couriers.routes.ts` ugyanazt a sémát követi:

```ts
router.get('/', ...)        // publikus listázás
router.get('/:id', ...)     // publikus olvasás
router.post('/', requireAuth, ...)    // létrehozás
router.put('/:id', requireAuth, ...)  // módosítás
router.delete('/:id', requireAuth, ...) // törlés
```

Minden `POST` `zod` sémával validálja a body-t (`partnerSchema`, `foodSchema`, `courierSchema`), és `400`-at ad vissza az issue-kkal, ha valami nem stimmel. A `PUT` a `schema.partial()`-t használja, így a hívó csak azokat a mezőket küldheti, amiket változtatni akar.

A `couriers.routes.ts` két extrát is tartalmaz:

- **`PATCH /couriers/:id/busy`** explicit toggle-olja az `isBusy`-t — kézi felülbíráláshoz.
- **`GET /couriers/:id/orders`** visszaadja a futárhoz tartozó rendeléseket (a per-courier oldal ezt használja).

### 3.5 Orders router (`backend/src/routes/orders.routes.ts`)

Ez a legérdekesebb fájl. Tartalma:

- `GET /` — listázás `?status` és `?courierId` szűrőkkel.
- `GET /stats/daily?date=YYYY-MM-DD` — szándékosan **a `GET /:id` előtt** van, hogy az Express ne árnyékolja le.
- `GET /:id` — egyetlen rendelés az item-jeivel és a futárral.
- `POST /` — rendelés létrehozása:
  1. Validálja a body-t (`orderSchema`).
  2. Egy `In()` query-vel betölti az összes hivatkozott ételt.
  3. `OrderItem` sorokat épít, ahol `unitPrice = food.price` az élő étel rekordból.
  4. `cascade: true` az item-eken, így egyetlen `save` mindent atomian elment.
- `PATCH /:id/complete`:
  1. `status = 'DELIVERED'`, `deliveredAt = new Date()`.
  2. Ha volt a rendeléshez futár, megnézi, van-e még más `ASSIGNED` rendelése a futárnak. Ha nincs, `courier.isBusy = false`.
- `POST /assign` — lásd a következő szakaszt.
- `DELETE /:id`.

### 3.6 A kiosztó algoritmus (`POST /orders/assign`)

Ez a feladatkiírás szíve: *egy gombnyomásra a rendszer szétosztja a függő rendeléseket a szabad futárok között, az első az elsőhöz, a második a másodikhoz, és így tovább.*

```mermaid
sequenceDiagram
  participant UI
  participant API as POST /orders/assign
  participant DB
  UI->>API: kattintás az "Assign pending orders"-re
  API->>DB: SELECT orders WHERE status='PENDING' ORDER BY orderedAt
  API->>DB: SELECT couriers WHERE isBusy=false ORDER BY id
  alt nincs szabad futár
    API-->>UI: { assigned:[], unassigned: pending, message }
  else van szabad futár
    loop minden függő rendelésre
      API->>API: kiválasztja a következő futárt a rotációban, akinek van még kapacitása
      alt talált
        API->>DB: UPDATE order SET status='ASSIGNED', courierId=...
        API->>API: cursor++ ; load++
      else mind tele van
        API->>API: unassigned-be teszi
      end
    end
    API->>DB: UPDATE busy couriers SET isBusy=true
    API-->>UI: { assigned, unassigned, message? }
  end
```

Fontos tulajdonságok:

- **Round-robin**, nem "töltsük fel előbb az elsőt". Még akkor is, ha az 1-es futár kapacitása 5, és csak 2 rendelés van, a második akkor is a 2-es futárhoz megy — ezt írja a feladatkiírás szó szerint.
- **Kapacitás-tudatos**: egy 2-es kapacitású futárt kétszer fel lehet tölteni, utána a kör hátralévő részében átugorjuk.
- **Unassigned reporting**: ha maradnak függő rendelések (nincs szabad futár, vagy mindegyik elérte a kapacitását), az API visszaadja őket az `unassigned` mezőben egy emberi olvasható `message`-dzsel együtt. A UI ezt figyelmeztető kártyaként *és* snackbarként is megjeleníti.
- **Az `isBusy`-t csak azoknál a futároknál állítjuk át**, akik ténylegesen kaptak rendelést, nem az egész szabad poolnál.

### 3.7 Statisztikai végpont (`GET /orders/stats/daily`)

- Fogad egy `?date=YYYY-MM-DD` paramétert (alapból a mai nap).
- Betölti azokat a `DELIVERED` rendeléseket, ahol `deliveredAt BETWEEN nap_kezdete AND nap_vége`.
- Összegzi a `quantity * unitPrice`-t minden rendelés item-jeire.
- Visszaadja: `{ date, deliveredCount, revenue }`, ahol a bevétel két tizedesjegyre van kerekítve.

Mivel az `OrderItem.unitPrice` pillanatkép, ez az érték akkor is helyes marad, ha az étel `price`-ját utólag módosítják.

### 3.8 Seed szkript (`backend/src/seed.ts`)

Idempotens: ha a partner tábla nem üres, kihagyja a seedelést. Egyébként létrehoz:

- **6 magyar partnert** (Gundel Étterem, Nagyi Palacsintázója, Köleves Vendéglő, Hummusbar Belváros, Retro Lángos Büfé, Pizza Pazzo) életszerű budapesti címekkel, adószámokkal és telefonszámokkal.
- **15 ételt** HUF-os árakkal (pl. Gulyásleves 2890 Ft, Töltött káposzta 3490 Ft, Sajtos-tejfölös lángos 1290 Ft) és Unsplash fotó URL-ekkel.
- **5 futárt** magyar nevekkel és 2–4 közötti kapacitással, mindegyik `isBusy = false`-szal.

Reseteléshez töröld a `backend/foodbear.sqlite`-ot, és futtasd újra a `npm run seed`-et.

---

## 4. Frontend részletesen

### 4.1 Bootstrap (`frontend/src/main.ts` + `app.config.ts`)

A `main.ts` meghívja a `bootstrapApplication(App, appConfig)`-et. Az `app.config.ts` köti be az alkalmazás-szintű providereket:

- `provideRouter(routes, withComponentInputBinding())` — a route paraméterek a komponens `input()` signaljaira kötődnek (a `courier-orders` használja).
- `provideHttpClient(withInterceptors([authInterceptor]))` — a functional interceptor minden kérésre ráteszi a JWT-t.
- `provideAnimations()` — a Material igényli.
- `provideZonelessChangeDetection()` — az Angular 21 alapból signal-alapú change detection-nel működik.
- `LOCALE_ID = 'hu-HU'` plusz `registerLocaleData(localeHu)`, hogy a pénznem `1 290 Ft`-ként jelenjen meg.

### 4.2 Core service-ek

Mind a négy erőforrás-service ugyanazt a sablont követi: injektálja a `HttpClient`-et, és RxJS observable-öket visszaadó CRUD metódusokat exponál:

```ts
@Injectable({ providedIn: 'root' })
export class PartnerService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/partners';
  list()  { return this.http.get<Partner[]>(this.base); }
  get(id) { return this.http.get<Partner>(`${this.base}/${id}`); }
  create(d) { return this.http.post<Partner>(this.base, d); }
  update(id, d) { return this.http.put<Partner>(`${this.base}/${id}`, d); }
  remove(id) { return this.http.delete<void>(`${this.base}/${id}`); }
}
```

Az `OrderService` ezen felül exponálja az `assign()`, `complete(id)` és `dailyStats(date)` metódusokat.

A `CourierService`-en van `orders(id)` és `setBusy(id, value)` is.

Az `AuthService` ettől eltér — két signalt (`tokenSignal`, `userSignal`) menedzsel, amelyek induláskor a `localStorage`-ból hidratálódnak, és `login`/`register` után persistelődnek. Exponál egy `computed` `isLoggedIn` signalt, amit a UI használ az írási gombok engedélyezéséhez/letiltásához.

### 4.3 Interceptor és guard

- **`authInterceptor`** (functional, `withInterceptors`-szel regisztrálva) klónozza a kérést, és hozzáadja az `Authorization: Bearer <token>` headert minden olyan esetben, amikor van token, és a URL `/api`-val kezdődik.
- **`authGuard`** egy `CanActivateFn`, ami `/login`-ra irányít, ha `isLoggedIn()` false. Megírtuk, de alapból nem használjuk — a feladatkiírás szerint minden oldal *elérhető* kell legyen; helyette a sablonokban tiltjuk az írási gombokat `[disabled]="!auth.isLoggedIn()"`-nal.

### 4.4 Routing (`app.routes.ts`)

Minden funkciós oldal **lazy-loaded** a `loadComponent`-tel. Látható route-ok:

| Útvonal                    | Komponens                              |
| -------------------------- | -------------------------------------- |
| `/` → `/partners`          | redirect                               |
| `/partners`                | `PartnerListComponent`                 |
| `/foods`                   | `FoodListComponent`                    |
| `/couriers`                | `CourierListComponent`                 |
| `/couriers/:id/orders`     | `CourierOrdersComponent`               |
| `/orders`                  | `OrderListComponent`                   |
| `/orders/new`              | `OrderCreateComponent`                 |
| `/orders/assign`           | `AssignmentComponent`                  |
| `/stats`                   | `DailyStatsComponent`                  |
| `/login`, `/register`      | `LoginComponent`, `RegisterComponent`  |

A `withComponentInputBinding()` lehetővé teszi, hogy a `CourierOrdersComponent` deklarálja a `readonly id = input.required<string>();`-et, és közvetlenül megkapja az útvonal-paramétert.

### 4.5 Shell (`app.ts` / `app.html`)

A gyökér komponens egy `mat-toolbar`-t renderel a márkajelzéssel, navigációs linkekkel, és vagy a felhasználónévvel (logout menüvel), vagy login/register gombokkal. A body egyszerűen `<router-outlet>`.

Két vizuális jelzés tükrözi az auth állapotot:

- A `routerLinkActive="active"` osztály kiemeli az aktív nav linket.
- Az írási akciók a funkciós oldalakon `[disabled]="!auth.isLoggedIn()"`-t és `matTooltip="Login required"` tooltipet kapnak. Ez azt jelenti, hogy a nem bejelentkezett felhasználók mindenhova navigálhatnak — csak írást nem tudnak indítani.

### 4.6 Funkciós oldalak

**Partner lista (`features/partners/partner-list`)**

Egy `mat-table` név/cím/adószám/telefon oszlopokkal és egy actions oszloppal. Minden sor Edit / Delete gombja megnyit egy `PartnerFormDialogComponent`-et (reaktív űrlap dialog a négy mezővel). A dialog mentésre egy típusos `PartnerFormResult`-ot ad vissza, amit a lista komponens átad a `PartnerService.create`-nek vagy `update`-nek, majd frissít.

**Food lista (`features/foods/food-list`)**

Reszponzív kártyarács (`grid-template-columns: repeat(auto-fill, minmax(220px, 1fr))`). Minden kártya megjeleníti az étel fotóját (vagy egy `fastfood` ikon placeholdert), a nevét, a partner nevét (TypeORM eager loaddal) és a HUF formátumú árat. A form dialog tartalmaz egy `<mat-select>`-et a partnerekkel, amit a dialog megnyitásakor töltünk be.

**Courier lista és per-courier rendelések (`features/couriers/...`)**

A lista megjeleníti a kapacitást és egy Busy/Free chipet. Minden sor a `/couriers/:id/orders`-re mutat, ami két szakaszt renderel:

- "Currently assigned" kártyák egy "Mark delivered" gombbal — meghívja az `OrderService.complete()`-et.
- "Recently delivered" kártyák (csak olvasható).

**Order lista (`features/orders/order-list`)**

`mat-table` egy státuszszűrővel a tetején. A soronkénti totalt kliens-oldalon számoljuk az order item-ekből (`Σ unitPrice × quantity`). Gyors akciók: "Mark delivered" (ha még nincs leszállítva) és "Delete".

**Order létrehozása (`features/orders/order-create`)**

Ez a legűrlap-igényesebb oldal. Állapot (signalekben):

- `partners` — egyszer betöltve init-kor.
- `foods` — minden alkalommal újratöltve, amikor a felhasználó partnert választ.
- `basket` — `{ food, quantity }` lista, amit kliens-oldalon halmozunk fel.
- Két FormControl a vevő nevére és címére.
- `total` — `computed()` a `basket`-ből.

A folyamat: partner kiválasztása → étel kiválasztása a partner kínálatából → mennyiség → "Add". Submitkor meghívja a `OrderService.create({ customerName, customerAddress, items: [{ foodId, quantity }] })`-t, és sikerre visszanavigál a `/orders`-re.

**Assignment oldal (`features/orders/assignment`)**

Megjelenít:

- Listát a függő rendelésekről (a totalokkal).
- Listát a futárokról kártyaként. Minden kártya mutatja a futár státuszát, kapacitását, az éppen hozzá rendelt rendeléseket (kliens-oldali szűréssel: `orders().filter(o => o.courierId === c.id && o.status !== 'DELIVERED')`) és egy linket a per-courier oldalra.
- Egy "Assign pending orders" gombot, ami meghívja az `OrderService.assign()`-t. A válaszra megjelenít egy snackbart `Assigned X; couldn't assign Y` üzenettel, és egy állandó figyelmeztető kártyát az API `message`-ével, ha `unassigned.length > 0`.

**Daily stats (`features/orders/daily-stats`)**

Egy dátum input (alapból a mai nap) plusz egy "Show stats" gomb. Három Material kártyán jeleníti meg az értékeket — Delivered orders, Revenue (HUF), Date — az `OrderService.dailyStats(date)` válaszából.

**Login és register (`features/auth/*`)**

Középre igazított Material kártyák felhasználónév + jelszó reaktív űrlap mezőkkel. Submitkor meghívják az `AuthService.login` / `AuthService.register`-t, és a `/`-re navigálnak. Az interceptor a következő kérésnél már automatikusan rakja a tokent.

### 4.7 Stílusok

- A Material téma a `src/styles.scss`-ben van konfigurálva `@include mat.theme(...)`-szel, Azure palettával primer, Blue-val tercier színre.
- Oldalszintű segédosztályok (`.page`, `.page-header`, `.full-width`, `.spacer`) a `styles.scss`-ben élnek, hogy ne kelljen minden komponensben ismételni.
- Minden komponens csak a saját layout-specifikus stílusait deklarálja inline a `styles: [...]` tömbben.

---

## 5. End-to-end adatfolyam példák

### 5.1 Két rendelés létrehozása és kiosztása

```mermaid
sequenceDiagram
  actor Admin
  participant Browser as Angular SPA
  participant API as Express API
  participant DB as SQLite

  Admin->>Browser: /orders/new megnyitása
  Browser->>API: GET /api/partners
  API->>DB: SELECT partners
  DB-->>API: sorok
  API-->>Browser: 200 [partners]
  Admin->>Browser: partner választása -> Browser GET-eli az ételeket
  Admin->>Browser: tételek hozzáadása, submit
  Browser->>API: POST /api/orders (Bearer tokennel)
  API->>DB: INSERT order + order_items (unitPrice snapshot)
  DB-->>API: order id-vel
  API-->>Browser: 201 order
  Admin->>Browser: /orders/assign, Assign kattintás
  Browser->>API: POST /api/orders/assign
  API->>DB: függő rendelések + szabad futárok betöltése
  API->>API: round-robin kapacitással
  API->>DB: UPDATE orders, UPDATE couriers
  API-->>Browser: { assigned, unassigned, message }
  Browser->>Admin: snackbar + per-courier nézet
```

### 5.2 Rendelés teljesítése

```mermaid
sequenceDiagram
  participant Browser
  participant API
  participant DB
  Browser->>API: PATCH /api/orders/42/complete
  API->>DB: UPDATE orders SET status='DELIVERED', deliveredAt=now WHERE id=42
  API->>DB: SELECT count(*) WHERE courierId=X AND status='ASSIGNED'
  alt remaining = 0
    API->>DB: UPDATE couriers SET isBusy=false WHERE id=X
  end
  API-->>Browser: frissített order
```

### 5.3 Napi statisztika

```mermaid
sequenceDiagram
  participant Browser
  participant API
  participant DB
  Browser->>API: GET /api/orders/stats/daily?date=2026-05-12
  API->>DB: SELECT orders WHERE status='DELIVERED' AND deliveredAt BETWEEN day_start AND day_end
  DB-->>API: orders + items (eager)
  API->>API: revenue = Σ items.qty × items.unitPrice
  API-->>Browser: { date, deliveredCount, revenue }
```

---

## 6. Auth folyamat (5-ös jegy követelménye)

```mermaid
flowchart LR
  Visitor((Regisztracio nelkuli latogato))
  Visitor -->|GET /api/anything| ReadOK[200 OK]
  Visitor -->|POST/PUT/DELETE| Reject[401 Authentication required]
  Visitor -->|POST /api/auth/register vagy /login| Token[token + user]
  Token --> LoggedIn
  LoggedIn((Bejelentkezett felhasznalo))
  LoggedIn -->|Authorization: Bearer ...| Writes[Iras sikeres]
  LoggedIn -->|localStorage urites / logout| Visitor
```

- A token a `localStorage`-ben tárolódik `foodbear.token` kulcs alatt; a user objektum a `foodbear.user` alatt. Mindkettő egyszer olvasódik fel betöltéskor.
- Az `authInterceptor` automatikusan ráteszi a tokent minden `/api/*` kérésre.
- Az `AuthService.logout()` üríti a local storage-t és resetelli a signaleket; a toolbar azonnal visszavált "Log in" / "Register"-re.

---

## 7. Fejlesztői élmény

- `cd backend && npm run dev` futtatja a `ts-node-dev`-et, ami fájlváltozásra újraindít.
- `cd backend && npm run seed` betölti a magyar demo adatokat egy friss adatbázisba.
- `cd frontend && npm start` futtatja az `ng serve`-t a `proxy.conf.json`-nel, ami a `/api`-t a 3000-es portra forwardolja — így a SPA és az API egy origin-nek tűnik fejlesztés alatt.
- `cd frontend && npm run build` előállítja a produkciós bundle-t a `dist/frontend`-ben.
- Linter / type-check: `cd backend && npx tsc --noEmit`, `cd frontend && npx ng build` minden TypeScript hibát felszínre hoz.

---

## 8. Mi marad ki szándékosan

- **Felhasználói (megrendelői) rendelési felület** — a kiírás csak az admin oldalt kéri. A `POST /api/orders` végpont plusz az admin "Create order" oldal lefedi a tesztelési/validációs igényeket.
- **Valódi fájlfeltöltés** az étel fotókhoz. A séma `photoUrl`-ként stringet tárol; a seedben Unsplash URL-eket használunk. Lokális fájlfeltöltésre váltáshoz csak egy plusz Express route kellene, ami egy statikus mappát szolgál ki.
- **Migrációk.** A TypeORM `synchronize: true` módban fut a demó miatt. Production-be `typeorm migration:run`-ra kell váltani.
- **Szerepkör-alapú authorizáció a bejelentkezett vs. nem bejelentkezett megkülönböztetésen túl.** A kiírás csak ezt a két állapotot különbözteti meg.

---

## 9. Hova nézz először

Ha most látod először a kódot, ez egy jó olvasási sorrend:

1. `backend/src/index.ts` és `backend/src/data-source.ts` — itt látszik a bedrótozás.
2. `backend/src/entities/Order.ts` és `backend/src/entities/OrderItem.ts` — itt érthető meg az árpillanatkép döntés.
3. `backend/src/routes/orders.routes.ts` — a kiosztó algoritmus és a statisztika lekérdezés.
4. `backend/src/middleware/auth.ts` — az auth modell.
5. `frontend/src/app/core/services/auth.service.ts` — a token persistelés módja.
6. `frontend/src/app/features/orders/assignment/assignment.ts` — az algoritmus kliens oldali párja.
7. `frontend/src/app/features/orders/order-create/order-create.ts` — a legösszetettebb űrlap a kliensen.
