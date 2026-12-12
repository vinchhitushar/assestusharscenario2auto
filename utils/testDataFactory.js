/**
 * Builds unique employee data per run so the test never collides with
 * records other users create on the shared public demo instance.
 */
function uniqueSuffix() {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

function buildNewEmployee() {
  const suffix = uniqueSuffix();
  return {
    firstName: `Auto${suffix}`,
    middleName: 'QA',
    lastName: 'Lifecycle',
  };
}

function buildEmployeeUpdate() {
  const suffix = uniqueSuffix();
  return {
    firstName: `Updated${suffix}`,
    middleName: 'Edited',
    lastName: 'Lifecycle',
    otherId: `OID-${suffix}`.slice(0, 30),
    driversLicenseNumber: `DL-${suffix}`.slice(0, 30),
  };
}

/**
 * Unique 10-character Employee Id (OrangeHRM's maximum length), used only
 * when the system-generated ID collides on the shared demo instance.
 */
function buildFallbackEmployeeId() {
  return `${Date.now()}`.slice(-8) + `${Math.floor(Math.random() * 90) + 10}`;
}

module.exports = { buildNewEmployee, buildEmployeeUpdate, buildFallbackEmployeeId };
