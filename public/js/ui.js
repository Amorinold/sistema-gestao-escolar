function hideAllSections() {
    const ids = [
        'dashboard', 'user-form', 'class-form', 'notice-form', 'enroll-form',
        'subject-form', 'guardian-link-form', 'calendar-form', 'material-form',
        'class-subjects-manager', 'message-center', 'compose-message-form',
        'admin-utilizadores', 'admin-turmas', 'admin-alunos', 'admin-disciplinas',
        'admin-avisos', 'admin-finance', 'fee-form', 'payment-form', 'calendar-section', 'teacher-grades', 'teacher-attendance',
        'teacher-materials', 'student-grades', 'student-attendance', 'student-materials',
        'guardian-dashboard'
    ];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}

function showUserForm() {
    hideAllSections();
    document.getElementById('user-form').style.display = 'block';
    document.getElementById('user-form-title').innerText = 'Criar Novo Utilizador';
    document.getElementById('createUserForm').reset();
    document.getElementById('userId').value = '';
}

function showClassForm() {
    hideAllSections();
    document.getElementById('class-form').style.display = 'block';
    document.getElementById('class-form-title').innerText = 'Criar Nova Turma';
    document.getElementById('createClassForm').reset();
    document.getElementById('classId').value = '';
}

function showClassSubjectsManager() {
    hideAllSections();
    document.getElementById('class-subjects-manager').style.display = 'block';
}

function showNoticeForm() {
    hideAllSections();
    document.getElementById('notice-form').style.display = 'block';
    document.getElementById('notice-form-title').innerText = 'Criar Novo Aviso';
    document.getElementById('createNoticeForm').reset();
    document.getElementById('noticeId').value = '';
}

function showEnrollForm() {
    hideAllSections();
    document.getElementById('enroll-form').style.display = 'block';
    document.getElementById('enroll-form-title').innerText = 'Matricular Aluno';
    document.getElementById('createEnrollForm').reset();
    document.getElementById('enrollmentId').value = '';
    const userSelect = document.getElementById('enrollUserSelect');
    if (userSelect) userSelect.disabled = false;
    loadEnrollmentOptions();
}

function showSubjectForm() {
    hideAllSections();
    document.getElementById('subject-form').style.display = 'block';
    document.getElementById('subject-form-title').innerText = 'Criar Nova Disciplina';
    document.getElementById('createSubjectForm').reset();
    document.getElementById('subjectId').value = '';
    populateSubjectTeachers();
}

function showGuardianLinkForm() {
    hideAllSections();
    document.getElementById('guardian-link-form').style.display = 'block';
    loadGuardianEnrollmentOptions();
}

function showCalendarForm() {
    hideAllSections();
    document.getElementById('calendar-form').style.display = 'block';
    document.getElementById('calendar-form-title').innerText = 'Criar Novo Evento';
    document.getElementById('createCalendarEventForm').reset();
    document.getElementById('eventId').value = '';
    loadCalendarOptions();
}

function showDashboard() {
    hideAllSections();
    document.getElementById('dashboard').style.display = 'block';
}

function configureDashboard(role) {
    // Admin vê tudo
    if (role === "admin") {
        document.getElementById('admin-utilizadores').style.display = 'block';
        document.getElementById('admin-turmas').style.display = 'block';
        document.getElementById('admin-alunos').style.display = 'block';
        document.getElementById('admin-disciplinas').style.display = 'block';
        document.getElementById('admin-avisos').style.display = 'block';
        document.getElementById('admin-finance').style.display = 'block';
        document.getElementById('calendar-section').style.display = 'block';
        document.getElementById('dashboard-stats').style.display = 'flex';
        document.getElementById('btn-new-notice').style.display = 'block';
        document.getElementById('btn-new-event').style.display = 'block';

        loadUsers();
        loadClasses();
        loadStudents();
        loadNotices();
        loadSubjects();
        loadCalendar();
        if(typeof loadFinanceDashboard === 'function') {
            loadFinanceDashboard();
            loadFees();
        }
    }

    // Professor vê turmas e avisos e gestão de notas/presenças
    if (role === "teacher") {
        document.getElementById('admin-utilizadores').style.display = 'none';
        document.getElementById('admin-turmas').style.display = 'block';
        document.getElementById('admin-alunos').style.display = 'block'; // pode ver alunos
        document.getElementById('admin-avisos').style.display = 'block';
        document.getElementById('teacher-grades').style.display = 'block';
        document.getElementById('teacher-attendance').style.display = 'block';
        document.getElementById('teacher-materials').style.display = 'block';
        document.getElementById('dashboard-stats').style.display = 'none';
        document.getElementById('btn-new-notice').style.display = 'none';

        loadClasses();
        loadStudents();
        loadNotices();
        loadTeacherClasses();
        loadUploadMatClasses(); // Carrega turmas para gestão de materiais
        loadCalendar();
    }

    // Estudante vê apenas avisos e suas notas/presenças
    if (role === "student") {
        document.getElementById('admin-utilizadores').style.display = 'none';
        document.getElementById('admin-turmas').style.display = 'none';
        document.getElementById('admin-alunos').style.display = 'none';
        document.getElementById('admin-avisos').style.display = 'block';
        document.getElementById('student-grades').style.display = 'block';
        document.getElementById('student-attendance').style.display = 'block';
        document.getElementById('student-materials').style.display = 'block';

        document.getElementById('dashboard-stats').style.display = 'none';
        document.getElementById('btn-new-notice').style.display = 'none';

        loadNotices();
        loadMyGrades();
        loadMyAttendance();
        loadStudentMaterials();
        loadCalendar();
    }
    // Encarregado vê avisos e seus educandos
    if (role === "guardian") {
        document.getElementById('admin-utilizadores').style.display = 'none';
        document.getElementById('admin-turmas').style.display = 'none';
        document.getElementById('admin-alunos').style.display = 'none';
        document.getElementById('admin-avisos').style.display = 'block';
        document.getElementById('guardian-dashboard').style.display = 'block';

        document.getElementById('dashboard-stats').style.display = 'none';
        document.getElementById('btn-new-notice').style.display = 'none';

        loadNotices();
        loadGuardianDashboard();
        loadCalendar();
    }

    // Always check for unread messages
    if (typeof updateUnreadBadge === 'function') {
        updateUnreadBadge();
    }
}

async function populateSubjectTeachers() {
    try {
        const res = await fetch('/api/teachers', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const teachers = await res.json();
        const select = document.getElementById('subjectTeacherSelect');
        if (!select) return;

        select.innerHTML = '<option value="" disabled selected>Selecione um Professor</option>';
        teachers.forEach(t => {
            const name = t.user ? t.user.name : 'Unknown';
            const opt = document.createElement('option');
            opt.value = t._id;
            opt.textContent = name;
            select.appendChild(opt);
        });
    } catch (err) {
        console.error("Erro ao carregar professores para disciplinas:", err);
    }
}
