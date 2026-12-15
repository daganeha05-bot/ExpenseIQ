

// =====================================
// EXPENSEIQ - MAIN JAVASCRIPT
// =====================================

const API_URL = "http://localhost:8080/api/expenses";

// =====================================
// ELEMENTS
// =====================================

const addBtns = document.querySelectorAll(".header .add-btn");
const modal = document.getElementById("transactionModal");
const closeBtn = document.getElementById("closeModal");
const transactionForm = document.getElementById("transactionForm");

const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const transactionId = document.getElementById("transactionId");

const modalTitle = document.getElementById("modalTitle");
const saveBtn = document.getElementById("saveBtn");

const transactionList = document.getElementById("transactionList");
const recentTransactionList = document.getElementById("recentTransactionList");

const navigationLinks = document.querySelectorAll(".navigation a");
const pages = document.querySelectorAll(".page");

const balanceElement = document.getElementById("totalBalance");
const incomeElement = document.getElementById("totalIncome");
const expensesElement = document.getElementById("totalExpenses");

// Budget elements
const budgetInput = document.getElementById("budgetLimit");
const saveBudgetBtn = document.getElementById("saveBudgetBtn");
const budgetHistoryList = document.getElementById("budgetHistoryList");

// Analytics elements
const analyticsMonth = document.getElementById("analyticsMonth");
const analyticsMessage = document.getElementById("analyticsMessage");

// =====================================
// DATA
// =====================================

let transactions = [];
let categoryChart = null;

// =====================================
// DATE AND CURRENCY HELPERS
// =====================================

function getMonthKey(dateString) {
    const date = new Date(dateString + "T00:00:00");

    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0");
}

function getCurrentMonthKey() {
    const now = new Date();

    return now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0");
}

function formatMonth(monthKey) {
    const parts = monthKey.split("-");

    return new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        1
    ).toLocaleString("en-IN", {
        month: "long",
        year: "numeric"
    });
}

function formatCurrency(amount) {
    return "₹" + Number(amount).toFixed(2);
}

// =====================================
// SIDEBAR NAVIGATION
// =====================================

navigationLinks.forEach(function(link) {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        const pageName = link.dataset.page;

        navigationLinks.forEach(function(item) {
            item.classList.remove("active");
        });

        pages.forEach(function(page) {
            page.classList.remove("active-page");
        });

        link.classList.add("active");

        const selectedPage = document.getElementById(pageName);

        if (selectedPage) {
            selectedPage.classList.add("active-page");
        }

        if (pageName === "analytics") {
            updateExtraSections();
        }

    });

});

// =====================================
// ADD TRANSACTION MODAL
// =====================================

addBtns.forEach(function(button) {

    button.addEventListener("click", function() {

        transactionForm.reset();
        transactionId.value = "";

        modalTitle.textContent = "Add Transaction";
        saveBtn.textContent = "Save Transaction";

        modal.style.display = "flex";

    });

});

// CLOSE MODAL

closeBtn.addEventListener("click", function() {
    modal.style.display = "none";
});

modal.addEventListener("click", function(event) {

    if (event.target === modal) {
        modal.style.display = "none";
    }

});

// =====================================
// SAVE OR UPDATE TRANSACTION
// =====================================

transactionForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const id = transactionId.value;

    const transaction = {
        title: titleInput.value.trim(),
        amount: Number(amountInput.value),
        type: typeInput.value,
        category: categoryInput.value,
        date: dateInput.value
    };

    if (
        !transaction.title ||
        !transaction.category ||
        !Number.isFinite(transaction.amount) ||
        transaction.amount <= 0 ||
        !transaction.date
    ) {
        alert("Please enter valid transaction details.");
        return;
    }

    try {

        const response = await fetch(
            id ? API_URL + "/" + id : API_URL,
            {
                method: id ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(transaction)
            }
        );

        if (!response.ok) {
            throw new Error("Transaction could not be saved");
        }

        const savedTransaction = await response.json();

        if (id) {

            transactions = transactions.map(function(item) {
                return item.id === savedTransaction.id
                    ? savedTransaction
                    : item;
            });

        } else {

            transactions.push(savedTransaction);

        }

        displayTransactions();

        transactionForm.reset();
        transactionId.value = "";
        modal.style.display = "none";

    } catch (error) {

        alert("Unable to save transaction.");
        console.error(error);

    }

});

