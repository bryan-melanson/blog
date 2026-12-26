---
Updated: 2026-12-26
---

# White Bread

```recipe
recipe "White Bread"
note "Prep: 15 min | Rise 1-2 hr | Proof 0.5-1 hr | Bake 30 min"
note "Makes 2 loaves"

ingredients {
    flour       "6.5 cups flour"
    butter      "3 tbsp softened butter"
    salt        "1 tbsp salt"
    sugar       "3 tbsp sugar"
    yeast       "16 grams quick rise yeast"
    water       "2.5 cups water (115° F)"
}

steps {
    water + sugar -> stir
    + yeast -> sprinkle_on_top
    -> rest(10 minutes, until foaming) -> yeast_mix
    
    flour + salt -> mix
    + yeast_mix + butter -> mix
    -> knead_until_soft
    
    -> cover_with_damp_towel_and_rise(warm place, 1..2 hours, until doubled)
    -> punch_down_and_divide_into_2_equal_loaves
    -> place_in_greased_loaf_pans
    -> cover_and_proof(warm place, 0.5..1 hour, until doubled)
    -> bake (375° F, 30min)
    -> remove_and_cool_on_wire_rack
}
```
