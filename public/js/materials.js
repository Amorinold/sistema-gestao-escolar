// --- LOGICA DE MATERIAIS DE ESTUDO ---

function showMaterialForm() {
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('material-form').style.display = 'block';
    loadUploadMatClasses();
}

async function loadUploadMatClasses() {
    try {
        const res = await fetch('/api/classes', { headers: { 'Authorization': 'Bearer ' + token } });
        const classes = await res.json();
        const select = document.getElementById('uploadMatClassSelect');
        const filterSelect = document.getElementById('materialClassSelect');

        [select, filterSelect].forEach(sel => {
            if (sel) {
                sel.innerHTML = '<option value="" selected disabled>Selecione a Turma</option>';
                classes.forEach(c => {
                    const opt = document.createElement('option');
                    opt.value = c._id;
                    opt.textContent = c.name;
                    sel.appendChild(opt);
                });
            }
        });
    } catch (err) { console.error(err); }
}

async function loadUploadMatSubjects() {
    const classId = document.getElementById('uploadMatClassSelect').value;
    try {
        const res = await fetch('/api/subjects', { headers: { 'Authorization': 'Bearer ' + token } });
        const subjects = await res.json();
        const select = document.getElementById('uploadMatSubjectSelect');
        select.innerHTML = '<option value="" selected disabled>Selecione a Disciplina</option>';
        select.disabled = false;

        subjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s._id;
            opt.textContent = `${s.name} (${s.code})`;
            select.appendChild(opt);
        });
    } catch (err) { console.error(err); }
}

async function loadMaterialSubjects() {
    const classId = document.getElementById('materialClassSelect').value;
    try {
        const res = await fetch('/api/subjects', { headers: { 'Authorization': 'Bearer ' + token } });
        const subjects = await res.json();
        const select = document.getElementById('materialSubjectSelect');
        select.innerHTML = '<option value="" selected disabled>Selecione a Disciplina</option>';
        select.disabled = false;

        subjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s._id;
            opt.textContent = `${s.name} (${s.code})`;
            select.appendChild(opt);
        });
    } catch (err) { console.error(err); }
}

document.getElementById('uploadMaterialForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const teacherId = await getTeacherId();
    if (!teacherId) return alert('Perfil de professor não encontrado.');

    const formData = new FormData();
    formData.append('title', document.getElementById('materialTitle').value);
    formData.append('description', document.getElementById('materialDescription').value);
    formData.append('subjectId', document.getElementById('uploadMatSubjectSelect').value);
    formData.append('teacherId', teacherId);
    formData.append('file', document.getElementById('materialFile').files[0]);

    try {
        const res = await fetch('/api/materials/upload', {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + token },
            body: formData
        });

        if (res.ok) {
            alert('Material carregado com sucesso!');
            showDashboard();
        } else {
            alert('Erro ao carregar ficheiro.');
        }
    } catch (err) { console.error(err); }
});

async function loadMaterials() {
    const subjectId = document.getElementById('materialSubjectSelect').value;
    if (!subjectId) return;

    try {
        const res = await fetch(`/api/materials/subject/${subjectId}`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const materials = await res.json();
        const tbody = document.querySelector('#teacher-materials-table tbody');
        tbody.innerHTML = '';

        materials.forEach(m => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${m.title}</td>
                <td><a href="${m.filePath}" target="_blank">${m.fileName}</a></td>
                <td>${new Date(m.createdAt).toLocaleDateString()}</td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="deleteMaterial('${m._id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) { console.error(err); }
}

async function deleteMaterial(id) {
    if (!confirm('Tem a certeza que deseja remover este material?')) return;
    try {
        const res = await fetch(`/api/materials/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (res.ok) {
            loadMaterials();
        }
    } catch (err) { console.error(err); }
}

async function loadStudentMaterials() {
    try {
        // Para simplificar, vamos listar materiais de todas as disciplinas em que o aluno está inscrito
        // (Seria melhor filtrar por turma do aluno, mas por agora listamos por disciplina)

        // Vamos buscar todos os materiais (ou poderíamos filtrar por disciplinas da turma do aluno)
        const resSubjects = await fetch('/api/subjects', { headers: { 'Authorization': 'Bearer ' + token } });
        const subjects = await resSubjects.json();

        const container = document.getElementById('student-materials-list');
        container.innerHTML = '';

        for (const s of subjects) {
            const resMat = await fetch(`/api/materials/subject/${s._id}`, {
                headers: { 'Authorization': 'Bearer ' + token }
            });
            const materials = await resMat.json();

            if (materials.length > 0) {
                const col = document.createElement('div');
                col.className = 'col-md-6';
                let matItems = '';
                materials.forEach(m => {
                    matItems += `
                        <li class="list-group-item d-flex justify-content-between align-items-center">
                            <div>
                                <strong>${m.title}</strong><br>
                                <small class="text-muted">${m.fileName}</small>
                            </div>
                            <a href="${m.filePath}" class="btn btn-outline-primary btn-sm" download>
                                <i class="bi bi-download"></i>
                            </a>
                        </li>
                    `;
                });

                col.innerHTML = `
                    <div class="card h-100">
                        <div class="card-header bg-light fw-bold">${s.name}</div>
                        <ul class="list-group list-group-flush">
                            ${matItems}
                        </ul>
                    </div>
                `;
                container.appendChild(col);
            }
        }
    } catch (err) { console.error(err); }
}
