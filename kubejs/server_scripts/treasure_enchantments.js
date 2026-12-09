// Every enchantment must be FOUND before it can be applied at the enchanting table.
//
// Ascendant Arcana keeps enchantments in #minecraft:treasure locked at its enchanting table
// until a book with that enchantment sits in a Chiseled Bookshelf near the table
// (range: bookshelf_detection_width / _height in config/ascendant_arcana/server.json5).
// The book is not used up: once shelved, the enchantment stays unlocked at that table.
//
// The regex matches every registered enchantment ID, so enchantments from mods added
// later are covered without editing this file.
ServerEvents.tags('enchantment', event => {
  event.add('minecraft:treasure', /.*/)
})
