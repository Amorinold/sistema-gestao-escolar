async function loadCalendar() {
    try {
        const res = await fetch('/api/calendar', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (!res.ok) throw new Error('Falha ao carregar calendário');
        const events = await res.json();

        const tbody = document.querySelector('#calendar-table tbody');
        if (tbody) {
            tbody.innerHTML = '';
            events.forEach(event => {
                const date = new Date(event.date).toLocaleDateString('pt-PT');
                const tr = document.createElement('tr');

                let actions = '';
                if (currentUserRole === 'admin') {
                    actions = `
            <button class="btn btn-sm btn-info" onclick="editEvent('${event._id}')"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-danger" onclick="deleteEvent('${event._id}')"><i class="bi bi-trash"></i></button>
          `;
                }

                const teacherName = (event.teacher && event.teacher.user) ? event.teacher.user.name : '-';

                tr.innerHTML = `
          <td>${date}</td>
          <td>${event.time || '-'}</td>
          <td>
            <strong>${event.title}</strong><br>
            <small class="text-muted">${event.description || ''}</small>
          </td>
          <td><span class="badge ${event.type === 'prova' ? 'bg-danger' : 'bg-success'}">${event.type.toUpperCase()}</span></td>
          <td>
            ${event.class ? event.class.name : 'Geral'} 
            ${event.subject ? '/ ' + event.subject.name : ''}
          </td>
          <td>${teacherName}</td>
          <td>${actions}</td>
        `;
                tbody.appendChild(tr);
            });
        }
    } catch (err) {
        console.error("Erro ao carregar calendário:", err);
    }
}

async function loadCalendarOptions() {
    try {
        const resClasses = await fetch('/api/classes', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const classes = await resClasses.json();
        const classSelect = document.getElementById('eventClassSelect');

        // Guardar o valor atual para restaurar se estiver editando
        const currentValue = classSelect.value;

        classSelect.innerHTML = '<option value="">Geral / Todas</option>';
        classes.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c._id;
            opt.textContent = c.name;
            classSelect.appendChild(opt);
        });

        // Carregar Todas as Disciplinas por defeito
        await populateEventSubjects();

        classSelect.onchange = async () => {
            const classId = classSelect.value;
            const subjectSelect = document.getElementById('eventSubjectSelect');

            if (!classId) {
                // Se não houver turma, mostra todas as disciplinas e habilita
                await populateEventSubjects();
                subjectSelect.disabled = false;
                return;
            }

            try {
                const resClass = await fetch(`/api/classes/${classId}`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                const classData = await resClass.json();

                subjectSelect.innerHTML = '<option value="">Geral / Todas</option>';
                subjectSelect.disabled = false;

                // No modelo Class, teachers contém { teacher, subject }
                if (classData.teachers && classData.teachers.length > 0) {
                    const subjectsAdded = new Set();
                    classData.teachers.forEach(t => {
                        if (t.subject && !subjectsAdded.has(t.subject._id)) {
                            const opt = document.createElement('option');
                            opt.value = t.subject._id;
                            opt.textContent = t.subject.name;
                            subjectSelect.appendChild(opt);
                            subjectsAdded.add(t.subject._id);
                        }
                    });
                } else {
                    // Se a turma não tiver disciplinas vinculadas, mostra todas para permitir escolha
                    await populateEventSubjects();
                }
            } catch (err) {
                console.error("Erro ao carregar disciplinas da turma:", err);
            }
        };

        // Carregar Professores para o dropdown do Calendário
        await populateEventTeachers();

    } catch (err) {
        console.error("Erro ao carregar opções do calendário:", err);
    }
}

async function populateEventSubjects() {
    try {
        const res = await fetch('/api/subjects', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const subjects = await res.json();
        const select = document.getElementById('eventSubjectSelect');
        if (!select) return;

        select.innerHTML = '<option value="">Geral / Todas</option>';
        select.disabled = false;

        subjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s._id;
            opt.textContent = s.name;
            select.appendChild(opt);
        });
    } catch (err) {
        console.error("Erro ao carregar disciplinas para calendário:", err);
    }
}

async function populateEventTeachers() {
    try {
        const res = await fetch('/api/teachers', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const teachers = await res.json();
        const select = document.getElementById('eventTeacherSelect');
        if (!select) return;

        select.innerHTML = '<option value="">Selecione...</option>';
        teachers.forEach(t => {
            const name = t.user ? t.user.name : 'Unknown';
            const opt = document.createElement('option');
            opt.value = t._id;
            opt.textContent = name;
            select.appendChild(opt);
        });
    } catch (err) {
        console.error("Erro ao carregar professores para calendário:", err);
    }
}

async function editEvent(id) {
    try {
        const res = await fetch('/api/calendar', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const events = await res.json();
        const event = events.find(e => e._id === id);

        if (!event) return;

        showCalendarForm();
        document.getElementById('calendar-form-title').innerText = 'Editar Evento';
        document.getElementById('eventId').value = event._id;
        document.getElementById('eventTitle').value = event.title;
        document.getElementById('eventDescription').value = event.description || '';
        document.getElementById('eventDate').value = new Date(event.date).toISOString().split('T')[0];
        document.getElementById('eventTime').value = event.time || '';
        document.getElementById('eventType').value = event.type;

        // Carregar opções e selecionar turma
        await loadCalendarOptions();
        const classSelect = document.getElementById('eventClassSelect');
        classSelect.value = event.class ? (event.class._id || event.class) : '';

        // Disparar o change para carregar disciplinas
        if (classSelect.value) {
            await classSelect.onchange();
            document.getElementById('eventSubjectSelect').value = event.subject ? (event.subject._id || event.subject) : '';
        }

        document.getElementById('eventTeacherSelect').value = event.teacher ? (event.teacher._id || event.teacher) : '';

    } catch (err) {
        console.error("Erro ao editar evento:", err);
    }
}

async function deleteEvent(id) {
    if (!confirm('Tem certeza que deseja eliminar este evento?')) return;

    try {
        const res = await fetch(`/api/calendar/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (res.ok) {
            alert('Evento eliminado');
            loadCalendar();
        } else {
            const data = await res.json();
            alert(data.message || 'Erro ao eliminar');
        }
    } catch (err) {
        console.error(err);
        alert('Erro de conexão');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('createCalendarEventForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = document.getElementById('eventId').value;
            const payload = {
                title: document.getElementById('eventTitle').value,
                description: document.getElementById('eventDescription').value,
                date: document.getElementById('eventDate').value,
                time: document.getElementById('eventTime').value,
                type: document.getElementById('eventType').value,
                class: document.getElementById('eventClassSelect').value || null,
                subject: document.getElementById('eventSubjectSelect').value || null,
                teacher: document.getElementById('eventTeacherSelect').value || null
            };

            const method = id ? 'PUT' : 'POST';
            const url = id ? `/api/calendar/${id}` : '/api/calendar';

            try {
                const res = await fetch(url, {
                    method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify(payload)
                });

                if (res.ok) {
                    alert(id ? 'Evento atualizado' : 'Evento criado');
                    showDashboard();
                    loadCalendar();
                } else {
                    const data = await res.json();
                    alert(data.message || 'Erro ao salvar');
                }
            } catch (err) {
                console.error(err);
                alert('Erro de conexão');
            }
        });
    }
});
