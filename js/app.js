let spendingChart = null;
 
document.addEventListener('DOMContentLoaded', () => {
    updateLoginDisplay();
    setupClickables();
    buildTrendChart([]);
    loadSavedSubscriptions();
});
 
// =========================
// Login Display
// =========================
function updateLoginDisplay() {
    const email = localStorage.getItem('loggedInUser');
    const loginBtn  = document.getElementById('login-button');
    const loginText = document.getElementById('login-text');
    const addForm   = document.getElementById('add-sub-form');
    const addMsg    = document.getElementById('add-sub-login-msg');
 
    if (!loginBtn) return;
 
    if (email) {
        if (loginText) loginText.innerHTML = `Signed in as<br>${email}`;
        loginBtn.textContent = '↪';
        loginBtn.title = 'Sign out';
        loginBtn.onclick = () => {
            localStorage.removeItem('loggedInUser');
            window.location.reload();
        };
        if (addForm) addForm.style.display = 'block';
        if (addMsg)  addMsg.style.display  = 'none';
    } else {
        if (loginText) loginText.innerHTML = 'Sign in to sync<br>across devices';
        loginBtn.textContent = '👤';
        loginBtn.title = 'Sign in';
        loginBtn.onclick = () => { window.location.href = 'auth.html'; };
        if (addForm) addForm.style.display = 'none';
        if (addMsg)  addMsg.style.display  = 'block';
    }
}
 
// =========================
// Clickable Cards
// =========================
function setupClickables() {
    document.querySelectorAll('[data-sub-name]').forEach(el => {
        el.style.cursor = 'pointer';
        el.addEventListener('click', () => {
            const { subName, company, logo, price } = el.dataset;
            window.location.href =
                `detail.html?name=${encodeURIComponent(subName)}&company=${encodeURIComponent(company)}&logo=${encodeURIComponent(logo)}&price=${price}`;
        });
    });
}
 
// =========================
// Load Saved Subscriptions
// =========================
async function loadSavedSubscriptions() {
    const email = localStorage.getItem('loggedInUser');
    const list  = document.getElementById('saved-list');
    if (!list) return;
 
    if (!email) {
        updateAnalytics([]);
        return;
    }
 
    try {
        const res = await fetch(`/api/saved-subscriptions?email=${encodeURIComponent(email)}`);
        if (!res.ok) throw new Error('Failed to load');
        const subs = await res.json();
        updateAnalytics(subs);
        buildTrendChart(subs);
        renderSavedSubscriptions(subs);
    } catch (err) {
        console.error('Error loading subscriptions:', err);
        list.innerHTML = `<div class="prescription-item"><div class="prescription-info">
            <div class="prescription-name">Could not load subscriptions</div>
            <div class="prescription-details">Check that the server is running.</div>
        </div></div>`;
    }
}
 
// =========================
// Render Saved Subscriptions
// =========================
function renderSavedSubscriptions(subs) {
    const list = document.getElementById('saved-list');
    if (!list) return;
 
    if (subs.length === 0) {
        list.innerHTML = `<div class="prescription-item"><div class="prescription-info">
            <div class="prescription-name">No subscriptions yet</div>
            <div class="prescription-details">Use the form below to add your first one.</div>
        </div></div>`;
        return;
    }
 
    list.innerHTML = subs.map(sub => `
        <div class="prescription-item" style="cursor:pointer"
             data-sub-name="${sub.name}"
             data-company="${sub.name.split(' ')[0]}"
             data-logo="${getLogo(sub.name)}"
             data-price="${sub.cost}">
            <div class="prescription-info">
                <div class="prescription-name">${sub.name}</div>
                <div class="prescription-details">
                    ${sub.category || 'Subscription'}
                    ${sub.renewal_date ? ' · Next bill: ' + formatDate(sub.renewal_date) : ''}
                    ${sub.notes ? ' · ' + sub.notes : ''}
                </div>
            </div>
            <div class="prescription-right">
                <span class="change-pill change-flat">● Stable</span>
                <div class="prescription-badge">$${Number(sub.cost).toFixed(2)}</div>
            </div>
        </div>
    `).join('');
 
    // Make newly rendered items clickable
    list.querySelectorAll('[data-sub-name]').forEach(el => {
        el.addEventListener('click', () => {
            const { subName, company, logo, price } = el.dataset;
            window.location.href =
                `detail.html?name=${encodeURIComponent(subName)}&company=${encodeURIComponent(company)}&logo=${encodeURIComponent(logo)}&price=${price}`;
        });
    });
}
 
