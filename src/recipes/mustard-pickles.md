---
Updated: 2026-12-28
---

## Mustard Pickles

```recipe
recipe "Mustard Pickles"

ingredients {
 tomatoes "4 cups tomatoes (sliced)"
 zucchini "4 cups zucchini (peeled, chopped)"
 salt "3 tbsp salt"
 }

use "Brine" -> brine

steps {
    tomatoes + zucchini + salt -> mix
    -> rest(12 hours)
    -> drain -> veg_mix
    + brine -> pour_over
}
```

## Brine

```recipe
recipe "Brine"

ingredients {
    vinegar "2 cups vinegar"
    sugar "2 cups sugar"
    mustard "3 tbsp mustard seed"
    celery "1 tbsp celery seed"
    turmeric "1 tbsp turmeric"
    onions "3 cups onions (sliced)"
}

steps {
    vinegar + sugar + mustard + celery + turmeric + onions -> mix
    -> boil(5 minutes)
}
```
