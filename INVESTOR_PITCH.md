
# 🎓 SIGE — Sistema Integrado de Gestão Escolar
### Documento de Apresentação para Investidores

---

> *Transformando a gestão educacional em África com tecnologia acessível, moderna e escalável.*

---

## 1. Resumo Executivo

O **SIGE** (Sistema Integrado de Gestão Escolar) é uma plataforma SaaS de gestão completa para instituições de ensino, desenvolvida com tecnologias modernas e arquitectada para escala multi-institucional. A solução digitaliza e centraliza todos os fluxos operacionais de uma escola — da matrícula ao relatório financeiro — numa única plataforma web acessível a partir de qualquer dispositivo.

O sistema foi concebido com foco no mercado africano, nomeadamente **Angola**, onde a esmagadora maioria das escolas privadas e públicas ainda opera com processos manuais e ferramentas dispersas (folhas de papel, Excel, WhatsApp). O SIGE é a resposta tecnológica a esse défice.

---

## 2. O Problema

As instituições de ensino em Angola e em grande parte de África enfrentam desafios operacionais críticos:

| Desafio | Impacto |
|---|---|
| Gestão de notas em papel ou Excel descentralizado | Risco de perda de dados, erros humanos |
| Controlo de presenças manual | Impossível rastrear padrões de absentismo |
| Comunicação escola-encarregado deficiente | Encarregados sem acesso ao desempenho dos filhos em tempo real |
| Gestão de propinas e pagamentos em cadernos | Sem visibilidade financeira consolidada |
| Ausência de relatórios académicos automatizados | Directores e professores sem dados para decisão |

**Resultado:** Escolas menos eficientes, pais menos informados e alunos com menor suporte académico.

---

## 3. A Nossa Solução

O SIGE é uma plataforma **web centralizada e multi-escola**, que oferece:

- ✅ **Acesso por papel de utilizador** — Cada actor (admin, professor, aluno, encarregado) vê apenas o que precisa
- ✅ **Dados em tempo real** — Notas, presenças, comunicados e informação financeira sempre actualizados
- ✅ **Geração automática de documentos PDF** — Boletins e pautas com um clique
- ✅ **Módulo financeiro completo** — Controlo de propinas, registo de pagamentos e dashboard financeiro
- ✅ **Arquitectura multi-tenant** — Uma instalação, múltiplas escolas com isolamento total de dados
- ✅ **Interface moderna e responsiva** — Pensada para utilizadores com pouca literacia tecnológica

---

## 4. Funcionalidades da Plataforma

### 👨‍💼 Painel Administrativo
- Gestão completa de utilizadores (admins, professores, alunos, encarregados)
- Criação e gestão de turmas, disciplinas e anos lectivos
- Painel de métricas financeiras (total esperado, cobrado e pendente)
- Geração de comunicados e avisos para toda a comunidade escolar
- Gestão do calendário escolar (aulas e provas)

### 👨‍🏫 Portal do Professor
- Lançamento de notas por trimestre e por disciplina
- Registo de presenças por aula (presente / ausente / justificado)
- Gestão de materiais didácticos
- Comunicação via mensagens internas
- Geração de pautas em PDF para a sua turma

### 👨‍🎓 Portal do Aluno
- Consulta de notas por disciplina e trimestre
- Visualização do calendário de aulas e provas
- Download do boletim de notas em PDF
- Consulta do histórico de presenças
- Acesso a materiais didácticos partilhados

### 👨‍👩‍👧 Portal do Encarregado de Educação
- Consulta do desempenho académico dos educandos
- Visualização do boletim de notas em PDF
- Acompanhamento do historial de presenças
- Recepção de comunicados e avisos da escola

### 💰 Módulo Financeiro
- Criação de propinas por aluno, mês e ano
- Registo de pagamentos com método (Numerário / Multicaixa / Transferência)
- Suporte a pagamentos parciais com controlo de saldo devedor
- Dashboard financeiro com totais de receita esperada, cobrada e em dívida
- Histórico completo de transacções por aluno

### 📊 Relatórios e Documentos
- **Boletim Individual em PDF:** por aluno, com médias por trimestre e média final por disciplina
- **Pauta de Turma em PDF:** listagem de todos os alunos de uma turma com situação (Aprovado/Reprovado)
- Relatórios acessíveis com controlo rigoroso de permissões por papel