// =========================
// Add Subscription
// =========================
async function addSubscription() {
    const email   = localStorage.getItem('loggedInUser');
    const name    = document.getElementById('sub-name').value.trim();
    const cost    = document.getElementById('sub-cost').value.trim();
    const cat     = document.getElementById('sub-category').value;
    const renewal = document.getElementById('sub-renewal').value;
    const notes   = document.getElementById('sub-notes').value.trim();
    const errEl   = document.getElementById('add-sub-error');
 
    errEl.style.display = 'none';
 
    if (!name || !cost) {
        errEl.textContent = 'Name and cost are required.';
        errEl.style.display = 'block';
        return;
    }
 
    try {
        const res = await fetch('/api/add-subscription', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_email:   email,
                name:         name,
                cost:         parseFloat(cost),
                category:     cat,
                renewal_date: renewal || null,
                notes:        notes,
                status:       'active'
            })
        });
 
        if (!res.ok) {
            const data = await res.json();
            errEl.textContent = data.error || 'Failed to add subscription.';
            errEl.style.display = 'block';
            return;
        }
 
        // Clear the form
        document.getElementById('sub-name').value    = '';
        document.getElementById('sub-cost').value    = '';
        document.getElementById('sub-category').value = '';
        document.getElementById('sub-renewal').value = '';
        document.getElementById('sub-notes').value   = '';
 
        showToast('✅ Subscription added!');
        loadSavedSubscriptions(); // Refresh the list
    } catch (err) {
        console.error('Error adding subscription:', err);
        errEl.textContent = 'Could not connect to server.';
        errEl.style.display = 'block';
    }
}
 
// =========================
// Analytics
// =========================
function updateAnalytics(subs) {
    const active = subs.filter(s => !s.status || s.status.toLowerCase() === 'active');
    const monthly = active.reduce((sum, s) => sum + Number(s.cost || 0), 0);
    const annual  = monthly * 12;
    const avg     = active.length > 0 ? monthly / active.length : 0;
 
    const el = id => document.getElementById(id);
    if (el('monthly-spend'))  el('monthly-spend').textContent  = '$' + monthly.toFixed(2);
    if (el('active-count'))   el('active-count').textContent   = active.length + ' active subscriptions';
    if (el('annual-cost'))    el('annual-cost').textContent    = '$' + annual.toFixed(2);
    if (el('average-cost'))   el('average-cost').textContent   = '$' + avg.toFixed(2) + '/mo';
}
 
// =========================
// Spending Trend Chart
// =========================
function buildTrendChart(subs = []) {
    const ctx = document.getElementById('trend-chart');
    if (!ctx) return;
    ctx.style.maxHeight = '140px';
 
    const monthly = subs
        .filter(s => !s.status || s.status.toLowerCase() === 'active')
        .reduce((sum, s) => sum + Number(s.cost || 0), 0);
 
    const base = monthly > 0 ? monthly : 0;
    const data = [0.82, 0.85, 0.88, 0.91, 0.95, 0.98, 1].map(f => +(base * f).toFixed(2));
 
    if (spendingChart) spendingChart.destroy();
 
    spendingChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'],
            datasets: [{
                label: 'Total Monthly Spend',
                data,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102,126,234,0.08)',
                borderWidth: 2.5,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#667eea',
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: c => '$' + c.parsed.y.toFixed(2) } }
            },
            layout: { padding: { bottom: 4 } },
            scales: {
                y: { ticks: { callback: v => '$' + v }, grid: { color: 'rgba(0,0,0,0.05)' } },
                x: { grid: { display: false } }
            }
        }
    });
}
 
// =========================
// Helpers
// =========================
function getLogo(name) {
    const l = name.toLowerCase();
    if (l.includes('netflix'))  return 'N';
    if (l.includes('spotify'))  return '♪';
    if (l.includes('amazon'))   return '📦';
    if (l.includes('adobe'))    return 'Ps';
    if (l.includes('disney'))   return 'D+';
    if (l.includes('youtube'))  return '▶';
    if (l.includes('apple'))    return '🎵';
    return name.charAt(0).toUpperCase();
}
 
function formatDate(str) {
    const d = new Date(str);
    return isNaN(d) ? str : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
 
function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.style.display = 'block';
    setTimeout(() => { t.style.display = 'none'; }, 2500);
}
 