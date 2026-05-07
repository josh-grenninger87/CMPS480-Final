let spendingChart = null;

// =========================
// Page Load
// =========================
document.addEventListener("DOMContentLoaded", () => {
    updateLoginDisplay();
    setupCategoryCards();
    buildTrendChart([]);
    loadPopularServices();
    loadSavedSubscriptions();
});

// =========================
// Login Display
// =========================
function updateLoginDisplay() {
    const loggedInUser = localStorage.getItem("loggedInUser");
    const loginBtn = document.getElementById("login-button");
    const loginText = document.querySelector(".login-text");

    if (!loginBtn || !loginText) return;

    if (loggedInUser) {
        loginText.innerHTML = `Signed in as<br>${loggedInUser}`;
        loginBtn.textContent = "↪";
        loginBtn.title = "Sign out";

        loginBtn.onclick = () => {
            localStorage.removeItem("loggedInUser");
            window.location.href = "auth.html";
        };
    } else {
        loginText.innerHTML = "Sign in to sync<br>across devices";
        loginBtn.textContent = "👤";

        loginBtn.onclick = () => {
            window.location.href = "auth.html";
        };
    }
}

// =========================
// Load Popular Services from MySQL
// =========================
async function loadPopularServices() {
    const grid = document.querySelector(".product-grid");

    if (!grid) return;

    try {
        const response = await fetch("/api/subscriptions");

        if (!response.ok) {
            throw new Error("Could not load popular subscriptions");
        }

        const services = await response.json();

        grid.innerHTML = "";

        services.forEach(service => {
            const card = document.createElement("div");
            card.className = "product-card";

            card.dataset.subName = service.name;
            card.dataset.company = service.name.split(" ")[0];
            card.dataset.logo = service.icon || getLogo(service.name);
            card.dataset.price = service.price;
            card.dataset.category = service.description || "other";

            card.innerHTML = `
                <div class="product-icon">${service.icon || getLogo(service.name)}</div>
                <div class="product-name">${service.name}</div>
                <div class="product-price">$${Number(service.price).toFixed(2)}/mo</div>
                <div class="price-trend trend-flat">● Stable</div>
                <button class="add-sub-btn">Add</button>
            `;

            card.addEventListener("click", () => {
                goToDetail(card);
            });

            const addButton = card.querySelector(".add-sub-btn");

            addButton.addEventListener("click", (event) => {
                event.stopPropagation();

                addSubscription({
                    name: service.name,
                    cost: service.price,
                    category: service.description || getCategoryFromName(service.name),
                    notes: "Added from subscription browser"
                });
            });

            grid.appendChild(card);
        });
    } catch (error) {
        console.error("Error loading popular services:", error);
        grid.innerHTML = "<p>Could not load popular subscriptions.</p>";
    }
}

// =========================
// Clickable Detail Navigation
// =========================
function goToDetail(el) {
    const { subName, company, logo, price } = el.dataset;

    window.location.href =
        `detail.html?name=${encodeURIComponent(subName)}` +
        `&company=${encodeURIComponent(company)}` +
        `&logo=${encodeURIComponent(logo)}` +
        `&price=${encodeURIComponent(price)}`;
}

// =========================
// Add Subscription
// =========================
async function addSubscription(subscription) {
    const email = localStorage.getItem("loggedInUser");

    if (!email) {
        alert("Please sign in before adding a subscription.");
        window.location.href = "auth.html";
        return;
    }

    try {
        const response = await fetch("/api/saved-subscriptions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                name: subscription.name,
                cost: subscription.cost,
                category: subscription.category,
                notes: subscription.notes
            })
        });

        if (!response.ok) {
            throw new Error("Could not add subscription");
        }

        alert(`${subscription.name} was added to your saved subscriptions.`);
        loadSavedSubscriptions();
    } catch (error) {
        console.error("Error adding subscription:", error);
        alert("Could not add subscription.");
    }
}

// =========================
// Delete Subscription
// =========================
async function deleteSubscription(id, name) {
    const email = localStorage.getItem("loggedInUser");

    if (!email) {
        alert("Please sign in first.");
        return;
    }

    const confirmed = confirm(`Delete ${name} from your subscriptions?`);

    if (!confirmed) return;

    try {
        const response = await fetch(
            `/api/saved-subscriptions/${id}?email=${encodeURIComponent(email)}`,
            { method: "DELETE" }
        );

        if (!response.ok) {
            throw new Error("Could not delete subscription");
        }

        loadSavedSubscriptions();
    } catch (error) {
        console.error("Error deleting subscription:", error);
        alert("Could not delete subscription.");
    }
}

// =========================
// Category Cards
// =========================
function setupCategoryCards() {
    document.querySelectorAll(".category-card").forEach(card => {
        card.addEventListener("click", () => {
            card.classList.add("selected");
            setTimeout(() => card.classList.remove("selected"), 300);
        });
    });
}

// =========================
// Load Saved Subscriptions by Logged-In User
// =========================
async function loadSavedSubscriptions() {
    const email = localStorage.getItem("loggedInUser");
    const list = document.querySelector(".prescription-list");

    if (!list) return;

    if (!email) {
        updateAnalytics([]);
        renderSavedSubscriptions([]);
        buildTrendChart([]);
        return;
    }

    try {
        const response = await fetch(`/api/saved-subscriptions?email=${encodeURIComponent(email)}`);

        if (!response.ok) {
            throw new Error("Could not load saved subscriptions");
        }

        const subscriptions = await response.json();

        updateAnalytics(subscriptions);
        renderSavedSubscriptions(subscriptions);
        buildTrendChart(subscriptions);
    } catch (error) {
        console.error("Error loading saved subscriptions:", error);
    }
}

