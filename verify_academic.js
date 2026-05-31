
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

        if (!loginRes.ok) throw new Error(`Login Failed: ${loginRes.status}`);
        const loginData = await loginRes.json();
        const adminToken = loginData.token;
        console.log('Admin Token acquired.');

        // 2. Create Subject (if not exists)
        console.log('\n--- 2. Create Subject ---');
        const subjectCode = `MAT${Date.now()}`;
        const subjectRes = await fetch(`${BASE_URL}/api/subjects`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${adminToken}`
            },
            body: JSON.stringify({
                name: 'Matemática Avançada ' + Date.now(),
                code: subjectCode,
                description: 'Advanced Math'
            })
        });

        let subjectId;
        if (subjectRes.ok) {
            const sub = await subjectRes.json();
            subjectId = sub._id;
            console.log('Subject Created:', sub.name);
        } else {
            console.log('Subject creation failed/exists, fetching list.');
            const list = await (await fetch(`${BASE_URL}/api/subjects`, { headers: { 'Authorization': `Bearer ${adminToken}` } })).json();
            if (list.length > 0) subjectId = list[0]._id;
            else throw new Error('No subjects available.');
        }

        // 3. Create/Get Teacher User
        console.log('\n--- 3. Create Teacher User ---');
        const teacherEmail = `teacher_${Date.now()}@sige.com`;
        const userRes = await fetch(`${BASE_URL}/api/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
            body: JSON.stringify({
                name: 'Teacher Test',
                email: teacherEmail,
                password: '123',
                role: 'teacher'
            })
        });

        let teacherUserId;
        if (userRes.ok) {
            const u = await userRes.json();
            teacherUserId = u.user._id;
            console.log('Teacher User Created:', teacherEmail);
        } else {
            throw new Error('Failed to create teacher user');
        }

        // 4. Create Teacher Profile (Link User to Subject)
        // We need to check routes/teachers.js POST method. It usually takes user ID and subject.
        // routes/teachers.js: POST / (admin only)
        console.log('\n--- 4. Create Teacher Profile ---');
        const teacherProfileRes = await fetch(`${BASE_URL}/api/teachers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
            body: JSON.stringify({
                userId: teacherUserId,
                subjectId: subjectId
            })
        });

        let teacherId; // This is the Teacher Model ID
        if (teacherProfileRes.ok) {
            const t = await teacherProfileRes.json();
            teacherId = t._id;
            console.log('Teacher Profile Created:', teacherId);
        } else {
            console.log('Teacher Profile creation failed:', await teacherProfileRes.text());
            // Attempt to find if already exists (unlikely given new user)
        }

        // 5. Create Student (User + Profile) + Enroll in Class
        // Reuse existing class or create one
        console.log('\n--- 5. Setup Student ---');
        const classRes = await fetch(`${BASE_URL}/api/classes`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
        const classes = await classRes.json();
        let classId = classes.length > 0 ? classes[0]._id : null;
        if (!classId) {
            // Create class
            const cRes = await fetch(`${BASE_URL}/api/classes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
                body: JSON.stringify({ name: '12B', year: 12 })
            });
            const c = await cRes.json();
            classId = c._id;
        }

        // Create Student User
        const studentEmail = `student_${Date.now()}@sige.com`;
        const stuUserRes = await fetch(`${BASE_URL}/api/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
            body: JSON.stringify({ name: 'Student Ack', email: studentEmail, password: '123', role: 'student' })
        });
        const stuUser = await stuUserRes.json();
        const studentUserId = stuUser.user._id;

        // Enroll
        const enrollRes = await fetch(`${BASE_URL}/api/students/enroll`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
            body: JSON.stringify({ userId: studentUserId, classId: classId })
        });
        const enrollData = await enrollRes.json();
        console.log('Enrollment Response:', JSON.stringify(enrollData, null, 2));

        if (!enrollRes.ok) {
            throw new Error(`Enrollment Failed: ${enrollRes.status} ${enrollData.message}`);
        }

        const studentProfileId = enrollData.student._id;
        console.log('Student Enrolled:', studentProfileId);

        // 6. Login as Teacher
        console.log('\n--- 6. Login as Teacher & Add Grade ---');
        const teacherLogin = await fetch(`${BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: teacherEmail, password: '123' })
        });
        const teacherToken = (await teacherLogin.json()).token;

        // Add Grade
        const gradeRes = await fetch(`${BASE_URL}/api/grades`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${teacherToken}` },
            body: JSON.stringify({
                studentId: studentProfileId,
                subjectId: subjectId,
                teacherId: teacherId, // teacher model id
                score: 18,
                term: '1º Trimestre'
            })
        });

        if (gradeRes.ok) console.log('Grade Added successfully.');
        else console.error('Grade Add Failed:', await gradeRes.text());

        // Add Attendance
        const attRes = await fetch(`${BASE_URL}/api/attendance`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${teacherToken}` },
            body: JSON.stringify({
                studentId: studentProfileId,
                subjectId: subjectId,
                teacherId: teacherId,
                date: new Date().toISOString(),
                status: 'presente'
            })
        });

        if (attRes.ok) console.log('Attendance Added successfully.');
        else console.error('Attendance Add Failed:', await attRes.text());

        // 7. Login as Student and Verify
        console.log('\n--- 7. Login as Student & Verify ---');
        const stuLogin = await fetch(`${BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: studentEmail, password: '123' })
        });
        const stuToken = (await stuLogin.json()).token;

        // Get My Grades
        // First get my profile id call (simulated frontend logic)
        const meRes = await fetch(`${BASE_URL}/api/students/me`, { headers: { 'Authorization': `Bearer ${stuToken}` } });
        const meData = await meRes.json();
        const studentProfileIdVerify = meData.studentProfile._id;

        const myGradesRes = await fetch(`${BASE_URL}/api/grades/student/${studentProfileIdVerify}`, { headers: { 'Authorization': `Bearer ${stuToken}` } });
        const myGrades = await myGradesRes.json();

        if (myGrades.length > 0 && myGrades[0].score === 18) {
            console.log('VERIFICATION PASSED: Student sees correct grade.');
        } else {
            console.error('VERIFICATION FAILED: Grade not found or incorrect.', myGrades);
        }

        const myAttRes = await fetch(`${BASE_URL}/api/attendance/student/${studentProfileIdVerify}`, { headers: { 'Authorization': `Bearer ${stuToken}` } });
        const myAtt = await myAttRes.json();

        if (myAtt.length > 0 && myAtt[0].status === 'presente') {
            console.log('VERIFICATION PASSED: Student sees correct attendance.');
        } else {
            console.error('VERIFICATION FAILED: Attendance not found.', myAtt);
        }

    } catch (err) {
        console.error('Test Failed:', err);
    }
}

run();
