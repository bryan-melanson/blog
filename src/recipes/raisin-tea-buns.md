---
Updated: 2026-12-29
---

# Raisin Tea Buns

```recipe
recipe "Raisin Tea Buns"
note "Pre-heat oven to 400°F"
note "Grease baking sheet or cover with parchment paper"

ingredients {
    flour "3 cups of flour"
    baking_powder "4 tsp of baking powder"
    sugar "1/2 cup of sugar"
    salt "pinch of salt"
    margarine "1/2 lb margarine"
    egg "1 beaten egg"
    milk "1/2 cup milk"
    raisins "1 cup raisins"
}

steps {
    flour + baking_powder + sugar + salt + margarine -> mix -> flour_mixture
    egg + milk + raising -> mix
    + flour_mixture -> stir_in_slowly
    -> pat_out_on_and_cut
    -> bake(15..20 minutes at 400°F)
    -> rub_margarine_over_top_before_removing
}
```
