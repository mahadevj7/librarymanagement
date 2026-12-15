const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const { handler: netlifyHandler } = require('../../netlify/functions/api');
const {
  FINE_PER_DAY,
  checkMemberEligibility,
  generateMemberId,
  getAccruedFine,
  getEffectiveLoanStatus,
  getOverdueDays,
} = require('../src/utils/libraryRules');

test('checkMemberEligibility blocks suspended, fined > ₹100, and >= 3 active loans', () => {
  assert.equal(
    checkMemberEligibility({ status: 'active', totalUnpaidFines: 100, activeLoansCount: 2 }).eligible,
    true
  );

  const suspended = checkMemberEligibility({
    status: 'suspended',
    totalUnpaidFines: 0,
    activeLoansCount: 0,
  });
  assert.equal(suspended.eligible, false);
  assert.match(suspended.reasons[0], /suspended/i);

  const highFines = checkMemberEligibility({
    status: 'active',
    totalUnpaidFines: 110,
    activeLoansCount: 1,
  });
  assert.equal(highFines.eligible, false);
  assert.match(highFines.reasons[0], /fines/i);

  const maxedLoans = checkMemberEligibility({
    status: 'active',
    totalUnpaidFines: 0,
    activeLoansCount: 3,
  });
  assert.equal(maxedLoans.eligible, false);
  assert.match(maxedLoans.reasons[0], /maximum of 3/i);
});

test('overdue days and ₹10/day fine calculation work accurately', () => {
  const ref = new Date('2026-12-15T12:00:00Z');
  const duePast3Days = new Date('2026-12-12T12:00:00Z');
  const dueFuture = new Date('2026-12-20T12:00:00Z');

  assert.equal(getOverdueDays(duePast3Days, ref), 3);
  assert.equal(getOverdueDays(dueFuture, ref), 0);

  const overdueLoan = { status: 'issued', dueDate: duePast3Days };
  assert.equal(getEffectiveLoanStatus(overdueLoan, ref), 'overdue');
  assert.equal(getAccruedFine(overdueLoan, ref), 3 * FINE_PER_DAY);
  assert.equal(getAccruedFine(overdueLoan, ref, 25), 75);

  const customEligible = checkMemberEligibility(
    { status: 'active', totalUnpaidFines: 150, activeLoansCount: 4 },
    { maxActiveLoans: 5, maxUnpaidFinesLimit: 200 }
  );
  assert.equal(customEligible.eligible, true);

  const returnedLoan = { status: 'returned', dueDate: duePast3Days, fineAmount: 50 };
  assert.equal(getEffectiveLoanStatus(returnedLoan, ref), 'returned');
  assert.equal(getAccruedFine(returnedLoan, ref), 50);

  assert.match(generateMemberId('admin'), /^LIB-ADM-\d{4}$/);
  assert.match(generateMemberId('member'), /^LIB-\d{4}-\d{4}$/);
});

test('Express app serves /api/health and handles 404 and unconfigured routes cleanly', async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.service, 'athenaeum-lms-backend');

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.equal(notFoundRes.status, 404);

    const booksRes = await fetch(`${baseUrl}/api/books`);
    assert.ok([200, 503].includes(booksRes.status));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Netlify Function handler serves /api/health and /.netlify/functions/api/health', async () => {
  for (const path of ['/api/health', '/.netlify/functions/api/health']) {
    const res = await netlifyHandler(
      {
        httpMethod: 'GET',
        path,
        headers: {},
        queryStringParameters: {},
      },
      {}
    );
    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.ok, true);
    assert.equal(body.service, 'athenaeum-lms-backend');
  }
});
