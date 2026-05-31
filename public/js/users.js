async function loadUsers() {
    try {
        const res = await fetch('/admin/users', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!res.ok) throw new Error('Falha ao carregar utilizadores');

        const users = await res.json();

        // Calcular totais por role
        const students = users.filter(u => u.role === 'student').length;
        const teachers = users.filter(u => u.role === 'teacher').length;
        const guardians = users.filter(u => u.role === 'guardian').length;

        // Atualizar os cards
        const elStudents = document.getElementById('students-count');
        if (elStudents) elStudents.textContent = students;

        const elTeachers = document.getElementById('teachers-count');
        if (elTeachers) elTeachers.textContent = teachers;

        const elGuardians = document.getElementById('guardians-count');
        if (elGuardians) elGuardians.textContent = guardians;

        const tbody = document.querySelector('#users-table tbody');
        if (tbody) {
            tbody.innerHTML = '';
            users.forEach(u => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td>${u.role}</td>
        <td>
        <button onclick="editUser('${u._id}')" class="btn btn-sm btn-info">Editar</button>
        <button onclick="deleteUser('${u._id}')" class="btn btn-sm btn-danger">Apagar</button>
        </td>`;
                tbody.appendChild(tr);
            });
        }
    } catch (err) {
        console.error("Erro em loadUsers:", err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const createUserForm = document.getElementById('createUserForm');
    if (createUserForm) {
        createUserForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const name = document.getElementById('userName').value;
            const email = document.getElementById('userEmail').value;
            const password = document.getElementById('userPassword').value;
            const role = document.getElementById('userRole').value;
            const id = document.getElementById('userId').value;

            const method = id ? 'PUT' : 'POST';
            const url = id ? `/api/users/${id}` : '/api/users';

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ name, email, password, role })
                });

                const data = await res.json();

                if (!res.ok) {
                    alert(data.message || "Erro ao processar utilizador");
                    return;
                }

                alert(id ? "Utilizador atualizado com sucesso!" : "Utilizador criado com sucesso!");
                showDashboard();
                loadUsers(); // recarrega tabela de utilizadores
            } catch (err) {
                console.error(err);
                alert("Erro de servidor");
            }
        });
    }
});

async function editUser(id) {
    try {
        const res = await fetch('/api/users', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!res.ok) throw new Error('Falha ao carregar utilizadores');
        const users = await res.json();
        const user = users.find(u => u._id === id);

        if (!user) return;

        showUserForm();
        document.getElementById('user-form-title').innerText = 'Editar Utilizador';
        document.getElementById('userId').value = user._id;
        document.getElementById('userName').value = user.name;
        document.getElementById('userEmail').value = user.email;
        document.getElementById('userRole').value = user.role;

        const pwdInput = document.getElementById('userPassword');
        if (pwdInput) {
            pwdInput.required = false;
            pwdInput.placeholder = 'Deixe em branco para manter a atual';
        }

    } catch (err) {
        console.error("Erro ao carregar utilizador para edição:", err);
    }
}

async function deleteUser(id) {
    if (!confirm('Tem a certeza que deseja apagar este utilizador? Esta ação também removerá os dados associados (perfil de aluno, professor, etc).')) {
        return;
    }

    try {
        const res = await fetch(`/api/users/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        const data = await res.json();

        if (res.ok) {
            alert(data.message || 'Utilizador removido com sucesso');
            loadUsers(); // Recarrega a lista
        } else {
            alert(data.message || 'Erro ao remover utilizador');
        }
    } catch (err) {
        console.error('Erro ao apagar utilizador:', err);
        alert('Erro de conexão ao servidor');
    }
}
