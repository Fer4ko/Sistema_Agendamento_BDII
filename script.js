// Configuração do Supabase Client
const SUPABASE_URL = 'https://ndpfjjoqacrfxatiqhnf.supabase.co'; // <-- COLE SUA URL AQUI
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5kcGZqam9xYWNyZnhhdGlxaG5mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwMTYyNjgsImV4cCI6MjA5MzU5MjI2OH0.eVHP3Gukd6laaz67mVtINGNY1odv6n5nfo8DyYvB3zI'; // <-- COLE SUA CHAVE AQUI

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Referências aos elementos do DOM
const scheduleForm = document.getElementById('scheduleForm');
const agendamentosTableBody = document.getElementById('agendamentosTableBody');
const gradeDisponibilidadeContent = document.getElementById('gradeDisponibilidadeContent');
const dataGradeInput = document.getElementById('dataGrade');
const alertContainer = document.getElementById('alertContainer');
const dbAlert = document.getElementById('dbAlert');

// Função para exibir alertas do banco de dados
function showAlert(message, type = 'danger') {
    dbAlert.className = `alert alert-${type}`;
    dbAlert.textContent = message;
    alertContainer.style.display = 'block';
}

// Função para esconder alertas
function hideAlert() {
    alertContainer.style.display = 'none';
    dbAlert.textContent = '';
}

// 1. Carregar Agendamentos Confirmados (Conectado à v_agenda_detalhada)
async function fetchAgendamentosConfirmados() {
    hideAlert();
    agendamentosTableBody.innerHTML = '<tr><td colspan="9" class="text-center">Carregando agendamentos...</td></tr>';
    
    try {
        const { data, error } = await supabaseClient
            .from('v_agenda_detalhada') 
            .select('*')
            .eq('status', 'agendado') 
            .order('inicio', { ascending: false });
            
        if (error) {
            console.error('Erro ao buscar agendamentos confirmados:', error);
            showAlert(`Erro ao carregar agendamentos: ${error.message}`);
            agendamentosTableBody.innerHTML = '<tr><td colspan="9" class="text-center text-danger">Erro ao carregar agendamentos.</td></tr>';
            return;
        }

        renderAgendamentosConfirmados(data);

    } catch (e) {
        console.error('Erro inesperado ao buscar agendamentos:', e);
        showAlert(`Erro inesperado: ${e.message}`);
    }
}

function renderAgendamentosConfirmados(agendamentos) {
    agendamentosTableBody.innerHTML = ''; 

    if (agendamentos.length === 0) {
        agendamentosTableBody.innerHTML = '<tr><td colspan="9" class="text-center">Nenhum agendamento confirmado.</td></tr>';
        return;
    }

    agendamentos.forEach(agendamento => {
        const row = document.createElement('tr');
        
        // Tratamento de datas para o formato brasileiro
        const dataInicio = new Date(agendamento.inicio);
        const dataFim = new Date(agendamento.fim);
        const dataFormatada = dataInicio.toLocaleDateString('pt-BR');
        const horaInicio = dataInicio.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const horaFim = dataFim.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        row.innerHTML = `
            <td>${agendamento.agendamento_id}</td>
            <td>${agendamento.cliente}</td>
            <td>${agendamento.profissional}</td>
            <td>${agendamento.servico}</td>
            <td>${dataFormatada}</td>
            <td>${horaInicio}</td>
            <td>${horaFim}</td>
            <td>R$ ${parseFloat(agendamento.valor).toFixed(2)}</td>
            <td><span class="badge ${agendamento.status === 'agendado' ? 'bg-success' : 'bg-secondary'}">${agendamento.status}</span></td>
            <td>
                ${agendamento.status === 'agendado' 
                    ? `<button class="btn btn-sm btn-danger" onclick="cancelarAgendamento(${agendamento.agendamento_id})">Cancelar</button>` 
                    : '-'}
            </td>
        `;
        agendamentosTableBody.appendChild(row);
    });
}

// 2. Carregar Grade de Disponibilidade (Conectado à function obter_grade_disponibilidade)
async function fetchGradeDisponibilidade() {
    hideAlert();
    const dataSelecionada = dataGradeInput.value;
    
    if (!dataSelecionada) {
        gradeDisponibilidadeContent.innerHTML = '<p class="text-muted">Selecione uma data para ver a disponibilidade.</p>';
        return;
    }

    gradeDisponibilidadeContent.innerHTML = '<p class="text-center">Carregando grade...</p>';
    
    try {
        // Como você usa uma data variável, consumimos a Procedure que você criou que aceita parâmetros!
        const { data, error } = await supabaseClient
            .rpc('obter_grade_disponibilidade', { p_data: dataSelecionada });
            
        if (error) {
            console.error('Erro ao buscar grade:', error);
            showAlert(`Erro ao carregar grade: ${error.message}`);
            gradeDisponibilidadeContent.innerHTML = `<p class="text-center text-danger">Erro ao carregar grade: ${error.message}</p>`;
            return;
        }

        renderGradeDisponibilidade(data);

    } catch (e) {
        console.error('Erro inesperado ao buscar grade:', e);
        showAlert(`Erro inesperado: ${e.message}`);
    }
}

