// Ars Nouveau rebalance.
// Changed recipes keep their ORIGINAL ids so the in-game Ars documentation shows them.
// Glyph tier / mana cost / enabled live in config/ars_nouveau/glyph_*.toml, not here.

// Removed glyphs (also set enabled = false in their config, and hidden in client_scripts/hidden_items.js)
const ARS_REMOVED_GLYPHS = [
  'ars_nouveau:glyph_leap',
  'ars_nouveau:glyph_summon_steed'
]

// Removed items (no recipes, no tags; hidden in client_scripts/hidden_items.js)
const ARS_REMOVED_ITEMS = [
     // Jar of Voiding
]

ServerEvents.recipes(event => {
  // Scribe's Table glyph recipe, replaced under the same id
  const glyph = (name, exp, inputs) => {
    const id = `ars_nouveau:${name}`
    event.remove({ id: id })
    event.custom({
      type: 'ars_nouveau:glyph',
      exp: exp,
      inputs: inputs.map(i => i.startsWith('#') ? { tag: i.slice(1) } : { item: i }),
      output: { count: 1, id: id }
    }).id(id)
  }

  // --- Removed glyphs ---
  ARS_REMOVED_GLYPHS.forEach(item => event.remove({ output: item }))

  // --- Slowfall: two of the three feathers become phantom membranes ---
  glyph('glyph_slowfall', 55, [
    'ars_nouveau:air_essence',
    'ars_nouveau:wilden_wing',
    'minecraft:feather',
    'minecraft:phantom_membrane',
    'minecraft:phantom_membrane',
    '#c:rods/blaze',
    '#c:crops/nether_wart'
  ])

  // --- Belt of Levitation (Enchanting Apparatus, Mundane Belt in the middle) ---
  event.remove({ id: 'ars_nouveau:belt_of_levitation' })
  event.custom({
    type: 'ars_nouveau:enchanting_apparatus',
    keepNbtOfReagent: false,
    reagent: { item: 'ars_nouveau:mundane_belt' },
    pedestalItems: [
      { item: 'minecraft:feather' },
      { item: 'minecraft:phantom_membrane' },
      { item: 'minecraft:phantom_membrane' },
      { tag: 'c:gems/diamond' },
      { tag: 'c:gems/diamond' },
      { tag: 'c:ingots/gold' },
      { tag: 'c:ingots/gold' },
      { item: 'ars_nouveau:ritual_gravity' }
    ],
    result: { count: 1, id: 'ars_nouveau:belt_of_levitation' },
    sourceCost: 0
  }).id('ars_nouveau:belt_of_levitation')
})

ServerEvents.tags('item', event => {
  ARS_REMOVED_GLYPHS.forEach(item => event.removeAllTagsFrom(item))
})
