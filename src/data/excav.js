export default {
  // from the game's excavation settings (game version 1941), shared by the developer. Weights are relative, not percentages.
  // rw: fewest and most rewards, secs: how long it takes, unlock/start: cost in $, geo: the zone its geodes come from
  list: [
    { n: "Volcanic Ruins", site: "A", rw: [4, 8], secs: 36000, unlock: 5e7, start: 1e7, geo: "Volcanic Sands",
      r: [["Solar Token", 0.4], ["Rain Stone", 0.3], ["Solar Magnifier", 0.6], ["Blessed Enchant Book", 0.1], ["Divine Enchant Book", 0.05], ["Geode", 3]] },
    { n: "Magma Temple", site: "B", rw: [4, 10], secs: 57600, unlock: 2e9, start: 5e7, geo: "Magma Furnace",
      r: [["Meteor Fragment", 0.01], ["Infernal Enchant Book", 0.01], ["Cosmic Enchant Book", 0.06], ["Solar Magnifier", 0.5], ["Infernal Idol", 0.2], ["Geode", 3]] },
    { n: "Frozen Fortress", site: "C", rw: [5, 12], secs: 79200, unlock: 1e10, start: 5e8, geo: "Frostbite Waterfall",
      r: [["Prismatic Enchant Book", 0.01], ["Mythic Summon", 0.1], ["Snow Globe", 0.2], ["Midas Enchant Book", 0.4], ["Cosmic Resonator", 0.3], ["Warp Device", 1.5], ["Geode", 1.5]] },
    { n: "Lost City", site: "D", rw: [5, 12], secs: 100800, unlock: 1e11, start: 1e9, geo: "Overgrown Grotto",
      r: [["Perfect Reforge Token", 0.001], ["Meteor Fragment", 0.007], ["Mythic Summon", 0.1], ["Spirit Orb", 0.1], ["Rain Stone", 0.4], ["Solar Token", 0.5], ["Warp Device", 2], ["Geode", 1]] },
    { n: "Mysterious Meteor", site: "E", rw: [5, 12], secs: 122400, unlock: 1e12, start: 1e10, geo: "Fungal Marsh",
      r: [["Perfect Reforge Token", 0.001], ["Void Shard", 0.005], ["Mythic Summon", 0.1], ["Sealed Fog", 0.12], ["Concentrated Chaos", 0.12], ["Luck Booster", 0.3], ["Cosmic Resonator", 0.5], ["Warp Device", 1], ["Geode", 2]] },
    // its own settings also call it "Mysterious Meteor"
    { n: "Alien Wreckage", site: "F", rw: [5, 12], secs: 144000, unlock: 1e13, start: 1e12, geo: "Meteor Falls",
      r: [["Perfect Reforge Token", 0.001], ["Meteor Fragment", 0.007], ["Diamond Catalyst", 0.01], ["Mythic Summon", 0.2], ["Luck Booster", 0.35], ["Solar Magnifier", 0.5], ["Starcaller", 0.05], ["Warp Device", 1.4], ["Geode", 1.5]] },
    { n: "Buried Temple", site: "G", rw: [6, 14], secs: 165600, unlock: 1e14, start: 1e13, geo: "Lifespring Oasis",
      r: [["Perfect Reforge Token", 0.001], ["Diamond Catalyst", 0.012], ["Sun Seal", 0.04], ["Starcaller", 0.06], ["Mythic Summon", 0.2], ["Sand Spirit", 0.3], ["Midas Enchant Book", 0.3], ["Luck Booster", 0.4], ["Solar Magnifier", 0.5], ["Solar Token", 0.5], ["Scarab Fragment", 1], ["Warp Device", 1.2], ["Geode", 1.5]] },
  ],
  // the EXP requirements listed with them, in order
  exp: [100, 150, 250, 400, 600, 850, 1150, 1500, 1900, 2500, 3100, 3800, 4600, 5500],
};
