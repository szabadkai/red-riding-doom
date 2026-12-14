// Red Riding Hood — Duke Nukem 3D / Army of Darkness Style One-Liners Catalog!
// Shared by the runtime VoiceEngine (src/engine/voices.js) and the ElevenLabs
// voice baker script (scripts/generate_voices.mjs).

export const VOICE_LINES = [
  // LEVEL START
  { id: 'start_muffins', cat: 'level_start', prio: 2, text: "I came here to deliver muffins and kick wolf ass... and I'm all out of muffins." },
  { id: 'start_furcoat', cat: 'level_start', prio: 2, text: "Grandma's gonna love the new fur coat I'm making." },
  { id: 'start_rug', cat: 'level_start', prio: 2, text: "Big Bad Wolf? More like Big Bad Rug." },
  { id: 'start_paint_red', cat: 'level_start', prio: 2, text: "Time to paint these woods red." },

  // HEADSHOTS
  { id: 'hs_eyes', cat: 'headshot', prio: 1, text: "Right between the furry little eyes." },
  { id: 'hs_delivery', cat: 'headshot', prio: 1, text: "Silver bullet, five-star delivery." },
  { id: 'hs_hair_dog', cat: 'headshot', prio: 1, text: "Boom! Hair of the dog." },
  { id: 'hs_mark', cat: 'headshot', prio: 1, text: "That's gonna leave a mark." },

  // OVERKILL / GIBS
  { id: 'ok_huff', cat: 'overkill', prio: 2, text: "Huff and puff THAT, pal!" },
  { id: 'ok_pieces', cat: 'overkill', prio: 2, text: "Rest in pieces, furball." },
  { id: 'ok_cleanup', cat: 'overkill', prio: 2, text: "Cleanup on aisle forest!" },
  { id: 'ok_bigbadred', cat: 'overkill', prio: 2, text: "Who's afraid of the Big Bad Red?" },

  // HATCHET PROJECTILE PARRY
  { id: 'parry_return', cat: 'parry', prio: 3, text: "Return to sender, sucker!" },
  { id: 'parry_fetch', cat: 'parry', prio: 3, text: "Play fetch with THAT!" },
  { id: 'parry_hood', cat: 'parry', prio: 3, text: "Not in my hood!" },

  // MID-AIR POUNCE COUNTER-SHOT
  { id: 'cnt_sit', cat: 'counter', prio: 2, text: "Sit. Stay. Die." },
  { id: 'cnt_baddog', cat: 'counter', prio: 2, text: "Bad dog! No jumping on the hood!" },
  { id: 'cnt_pull', cat: 'counter', prio: 2, text: "Pull!" },

  // KILLSTREAK COMBOS
  { id: 'stk_hail', cat: 'streak', prio: 2, text: "Hail to the hood, baby!" },
  { id: 'stk_groovy', cat: 'streak', prio: 2, text: "Groovy." },
  { id: 'stk_accident', cat: 'streak', prio: 2, text: "This cloak ain't red by accident!" },
  { id: 'stk_silver', cat: 'streak', prio: 2, text: "Line 'em up, I got silver for all of ya." },

  // WEAPON PICKUPS
  { id: 'wpn_shotgun', cat: 'weapon_shotgun', prio: 3, text: "Now THIS is a picnic basket. Double-barrel style." },
  { id: 'wpn_crossbow', cat: 'weapon_crossbow', prio: 3, text: "Silver crossbow... sharp as my tongue." },
  { id: 'wpn_lantern', cat: 'weapon_lantern', prio: 3, text: "Sunfire Lantern? Let's turn up the heat, wolves!" },

  // SECRETS
  { id: 'sec_stash', cat: 'secret', prio: 2, text: "Ooh, hidden stash. Don't mind if I do." },
  { id: 'sec_grandma', cat: 'secret', prio: 2, text: "Whoa... Grandma had some spicy secrets." },

  // EXPLOSIONS & BARREL BOWLING
  { id: 'exp_kaboom', cat: 'explosion', prio: 1, text: "Kaboom, baby!" },
  { id: 'exp_roasted', cat: 'explosion', prio: 1, text: "Smells like roasted wolf." },
  { id: 'brl_strike', cat: 'barrel_launch', prio: 2, text: "Heads up, furballs—special delivery!" },
  { id: 'brl_bowl', cat: 'barrel_launch', prio: 2, text: "Go fetch the boom barrel!" },

  // PUMPKIN SMASH
  { id: 'pmk_trick', cat: 'pumpkin', prio: 1, text: "Trick or eat lead, gourd!" },
  { id: 'pmk_pie', cat: 'pumpkin', prio: 1, text: "Somebody order pumpkin pie?" },

  // BLOOD MOON OVERDRIVE
  { id: 'od_grimm', cat: 'overdrive', prio: 3, text: "Time to go full Grimm!" },
  { id: 'od_crimson', cat: 'overdrive', prio: 3, text: "Eat crimson, monsters!" },

  // BOSS ENCOUNTER
  { id: 'boss_start', cat: 'boss_start', prio: 3, text: "My, what a big target you have, Grandma." },
  { id: 'boss_phase2', cat: 'boss_phase2', prio: 3, text: "Whoa—definitely NOT my grandma!" },
  { id: 'boss_kill', cat: 'boss_kill', prio: 3, text: "Fairy-tale ending, baby! Put the kettle on, Grandma." },

  // ARENA WAVES
  { id: 'arena_comeget', cat: 'arena_wave', prio: 2, text: "Come get some, you overgrown fleabags!" },
  { id: 'arena_warmup', cat: 'arena_wave', prio: 2, text: "More wolves? Good, I'm just warming up." },

  // LOW HP / HURT
  { id: 'hurt_dryclean', cat: 'low_hp', prio: 2, text: "Hey! Watch the cloak—this is dry-clean only!" },
  { id: 'hurt_pay', cat: 'low_hp', prio: 2, text: "You're gonna pay for ripping my hood!" },

  // TAUNT KEY [T]
  { id: 'taunt_come', cat: 'taunt', prio: 2, text: "Come get some!" },
  { id: 'taunt_whosbad', cat: 'taunt', prio: 2, text: "Who's a bad wolf? Come find out!" },
  { id: 'taunt_hood', cat: 'taunt', prio: 2, text: "Hail to the hood, baby!" },
  { id: 'taunt_basket', cat: 'taunt', prio: 2, text: "Got a basket full of buckshot with your name on it!" },
];
