const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage');
const { buildFallbackEmployeeId } = require('../utils/testDataFactory');

const MAX_SYSTEM_ID_ATTEMPTS = 3;

class AddEmployeePage extends BasePage {
  static PATH = '/web/index.php/pim/addEmployee';

  constructor(page) {
    super(page);
    this.firstNameInput = page.locator('input[name="firstName"]');
    this.middleNameInput = page.locator('input[name="middleName"]');
    this.lastNameInput = page.locator('input[name="lastName"]');
    this.employeeIdInput = this.inputByLabel('Employee Id');
    this.employeeIdError = page.locator(
      '.oxd-input-group:has(label:text-is("Employee Id")) .oxd-input-field-error-message',
    );
    this.saveButton = page.locator('button[type="submit"]');
  }

  async open() {
    await this.navigate(AddEmployeePage.PATH);
    await this.expectHeader('PIM');
  }

  /**
   * OrangeHRM pre-fills the Employee Id asynchronously with the next
   * available ID. Waits until it is populated and returns it.
   */
  async getGeneratedEmployeeId() {
    await expect(this.employeeIdInput).not.toHaveValue('');
    const employeeId = await this.employeeIdInput.inputValue();
    this.log.info(`System generated Employee Id: ${employeeId}`);
    return employeeId;
  }

  async fillNames({ firstName, middleName, lastName }) {
    await this.fillField(this.firstNameInput, firstName, 'First Name');
    await this.fillField(this.middleNameInput, middleName, 'Middle Name');
    await this.fillField(this.lastNameInput, lastName, 'Last Name');
  }

  /**
   * Clicks Save and resolves to true when the employee was saved, or false
   * when OrangeHRM rejected the Employee Id as already taken.
   */
  async trySave() {
    const savedToast = this.toast.filter({ hasText: 'Successfully Saved' });
    await this.saveButton.click();
    await expect(savedToast.or(this.employeeIdError)).toBeVisible();
    if (await this.employeeIdError.isVisible()) {
      this.log.warn(`Employee Id rejected: ${await this.employeeIdError.innerText()}`);
      return false;
    }
    return true;
  }

  /**
   * Creates the employee using the system-generated Employee Id. The public
   * demo is shared, so another user can claim the same ID concurrently; on
   * such a collision the form is reopened to obtain a fresh generated ID.
   * If every attempt collides, a unique fallback ID is generated instead.
   * Returns the persisted Employee Id, the internal empNumber and the ID source.
   */
  async createEmployee(employee) {
    for (let attempt = 1; attempt <= MAX_SYSTEM_ID_ATTEMPTS; attempt += 1) {
      if (attempt > 1) await this.open();
      const employeeId = await this.getGeneratedEmployeeId();
      await this.fillNames(employee);
      if (await this.trySave()) {
        return this.captureCreatedEmployee(employeeId, 'system');
      }
      this.log.warn(`Attempt ${attempt}/${MAX_SYSTEM_ID_ATTEMPTS}: generated Employee Id ${employeeId} already exists`);
    }

    const fallbackId = buildFallbackEmployeeId();
    this.log.warn(`System Employee Id kept colliding; using generated fallback ${fallbackId}`);
    await this.fillField(this.employeeIdInput, fallbackId, 'Employee Id');
    expect(await this.trySave(), `Fallback Employee Id ${fallbackId} should be accepted`).toBe(true);
    return this.captureCreatedEmployee(fallbackId, 'fallback');
  }

  async captureCreatedEmployee(employeeId, idSource) {
    await this.page.waitForURL(/\/pim\/viewPersonalDetails\/empNumber\/\d+/);
    const empNumber = this.page.url().match(/empNumber\/(\d+)/)[1];
    this.log.info(`Employee created: Employee Id=${employeeId} (${idSource}), empNumber=${empNumber}`);
    return { employeeId, empNumber, idSource };
  }
}

module.exports = { AddEmployeePage };
