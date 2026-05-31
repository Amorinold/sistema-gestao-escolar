// Login
async function login() {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (!res.ok) return alert(data.message || "Erro no login");

        token = data.token;
        currentUserRole = data.user.role; // Guardar role

        // Atualizar UI
        document.getElementById('userNameDisplay').textContent = `Olá, ${data.user.name} (${data.user.role})`;
        document.getElementById('login-form').style.display = 'none';
        document.getElementById('dashboard').style.display = 'block';
        document.getElementById('logoutBtn').style.display = 'inline-block';

        configureDashboard(currentUserRole); // Configurar visibilidade
        // loadDashboard call removed, as configureDashboard calls the loaders
    } catch (err) {
        console.error(err);
        alert("Erro de servidor");
    }
}

// Logout
function logout() {
    token = "";
    currentUserRole = "";
    document.getElementById('userNameDisplay').textContent = "";
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
    document.getElementById('logoutBtn').style.display = 'none';

    // Clean up
    document.getElementById('teacher-grades').style.display = 'none';
    document.getElementById('teacher-attendance').style.display = 'none';
    document.getElementById('student-grades').style.display = 'none';
    document.getElementById('student-attendance').style.display = 'none';
}
