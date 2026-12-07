# 7. Story and Campaign

## The core of the story

- **The squad's belief:** an experiment broke reality on the planet.
- **The truth:** the experiment **woke the planet up.** The planet is alive, and it attacks **because the company is extracting it.** Every ore the player mines is a wound.
- **The pressure:** the player is caught between **the company above,** demanding ore, and **the planet below,** fighting back.

## How the story is told: fragments

No one source tells the whole truth. The player pieces it together from:

- **Logs and records** found during missions.
- **Clone memories:** reprinted clones remember their past deaths, including what they saw just before dying.
- **Originals on the ship:** they talk to the player, disagree with their own clones, and react when their clones die.
- **The Codex:** enemies, fragments, and the **"Planet's Memory"** page.
- **Choices:** many branches are exclusive, so **one playthrough can't reveal everything.**

## Illustrated story scenes

Between missions the story is shown as **comic pages**: a pixel-art picture with a caption in a character's own voice (VEDA, Vale, Asha, Leo, Meera, Echo and others). Tap through it, or skip. The pictures are drawn in code from the game's own art, plus pixel figures of the original crew and new set pieces: the *Dhruva*, the planet from orbit, the Sagara wreck, the lab, the core, the Heart and the eye. Data lives in `src/game/data/story.js`; drawing in `src/render/storyArt.js`.

- **Act openings** are told as story pages (replacing the old text intros).
- **Key moments** after their mission, when the outcome fits:
  - Act 1: finding the Sagara wreck, the Sagara's last year (if survivors were saved), Leo Brandt (if he came home).
  - Act 2: the Fallen Base, Meera or the gene vault.
  - Act 3: the experiment (a flashback to the day it woke the planet), Subject Seven or the company's men.
  - Act 4: Echo, the Hollowed copies of the crew.
- **Act endings** play before the act-end screen. The scene matches the boss's fate (fallen or still standing). The finale shows the ending you reached: Silence, The Dead World, The Accord, Becoming, The Long Way Home or Unfinished.
- **"Below":** most act endings have a panel from the planet's side, in italics, so its view of the story grows alongside yours.
- **Commander's log:** a one-panel scene with one line, after about one mission in three that has no scene of its own.
- **Saved as it plays:** a reload resumes the scene. Every scene seen can be watched again from **Records → Story**.

## Acts

### Act 1: Crystal Flats — *"A routine mining job"*
- **What happens:** the ship lands to mine Māyā ore. The player learns the fog, shifts and the AFG.
- **Discovery:** wreckage from an **earlier expedition.** You were not the first.
- **People:** survivors and remains from the wreck (Ilsa Varga, Chidi Okonkwo, Tomas Novak, Diego Alvarez). The first Hollowed: Leo Brandt.
- **Planet hint:** enemy behaviour starts changing.

### Act 2: The Overgrowth — *"The planet is alive"*
- **What happens:** the earlier expedition's **Fallen Base.** Many Hollowed.
- **Major choice:** save **Dr. Meera Iyer** (unlocks the Warden class) **or** the **gene vault** (two soldier templates, Ravi Kapoor and Mei Lin, and half-price reprints for the rest of the campaign). It is a bridge choice before mission 9: each option is its own mission and the other is lost.
- **Planet hint:** mutations now counter the player's own tactics, two at a time.

| # | Mission | Type | Outcomes lead to |
|---|---|---|---|
| 1 | Into the Green | Relocate | Teaches vines and Vine Trappers |
| 2 | Spore Season | Harvest 3 | Teaches Spore Bloomers and spore pods |
| 3 | Yuna's Signal | Rescue | Yuna Park joins if rescued |
| 4 | The Fallen Base | Defend | Everyone saved: Marta and Sofia join → 5a · survivors lost → 5b · base lost → 5b, and mission 8 becomes "Reclaim the Base". Mining the reactor veins brings extra Thornwolves into mission 5 |
| 5a / 5b | The Seed Vault / Burn the Roots | Harvest 3 / Purge | Both lead to the route choice |
| 6a / 6b | Wren's Hideout / The Scrapyard | Rescue / Harvest 3 | Choose one: Wren and the Overdrive Treads, **or** Nell Okafor (the first Harvester, mid-mission refuel) |
| 7 | Amara's Garden | Defend | Amara Diallo joins if rescued. A high Planet Wound brings extra enemies |
| 8a / 8b | Hollow Tide / Reclaim the Base | Survive / Purge | 8b only if the base fell: put down Hollowed Marta and mine her remains to recover her |
| 9a / 9b | Meera's Lab / The Gene Vault | Rescue / Defend | The big choice |
| 10 | The Hungry Canopy | Boss | Act 2 ending |

