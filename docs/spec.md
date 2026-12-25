# Spec: ski group app (working name)

**Status:** draft, written 2026-12-14. **Deadline:** 2027-01-25 (mid project).
**Team:** two developers, working through GitHub.
**Other docs:** [architecture.md](architecture.md) covers how it's built, [workflow.md](workflow.md) covers how we work together, and [open-questions.md](open-questions.md) holds what's still undecided and what we're assuming.

## In short

A website for a group of friends skiing together at a resort none of them knows. It helps them find each other on the resort map. Later it also tells them which lifts and slopes lead to a friend, and it runs photo challenges between groups.

It's built with React Native and runs in the browser first. The same code can become a real phone app later (see [architecture.md](architecture.md)).

**Where the idea came from:** a member of our dev group suggested it in a voice note. He wanted it for his own ski trips, for example a first visit to Val Thorens. This spec is our reading of that idea; his recording isn't stored in this repo.

## The problem

At a big resort you don't know:
1. **You lose each other.** The group splits up and nobody knows where anyone is.
2. **Seeing a friend on a map doesn't get you to them.** You need to know which lift goes where and which slope connects to it.
3. **The trip itself could be more fun.** One example is group challenges ("first group to take a photo at sign X before 14:00 gets points").

## Who it's for

- **The skier:** one person in a friend group on a ski trip. They're outdoors, wearing gloves, in the cold, with a phone that's usually locked in a pocket.
- **The group organiser:** the person who creates the trip and invites everyone.
- **The course instructor and classmates:** they see the demo in a classroom, not on a mountain.

## What counts as success

- **For the course (by 2027-01-25):** a working demo in the browser. Two or more real phones log in, join the same trip, and see each other move on the Val Thorens map. The classroom isn't at the resort, so each phone uses a "demo position" (feature 1.11): it places itself at a spot in Val Thorens, and its real movement is added from there. "Demo mode" fills the map with extra simulated skiers.
- **For the future:** nothing in the code or the data assumes a single resort, a single group, a single trip, or "browser only". Growing from 1 user to 100K, or from a website to a phone app, should be a step we take later, not a rewrite.

## Features, in priority order

If time runs short, cut from the bottom. Each version must work end to end before the next one starts.

### Version 1: find each other (the core; must be in the demo)

| # | Feature | Done when |
|---|---|---|
| 1.1 | **Sign up / log in** with email and password | A new user can sign up, log out and log back in. Sessions survive a page reload. |
| 1.2 | **Profile:** display name (and an optional photo later) | The name shows on the map marker and in the member list. |
| 1.3 | **Create a trip:** a name, a resort (Val Thorens for now), dates | The creator becomes the trip's first member. |
| 1.4 | **Invite and join:** the creator shares a link or code; others join with it | A second account joins through the link and appears in the member list. |
| 1.5 | **Resort map:** a map centred on the trip's resort, showing lifts and slopes. Includes a one-off script that cuts the resort's lifts and slopes out of OpenSkiData into files in the repo. | The map shows Val Thorens with lifts and slopes visible, drawn from our exported files. |
| 1.6 | **Share my location:** an explicit on/off switch per trip | While it's on and the app is open, a move of 10 metres or more shows on my friends' maps within about 10 seconds (smaller moves are within GPS error and can take about 20). While it's off, nothing is sent automatically (for the one exception, see 1.8). |
| 1.7 | **Friends on the map:** a marker per member, with name and "last seen" | Each marker shows how old its position is ("now", "4 min ago"). Old positions look visibly faded. |
| 1.8 | **"Where are you?" button** on a friend | **Required:** the friend gets an alert in the app. If their sharing is on, their position updates right away. If it's off, the alert asks "Share your location once?" and sends a single position only if they say yes *(proposal, see [open-questions.md](open-questions.md))*. **Stretch goal, not blocking version 2:** a phone notification where supported (see the note below). |
| 1.9 | **Keep screen on** mode | While it's on, the phone screen doesn't lock, so location keeps flowing. It turns off on its own after a while (the builder picks how long). |
| 1.10 | **Demo mode** | One switch adds 3–5 fake skiers moving along real Val Thorens slopes, visible to everyone in the trip. They're for show only: they aren't trip members, so you can't send them "Where are you?" *(proposal)*. |
| 1.11 | **Demo position:** "place me at the resort" | Tap a spot on the map, and from then on your real movement is added from that spot. The position goes through the normal sharing path, so the classroom demo uses the real live-update path. You can turn it off to go back to real GPS. |