// =====================================
// LOAD TRANSACTIONS
// =====================================

async function loadTransactions() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Failed to load transactions");
        }

        transactions = await response.json();

        displayTransactions();

    } catch (error) {

        console.error("Error loading transactions:", error);

    }

}

// =====================================
// CREATE TRANSACTION ITEM
// =====================================

function createTransactionItem(transaction) {

    const item = document.createElement("div");
    item.classList.add("transaction-item");

    const details = document.createElement("div");

    const name = document.createElement("h3");
    name.textContent = transaction.title;

    const info = document.createElement("p");
    info.textContent = transaction.category + " | " + transaction.date;

    details.appendChild(name);
    details.appendChild(info);

    const amount = document.createElement("strong");

    if (transaction.type === "income") {

        amount.textContent =
            "+ ₹" + Number(transaction.amount).toFixed(2);

        amount.classList.add("income");

    } else {

        amount.textContent =
            "- ₹" + Number(transaction.amount).toFixed(2);

        amount.classList.add("expense");

    }

    // EDIT BUTTON

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.classList.add("edit-btn");

    editBtn.addEventListener("click", function() {

        transactionId.value = transaction.id;

        titleInput.value = transaction.title;
        amountInput.value = transaction.amount;
        typeInput.value = transaction.type;
        categoryInput.value = transaction.category;
        dateInput.value = transaction.date;

        modalTitle.textContent = "Edit Transaction";
        saveBtn.textContent = "Update Transaction";

        modal.style.display = "flex";

    });

    // DELETE BUTTON

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.classList.add("delete-btn");

    deleteBtn.addEventListener("click", async function() {

        const confirmed = await showConfirmPopup(
            "Delete Transaction?",
            "Are you sure you want to delete this transaction? This action cannot be undone.",
            "Delete"
        );

        if (!confirmed) return;

        try {

            const response = await fetch(
                API_URL + "/" + transaction.id,
                {
                    method: "DELETE"
                }
            );

            if (!response.ok) {
                throw new Error("Delete failed");
            }

            transactions = transactions.filter(function(item) {
                return item.id !== transaction.id;
            });

            displayTransactions();

        } catch (error) {

            alert("Unable to delete transaction.");
            console.error(error);

        }

    });

    // BUTTON CONTAINER

    const actions = document.createElement("div");
    actions.classList.add("transaction-actions");

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    item.appendChild(details);
    item.appendChild(amount);
    item.appendChild(actions);

    return item;

}

// =====================================
// DISPLAY TRANSACTIONS
// =====================================

function displayTransactions() {

    transactionList.innerHTML = "";
    recentTransactionList.innerHTML = "";

    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(function(transaction) {

        const amount = Number(transaction.amount);

        if (transaction.type === "income") {
            totalIncome += amount;
        } else {
            totalExpenses += amount;
        }

    });

    // ALL TRANSACTIONS

    if (transactions.length === 0) {

        transactionList.innerHTML = "<p>No transactions yet.</p>";
        recentTransactionList.innerHTML = "<p>No transactions yet.</p>";

    } else {

        transactions.forEach(function(transaction) {

            transactionList.appendChild(
                createTransactionItem(transaction)
            );

        });

        // RECENT 5 TRANSACTIONS

        const recentTransactions = [...transactions]
            .sort(function(a, b) {
                return new Date(b.date) - new Date(a.date);
            })
            .slice(0, 5);

        recentTransactions.forEach(function(transaction) {

            recentTransactionList.appendChild(
                createTransactionItem(transaction)
            );

        });

    }

    // DASHBOARD SUMMARY

    const balance = totalIncome - totalExpenses;

    balanceElement.textContent = formatCurrency(balance);
    incomeElement.textContent = formatCurrency(totalIncome);
    expensesElement.textContent = formatCurrency(totalExpenses);

    renderMonthlySummary();
    updateExtraSections();

}

