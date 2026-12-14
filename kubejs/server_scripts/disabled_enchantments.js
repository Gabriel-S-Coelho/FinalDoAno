// priority: -10
// Runs after treasure_enchantments.js, which adds EVERY enchantment to #minecraft:treasure.
//
// Vanilla enchantments that Ascendant Arcana is meant to replace. Ascendant Arcana's own
// "disabled_enchantments" option deletes them from the registry, but mods that look them up
// directly then crash (Curios crashes on every XP pickup when Mending is missing). So they
// stay registered and this script makes them impossible to get instead:
//   1. out of every enchantment tag that hands enchantments out (table, trades, loot, mob gear)
//   2. Ars Nouveau Enchanting Apparatus recipes for them removed
//   3. stripped from any loot that names them directly (e.g. Better Archeology, Dungeons & Taverns)
// Items that already have them keep them.
const DISABLED_ENCHANTMENTS = [
  'minecraft:protection',
  'minecraft:sharpness',
  'minecraft:efficiency',
  'minecraft:quick_charge',
  'minecraft:power',
  'minecraft:bane_of_arthropods',
  'minecraft:blast_protection',
  'minecraft:projectile_protection',
  'minecraft:fire_protection',
  'minecraft:smite',
  'minecraft:impaling',
  'minecraft:mending',
  'minecraft:unbreaking',
]

// Tags that decide where enchantments can come from. Exclusive-set tags are left alone,
// so the compatibility rules for items that already have them stay intact.
const SOURCE_TAGS = [
  'minecraft:in_enchanting_table',
  'minecraft:non_treasure',
  'minecraft:treasure',
  'minecraft:tradeable',
  'minecraft:double_trade_price',
  'minecraft:on_random_loot',
  'minecraft:on_traded_equipment',
  'minecraft:on_mob_spawn_equipment',
]

ServerEvents.tags('enchantment', event => {
  SOURCE_TAGS.forEach(tag => event.remove(tag, DISABLED_ENCHANTMENTS))
})

// Ars Nouveau recipe IDs look like ars_nouveau:<enchantment>_<level>, e.g. ars_nouveau:mending_1
const ARS_RECIPE_ID = new RegExp(
  '^ars_nouveau:(' + DISABLED_ENCHANTMENTS.map(id => id.split(':')[1]).join('|') + ')_\\d+$'
)

ServerEvents.recipes(event => {
  event.remove({ id: ARS_RECIPE_ID })
})

const DataComponents = Java.loadClass('net.minecraft.core.component.DataComponents')
const MutableEnchantments = Java.loadClass('net.minecraft.world.item.enchantment.ItemEnchantments$Mutable')

// Removes the disabled enchantments from one enchantment component; true if the item had any.
function stripDisabled(stack, componentType) {
  const current = stack.get(componentType)
  if (current == null || current.isEmpty()) return false
  const mutable = new MutableEnchantments(current)
  mutable.removeIf(holder => DISABLED_ENCHANTMENTS.indexOf(String(holder.getRegisteredName())) !== -1)
  stack.set(componentType, mutable.toImmutable())
  return true
}

LootJS.modifiers(event => {
  event.addTableModifier(/.*/).modifyLoot(ItemFilter.ANY, stack => {
    stripDisabled(stack, DataComponents.ENCHANTMENTS)
    const hadStored = stripDisabled(stack, DataComponents.STORED_ENCHANTMENTS)
    // A book left with nothing on it would be a blank "Enchanted Book": give a plain book.
    if (hadStored && stack.id == 'minecraft:enchanted_book'
        && stack.get(DataComponents.STORED_ENCHANTMENTS).isEmpty()) {
      return Item.of('minecraft:book', stack.count)
    }
    return stack
  })
})
