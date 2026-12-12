const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage');

class PersonalDetailsPage extends BasePage {
  constructor(page) {
    super(page);
    this.personalDetailsForm = page.locator('.orangehrm-edit-employee-content form').first();
    this.employeeNameHeading = page.locator('.orangehrm-edit-employee-name h6');
    this.firstNameInput = this.personalDetailsForm.locator('input[name="firstName"]');
    this.middleNameInput = this.personalDetailsForm.locator('input[name="middleName"]');
    this.lastNameInput = this.personalDetailsForm.locator('input[name="lastName"]');
    this.employeeIdInput = this.inputByLabel('Employee Id', this.personalDetailsForm);
    this.otherIdInput = this.inputByLabel('Other Id', this.personalDetailsForm);
    this.driversLicenseInput = this.inputByLabel("Driver's License Number", this.personalDetailsForm);
    this.saveButton = this.personalDetailsForm.locator('button[type="submit"]');
  }

  async open(empNumber) {
    await this.navigate(`/web/index.php/pim/viewPersonalDetails/empNumber/${empNumber}`);
    await this.waitForDetailsLoaded();
  }

  /** The form is rendered empty first and populated by an API call. */
  async waitForDetailsLoaded() {
    await expect(this.firstNameInput).not.toHaveValue('');
    await expect(this.employeeIdInput).not.toHaveValue('');
  }

  async getDetails() {
    await this.waitForDetailsLoaded();
    return {
      firstName: await this.firstNameInput.inputValue(),
      middleName: await this.middleNameInput.inputValue(),
      lastName: await this.lastNameInput.inputValue(),
      employeeId: await this.employeeIdInput.inputValue(),
      otherId: await this.otherIdInput.inputValue(),
      driversLicenseNumber: await this.driversLicenseInput.inputValue(),
    };
  }

  async updateDetails({ firstName, middleName, lastName, otherId, driversLicenseNumber }) {
    await this.waitForDetailsLoaded();
    this.log.info('Updating personal details');
    await this.fillField(this.firstNameInput, firstName, 'First Name');
    await this.fillField(this.middleNameInput, middleName, 'Middle Name');
    await this.fillField(this.lastNameInput, lastName, 'Last Name');
    await this.fillField(this.otherIdInput, otherId, 'Other Id');
    await this.fillField(this.driversLicenseInput, driversLicenseNumber, "Driver's License Number");
    await this.saveButton.click();
    await this.expectToast('Successfully Updated');
  }
}

module.exports = { PersonalDetailsPage };
