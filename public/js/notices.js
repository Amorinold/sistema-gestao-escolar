async function loadNotices() {
    try {
        const res = await fetch('/api/notices', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!res.ok) throw new Error('Falha ao carregar avisos');
        const notices = await res.json();

        const elNotices = document.getElementById('notices-count');
        if (elNotices) elNotices.textContent = notices.length;

        const tbody = document.querySelector('#notices-table tbody');
        if (tbody) {
            tbody.innerHTML = '';
            notices.forEach(n => {
                const tr = document.createElement('tr');
                const audienceMap = {
                    'all': 'Todos',
                    'teachers': 'Professores',
                    'students': 'Estudantes',
                    'guardians': 'Encarregados'
                };
                const audienceTxt = audienceMap[n.audience] || n.audience || 'Todos';

                const editBtn = (typeof currentUserRole !== 'undefined' && currentUserRole === 'admin')
                    ? `<td><button onclick="editNotice('${n._id}')" class="btn btn-sm btn-info">Editar</button></td>`
                    : '<td></td>';

                tr.innerHTML = `
        <td>${n.title}</td>
        <td>${n.content || ''}</td>
        <td><span class="badge bg-secondary">${audienceTxt}</span></td>
        ${editBtn}`;
                tbody.appendChild(tr);
            });
        }
    } catch (err) {
        console.error("Erro em loadNotices:", err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const noticeForm = document.getElementById('createNoticeForm');
    if (noticeForm) {
        noticeForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const title = document.getElementById('noticeTitle').value;
            const content = document.getElementById('noticeContent').value;
            const audience = document.getElementById('noticeAudience').value;
            const id = document.getElementById('noticeId').value;

            const method = id ? 'PUT' : 'POST';
            const url = id ? `/api/notices/${id}` : '/api/notices';

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ title, content, audience })
                });

                if (!res.ok) {
                    const data = await res.json();
                    alert(data.message || "Erro ao processar aviso");
                    return;
                }

                alert(id ? "Aviso atualizado com sucesso!" : "Aviso criado com sucesso!");
                showDashboard();
                loadNotices();
            } catch (err) {
                console.error(err);
                alert("Erro de servidor");
            }
        });
    }
});

async function editNotice(id) {
    try {
        const res = await fetch('/api/notices', { headers: { 'Authorization': 'Bearer ' + token } });
        const notices = await res.json();
        const notice = notices.find(n => n._id === id);

        if (!notice) return;

        showNoticeForm();
        document.getElementById('notice-form-title').innerText = 'Editar Aviso';
        document.getElementById('noticeId').value = notice._id;
        document.getElementById('noticeTitle').value = notice.title;
        document.getElementById('noticeContent').value = notice.content || '';
        document.getElementById('noticeAudience').value = notice.audience || 'all';

    } catch (err) {
        console.error("Erro ao carregar aviso para edição:", err);
    }
}
