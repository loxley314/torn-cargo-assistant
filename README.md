# ✈️ Torn Cargo Assistant

**🌐 English · [Español](README.es.md)**

**▶ Live site (ES / EN):** <https://loxley314.github.io/torn-cargo-assistant/>

Two **Torn City** tools on a single page, one per tab:

- **Travel & restock** — tells you **what time to take off** so you land at the destination
  right when the abroad shop **restocks**.
- **Private islands** — a **private island** cost calculator: you give it the lease and the
  staff and it splits **lease** and **daily upkeep**, with the total for the period.

Everything is a parameter, and the interface itself is bilingual (Spanish/English).

A typical case for the travel tab: *Shark Fin in Hawaii*. The flight is 1h29m, the shop
restocks 1h after it empties and the stock only lasts 10–20 min. Because the flight is longer
than the shop cycle, the answer is counterintuitive: **you can't leave when one hour is left,
you have to work it out**.

## Usage

No install, no build: open `index.html` in your browser, or publish the folder with GitHub
Pages.

```
index.html   UI (two tabs)
styles.css   styles
i18n.js      ES/EN strings (adding a language = adding a key and a flag button)
app.js       travel and restock logic (no dependencies)
pi.js        private island logic + tab navigation
flags/       selector flags (SVG, ~0.3-0.5 KB)
```

The active tab is remembered in `localStorage` and can be linked directly with `#pi`.

### ✈️ Travel & restock

Everything is configurable: destination, item, flight level, restock time, stock duration,
capacity, cost and sale price. It works for any country and any item.

1. **Pick destination and item** in the dropdowns. The item list is that country's list (YATA),
   with the cost or profit per slot next to it and a ★ on the best one. **“Only profitable”**
   hides the items that don't make a profit at the sale price you have set, and
   *✎ Type another item…* lets you enter one by hand (and go back to the list whenever you
   want). **When you change country**, if the selected item isn't sold there it is swapped for
   the one that yields the most per slot and you get a 🔄 notice; if you typed it by hand, it is
   respected.
2. **Anchor the shop**: when you see it at **0**, set which day and time you saw it and leave
   *“It went EMPTY”* selected. That's the most precise data available (the first restock is
   pinned down exactly, without the uncertainty of how long the stock lasted).
3. If you saw the **restock**, use *“It RESTOCKED”*: the result comes with a range
   (`16:38 – 16:48`) because we don't know how long it will take to sell out.
4. Tune the **margin** with the slider: to the left you land *before* the restock, to the right
   *after* it (in case you prefer to arrive 2 minutes late and be safe). The centre is 0.
5. The hero card gives you the exact departure time. The table shows the following windows and
   the timeline draws the flight plus the stock window.

### Flight level

Flights have four speeds depending on your upgrades, plus the *travel book*: **Standard,
Airstrip, WLT benefit and Business Class**. They are picked in a four-button control that shows
each level's time for the current destination (Hawaii: `2h 7m · 1h 29m · 1h 3m · 38m`). If your
character differs, you can override the duration by hand.

### Restock cadence per item

Every item restocks at its own pace: Shark Fin every 60 min, but Xanax every 120, others every
15 or 180. The app stores the cadence and the stock duration **per item and country**, and
resolves them in this order:

1. **Your own measurements** (if you have 2 or more for the same item).
2. **Community reference** (TornW3B data for the busiest item in each country), cadence only.
3. **Editable defaults**.

The “↺ item data” button wipes the manual values and goes back to what has been learned.

### Learning from your observations

Hit **📌 Save this observation** every time you look at the shop. With two alternating anchors
(empty → restock) it already computes the cadence, and from (restock → empty) it works out how
long the stock lasts, with its spread (p25–p75) to give you the range.

Learning is **split by time of day**: restocks in the small hours (European time) take longer to
sell out, so if you pick an early-morning time it uses your early-morning measurements and, if
you don't have any, it warns you. You can log observations for past days with the date picker.

### Importing community data

The TornW3B API sits behind Cloudflare and has no CORS, so **it cannot be read from the web**.
As a bridge, open <https://weav3r.dev/travel-stock>, in DevTools → Network find the
`history/batch` request, copy its response and paste it into the import dropdown: the app keeps
the cadence and stock duration for every item in one go.

### Item comparator