// =====================================
// BUDGET STORAGE
// =====================================

let monthlyBudgets = {};

try {
    monthlyBudgets = JSON.parse(
        localStorage.getItem("expenseIQMonthlyBudgets")
    ) || {};
} catch (error) {
    monthlyBudgets = {};
}

// Migrate older single-budget value

const oldBudget = Number(localStorage.getItem("expenseIQBudget"));
const currentMonth = getCurrentMonthKey();

if (
    oldBudget > 0 &&
    !monthlyBudgets[currentMonth]
) {
    monthlyBudgets[currentMonth] = oldBudget;

    localStorage.setItem(
        "expenseIQMonthlyBudgets",
        JSON.stringify(monthlyBudgets)
    );
}

// Get current month's saved budget

let monthlyBudget = Number(monthlyBudgets[currentMonth]) || 0;

if (budgetInput && monthlyBudget > 0) {
    budgetInput.value = monthlyBudget;
}

// SAVE MONTHLY BUDGET

if (saveBudgetBtn) {

    saveBudgetBtn.addEventListener("click", function() {

        const value = Number(budgetInput.value);

        if (!Number.isFinite(value) || value <= 0) {
            alert("Please enter a valid budget.");
            return;
        }

        monthlyBudget = value;
        monthlyBudgets[currentMonth] = value;

        localStorage.setItem(
            "expenseIQMonthlyBudgets",
            JSON.stringify(monthlyBudgets)
        );

        renderBudget();
        renderBudgetHistory();

        alert("Monthly budget saved successfully!");

    });

}

// =====================================
// GET MONTHLY EXPENSES
// =====================================

function getMonthExpenses(monthKey) {

    return transactions.filter(function(transaction) {

        return transaction.type === "expense" &&
            getMonthKey(transaction.date) === monthKey;

    });

}

function getMonthTotal(monthKey) {

    return getMonthExpenses(monthKey).reduce(function(total, item) {
        return total + Number(item.amount);
    }, 0);

}

// =====================================
// RENDER CURRENT MONTH BUDGET
// =====================================

function renderBudget() {

    const monthKey = getCurrentMonthKey();

    monthlyBudget = Number(monthlyBudgets[monthKey]) || 0;

    const spent = getMonthTotal(monthKey);
    const remaining = monthlyBudget - spent;

    const budgetTotal = document.getElementById("budgetTotal");
    const budgetSpent = document.getElementById("budgetSpent");
    const budgetRemaining = document.getElementById("budgetRemaining");
    const budgetProgressBar = document.getElementById("budgetProgressBar");
    const message = document.getElementById("budgetMessage");

    if (!budgetTotal || !budgetSpent || !budgetRemaining ||
        !budgetProgressBar || !message) return;

    budgetTotal.textContent = formatCurrency(monthlyBudget);
    budgetSpent.textContent = formatCurrency(spent);
    budgetRemaining.textContent = formatCurrency(remaining);

    const percentage = monthlyBudget > 0
        ? (spent / monthlyBudget) * 100
        : 0;

    budgetProgressBar.style.width =
        Math.min(percentage, 100) + "%";

    if (monthlyBudget === 0) {

        message.textContent = "Set a monthly budget to get started.";

    } else if (spent > monthlyBudget) {

        message.textContent = appSettings.notifications.budgetWarning
            ? "You have exceeded your monthly budget!"
            : percentage.toFixed(1) + "% of your monthly budget used.";

    } else {

        message.textContent =
            percentage.toFixed(1) + "% of your monthly budget used.";

    }

}

// =====================================
// BUDGET HISTORY
// =====================================

