async function loadGrades() {
  const res = await fetch('/api/grades', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  const grades = await res.json();
  const tbody = document.querySelector('#gradesTable tbody');
  tbody.innerHTML = '';
  grades.forEach(g => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${g.student.name}</td>
      <td>${g.subject}</td>
      <td>${g.score}</td>
      <td>${g.class.name}</td>
      <td>
        <button class="btn btn-sm btn-warning" onclick="editGrade('${g._id}')">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deleteGrade('${g._id}')">Remover</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

async function addGrade() {
  const grade = {
    student: document.getElementById('studentSelect').value,
    class: document.getElementById('classSelect').value,
    subject: document.getElementById('subjectInput').value,
    score: parseFloat(document.getElementById('scoreInput').value)
  };
  await fetch('/api/grades', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token
    },
    body: JSON.stringify(grade)
  });
  loadGrades();
  const modalEl = document.getElementById('gradeModal');
  bootstrap.Modal.getInstance(modalEl).hide();
}