The real cost of each item in the country (YATA) against your sale price, sorted by **profit per
cargo slot** — which is what matters when capacity is limited: it's not the most expensive item,
it's the one that yields the most per slot. Sale prices are stored in the browser, so you only
type them once, and with an API key they can all be filled in at once from
`value.market_price` and `value.sell_price`. The **use** button loads that item into the
calculation above.

With **💵 Real prices (listings)** the app queries `market/{id}/itemmarket` (*Public* level) item
by item and uses **the cheapest price currently for sale**, which is what you will actually be
paid, instead of Torn's estimate. The **For sale** column shows the units available at that
price: if there are fewer than your capacity, the app flags it in red, because you won't be able
to place the whole load at that price.

With **🏪 City shops (API)** it downloads `torn/cityshops` (*Public* level) and adds a
**City shop** column with the cheapest price at which that item is in a Torn shop. If that's
cheaper than your abroad cost, it goes green: there's no point flying for it.

### Selling on the market or to a shop

The **“Where to sell”** switch decides which price drives the whole calculation:

- **Market**: the item market price (by hand, with `market_value`/`market_price`, or with the
  real listings). It may take a while to sell.
- **Shop**: what **a shop pays you directly** (`value.sell_price`), instant payout and nothing to
  list. The **Sell to shop** column shows that price with the shop name, and turns green when it
  pays more than the market — which happens often.

### Capacity calculator

Capacity isn't fixed: it depends on flight level, faction, suitcase, *travel book*, company and
whether it's **Tourism Day**. The calculator reproduces the seven combinations from the wiki
table exactly (43 → 86, 38 → 76, 33 → 66/61, 30 → 60, 28 → 56), including the detail that the
*Flower Shop / Toy Shop* bonus is not doubled on Tourism Day. The *travel book* is the same in
the capacity and the flight-time calculations, so ticking the box applies to both.

### Departure alert

Enable **🔔 Warn me before departure** and choose how many minutes ahead. When the moment comes:
a beep plays (Web Audio, no external files), the tab title flashes, an on-screen notice appears
and, if you grant permission, a **system notification** — handy to leave it open while you play.
It works even with the tab in the background (but not with it closed) and doesn't repeat the
alert for the same departure.

### Projected restock

If you import the community data, the app keeps its `projectedRestockAt` and a **⚡ Use projected
restock** button appears: it anchors the calculation on the next restock TornW3B estimates,
without you having to look at the shop.

### The model

```
departure = restock + margin − flight time
restock₁  = anchor + item cadence            (in “empty” mode)
cycle     = item cadence + stock duration
```

The **margin** is positive to land *after* the restock and negative to land *before* it (0 =
right at the restock). The flight **always takes the same time**: the only thing the margin
moves is the **departure time**, so what appears between the flight and the stock is a **wait** at
the destination (negative margin) or an **overlap** with the stock already refilled (positive).
The timeline draws it on two lanes — flight on top, wait + stock below — so you can see the gap
or the overlap instead of the two bars being stuck together.

The hero's **landing** time is the real one (`departure + flight`), not the restock time: with a
margin of +15 min you'll see that you land 15 min after the shop refills.

Cadence and duration are **per item** (not global): Shark Fin restocks every 60 min and lasts
~10 min, but Xanax takes 120 min and other items 15 or 180. If you have your own measurements,
the duration also changes depending on the restock's time of day.

If the flight lasts longer than one cycle, the next restock is unreachable: the app
automatically jumps to the next feasible window (that's why you'll see `V2`, `V3`…) and warns
you that leaving now would also have worked (*“If you left now you'd land at 16:13, 6m after the
restock”*).

## 🏝 Private islands (PI)

A separate tab because it's a different calculation. You give it the **lease** you pay for the
island and the **staff** you have hired, and it returns the **daily cost** broken down:
`lease/day`, `upkeep/day` and the total, plus a table with **per day / per week / period** and the
upkeep breakdown service by service with its happiness. If you share the island with your
partner, it also works out the **expense split** and how much has to be settled. It also adds up
the island's **total happiness** (upgrade base happiness + staff happiness) and shows the **cost
per happiness point** of each service so you know which one is worth it. The **“Copy link”**
button generates a URL with the calculation inside it so you can hand it to someone else.

### Lease input

The lease can be entered in two ways, with the **“Lease format”** switch:

- **Contract total** — what you pay the owner for the whole period. The app spreads it across
  the days.
