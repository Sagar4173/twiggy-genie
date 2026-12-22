# Twiggy Genie
Use brand.json for all runtime naming. The project answers the Twiggy Genie challenge. Keep stable database keys, URLs and MCP tool names through any later visual rebrand.

## The experience
Ask “What are you craving?” with city and editable dietary context visible. Begin with the real conversation. A receipt alongside it keeps total and ETA visible while editing. On phones keep the cart summary close to the proposed action and expose full details on demand. Use warm paper, charcoal, chilli red actions and a hand-drawn food illustration. Pair plain-language replies with expandable, sanitized tool calls. Mark mockups and simulator states explicitly.

## Demo from intent 1
Open prototype/index.html locally. It is a finite interaction study. The real service must compute every result dynamically. D2114 from R085 is a ₹272 vegetarian dish with spice 4/5. At (12.9716,77.5946) the restaurant is about 2.37 km away. The simulation at 20 km/h gives 12 prep + 8 travel = 20 min. No peanut tag is listed. Do not promise allergen safety.
For “make it two”, keep the current quantity and suspend pending checkout while asking whether to raise the limit. If declined, keep the original limit and offer a new preview. If agreed, update the order-specific budget only, change quantity and issue a fresh preview. Neither reply authorizes a purchase. Confirm only on a later explicit action. Show differences in words as well as colour. Recheck user, versions, price and inventory transactionally. Test both branches from a real MCP client too.

## Review
Test mobile at 375 px, desktop at 1280 px, keyboard focus, long names, network failure and a no-match case. The evaluator should see explainable decisions without needing to open the trace. Avoid fake food inventory and invented activity.
