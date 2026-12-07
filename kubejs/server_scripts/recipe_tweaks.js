// Recipe fixes and item removals for recipe conflicts found by Polymorph.

ServerEvents.recipes(event => {
  // --- Diving Boots (Hybrid Aquatic): was identical to Copper Boots ---
  event.remove({ id: 'hybrid_aquatic:diving_boots' })
  event.shaped('hybrid_aquatic:diving_boots', [
    'C C',
    'C C',
    'L L'
  ], {
    C: 'minecraft:copper_ingot',
    L: 'minecraft:leather'
  }).id('kubejs:hybrid_aquatic/diving_boots')

  // --- Copper Trapdoor: 6 ingots clashed with Copper Bars ---
  // Same fix Mojang used in 1.21.9+: 2x2 copper ingots -> 1 trapdoor.
  event.remove({ id: 'minecraft:copper_trapdoor' })
  event.shaped('minecraft:copper_trapdoor', [
    '##',
    '##'
  ], {
    '#': 'minecraft:copper_ingot'
  }).id('kubejs:copper_trapdoor')

  // --- Copper nuggets: Create's nugget is the only one ---
  // Vanilla Backport's own nugget is turned off in its config
  // (vanillabackport-common.toml: has_copper_nuggets = false). Its copper
  // torch / lantern / chain recipes use the c:nuggets/copper tag, so they
  // accept Create's nugget. That setting also turns off "smelt copper gear
  // into nuggets", so those recipes are re-added here with Create's nugget.
  const COPPER_GEAR = ['sword', 'pickaxe', 'axe', 'shovel', 'hoe', 'spear',
    'helmet', 'chestplate', 'leggings', 'boots', 'horse_armor', 'nautilus_armor']
    .map(piece => 'minecraft:copper_' + piece)
  event.smelting('create:copper_nugget', COPPER_GEAR).xp(0.1)
    .id('kubejs:copper_nugget_from_smelting')
  event.blasting('create:copper_nugget', COPPER_GEAR).xp(0.1)
    .id('kubejs:copper_nugget_from_blasting')

  // Turn any leftover Vanilla Backport nuggets into Create nuggets.
  event.shapeless('create:copper_nugget', ['minecraft:copper_nugget'])
    .id('kubejs:convert_vanilla_copper_nugget')
})


// =====================================================================
// Locator compass balance
// The default recipes are very cheap for how much they skip exploration.
// Each one now needs an expensive item in the top-middle slot.
// (The repair recipes, compass + compass, are left as they are.)
// =====================================================================
ServerEvents.recipes(event => {
  // --- Explorer's Compass (finds structures): top cracked brick -> nether star ---
  event.remove({ id: 'explorerscompass:explorers_compass' })
  event.shaped('explorerscompass:explorerscompass', [
    'WNW',
    'SCS',
    'WSW'
  ], {
    W: 'minecraft:cobweb',
    N: 'minecraft:nether_star',
    S: 'minecraft:cracked_stone_bricks',
    C: 'minecraft:compass'
  }).id('kubejs:explorerscompass/explorers_compass')

  // --- Nature's Compass (finds biomes): top log -> diamond ---
  event.remove({ id: 'naturescompass:natures_compass' })
  event.shaped('naturescompass:naturescompass', [
    'SDS',
    'LCL',
    'SLS'
  ], {
    S: '#minecraft:saplings',
    D: 'minecraft:diamond',
    L: '#minecraft:logs',
    C: 'minecraft:compass'
  }).id('kubejs:naturescompass/natures_compass')
})



