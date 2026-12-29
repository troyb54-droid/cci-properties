# CCI Student Housing website

Public site for Century Club & Campus Connect Investments (Lincoln, NE).
Hosted on Netlify; every change pushed to this repository republishes the site.

Leasing, applications, rent and maintenance run in Buildium:
- Public listings: https://cci2002.managebuilding.com/Resident/public/rentals
- Rental application: https://cci2002.managebuilding.com/Resident/rental-application/new
- Resident portal: https://cci2002.managebuilding.com/Resident/portal/login

## Adding tenant reviews

The "What tenants say" section stays hidden until `reviews.json` has at least one review.
Only post real reviews from real tenants, with their permission to use their name.

To add one, edit `reviews.json` on GitHub (pencil icon) and commit:

```json
[
  { "quote": "Eight-minute walk to class and the landlord answers fast.", "name": "Jordan S.", "role": "UNL Junior · 2253 Orchard" }
]
```

- `quote`: the tenant's words (no quotation marks needed)
- `name`: first name + last initial
- `role`: optional, e.g. school and property

Separate several reviews with commas. Delete them all (leave `[]`) to hide the section again.

## Forms

- Contact page and "Join the waitlist" send the Netlify form `contact`.
- "Submit a review" opens the review form, which also has its own link: **ccirents.com/review** (paste it into texts and emails).
  It asks first + last name, mobile phone, email, optional property and last year lived there, how the name should show (James S. / James / J.S.),
  and the review, capped at 40 words (`REVIEW_WORDS` in index.html) with a live counter and a preview of the card.
  It sends the Netlify form `contact` with subject "Tenant review — <name>"; the message ends with a line ready to paste into `reviews.json`.
  Nothing is posted automatically.
- Every form asks for name, mobile phone (type=tel, "we text") and email, all required, plus a message box. Phone arrives as the `phone` field.
- "Schedule a tour" sends the Netlify form `tour` (includes the referrer's name when the visitor came from a /r/ link).
- "Apply" opens the Buildium applicant center; Buildium handles those (the `application` Netlify form is no longer used).
- Submissions are stored in Netlify (Forms tab). To get them by email, Netlify -> project ccirents -> Forms ->
  Submission notifications -> add an Email notification to ccimail2002@gmail.com for any form,
  then click Confirm in the confirmation email Netlify sends to that inbox.

### Messages Netlify holds as spam

Netlify's spam filter can hold a real message, and a held message never emails CCI mail.
Two safeguards cover that:

- Every form message goes first to `/api/lead` (netlify/functions/lead.mjs), which saves a full copy in
  Netlify Blobs before passing it to Netlify Forms. Read the copies in Netlify -> ccirents ->
  Data & Storage -> Blobs -> `leads` (preview tests go to `leads-preview`).
- Once an hour, netlify/functions/held-check.mjs looks at Netlify's spam list and emails CCI mail a short
  heads-up (form `held-alert`) for each newly held message. It needs a Netlify personal access token saved as
  the environment variable `NETLIFY_API_TOKEN` on the ccirents project; without it, it does nothing.

## Updating units, rent and availability

All property and unit data lives in the `properties` list inside `index.html` (search for `properties = [`).
Set a unit's `status` to `'available'` (optionally `availDate:'Aug 1'`) and it shows as open everywhere.
