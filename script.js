// State Management
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let editId = null;
let expenseChart = null;

// DOM Elements
const balanceEl = document.getElementById('balance');
const incomeTotalEl = document.getElementById('income-total');
const expenseTotalEl = document.getElementById('expense-total');
const transactionListEl = document.getElementById('transaction-list');
const expenseForm = document.getElementById('expense-form');
const titleInput = document.getElementById('title');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const formTitle = document.getElementById('form-title');
const searchInput = document.getElementById('search');
const filterCategory = document.getElementById('filter-category');
const themeToggle = document.getElementById('checkbox');
const monthlyStatsEl = document.getElementById('monthly-stats');
const noDataEl = document.getElementById('no-data');
const clearAllBtn = document.getElementById('clear-all');

// Initialize App
function init() {
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;

    // Load Theme
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme) {
        document.documentElement.setAttribute('data-theme', currentTheme);
        if (currentTheme === 'dark') {
            themeToggle.checked = true;
        }
    }

    render();
}

// Format Currency
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    }).format(amount);
}

// Update Totals and Balance
function updateTotals() {
    const totals = transactions.reduce((acc, current) => {
        if (current.category === 'Income') {
            acc.income += parseFloat(current.amount);
        } else {
            acc.expense += parseFloat(current.amount);
        }
        return acc;
    }, { income: 0, expense: 0 });

    const balance = totals.income - totals.expense;

    balanceEl.textContent = formatCurrency(balance);
    incomeTotalEl.textContent = formatCurrency(totals.income);
    expenseTotalEl.textContent = formatCurrency(totals.expense);
}

// Render Transactions Table
function renderTransactions(filterText = '', categoryFilter = 'All') {
    transactionListEl.innerHTML = '';

    const filtered = transactions.filter(t => {
        const matchesSearch = t.title.toLowerCase().includes(filterText.toLowerCase());
        const matchesCategory = categoryFilter === 'All' || t.category === categoryFilter;
        return matchesSearch && matchesCategory;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filtered.length === 0) {
        noDataEl.classList.remove('hidden');
    } else {
        noDataEl.classList.add('hidden');
    }

    filtered.forEach(t => {
        const row = document.createElement('tr');
        const amountClass = t.category === 'Income' ? 'text-success' : 'text-danger';
        const amountPrefix = t.category === 'Income' ? '+' : '-';

        row.innerHTML = `
            <td>${t.date}</td>
            <td>${t.title}</td>
            <td><span class="category-tag category-${t.category}">${t.category}</span></td>
            <td class="${amountClass} font-bold">${amountPrefix}${formatCurrency(t.amount)}</td>
            <td class="text-right">
                <button class="action-btn edit-btn" onclick="editTransaction('${t.id}')">✎</button>
                <button class="action-btn delete-btn" onclick="deleteTransaction('${t.id}')">🗑</button>
            </td>
        `;
        transactionListEl.appendChild(row);
    });
}

// Update Chart
function updateChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');

    // Group totals by category (excluding income)
    const categoryTotals = {};
    transactions.forEach(t => {
        if (t.category !== 'Income') {
            categoryTotals[t.category] = (categoryTotals[t.category] || 0) + parseFloat(t.amount);
        }
    });

    const categories = Object.keys(categoryTotals);
    const amounts = Object.values(categoryTotals);

    if (expenseChart) {
        expenseChart.destroy();
    }

    if (categories.length === 0) return;

    // Determine colors based on theme
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#94a3b8' : '#64748b';

    expenseChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: categories,
            datasets: [{
                label: 'Expenses by Category',
                data: amounts,
                backgroundColor: [
                    '#f59e0b', // Food
                    '#3b82f6', // Travel
                    '#a855f7', // Shopping
                    '#f43f5e', // Bills
                    '#64748b'  // Other
                ],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: textColor }
                },
                x: {
                    ticks: { color: textColor }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });
}

