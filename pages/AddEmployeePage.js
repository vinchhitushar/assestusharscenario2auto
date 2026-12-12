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
   * demo is shared, so the generated ID can already be taken: either claimed
   * concurrently (a reload yields a fresh ID) or stuck on an ID that another
   * user entered manually (a reload yields the same ID). The form is reopened
   * while it keeps producing new IDs; otherwise a unique fallback ID is used.
   * Returns the persisted Employee Id, the internal empNumber and the ID source.
   */
  async createEmployee(employee) {
    const rejectedIds = new Set();
    for (let attempt = 1; attempt <= MAX_SYSTEM_ID_ATTEMPTS; attempt += 1) {
      if (attempt > 1) await this.open();
      const employeeId = await this.getGeneratedEmployeeId();
      if (rejectedIds.has(employeeId)) {
        this.log.warn(`System keeps generating the taken Employee Id ${employeeId}`);
        break;
      }
      await this.fillNames(employee);
      if (await this.trySave()) {
        return this.captureCreatedEmployee(employeeId, 'system');
      }
      rejectedIds.add(employeeId);
      this.log.warn(`Attempt ${attempt}/${MAX_SYSTEM_ID_ATTEMPTS}: generated Employee Id ${employeeId} already exists`);
    }

    return this.createWithFallbackId(employee);
  }

  async createWithFallbackId(employee) {
    const fallbackId = buildFallbackEmployeeId();
    this.log.warn(`Using generated fallback Employee Id ${fallbackId}`);
    await this.fillNames(employee);
    await this.fillField(this.employeeIdInput, fallbackId, 'Employee Id');
    await expect(this.employeeIdError, 'Stale "already exists" error should clear for the new ID').toBeHidden();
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
