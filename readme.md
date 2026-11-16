# Getting Started

Welcome to your new CAP project.

It contains these folders and files, following our recommended project layout:

File or Folder | Purpose
---------|----------
`app/` | content for UI frontends goes here
`db/` | your domain models and data go here
`srv/` | your service models and code go here
`readme.md` | this getting started guide

## Next Steps

- Run `npm start` or `npm run watch-bank-guarantee-management` to start the BG app
- Run `npm run watch-lc1` to start the LC app
- Start with your domain model in a CDS file in `db/`

## Local Development Database

The development server uses `db/trade-finance.sqlite` so local requests and BG workflow data survive server restarts. The database is created and seeded automatically on the first `npm start` or app watch run. This file is ignored by Git. To reset local data to the seed data, stop the server, remove this file, and start again.

## Learn More

Learn more at <https://cap.cloud.sap>.