function renderBudgetHistory() {

    if (!budgetHistoryList) return;

    budgetHistoryList.innerHTML = "";

    const currentMonth = getCurrentMonthKey();

    const monthSet = new Set();

    transactions.forEach(function(transaction) {

        if (transaction.type === "expense") {
            monthSet.add(getMonthKey(transaction.date));
        }

    });

    Object.keys(monthlyBudgets).forEach(function(month) {
        monthSet.add(month);
    });

    const previousMonths = [...monthSet]
        .filter(function(month) {
            return month !== currentMonth;
        })
        .sort()
        .reverse();

    if (previousMonths.length === 0) {

        budgetHistoryList.innerHTML =
            "<p>No previous month history available yet.</p>";

        return;
    }

    previousMonths.forEach(function(month) {

        const spent = getMonthTotal(month);
        const limit = Number(monthlyBudgets[month]) || 0;

        const historyItem = document.createElement("div");
        historyItem.classList.add("budget-history-item");

        const details = document.createElement("div");
        details.classList.add("budget-history-details");

        const monthTitle = document.createElement("h3");
        monthTitle.textContent = formatMonth(month);

        const spendingText = document.createElement("p");

        if (limit > 0) {
            spendingText.textContent =
                "Spent: " + formatCurrency(spent) +
                "  |  Budget: " + formatCurrency(limit);
        } else {
            spendingText.textContent =
                "Spent: " + formatCurrency(spent) +
                "  |  Budget: Not set";
        }

        details.appendChild(monthTitle);
        details.appendChild(spendingText);

        const status = document.createElement("strong");
        status.classList.add("budget-status");

        if (limit === 0) {

            status.textContent = "Budget Not Set";
            status.classList.add("not-set");

        } else if (spent > limit) {

            status.textContent = "Exceeded";
            status.classList.add("exceeded");

        } else {

            status.textContent = "Within Budget";
            status.classList.add("within-budget");

        }

        historyItem.appendChild(details);
        historyItem.appendChild(status);

        budgetHistoryList.appendChild(historyItem);

    });

}

// =====================================
// ANALYTICS - MONTH DROPDOWN
// =====================================

function populateAnalyticsMonths() {

    if (!analyticsMonth) return;

    const previousSelection = analyticsMonth.value;

    const expenseMonths = [...new Set(
        transactions
            .filter(function(item) {
                return item.type === "expense";
            })
            .map(function(item) {
                return getMonthKey(item.date);
            })
    )].sort().reverse();

    analyticsMonth.innerHTML = "";

    if (expenseMonths.length === 0) {

        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No expense data";

        analyticsMonth.appendChild(option);
        analyticsMonth.value = "";

        return;
    }

    expenseMonths.forEach(function(month) {

        const option = document.createElement("option");

        option.value = month;
        option.textContent = formatMonth(month);

        analyticsMonth.appendChild(option);

    });

    if (expenseMonths.includes(previousSelection)) {
        analyticsMonth.value = previousSelection;
    } else {
        analyticsMonth.value = expenseMonths[0];
    }

}

if (analyticsMonth) {

    analyticsMonth.addEventListener("change", function() {
        renderCategoryAnalytics();
    });

}

// =====================================
// ANALYTICS - SMART SPENDING INSIGHTS
// =====================================

function getPreviousMonthKey(monthKey) {

    const parts = monthKey.split("-");

    const date = new Date(
        Number(parts[0]),
        Number(parts[1]) - 2,
        1
    );

    return date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0");
}

