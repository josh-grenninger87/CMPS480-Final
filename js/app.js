const mockDB = {
    subscriptions: [
        { id: 1, name: 'Netflix Premium', cost: 15.49, category: 'streaming', renewalDate: '2026-02-20', status: 'active', notes: '4 screens • Ultra HD quality' },
        { id: 2, name: 'Spotify Family',  cost: 16.99, category: 'music',     renewalDate: '2026-02-25', status: 'active', notes: '6 accounts included' },
        { id: 3, name: 'Adobe Creative Cloud', cost: 54.99, category: 'software', renewalDate: '2026-02-28', status: 'active', notes: 'All apps included' },
        { id: 4, name: 'Amazon Prime',    cost: 14.99, category: 'other',     renewalDate: '2026-03-05', status: 'active', notes: 'Free shipping + video' }
    ],
    nextId: 5
};

// ── Navigation ──────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // Make every element with data-sub-name clickable → detail page
    document.querySelectorAll('[data-sub-name]').forEach(el => {
        el.style.cursor = 'pointer';
        el.addEventListener('click', () => {
            const { subName, company, logo, price } = el.dataset;
            window.location.href =
                `detail.html?name=${encodeURIComponent(subName)}&company=${encodeURIComponent(company)}&logo=${encodeURIComponent(logo)}&price=${price}`;
        });
    });

    // Login toggle
    const loginBtn  = document.getElementById('login-button');
    const loginText = document.querySelector('.login-text');
    let loggedIn = false;
    if (loginBtn) {
        loginBtn.addEventListener('click', () => {
            loggedIn = !loggedIn;
            loginText.innerHTML = loggedIn ? 'Welcome back!<br>Sync enabled' : 'Sign in to sync<br>across devices';
            loginBtn.style.transform = 'scale(1.1)';
            setTimeout(() => loginBtn.style.transform = 'scale(1)', 150);
        });
    }

    // Category cards
    document.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', () => {
            const name = card.querySelector('.category-name').textContent.trim();
            alert(`Browsing category:\n\n${name}`);
            card.classList.add('selected');
            setTimeout(() => card.classList.remove('selected'), 300);
        });
    });

    // Spending trend chart
    buildTrendChart();
});

function buildTrendChart() {
    const ctx = document.getElementById('trend-chart');
    if (!ctx) return;

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'],
            datasets: [{
                label: 'Total Monthly Spend',
                data: [82.46, 84.96, 84.96, 87.46, 87.46, 94.46, 102.46],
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
            scales: {
                y: { ticks: { callback: v => '$' + v }, grid: { color: 'rgba(0,0,0,0.05)' } },
                x: { grid: { display: false } }
            }
        }
    });
}