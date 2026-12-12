const { test, expect } = require('../fixtures/pageFixtures');
const { env } = require('../config/env');
const { createLogger } = require('../utils/logger');
const { buildNewEmployee } = require('../utils/testDataFactory');

const log = createLogger('EmployeeLifecycleSpec');

test.describe('Scenario 2: HRMS Employee Lifecycle', () => {
  test('Admin creates and searches an employee record', async ({
    loginPage,
    addEmployeePage,
    personalDetailsPage,
    employeeListPage,
  }, testInfo) => {
    const newEmployee = buildNewEmployee();
    let employeeId;
    let empNumber;

    await test.step('Step 1.1: Login as Admin', async () => {
      await loginPage.open();
      await loginPage.login(env.admin.username, env.admin.password);
    });

    await test.step('Step 1.2: Create employee', async () => {
      await addEmployeePage.open();
      ({ employeeId, empNumber } = await addEmployeePage.createEmployee(newEmployee));
      await testInfo.attach('created-employee', {
        body: JSON.stringify({ ...newEmployee, employeeId, empNumber }, null, 2),
        contentType: 'application/json',
      });
    });

    await test.step('Validation 1: Employee ID is generated dynamically', async () => {
      expect(employeeId, 'System should pre-generate an Employee Id').toBeTruthy();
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
  });
});
