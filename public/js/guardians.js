// --- LOGICA DE ENCARREGADO ---

async function loadGuardianDashboard() {
    try {
        const res = await fetch('/api/guardians/me', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (!res.ok) throw new Error('Não foi possível carregar perfil');

        const guardian = await res.json();

        const container = document.getElementById('guardian-children-list');
        if (!container) return;

        container.innerHTML = '';

        if (!guardian.students || guardian.students.length === 0) {
            container.innerHTML = '<p class="text-muted">Nenhum educando associado.</p>';
            return;
        }

        guardian.students.forEach(s => {
            const studentName = s.userId ? s.userId.name : 'Desconhecido';
            const className = s.classId ? s.classId.name : 'Sem Turma';

            const card = document.createElement('div');
            card.className = 'col-md-4 mb-3';
            card.innerHTML = `
                <div class="card shadow-sm h-100">
                    <div class="card-body">
                        <h5 class="card-title">${studentName}</h5>
                        <p class="card-text text-muted small">Turma: ${className}</p>
                        <button class="btn btn-sm btn-primary w-100" onclick="showChildDetails('${s._id}', '${studentName}')">
                            <i class="bi bi-eye"></i> Ver Desempenho
                        </button>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });

    } catch (err) {
        console.error(err);
    }
}

async function showChildDetails(studentId, name) {
    // Hidden standard student dashboards are reused for displaying child data
    document.getElementById('guardian-dashboard').style.display = 'none';
    document.getElementById('student-grades').style.display = 'block';
    document.getElementById('student-attendance').style.display = 'block';
    document.getElementById('student-materials').style.display = 'block';

    // Change Titles
    document.querySelector('#student-grades h4').textContent = `Notas de ${name}`;
    document.querySelector('#student-attendance h4').textContent = `Presenças de ${name}`;
    document.querySelector('#student-materials h4').textContent = `Materiais para ${name}`;

    // Update PDF button for this child
    const pdfBtn = document.querySelector('#student-grades button');
    if (pdfBtn) {
        pdfBtn.setAttribute('onclick', `downloadBoletim('${studentId}')`);
    }

    try {
        // Load Grades and Calculate Averages
        const resGrades = await fetch(`/api/guardians/students/${studentId}/grades`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const grades = await resGrades.json();

        // Agrupar por disciplina e trimestre para calcular médias
        const grouped = {};
        grades.forEach(g => {
            const subName = g.subject ? (g.subject.name || g.subject) : 'N/A';
            if (!grouped[subName]) grouped[subName] = { "1º Trimestre": [], "2º Trimestre": [], "3º Trimestre": [] };
            if (grouped[subName][g.term]) grouped[subName][g.term].push(g.score);
        });

        const tbodyGrades = document.getElementById('student-grades-tbody');
        tbodyGrades.innerHTML = '';

        for (const sub in grouped) {
            const terms = grouped[sub];
            const calcAvg = (arr) => arr.length > 0 ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '-';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${sub}</strong></td>
                <td class="text-center">${calcAvg(terms["1º Trimestre"])}</td>
                <td class="text-center">${calcAvg(terms["2º Trimestre"])}</td>
                <td class="text-center">${calcAvg(terms["3º Trimestre"])}</td>
            `;
            tbodyGrades.appendChild(tr);
        }

        // Load Attendance
        const resAtt = await fetch(`/api/guardians/students/${studentId}/attendance`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const records = await resAtt.json();
        const tbodyAtt = document.getElementById('student-attendance-tbody');
        tbodyAtt.innerHTML = '';
        records.forEach(r => {
            const tr = document.createElement('tr');
            const date = new Date(r.date).toLocaleDateString();
            let statusBadge = '';
            if (r.status === 'presente') statusBadge = '<span class="badge bg-success">Presente</span>';
            else if (r.status === 'ausente') statusBadge = '<span class="badge bg-danger">Ausente</span>';
            else statusBadge = '<span class="badge bg-warning text-dark">Justificado</span>';

            tr.innerHTML = `
                <td>${date}</td>
                <td>${r.subject ? r.subject.name : 'N/A'}</td>
                <td>${statusBadge}</td>
            `;
            tbodyAtt.appendChild(tr);
        });

        // Load Materials
        loadChildMaterials(studentId);

    } catch (err) {
        console.error(err);
    }
}

async function loadChildMaterials(studentId) {
    try {
        const res = await fetch(`/api/guardians/students/${studentId}/materials`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const materials = await res.json();
        const list = document.getElementById('student-materials-list');
        if (!list) return;

        list.innerHTML = '';

        if (materials.length === 0) {
            list.innerHTML = '<div class="col-12"><p class="text-muted">Nenhum material partilhado para esta turma.</p></div>';
            return;
        }

        materials.forEach(m => {
            const subName = m.subject ? m.subject.name : 'Geral';
            const teacherName = (m.teacher && m.teacher.user) ? m.teacher.user.name : 'Professor';

            const card = document.createElement('div');
            card.className = 'col-md-6 col-lg-4';
            card.innerHTML = `
                <div class="card h-100 border-0 shadow-sm material-card">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                             <span class="badge bg-light text-primary border">${subName}</span>
                             <small class="text-muted">${new Date(m.createdAt).toLocaleDateString()}</small>
                        </div>
                        <h6 class="card-title fw-bold mb-1">${m.title}</h6>
                        <p class="card-text small text-muted mb-3">${m.description || 'Sem descrição'}</p>
                        <div class="d-flex justify-content-between align-items-center mt-auto">
                            <span class="small text-muted"><i class="bi bi-person"></i> ${teacherName}</span>
                            <a href="${m.filePath}" class="btn btn-sm btn-outline-primary" download>
                                <i class="bi bi-download"></i> Baixar
                            </a>
                        </div>
                    </div>
                </div>
            `;
            list.appendChild(card);
        });
    } catch (err) {
        console.error(err);
    }
}

async function loadGuardianEnrollmentOptions() {
    try {
        // 1. Carregar Users (Guardians)
        const resUsers = await fetch('/api/users', { headers: { 'Authorization': 'Bearer ' + token } });
        const users = await resUsers.json();
        const guardianUsers = users.filter(u => u.role === 'guardian');

        const userSelect = document.getElementById('guardianUserSelect');
        if (userSelect) {
            userSelect.innerHTML = '<option value="" disabled selected>Selecione...</option>';
            guardianUsers.forEach(u => {
                const opt = document.createElement('option');
                opt.value = u._id;
                opt.textContent = `${u.name} (${u.email})`;
                userSelect.appendChild(opt);
            });
        }

        // 2. Carregar Estudantes
        const resStudents = await fetch('/api/students', { headers: { 'Authorization': 'Bearer ' + token } });
        const students = await resStudents.json();

        const studentSelect = document.getElementById('linkedStudentSelect');
        if (studentSelect) {
            studentSelect.innerHTML = '<option value="" disabled selected>Selecione...</option>';
            students.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s._id; // This is the Student record ID
                opt.textContent = s.userId ? s.userId.name : 'Unknown';
                studentSelect.appendChild(opt);
            });
        }

    } catch (err) {
        console.error("Erro ao carregar opções:", err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const linkForm = document.getElementById('createGuardianLinkForm');
    if (linkForm) {
        linkForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const userId = document.getElementById('guardianUserSelect').value;
            const studentId = document.getElementById('linkedStudentSelect').value;
            const phone = document.getElementById('guardianPhone').value;
            const relationship = document.getElementById('guardianRelationship').value;

            try {
                const res = await fetch('/api/guardians/enroll', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ userId, studentId, phone, relationship })
                });

                const data = await res.json();
                if (!res.ok) {
                    alert(data.message || 'Erro ao vincular');
                    return;
                }

                alert('Encarregado vinculado com sucesso!');
                showDashboard();
            } catch (err) {
                console.error(err);
                alert('Erro no servidor');
            }
        });
    }
});
