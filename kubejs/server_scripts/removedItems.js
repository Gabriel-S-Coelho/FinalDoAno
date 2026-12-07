// Items taken out of survival: no recipes, no tags (so they can't stand in for anything).
const REMOVED_ITEMS = [
    'spelunkers_charm:candle_helmet', 
    'spelunkers_charm:mining_helmet',
    'spelunkers_charm:small_lift',
    'spelunkers_charm:medium_lift',
    'spelunkers_charm:large_lift',
    'spelunkers_charm:wooden_lift_track',
    'spelunkers_charm:powered_lift_track',
    'spelunkers_charm:blaster',
    'nomansland:sconce_torch',     
    'nomansland:sconce_soul_torch',    
    'minecraft:copper_nugget',         
    'ars_nouveau:void_jar',
]

ServerEvents.recipes(event => {
    REMOVED_ITEMS.forEach(item => event.remove({ output: item }))
})

ServerEvents.tags('item', event => {
    REMOVED_ITEMS.forEach(item => event.removeAllTagsFrom(item))
})