function renderSpendingInsights(selectedMonth, categories, totalSpent) {

    let insightBox = document.getElementById("analyticsInsights");

    if (!insightBox) {

        insightBox = document.createElement("div");
        insightBox.id = "analyticsInsights";

        analyticsMessage.insertAdjacentElement(
            "afterend",
            insightBox
        );
    }

    insightBox.innerHTML = "";

    const highestCategory = Object.keys(categories).reduce(
        function(a, b) {
            return categories[a] > categories[b] ? a : b;
        }
    );

    const highestAmount = categories[highestCategory];
    const percentage = (highestAmount / totalSpent) * 100;

    const previousMonth = getPreviousMonthKey(selectedMonth);
    const previousTotal = getMonthTotal(previousMonth);

    const insights = [];

    insights.push({
        title: "Highest Spending",
        description:
            highestCategory + " is your highest spending category. " +
            percentage.toFixed(1) + "% of your expenses went towards it."
    });

    if (previousTotal > 0) {

        const difference = totalSpent - previousTotal;

        const changePercentage =
            (Math.abs(difference) / previousTotal) * 100;

        if (difference > 0) {

            insights.push({
                title: "Monthly Comparison",
                description:
                    "Your expenses increased by " +
                    changePercentage.toFixed(1) +
                    "% compared to " + formatMonth(previousMonth) + "."
            });

        } else if (difference < 0) {

            insights.push({
                title: "Monthly Comparison",
                description:
                    "Your expenses decreased by " +
                    changePercentage.toFixed(1) +
                    "% compared to " + formatMonth(previousMonth) + "."
            });

        } else {

            insights.push({
                title: "Monthly Comparison",
                description:
                    "Your expenses are the same as " +
                    formatMonth(previousMonth) + "."
            });

        }

    } else {

        insights.push({
            title: "Monthly Comparison",
            description:
                "No previous month expense data available for comparison."
        });

    }

    if (percentage >= 40) {

        insights.push({
            title: "Smart Suggestion",
            description:
                "A large part of your spending goes towards " +
                highestCategory +
                ". Review this category to find possible savings."
        });

    } else {

        insights.push({
            title: "Smart Suggestion",
            description:
                "Your expenses are spread across multiple categories. " +
                "Keep tracking them to maintain a balanced spending pattern."
        });

    }

    insights.forEach(function(insight) {

        const card = document.createElement("div");
        card.classList.add("insight-item");

        const heading = document.createElement("h3");
        heading.textContent = insight.title;

        const description = document.createElement("p");
        description.textContent = insight.description;

        card.appendChild(heading);
        card.appendChild(description);

        insightBox.appendChild(card);

    });

}

// =====================================
// ANALYTICS - CATEGORY DOUGHNUT CHART
// =====================================

function renderCategoryAnalytics() {

    const canvas = document.getElementById("categoryChart");

    if (!canvas || typeof Chart === "undefined") return;

    const selectedMonth = analyticsMonth
        ? analyticsMonth.value
        : "";

    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    const oldInsights = document.getElementById("analyticsInsights");

    if (oldInsights) {
        oldInsights.innerHTML = "";
    }

    if (!selectedMonth) {

        analyticsMessage.textContent =
            "No expense data available for analytics.";

        return;
    }

    const expenses = getMonthExpenses(selectedMonth);

    if (expenses.length === 0) {

        analyticsMessage.textContent =
            "No expenses recorded for this month.";

        return;
    }

    const categories = {};

    expenses.forEach(function(item) {

        categories[item.category] =
            (categories[item.category] || 0) + Number(item.amount);

    });

    const labels = Object.keys(categories);
    const values = Object.values(categories);

    const totalSpent = values.reduce(function(total, value) {
        return total + value;
    }, 0);

    analyticsMessage.textContent =
        "Showing category-wise expenses for " +
        formatMonth(selectedMonth) + ".";

    renderSpendingInsights(
        selectedMonth,
        categories,
        totalSpent
    );

    categoryChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: labels,

            datasets: [{

                data: values,

                backgroundColor: [
                    "#8b5cf6",
                    "#6366f1",
                    "#ec4899",
                    "#06b6d4",
                    "#f59e0b",
                    "#4ade80"
                ],

                borderColor: "#1b1c33",
                borderWidth: 3,
                hoverOffset: 10

            }]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {
                        color: "#ffffff",
                        padding: 20
                    }

                },

                tooltip: {

                    callbacks: {

                        label: function(context) {

                            return context.label + ": " +
                                formatCurrency(context.raw);

                        }

                    }

                }

            }

        }

    });

}

// =====================================
// UPDATE BUDGET AND ANALYTICS
// =====================================

function updateExtraSections() {

    renderBudget();
    renderBudgetHistory();

    populateAnalyticsMonths();

    const analyticsPage = document.getElementById("analytics");

    if (
        analyticsPage &&
        analyticsPage.classList.contains("active-page")
    ) {
        renderCategoryAnalytics();
    }

}

// =====================================
// EXPENSEIQ SETTINGS
// =====================================

const SETTINGS_KEY = "expenseIQSettings";

const defaultSettings = {
    profile: {
        name: "",
        email: ""
    },

    notifications: {
        budgetWarning: true,
        monthlySummary: true
    }
};

