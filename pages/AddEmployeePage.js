const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage');

class AddEmployeePage extends BasePage {
  static PATH = '/web/index.php/pim/addEmployee';

  constructor(page) {
    super(page);
    this.firstNameInput = page.locator('input[name="firstName"]');
    this.middleNameInput = page.locator('input[name="middleName"]');
    this.lastNameInput = page.locator('input[name="lastName"]');
    this.employeeIdInput = this.inputByLabel('Employee Id');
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

  /**
   * Fills the form, saves it and returns the persisted employee identity:
   * the generated Employee Id and the internal empNumber from the URL.
   */
  async createEmployee({ firstName, middleName, lastName }) {
    const employeeId = await this.getGeneratedEmployeeId();
    await this.fillField(this.firstNameInput, firstName, 'First Name');
    await this.fillField(this.middleNameInput, middleName, 'Middle Name');
    await this.fillField(this.lastNameInput, lastName, 'Last Name');
    await this.saveButton.click();
    await this.expectToast('Successfully Saved');
    await this.page.waitForURL(/\/pim\/viewPersonalDetails\/empNumber\/\d+/);
    const empNumber = this.page.url().match(/empNumber\/(\d+)/)[1];
    this.log.info(`Employee created: Employee Id=${employeeId}, empNumber=${empNumber}`);
    return { employeeId, empNumber };
  }
}

module.exports = { AddEmployeePage };
