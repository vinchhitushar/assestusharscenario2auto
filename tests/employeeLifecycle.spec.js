const { test, expect } = require('../fixtures/pageFixtures');
const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');
const { buildNewEmployee, buildEmployeeUpdate } = require('../utils/testDataFactory');

const log = createLogger('EmployeeLifecycleSpec');

test.describe('Scenario 2: HRMS Employee Lifecycle', () => {
  const state = { employeeId: null, deleted: false };

  test.afterEach(async ({ employeeListPage }) => {
    if (!state.employeeId || state.deleted) return;
    log.warn(`Test ended before deletion; cleaning up employee ${state.employeeId}`);
    try {
      await employeeListPage.open();
      await employeeListPage.searchByEmployeeId(state.employeeId);
      await employeeListPage.deleteEmployee(state.employeeId);
    } catch (error) {
      log.error(`Cleanup failed for employee ${state.employeeId}: ${error.message}`);
    }
  });

  test('Admin creates, searches, updates and deletes an employee record', async ({
    loginPage,
    addEmployeePage,
    personalDetailsPage,
    employeeListPage,
  }, testInfo) => {
    const newEmployee = buildNewEmployee();
    const employeeUpdate = buildEmployeeUpdate();
    let employeeId;
    let empNumber;

    await test.step('Step 1.1: Login as Admin', async () => {
      await loginPage.open();
      await loginPage.login(env.admin.username, env.admin.password);
    });

    await test.step('Step 1.2: Create employee', async () => {
      await addEmployeePage.open();
      const created = await addEmployeePage.createEmployee(newEmployee);
      ({ employeeId, empNumber } = created);
      state.employeeId = employeeId;
      await testInfo.attach('created-employee', {
        body: JSON.stringify({ ...newEmployee, ...created }, null, 2),
        contentType: 'application/json',
      });
    });

    await test.step('Validation 1: Employee ID is generated dynamically', async () => {
      expect(employeeId, 'An Employee Id should be generated').toBeTruthy();
      expect(employeeId, 'Generated Employee Id should be numeric').toMatch(/^\d+$/);

      const persisted = await personalDetailsPage.getDetails();
      expect(persisted.employeeId, 'Generated Employee Id should be persisted on save').toBe(employeeId);
      expect(persisted.firstName).toBe(newEmployee.firstName);
      expect(persisted.middleName).toBe(newEmployee.middleName);
      expect(persisted.lastName).toBe(newEmployee.lastName);
      log.info(`Validated dynamically generated Employee Id ${employeeId}`);
    });

    await test.step('Step 2.3: Search employee', async () => {
      await employeeListPage.open();
      await employeeListPage.searchByEmployeeId(employeeId);

      const row = await employeeListPage.getRowData(employeeId);
      expect(row.employeeId).toBe(employeeId);
      expect(row.firstAndMiddleName).toBe(`${newEmployee.firstName} ${newEmployee.middleName}`);
      expect(row.lastName).toBe(newEmployee.lastName);
      log.info(`Employee ${employeeId} found in search results`);
    });

    await test.step('Step 3.4: Update employee details', async () => {
      await personalDetailsPage.open(empNumber);
      await personalDetailsPage.updateDetails(employeeUpdate);
      await testInfo.attach('employee-update', {
        body: JSON.stringify(employeeUpdate, null, 2),
        contentType: 'application/json',
      });
    });

    await test.step('Step 3.5: Verify update', async () => {
      await personalDetailsPage.open(empNumber);
      const persisted = await personalDetailsPage.getDetails();
      expect(persisted).toEqual({ ...employeeUpdate, employeeId });

      await employeeListPage.open();
      await employeeListPage.searchByEmployeeId(employeeId);
      const row = await employeeListPage.getRowData(employeeId);
      expect(row.firstAndMiddleName).toBe(`${employeeUpdate.firstName} ${employeeUpdate.middleName}`);
      expect(row.lastName).toBe(employeeUpdate.lastName);
      log.info(`Update verified on details page and in search results for ${employeeId}`);
    });

    await test.step('Step 4.6: Delete employee', async () => {
      await employeeListPage.deleteEmployee(employeeId);
      state.deleted = true;
    });

    await test.step('Step 4.7 / Validation 2: Search after deletion returns no records', async () => {
      await employeeListPage.open();
      await employeeListPage.searchByEmployeeId(employeeId);
      await employeeListPage.expectNoRecordsFound();
      log.info(`Confirmed no records returned for deleted employee ${employeeId}`);
    });
  });
});
