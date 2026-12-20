# Shortlist

A placement tracker for students applying to several companies at once. I wanted a single view where I could answer two questions quickly. Which applications have reached the interview stage? Did I already apply for this role?

![Shortlist with fictional applications](preview.png)

## How it works

Add a company and a role. Each application starts at **Applied**. Change the stage to Interview, Offer or Rejected as updates arrive. The stage buttons count all applications, while the search box narrows the current view by company or role. Deleting a record requires confirmation.

## Run locally

Use Node.js 24 and npm. From the project folder run:

~~~sh
npm ci
npm start
~~~

Open http://127.0.0.1:3000. The first installation or startup can take a few minutes because mongodb-memory-server downloads a MongoDB binary. It starts a real local MongoDB process. WiredTiger keeps records in the ignored .data folder. Stop with Ctrl+C. Alternatively, set MONGODB_URI in your shell to use an existing MongoDB service. The app uses placement_tracker.jobs. Keep credentials out of Git.

## Design

- Vite builds the React page in main.jsx. React keeps the search and stage filters in memory, so changing a filter needs no network request.
- server.mjs connects to MongoDB and passes the collection to createApp. Tests can pass a separate collection without touching personal data.
- api.mjs serves the built page and handles JSON requests with Express. The server sets the creation time and initial stage. Each record uses a MongoDB ObjectId so two roles at the same company can be tracked separately.

| Request | Purpose |
| --- | --- |
| GET /api/jobs | List newest applications first |
| POST /api/jobs | Create from company and role, each 1–80 characters after trimming |
| PATCH /api/jobs/:id | Change only the stage |
| DELETE /api/jobs/:id | Remove one application |

Invalid input returns 400. Valid IDs without a matching application return 404. The UI updates after the server confirms each write.

## Tests

Run npm test for API integration tests. They use a temporary database. Checks cover invalid input, trimming, status changes, reading back saved data, deletion and missing records.

For the optional browser test, install Chrome and run the following in PowerShell:

~~~powershell
npm run build
$env:UI_TEST='1'
npm test
~~~

The browser test enters fictional applications, reloads, saves preview.png, combines search with a stage filter, checks mobile width and deletes a record.

## Limitations

This is a local single-user app without accounts. Keep it on localhost. It loads all records at once, which suits a personal shortlist. There is no undo after deletion. Changes made in another tab require a refresh.

## Development tools

Codex assisted with implementation, testing and documentation. The Code0 activity log is pending authenticated use of the extension.
