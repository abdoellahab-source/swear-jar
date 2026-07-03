# Shared Swear Jar for Netlify

This is a real shared swear jar website.

It uses:

- `index.html` for the front end
- Netlify Functions for the backend API
- Netlify Blobs for online saved data

Everyone who opens the same Netlify link will see the same saved submissions.

## How to put it online

### Best method: GitHub + Netlify

1. Download and unzip this project.
2. Make a free GitHub account if you do not already have one.
3. Create a new GitHub repository.
4. Upload all files from this folder into the repository.
5. Go to Netlify.
6. Click **Add new site**.
7. Choose **Import an existing project**.
8. Choose GitHub and select your repository.
9. Build command: `npm run build`
10. Publish directory: `.`
11. Deploy the site.
12. Open the Netlify link.
13. Send that link to your friends.

## Important

Anyone with the link can add fines, remove fines, and reset the jar. Do not put private information in it.

For a friend group this is usually fine. If you want a password or admin-only reset button, add that later.