// Update Monthly Summary
function updateMonthlySummary() {
    const monthlyData = {};
    transactions.forEach(t => {
        const date = new Date(t.date);
        const monthKey = `${date.toLocaleString('default', { month: 'long' })} ${date.getFullYear()}`;

        if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = { income: 0, expense: 0 };
        }

        if (t.category === 'Income') {
            monthlyData[monthKey].income += parseFloat(t.amount);
        } else {
            monthlyData[monthKey].expense += parseFloat(t.amount);
        }
    });

    monthlyStatsEl.innerHTML = '';

    // Show last 3 months
    const reversedMonths = Object.keys(monthlyData).reverse().slice(0, 3);

    if (reversedMonths.length === 0) {
        monthlyStatsEl.innerHTML = '<p>No data available for monthly overview.</p>';
        return;
    }

    reversedMonths.forEach(month => {
        const data = monthlyData[month];
        const savings = data.income - data.expense;

        const statItem = document.createElement('div');
        statItem.className = 'stat-item';
        statItem.innerHTML = `
            <h4>${month}</h4>
            <p>Inc: <span class="text-success">${formatCurrency(data.income)}</span></p>
            <p>Exp: <span class="text-danger">${formatCurrency(data.expense)}</span></p>
            <p style="margin-top: 5px; border-top: 1px solid var(--border-color); padding-top: 5px;">
                Net: <strong>${formatCurrency(savings)}</strong>
            </p>
        `;
        monthlyStatsEl.appendChild(statItem);
    });
}

// Save to LocalStorage
function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Master Render Function
function render() {
    updateTotals();
    renderTransactions(searchInput.value, filterCategory.value);
    updateChart();
    updateMonthlySummary();
}

// Add/Update Transaction
expenseForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const transaction = {
        id: editId || Date.now().toString(),
        title: titleInput.value,
        amount: parseFloat(amountInput.value),
        category: categoryInput.value,
        date: dateInput.value
    };

    if (editId) {
        transactions = transactions.map(t => t.id === editId ? transaction : t);
        editId = null;
        submitBtn.textContent = 'Add Transaction';
        cancelBtn.classList.add('hidden');
        formTitle.textContent = 'Add New Transaction';
    } else {
        transactions.push(transaction);
    }

    saveTransactions();
    expenseForm.reset();

    // Keep date as today after reset
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;

    render();
});

// Edit Transaction
window.editTransaction = (id) => {
    const t = transactions.find(t => t.id === id);
    if (!t) return;

    editId = t.id;
    titleInput.value = t.title;
    amountInput.value = t.amount;
    categoryInput.value = t.category;
    dateInput.value = t.date;

    submitBtn.textContent = 'Update Transaction';
    cancelBtn.classList.remove('hidden');
    formTitle.textContent = 'Edit Transaction';

    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Cancel Edit
cancelBtn.addEventListener('click', () => {
    editId = null;
    expenseForm.reset();
    submitBtn.textContent = 'Add Transaction';
    cancelBtn.classList.add('hidden');
    formTitle.textContent = 'Add New Transaction';
});

// Delete Transaction
window.deleteTransaction = (id) => {
    if (confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveTransactions();
        render();
    }
};

// Search and Filter Events
searchInput.addEventListener('input', () => renderTransactions(searchInput.value, filterCategory.value));
filterCategory.addEventListener('change', () => renderTransactions(searchInput.value, filterCategory.value));

// Theme Toggle Logic
themeToggle.addEventListener('change', (e) => {
    if (e.target.checked) {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('theme', 'light');
    }
    updateChart(); // Re-render chart to update colors
});

// Clear All Transactions
clearAllBtn.addEventListener('click', () => {
    if (transactions.length === 0) return;

    if (confirm('Are you sure you want to delete ALL spending history? This cannot be undone.')) {
        transactions = [];
        saveTransactions();
        render();
    }
});

// Start the App
init();
