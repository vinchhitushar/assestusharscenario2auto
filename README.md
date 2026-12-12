# OrangeHRM Employee Lifecycle Automation (Scenario 2)

Automated end-to-end test of the full **CRUD lifecycle of an employee record** (create, search, update, delete) on the
[OrangeHRM open-source demo](https://opensource-demo.orangehrmlive.com/), built with **Playwright + JavaScript** and the
**Page Object Model (POM)**.

## Framework and Tools

| Concern | Choice |
|---|---|
| Test runner / browser automation | [Playwright Test](https://playwright.dev/) (`@playwright/test`) |
| Language | JavaScript (Node.js, CommonJS) |
| Design pattern | Page Object Model, with page objects injected through Playwright fixtures |
| Waiting strategy | Playwright auto-waiting, web-first `expect` assertions and `waitForResponse` (no fixed sleeps) |
| Reporting | Playwright HTML report and JUnit XML, with screenshot, video and trace kept on failure |
| Logging | Custom timestamped logger, written to the console and to `logs/execution.log` |
| Configuration | `.env` file (optional) via `dotenv`, with defaults for the public demo |

## Project Structure

```
.
├── config/
│   └── env.js                    # Base URL and admin credentials (env vars with demo defaults)
├── fixtures/
│   └── pageFixtures.js           # Extends Playwright `test` to inject page objects
├── pages/
│   ├── BasePage.js               # Shared helpers: navigation, label-based inputs, toasts, header checks
│   ├── LoginPage.js              # Login form
│   ├── AddEmployeePage.js        # PIM > Add Employee, captures the generated Employee Id
│   ├── PersonalDetailsPage.js    # Employee Personal Details: read and update
│   └── EmployeeListPage.js       # PIM > Employee List: search, read rows, delete
├── tests/
│   └── employeeLifecycle.spec.js # The Scenario 2 end-to-end test
├── utils/
│   ├── logger.js                 # Structured logger
│   └── testDataFactory.js        # Unique test data per run
├── .env.example                  # Sample configuration
├── playwright.config.js          # Runner, browser, timeouts, reporters, artifacts
└── package.json
```

## Prerequisites

- **Node.js 20 or later** (required by Playwright 1.66; developed with Node 22) and npm
- Internet access to `https://opensource-demo.orangehrmlive.com`

## Setup

```bash
git clone https://github.com/vinchhitushar/assestusharscenario2auto.git
cd assestusharscenario2auto
npm install
npx playwright install chromium
```

### Configuration (optional)

The defaults target the public demo with its published credentials (`Admin` / `admin123`). To override them, copy
`.env.example` to `.env` and edit it:

| Variable | Default | Purpose |
|---|---|---|
| `BASE_URL` | `https://opensource-demo.orangehrmlive.com` | OrangeHRM instance under test |
| `ADMIN_USERNAME` | `Admin` | Admin login |
| `ADMIN_PASSWORD` | `admin123` | Admin password |
| `HEADLESS` | `true` | Set to `false` to watch the browser |

## Running the Tests

| Command | What it does |
|---|---|
| `npm test` | Run the suite headless |
| `npm run test:headed` | Run with a visible browser |
| `npm run test:debug` | Run in the Playwright Inspector, step by step |
| `npm run report` | Open the last HTML report |

To check stability, run the scenario several times in a row:

```bash
npx playwright test --repeat-each=3
```

## Reports and Logs

| Output | Location |
|---|---|
| HTML report: each workflow step appears as a named `test.step`, with the created and updated employee data attached as JSON | `reports/html/index.html` |
| JUnit XML, for CI | `reports/junit/results.xml` |
| Screenshot, video and Playwright trace of a failed test | `test-results/` |
| Timestamped execution log | `logs/execution.log` |

To open a failure trace: `npx playwright show-trace test-results/<test-folder>/trace.zip`.

Sample log output:

```
2026-12-12T10:34:40.903Z [INFO] [AddEmployeePage] Employee created: Employee Id=0409 (system), empNumber=209
2026-12-12T10:34:46.846Z [INFO] [EmployeeListPage] Search result: (1) Record Found
2026-12-12T10:34:59.442Z [INFO] [EmployeeListPage] Search result: No Records Found
```

## Scenario Coverage

All steps run in a single test, `tests/employeeLifecycle.spec.js`. Each step is a `test.step` named after the
scenario table.

| Phase | Step | Automated as |
|---|---|---|
| Employee Creation | 1. Login as Admin | `LoginPage.login()` asserts the dashboard URL and header |
| Employee Creation | 2. Create employee | `AddEmployeePage.createEmployee()` fills the names, saves, and waits for the "Successfully Saved" toast and the Personal Details URL |
| Search & Verification | 3. Search employee | `EmployeeListPage.searchByEmployeeId()` and `getRowData()` assert that exactly one row has the ID, with the expected first, middle and last name |
| Update | 4. Update employee details | `PersonalDetailsPage.updateDetails()` changes the first, middle and last name, Other Id and Driver's License Number, and waits for the "Successfully Updated" toast |
| Update | 5. Verify update | Reloads Personal Details and asserts every updated field persisted. Searches the list again and asserts the row shows the new name |
| Deletion & Cleanup | 6. Delete employee | `EmployeeListPage.deleteEmployee()` clicks the row's trash icon and confirms. Asserts the DELETE API succeeded and the "Successfully Deleted" toast |
| Deletion & Cleanup | 7. Search after deletion | Searches the same Employee Id and asserts no records |

### Validation Criteria

Each criterion is checked with `expect` assertions, not just logged.

1. **Employee ID is generated dynamically.** The test never hardcodes an ID. It reads the ID OrangeHRM pre-fills on
   the Add Employee form at run time and asserts that:
   - the ID is present and numeric;
   - the same ID is saved on the employee's Personal Details page;
   - searching by that ID returns exactly one row.

   The internal `empNumber` is also captured dynamically, from the URL after saving.
2. **Search after deletion returns no records.** `expectNoRecordsFound()` asserts that the result label reads
   `No Records Found` **and** that the results table has zero rows. Both are retrying web-first assertions.

## Design Decisions

- **POM and fixtures.** Page objects hold all locators and UI actions; the spec only describes the workflow and makes
  assertions. Page objects are injected through `fixtures/pageFixtures.js`, so tests never construct them.
- **Locators based on labels.** OrangeHRM inputs such as Employee Id and Other Id have no `name` or `id`. They are
  found through the exact text of their label (`BasePage.inputByLabel`), which is more stable than position-based XPath.
- **Synchronising with the API instead of sleeping.**
  - Searches and deletes wait for the matching `/api/v2/pim/employees` response.
  - Opening the Employee List waits for its initial (unfiltered) load, so a later search can't mistake that response
    for its own results.
  - Forms that fill in asynchronously are awaited with `expect(...).not.toHaveValue('')`.
- **Unique test data.** Names carry a per-run suffix, so the test doesn't collide with other people's data on the shared
  demo.
- **Cleanup safety net.** If the test fails after creating the employee but before deleting it, `afterEach` deletes it,
  so the shared demo isn't polluted.

## Assumptions

- **Credentials.** The scenario runs against the public demo with its published credentials. No real or personal data
  is used.
- **Searching by Employee Id.** Search uses the **Employee Id** filter because it is unique. A name search could match
  other users' records on the shared demo.
- **Fields updated.** "Update employee details" is read as editing Personal Details fields: first, middle and last
  name, Other Id and Driver's License Number.
- **Employee Id collisions.** The demo is shared and used by many people at once, and OrangeHRM can reject the
  generated Employee Id with *"Employee Id already exists"*. Both of these cases were seen during development:
  - **Race:** another user claims the ID between the form loading and being saved. The test reopens the form, gets a
    freshly generated ID and retries, up to 3 attempts.
  - **Stuck generator:** the system keeps offering an ID that someone entered manually. When a reload offers an ID
    that was already rejected, the test stops retrying. It enters a unique, programmatically generated numeric ID and
    logs a warning. Before saving, it waits for the stale validation error to clear.

  The source of the ID (`system` or `fallback`) is logged and attached to the report.
- **Test order.** One end-to-end test covers the whole lifecycle, because each step depends on the record created
  earlier. Tests run with a single worker.
- **Demo availability.** The public demo is occasionally slow or reset. The timeouts in `playwright.config.js` are
  sized for this, and CI runs get one retry.
