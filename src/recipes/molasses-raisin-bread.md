# ---
Updated: 2026-12-21
---

# Molasses Raisin Bread

## Recipe schematic

```recipe
recipe "Molasses Raisin Bread"
note "Prep: 30 min | Rise: 2–3 hr | Proof: 1–2 hr | Bake: 40–50 min"
note "Makes 4 loaves"
prep "Preheat oven to 350°F"
prep "Grease 4 loaf pans"

ingredients {
  flour      "3 cups flour"
  flour_rest "5 cups flour"
  butter     "0.75 cup melted butter"
  raisins    "3 cups raisins"
  salt       "1 tsp salt"
  sugar      "2 tsp white sugar"
  yeast      "16g quick rise yeast"
  water      "1 cup warm water"
  molasses   "1 cup molasses"
  eggs       "2 beaten eggs"
  milk       "1.5 cups warm milk"
}

steps {
  water + sugar -> stir
  + yeast -> sprinkle_on_top
  -> rest(10 minutes, without stirring)
  -> stir -> yeast_mix

  butter + molasses + milk + eggs -> mix -> molasses_mix

  flour + salt -> mix
  + yeast_mix -> mix
  + molasses_mix -> mix_slowly(4..5min)
  + flour_rest -> incorporate_gradually
  -> knead_until_soft
  + raisins -> knead_until_evenly_distributed
  -> knead_by_hand(5..10min) -> dough

  -> cover_with_damp_towel
  -> rise(warm place, 2..3 hours, until doubled)
  -> punch_down
  -> divide_into_4_equal_portions
  -> shape_into_loaves
  -> place_in_greased_loaf_pans
  -> cover
  -> proof(warm place, 1..2 hours, until doubled)
  -> bake(350F, 40..50min)
  -> remove_from_pans
  -> cool_on_wire_rack
}
```

[Open Molasses Raisin Bread in the Recipe Schematic generator](/recipe-schematic/).

