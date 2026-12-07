# 8. Economy and Ship

## Ore: the resource that feeds the war

```
Company quota met? ──► Company supplies ore ◄── less ore if you defy them
                              │
          ┌───────────────────┼────────────────────┐
          ▼                   ▼                    ▼
   AFG fuel (turns)    Reprint dead clones     Upgrades
          │
          ▼
      MISSION ── mine ore veins (+ore, Planet Wound rises)
          │      mine fallen deposits (some ore back from dead clones)
          │      Nell Okafor: Refuel (mined ore → fuel)
          ▼
   Deliver the quota to the company ──or── keep the ore
```

### What ore pays for
| Cost | Notes |
|---|---|
| **AFG fuel** | 1 ore per turn *(draft)*. The fuel loaded at mission start is the time limit |
| **Reprinting a clone** | Price depends on the person *(draft: 3–6 ore)* |
| **Clone upgrades** | 3 ore for the first slot, 4 for the second *(draft)*. Lost when the clone dies |
| **AFG upgrades** | 5–15 ore each. Permanent |

### Where ore comes from
- **Company supply:** before each mission. The amount depends on your standing with the company.
- **Mining in missions:** ore veins (+ore, +Planet Wound) and fallen deposits (partial refund, no Wound).

## The Planet Wound

- **How it rises:** with every ore mined from veins. Some choices raise it directly, for example mining a reactor or using a Strip Miner.
- **What a higher Wound brings:**
  - More hostile missions.
  - Different story branches.
  - A more furious finale.
  - It decides which core ending is possible.
- **A low Wound** unlocks the planet path: for example, Farouk "Baba" Hamid's template, and a peaceful ending.

## The company quota

- **What it is:** the company demands an amount of ore each act (12 in Act 1, 16 in Act 2, 18 in Act 3, 20 in Act 4), expected to arrive at a steady pace across that act's 10 missions. The count starts again each act; the company's standing (warnings and cuts) carries over.
- **If you meet it:** better supplies, story branches toward the company path (Gregor Stahl's template), and a higher Planet Wound.
- **If you fall behind, sanctions build up slowly:**
  1. **Grace period:** deliveries are first judged at the end of mission 4 of the campaign (Act 1 only).
  2. **Tolerance:** being up to 2 ore behind the expected pace still counts as on track.
  3. **Warning,** then **final warning:** the first two times you're behind, nothing is cut.
  4. **Fuel cuts:** after that, each mission behind cuts the fuel supplied for missions by 1 more turn, up to a maximum of 3.
  5. **Recovery:** each mission you're back on track removes one step.
- Even a player who never delivers anything is first warned at the end of mission 4 and loses their first turn of fuel only after mission 6.
- Missing the quota badly can also lead to harsher orders, template confiscation and the rebellion path *(story, Act 2 onward)*.

## Difficulty

Picked when a campaign or an Endless run starts. In a campaign it can be changed any time from the ship's menu: it takes effect from the next mission, and the current act's quota is recalculated. Code: `src/game/difficulty.js`.

| | Story | Normal | Hard |
|---|---|---|---|
| Enemy attacks on your side | 1 less damage (never below 1) | as written | as written |
| Reinforcements | as written | as written | every 2nd scripted wave brings one extra enemy |
| Fuel per mission | +2 turns | as written | −1 turn |
| Enemy HP | −1 for enemies with 3+ HP | as written | +1 for every enemy |
| Boss HP (and the HP where each phase breaks) | ×0.75 | as written | ×1.25 |
| Quota per act | ×0.75 | as written | ×1.25 |
| Reprint cost | ×0.5 | as written | ×1.5 |

Fuel alone barely changes a mission, because most missions supply a turn more than the evac turn needs; it matters once Consortium fuel cuts start. Enemy damage and reinforcements are what make the levels feel different (checked with the bot across every mission, see below).

The campaign remembers the easiest setting it was ever played on. The end-of-campaign summary shows it, and the *Iron Will* feat needs Hard throughout.

## Upgrades

### Gene Lab (clone upgrades)
Two slots per clone: a general upgrade (Reinforced Frame, Servo Legs, Fog Filter) or a "Skill II" upgrade for one of its skills. Lost on death; the wreck refunds half. See [Clones](03_clones.md#upgrades).

### AFG Workshop (permanent)
| Upgrade | Effect | Cost | Availability |
|---|---|---|---|
| Hull Plating I / II | +1 AFG max HP each | 5 / 7 | Act 1 (II needs I) |
| Fuel Cells | +1 fuel every mission | 6 | Act 1 |
| Repulsor Coil | Once per mission, the AFG pushes every adjacent enemy away by 1 | 6 | Act 1 |
| Overdrive Treads | The AFG may move 2 tiles a turn | 10 | Story: Wren's prototype (Act 2) |
| Field Amplifier | Field radius 3 instead of 2 | 15 | Story: the lab's research (Act 3) |

Prices are drafts, checked by simulated campaigns and still to be tuned by playtesting.

## The ship (between missions)

There are five rooms, so the whole menu fits a landscape phone without scrolling. A red dot marks a room with something waiting: someone to reprint (Crew), a conversation (Comms), or new mutations or creatures (Records). The left column always shows ore, the Planet Wound and the quota, with a bar showing delivery against what's expected by now. Settings, difficulty, the main menu and resetting sit behind the gear next to the ship's name.

| Room | Purpose |
|---|---|
| **Bridge** | The mission or branch choices, each with its fuel and evac turn. Beside them is a status report. Each line opens the room that deals with it: <ul><li>who's ready to deploy, resting or waiting for a reprint</li><li>quota against what's expected</li><li>the Planet Wound and tricks learned, with VEDA's read on the planet</li><li>crew who want a word</li></ul> |
| **Crew** | Every template: ready first, then in the Med Bay (with missions left), then to reprint, then lost. Shows upgrades, deaths and the latest memory. Reprinting asks before spending ore. The squad of 4 is picked after the briefing |
| **Upgrades** | Two pages. **Clones** (the Gene Lab): pick a clone along the top, then buy upgrades for them; upgrades are lost on death. **AFG**: permanent upgrades such as +HP, field radius 3, 2 tiles per move, a push pulse and fuel |
| **Comms** | Crew conversations with choices, recovered fragments and clone memories |
| **Records** | Five pages: <ul><li>**Codex:** every enemy met, newest first, with how many are still unknown</li><li>**Planet:** the mutations it has learned, newest first</li><li>**Memorial:** every fallen clone: who, in which mission, and how they died or turned Hollowed</li><li>**Story:** every scene seen, to replay</li><li>**Feats:** every feat, earned or not</li></ul>New entries are marked *New* the first time the room is opened |
