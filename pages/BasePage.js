const { expect } = require('@playwright/test');
const { createLogger } = require('../utils/logger');

/**
 * Shared behaviour for every OrangeHRM page: navigation, label-based
 * field lookup and toast confirmation. Relies on Playwright auto-waiting
 * and web-first assertions instead of fixed sleeps.
 */
class BasePage {
  constructor(page) {
    this.page = page;
    this.log = createLogger(this.constructor.name);
    this.breadcrumbHeader = page.locator('.oxd-topbar-header-breadcrumb');
    this.toast = page.locator('.oxd-toast');
  }

  async navigate(path) {
    this.log.info(`Navigating to ${path}`);
    await this.page.goto(path);
  }

  /**
   * OrangeHRM inputs have no name/id; they are located through the label
   * of their enclosing .oxd-input-group (exact text match).
   */
  inputByLabel(label, scope = this.page) {
    return scope.locator(`.oxd-input-group:has(label:text-is("${label}")) input`);
  }

  async fillField(locator, value, fieldName) {
    this.log.info(`Filling "${fieldName}" with "${value}"`);
    await locator.fill(value);
    await expect(locator).toHaveValue(value);
  }

  async expectToast(message) {
    this.log.info(`Waiting for toast "${message}"`);
    await expect(this.toast.filter({ hasText: message })).toBeVisible();
  }

  async expectHeader(text) {
    await expect(this.breadcrumbHeader).toContainText(text);
  }
}

module.exports = { BasePage };
