async function loadStudents() {
    try {
        const res = await fetch('/api/students', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const students = await res.json();

        const tbody = document.querySelector('#students-table tbody');
        if (tbody) {
            tbody.innerHTML = '';
            students.forEach(student => {
                // student.userId populated, student.classId populated
                const name = student.userId ? student.userId.name : 'Unknown User';
                const email = student.userId ? student.userId.email : 'No Email';
                const className = student.classId ? student.classId.name : 'Sem Turma';

                const tr = document.createElement('tr');
                tr.innerHTML = `
             <td>${name}</td>
             <td>${email}</td>
             <td>${className}</td>
             <td>
               <button onclick="editStudent('${student._id}')" class="btn btn-sm btn-info">Editar</button>
             </td>
           `;
                tbody.appendChild(tr);
            });
        }
    } catch (err) {
        console.error(err);
    }
}

async function loadEnrollmentOptions() {
    try {
        // 1. Carregar Users (Students)
        const resUsers = await fetch('/api/users', { headers: { 'Authorization': 'Bearer ' + token } });
        const users = await resUsers.json();
        const studentUsers = users.filter(u => u.role === 'student');

        const userSelect = document.getElementById('enrollUserSelect');
        if (userSelect) {
            userSelect.innerHTML = '<option value="" disabled selected>Selecione...</option>';
            studentUsers.forEach(u => {
                const opt = document.createElement('option');
                opt.value = u._id;
                opt.textContent = `${u.name} (${u.email})`;
                userSelect.appendChild(opt);
            });
        }

        // 2. Carregar Turmas
        const resClasses = await fetch('/api/classes', { headers: { 'Authorization': 'Bearer ' + token } });
        // Note: ensuring we use the correct API endpoint
        const classes = await resClasses.json();

        const classSelect = document.getElementById('enrollClassSelect');
        if (classSelect) {
            classSelect.innerHTML = '<option value="" disabled selected>Selecione...</option>';
            classes.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c._id;
                opt.textContent = `${c.name} - ${c.year}º Ano`;
                classSelect.appendChild(opt);
            });
        }

    } catch (err) {
        console.error("Erro ao carregar opções:", err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const enrollForm = document.getElementById('createEnrollForm');
    if (enrollForm) {
        enrollForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const userId = document.getElementById('enrollUserSelect').value;
            const classId = document.getElementById('enrollClassSelect').value;
            const id = document.getElementById('enrollmentId').value;

            const method = id ? 'PUT' : 'POST';
            const url = id ? `/api/students/${id}` : '/api/students/enroll';

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ userId, classId })
                });

                const data = await res.json();
                if (!res.ok) {
                    alert(data.message || 'Erro ao processar matrícula');
                    return;
                }

                alert(id ? 'Matrícula atualizada com sucesso!' : 'Aluno matriculado com sucesso!');
                showDashboard();
                loadStudents();
            } catch (err) {
                console.error(err);
                alert('Erro no servidor');
            }
        });
    }
});

async function editStudent(id) {
    try {
        const res = await fetch('/api/students', { headers: { 'Authorization': 'Bearer ' + token } });
        const students = await res.json();
        const student = students.find(s => s._id === id);

        if (!student) return;

        showEnrollForm();
        document.getElementById('enroll-form-title').innerText = 'Editar Matrícula';
        document.getElementById('enrollmentId').value = student._id;

        // Populate options first if needed
        await loadEnrollmentOptions();

        document.getElementById('enrollUserSelect').value = student.userId._id || student.userId;
        document.getElementById('enrollClassSelect').value = student.classId ? (student.classId._id || student.classId) : '';

        // Disable user selection in edit mode to avoid changing the profile linkage
        document.getElementById('enrollUserSelect').disabled = true;

    } catch (err) {
        console.error("Erro ao carregar matrícula para edição:", err);
    }
}
