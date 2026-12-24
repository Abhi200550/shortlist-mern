# Shortlist

Shortlist is a small MERN app for tracking placement applications. Say you applied for both a developer internship and a testing internship at the same company. If you get an interview for one, you can update that role and leave the other one at Applied.

![Shortlist showing four sample applications](preview.png)

## Run it

Use Node.js 24 and npm. In the project folder, run

~~~sh
npm ci
npm start
~~~

Open [Shortlist](http://127.0.0.1:3000). The first install can take a few minutes because it downloads MongoDB. You don't need to set up a database account.

Add a company and role, then change the stage using the dropdown. Try selecting Interview and searching for a role. The list narrows as you type. The numbers above it still show how many applications you have at each stage.

Stop the app with Ctrl+C. Your entries stay in `.data/`. To use an existing MongoDB instance, set `MONGODB_URI` before starting. The app uses the `jobs` collection in `placement_tracker`.

## How it fits together

- **React** (`frontend/main.jsx`) keeps a copy of the applications in the browser. For a short list, filtering it locally is simpler than sending a request on every keystroke.
- **Node and Express** (`backend/server.mjs` and `backend/api.mjs`) serve the page and handle requests. The server trims company and role names, rejects blank entries and allows up to 80 characters per field.
- **MongoDB** gives each application its own ID. Selecting a stage sends a PATCH request with that ID. React updates the row once the server confirms the save.

One bug showed up when the server stopped immediately after a save. The newest entry disappeared on restart. Waiting for MongoDB to write to its journal fixed that in the restart test.

## Tests

Run `npm test` to check the API against a temporary database. The tests cover invalid entries, repeated updates, multiple roles at one company and deleted records.

To include the browser test, install Chrome and run these commands in PowerShell.

~~~powershell
npm run build
$env:UI_TEST='1'
npm test
~~~

The browser test adds sample data, reloads the page, saves `preview.png`, checks search and stage filters together, then deletes an entry at phone width.

## Limitations

Shortlist is for one person on localhost. It has no login or undo button. If you change something in another tab, refresh to see it.

## Code0 and development notes

Codex helped write the app, tests and documentation. During testing, Code0 2.3.5 in VS Code couldn't load the Git history. One chat provider failed to start and another stalled. The checks below were completed separately, without a usable Code0 response.

1. **Saving the same stage twice.** The Code0 prompt asked how a stage change travels from React to MongoDB. The API test saved Offer twice. Both requests succeeded because the handler checks whether a record matched, even if its value stayed the same. After deletion, the same request returned 404.
2. **Keeping data across restarts.** The Git Tree lookup and chat request concerned the database setup. Git showed the [journal fix](https://github.com/Abhi200550/shortlist-mern/commit/0d267fa). Starting the server twice with the same data folder confirmed that the entry survived. The automated tests use a separate temporary folder.
3. **Searching within a stage.** The chat prompt asked about spaces and capital letters. In Chrome, searching for Pine Studio under Interview gave no results because that application was at Offer. Searching for a mixed-case version of developer with spaces around it found Orbit Labs.
