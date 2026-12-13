export default {
  // "Not guaranteed" under a tool's title: what in that tool is a guess, and why.
  // Tools that only show the game's own lists (items, stats, recipes, quests, codes, event times, museum boosts) have none.
  kinds: {
    game: ["From the game", "Values the game shows, or the game's own code shared by the developer."],
    measured: ["Measured", "Measured in test logs. The Test Log has every test."],
    fitted: ["Estimate", "A curve fitted to test logs, not the game's own formula."],
    community: ["Community test", "From tests other players shared. Not repeated in our own logs yet."],
    unverified: ["Guess", "Nothing confirms this yet."],
    left: ["Not counted", "Things this tool leaves out."]
  },
  tools: {
    bestbuild: [
      ["fitted", "How luck turns zone weights into minerals is fitted on test logs, not the game's own formula. It matches most minerals closely; the rarest can be off."],
      ["fitted", "Dig and shake times, mineral weights and money per pan come from models fitted on test logs."],
      ["unverified", "Which modifier you get: the December update made Modifier Boost count for much more and luck for much less. The numbers are a rough guess until new logs are fitted."]
    ],
    moneymaker: [
      ["fitted", "How luck turns zone weights into minerals is fitted on test logs, not the game's own formula."],
      ["fitted", "Average weight comes from a model fitted on test logs."],
      ["unverified", "Average modifier value: the December update made Modifier Boost count for much more and luck for much less. The numbers are a rough guess until new logs are fitted."]
    ],
    rpm: [
      ["fitted", "Dig and shake times are fitted on test logs."],
      ["fitted", "The pan formula is the game's, but the random part in it (LuckyRandom) is fitted on test logs."]
    ],
    locations: [
      ["measured", "Zone weight factors are measured from each zone's lightest mineral in test logs. Haunted Creek is from only 580 minerals, so its factor is the likeliest step. Zones with no logs yet (the Tomb Veins, The Void, North Pole, Seashell Beach) count as ×1."]
    ],
    mododds: [
      ["fitted", "The chance of any modifier at your Modifier Boost is a curve through measured points, not the game's own formula. Some sessions come out higher than it says, for a reason that isn't known yet."],
      ["unverified", "Which modifier you get: the December update made Modifier Boost count for much more and luck for much less. The numbers are a rough guess until new logs are fitted."],
      ["community", "Surge and the Solar Magnifier come from other players' tests."],
      ["left", "Enchants, events and weather aren't counted."]
    ],
    minmuts: [
      ["measured", "Each modifier's chance was measured in test logs before the December update, which made Modifier Boost count for much more. Your own chance depends on your Modifier Boost: Modifier odds works it out."]
    ],
    farmroute: [
      ["fitted", "How luck turns zone weights into minerals is fitted on test logs, not the game's own formula."],
      ["unverified", "Modifier odds: the December update made Modifier Boost count for much more and luck for much less. The numbers are a rough guess until new logs are fitted."],
      ["left", "Enchants, events, weather and item weight aren't counted, so your grind can go faster or slower. About 1 in 3 runs take longer than the expected pans."]
    ],
    odds: [
      ["fitted", "Each mineral's base chance comes straight from the game's zone weights; how luck turns those into rolls is fitted on test logs. It matches most minerals closely; the rarest can be off."],
      ["measured", "That a luck cap counts as about 0.56 × its number is measured in test logs."],
      ["unverified", "The December update changed how luck is rolled at very high luck to cut lag. The odds should be the same, but above about 100,000 luck that hasn't been re-checked yet."],
      ["left", "Shovel enchants that change drops (like Mythical), events other than the luck ones you can pick, and weather aren't counted."]
    ],
    bestcap: [
      ["fitted", "The suggested caps come from the fitted luck model, not the game's own formula. Treat them as a strong hint rather than a sure thing."],
      ["measured", "That a luck cap counts as about 0.56 × its number is measured in test logs."]
    ],
    weightrange: [
      ["measured", "The lightest roll (0.75 × base weight) and the zone factors are measured in test logs."],
      ["measured", "The heaviest roll counted is 15.5 × base weight, the top seen in test logs. Now and then a mineral comes out 1.1× heavier, up to about 17, which isn't counted. The game's real limits could be a bit wider."],
      ["fitted", "How often each weight shows up comes from a model fitted on test logs, least sure at very low or very high capacity."],
      ["measured", "Volcanic Eruptions are ×1.5 in every logged eruption."]
    ],
    sizefinder: [
      ["measured", "The minimum assumes the heaviest roll is 15.5 × base weight, the top seen in test logs. It isn't confirmed."],
      ["fitted", "The chances come from a model fitted on test logs, least sure at very low or very high capacity."]
    ],
    pansize: [
      ["fitted", "The pan formula is the game's, but the random part in it (LuckyRandom) is fitted on test logs, so the average is an estimate. The fewest and most per pan are the formula's limits."]
    ],
    buildcmp: [
      ["fitted", "Builds are compared with the fitted luck model, not the game's own formula. Modifiers, enchants, events and weather aren't counted, so use it to see which build wins rather than exactly by how much."]
    ],
    dredge: [
      ["fitted", "Drop chances come from the game's zone weights, with the fitted luck model. Modifiers, Size Boost, enchants, events and weather aren't counted."],
      ["unverified", "Relic rewards: the update only says every 5 quests below 100, every 4 below 250 and every 3 after. Where exactly the gap changes isn't known, so the count near quest 100 and 250 can be off by one."]
    ],
    dredgebuilds: [
      ["fitted", "Drop chances come from the game's zone weights with the fitted luck model, and pan time from the fitted pan-speed model. Walking and selling aren't counted."],
      ["unverified", "Seeker's Mark is counted as 10% more of the requested mineral and Excavating as 0.75 extra Common to Rare ores per find, from their descriptions. Crit chances add up: 20% for each Critical rune, 60% for Overdrive."]
    ],
    areabuilds: [
      ["fitted", "The builds come from the Build advisor's search, with the fitted luck, minerals per pan and pan speed models. It's the best build found, not every combination."],
      ["unverified", "2 seconds of walking per pan is a guess. Which blueprints you can get by each area isn't known, so pieces that need one are marked."]
    ],
    itembuild: [
      ["fitted", "Minerals per minute come from the minerals per pan and pan speed models. All gear is counted at 6★ and 100% quality; at 95% it's about 3% slower."],
      ["unverified", "Excavating is counted as 0.75 extra Common to Rare ores per find, from its description. Auto-pan without Mastered is counted as digs filling a third less, which is a guess on the safe side. Crit chances add up: 60% for Overdrive and 20% for each Critical rune, so all three make 100%."]
    ],
    craftquality: [
      ["fitted", "Whether a weight is in reach at your Size Boost comes from the fitted weight model."],
      ["game", "6★ quality: the update says it's the average of the two items, and that 50% and 70% give about 60 to 65%, so it can come out a few % higher than the average shown."]
    ],
    reforge: [
      ["unverified", "How fast the reforge floor rises: the game doesn't say. The rise per reforge is your guess (1% to start with). It's counted for each stat, like Crafting Mastery, which isn't confirmed either."]
    ],
    mutations: [
      ["community", "The odds are the ones the game shows. Other players' tests say the real odds lean better with many ores."]
    ],
    calc: [
      ["unverified", "Sun Blessing below full charge: the game only gives the full-charge numbers. Luck and speed are counted in step with the charge; capacity starts at 50% charge, as the update says."]
    ]
  }
};