- **Per day** — what they charge you per day. The app multiplies it by the days.

The **duration** goes from 1 to **100 days** (the maximum Torn allows) and is paid **up front**.
The daily result is the same however you enter it, but the period total isn't: it's useful to
compare lease offers of different lengths.

### Staff and upkeep

| Service | Quantities | Cost per day | Happiness |
|---|---|---|---|
| Maid (cleaning) | 1 · 2 · 3 · 5 | $5,000 · $10,000 · $15,000 · $25,000 | +50 · +75 · +85 · +100 |
| Butler | 1 · 2 · 3 | $7,000 · $15,000 · $22,500 | +75 · +100 · +125 |
| Guards | 1 · 2 · 3 · 5 · 10 | $15,000 · $30,000 · $45,000 · $75,000 · $150,000 | +100 · +150 · +200 · +300 · +500 |
| Doctor | — | $25,000 | +25 |
| Pilot | — | $30,000 | +50 |

The tiers are **fixed**: 4 guards don't exist, it jumps from 3 to 5. The island's base upkeep is
**$100,000 per day**, so the breakdown always starts there; with every staff option maxed out you
get what the wiki says: `100,000 + 252,500 = 352,500` per day.

### Cost per happiness

Each service shows its **cost per happiness point** so you can compare what's worth it:

- in the selector list, each tier carries its cost and its happiness;
- below the selector you get the ratio of the chosen tier (`$176 per happy`);
- doctor and pilot show it under their checkbox (`$25,000/day · +25 happy · $1,000/happy`);
- the breakdown has a **Per happy** column with each row's ratio.

```
cost per happiness = tier cost ÷ tier happiness
```

| Service | $/happy per tier |
|---|---|
| Maid | 1 → $100 · 2 → $133 · 3 → $176 · 5 → $250 |
| Butler | 1 → $93 · 2 → $150 · 3 → $180 |
| Guards | 1 → $150 · 2 → $200 · 3 → $225 · 5 → $250 · 10 → $300 |
| Doctor | $1,000 |
| Pilot | $600 |

It's the tier's **average** ratio (not the marginal one of moving from one tier to the next),
using list prices: it doesn't change even if you have Lingerie 7★. The best absolute value is
**1 butler ($93)** and in general the lower tiers perform better than the top ones (the last
guard works out at $300/happy).

### Island happiness

Since the number of **upgrades** on the island can't be known from the outside, there's an
**“Island base happiness”** box (default **2,000**) where you enter the value yours gives:
**2,000** with no upgrades and **4,225** with all of them. Values from 0 to 4,225 are accepted and
clamped when you leave the field.

That value only changes **total happiness**, never the cost: the summary shows the **Total happy**
figure (`base happiness + staff happiness`) and the breakdown adds a row for the base happiness
and sums everything in the table footer.

### Formula

```
lease/day        = contract total ÷ days          (or the per-day price directly)
upkeep/day       = base upkeep + Σ staff
total daily cost = lease/day + upkeep/day
period           = total daily cost × days
total happiness  = island base happiness + Σ staff happiness
cost per happy   = tier cost ÷ tier happiness
```

The lease is paid **up front** (it leaves your balance all at once) and upkeep is charged **day by
day**, but the app adds them in the same table so you can see the real cost of owning the island.

### Upkeep waived

With the **Lingerie 7★** company you don't pay upkeep or staff wages (previous debt still is
charged). If you tick the box, upkeep becomes **$0** but the breakdown still shows what it would
cost, struck through, so you know what you're saving.

### Splitting expenses with your partner

If you share the island with your spouse, tick **“Calculate the split with my partner”** and the
app adds a **period settlement** card. There are three settings:

- **Who pays the lease** — you or your partner.
- **Who pays the upkeep** — you or your partner.
- **Your share of the expenses (%)** — **50 %** by default; any value from 0 to 100 works (it is
  clamped to the range when you leave the field).

That produces two blocks: the `Concept / You / My partner` table, with what each of you has paid
and the share that would be theirs, and the **settlement**, which is the compensation needed to
break even.

```
total expenses = lease for the period + upkeep for the period
paid by you    = (lease if you pay it) + (upkeep if you pay it)
your fair share = total expenses × your %
settlement     = paid by you − your fair share
```

- `settlement > 0` → **your partner owes you** that amount.
- `settlement < 0` → **you owe your partner** that amount.
- `settlement = 0` → you're even.

