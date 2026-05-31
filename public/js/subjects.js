async function loadSubjects() {
    try {
        const res = await fetch('/api/subjects', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!res.ok) throw new Error('Falha ao carregar disciplinas');
        const subjects = await res.json();

        const elSubjects = document.getElementById('subjects-count');
        if (elSubjects) elSubjects.textContent = subjects.length;

        const tbody = document.querySelector('#subjects-table tbody');
        if (tbody) {
            tbody.innerHTML = '';
            subjects.forEach(s => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
        <td>${s.name}</td>
        <td>${s.code || ''}</td>
        <td>${(s.teacher && s.teacher.user) ? s.teacher.user.name : 'Sem Professor'}</td>
        <td>
        <button onclick="editSubject('${s._id}')" class="btn btn-sm btn-info">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deleteSubject('${s._id}')">Apagar</button>
        </td>`;
                tbody.appendChild(tr);
            });
        }
    } catch (err) {
        console.error("Erro em loadSubjects:", err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const subjectForm = document.getElementById('createSubjectForm');
    if (subjectForm) {
        subjectForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const name = document.getElementById('subjectName').value;
            const code = document.getElementById('subjectCode').value;
            const id = document.getElementById('subjectId').value;
            const teacherId = document.getElementById('subjectTeacherSelect').value;

            const method = id ? 'PUT' : 'POST';
            const url = id ? `/api/subjects/${id}` : '/api/subjects';

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ name, code, teacherId })
                });

                if (!res.ok) {
                    const data = await res.json();
                    const errorMsg = data.message || "Erro desconhecido";
                    console.error("Falha na submissão da disciplina:", data);
                    alert(`Erro ao processar disciplina: ${errorMsg}`);
                    return;
                }

                alert(id ? "Disciplina atualizada com sucesso!" : "Disciplina criada com sucesso!");
                showDashboard();
                loadSubjects();
            } catch (err) {
                console.error(err);
                alert("Erro de servidor");
            }
        });
    }
});

async function editSubject(id) {
    try {
        const res = await fetch('/api/subjects', { headers: { 'Authorization': 'Bearer ' + token } });
        const subjects = await res.json();
        const subject = subjects.find(s => s._id === id);

        if (!subject) return;

        showSubjectForm();
        document.getElementById('subject-form-title').innerText = 'Editar Disciplina';
        document.getElementById('subjectId').value = subject._id;
        document.getElementById('subjectName').value = subject.name;
        document.getElementById('subjectCode').value = subject.code || '';

        await populateSubjectTeachers();
        if (subject.teacher) {
            document.getElementById('subjectTeacherSelect').value = subject.teacher._id || subject.teacher;
        }

    } catch (err) {
        console.error("Erro ao carregar disciplina para edição:", err);
    }
}

async function deleteSubject(id) {
    if (!confirm('Tem certeza que deseja apagar esta disciplina?')) return;

    try {
        const res = await fetch(`/api/subjects/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!res.ok) {
            const data = await res.json();
            alert(data.message || 'Erro ao apagar disciplina');
            return;
        }

        alert('Disciplina apagada com sucesso!');
        loadSubjects();
    } catch (err) {
        console.error(err);
        alert('Erro no servidor');
    }
}