function loadAppSettings() {

    try {

        const saved = JSON.parse(
            localStorage.getItem(SETTINGS_KEY)
        ) || {};

        return {
            profile: {
                ...defaultSettings.profile,
                ...(saved.profile || {})
            },

            notifications: {
                ...defaultSettings.notifications,
                ...(saved.notifications || {})
            }
        };

    } catch (error) {

        console.error("Unable to read ExpenseIQ settings:", error);

        return JSON.parse(JSON.stringify(defaultSettings));

    }

}

let appSettings = loadAppSettings();

function saveAppSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
}

function showSettingsFeedback(elementId, message) {

    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = message;
    }

}

// =====================================
// CUSTOM CONFIRMATION POPUP
// =====================================

function showConfirmPopup(title, message, buttonText = "Delete") {

    const confirmModal = document.getElementById("confirmModal");
    const confirmTitle = document.getElementById("confirmTitle");
    const confirmMessage = document.getElementById("confirmMessage");
    const confirmCancelBtn = document.getElementById("confirmCancelBtn");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    // Fallback if popup HTML has not been added yet
    if (
        !confirmModal ||
        !confirmTitle ||
        !confirmMessage ||
        !confirmCancelBtn ||
        !confirmDeleteBtn
    ) {
        return Promise.resolve(
            window.confirm(message)
        );
    }

    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmDeleteBtn.textContent = buttonText;

    confirmModal.classList.add("show");

    return new Promise(function(resolve) {

        function closePopup(result) {

            confirmModal.classList.remove("show");

            confirmCancelBtn.removeEventListener("click", cancelAction);
            confirmDeleteBtn.removeEventListener("click", confirmAction);
            confirmModal.removeEventListener("click", outsideClick);
            document.removeEventListener("keydown", escapeKey);

            resolve(result);

        }

        function cancelAction() {
            closePopup(false);
        }

        function confirmAction() {
            closePopup(true);
        }

        function outsideClick(event) {

            if (event.target === confirmModal) {
                closePopup(false);
            }

        }

        function escapeKey(event) {

            if (event.key === "Escape") {
                closePopup(false);
            }

        }

        confirmCancelBtn.addEventListener("click", cancelAction);
        confirmDeleteBtn.addEventListener("click", confirmAction);
        confirmModal.addEventListener("click", outsideClick);
        document.addEventListener("keydown", escapeKey);

    });

}

// =====================================
// PROFILE SETTINGS
// =====================================

const profileForm = document.getElementById("profileForm");
const profileNameInput = document.getElementById("profileName");
const profileEmailInput = document.getElementById("profileEmail");

function renderProfileSettings() {

    if (!profileNameInput || !profileEmailInput) return;

    profileNameInput.value = appSettings.profile.name;
    profileEmailInput.value = appSettings.profile.email;

}

if (profileForm) {

    profileForm.addEventListener("submit", function(event) {

        event.preventDefault();

        appSettings.profile.name = profileNameInput.value.trim();
        appSettings.profile.email = profileEmailInput.value.trim();

        if (
            appSettings.profile.email &&
            !profileEmailInput.checkValidity()
        ) {
            showSettingsFeedback(
                "profileFeedback",
                "Please enter a valid email address."
            );

            return;
        }

        saveAppSettings();

        showSettingsFeedback(
            "profileFeedback",
            "Profile saved successfully."
        );

    });

}

// =====================================
// NOTIFICATION SETTINGS
// =====================================

const budgetNotification = document.getElementById("budgetNotification");
const monthlySummaryNotification = document.getElementById("monthlySummaryNotification");

function renderNotificationSettings() {

    if (!budgetNotification || !monthlySummaryNotification) return;

    budgetNotification.checked = appSettings.notifications.budgetWarning;
    monthlySummaryNotification.checked = appSettings.notifications.monthlySummary;

}

function saveNotificationSettings() {

    appSettings.notifications.budgetWarning = budgetNotification.checked;
    appSettings.notifications.monthlySummary = monthlySummaryNotification.checked;

    saveAppSettings();

    showSettingsFeedback(
        "notificationFeedback",
        "Notification preferences saved."
    );

    renderMonthlySummary();
    renderBudget();

}