// =========================
// Render Saved Subscriptions
// =========================
function renderSavedSubscriptions(subscriptions) {
    const list = document.querySelector(".prescription-list");

    if (!list) return;

    list.innerHTML = "";

    if (subscriptions.length === 0) {
        list.innerHTML = `
            <div class="prescription-item">
                <div class="prescription-info">
                    <div class="prescription-name">No subscriptions found</div>
                    <div class="prescription-details">Sign in or create an account to view saved subscriptions.</div>
                </div>
            </div>
        `;
        return;
    }

    subscriptions.forEach(sub => {
        const item = document.createElement("div");
        item.className = "prescription-item";

        item.dataset.subName = sub.name;
        item.dataset.company = sub.name.split(" ")[0];
        item.dataset.logo = getLogo(sub.name);
        item.dataset.price = sub.cost;

        item.innerHTML = `
            <div class="prescription-info">
                <div class="prescription-name">${sub.name}</div>
                <div class="prescription-details">
                    ${sub.notes || sub.category || "Subscription"}
                    ${sub.renewal_date ? " • Next bill: " + formatDate(sub.renewal_date) : ""}
                </div>
            </div>

            <div class="prescription-right">
                <span class="change-pill change-flat">● Stable</span>
                <div class="prescription-badge">$${Number(sub.cost).toFixed(2)}</div>
                <button class="delete-sub-btn">Delete</button>
            </div>
        `;

        const deleteButton = item.querySelector(".delete-sub-btn");

        deleteButton.addEventListener("click", (event) => {
            event.stopPropagation();
            deleteSubscription(sub.id, sub.name);
        });

        item.addEventListener("click", () => {
            goToDetail(item);
        });

        list.appendChild(item);
    });
}

// =========================
// Update Analytics Cards
// =========================
function updateAnalytics(subscriptions) {
    const activeSubs = subscriptions.filter(sub => {
        return !sub.status || sub.status.toLowerCase() === "active";
    });

    const monthlyTotal = activeSubs.reduce((sum, sub) => {
        return sum + Number(sub.cost || 0);
    }, 0);

    const annualTotal = monthlyTotal * 12;
    const avgCost = activeSubs.length > 0 ? monthlyTotal / activeSubs.length : 0;

    const monthlySpendEl = document.getElementById("monthly-spend");
    const activeCountEl = document.getElementById("active-count");
    const annualCostEl = document.getElementById("annual-cost");
    const averageCostEl = document.getElementById("average-cost");

    if (monthlySpendEl) monthlySpendEl.textContent = `$${monthlyTotal.toFixed(2)}`;
    if (activeCountEl) activeCountEl.textContent = `${activeSubs.length} active subscriptions`;
    if (annualCostEl) annualCostEl.textContent = `$${annualTotal.toFixed(2)}`;
    if (averageCostEl) averageCostEl.textContent = `$${avgCost.toFixed(2)}/mo`;
}

// =========================
// Spending Trend Chart
// =========================
function buildTrendChart(subscriptions = []) {
    const ctx = document.getElementById("trend-chart");

    if (!ctx) return;

    ctx.style.maxHeight = "140px";

    const monthlyTotal = subscriptions.reduce((sum, sub) => {
        const isActive = !sub.status || sub.status.toLowerCase() === "active";
        return isActive ? sum + Number(sub.cost || 0) : sum;
    }, 0);

    const chartData = [
        monthlyTotal * 0.82,
        monthlyTotal * 0.85,
        monthlyTotal * 0.88,
        monthlyTotal * 0.91,
        monthlyTotal * 0.95,
        monthlyTotal * 0.98,
        monthlyTotal
    ].map(value => Number(value.toFixed(2)));

    if (spendingChart) {
        spendingChart.destroy();
    }

    spendingChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb"],
            datasets: [{
                label: "Total Monthly Spend",
                data: chartData,
                borderColor: "#667eea",
                backgroundColor: "rgba(102,126,234,0.08)",
                borderWidth: 2.5,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: "#667eea",
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: c => "$" + c.parsed.y.toFixed(2)
                    }
                }
            },
            layout: {
                padding: {
                    bottom: 4
                }
            },
            scales: {
                y: {
                    ticks: {
                        callback: v => "$" + v
                    },
                    grid: {
                        color: "rgba(0,0,0,0.05)"
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// =========================
// Helpers
// =========================
function getLogo(name) {
    const lower = name.toLowerCase();

    if (lower.includes("netflix")) return "N";
    if (lower.includes("spotify")) return "♪";
    if (lower.includes("amazon")) return "📦";
    if (lower.includes("adobe")) return "Ps";
    if (lower.includes("disney")) return "D+";
    if (lower.includes("youtube")) return "▶";
    if (lower.includes("apple")) return "🎵";

    return name.charAt(0).toUpperCase();
}

function getCategoryFromName(name) {
    const lower = name.toLowerCase();

    if (lower.includes("netflix") || lower.includes("disney") || lower.includes("hbo") || lower.includes("hulu")) {
        return "streaming";
    }

    if (lower.includes("spotify") || lower.includes("apple music") || lower.includes("youtube music")) {
        return "music";
    }

    if (lower.includes("adobe")) {
        return "software";
    }

    if (lower.includes("amazon")) {
        return "other";
    }

    return "other";
}

function formatDate(dateString) {
    const date = new Date(dateString);

    if (isNaN(date)) {
        return dateString;
    }

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
    });
}