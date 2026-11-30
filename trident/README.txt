The Restaurant · Trident Agra · table ordering concept

Two apps:
  index.html           Guest app. What a guest sees after scanning the table QR (add ?t=12 for the table number).
  operator/index.html  Operator app. Kitchen display, floor team auto-assignment, payments, voice announcements.

Orders travel live between devices through ntfy.sh, a free public message relay: a guest orders on their own
phone, the order lands on the operator screen, and every status change (cooking, ready, waiter, served, paid)
goes back to the guest's phone. Only dish ids, quantities, table, allergies, the kitchen note and the payment
method are relayed; card numbers, UPI IDs and names never leave the phone. If nobody is at the operator screen,
the guest app plays the kitchen's part after 90 seconds so the journey still completes.
The operator app's "Simulate a guest order" button creates an order when presenting without a phone.

Prices are sample figures (the source menu had none). Allergens are a best guess from each dish description and
must be confirmed by the chef. Payment is a demo checkout: no gateway, no money taken, card and UPI details are
checked in the browser, then wiped and never stored. A live version needs a server and a certified payment gateway.

Dish photos: free Pexels licence (IDs in photo-credits.json). Logo: Trident Agra, from tridenthotels.com.
Safety: the only outside connection is the order relay (allowed by the Content Security Policy). No logins, no server. Inputs are length-limited and escaped, stored orders are
re-validated on every read, orders are rate-limited, and a strict Content Security Policy blocks injected scripts.
