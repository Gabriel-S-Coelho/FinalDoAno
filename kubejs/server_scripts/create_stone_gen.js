// Create compacting recipes (Mechanical Press + Basin) for automating natural blocks.
// Follows Create's own "X from flint" style: 2 Flint + a catalyst block + 100 mB Lava.
// Heat: '' = none, 'heated' = Blaze Burner, 'superheated' = Blaze Burner + Blaze Cake.

ServerEvents.recipes(event => {
  const compact = (name, inputs, fluid, output, count, heat) => {
    const ingredients = inputs.map(i => i.startsWith('#') ? { tag: i.slice(1) } : { item: i })
    if (fluid) ingredients.push({ type: 'neoforge:single', amount: fluid.amount, fluid: fluid.id })
    const recipe = {
      type: 'create:compacting',
      ingredients: ingredients,
      results: [{ id: output, count: count }]
    }
    if (heat) recipe.heat_requirement = heat
    event.custom(recipe).id(`kubejs:create/compacting/${name}`)
  }
  const WATER = amount => ({ id: 'minecraft:water', amount: amount })
  const LAVA = amount => ({ id: 'minecraft:lava', amount: amount })

  // Dirt: gravel broken down with organic matter
  compact('dirt', ['minecraft:gravel', 'minecraft:bone_meal'], WATER(250), 'minecraft:dirt', 1)

  // Calcite: cobblestone mineralised with bone meal (calcium)
  compact('calcite', ['minecraft:cobblestone', 'minecraft:bone_meal', 'minecraft:bone_meal'],
    WATER(100), 'minecraft:calcite', 1)

  // Tuff: volcanic rock, same pattern as Create's andesite / diorite / granite from flint
  compact('tuff', ['minecraft:flint', 'minecraft:flint', 'minecraft:basalt'],
    LAVA(100), 'minecraft:tuff', 1, 'heated')

  // Deepslate: cobblestone pressed under heat. Gives Cobbled Deepslate;
  // smelt it for smooth Deepslate.
  compact('cobbled_deepslate', ['minecraft:cobblestone', 'minecraft:cobblestone'],
    LAVA(100), 'minecraft:cobbled_deepslate', 1, 'heated')
})