function renderGradeDisponibilidade(grade) {
    gradeDisponibilidadeContent.innerHTML = ''; 

    if (grade.length === 0) {
        gradeDisponibilidadeContent.innerHTML = '<p class="text-center">Nenhum horário disponível para esta data.</p>';
        return;
    }

    grade.forEach(item => {
        const div = document.createElement('div');
        div.classList.add('schedule-item');
        
        const isLivre = item.status === 'livre';
        
        if (isLivre) {
            div.classList.add('available');
            div.title = 'Disponível';
        } else {
            div.classList.add('unavailable');
            div.title = 'Indisponível';
        }

        const horarioFormatado = new Date(item.horario).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        div.innerHTML = `
            <strong>${horarioFormatado}</strong><br>
            <small>${item.profissional}</small><br>
            <small>${isLivre ? 'Livre' : 'Ocupado'}</small>
        `;
        gradeDisponibilidadeContent.appendChild(div);
    });
}

// 3. Submeter Formulário de Agendamento (Conectado à procedure criar_agendamento)
scheduleForm.addEventListener('submit', async (event) => {
    event.preventDefault(); 
    hideAlert();

    const clienteId = document.getElementById('clienteId').value;
    const profissionalId = document.getElementById('profissionalId').value;
    const servicoId = document.getElementById('servicoId').value;
    const dataAgendamento = document.getElementById('dataAgendamento').value;
    const horaAgendamento = document.getElementById('horaAgendamento').value;

    // Concatena data e hora para formar o TIMESTAMP que o PostgreSQL exige
    const dataHoraUnificada = `${dataAgendamento} ${horaAgendamento}:00`;

    // Parâmetros alinhados com a procedure criar_agendamento
    const params = {
        p_cliente_id: parseInt(clienteId),
        p_profissional_id: parseInt(profissionalId),
        p_servico_id: parseInt(servicoId),
        p_data_agendamento: dataHoraUnificada
    };

    try {
        const { data, error } = await supabaseClient.rpc('criar_agendamento', params);

        // 1. Verifica se houve um erro de sistema do Supabase
        if (error) {
            console.error('Erro na procedure de agendamento:', error);
            showAlert(`Erro do Banco: ${error.message}`); 
            return;
        }

        // 2. NOVO: Verifica se a procedure capturou uma exceção do Trigger e retornou como texto
        if (data && data.includes('Erro')) {
            console.error('Regra de negócio bloqueada:', data);
            showAlert(`Atenção: ${data}`); // Mostra o erro exato que o Trigger gerou
            return; // O "return" faz o código parar aqui, impedindo que o formulário limpe!
        }

        // 3. Se passou pelas validações, é sucesso real!
        showAlert('Agendamento realizado com sucesso!', 'success');
        scheduleForm.reset();
        fetchAgendamentosConfirmados();
        fetchGradeDisponibilidade();

    } catch (e) {
        console.error('Erro inesperado ao agendar:', e);
        showAlert(`Erro inesperado: ${e.message}`);
    }
});

    // 4. Cancelar Agendamento
window.cancelarAgendamento = async function(agendamentoId) {
    // Pede uma confirmação rápida antes de cancelar
    if (!confirm(`Tem certeza que deseja cancelar o agendamento #${agendamentoId}?`)) {
        return;
    }

    hideAlert();

    try {
        // Dispara a procedure que você criou no banco
        const { data, error } = await supabaseClient.rpc('cancelar_agendamento', {
            p_agendamento_id: agendamentoId
        });

        if (error) {
            console.error('Erro ao cancelar:', error);
            showAlert(`Erro do Banco: ${error.message}`);
            return;
        }

        // Exibe a mensagem de sucesso que a sua procedure retorna
        showAlert(data, 'success');
        
        // Recarrega as tabelas para atualizar a tela
        fetchAgendamentosConfirmados();
        fetchGradeDisponibilidade();

    } catch (e) {
        console.error('Erro inesperado ao cancelar:', e);
        showAlert(`Erro inesperado: ${e.message}`);
    }
};

// Inicialização: Carregar os dados ao carregar a página
document.addEventListener('DOMContentLoaded', () => {
    fetchAgendamentosConfirmados();
    
    // Define a data atual como padrão para a grade de disponibilidade
    const today = new Date().toISOString().split('T')[0];
    dataGradeInput.value = today;
    fetchGradeDisponibilidade();
});