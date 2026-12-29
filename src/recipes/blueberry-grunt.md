---
Updated: 2026-12-29
---

## Dumpling Dough

```recipe
recipe "Dumping Dough"
note "Makes 10 dumplings"

ingredients {
    flour "1 1/2 cups flour"
    baking_powder "2 tsp baking powder"
    salt "1/4 tsp salt"
    sugar "1 tsp sugar"
    butter "1 tbsp butter"
    milk "2/3 cups milk"
}

steps {
    flour + baking_powder + salt + sugar -> sift_together
    + butter -> cut_in
    + milk -> mix -> dough
}
```

## Blueberry Grunt

```recipe
recipe "Blueberry Grunt"
note "Makes 5 to 6 servings"

ingredients {
  blueberries "4 cups blueberries"
  water "1/2 cup water"
  sugar "1/2 cup sugar"
  optional ice_cream "scooped ice cream"
}

use "Grunt Dough" -> dough

steps {
    blueberries + water + sugar -> mix
    -> heat_until_blueberries_soften
    -> bring_to_a_boil
    -> simmer_gently(5 minutes)
    + dough -> drop_dumplings_onto_hot_berries
    -> cover_tightly
    -> cook(15 minutes until doubled)
    -> serve(optionally topped with ice cream)
}
```