---

## 5. Arquitectura Técnica

O SIGE é construído sobre uma stack moderna, estável e de custo de operação reduzido, ideal para o mercado em desenvolvimento.

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENTE (Browser)                    │
│         HTML5 + CSS3 + JavaScript (Vanilla)             │
└─────────────────────────┬───────────────────────────────┘
                          │ HTTPS / REST API
┌─────────────────────────▼───────────────────────────────┐
│                  SERVIDOR (Node.js)                     │
│              Express.js · EJS · Morgan                  │
│   JWT Auth · bcryptjs · express-validator · Multer      │
│                    PDFKit (relatórios)                  │
└─────────────────────────┬───────────────────────────────┘
                          │ Mongoose ODM
┌─────────────────────────▼───────────────────────────────┐
│              BASE DE DADOS (MongoDB)                    │
│      Multi-schema · Índices optimizados · Atlas-ready   │
└─────────────────────────────────────────────────────────┘
```

### Stack Tecnológica

| Camada | Tecnologia | Justificação |
|---|---|---|
| **Backend** | Node.js + Express.js | Alta performance, ecosistema vasto, custo reduzido |
| **Base de Dados** | MongoDB + Mongoose | Flexibilidade de schema, escalabilidade horizontal |
| **Autenticação** | JWT + bcryptjs | Segurança stateless, fácil integração mobile futura |
| **Geração de PDF** | PDFKit | Boletins e pautas profissionais lado servidor |
| **Upload de Ficheiros** | Multer | Gestão de materiais didácticos e logótipos |
| **Frontend** | HTML5 + CSS3 + JS | Universal, sem dependência de frameworks pesados |

### Entidades do Sistema

O sistema conta com **16 modelos de dados** interligados:

```
School ──── User (admin / teacher / student / guardian)
              │
         ┌───┼──────────────┐
      Teacher  Student    Guardian
         │       │             │
      Grade  Enrollment  (students[])
         │
      Attendance · CalendarEvent
         │
      Subject ──── Material
         │
      Notice ──── Message
         │
      Fee ──── Payment
```

### Segurança
- Autenticação via **JSON Web Token (JWT)** armazenado em cookie HttpOnly
- Passwords encriptadas com **bcrypt** (salt rounds: 10)
- Middleware de autorização por papel (`protect` + `allowRoles`)
- Isolamento de dados por escola (`schoolId` em todos os utilizadores)
- Validação de inputs com `express-validator`

---

## 6. Modelo de Negócio

O SIGE opera num modelo **SaaS (Software-as-a-Service)** por subscrição, com planos escaláveis conforme o tamanho da instituição:

### Planos Propostos

| Plano | Nº de Alunos | Preço Mensal (est.) | Funcionalidades |
|---|---|---|---|
| **Básico** | Até 100 | 15.000 Kz / mês | Gestão académica core |
| **Profissional** | Até 500 | 35.000 Kz / mês | + Módulo financeiro + Relatórios PDF |
| **Institucional** | Ilimitado | 80.000 Kz / mês | + Multi-turmas + Suporte prioritário |
| **Enterprise** | Multi-escola | Negociável | + API + Personalização de marca |

### Fontes de Receita Adicionais
- **Implementação Inicial:** Custo único de setup e formação
- **Suporte e Manutenção:** Contrato anual de suporte técnico
- **Módulos Premium:** Aplicação mobile, integração SMS/WhatsApp, Multicaixa Express

---

## 7. Mercado e Oportunidade

### Mercado Endereçável em Angola

Angola conta com:
- **~10.000 escolas** entre privadas e públicas registadas
- Crescimento anual de ~8% no número de escolas privadas
- Expansão da digitalização impulsionada pela Agenda SLD Angola
- Penetração de internet móvel em contínuo crescimento (>60% da população urbana)

### Por que Agora?

- O Governo angolano tem promovido activamente a digitalização do sector educativo
- A pandemia de COVID-19 acelerou a consciência sobre a necessidade de ferramentas digitais nas escolas
- Concorrência local inexistente a nível de plataformas completas e acessíveis em kwanzas
- Oportunidade de expansão para mercados lusófonos (Moçambique, Cabo Verde, S. Tomé e Príncipe)

### Análise Competitiva

| Solução | Origem | Limitação para o mercado local |
|---|---|---|
| Schoology / Google for Education | EUA | Custo em USD, sem adaptação ao currículo local |
| Excel / papel | Local | Sem centralização, sem escalabilidade |
| Soluções ERP genéricas | Internacional | Custo muito elevado, complexidade excessiva |
| **SIGE** | **🇦🇴 Angola** | **Desenvolvido localmente, preço em Kz, suporte local, currículo angolano** |

---

## 8. Tração e Estado Actual

### Estado de Desenvolvimento

| Módulo | Estado |
|---|---|
| Autenticação multi-papel | ✅ Completo |
| Gestão de escolas (multi-tenant) | ✅ Completo |
| Gestão de utilizadores (CRUD completo) | ✅ Completo |
| Gestão de turmas e disciplinas | ✅ Completo |
| Lançamento e consulta de notas (por trimestre) | ✅ Completo |
| Controlo de presenças | ✅ Completo |
| Calendário escolar (aulas e provas) | ✅ Completo |
| Comunicados e mensagens internas | ✅ Completo |
| Materiais didácticos (upload de ficheiros) | ✅ Completo |
| Boletim individual em PDF automático | ✅ Completo |
| Pauta de turma em PDF | ✅ Completo |
| Módulo financeiro (propinas e pagamentos) | ✅ Completo |
| Dashboard financeiro com métricas | ✅ Completo |
| Aplicação Mobile (iOS / Android) | 🗓️ Roadmap 2027 |
| Integração Multicaixa Express | 🗓️ Roadmap 2027 |
| Notificações por SMS / WhatsApp | 🗓️ Roadmap 2027 |

---

## 9. Roadmap Estratégico

```
Q2 2026 ─── Beta fechado com 2–3 escolas piloto em Luanda
             └── Recolha de feedback · Ajustes de UX · Testes de carga

