
const BASE_URL = 'http://localhost:3000';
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
        const classRes = await fetch(`${BASE_URL}/api/classes`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name: 'VerificationClass', year: 12 })
        });

        let classId;
        if (classRes.status === 201) {
            const classData = await classRes.json();
            classId = classData._id;
            console.log('Class created:', classData.name, classId);
        } else {
            // If fails, maybe list classes and pick one
            console.log('Class creation failed or class exists? Status:', classRes.status);
            const listRes = await fetch(`${BASE_URL}/api/classes`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const classes = await listRes.json();
            if (classes.length > 0) {
                classId = classes[0]._id;
                console.log('Using existing class:', classes[0].name, classId);
            } else {
                throw new Error('No classes available.');
            }
        }

        console.log('\n--- 3. Create User (Student) ---');
        // Using api/users to create a student
        const studentEmail = `student_${Date.now()}@test.com`;
        const userRes = await fetch(`${BASE_URL}/api/users`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                name: 'Student Verification',
                email: studentEmail,
                password: '123',
                role: 'student'
            })
        });

        // Note: api/users calls res.redirect or render? 
        // routes/users.js calls res.redirect('/users?success...') on success for POST /
        // This is problematic for JSON API.
        // However, fetch follows redirects by default? 
        // And users.js:58: res.redirect('/users?success=...')
        // If it redirects to /users (which is /api/users GET), it returns JSON list.
        // So we might get the list of users back.

        let studentId;
        if (userRes.ok) {
            // We need to find the ID of the user we just created.
            console.log('User creation request OK.');
            const usersRes = await fetch(`${BASE_URL}/api/users`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const users = await usersRes.json();
            const createdUser = users.find(u => u.email === studentEmail);
            if (createdUser) {
                studentId = createdUser._id;
                console.log('User found:', createdUser.name, studentId);
            } else {
                throw new Error('User created but not found in list.');
            }
        } else {
            console.log('User creation failed?', userRes.status);
        }

        if (!studentId || !classId) {
            throw new Error('Missing studentId or classId');
        }

        console.log('\n--- 4. Enroll Student ---');
        const enrollRes = await fetch(`${BASE_URL}/api/students/enroll`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ userId: studentId, classId: classId })
        });

        if (enrollRes.ok) {
            const enrollData = await enrollRes.json();
            console.log('Enrollment successful:', enrollData);
        } else {
            throw new Error(`Enrollment failed: ${enrollRes.status} ${await enrollRes.text()}`);
        }

        console.log('\n--- 5. Verify Enrollment ---');
        const studentsRes = await fetch(`${BASE_URL}/api/students`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const students = await studentsRes.json();
        const enrolledStudent = students.find(s => s.userId._id === studentId || s.userId.email === studentEmail); // userId populated

        if (enrolledStudent) {
            console.log('Student found in Enrollment List:');
            console.log('User:', enrolledStudent.userId.name);
            console.log('Class:', enrolledStudent.classId ? enrolledStudent.classId.name : 'None');
            if (enrolledStudent.classId && enrolledStudent.classId._id === classId) {
                console.log('VERIFICATION PASSED: Student linked to correct class.');
            } else {
                console.error('VERIFICATION FAILED: Class mismatch.');
            }
        } else {
            console.error('VERIFICATION FAILED: Student not found in students list.');
        }

    } catch (err) {
        console.error('Verification Error:', err);
    }
}

run();
