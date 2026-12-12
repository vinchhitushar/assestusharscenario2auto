const base = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { AddEmployeePage } = require('../pages/AddEmployeePage');
const { PersonalDetailsPage } = require('../pages/PersonalDetailsPage');
const { EmployeeListPage } = require('../pages/EmployeeListPage');

/** Injects ready-to-use page objects into every test. */
const test = base.test.extend({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  addEmployeePage: async ({ page }, use) => use(new AddEmployeePage(page)),
  personalDetailsPage: async ({ page }, use) => use(new PersonalDetailsPage(page)),
  employeeListPage: async ({ page }, use) => use(new EmployeeListPage(page)),
});

module.exports = { test, expect: base.expect };
