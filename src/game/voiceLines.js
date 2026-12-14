// Red Riding Hood — Pitch-Black Grimm Fairy-Tale / Blood / Duke 3D One-Liners!
// Shared by the runtime VoiceEngine (src/engine/voices.js) and the ElevenLabs
// voice baker script (scripts/generate_voices.mjs).

export const VOICE_LINES = [
  // LEVEL START
  { id: 'start_muffins', cat: 'level_start', prio: 2, text: "I came to deliver muffins and kick wolf ass... and I'm all out of muffins." },
  { id: 'start_grimm', cat: 'level_start', prio: 2, text: "The Brothers Grimm toned this part way down for the kids." },
  { id: 'start_shovel', cat: 'level_start', prio: 2, text: "I brought a picnic basket and a shovel. Guess which one's for the wolves." },
  { id: 'start_wellness', cat: 'level_start', prio: 2, text: "Nothing says 'wellness check on Grandma' like twelve-gauge silver buckshot." },
  { id: 'start_furcoat', cat: 'level_start', prio: 2, text: "Grandma's gonna love the screaming-free fur coat I'm making." },

  // HEADSHOTS
  { id: 'hs_zipcodes', cat: 'headshot', prio: 1, text: "Relax, he's just sleeping... across four different zip codes." },
  { id: 'hs_face', cat: 'headshot', prio: 1, text: "Once upon a time, you still had a face." },
  { id: 'hs_moral', cat: 'headshot', prio: 1, text: "Every fairy tale has a moral. Mine is: aim for the head." },
  { id: 'hs_vet', cat: 'headshot', prio: 1, text: "Somebody call the vet! Actually, cancel that—call a mop." },
  { id: 'hs_delivery', cat: 'headshot', prio: 1, text: "Silver lobotomy. Five-star delivery." },

  // OVERKILL / GIBS
  { id: 'ok_pieces', cat: 'overkill', prio: 2, text: "Rest in peace? Best I can do is pieces." },
  { id: 'ok_peta', cat: 'overkill', prio: 2, text: "Relax, animal control doesn't have jurisdiction past the treeline." },
  { id: 'ok_spleen', cat: 'overkill', prio: 2, text: "Whoops—dropped your spleen, buddy." },
  { id: 'ok_huff', cat: 'overkill', prio: 2, text: "Huff and puff THAT without lungs, pal!" },
  { id: 'ok_spoiler', cat: 'overkill', prio: 2, text: "Spoiler alert: the wolf doesn't make it to chapter two." },

  // HATCHET PROJECTILE PARRY
  { id: 'parry_return', cat: 'parry', prio: 3, text: "Return to sender, you crispy freak!" },
  { id: 'parry_fetch', cat: 'parry', prio: 3, text: "Play fetch with your own funeral!" },
  { id: 'parry_hood', cat: 'parry', prio: 3, text: "Wrong hood, wrong fairy tale!" },

  // MID-AIR POUNCE COUNTER-SHOT
  { id: 'cnt_sit', cat: 'counter', prio: 2, text: "Sit. Stay. Decompose." },
  { id: 'cnt_baddog', cat: 'counter', prio: 2, text: "Bad dog! No bleeding on the velvet!" },
  { id: 'cnt_pull', cat: 'counter', prio: 2, text: "Pull! Always wanted to try skeet-shooting wolves." },

  // KILLSTREAK COMBOS
  { id: 'stk_therapist', cat: 'streak', prio: 2, text: "My therapist said I need healthier outlets. Does buckshot count?" },
  { id: 'stk_accident', cat: 'streak', prio: 2, text: "You think this cloak started out red? Cute." },
  { id: 'stk_hail', cat: 'streak', prio: 2, text: "Hail to the hood, baby! Next corpse in line!" },
  { id: 'stk_bouquet', cat: 'streak', prio: 2, text: "Grandma's getting a lovely pelt-and-guts bouquet tonight." },

  // MONSTER INFIGHTING (watching monsters kill each other!)
  { id: 'inf_domestic', cat: 'monster_infight', prio: 2, text: "Ooh, a domestic dispute. Don't mind me, I'll shoot the winner." },
  { id: 'inf_free', cat: 'monster_infight', prio: 2, text: "Careful boys, you're doing my murder for free." },
  { id: 'inf_friendly', cat: 'monster_infight', prio: 2, text: "Nothing warms my cold little heart like friendly fire." },

  // DOOR AMBUSH (opening a blind closed door onto monsters!)
  { id: 'amb_knock', cat: 'door_ambush', prio: 2, text: "Knock knock. Surprise—it's trauma!" },
  { id: 'amb_family', cat: 'door_ambush', prio: 2, text: "Oh good, the whole cursed family's home. Saves me a trip." },
  { id: 'amb_privacy', cat: 'door_ambush', prio: 2, text: "Whoa! Ever heard of knocking before trying to eat somebody?!" },

  // CORPSE CHOP / DOUBLE-TAP (chopping a dead corpse!)
  { id: 'crp_pulse', cat: 'corpse_kick', prio: 1, text: "Just checking for a pulse. Nope, still hilariously dead." },
  { id: 'crp_grimm', cat: 'corpse_kick', prio: 1, text: "Double tap. The Brothers Grimm insist." },
  { id: 'crp_boots', cat: 'corpse_kick', prio: 1, text: "Note to self: chopping corpses ruins the leather boots." },

  // WEAPON PICKUPS
  { id: 'wpn_shotgun', cat: 'weapon_shotgun', prio: 3, text: "Now THIS is a picnic basket. Two barrels, zero survivors." },
  { id: 'wpn_crossbow', cat: 'weapon_crossbow', prio: 3, text: "Silver crossbow... for when you want to pin a wolf to the drywall." },
  { id: 'wpn_lantern', cat: 'weapon_lantern', prio: 3, text: "Sunfire Lantern! I was gonna bake cookies, but I prefer smoking meats." },

  // MEDKIT / PICNIC BASKET HEAL
  { id: 'heal_basket', cat: 'medkit_heal', prio: 1, text: "Mmm, lukewarm picnic basket dusted with wolf blood. Five stars." },
  { id: 'heal_apple', cat: 'medkit_heal', prio: 1, text: "An apple a day keeps the coroner away." },
  { id: 'heal_copper', cat: 'medkit_heal', prio: 1, text: "Tastes like copper, cinnamon, and questionable life choices." },

  // OUT OF AMMO AUTO-SWITCH
  { id: 'dry_hatchet', cat: 'empty_ammo', prio: 2, text: "Click?! Great, guess we're doing arts and crafts with the hatchet." },
  { id: 'dry_blunt', cat: 'empty_ammo', prio: 2, text: "Out of silver! Good thing blunt-force trauma is free." },

  // SECRETS
  { id: 'sec_stash', cat: 'secret', prio: 2, text: "Ooh, hidden murder-stash. Grandma, you sly old witch." },
  { id: 'sec_tax', cat: 'secret', prio: 2, text: "A secret dungeon? Explains how Grandma dodged property taxes." },

  // EXPLOSIONS & BARREL BOWLING
  { id: 'exp_kaboom', cat: 'explosion', prio: 1, text: "Kaboom, baby! Smells like wet dog and arson." },
  { id: 'exp_warranty', cat: 'explosion', prio: 1, text: "Pretty sure that voids the cottage fire insurance." },
  { id: 'brl_strike', cat: 'barrel_launch', prio: 2, text: "Heads up, furballs—express cremation!" },
  { id: 'brl_bowl', cat: 'barrel_launch', prio: 2, text: "Go fetch the boom barrel, you overgrown chew-toys!" },

  // PUMPKIN SMASH
  { id: 'pmk_trick', cat: 'pumpkin', prio: 1, text: "Trick or eat lead, you smug little gourd!" },
  { id: 'pmk_pie', cat: 'pumpkin', prio: 1, text: "Nothing personal, I just hate seasonal decor." },

  // BLOOD MOON OVERDRIVE
  { id: 'od_grimm', cat: 'overdrive', prio: 3, text: "Time to go full unedited eighteen-twelve Grimm!" },
  { id: 'od_crimson', cat: 'overdrive', prio: 3, text: "No bedtime stories tonight—just body bags!" },

  // BOSS ENCOUNTER
  { id: 'boss_start', cat: 'boss_start', prio: 3, text: "Grandma, you look terrible. Did you stop moisturizing, or are you a giant wolf?" },
  { id: 'boss_phase2', cat: 'boss_phase2', prio: 3, text: "Whoa—definitely NOT my grandma! Unless she went off her meds." },
  { id: 'boss_kill', cat: 'boss_kill', prio: 3, text: "Good news Grandma, I found your dentures—they were in his throat. Put the kettle on!" },

  // ARENA WAVES
  { id: 'arena_comeget', cat: 'arena_wave', prio: 2, text: "Come get some, you rabid throw-rugs!" },
  { id: 'arena_warmup', cat: 'arena_wave', prio: 2, text: "More wolves? Great, I still have room in the mass grave." },

  // LOW HP / HURT
  { id: 'hurt_dryclean', cat: 'low_hp', prio: 2, text: "Hey! Watch the cloak—getting my own blood out is a nightmare!" },
  { id: 'hurt_organs', cat: 'low_hp', prio: 2, text: "Rude! I was using those organs!" },

  // TAUNT KEY [T]
  { id: 'taunt_come', cat: 'taunt', prio: 2, text: "Come get some! I promise to make it closed-casket!" },
  { id: 'taunt_whosbad', cat: 'taunt', prio: 2, text: "Who's a bad wolf? Come sign my organ-donor card!" },
  { id: 'taunt_hood', cat: 'taunt', prio: 2, text: "Hail to the hood, baby! Next fur coat steps right up!" },
  { id: 'taunt_basket', cat: 'taunt', prio: 2, text: "Got a picnic basket full of buckshot and repressed rage!" },
];
