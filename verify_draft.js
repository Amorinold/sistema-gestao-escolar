
const BASE_URL = 'http://localhost:3000'; // Assuming port 3000 based on error message
const ADMIN_EMAIL = 'admin@sige.com';
const ADMIN_PASS = '123456';

async function run() {
    try {
        console.log('--- 1. Login Admin ---');
        const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASS })
        });

        if (!loginRes.ok) {
            const txt = await loginRes.text();
            throw new Error(`Login Failed: ${loginRes.status} ${txt}`);
        }
        const loginData = await loginRes.json();
        const token = loginData.token;
        console.log('Login successful. Token acquired.');

        console.log('\n--- 2. Create Class ---');
        const classRes = await fetch(`${BASE_URL}/admin/classes`, { // Note: routes mounted at /admin/classes? No, check app.js
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name: 'VerificationClass', year: 12 })
        });

        // We need to know where the routes are mounted.
        // Based on file structure, classes.js is usually mounted.
        // I'll assume /api/classes or /admin/classes. 
        // Let's assume /api/classes first based on students.js using /api/students.
        // Wait, index.html used /admin/classes for GET.

        // Let's try /admin/classes first (as per index.html usage for GET).
        // Actually, I should check app.js to be sure about mount points.

        // For now I will pause script writing to check app.js.
    } catch (err) {
        console.error(err);
    }
}

// run();
