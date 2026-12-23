# Owner requirements (acceptance criteria)

The owner's decisions, close to their own words. Each line is checked by a test (file in brackets).
Never replace one of these with a different idea; ask first.

## Room screen
- The picture is as large as possible; no black bands (room-layout.spec.js).
- Bar position: compute the picture size with a LEFT side bar and with a bar below (no cropping); the larger
  picture wins. With the slim side bar this gives the left side bar on 16:9 (incl. fullscreen) and wider,
  the bottom bar on taller windows like 16:10 or 4:3 (layout.test.js, room-layout.spec.js).
- In the side bar only the item list scrolls; header, helper and inventory stay (room-layout.spec.js).
- No text in the bar is cut off; no scrollbars anywhere (text-fit.spec.js, room-layout.spec.js).
- Settings icon is a gear (Lucide icon set), never a sun.
- Helper says which item it points at ("Pip sucht: …") (room-play.spec.js).
- Selecting an inventory item shows where it belongs (glowing spot) or that it belongs to another room (room-play.spec.js).
- Music is quiet background music, pauses during spoken lines and when the tab is hidden.
- Never black bands, on any screen: space the picture cannot cover shows a blurred extension of it
  (room and map: room-layout.spec.js).
- That extension is an ambient light, the same on the room screen, the painted corridors, the mission map,
  the mini-games and the epilogue: the picture's edge colours, blurred, glow into the mission's background
  colour and breathe very slightly (still with reduced motion). Map and epilogue take their colours from the
  cover, a mini-game from its room. Blur 70 % and dimming 65 % of the
  reviewed mockup (owner choice 2026-12-22, ambient-light.spec.js, p1-ambient-light.spec.js, corridor.spec.js).
- Adventure preview only: a fixed bottom toolbar is provisionally accepted (p1-playtest.spec.js).
- Adventure preview only: a search need not list everything at once, so its size does not limit the choice of
  objects. Six orders are open; each find brings the next one. A target which is not listed yet can be
  found too. Each name sits in the middle of its slip, well clear of the edges (p1-orders.spec.js).
- Adventure preview only: the neighbouring places load ahead, what they need when they open (such as the
  background and a figure). Only neighbours, and only once the current room is fully loaded
  (p1-preload.spec.js). This also holds for places and pictures added later
  (preload.test.js).
- Adventure preview only: a change of place is calm. Through a painted door the new room grows softly out
  of the door while the old picture darkens (0.7 s). Without a door the new picture fades in over the old one
  (0.5 s), never through black. With reduced motion every change is that fade (p1-travel.spec.js).

## Dialogue
- Everyone who speaks uses the same card, always at the bottom centre of the picture: round symbol, name, words.
  A speaker keeps one name, colour and symbol everywhere (speech-card.spec.js, scene-dialogue-look.spec.js).
  Covering items during a dialogue is fine; the normal scene follows (issue #50).
- Lines before and after a search run in the room's own picture, without a separate dimmed screen. The search
  rests until the last line is over (speech-card.spec.js).
- Lines triggered by a click during a search have no controls and never block the search (speech-card.spec.js).
- No dialogue card has buttons (no Next, Listen again or Skip): a click moves on to the next line
  (speech-card.spec.js).
- Adventure preview only: a found or received item has no button either; a click anywhere sends it to the tool case
  (p1-case.spec.js).
- Adventure preview only: whoever speaks is visible, so the card has no round symbol. A figure of the room stays in its
  place and the camera comes close while it speaks. Everyone else (Pip, the ship) joins at the left of the card, and the
  camera widens for them. In the Core the crystal speaks for the ship and rests while others speak.
  The small voice tints the picture. Remarks in a room show the same figures, but the camera stays still.
  No guest touches the card (scene-figures.spec.js, scene-dialogue-look.spec.js).
- Adventure preview only: trying things out is rewarded. Two items which do nothing together get a remark by Pip, and a figure
  that is shown an item answers in its own words, with one plain line for anything it has no answer to. Nothing is used up
  ([lines](ITEM-REACTIONS.md), p1-item-reactions.spec.js).
- In conversations the card sits directly above the numbered replies (scene-dialogue-look.spec.js).

## Menu (mission map)
- Continue, start over (asks first), replay a finished room by clicking its card, restart the current room (menu.spec.js).
- Nothing about restarting is hidden in the settings.

## Saves (adventure)
- Six tiles on one screen. The automatic save is always the first one, five slots belong to the player (saves.spec.js).
- Every save has its actions on its own tile: continue or load, transfer, save over it, delete. Load starts the game at
  once, without a second button (saves.spec.js).
- Saving over an existing save always asks first, also for a save from another device (saves.spec.js).
- A save which arrives from another device never picks a slot by itself. The player always chooses one, so full slots
  are the player's decision (saves.spec.js).

## Site
- English pages with English addresses, German pages with German addresses, including mission slugs (menu.spec.js).
- "/" redirects German browsers to /de/ unless English was chosen (site.spec.js).
- Footer: source code, privacy, legal notice (rightmost); legal pages are external (wi-wissen.de).
- Home page explains the collection to newcomers; returning players see Continue first; each mission once;
  the finds shelf shows only the latest finds, icons inside their tiles (site.spec.js).
- Published adventure: players see no skip arrow. It appears after `?debug` in the address of the play page or after
  typing "debug" there, and lasts until the page is reloaded (published-adventure.spec.js).

## Content
- Rooms of a mission are different places with their own viewpoint, palette and light; items are painted into
  the scene (same style, size and light), names match what the picture shows.
- Each room state of a released mission offers 10–12 items to find; a room that visibly changes and starts a new
  search is a new state. Preview tests may use fewer. Exceptions such as a tutorial or a single targeted find need
  the owner's approval (missions.test.js; no shipped room has a second state yet).
