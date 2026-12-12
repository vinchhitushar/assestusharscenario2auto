const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage');

const EMPLOYEES_API = '/api/v2/pim/employees';

/** Column positions in the PIM employee list table (1-based for nth-child). */
const COLUMN = {
  ID: 2,
  FIRST_MIDDLE_NAME: 3,
  LAST_NAME: 4,
};

class EmployeeListPage extends BasePage {
  static PATH = '/web/index.php/pim/viewEmployeeList';

  constructor(page) {
    super(page);
    this.employeeIdFilter = this.inputByLabel('Employee Id');
    this.searchButton = page.locator('.oxd-table-filter button[type="submit"]');
    this.recordCountLabel = page.locator('.orangehrm-horizontal-padding .oxd-text--span');
    this.tableRows = page.locator('.oxd-table-body .oxd-table-row');
    this.confirmDeleteButton = page.getByRole('button', { name: 'Yes, Delete' });
  }

  async open() {
    await this.navigate(EmployeeListPage.PATH);
    await this.expectHeader('PIM');
  }

  /**
   * Searches by Employee Id and waits for the list API response so the
   * table reflects the new filter rather than the previous results.
   */
  async searchByEmployeeId(employeeId) {
    await this.fillField(this.employeeIdFilter, employeeId, 'Employee Id filter');
    this.log.info(`Searching employee list by Employee Id ${employeeId}`);
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes(`${EMPLOYEES_API}?`) && res.request().method() === 'GET',
      ),
      this.searchButton.click(),
    ]);
    expect(response.ok(), 'Employee search API should respond successfully').toBeTruthy();
    await expect(this.recordCountLabel).toHaveText(/Records? Found/);
    this.log.info(`Search result: ${await this.recordCountLabel.innerText()}`);
  }

  rowByEmployeeId(employeeId) {
    return this.tableRows.filter({
      has: this.page.locator(`.oxd-table-cell:nth-child(${COLUMN.ID})`, {
        hasText: new RegExp(`^\\s*${employeeId}\\s*$`),
      }),
    });
  }

  cellText(row, column) {
    return row.locator(`.oxd-table-cell:nth-child(${column})`).innerText();
  }

  async getRowData(employeeId) {
    const row = this.rowByEmployeeId(employeeId);
    await expect(row).toHaveCount(1);
    return {
      employeeId: (await this.cellText(row, COLUMN.ID)).trim(),
      firstAndMiddleName: (await this.cellText(row, COLUMN.FIRST_MIDDLE_NAME)).trim(),
      lastName: (await this.cellText(row, COLUMN.LAST_NAME)).trim(),
    };
  }

  async getRecordCountText() {
    return (await this.recordCountLabel.innerText()).trim();
  }

  async getRowCount() {
    return this.tableRows.count();
  }

  async deleteEmployee(employeeId) {
    const row = this.rowByEmployeeId(employeeId);
    await expect(row).toHaveCount(1);
    this.log.info(`Deleting employee with Employee Id ${employeeId}`);
    await row.locator('button:has(i.bi-trash)').click();
    const [response] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes(EMPLOYEES_API) && res.request().method() === 'DELETE',
      ),
      this.confirmDeleteButton.click(),
    ]);
    expect(response.ok(), 'Employee delete API should respond successfully').toBeTruthy();
    await this.expectToast('Successfully Deleted');
    this.log.info(`Employee ${employeeId} deleted`);
  }
}

module.exports = { EmployeeListPage };