### Act 3: The Fractured Lab — *"What really happened"*
- **The twist:** the experiment tried to harness the planet's power to reshape reality and **woke it.** The Overseer AI was trying to contain it.
- **Major choice:** keep the lab's research (unlocks the **Riftwalker** Subject Seven and the Field Amplifier; the company is displeased) **or** side with the company's agents (unlocks the **Infiltrators** Kade and Rosa; +4 ore, standing much improved).
- **Moral choice:** whether to clone **Arjun Mehta,** the experiment's lead scientist (a crew conversation, research path only).
- **The ore dilemma pays off:** with a low Planet Wound (under 14), mission 3 is Baba Hamid, the planet-friendly Harvester; otherwise it is Gregor Stahl, the Consortium's foreman.

| # | Mission | Type | Notes |
|---|---|---|---|
| 1 | Through the Gate | Relocate | Teaches conveyors, blast doors and drones |
| 2 | Ghosts in the Wire | Defend | Teaches Glitches |
| 3a / 3b | The Prospector / The Foreman | Rescue / Defend | Chosen by the Planet Wound: Baba or Gregor |
| 4 | Echo Chamber | Purge | Teaches Echoes. Failing spreads them into mission 5 |
| 5 | Cold Storage | Rescue | Dr. Hale; Dr. Kenji Mori's remains can be recovered |
| 6 | The Unseen | Rescue | Teaches Phase Lurkers; Ibrahim Haddad |
| 7a / 7b | Meera's Assistant / Lena's Notes | Rescue / Purge | Kofi if Meera was saved, otherwise Hollowed Lena Hoffman |
| 8 | The Experiment | Defend | The twist. A cracked core adds a Firewall Node to the boss |
| 9a / 9b | Keep the Research / The Company's Men | Defend / Rescue | The big choice |
| 10 | The Overseer | Boss | Act 3 ending |

## Crew conversations (Act 3)

| Conversation | Appears | Choices |
|---|---|---|
| VEDA hears a voice | After mission 2 of the act | Let VEDA talk to the Overseer (a fragment) · or cut the link |
| The surgeon's confession (Hale) | Once Hale is aboard | Tell the clones what they are · or bury it |
| Arjun Mehta's template | Research path | Clone him (Riftwalker Arjun) · or let him stay dead |
| Seal the lab (Vale) | After mission 4 of the act | Agree: standing improves · or refuse: a warning step |
| It is learning us (Leo) | After mission 6 of the act | Teach it: Planet Wound −1 · or end it first |

### Act 4: The Epicentre — *"Destroy the source"*
- **What happens:** the player fights to the **Heart of Māyā,** believing it is the source.
- **The turn:** defeating it changes nothing. The Heart was the planet's focus point, not its mind.
- **Choice:** the Consortium's mother lode (+ore, Planet Wound +2, standing improves) **or** the quiet path across the veins without mining (Planet Wound −2, the company is displeased).

| # | Mission | Type | Notes |
|---|---|---|---|
| 1 | Descent | Relocate | Teaches rifts and Reality Hounds |
| 2 | The Weavers | Purge | Teaches Rift Weavers. Survivors follow you into mission 3 |
| 3 | Hunger | Defend | Teaches Null Maws |
| 4 | Echo in the Deep | Rescue | Echo, a Riftwalker (Decoy, Reality Swap) |
| 5a / 5b | Vale's Order / The Quiet Path | Harvest 5 / Relocate | The ore choice |
| 6 | Old Friends | Purge | Hollowed copies of the starting crew. If they survive, one returns in mission 7 |
| 7 | The Last Seam | Harvest 4 | |
| 8 | The Breach | Survive | A plain of rifts |
| 9 | Heartwall | Relocate | |
| 10 | The Heart of Māyā | Boss | Act 4 ending |

## Crew conversations (Act 4)

| Conversation | Appears | Choices |
|---|---|---|
| The seismic charge (Vale) | After mission 2 of the act | Back the Consortium's planet-killing charge · or refuse |
| Echo's drawings | Once Echo is aboard | Ask if it could learn what we are: Planet Wound −1 · or doubt it |
| Meera's last theory | Meera aboard, after mission 4 | Build the listening field · or say there's no time |
| What the crew wants | After mission 6 of the act | Finish this · or bring everyone home |