**Why the workarounds (1.7–1.9) exist:** a browser can't read a phone's location once the screen is locked or the browser is in the background. This is a browser rule with no workaround. Only an installed phone app can do it (see "Later" below). So the website makes the most of the times the app *is* open, and is honest about how old each position is.

**Note on notifications (1.8):** on an iPhone, a website can only send notifications after the user adds it to the home screen (Share → Add to Home Screen) and allows notifications from there. In a normal Safari tab it can't. On Android it works in a normal Chrome tab. So the in-app alert always works, a phone notification only works where supported, and iPhone users get a tip explaining how to add the app to their home screen.

**Why demo position (1.11) exists:** in a classroom, a phone's real GPS is thousands of kilometres from the resort, and indoors it barely moves. Without this feature the real phones' markers would be off the map or frozen.

### Version 2: "How do I get to my friend?"

| # | Feature | Done when |
|---|---|---|
| 2.1 | **Lift-and-slope network**, built from the files exported in 1.5 | A graph exists in which each lift and each slope is a connection between points. The raw data needs cleaning first (see the note below). |
| 2.2 | **Directions to a friend:** "take Cascades ↑, then red slope X ↓ to Caron ↑" | Picking a friend gives a step-by-step list of lifts and slopes, highlighted on the map. |
| 2.3 | **Skill filter:** for example "no black slopes" | Directions respect it, or say that no route exists. |

The route is calculated by our own small server (see [architecture.md](architecture.md)). This is where the project gets real server code of its own.

**Expect version 2 to be harder than it looks.** OpenStreetMap doesn't say which way a slope runs: by convention slopes are drawn downhill and lifts bottom to top, and we have to rely on that. Slope ends also often don't touch the lift stations in the data, so building the network needs a step that joins nearby ends together.

### Version 3: challenges (only if there's time)

| # | Feature | Done when |
|---|---|---|
| 3.1 | **Challenge:** a photo task at a place, before a time | A group uploads a photo for it. |
| 3.2 | **Likes and points** | Photos can be liked; the winning group gets points. |
| 3.3 | **Leaderboard** per resort or event | Groups are ranked by points. |

### Later (designed for, not built in this project)

- **A real phone app** (Android, iOS) with location while the phone is locked. The code is already React Native, so most of the screens carry over.
- **Photo chatbot:** "here's a photo of the lift I'm at, is it the right one?"
- More resorts, login with Google, a chat inside each trip.

## Non-goals (we deliberately don't do these now)

- Publishing to the App Store or Google Play.
- Location while the phone is locked (impossible in a browser; see above).
- Production hardening: monitoring, load testing, legal and privacy paperwork.
- Supporting more than one resort in the demo. The data supports many; we only load one.

## Anti-goals (failures even if it "works")

- **Location shared with people who shouldn't see it.** Only members of the same trip ever see a position, and only while sharing is on.
- **A map that silently lies.** A position from 20 minutes ago that looks live is worse than no position.
- **One person's project.** If one of us can't explain or change a part, that part isn't done.
- **Built for one case.** For example, a resort name hard-coded in a screen, or a table with no trip or resort link.

## Privacy rules (proposal)

- Location sharing is off until the user turns it on, per trip. While it's on, an indicator shows on screen.
- We store only the **last known position** per user per trip, not a history of where they've been.
- A trip's positions are deleted a few days after the trip ends (the builder picks how many).

## Open questions and assumptions

They live in [open-questions.md](open-questions.md), so there's one list to check and update.
