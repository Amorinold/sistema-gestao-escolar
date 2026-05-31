// --- FUNÇÕES DE NAVEGAÇÃO UI (ADICIONÍCIAS PARA FINANÇAS) ---
function showFeeForm() {
    hideAllSections();
    document.getElementById('fee-form').style.display = 'block';
    document.getElementById('createFeeForm').reset();
    loadFeeStudents();
}

function showPaymentForm(feeId) {
    hideAllSections();
    document.getElementById('payment-form').style.display = 'block';
    document.getElementById('createPaymentForm').reset();
    document.getElementById('paymentFeeId').value = feeId;
}

function showAdminFinance() {
    showDashboard(); // Voltar ao dashboard restaura a visibilidade padrão
}

// --- FUNÇÕES DE DADOS A API ---
async function loadFinanceDashboard() {
    try {
        const res = await fetch('/api/finance/dashboard', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const data = await res.json();
        
        document.getElementById('finance-expected').innerText = data.totalExpected + ' Kz';
        document.getElementById('finance-collected').innerText = data.totalCollected + ' Kz';
        document.getElementById('finance-pending').innerText = data.totalPending + ' Kz';
    } catch (err) {
        console.error("Erro ao carregar dashboard financeiro", err);
    }
}

async function loadFees() {
    try {
        const res = await fetch('/api/finance/fees', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const fees = await res.json();
        const tbody = document.querySelector('#fees-table tbody');
        tbody.innerHTML = '';

        fees.forEach(fee => {
            const tr = document.createElement('tr');
            
            let statusBadge = '';
            if (fee.status === 'pendente') statusBadge = '<span class="badge bg-warning text-dark">Pendente</span>';
            if (fee.status === 'parcial') statusBadge = '<span class="badge bg-info cursor-pointer" title="Parcial">Parcial</span>';
            if (fee.status === 'pago') statusBadge = '<span class="badge bg-success">Pago</span>';

            const dueDateObj = new Date(fee.dueDate);
            const isLate = dueDateObj < new Date() && fee.status !== 'pago';
            if (isLate) statusBadge += ' <span class="badge bg-danger">Atrasado</span>';

            let actionBtn = fee.status !== 'pago' 
                ? `<button class="btn btn-sm btn-success" onclick="showPaymentForm('${fee._id}')">Pagar</button>`
                : `<button class="btn btn-sm btn-secondary" disabled>Liquidado</button>`;

            tr.innerHTML = `
                <td>${fee.student && fee.student.userId ? fee.student.userId.name : 'Desconhecido'}</td>
                <td>${fee.title}</td>
                <td>${fee.month}/${fee.year}</td>
                <td>${fee.amount} Kz</td>
                <td class="${isLate ? 'text-danger fw-bold' : ''}">${dueDateObj.toLocaleDateString()}</td>
                <td>${statusBadge}</td>
                <td>${actionBtn}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error("Erro ao carregar propinas", err);
    }
}

async function loadFeeStudents() {
    try {
        const res = await fetch('/api/students', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        const students = await res.json();
        const select = document.getElementById('feeStudentSelect');
        select.innerHTML = '<option value="">Selecione...</option>';
        
        students.forEach(s => {
            if(s.userId && s.userId.name) {
                const opt = document.createElement('option');
                opt.value = s._id;
                opt.textContent = `${s.userId.name} (Matrícula: ${s.registrationNumber || 'S/N'})`;
                select.appendChild(opt);
            }
        });
    } catch (err) {
        console.error("Erro ao carregar alunos para propina", err);
    }
}

// --- SUBMISSÃO DE FORMULÁRIOS ---
document.getElementById('createFeeForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        studentId: document.getElementById('feeStudentSelect').value,
        title: document.getElementById('feeTitle').value,
        amount: document.getElementById('feeAmount').value,
        month: document.getElementById('feeMonth').value,
        year: document.getElementById('feeYear').value,
        dueDate: document.getElementById('feeDueDate').value
    };

    try {
        const res = await fetch('/api/finance/fees', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (res.ok) {
            alert(data.message);
            showAdminFinance();
            loadFinanceDashboard();
            loadFees();
        } else {
            alert(data.message || 'Erro ao criar cobrança.');
        }
    } catch (err) {
        console.error(err);
        alert('Erro ao criar cobrança.');
    }
});

document.getElementById('createPaymentForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        feeId: document.getElementById('paymentFeeId').value,
        amountPaid: document.getElementById('paymentAmount').value,
        method: document.getElementById('paymentMethod').value
    };

    try {
        const res = await fetch('/api/finance/pay', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (res.ok) {
            alert(data.message);
            showAdminFinance();
            loadFinanceDashboard();
            loadFees();
        } else {
            alert(data.message || 'Erro ao registar pagamento.');
        }
    } catch (err) {
        console.error(err);
        alert('Erro ao registar pagamento.');
    }
});
