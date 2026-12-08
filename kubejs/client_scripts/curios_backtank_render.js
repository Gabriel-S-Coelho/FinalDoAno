// =====================================================================
// Show Create backtanks / jetpacks worn in the Curios "back" slot
//
// Create only draws a backtank (Create Jetpack's jetpacks are backtanks too)
// when it is in the chestplate slot. "Create: Jetpack Curios" lets them go in
// the Curios back slot, but adds no renderer, so there they were invisible.
//
// This gives every backtank item a Curios renderer that reuses Create's own
// backtank model (BacktankArmorLayer): while the curio is drawn, the item is
// put in the chest armor slot for a moment, Create draws it, and the slot is
// put back. Client-side only; nothing in the real inventory changes.
// Curios' own "hide this slot" toggle still works.
// =====================================================================

// (in a function: Rhino throws "redeclaration of var" for const inside a top-level if block)
const setupCuriosBacktankRender = () => {
  const CuriosRendererRegistry = Java.loadClass('top.theillusivec4.curios.api.client.CuriosRendererRegistry')
  const ICurioRenderer = Java.loadClass('top.theillusivec4.curios.api.client.ICurioRenderer')
  const BacktankArmorLayer = Java.loadClass('com.simibubi.create.content.equipment.armor.BacktankArmorLayer')
  const BacktankItem = Java.loadClass('com.simibubi.create.content.equipment.armor.BacktankItem')
  const Player = Java.loadClass('net.minecraft.world.entity.player.Player')
  const EquipmentSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  const BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
  const WeakHashMap = Java.loadClass('java.util.WeakHashMap')
  const AddLayers = Java.loadClass('net.neoforged.neoforge.client.event.EntityRenderersEvent$AddLayers')

  const CHEST = EquipmentSlot.CHEST.getIndex()
  const layers = new WeakHashMap()   // one Create backtank layer per player renderer

  // Java.cast turns the function into a real ICurioRenderer (a plain JS
  // function returned from a Supplier would not be one).
  const renderer = Java.cast(ICurioRenderer, function (stack, slotContext, poseStack, parent, buffers, light,
      limbSwing, limbSwingAmount, partialTick, ageInTicks, netHeadYaw, headPitch) {
    const entity = slotContext.entity()
    if (!(entity instanceof Player)) return

    const armor = entity.getInventory().armor
    const shown = armor.get(CHEST)   // what the chest slot shows right now (Cosmetic Armor may have swapped it)
    if (shown.getItem() instanceof BacktankItem) return   // Create already draws that one

    let layer = layers.get(parent)
    if (layer == null) {
      layer = new BacktankArmorLayer(parent)
      layers.put(parent, layer)
    }

    armor.set(CHEST, stack)
    try {
      layer.render(poseStack, buffers, light, entity, limbSwing, limbSwingAmount,
        partialTick, ageInTicks, netHeadYaw, headPitch)
    } finally {
      armor.set(CHEST, shown)
    }
  })

  // Client scripts load before items exist, so register when the entity
  // render layers are (re)built: at startup and on every resource reload.
  // Curios loads its renderers in this same event; load() again so ours are
  // picked up whichever handler runs first.
  NativeEvents.onEvent(AddLayers, event => {
    let count = 0
    BuiltInRegistries.ITEM.forEach(item => {
      if (item instanceof BacktankItem) {
        CuriosRendererRegistry.register(item, () => renderer)
        count++
      }
    })
    CuriosRendererRegistry.load()
    console.info(`Curios back-slot renderer registered for ${count} backtank/jetpack items`)
  })
}

if (Platform.isLoaded('curios') && Platform.isLoaded('create')) {
  setupCuriosBacktankRender()
}