// =====================================================================
// ClutterNoMore conflicts
// ClutterNoMore (recipe_fixes = true) turns slabs in recipes into the full
// block, which made several recipes identical. Fixes below follow the same
// approach ClutterNoMore uses for its own vanilla recipe fixes.
// Shape groups live in kubejs/data/kubejs/shape_map/pack_tweaks.json
// =====================================================================
ServerEvents.recipes(event => {
  // --- Sophisticated Storage barrels: trapdoors instead of slabs ---
  // (same fix ClutterNoMore applies to the vanilla barrel)
  const WOODS = ['acacia', 'bamboo', 'birch', 'cherry', 'crimson', 'dark_oak',
    'jungle', 'mangrove', 'oak', 'spruce', 'warped']
  const BARRELS = {
    barrel: ['PTP', 'PLP', 'PTP'],
    limited_barrel_1: ['PTP', 'PLP', 'PPP'],
    limited_barrel_2: ['PPP', 'TLT', 'PPP'],
    limited_barrel_3: ['PTP', 'PLP', 'TPT'],
    limited_barrel_4: ['TPT', 'PLP', 'TPT']
  }
  Object.keys(BARRELS).forEach(item => {
    const pattern = BARRELS[item]
    const result = id => ({
      id: 'sophisticatedstorage:' + item, count: 1,
      components: { 'sophisticatedstorage:wood_type': id }
    })

    WOODS.forEach(wood => {
      event.remove({ id: `sophisticatedstorage:${wood}_${item}` })
      event.custom({
        type: 'minecraft:crafting_shaped',
        category: 'misc',
        pattern: pattern,
        key: {
          P: { item: `minecraft:${wood}_planks` },
          T: { item: `minecraft:${wood}_trapdoor` },
          L: { item: 'minecraft:lever' }
        },
        result: result(wood)
      }).id(`kubejs:sophisticatedstorage/${wood}_${item}`)
    })

    // Mixed-wood ("generic") version removed: it can only read the wood type
    // from planks + slabs, so with trapdoors it would make spruce barrels.
    // Every wood gets its own recipe instead (vanilla above, modded below).
    event.remove({ id: `sophisticatedstorage:generic_${item}` })
  })

  // Modded woods (No Man's Land, Vanilla Backport, Hybrid Aquatic, ...):
  // read every registered wood type and add barrel recipes for any that has
  // <wood>_planks and <wood>_trapdoor items. New wood mods are picked up too.
  const WoodType = Java.loadClass('net.minecraft.world.level.block.state.properties.WoodType')
  const BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
  const itemExists = id => BuiltInRegistries.ITEM.containsKey(ResourceLocation.parse(id))

  // (a function per wood type: Rhino does not allow const inside a for loop body)
  const addModdedWoodBarrels = name => {             // e.g. "hybrid_aquatic:driftwood"
    const id = name.indexOf(':') >= 0 ? name : 'minecraft:' + name
    const ns = id.split(':')[0]
    const path = id.split(':')[1]
    if (ns === 'minecraft' && WOODS.indexOf(path) >= 0) return   // vanilla: done above
    const planks = `${ns}:${path}_planks`
    const trapdoor = `${ns}:${path}_trapdoor`
    if (!itemExists(planks) || !itemExists(trapdoor)) return

    Object.keys(BARRELS).forEach(item => {
      event.custom({
        type: 'minecraft:crafting_shaped',
        category: 'misc',
        pattern: BARRELS[item],
        key: {
          P: { item: planks },
          T: { item: trapdoor },
          L: { item: 'minecraft:lever' }
        },
        result: {
          id: 'sophisticatedstorage:' + item, count: 1,
          components: { 'sophisticatedstorage:wood_type': name }
        }
      }).id(`kubejs:sophisticatedstorage/${ns}/${path}_${item}`)
    })
  }
  WoodType.values().toList().forEach(type => addModdedWoodBarrels(String(type.name())))

  // --- No Man's Land trimmed planks: stonecutter instead of crafting ---
  // (frees the 3-planks-in-a-column recipe for Macaw's louvered shutters)
  // Not a ClutterNoMore shape: grouping them with planks hid the vanilla planks.
  const trimmedPlanks = (ns, wood, oldId) => {
    event.remove({ id: oldId })
    event.stonecutting(`nomansland:trimmed_${wood}_planks`, `${ns}:${wood}_planks`)
      .id(`kubejs:nomansland/trimmed_${wood}_planks_from_stonecutting`)
  }
  ;['acacia', 'bamboo', 'birch', 'cherry', 'crimson', 'dark_oak', 'jungle',
    'mangrove', 'oak', 'spruce', 'warped'].forEach(wood =>
      trimmedPlanks('minecraft', wood, `nomansland:wood/vanilla_woods/trimmed_${wood}_planks`))
  ;['maple', 'pine', 'walnut', 'willow'].forEach(wood =>
    trimmedPlanks('nomansland', wood, `nomansland:wood/${wood}/trimmed_${wood}_planks`))

  // --- Bamboo mosaic (+ slab/stairs): now shapes of bamboo planks ---
  event.remove({ id: 'minecraft:bamboo_mosaic' })
  event.remove({ id: 'minecraft:bamboo_mosaic_slab' })
  event.remove({ id: 'minecraft:bamboo_mosaic_stairs' })

  // --- Macaw's Japanese Door 2: trapdoors instead of slabs ---
  // (slabs became planks, making it identical to Japanese Door 1)
  // WOODS.forEach(wood => {
  //   event.remove({ id: `mcwdoors:${wood}_japanese2_door` })
  //   event.shaped(`3x mcwdoors:${wood}_japanese2_door`, [
  //     'BB',
  //     'BB',
  //     'AA'
  //   ], {
  //     A: `minecraft:${wood}_trapdoor`,
  //     B: 'minecraft:paper'
  //   }).id(`kubejs:mcwdoors/${wood}_japanese2_door`)
  // })

  // --- Same-result duplicates ---
  // Vanilla Backport's pumpkin pie accepts every egg colour; vanilla's only white.
  event.remove({ id: 'minecraft:pumpkin_pie' })
  // Farmer's Delight's cake accepts milk buckets AND milk bottles plus every egg
  // colour, so it covers both the vanilla and the Vanilla Backport cake.
  event.remove({ id: 'minecraft:cake' })
  event.remove({ id: 'vanillabackport:cake' })
  // (No Man's Land's mushroom stew is off in nomansland-common.toml: Vanilla
  //  Backport's stew takes any 2 mushrooms, including the field mushroom.)
  event.remove({ id: 'minecraft:mushroom_stew' })   // brown + red only; covered by the above
})
