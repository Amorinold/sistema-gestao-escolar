// --- LOGICA DE NOTAS E PRESENÇAS (PROFESSOR) ---

// Global scope for these specific to this module
let currentGradeClassId = null;
let currentGradeSubjectId = null;

async function loadTeacherClasses() {
    // Reutilizar a API de classes
    try {
        const res = await fetch('/api/classes', { headers: { 'Authorization': 'Bearer ' + token } });
        const classes = await res.json();

        const gradeSelect = document.getElementById('gradeClassSelect');
        const attendanceSelect = document.getElementById('attendanceClassSelect');

        if (gradeSelect) gradeSelect.innerHTML = '<option value="" selected disabled>Selecione a Turma</option>';
        if (attendanceSelect) attendanceSelect.innerHTML = '<option value="" selected disabled>Selecione a Turma</option>';

        classes.forEach(c => {
            const optG = document.createElement('option');
            optG.value = c._id;
            optG.textContent = `${c.name}`;
            if (gradeSelect) gradeSelect.appendChild(optG);

            const optA = document.createElement('option');
            optA.value = c._id;
            optA.textContent = `${c.name}`;
            if (attendanceSelect) attendanceSelect.appendChild(optA);
        });
    } catch (err) { console.error(err); }
}

// Notas
async function loadGradeSubjects() {
    const classId = document.getElementById('gradeClassSelect').value;
    currentGradeClassId = classId;

    try {
        // We need an endpoint to get class details or just list subjects.
        // Let's assume we can list all subjects for now.
        const res = await fetch('/api/subjects', { headers: { 'Authorization': 'Bearer ' + token } });
        const subjects = await res.json();

        const subSelect = document.getElementById('gradeSubjectSelect');
        subSelect.innerHTML = '<option value="" selected disabled>Selecione a Disciplina</option>';
        subSelect.disabled = false;

        subjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s._id;
            opt.textContent = `${s.name} (${s.code})`;
            subSelect.appendChild(opt);
        });
    } catch (err) { console.error(err); }
}

async function loadGradeStudents() {
    const subjectId = document.getElementById('gradeSubjectSelect').value;
    currentGradeSubjectId = subjectId;

    if (!currentGradeClassId || !subjectId) {
        if (document.getElementById('btn-generate-pauta')) document.getElementById('btn-generate-pauta').style.display = 'none';
        return;
    }
    if (document.getElementById('btn-generate-pauta')) document.getElementById('btn-generate-pauta').style.display = 'block';

    try {
        // 1. Buscar estudantes da turma
        const resStudents = await fetch('/api/students', { headers: { 'Authorization': 'Bearer ' + token } });
        const allStudents = await resStudents.json();
        const classStudents = allStudents.filter(s => s.classId && s.classId._id === currentGradeClassId);

        // 2. Buscar notas existentes para esta turma/disciplina
        const resGrades = await fetch(`/api/grades/class/${currentGradeClassId}/subject/${currentGradeSubjectId}`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const existingGrades = await resGrades.json();

        const tbody = document.getElementById('grade-students-tbody');
        tbody.innerHTML = '';
        document.getElementById('grade-entry-area').style.display = 'block';

        classStudents.forEach(s => {
            // Filtrar notas deste estudante
            const sGrades = existingGrades.filter(g => g.student && g.student._id === s._id);

            // Calcular médias por trimestre
            const terms = ["1º Trimestre", "2º Trimestre", "3º Trimestre"];
            let averagesHtml = '<div class="small fw-bold text-muted">';
            terms.forEach(t => {
                const termGrades = sGrades.filter(g => g.term === t);
                if (termGrades.length > 0) {
                    const avg = termGrades.reduce((sum, g) => sum + g.score, 0) / termGrades.length;
                    averagesHtml += `<div>${t}: <span class="text-primary">${avg.toFixed(1)}</span></div>`;
                }
            });
            averagesHtml += '</div>';

            const tr = document.createElement('tr');
            const name = s.userId ? s.userId.name : 'Unknown';
            tr.innerHTML = `
               <td>
                  <div class="fw-bold">${name}</div>
                  ${averagesHtml}
               </td>
               <td><input type="number" class="form-control form-control-sm" min="0" max="20" id="score-${s._id}"></td>
               <td>
                  <select class="form-select form-select-sm" id="term-${s._id}">
                    <option>1º Trimestre</option>
                    <option>2º Trimestre</option>
                    <option>3º Trimestre</option>
                  </select>
               </td>
               <td><button class="btn btn-primary btn-sm" onclick="saveGrade('${s._id}')">Lançar</button></td>
             `;
            tbody.appendChild(tr);
        });
    } catch (err) { console.error(err); }
}

let currentTeacherId = null;

async function getTeacherId() {
    if (currentTeacherId) return currentTeacherId;
    try {
        const res = await fetch('/api/teachers/me', { headers: { 'Authorization': 'Bearer ' + token } });
        if (res.ok) {
            const data = await res.json();
            currentTeacherId = data._id;
            return currentTeacherId;
        }
    } catch (err) { console.error(err); }
    return null;
}

async function saveGrade(studentId) {
    const score = document.getElementById(`score-${studentId}`).value;
    const term = document.getElementById(`term-${studentId}`).value;

    if (!score) { alert('Insira a nota'); return; }

    const teacherId = await getTeacherId();
    if (!teacherId) { alert('Erro: Não foi possível identificar o perfil de professor.'); return; }

    try {
        const res = await fetch('/api/grades', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({
                studentId: studentId,
                subjectId: currentGradeSubjectId,
                teacherId: teacherId,
                score: score,
                term: term
            })
        });

        if (res.ok) {
            alert('Nota salva!');
            loadGradeStudents(); // Recarregar para mostrar média atualizada
        } else {
            const data = await res.json();
            alert('Erro: ' + (data.message || res.status));
        }

    } catch (err) { console.error(err); alert('Erro ao salvar'); }
}

