// =====================================================================
// Thinner Nether fog, so Voxy's distant terrain (LODs) can be seen
//
// Vanilla marks the Nether as "foggy": its fog is fully opaque at
// min(render distance, 192) / 2 blocks, so never further than 96 blocks.
// Voxy only draws LODs beyond the normal render distance, so in the
// Nether they were always hidden behind that wall.
//
// This replaces the Nether's terrain fog with one of two settings:
//   - Voxy rendering LODs: fixed start / end distances in blocks
//   - vanilla only: start / end as fractions of the chunk render distance
// Only plain air is changed:
// lava, water, powder snow and the effects in FOG_EFFECTS keep their own
// fog, and other dimensions are untouched. Client-side only.
//
// Runs at HIGHEST priority and cancels the event (NeoForge only applies
// fog changes from a cancelled event). Cancelled events skip later
// listeners, so No Man's Land's fog modifiers don't apply in the Nether.
// =====================================================================

// With Voxy rendering: where the haze begins / becomes opaque, in blocks.
const VOXY_FOG_START_BLOCKS = 1
const VOXY_FOG_END_BLOCKS = 350

// Vanilla only: where the haze begins / becomes opaque, as a fraction of the
// chunk render distance (1.0 = the edge of the loaded chunks).
const VANILLA_FOG_START = 0.25
const VANILLA_FOG_END = 1.0

// Effects that bring their own fog: while the viewer has one, this script steps
// aside so that fog shows. IDs from mods that aren't installed are skipped.
const FOG_EFFECTS = [
  'minecraft:blindness',
  'minecraft:darkness',
  'ars_elemental:mist',
]

const RenderFogEvent = Java.loadClass('net.neoforged.neoforge.client.event.ViewportEvent$RenderFog')
const EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
const FogMode = Java.loadClass('net.minecraft.client.renderer.FogRenderer$FogMode')
const FogType = Java.loadClass('net.minecraft.world.level.material.FogType')
const BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
const LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')

// FOG_EFFECTS as registry holders, looked up on first use (all mods are registered by then).
let fogEffectHolders = null

const resolveFogEffect = id => {
  const holder = BuiltInRegistries.MOB_EFFECT.getHolder(ResourceLocation.parse(id))
  if (holder.isPresent()) return holder.get()
  console.warn('nether_fog.js: effect ' + id + ' not found (mod not installed?), skipping it')
  return null
}

// True if the entity has any effect from FOG_EFFECTS.
const hasFogEffect = entity => {
  if (!(entity instanceof LivingEntity)) return false
  if (fogEffectHolders == null) {
    fogEffectHolders = FOG_EFFECTS.map(resolveFogEffect).filter(holder => holder != null)
  }
  return fogEffectHolders.some(holder => entity.hasEffect(holder))
}

// Voxy's config, checked live so turning Voxy rendering on/off in its settings applies at once.
let VoxyConfig = null
try {
  VoxyConfig = Java.loadClass('me.cortex.voxy.client.config.VoxyConfig')
} catch (e) {
  console.warn('nether_fog.js: Voxy not found, using the vanilla fog settings')
}

const isVoxyRendering = () => {
  if (VoxyConfig == null) return false
  const config = VoxyConfig.CONFIG
  return config != null && config.isRenderingEnabled()
}

// Whether the current level is the Nether, worked out once per level instead of every frame.
let lastLevel = null
let inNether = false

// Set to true after the first error, so a broken script can never crash the game:
// this listener runs every frame, and an uncaught error in it is a client crash.
let disabled = false

// The fog logic lives in its own function: Rhino throws "redeclaration of var" on the
// second call when a const is declared inside a block (here, the try block below).
const applyNetherFog = event => {
  if (event.getMode() != FogMode.FOG_TERRAIN) return
  if (event.getType() != FogType.NONE) return

  const level = Client.level
  if (level == null) return
  if (level !== lastLevel) {
    lastLevel = level
    // KubeJS's getDimension(): its "dimension" property hides vanilla's dimension() method.
    inNether = String(level.getDimension()) == 'minecraft:the_nether'
  }
  if (!inNether) return

  if (hasFogEffect(event.getCamera().getEntity())) return

  // getRenderDistance() is the chunk render distance converted to blocks.
  // (No const inside the if/else blocks: Rhino's "redeclaration of var" bug.)
  const voxy = isVoxyRendering()
  const renderDistance = event.getRenderer().getRenderDistance()
  event.setNearPlaneDistance(voxy ? VOXY_FOG_START_BLOCKS : renderDistance * VANILLA_FOG_START)
  event.setFarPlaneDistance(voxy ? VOXY_FOG_END_BLOCKS : renderDistance * VANILLA_FOG_END)
  event.setCanceled(true)
}

NativeEvents.onEvent(EventPriority.HIGHEST, RenderFogEvent, event => {
  if (disabled) return
  try {
    applyNetherFog(event)
  } catch (e) {
    disabled = true
    console.error('nether_fog.js disabled after an error, vanilla Nether fog is back: ' + e)
  }
})