Below that you get the **per day** equivalent of the settlement (useful if you settle as you go
rather than at the end of the period) and a note that the lease is paid up front while upkeep is
charged daily, so the settlement squares the books when the period closes.

Typical cases: if one pays the lease and the other pays the upkeep, the settlement is the
difference between the two invoices; if one pays **everything**, the settlement is exactly half
(or your partner's %) of the total expense. With the split turned off nothing is shown and the tab
works as a plain calculator.

### Sharing the calculation

The **“Copy link”** button, under the parameters, copies to the clipboard a URL that carries the
whole calculation inside the link itself:

```
https://loxley314.github.io/torn-cargo-assistant/?pi=eyJ2IjoxLCJtIjoidG90YWwiLCJyIjoi…#pi
```

- **No backend, no accounts**: the state travels in the `?pi=` parameter (JSON in base64url), so
  the link works for anyone and never expires.
- **It doesn't touch your saved configuration**: whoever opens the link sees the shared
  calculation in the PI tab with a notice that it's someone else's, but their own `localStorage`
  stays untouched. As soon as they change anything, the calculation becomes theirs and is saved.
- **The URL doesn't change** until you press the button; if the browser blocks the clipboard, the
  link appears in a pre-selected text field so you can copy it by hand.
- You can switch tabs without losing the link (the `?pi=` is kept), but the link only opens the
  island calculator.
- The payload is versioned (`v: 1`): a corrupt or future-version link is simply ignored and your
  own configuration is loaded.

### Data

From the [Torn wiki · Property](https://wiki.torn.com/wiki/Property): private island base upkeep
**$100,000/day**, maximum lease **100 days**, staff prices and happiness, base happiness
**2,000** (normal) and **4,225** (with all upgrades), and the Lingerie 7★ waiver. Everything
lives in `pi.js` as constants — if Torn changes the prices, they're edited there in a moment.

## Data

- **Abroad stock and prices: [YATA](https://yata.yt/api/)** (`/api/v1/travel/export/`). No API key.
  It fills in the item and the real cost for each country (Hawaii → Shark Fin, item 1485,
  `$20,603`). It's **crowdsourced and cached**: it updates when a verified client posts a reading,
  so it can be a few minutes behind.
- **Flight and sale prices: [Torn API](https://www.torn.com/preferences.php#tab=api)**, optional.
  It reads your current `time_left` to tell you whether you'll make it in time, the
  `value.market_price` of every item to sort the comparator, and the cheapest real price of each
  market.
- **Restock cadence: [TornW3B](https://weav3r.dev/travel-stock)**, importable by hand (see above).
  Its API can't be queried from the browser.

### Which API key level you need

Per the official *Access Levels* table:

| Selection | What for | Level |
|---|---|---|
| `torn/items` → `value.market_price`, `value.sell_price` | market and shop prices for every item | **Public** |
| `market/{id}/itemmarket` → `listings[].price`, `listings[].amount` | cheapest real price + units for sale | **Public** |
| `torn/cityshops` → `shops.<id>.items[].price`, `.stock.current` | what the city shops sell at | **Public** |
| `user/travel` → `time_left` | knowing whether you make it to the restock | **Minimal Access** |
| `user/inventory` | (not used) | Limited Access |

Implementation notes, because the field names don't match the community docs: in **v2** the market
value is **`value.market_price`** (not `market_value`), the price a shop **pays you** is
**`value.sell_price`** (with the breakdown in `value.shops`), item market listings use
**`price`/`amount`** (not `cost`/`quantity`) and city shops expose an **`items[]`** array (not
`inventory`). The reader is tolerant: if it can't find the field it tries alternatives and, if
that fails too, the warning includes the **keys that did arrive** so it can be fixed without
sharing the key.

A **Public** key (the one generated by default) is enough for the prices; the flight needs
**Minimal**. Nothing is hardcoded: you paste the key and it's stored in your browser's
`localStorage`.

The Torn API **doesn't expose abroad shop stock**, so the restock always has to be anchored by
hand: there's no way to automate it.

If you paste your API key, use the **lowest access** one you need (not full access) and don't
store it on a shared computer.

## Publishing to GitHub Pages

```bash
git init
git add index.html styles.css i18n.js app.js pi.js README.md README.es.md
git commit -m "Torn Travel Planner"
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.
