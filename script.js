// --- CONFIGURACIÓN DE SUPABASE ---
// Reemplaza con tu URL y tu clave 'anon' de Supabase
const SUPABASE_URL = 'https://gvgbubpcvhuhlykvkpon.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd2Z2J1YnBjdmh1aGx5a3ZrcG9uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIzMjc4NTUsImV4cCI6MjA3NzkwMzg1NX0.nh0O76IcExufrHRxnln1L7YbaswTSdI3CJ8tZ0BNvvs';

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

document.addEventListener('DOMContentLoaded', () => {
    // --- Referencias a elementos del DOM ---
    const loginContainer = document.getElementById('login-container');
    const appContainer = document.getElementById('app-container');
    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');
    const logoutBtn = document.getElementById('logout-btn');
    const userInfoSpan = document.getElementById('user-info');

    const showFormBtn = document.getElementById('show-form-btn');
    const showClanBtn = document.getElementById('show-clan-btn');
    const showAdminBtn = document.getElementById('show-admin-btn');

    const formSection = document.getElementById('form-section');
    const clanSection = document.getElementById('clan-section');
    const adminSection = document.getElementById('admin-section');

    const supporterForm = document.getElementById('supporter-form');
    const formSuccess = document.getElementById('form-success');
    const duplicateError = document.getElementById('duplicate-error');
    const clanTbody = document.getElementById('clan-tbody');
    const emptyClanMessage = document.getElementById('empty-clan-message');

    const createUserForm = document.getElementById('create-user-form');
    const userCreateSuccess = document.getElementById('user-create-success');
    const userCreateError = document.getElementById('user-create-error');
    
    const adminSummaryList = document.getElementById('admin-summary-list');
    const emptySummaryMessage = document.getElementById('empty-summary-message');
    const adminDetailsContainer = document.getElementById('admin-details-container');
    const adminDetailsTitle = document.getElementById('admin-details-title');
    const allClanTbody = document.getElementById('all-clan-tbody');
    const exportBtn = document.getElementById('export-btn');

    const cedulaInput = document.getElementById('cedula');
    const telefonoInput = document.getElementById('telefono');
    const submitBtn = supporterForm.querySelector('button[type="submit"]');

    // --- Estado de la Aplicación ---
    const CURRENT_USER_KEY = 'currentUser';
    let currentUser = null;
    let progressChart = null;
    let currentGoal = 10;

    // --- Funciones de Autenticación y Gestión de Usuarios ---
    const checkLoginStatus = async () => {
        const userJson = localStorage.getItem(CURRENT_USER_KEY);
        if (userJson) {
            currentUser = JSON.parse(userJson);
            showApp();
        }
    };

    const showApp = () => {
        loginContainer.classList.add('hidden');
        appContainer.classList.remove('hidden');
        userInfoSpan.textContent = `(${currentUser.username})`;
        setupUIForRole();
        renderClan();
    };

    const showLogin = () => {
        appContainer.classList.add('hidden');
        loginContainer.classList.remove('hidden');
        currentUser = null;
    };

    const setupUIForRole = () => {
        if (currentUser.role === 'administrador') {
            showAdminBtn.classList.remove('hidden');
            exportBtn.classList.remove('hidden');
        } else {
            showAdminBtn.classList.add('hidden');
            exportBtn.classList.add('hidden');
        }
    };

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .eq('password', password)
            .single();

        if (error || !data) {
            loginError.classList.remove('hidden');
        } else {
            currentUser = data;
            localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(data));
            loginError.classList.add('hidden');
            showApp();
        }
    });

    logoutBtn.addEventListener('click', () => {
        if (confirm('¿Estás seguro de que deseas cerrar sesión?')) {
            localStorage.removeItem(CURRENT_USER_KEY);
            showLogin();
        }
    });

    // --- Lógica de Pestañas ---
    const switchTab = (activeBtn, activeSection) => {
        document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(section => section.classList.remove('active'));
        activeBtn.classList.add('active');
        activeSection.classList.add('active');
    };

    showFormBtn.addEventListener('click', () => switchTab(showFormBtn, formSection));
    showClanBtn.addEventListener('click', () => {
        switchTab(showClanBtn, clanSection);
        renderClan();
    });
    showAdminBtn.addEventListener('click', () => {
        switchTab(showAdminBtn, adminSection);
        renderAdminSummary();
        if (currentUser.role === 'administrador') {
            updateChart();
        }
    });

    // --- Validación en tiempo real ---
    cedulaInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 11);
        duplicateError.classList.add('hidden');
    });
    telefonoInput.addEventListener('input', (e) => e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10));

    // --- Lógica del Formulario de Registro de Miembros ---
    supporterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const clean = (str) => str.trim();
        const newCedula = clean(cedulaInput.value);
        
        const { data: existingMember, error: fetchError } = await supabase
            .from('clan_members')
            .select('*, users!inner(username)')
            .eq('cedula', newCedula)
            .single();

        if (fetchError && fetchError.code !== 'PGRST116') {
            console.error('Error checking duplicate:', fetchError);
            return;
        }

        if (existingMember) {
            if (existingMember.users.username === currentUser.username) {
                duplicateError.textContent = 'Error: Esta persona ya está registrada en tu clan.';
            } else {
                duplicateError.textContent = 'Error: Esta persona ya está registrada en otro clan.';
            }
            duplicateError.classList.remove('hidden');
            formSuccess.classList.add('hidden');
            return;
        }

        const newSupporter = {
            nombre: clean(document.getElementById('nombre').value),
            apellido: clean(document.getElementById('apellido').value),
            cedula: newCedula,
            telefono: clean(telefonoInput.value),
            centro_votacion: clean(document.getElementById('centro_votacion').value),
            numero_mesa: clean(document.getElementById('numero_mesa').value),
            added_by: currentUser.id,
        };

        submitBtn.disabled = true;
        submitBtn.textContent = 'Guardando...';

        const { error: insertError } = await supabase.from('clan_members').insert([newSupporter]);

        setTimeout(() => {
            if (insertError) {
                console.error('Error inserting member:', insertError);
                alert('Hubo un error al guardar. Inténtalo de nuevo.');
            } else {
                formSuccess.classList.remove('hidden');
                setTimeout(() => formSuccess.classList.add('hidden'), 3000);
                supporterForm.reset();
                if (currentUser.role === 'administrador') updateChart();
            }
            submitBtn.disabled = false;
            submitBtn.textContent = 'Agregar a mi Clan';
        }, 500);
    });

    // --- Lógica del Formulario de Creación de Usuarios (Admin) ---
    createUserForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newUsername = document.getElementById('new-username').value;
        const newPassword = document.getElementById('new-password').value;
        const newRole = document.getElementById('new-role').value;

        const { data, error } = await supabase.from('users').insert([{ username: newUsername, password: newPassword, role: newRole }]);
        
        if (error) {
            userCreateError.classList.remove('hidden');
            userCreateSuccess.classList.add('hidden');
        } else {
            userCreateSuccess.classList.remove('hidden');
            userCreateError.classList.add('hidden');
            setTimeout(() => userCreateSuccess.classList.add('hidden'), 3000);
            createUserForm.reset();
        }
    });

    // --- Funciones de Renderizado ---
    const renderClan = async () => {
        const { data: myClan, error } = await supabase
            .from('clan_members')
            .select('*')
            .eq('added_by', currentUser.id);
        
        clanTbody.innerHTML = '';
        if (error || !myClan || myClan.length === 0) {
            emptyClanMessage.classList.remove('hidden');
            return;
        }
        emptyClanMessage.classList.add('hidden');
        myClan.forEach(p => {
            clanTbody.innerHTML += `<tr><td>${p.nombre}</td><td>${p.apellido}</td><td>${p.cedula}</td><td>${p.telefono}</td><td>${p.centro_votacion}</td><td>${p.numero_mesa}</td></tr>`;
        });
    };
    
    const renderAdminSummary = async () => {
        const { data: allMembers, error } = await supabase
            .from('clan_members')
            .select('*, users!inner(username, id)');
        
        adminSummaryList.innerHTML = '';
        adminDetailsContainer.classList.add('hidden');
        
        if (error || !allMembers || allMembers.length === 0) {
            emptySummaryMessage.classList.remove('hidden');
            return;
        }
        emptySummaryMessage.classList.add('hidden');

        const counts = {};
        allMembers.forEach(m => {
            const username = m.users.username;
            const userId = m.users.id;
            counts[username] = { count: (counts[username]?.count || 0) + 1, id: userId };
        });

        for (const user in counts) {
            const li = document.createElement('li');
            li.innerHTML = `
                <span class="summary-user" data-userid="${counts[user].id}" data-username="${user}">${user}</span>
                <span class="summary-count">${counts[user].count}</span>
            `;
            adminSummaryList.appendChild(li);
        }
    };

    adminSummaryList.addEventListener('click', (e) => {
        if (e.target.classList.contains('summary-user')) {
            const username = e.target.dataset.username;
            const userId = e.target.dataset.userid;
            showUserDetails(username, userId);
        }
    });

    const showUserDetails = async (username, userId) => {
        const { data: userMembers, error } = await supabase
            .from('clan_members')
            .select('*')
            .eq('added_by', userId);
        
        adminDetailsTitle.textContent = `Personal agregado por: ${username}`;
        allClanTbody.innerHTML = '';
        if (userMembers) {
            userMembers.forEach(p => {
                allClanTbody.innerHTML += `<tr><td>${p.nombre}</td><td>${p.apellido}</td><td>${p.cedula}</td><td>${p.centro_votacion}</td><td>${p.numero_mesa}</td></tr>`;
            });
        }
        adminDetailsContainer.classList.remove('hidden');
    };

    // --- Lógica del Gráfico Dinámico ---
    const updateChart = async () => {
        const { data: allMembers, error } = await supabase
            .from('clan_members')
            .select('*, users!inner(username)');
        
        if (error || !allMembers) return;

        const counts = {};
        allMembers.forEach(m => {
            const username = m.users.username;
            counts[username] = (counts[username] || 0) + 1;
        });

        const labels = Object.keys(counts);
        const data = Object.values(counts);

        if (currentGoal === 10 && data.some(count => count >= 10)) {
            currentGoal = 30;
        }
        const goalData = labels.map(() => currentGoal);

        const ctx = document.getElementById('progressChart').getContext('2d');
        if (progressChart) {
            progressChart.data.labels = labels;
            progressChart.data.datasets[0].data = data;
            progressChart.data.datasets[1].data = goalData;
            progressChart.update('active');
        } else {
            progressChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        { label: 'Personas Agregadas', data: data, backgroundColor: 'rgba(0, 123, 255, 0.6)', borderColor: 'rgba(0, 123, 255, 1)', borderWidth: 1 },
                        { label: `Meta: ${currentGoal}`, data: goalData, type: 'line', borderColor: 'rgba(255, 99, 132, 1)', borderWidth: 2, fill: false, pointRadius: 0, tension: 0 }
                    ]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    scales: { y: { beginAtZero: true, suggestedMax: currentGoal > 10 ? 35 : 15 } },
                    plugins: { legend: { display: true, position: 'top' }, tooltip: { mode: 'index', intersect: false } },
                    animation: { duration: 1000, easing: 'easeInOutQuad' }
                }
            });
        }
    };

    // --- Función de Exportar a TXT ---
    exportBtn.addEventListener('click', async () => {
        const { data: clan, error } = await supabase.from('clan_members').select('*, users!inner(username)');
        if (error || !clan || clan.length === 0) {
            alert('No hay datos para exportar.');
            return;
        }
        const headers = ['nombre', 'apellido', 'cedula', 'telefono', 'centro_votacion', 'numero_mesa', 'agregado_por'];
        let fileContent = '';
        headers.forEach(header => {
            fileContent += header;
            clan.forEach(member => {
                const value = header === 'agregado_por' ? member.users.username : member[header];
                fileContent += '\n' + value;
            });
            fileContent += '\n\n';
        });
        const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'todo-el-clan-por-columnas.txt'; a.style.display = 'none';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    // Inicializar la aplicación
    checkLoginStatus();
});