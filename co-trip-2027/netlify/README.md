# Saving plans

The planner is on GitHub Pages, which can't save anything. This folder is the small Netlify project
(`fogerty-co-trip`) that keeps one plan per person. Its address is in [`../config.json`](../config.json).

- **Credits:** each production deploy costs 15 Netlify credits, so only deploy when something in this folder
  changes. Changes to the page itself go through GitHub and use no credits. Don't connect this repository to
  the Netlify project, or every merge would trigger a paid deploy.
- **Group code:** set as the `GROUP_CODE` variable on the Netlify project. Never put it in this repository.
- **Old address:** `public/index.html` sends visitors from fogerty-co-trip.netlify.app to the planner.
- **Body prep:** the page in [`../prep`](../prep) saves weekly progress inside each person's plan, under `prep`.
  Both pages read the latest copy and send the other's part back unchanged, so the function needed no change.