// Presenças
async function loadAttendanceSubjects() {
    const classId = document.getElementById('attendanceClassSelect').value;
    currentGradeClassId = classId; // reuse variable or create new for attendance?

    try {
        const res = await fetch('/api/subjects', { headers: { 'Authorization': 'Bearer ' + token } });
        const subjects = await res.json();

        const subSelect = document.getElementById('attendanceSubjectSelect');
        subSelect.innerHTML = '<option value="" selected disabled>Selecione a Disciplina</option>';
        subSelect.disabled = false;

        subjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s._id;
            opt.textContent = `${s.name} (${s.code})`;
            subSelect.appendChild(opt);
        });
    } catch (err) { console.error(err); }
}

async function loadAttendanceStudents() {
    const subjectId = document.getElementById('attendanceSubjectSelect').value;
    currentGradeSubjectId = subjectId;
    const classId = document.getElementById('attendanceClassSelect').value;
    const date = document.getElementById('attendanceDate').value;

    if (!classId || !subjectId || !date) return;

    try {
        // 1. Buscar estudantes da turma
        const resStudents = await fetch('/api/students', { headers: { 'Authorization': 'Bearer ' + token } });
        const allStudents = await resStudents.json();
        const classStudents = allStudents.filter(s => s.classId && s.classId._id === classId);

        // 2. Buscar presenças do dia para esta turma/disciplina
        const resRecords = await fetch(`/api/attendance/class/${classId}/subject/${subjectId}/date/${date}`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const dailyRecords = await resRecords.json();

        // 3. Buscar histórico total de faltas (opcional para performance, mas útil aqui)
        const resHistory = await fetch(`/api/attendance`, { headers: { 'Authorization': 'Bearer ' + token } });
        const allHistory = await resHistory.json();

        const tbody = document.getElementById('attendance-students-tbody');
        tbody.innerHTML = '';
        document.getElementById('attendance-entry-area').style.display = 'block';

        classStudents.forEach(s => {
            const tr = document.createElement('tr');
            const name = s.userId ? s.userId.name : 'Unknown';

            // Ver se já há registro hoje
            const recordToday = dailyRecords.find(r => r.student === s._id);
            const currentStatus = recordToday ? recordToday.status : 'presente';

            // Calcular total de faltas (ausente) nesta disciplina
            const absences = allHistory.filter(h => h.student && h.student._id === s._id && h.subject && h.subject._id === subjectId && h.status === 'ausente').length;

            tr.innerHTML = `
               <td>
                  <div class="fw-bold">${name}</div>
                  <small class="text-danger">${absences} faltas acumuladas</small>
               </td>
               <td>
                  <select class="form-select form-select-sm attendance-status" data-student-id="${s._id}">
                    <option value="presente" ${currentStatus === 'presente' ? 'selected' : ''}>Presente</option>
                    <option value="ausente" ${currentStatus === 'ausente' ? 'selected' : ''}>Ausente</option>
                    <option value="justificado" ${currentStatus === 'justificado' ? 'selected' : ''}>Justificado</option>
                  </select>
               </td>
               <td>-</td>
             `;
            tbody.appendChild(tr);
        });
    } catch (err) { console.error(err); }
}

async function saveAllAttendance() {
    const date = document.getElementById('attendanceDate').value;
    const rows = document.querySelectorAll('.attendance-status');
    const subjectId = document.getElementById('attendanceSubjectSelect').value;

    const teacherId = await getTeacherId();
    if (!teacherId) { alert('Erro: Não foi possível identificar o perfil de professor.'); return; }

    const records = [];
    rows.forEach(select => {
        records.push({
            studentId: select.getAttribute('data-student-id'),
            subjectId: subjectId,
            teacherId: teacherId,
            date: date,
            status: select.value
        });
    });

    try {
        const res = await fetch('/api/attendance/bulk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({ records })
        });

        if (res.ok) {
            alert('Chamada salva com sucesso!');
            loadAttendanceStudents(); // Refresh to update absence counts
        } else {
            const data = await res.json();
            alert('Erro: ' + (data.message || res.status));
        }
    } catch (err) {
        console.error(err);
        alert('Erro ao salvar presenças.');
    }
}