Q3 2026 ─── Lançamento comercial em Luanda
             └── Campanhas de angariação · Parcerias com associações de escolas privadas

Q4 2026 ─── Expansão para Benguela, Huíla e interior
             └── Integração com Multicaixa Express (pagamento digital)

Q1 2027 ─── Aplicação Mobile (iOS + Android)
             └── Notificações push para encarregados · Portal simplificado

Q2 2027 ─── Expansão para mercado lusófono
             └── Moçambique · Cabo Verde · São Tomé e Príncipe
```

---

## 10. Equipa

O SIGE foi desenvolvido por uma equipa técnica angolana com experiência em desenvolvimento web full-stack, arquitectura de software e profundo conhecimento do contexto operacional das escolas angolanas — o que nos confere uma vantagem competitiva única face a soluções importadas.

> *Somos quem conhece o mercado, a língua e os desafios reais de gerir uma escola em Angola.*

---

## 11. Proposta de Investimento

Procuramos um parceiro de investimento estratégico para acelerar o crescimento do SIGE.

### Destino do Investimento

| Área | Alocação Estimada |
|---|---|
| Infraestrutura cloud (MongoDB Atlas, servidor dedicado) | 20% |
| Desenvolvimento de aplicação mobile | 35% |
| Marketing, angariação e parcerias piloto | 25% |
| Operações, suporte técnico e expansão de equipa | 20% |

### O que Oferecemos ao Investidor
- 📈 Participação na estrutura societária (percentagem a negociar)
- 📊 Acesso completo e transparente a KPIs e dados de crescimento mensais
- 🎯 Participação nas decisões estratégicas de produto e expansão
- 💹 Potencial de retorno elevado num mercado com penetração tecnológica ainda muito baixa
- 🌍 Exposição a um mercado regional de vários países lusófonos de África

---

## 12. Contacto

Para mais informações, agendamento de demonstração ao vivo da plataforma ou para iniciar negociações:

| | |
|---|---|
| **Nome** | [Nome do Fundador / Representante] |
| **Email** | [email@dominio.com] |
| **Telefone** | [+244 9XX XXX XXX] |
| **LinkedIn** | [linkedin.com/in/...] |
| **Website** | [www.sige.ao] *(em breve)* |

---

> *Este documento é confidencial e destinado exclusivamente a potenciais investidores.  
> A reprodução ou distribuição sem autorização prévia é expressamente proibida.*

---

**SIGE · Sistema Integrado de Gestão Escolar · Angola, 2026**
