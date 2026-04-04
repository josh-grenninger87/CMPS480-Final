const params  = new URLSearchParams(window.location.search);
const name    = params.get('name')    || 'Subscription';
const company = params.get('company') || 'Company';
const logo    = params.get('logo')    || '?';
const price   = parseFloat(params.get('price') || '10');

// ── Header ───────────────────────────────────────────────────────────────────
document.getElementById('logo').textContent   = logo;
document.getElementById('name').textContent   = name;
document.getElementById('price').textContent  = '$' + price.toFixed(2) + '/mo';
document.getElementById('annual').textContent = 'Annual cost: $' + (price * 12).toFixed(2);
document.getElementById('company1').textContent = company;

// ── Price History Chart ───────────────────────────────────────────────────────
const history = [
    +(price * 0.82).toFixed(2),
    +(price * 0.85).toFixed(2),
    +(price * 0.88).toFixed(2),
    +(price * 0.90).toFixed(2),
    +(price * 0.93).toFixed(2),
    +(price * 0.97).toFixed(2),
    price
];

new Chart(document.getElementById('chart'), {
    type: 'line',
    data: {
        labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'],
        datasets: [{
            data: history,
            borderColor: '#667eea',
            backgroundColor: 'rgba(102,126,234,0.08)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: history.map((_, i) =>
                i === history.length - 1 ? '#dc2626' : '#667eea'
            ),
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
            y: { ticks: { callback: v => '$' + v.toFixed(2) }, grid: { color: 'rgba(0,0,0,0.05)' } },
            x: { grid: { display: false } }
        }
    }
});

// ── Plans Table ───────────────────────────────────────────────────────────────
function buildTable(rows, elementId) {
    document.getElementById(elementId).innerHTML = rows.map(item => {
        const diff    = +(price - item.price).toFixed(2);
        const isCurrent = item.current || false;
        const savingsHtml = isCurrent
            ? '<span style="color:#718096">— current</span>'
            : diff > 0
                ? `<span style="color:#059669;font-weight:600">Save $${diff.toFixed(2)}</span>`
                : `<span style="color:#dc2626;font-weight:600">+$${Math.abs(diff).toFixed(2)}</span>`;
        return `
            <div class="row${isCurrent ? ' row-current' : ''}">
                <span>${item.name}</span>
                <span>$${item.price.toFixed(2)}</span>
                ${savingsHtml}
            </div>`;
    }).join('');
}

buildTable([
    { name: company + ' Basic',             price: +(price * 0.55).toFixed(2) },
    { name: company + ' Standard',          price: +(price * 0.78).toFixed(2) },
    { name: company + ' Premium (current)', price: price, current: true },
    { name: company + ' Family',            price: +(price * 1.38).toFixed(2) }
], 'table1');

buildTable([
    { name: 'Competitor A', price: +(price * 0.88).toFixed(2) },
    { name: 'Competitor B', price: +(price * 0.72).toFixed(2) },
    { name: 'Competitor C', price: +(price * 1.12).toFixed(2) },
    { name: 'Competitor D', price: +(price * 0.65).toFixed(2) }
], 'table2');