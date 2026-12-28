# Turn on shared plans (once, about 5 minutes, free)

The planner is a page on GitHub Pages. GitHub Pages can show a page but can't save anything, so a small
Google Apps Script (a free program that runs in your Google account) keeps everyone's plans.
Use a computer, signed in to your personal Google account.

1. Open https://script.new . Delete the sample code, paste in everything from [`Code.gs`](Code.gs), and save.
2. Click the gear (**Project Settings**). Under **Script properties**, add a property named `GROUP_CODE`.
   Its value is a word or phrase the four of you will type once on each phone. Don't reuse a password.
3. Click **Deploy**, then **New deployment**. For the type, pick **Web app**.
   Set **Execute as** to **Me** and **Who has access** to **Anyone**. Click **Deploy** and allow access if asked.
4. Copy the **Web app URL**. It ends in `/exec`.
5. Put that URL in [`../config.json`](../config.json) as the `url` value and commit it.

To check it, open the URL in a browser. It should say the script is running.

**The code:** the web address is public, so the group code is what keeps strangers out. Don't put it in this repository.

**If you change `Code.gs` later:** Deploy, Manage deployments, the pencil, Version: New version, Deploy. The URL stays the same.
