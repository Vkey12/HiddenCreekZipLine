# Hidden Creek Resort | Zipline registration

Give this folder to your web developer. It includes the English and Kiswahili form, the private register, source code, database setup, a test and a poster maker. Your live registrations and passwords are kept separately. The guest page opens at / and the owner signs in at /owner. The public contact is 0700 514 164.

## Hosting

Use a single Node.js 24 service with a permanent local disk for SQLite. Static hosting alone cannot save registrations. Use a domain the resort controls so the QR can stay the same if the host changes again.

1. Extract the folder. Run node test.mjs from this directory. The test uses temporary fictional records.
2. Set these environment variables in the hosting control panel. Keep passwords out of files and source control.
   - OWNER_PASSWORD — generate a unique random password of 32 characters or more and keep it in the owner's password manager.
   - PUBLIC_URL — the exact public HTTPS address, for example https://ride.example.org with no extra path. Replace the example.
   - DATA_DIR — absolute path to your permanent private disk, outside public/. Use /data in Docker. Grant the service read and write access.
   - PORT — use the host's assigned port or 3000.
3. Run node server/start.mjs from this folder. The compiled app is included and needs no package installation. Alternatively build the Dockerfile and mount a persistent volume at /data writable by UID 1000. Run only one instance. Keep the HTTP port private behind the host's HTTPS proxy. Redirect public HTTP to HTTPS and preserve the browser origin. Enable request limits and avoid logging form data.
4. Use a separate test disk to try both languages, duplicate emergency contacts, guardian checks, owner login, sign-out and persistence after restart. Before opening, confirm the host's data location, access controls, encrypted backups and retention arrangements. Update the privacy notice for the selected provider and have the operator review the consent terms and safety limits with local advisers.
5. To edit the app, change files in src or public/site.css. Update the terms version when changing consent. Run npm install --include=dev then npm run build and node test.mjs before deploying. For local testing set OWNER_PASSWORD and use http://localhost:3000 without PUBLIC_URL.

## Moving the register

1. Arrange a pause in registrations and staff edits on the original service. Remove old signs and links. Check for any later submissions before retiring the old service.
2. Sign in to the original /owner page and choose “Download all records for migration”. Keep the JSON private. Older consent copies preserve the contact information shown when signed.
3. Transfer the file securely to a private location outside the website. With the new service stopped and DATA_DIR pointing at an empty production disk, run this from the app directory using Node 24.

    node server/import.mjs /private/HiddenCreekPrivateBackup.json

4. The importer refuses to merge into a populated register. Verify the imported count and sample consent records in /owner before accepting new entries. If the old site received more records, pause and reconcile them before switching. Keep a protected backup and remove temporary copies. Schedule regular backups and test restoration.

## New sign

Once the new guest address works, use Python 3 in a separate virtual environment. Substitute the final address below.

    python -m pip install reportlab Pillow
    python poster.py https://ride.example.org/

This writes HiddenCreekPoster.pdf and HiddenCreekQR.png in the current directory. Scan the proof with a phone on mobile data and check the address before printing. Earlier printed codes still open the previous host.
