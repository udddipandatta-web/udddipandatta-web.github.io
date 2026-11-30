The Restaurant · Trident Agra · table ordering concept

Two apps:
  index.html           Guest app. What a guest sees after scanning the table QR (add ?t=12 for the table number).
  operator/index.html  Operator app. Kitchen display, floor team auto-assignment, payments, voice announcements.

Open both in the same browser (two tabs) and orders placed in the guest app appear on the operator screen.
On its own, the guest app still plays the whole journey so anyone scanning the QR sees it end to end.
The operator app's "Simulate a guest order" button creates an order when presenting without a phone.

Prices are sample figures (the source menu had none). Allergens are a best guess from each dish description and
must be confirmed by the chef. Payment is a demo checkout: no gateway, no money taken, card and UPI details are
checked in the browser, then wiped and never stored. A live version needs a server and a certified payment gateway.

Dish photos: free Pexels licence (IDs in photo-credits.json). Logo: Trident Agra, from tridenthotels.com.
Safety: no outside requests, no logins, no server. Inputs are length-limited and escaped, stored orders are
re-validated on every read, orders are rate-limited, and a strict Content Security Policy blocks injected scripts.
