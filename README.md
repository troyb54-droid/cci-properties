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

Apply, Tour, Contact/Waitlist forms submit to Netlify Forms (names: `application`, `tour`, `contact`).
In Netlify: Forms -> enable form detection, then Forms -> Form notifications -> Email notification to ccimail2002@gmail.com.

## Updating units, rent and availability

All property and unit data lives in the `properties` list inside `index.html` (search for `properties = [`).
Set a unit's `status` to `'available'` (optionally `availDate:'Aug 1'`) and it shows as open everywhere.
