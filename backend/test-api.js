const BASE_URL = 'http://127.0.0.1:5000/api';
const ADMIN_EMAIL = 'admin@123gmail.com';
const ADMIN_PASSWORD = 'admin@123';

async function runApiTests() {
  console.log('=== FISHING GEAR ECOMMERCE WEBSITE - API TEST SUITE ===\n');
  let token = '';
  let createdCategoryId = null;

  const logResult = (id, name, expected, actual, passed) => {
    const status = passed ? 'PASS' : 'FAIL';
    console.log(`[${status}] ${id} | ${name} -> Expected: ${expected}, Actual: ${actual}`);
  };

  try {
    // 1. Public GET categories
    const catRes = await fetch(`${BASE_URL}/categories`);
    logResult('API-01', 'GET /api/categories (Public)', 200, catRes.status, catRes.status === 200);

    // 2. Public GET products
    const prodRes = await fetch(`${BASE_URL}/products`);
    logResult('API-02', 'GET /api/products (Public)', 200, prodRes.status, prodRes.status === 200);

    // 3. Security test: Create category without JWT token
    const unauthRes = await fetch(`${BASE_URL}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category_name: 'Unauthorized Test' })
    });
    logResult('API-03', 'POST /api/categories (No Token)', 401, unauthRes.status, unauthRes.status === 401);

    // 4. Admin Login to obtain JWT token
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
    });
    const loginData = await loginRes.json();
    token = loginData.token;
    logResult('API-04', 'POST /api/auth/login (Admin)', 200, loginRes.status, loginRes.status === 200 && Boolean(token));

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    };

    // 5. Admin Create new category
    const createCatRes = await fetch(`${BASE_URL}/categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        category_name: 'Test Accessories ' + Date.now(),
        description: 'Automated verification category'
      })
    });
    const createCatData = await createCatRes.json();
    createdCategoryId = createCatData.category_id;
    logResult('API-05', 'POST /api/categories (Admin)', 201, createCatRes.status, createCatRes.status === 201);

    // 6. Admin Update product
    const updateProdRes = await fetch(`${BASE_URL}/products/1`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        category_id: 1,
        product_name: 'Shimano FX XT Carbon Spinning Rod 2.4m',
        description: 'Precision carbon spinning rod for freshwater and inshore angling',
        price: 68.50,
        stock_quantity: 25,
        image_url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80'
      })
    });
    logResult('API-06', 'PUT /api/products/1 (Admin)', 200, updateProdRes.status, updateProdRes.status === 200);

    // 7. Foreign key constraint check when deleting active category
    const delProtectedRes = await fetch(`${BASE_URL}/categories/1`, {
      method: 'DELETE',
      headers: authHeaders
    });
    logResult('API-07', 'DELETE /api/categories/1 (FK Guard)', 400, delProtectedRes.status, delProtectedRes.status === 400);

    // 8. Delete temporary test category
    if (createdCategoryId) {
      const delTestCatRes = await fetch(`${BASE_URL}/categories/${createdCategoryId}`, {
        method: 'DELETE',
        headers: authHeaders
      });
      logResult('API-08', `DELETE /api/categories/${createdCategoryId} (Cleanup)`, 200, delTestCatRes.status, delTestCatRes.status === 200);
    }

    console.log('\n=== ALL API TESTS COMPLETED ===');
  } catch (err) {
    console.error('Test execution failed:', err.message);
  }
}

runApiTests();