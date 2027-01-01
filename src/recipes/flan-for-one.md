---
Updated: 2027-01-01
---

# Flan for One

```recipe
recipe "Flan for One"
note "Makes 1 serving | Prep: 10 min | Cook: 1 hr | Chill: 12 hr"
note "About 345 calories per serving (estimated)"
prep "Heat oven to 350°F"

ingredients {
  caramel_sugar "2 tbsp sugar"
  water         "1 tbsp water"
  custard_sugar "2 tbsp sugar"
  egg           "1 large egg"
  milk          "1/2 cup whole milk"
  vanilla       "1/4 tsp vanilla extract"
  salt          "1/8 tsp salt"
}

steps {
  caramel_sugar + water -> stir_over_low_heat(about 2 min, until sugar dissolves)
  -> boil_without_stirring(medium-high, 7..9 min, until deep amber; swirl pan) -> caramel
  -> pour_immediately_into_10_oz_ramekin_and_tilt_to_coat

  milk + custard_sugar -> warm_over_medium_low(about 2 min, until sugar dissolves; do not boil) -> warm_milk
  egg -> whisk
  + warm_milk -> slowly_whisk_in
  + vanilla + salt -> whisk -> custard
  -> strain_through_fine_mesh
  -> pour_into_caramel_lined_ramekin
  -> set_ramekin_in_larger_baking_dish
  -> add_hot_water_halfway_up_ramekin_sides
  -> bake(350°F, 45 min, until edges set and center jiggles slightly)
  -> cool_in_water_bath(1 hr)
  -> cover_and_chill(at least 12 hr, up to 3 days)
  -> run_knife_around_edge
  -> invert_onto_plate
}
```

Based on [Flan For One](https://onedishkitchen.com/flan-recipe/) from One Dish Kitchen.