// --- LOGICA DE ESTUDANTE ---
async function loadMyGrades() {
    // Precisamos do Student ID. O backend pode filtrar por user logado se fizermos rota 'my-grades' 
    // ou podemos buscar nosso Student ID primeiro.
    // Como fizemos com o professor, vamos buscar o perfil de estudante.
    // Rota: GET /api/students/me
    try {
        const resProfile = await fetch('/api/students/me', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!resProfile.ok) return;
        const data = await resProfile.json(); // retorna objeto {user, studentProfile}
        const student = data.studentProfile; // IMPORTANT FIX based on previous steps

        if (!student) return;

        const resGrades = await fetch(`/api/grades/student/${student._id}`, { headers: { 'Authorization': 'Bearer ' + token } });
        const grades = await resGrades.json();

        // Agrupar por disciplina e trimestre para calcular médias
        const grouped = {};
        grades.forEach(g => {
            const subName = g.subject ? (g.subject.name || g.subject) : 'N/A';
            if (!grouped[subName]) grouped[subName] = { "1º Trimestre": [], "2º Trimestre": [], "3º Trimestre": [] };
            if (grouped[subName][g.term]) grouped[subName][g.term].push(g.score);
        });

        const tbody = document.getElementById('student-grades-tbody');
        tbody.innerHTML = '';

        for (const sub in grouped) {
            const terms = grouped[sub];
            terms["1º Trimestre"].forEach((score, idx) => {
                // Se quiser mostrar cada nota individualmente ou apenas a média
            });

            // Vamos mostrar uma linha por disciplina com as médias
            const tr = document.createElement('tr');

            const calcAvg = (arr) => arr.length > 0 ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '-';

            tr.innerHTML = `
                <td><strong>${sub}</strong></td>
                <td class="text-center">${calcAvg(terms["1º Trimestre"])}</td>
                <td class="text-center">${calcAvg(terms["2º Trimestre"])}</td>
                <td class="text-center">${calcAvg(terms["3º Trimestre"])}</td>
            `;
            tbody.appendChild(tr);
        }
    } catch (err) { console.error(err); }
}

async function loadMyAttendance() {
    try {
        const resProfile = await fetch('/api/students/me', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!resProfile.ok) return;
        const data = await resProfile.json();
        const student = data.studentProfile; // IMPORTANT FIX

        if (!student) return;

        const resAtt = await fetch(`/api/attendance/student/${student._id}`, { headers: { 'Authorization': 'Bearer ' + token } });
        const records = await resAtt.json();

        const tbody = document.getElementById('student-attendance-tbody');
        tbody.innerHTML = '';

        records.forEach(r => {
            const tr = document.createElement('tr');
            const date = new Date(r.date).toLocaleDateString();
            let statusBadge = '';
            if (r.status === 'presente') statusBadge = '<span class="badge bg-success">Presente</span>';
            else if (r.status === 'ausente') statusBadge = '<span class="badge bg-danger">Ausente</span>';
            else statusBadge = '<span class="badge bg-warning text-dark">Justificado</span>';

            tr.innerHTML = `
             <td>${date}</td>
             <td>${r.subject ? (r.subject.name || r.subject) : 'N/A'}</td>
             <td>${statusBadge}</td>
           `;
            tbody.appendChild(tr);
        });
    } catch (err) { console.error(err); }
}

async function downloadBoletim(studentId = null) {
    try {
        let finalStudentId = studentId;
        let studentName = 'Estudante';

        if (!finalStudentId) {
            const resProfile = await fetch('/api/students/me', { headers: { 'Authorization': 'Bearer ' + token } });
            if (!resProfile.ok) return;
            const data = await resProfile.json();
            const student = data.studentProfile;

            if (!student) {
                alert('Perfil de estudante não encontrado.');
                return;
            }
            finalStudentId = student._id;
            studentName = student.userId ? student.userId.name : 'Estudante';
        }

        const url = `/api/reports/boletim/${finalStudentId}`;

        const response = await fetch(url, {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (response.ok) {
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = `Boletim_${studentName.replace(/\s+/g, '_')}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
        } else {
            const data = await response.json();
            alert(data.message || 'Erro ao gerar o PDF');
        }
    } catch (err) {
        console.error(err);
        alert('Erro ao tentar descarregar o boletim.');
    }
}

async function downloadPauta() {
    if (!currentGradeClassId || !currentGradeSubjectId) {
        alert("Selecione a Turma e a Disciplina primeiro.");
        return;
    }

    try {
        const res = await fetch(`/api/reports/pauta/class/${currentGradeClassId}/subject/${currentGradeSubjectId}`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.message || 'Falha ao gerar pauta.');
        }

        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Pauta_Turma.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);

    } catch (err) {
        console.error('Download pauta failed:', err);
        alert(err.message);
    }
}
