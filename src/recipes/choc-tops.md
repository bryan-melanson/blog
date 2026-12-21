---
Updated: 2026-12-21
---

# Choc Tops

## Recipe schematic

```recipe
recipe "Choc Tops"
prep "Preheat oven to 350°F"

ingredients {
  eggs       "2 eggs"
  butter     "1/4 cup butter"
  sugar      "1 cup sugar"
  milk       "1/2 cup milk"
  flour      "1 cup flour"
  cocoa      "1/4 cup cocoa"
  salt       "Dash of salt"
  sugar_top  "1/2 cup sugar"
  coconut    "1 1/2 cups coconut"
  icing      "Chocolate icing"
}

steps {
  eggs -> separate -> [yolks, whites]

  butter + sugar -> cream_well
  + yolks -> mix
  + milk + flour + cocoa + salt -> mix_well
  -> bake(350F, 20..25min) -> base

  whites + sugar_top -> beat_until_stiff
  + coconut -> fold_in -> topping

  base + topping -> spread_on_top
  -> bake(until brown)
  + icing -> cover
}
```


[Open Choc Tops in the Recipe Schematic generator](/recipe-schematic/).