if (budgetNotification && monthlySummaryNotification) {

    budgetNotification.addEventListener("change", saveNotificationSettings);
    monthlySummaryNotification.addEventListener("change", saveNotificationSettings);

}

// =====================================
// MONTHLY SPENDING SUMMARY
// =====================================

function renderMonthlySummary() {

    const panel = document.getElementById("monthlySummaryPanel");

    if (!panel) return;

    if (!appSettings.notifications.monthlySummary) {

        panel.hidden = true;
        return;

    }

    const monthKey = getCurrentMonthKey();

    const monthIncome = transactions
        .filter(function(item) {
            return item.type === "income" &&
                getMonthKey(item.date) === monthKey;
        })
        .reduce(function(total, item) {
            return total + Number(item.amount);
        }, 0);

    const monthExpenses = getMonthTotal(monthKey);

    const summaryIncome = document.getElementById("monthlySummaryIncome");
    const summaryExpenses = document.getElementById("monthlySummaryExpenses");
    const summaryBalance = document.getElementById("monthlySummaryBalance");

    if (!summaryIncome || !summaryExpenses || !summaryBalance) return;

    summaryIncome.textContent = formatCurrency(monthIncome);
    summaryExpenses.textContent = formatCurrency(monthExpenses);
    summaryBalance.textContent = formatCurrency(monthIncome - monthExpenses);

    panel.hidden = false;

}

// =====================================
// CSV EXPORT
// =====================================

const exportCsvBtn = document.getElementById("exportCsvBtn");

function exportTransactionsCsv() {

    if (transactions.length === 0) {
        alert("There are no transactions to export yet.");
        return;
    }

    const headers = ["ID", "Title", "Amount", "Type", "Category", "Date"];

    const rows = transactions.map(function(item) {

        return [
            item.id ?? "",
            item.title ?? "",
            item.amount ?? "",
            item.type ?? "",
            item.category ?? "",
            item.date ?? ""
        ];

    });

    function escapeCsv(value) {

        const text = String(value).replace(/"/g, '""');

        return '"' + text + '"';

    }

    const csvContent = [headers, ...rows]
        .map(row => row.map(escapeCsv).join(","))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "ExpenseIQ_Transactions.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

    showSettingsFeedback(
        "dataFeedback",
        "CSV exported successfully."
    );

}

if (exportCsvBtn) {
    exportCsvBtn.addEventListener("click", exportTransactionsCsv);
}

// =====================================
// CLEAR ALL TRANSACTIONS
// =====================================

const clearTransactionsBtn = document.getElementById("clearTransactionsBtn");

if (clearTransactionsBtn) {

    clearTransactionsBtn.addEventListener("click", async function() {

        if (transactions.length === 0) {

            alert("There are no transactions to clear.");
            return;

        }

        const confirmed = await showConfirmPopup(
            "Clear All Transactions?",
            "This will permanently delete all " + transactions.length +
            " transactions. Your profile and budget settings will remain. Continue?",
            "Clear All"
        );

        if (!confirmed) return;

        clearTransactionsBtn.disabled = true;
        clearTransactionsBtn.textContent = "Clearing...";

        try {

            for (const item of [...transactions]) {

                const response = await fetch(
                    API_URL + "/" + item.id,
                    {
                        method: "DELETE"
                    }
                );

                if (!response.ok) {
                    throw new Error(
                        "Could not delete transaction ID " + item.id
                    );
                }

            }

            transactions = [];

            displayTransactions();

            showSettingsFeedback(
                "dataFeedback",
                "All transactions have been cleared."
            );

        } catch (error) {

            console.error("Clear transactions error:", error);

            alert(
                "Some transactions may not have been deleted. Refresh the page and check your records."
            );

            await loadTransactions();

        } finally {

            clearTransactionsBtn.disabled = false;
            clearTransactionsBtn.textContent = "Clear Data";

        }

    });

}

// =====================================
// INITIALIZE SETTINGS
// =====================================

renderProfileSettings();
renderNotificationSettings();

// =====================================
// INITIAL LOAD
// =====================================

loadTransactions();
