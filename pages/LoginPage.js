const { BasePage } = require('./BasePage');

class LoginPage extends BasePage {
  static PATH = '/web/index.php/auth/login';

  constructor(page) {
    super(page);
    this.usernameInput = page.locator('input[name="username"]');
    this.passwordInput = page.locator('input[name="password"]');
    this.loginButton = page.locator('button[type="submit"]');
  }

  async open() {
    await this.navigate(LoginPage.PATH);
  }

  async login(username, password) {
    this.log.info(`Logging in as "${username}"`);
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
    await this.page.waitForURL(/\/dashboard\/index/);
    await this.expectHeader('Dashboard');
    this.log.info('Login successful, dashboard loaded');
  }
}

module.exports = { LoginPage };
