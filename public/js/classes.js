async function loadClasses() {
    try {
        const res = await fetch('/api/classes', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!res.ok) throw new Error('Falha ao carregar turmas');
        const classes = await res.json();

        const elClasses = document.getElementById('classes-count');
        if (elClasses) elClasses.textContent = classes.length;

        const tbody = document.querySelector('#classes-table tbody');
        if (tbody) {
            tbody.innerHTML = '';
            classes.forEach(c => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
        <td>${c.name}</td>
        <td>${c.year}</td>
        <td>
            <button onclick="manageClassSubjects('${c._id}')" class="btn btn-sm btn-warning"> <i class="bi bi-book"></i> Gerir</button>
            <button onclick="editClass('${c._id}')" class="btn btn-sm btn-info">Editar</button>
            <button onclick="deleteClass('${c._id}')" class="btn btn-sm btn-danger">Apagar</button>
        </td>`;
                tbody.appendChild(tr);
            });
        }
    } catch (err) {
        console.error("Erro em loadClasses:", err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const classForm = document.getElementById('createClassForm');
    if (classForm) {
        classForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const name = document.getElementById('className').value;
            const year = document.getElementById('classYear').value;
            const id = document.getElementById('classId').value;

            const method = id ? 'PUT' : 'POST';
            const url = id ? `/api/classes/${id}` : '/api/classes';

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ name, year })
                });

                if (!res.ok) {
                    const data = await res.json();
                    alert(data.message || "Erro ao processar turma");
                    return;
                }

                alert(id ? "Turma atualizada com sucesso!" : "Turma criada com sucesso!");
                showDashboard();
                loadClasses();
            } catch (err) {
                console.error(err);
                alert("Erro de servidor");
            }
        });
    }
});

async function editClass(id) {
    try {
        const res = await fetch('/api/classes', { headers: { 'Authorization': 'Bearer ' + token } });
        const classes = await res.json();
        const classObj = classes.find(c => c._id === id);

        if (!classObj) return;

        showClassForm();
        document.getElementById('class-form-title').innerText = 'Editar Turma';
        document.getElementById('classId').value = classObj._id;
        document.getElementById('className').value = classObj.name;
        document.getElementById('classYear').value = classObj.year;

    } catch (err) {
        console.error("Erro ao carregar turma para edição:", err);
    }
}

async function deleteClass(id) {
    if (!confirm('Tem a certeza que deseja apagar esta turma? Os alunos perderão o vínculo com ela.')) {
        return;
    }

    try {
        const res = await fetch(`/api/classes/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        const data = await res.json();

        if (res.ok) {
            alert(data.message || 'Turma removida com sucesso');
            loadClasses(); // Recarrega a lista
            if (typeof loadStudents === 'function') loadStudents(); // Recarrega alunos se a função existir no escopo
        } else {
            alert(data.message || 'Erro ao remover turma');
        }
    } catch (err) {
        console.error('Erro ao apagar turma:', err);
        alert('Erro de conexão ao servidor');
    }
}

async function manageClassSubjects(classId) {
    try {
        const res = await fetch(`/api/classes`, { headers: { 'Authorization': 'Bearer ' + token } });
        const classes = await res.json();
        const classObj = classes.find(c => c._id === classId);
        if (!classObj) return;

        showClassSubjectsManager();
        document.getElementById('manage-class-title').innerText = `Gerir Disciplinas - ${classObj.name}`;
        document.getElementById('manageClassId').value = classId;

        // Populate selects
        await populateManagementSelects();

        // Load assignments table
        loadAssignmentsTable(classObj);

    } catch (err) {
        console.error("Erro ao gerir disciplinas:", err);
    }
}

async function populateManagementSelects() {
    // Disciplinas
    const resSubs = await fetch('/api/subjects', { headers: { 'Authorization': 'Bearer ' + token } });
    const subjects = await resSubs.json();
    const subSelect = document.getElementById('assignSubjectSelect');
    subSelect.innerHTML = '<option value="">Selecione...</option>';
    subjects.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s._id;
        opt.textContent = s.name;
        subSelect.appendChild(opt);
    });

    // Professores
    const resTeachers = await fetch('/api/teachers', { headers: { 'Authorization': 'Bearer ' + token } });
    const teachers = await resTeachers.json();
    const teachSelect = document.getElementById('assignTeacherSelect');
    teachSelect.innerHTML = '<option value="">Selecione...</option>';
    teachers.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t._id;
        opt.textContent = t.user ? t.user.name : 'Unknown';
        teachSelect.appendChild(opt);
    });
}

function loadAssignmentsTable(classObj) {
    const tbody = document.querySelector('#class-assignments-table tbody');
    tbody.innerHTML = '';
    if (classObj.teachers && classObj.teachers.length > 0) {
        classObj.teachers.forEach(pair => {
            const tr = document.createElement('tr');
            // Tenta pegar o nome do utilizador populado
            let tName = 'N/A';
            if (pair.teacher) {
                if (pair.teacher.user && pair.teacher.user.name) {
                    tName = pair.teacher.user.name;
                } else if (pair.teacher.name) {
                    tName = pair.teacher.name; // Caso o model mude ou dados parciais
                }
            }

            tr.innerHTML = `
                <td>${pair.subject ? pair.subject.name : 'N/A'}</td>
                <td>${tName}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="removeAssignment('${classObj._id}', '${pair._id}')">Remover</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center">Nenhuma disciplina atribuída</td></tr>';
    }
}

async function removeAssignment(classId, pairId) {
    if (!confirm('Tem certeza que deseja remover esta disciplina da turma?')) return;
    try {
        const res = await fetch(`/api/classes/${classId}/remove-teacher/${pairId}`, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (res.ok) {
            alert('Atribuição removida');
            // Refresh
            const resUpdated = await fetch(`/api/classes`, { headers: { 'Authorization': 'Bearer ' + token } });
            const classes = await resUpdated.json();
            const classObj = classes.find(c => c._id === classId);
            loadAssignmentsTable(classObj);
        }
    } catch (err) {
        console.error(err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const assignForm = document.getElementById('assignSubjectForm');
    if (assignForm) {
        assignForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const classId = document.getElementById('manageClassId').value;
            const teacherId = document.getElementById('assignTeacherSelect').value;
            const subjectId = document.getElementById('assignSubjectSelect').value;

            try {
                const res = await fetch(`/api/classes/${classId}/add-teacher`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ teacherId, subjectId })
                });

                if (res.ok) {
                    alert('Disciplina adicionada com sucesso');
                    // Refresh table
                    const resUpdated = await fetch(`/api/classes`, { headers: { 'Authorization': 'Bearer ' + token } });
                    const classes = await resUpdated.json();
                    const classObj = classes.find(c => c._id === classId);
                    loadAssignmentsTable(classObj);
                } else {
                    const data = await res.json();
                    alert(data.message || 'Erro ao adicionar');
                }
            } catch (err) {
                console.error(err);
            }
        });
    }
});
