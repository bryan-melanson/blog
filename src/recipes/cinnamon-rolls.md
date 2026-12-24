---
Updated: 2026-12-23
---

# Cinnamon Rolls

## Components

- [Cinnamon Rolls](#cinnamon-rolls)
- [Cinnamon Filling](#cinnamon-filling)
- [Cream Cheese Icing](#cream-cheese-icing)

```recipe
recipe "Cinnamon Rolls"
note "Makes 12 rolls | Rise: 1 hr | Proof: 30 min | Bake: 20–25 min"
prep "Line a 9 x 13 inch pan with parchment and lightly grease it."
prep "Preheat oven to 350°F during the second rise."

ingredients {
  milk                 "1 cup whole milk at 105°F"
  starter_sugar        "1 tbsp granulated sugar"
  yeast                "1 tbsp active dry yeast"
  sugar                "1/2 cup granulated sugar"
  eggs                 "2 large eggs at room temperature"
  butter               "6 tbsp melted salted butter"
  vanilla              "1 tsp vanilla extract"
  flour                "4 cups all-purpose flour"
  salt                 "1 tsp fine sea salt"
  cinnamon             "1 tsp ground cinnamon"
  optional extra_flour "Up to 1/2 cup more all-purpose flour"
}

use "Cinnamon Filling" -> filling
use "Cream Cheese Icing" -> icing

steps {
  milk + starter_sugar + yeast -> stir
  -> proof(5 min, until foamy)
  + sugar + eggs + butter + vanilla -> mix_with_dough_hook
  + flour + salt + cinnamon -> knead_until_dough_comes_together
  + extra_flour -> add_only_if_sticky(1 tbsp at a time)
  -> knead_on_floured_surface(3..5 min, until smooth and elastic)
  -> shape_into_ball
  -> place_in_greased_bowl
  -> cover_with_warm_damp_towel
  -> rise_in_warm_place(1 hr, until doubled)
  -> gently_press_out_air
  -> roll_into_rectangle(24 x 12 inches)
  + filling -> spread_evenly
  -> roll_up_from_long_edge
  -> cut_into_12_rolls(2 inches each)
  -> arrange_in_prepared_pan(4 rows of 3)
  -> cover_and_proof(30 min, until nearly doubled)
  -> bake(350°F, 20..25 min, until golden and baked through)
  + icing -> spread_over_hot_rolls
}
```

## Cinnamon Filling

```recipe
recipe "Cinnamon Filling"
note "Make while the dough rises."

ingredients {
  sugar    "1 cup packed brown sugar"
  cinnamon "2 1/2 tbsp ground cinnamon"
  butter   "6 tbsp softened salted butter"
}

steps {
  sugar + cinnamon + butter -> mix_into_even_paste
  -> set_aside
}
```

## Cream Cheese Icing

```recipe
recipe "Cream Cheese Icing"
note "Make while the rolls bake."

ingredients {
  cheese  "8 oz softened cream cheese"
  butter  "1/4 cup softened salted butter"
  sugar   "2 cups powdered sugar"
  vanilla "1/2 tsp vanilla extract"
  salt    "1/8 tsp fine sea salt"
}

steps {
  cheese + butter -> beat_until_smooth
  + sugar + vanilla + salt -> beat_until_creamy
  -> keep_at_room_temperature_until_rolls_are_ready
}
```

## Notes

- The dough should be smooth, elastic and slightly tacky.
- Start with 4 cups of flour and gradually incorporate the
  remaining 1/2 cup only as needed.
- Prepare the filling during the first rise.
- Prepare the icing while the rolls are baking.
- Check the centre rolls for doneness before removing the pan.
- Apply the icing while the rolls are still hot.

## Overnight Preparation

The rolls can also be prepared the evening before.

1. Follow the recipe through arranging the cut rolls in the pan.
2. Cover tightly with plastic wrap.
3. Refrigerate overnight.
4. Remove from the refrigerator the following morning.
5. Allow approximately 30–40 minutes at room temperature,
   or until the rolls have nearly doubled in size.
6. Bake and ice as directed above.
