# Begejstring Checkout (WordPress / WooCommerce)

Dette plugin forbinder **book.begejstring.dk** med **begejstring.dk** WooCommerce-kassen (OnPay + abonnement fra Dandomain).

## Installation

1. Zip mappen `begejstring-checkout` og upload under *Plugins → Tilføj ny* på WordPress.
2. Aktiver pluginet.
3. Gå til *Indstillinger → Begejstring Checkout* og udfyld:
   - **Booking API:** `https://book.begejstring.dk`
   - **API hemmelighed:** samme som `WOOCOMMERCE_API_SECRET` på Vercel.

## WooCommerce-produkter

Opret disse produkter i WooCommerce og notér produkt-ID (synligt i URL ved redigering):

| Formål | Env på Vercel |
|--------|----------------|
| Alle betalte bookinger — hel betaling **eller** kun ekstra timer ud over abonnement (dynamisk pris i kurv) | `WOOCOMMERCE_PRODUCT_ID_BOOKING` |
| Abonnement Basis | `WOOCOMMERCE_PRODUCT_ID_BASIS` |
| Abonnement Plus | `WOOCOMMERCE_PRODUCT_ID_PLUS` |
| Abonnement Unlimited | `WOOCOMMERCE_PRODUCT_ID_UNLIMITED` |

- **Booking-produkt** (fx navngivet «aftale» i WooCommerce): **simpelt** virtuelt produkt (ikke abonnement), udgivet, på lager. Basispris 0 kr. er fint — plugin sætter den rigtige pris i kurven. Der er **ikke** et separat produkt-ID til «1 time ekstra»; samme ID som for en hel booking.
- **Abonnementsprodukter:** opret som abonnementsprodukter via Dandomain/Woo Subscriptions med månedlig pris der matcher booking-appen.

## Flow

1. Bruger booker på book.begejstring.dk og vælger betaling.
2. Browseren sendes til `https://begejstring.dk/?begejstring_checkout=TOKEN`.
3. Plugin henter checkout-data fra booking-appen og lægger produktet i kurven.
4. Kunden betaler med OnPay.
5. Ved ordre *Processing* / *Completed* kalder plugin webhook på booking-appen → booking/abonnement aktiveres.

## Miljøvariabler (Vercel)

```
WOOCOMMERCE_STORE_URL=https://begejstring.dk
WOOCOMMERCE_API_SECRET=<lang tilfældig streng>
WOOCOMMERCE_PRODUCT_ID_BOOKING=
WOOCOMMERCE_PRODUCT_ID_BASIS=
WOOCOMMERCE_PRODUCT_ID_PLUS=
WOOCOMMERCE_PRODUCT_ID_UNLIMITED=
WOOCOMMERCE_MY_ACCOUNT_SUBSCRIPTIONS_PATH=/min-konto/abonnementer/
```

Når `WOOCOMMERCE_STORE_URL` og `WOOCOMMERCE_API_SECRET` er sat, bruges Stripe Checkout ikke længere til nye betalinger.