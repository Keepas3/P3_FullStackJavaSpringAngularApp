const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const path = require('node:path');

// Run against a disposable Spring Boot database only. The test creates accounts and orders.
async function checkoutTest(origin) {
  const browser = await chromium.launch({ channel: 'chrome' });
  const root = path.resolve('frontend/dist/frontend/browser');
  const password = randomUUID();
  const email = randomUUID() + '@example.com';

  async function shop() {
    const page = await browser.newPage();
    page.setDefaultTimeout(8000);
    // Serve the production Angular build locally. All API requests reach Spring Boot.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname.startsWith('/api/')) return route.continue();
      const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
      return file.startsWith(root + path.sep) ? route.fulfill({ path: file }) : route.abort();
    });
    await page.goto(origin);
    await page.locator('.combo button').waitFor();
    return page;
  }

  async function api(page, method, endpoint, status, data) {
    const csrf = (await page.context().cookies()).find(cookie => cookie.name === 'XSRF-TOKEN');
    const result = await page.request.fetch(origin + '/api/' + endpoint, {
      method, data, headers: { 'X-XSRF-TOKEN': csrf.value },
    });
    assert.equal(result.status(), status, method + ' ' + endpoint + ' returned ' + result.status());
    if (status === 200) return result.json();
  }

  async function checkout(page, registered) {
    await page.locator('.combo button').click();
    await page.locator('.cart-link').click();
    await page.getByText('View cart').click();
    if (registered) {
      await page.getByText('Account checkout').click();
      await page.locator('#login-email').fill(email);
      await page.locator('#password').fill(password);
      await page.locator('form button').click();
      await page.getByText(email).waitFor();
    } else {
      await page.getByText('Continue as guest').click();
      await page.locator('#email').fill('guest@example.com');
    }
    const endpoint = origin + '/api/orders' + (registered ? '' : '/guest');
    const posted = page.waitForResponse(r => r.url() === endpoint && r.request().method() === 'POST');
    await page.getByText('Place order', { exact: true }).click();
    const response = await posted;
    assert.equal(response.status(), 201);
    const order = await response.json();
    await page.getByText('Order #' + order.orderId, { exact: true }).waitFor();
    assert.equal(order.items.length, 3);
    assert.equal(order.totalPrice, 18.48);
    assert.equal(await page.locator('.total strong').last().innerText(), '$18.48');
    assert.ok(await page.locator('.time').innerText());
    assert.match(await page.locator('.cart-link').innerText(), /Cart \(0\)/);
    return order.orderId;
  }

  try {
    const guest = await shop();
    const guestId = await checkout(guest, false);
    const owner = await shop();
    await api(owner, 'POST', 'register', 201, { name: 'Order Tester', email, password });
    const id = await checkout(owner, true);
    assert.notEqual(id, guestId);
    assert.deepEqual((await api(owner, 'GET', 'orders', 200)).map(o => o.orderId), [id]);
    const order = 'orders/' + id;
    const edit = { items: [{ itemId: 4, quantity: 2 }] };
    await api(guest, 'POST', 'orders', 401, edit);
    await api(owner, 'GET', 'orders/' + guestId, 404);
    const other = { name: 'Other Customer', email: randomUUID() + '@example.com', password };
    await api(guest, 'POST', 'register', 201, other);
    await api(guest, 'POST', 'login', 200, { email: other.email, password });
    await api(guest, 'GET', order, 404);
    await api(guest, 'PUT', order, 404, edit);
    await api(guest, 'DELETE', order, 404);
    await api(owner, 'PUT', order, 400, { items: [] });
    await api(owner, 'PUT', order, 404, { items: [{ itemId: -1, quantity: 1 }] });
    assert.equal((await api(owner, 'GET', order, 200)).items.length, 3);
    assert.equal((await api(owner, 'PUT', order, 200, edit)).totalPrice, 7);
    assert.equal((await api(owner, 'GET', order, 200)).items[0].quantity, 2);
    await api(owner, 'DELETE', order, 204);
    assert.equal((await api(owner, 'GET', order, 200)).status, 'Cancelled');
    await api(owner, 'PUT', order, 409, edit);
    await api(owner, 'DELETE', order, 409);
    console.log('Guest and registered checkout, ownership, edits and cancellation passed.');
  } finally {
    await browser.close();
  }
}

module.exports = checkoutTest;
