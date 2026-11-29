# What the user listens to is kept on the phone, capped at twenty entries

The Home "History" tab shows the last twenty stations and the last twenty songs, so the app now stores the now-playing text, which it previously never kept, plus a snapshot of every station played. An app called NoSpyFi should not build up a long-term log of someone's listening, so only the rows on screen are kept: twenty in the station history and twenty in the song history. Older rows are deleted as new ones arrive, and nothing leaves the phone. Most played is the exception. It is derived from listening time, which was already an all-time per-station total.

## Rejected options

- **Keeping the full history and showing only twenty**: it would allow longer lists or statistics later, but it creates the very listening log the app's name promises not to keep.
- **Showing only stations that are still in the catalogue or are favourites**: no snapshot to store, but stations would quietly vanish from History and Most played after a refresh.

## Consequences

- A snapshot (name, stream address, logo) of every station that was ever audible is kept with no date, so Most played can show it once it leaves the catalogue. It reveals no more than the listening-time rows already do.
- Existing listening-time rows have no snapshot. A non-favourite station that has also left the catalogue cannot be shown in Most played until it is played again.
- There is no "Clear history" action yet. It is the obvious follow-up if the privacy promise needs to be visible in the UI.

## Amended 29 Nov 2026: each song keeps the time it was announced

Tapping a song in History opens its details, which show when it was first announced, so every row of the song history now also stores that time. It is still twenty rows on the phone only, and the time goes when its row goes. It does record *when* the user listened, which the station history and listening time never did: that is the trade-off for the details page. Songs kept from before the change have no time and say so.

