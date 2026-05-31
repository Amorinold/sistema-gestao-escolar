// --- LÓGICA DE MENSAGENS INTERNAS ---

async function updateUnreadBadge() {
    if (!token) return;
    try {
        const res = await fetch('/api/messages/unread-count', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (res.ok) {
            const { count } = await res.json();
            const badge = document.getElementById('unread-count-badge');
            const link = document.getElementById('msg-badge-link');

            if (link) link.style.display = 'block';

            if (badge) {
                if (count > 0) {
                    badge.textContent = count;
                    badge.style.display = 'block';
                } else {
                    badge.style.display = 'none';
                }
            }
        }
    } catch (err) { console.error(err); }
}

function showMessageCenter() {
    hideAllSections();
    document.getElementById('message-center').style.display = 'block';
    loadInbox();
}

function switchMsgTab(tab) {
    const inboxView = document.getElementById('inbox-view');
    const sentView = document.getElementById('sent-view');
    const inboxPill = document.getElementById('inbox-pill');
    const sentPill = document.getElementById('sent-pill');

    if (tab === 'inbox') {
        inboxView.style.display = 'block';
        sentView.style.display = 'none';
        inboxPill.classList.add('active');
        sentPill.classList.remove('active');
        loadInbox();
    } else {
        inboxView.style.display = 'none';
        sentView.style.display = 'block';
        inboxPill.classList.remove('active');
        sentPill.classList.add('active');
        loadSent();
    }
}

async function loadInbox() {
    try {
        const res = await fetch('/api/messages/inbox', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const messages = await res.json();
        const container = document.getElementById('inbox-view');
        container.innerHTML = '';

        if (messages.length === 0) {
            container.innerHTML = '<div class="p-4 text-center text-muted">A sua caixa de entrada está vazia.</div>';
            return;
        }

        messages.forEach(msg => {
            const isRead = msg.readAt != null;
            const date = new Date(msg.createdAt).toLocaleString();
            const item = document.createElement('div');
            item.className = `list-group-item list-group-item-action p-3 shadow-sm ${isRead ? '' : 'unread-message'}`;
            item.innerHTML = `
                <div class="d-flex w-100 justify-content-between mb-1">
                    <h6 class="mb-1 fw-bold">${msg.subject}</h6>
                    <small class="text-muted">${date}</small>
                </div>
                <p class="mb-1 text-secondary small">De: ${msg.sender.name} (${msg.sender.role})</p>
                <div class="mt-2 text-dark" style="white-space: pre-line;">${msg.content}</div>
                ${!isRead ? `<button class="btn btn-sm btn-outline-primary mt-2" onclick="markAsRead('${msg._id}')">Marcar como lida</button>` : ''}
            `;
            container.appendChild(item);
        });
    } catch (err) { console.error(err); }
}

async function loadSent() {
    try {
        const res = await fetch('/api/messages/sent', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const messages = await res.json();
        const container = document.getElementById('sent-view');
        container.innerHTML = '';

        if (messages.length === 0) {
            container.innerHTML = '<div class="p-4 text-center text-muted">Ainda não enviou nenhuma mensagem.</div>';
            return;
        }

        messages.forEach(msg => {
            const date = new Date(msg.createdAt).toLocaleString();
            const item = document.createElement('div');
            item.className = 'list-group-item p-3';
            item.innerHTML = `
                <div class="d-flex w-100 justify-content-between mb-1">
                    <h6 class="mb-1 fw-bold">${msg.subject}</h6>
                    <small class="text-muted">${date}</small>
                </div>
                <p class="mb-1 text-secondary small">Para: ${msg.recipient.name} (${msg.recipient.role})</p>
                <div class="mt-2 text-dark" style="white-space: pre-line;">${msg.content}</div>
                <small class="text-muted mt-2 d-block small">
                    <i class="bi ${msg.readAt ? 'bi-check-all text-primary' : 'bi-check'}"></i> 
                    ${msg.readAt ? `Lida em ${new Date(msg.readAt).toLocaleString()}` : 'Aguardando leitura'}
                </small>
            `;
            container.appendChild(item);
        });
    } catch (err) { console.error(err); }
}

async function markAsRead(id) {
    try {
        const res = await fetch(`/api/messages/${id}/read`, {
            method: 'PATCH',
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (res.ok) {
            loadInbox();
            updateUnreadBadge();
        }
    } catch (err) { console.error(err); }
}

function showComposeForm() {
    hideAllSections();
    document.getElementById('compose-message-form').style.display = 'block';
    loadRecipients();
}

async function loadRecipients() {
    try {
        const res = await fetch('/api/messages/recipients', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const recipients = await res.json();
        const select = document.getElementById('messageRecipient');
        select.innerHTML = '<option value="" disabled selected>Selecione o destinatário...</option>';

        recipients.forEach(r => {
            const opt = document.createElement('option');
            opt.value = r._id;
            opt.textContent = `${r.name} [${translateRole(r.role)}]`;
            select.appendChild(opt);
        });
    } catch (err) { console.error(err); }
}

function translateRole(role) {
    const roles = {
        'admin': 'Administração',
        'teacher': 'Professor',
        'student': 'Aluno',
        'guardian': 'Encarregado'
    };
    return roles[role] || role;
}

document.addEventListener('DOMContentLoaded', () => {
    const composeForm = document.getElementById('composeMessageForm');
    if (composeForm) {
        composeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const recipientId = document.getElementById('messageRecipient').value;
            const subject = document.getElementById('messageSubject').value;
            const content = document.getElementById('messageContent').value;

            try {
                const res = await fetch('/api/messages', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({ recipientId, subject, content })
                });

                if (res.ok) {
                    alert('Mensagem enviada!');
                    composeForm.reset();
                    showMessageCenter();
                } else {
                    const data = await res.json();
                    alert(data.message || 'Erro ao enviar mensagem');
                }
            } catch (err) {
                console.error(err);
                alert('Erro no servidor ao enviar mensagem');
            }
        });
    }
});