These flags shape which endings the finale offers.

### Finale: Māyā
- **The reveal:** every mutation was the planet studying you. It has been fighting the extraction all along.
- **The battle:** against the planet itself, using everything it learned from this player (see the finale in [Enemies](04_enemies.md)).
- **Three missions, no quota:**
  1. **The Ground Wakes** (survive): no creature does the worst damage; every turn the ground forecasts a shift right next to each squad member.
  2. **Everything It Learned** (survive): every mutation in the game is active at once.
  3. **The final choice,** made on the bridge, each its own mission against Māyā's eye:
     - **Silence** (kill Māyā) → *Silence*, or *The Dead World* if the Planet Wound is 20+.
     - **The Accord** (hold the listening stone for 7 turns) → *The Accord*, or *Becoming* (some of the crew choose to stay and join the planet) with a Planet Wound of 12 or less, the lab's research or Echo, and a choice that tried to teach the planet. Only offered with a Planet Wound of 22 or less, Meera aboard, or the listening field built.
     - **Lift Off** (get the AFG to the last pad) → *The Long Way Home*.
     - Failing any of them → *Unfinished*.

## Crew conversations (Act 1)

Six conversations on the Comms deck, each appearing once its condition is met and ending with a choice:

| Conversation | Appears | Choices and effects |
|---|---|---|
| A private offer (Vale) | After mission 2 | Strip a second seam: +3 ore, Planet Wound +1 · or refuse |
| Asha can't sleep | After mission 3 | Tell the clones how often they've died · or spare them |
| Corruption samples (Elena) | After mission 4 | Study them: a story fragment · or destroy them: Planet Wound −1 |
| Leo's plea | Once Leo has been recovered | Promise to mine less: Planet Wound −1 · or put the quota first |
| What the Sagara found | Once Ilsa or Tomas is aboard | Report it to Vale: +2 ore, company standing improves · or keep it secret |
| VEDA's confession | After mission 7 | Stop her reports: the company notices (a warning step) · or let them continue: standing improves |

Every choice sets a flag that the Act 1 ending reads, and that later acts can build on.

## Crew conversations (Act 2)

| Conversation | Appears | Choices and effects |
|---|---|---|
| A road through the green (Vale) | After mission 2 of the act | Burn it: +2 ore, Planet Wound +2, standing improves · or refuse: a warning step |
| Yuna listens | Once Yuna is aboard | Learn her method: Planet Wound −1, a fragment · or dismiss it |
| The base's dead (Sofia) | Once Sofia is aboard | Leave the graves: a fragment · or strip the gear: +3 ore |
| A cure for the fog (Amara) | Once Amara is aboard | Work on the cure: Drifted clones leave the Med Bay a mission sooner · or sell it to the Consortium: +4 ore, standing improves |
| The field is a voice (Meera) | Once Meera is aboard | Learn to talk to it (Act 3: Kofi Mensah) · or make it a weapon |
| Asha says it aloud | After mission 6 of the act | Tell the crew the planet is alive · or keep it quiet |

## Choices and consequences

- **Exclusive choices** in every act.
- **Mission outcomes change later missions:** the "Reclaim the Base" example in [Missions](06_missions_and_modes.md).
- **Templates can be lost,** for example when the company confiscates them, and may be returned later.
- **Big decisions:** meet the company quota or defy it; mine heavily or lightly (the Planet Wound).

## Endings: as many as possible

Endings are **assembled from pieces,** so many combinations are possible from a manageable amount of writing:

1. **Core ending (six versions):** Silence, The Dead World, The Accord, Becoming, The Long Way Home, Unfinished. Decided by the final mission, its result and the Planet Wound. The company's line depends on its standing (warnings and cuts).
2. **Epilogue cards:** Meera or the gene vault, Leo, Marta, VEDA, Arjun Mehta, the Sagara's survivors, Echo, the Consortium's agents, plus the total clone deaths, the planet's learned tricks and the final Planet Wound.

## Cast
| Character | Role |
|---|---|
| **Ship AI** | The player's guide. Neutral, perhaps hiding something |
| **Company liaison** | Pushes for more ore. The voice of the quota |
| **Dr. Meera Iyer** | If saved: the voice of understanding the planet |
| **Starting crew** (Rohan, Asha, Priya, Elena) | Originals aboard. Their clones fight; they live with the consequences |
| **A veteran clone** | Has died the most times and starts to sense the planet |
