const STORAGE_KEY = "smartbudget_transactions";

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentType = "income";
let editingId = null;
let expenseChart = null;
let toastTimer;

const categories = {
    income: [
        "Salaire",
        "Freelance",
        "Cadeau",
        "Investissement",
        "Autre revenu"
    ],
    expense: [
        "Alimentation",
        "Transport",
        "Logement",
        "Santé",
        "Shopping",
        "Loisirs",
        "Factures",
        "Éducation",
        "Autre dépense"
    ]
};

const $ = selector => document.querySelector(selector);

// FORMATAGE DU MONTANT
function formatMoney(amount) {
    return new Intl.NumberFormat("fr-FR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount) + " DH";
}

// SAUVEGARDE
function saveTransactions() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(transactions)
    );
}

// NOTIFICATION
function showToast(message) {
    const toast = $("#toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// CHANGEMENT DES CATÉGORIES
function updateCategories(selected = "") {
    const select = $("#category");

    select.innerHTML = "";

    categories[currentType].forEach(category => {
        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        select.appendChild(option);
    });

    if (selected) {
        select.value = selected;
    }
}

// CHOISIR REVENU OU DÉPENSE
document.querySelectorAll(".type").forEach(button => {

    button.addEventListener("click", () => {

        currentType = button.dataset.type;

        document.querySelectorAll(".type").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        updateCategories();
    });

});

// AJOUTER OU MODIFIER UNE TRANSACTION
$("#transactionForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const description = $("#description").value.trim();
    const amount = Number($("#amount").value);
    const date = $("#date").value;
    const category = $("#category").value;

    if (!description || !Number.isFinite(amount) || amount <= 0 || !date) {
        showToast("Veuillez vérifier les informations.");
        return;
    }

    const transaction = {
        description,
        amount,
        date,
        category,
        type: currentType
    };

    if (editingId !== null) {

        const index = transactions.findIndex(
            t => t.id === editingId
        );

        if (index !== -1) {
            transactions[index] = {
                ...transactions[index],
                ...transaction
            };
        }

        showToast("Transaction modifiée avec succès !");

    } else {

        transactions.unshift({
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            ...transaction
        });

        showToast("Transaction ajoutée avec succès !");

    }

    saveTransactions();
    resetForm();
    renderAll();

});

// RÉINITIALISER LE FORMULAIRE
function resetForm() {

    editingId = null;

    $("#transactionForm").reset();

    $("#date").value = new Date().toISOString().slice(0, 10);

    currentType = "income";

    document.querySelectorAll(".type").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.type === "income"
        );
    });

    updateCategories();

    $("#formTitle").textContent = "Nouvelle transaction";

    $("#submitBtn").textContent = "＋ Ajouter la transaction";

    $("#cancelBtn").classList.add("hidden");
}

$("#cancelBtn").addEventListener("click", resetForm);

// MODIFIER UNE TRANSACTION
function editTransaction(id) {

    const transaction = transactions.find(t => t.id === id);

    if (!transaction) return;

    editingId = id;
    currentType = transaction.type;

    document.querySelectorAll(".type").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.type === currentType
        );
    });

    updateCategories(transaction.category);

    $("#description").value = transaction.description;
    $("#amount").value = transaction.amount;
    $("#date").value = transaction.date;

    $("#formTitle").textContent = "Modifier une transaction";

    $("#submitBtn").textContent = "✓ Enregistrer les modifications";

    $("#cancelBtn").classList.remove("hidden");

    $("#transactionForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// SUPPRIMER UNE TRANSACTION
function deleteTransaction(id) {

    const transaction = transactions.find(t => t.id === id);

    if (!transaction) return;

    const confirmation = confirm(
        `Voulez-vous supprimer "${transaction.description}" ?`
    );

    if (!confirmation) return;

    transactions = transactions.filter(t => t.id !== id);

    if (editingId === id) {
        resetForm();
    }

    saveTransactions();

    renderAll();

    showToast("Transaction supprimée !");
}

// CALCULER LES STATISTIQUES
function updateStatistics() {

    const income = transactions
        .filter(t => t.type === "income")
        .reduce((total, t) => total + t.amount, 0);

    const expense = transactions
        .filter(t => t.type === "expense")
        .reduce((total, t) => total + t.amount, 0);

    const balance = income - expense;

    $("#balance").textContent = formatMoney(balance);
    $("#income").textContent = formatMoney(income);
    $("#expense").textContent = formatMoney(expense);

    $("#chartTotal").textContent = formatMoney(expense);
}

// GRAPHIQUE DES DÉPENSES
function updateChart() {

    const expenses = transactions.filter(
        t => t.type === "expense"
    );

    const totals = {};

    expenses.forEach(transaction => {

        const category = transaction.category;

        totals[category] = (totals[category] || 0)
            + transaction.amount;

    });

    const labels = Object.keys(totals);
    const values = Object.values(totals);

    const canvas = $("#expenseChart");

    if (expenseChart) {
        expenseChart.destroy();
    }

    if (labels.length === 0) {
        canvas.style.opacity = "0.35";
    } else {
        canvas.style.opacity = "1";
    }

    expenseChart = new Chart(canvas, {

        type: "doughnut",

        data: {
            labels: labels.length ? labels : ["Aucune dépense"],

            datasets: [{
                data: values.length ? values : [1],

                backgroundColor: [
                    "#087E83",
                    "#F2A65A",
                    "#D66B5D",
                    "#3D927A",
                    "#B8AD8A",
                    "#6B8E9B",
                    "#A6C4B8",
                    "#D9A5A0",
                    "#7A9E91"
                ],

                borderWidth: 3,
                borderColor: "#FFFFFF",
                hoverOffset: 8
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            cutout: "68%",

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        usePointStyle: true,
                        padding: 15,
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }

    });
}

// AFFICHER LES TRANSACTIONS
function renderTransactions() {

    const tbody = $("#transactionList");

    tbody.innerHTML = "";

    const search = $("#search").value.toLowerCase().trim();

    const filtered = transactions
        .filter(t =>
            (
                t.description +
                " " +
                t.category +
                " " +
                t.type
            ).toLowerCase().includes(search)
        )
        .sort((a, b) => b.date.localeCompare(a.date));

    $("#empty").style.display =
        filtered.length === 0 ? "block" : "none";

    filtered.forEach(transaction => {

        const tr = document.createElement("tr");

        const description = document.createElement("td");
        description.textContent = transaction.description;

        const category = document.createElement("td");
        const tag = document.createElement("span");

        tag.className = "tag";
        tag.textContent = transaction.category;

        category.appendChild(tag);

        const date = document.createElement("td");

        date.textContent = new Date(
            transaction.date + "T00:00:00"
        ).toLocaleDateString("fr-FR");

        const type = document.createElement("td");

        type.textContent =
            transaction.type === "income" ? "Revenu" : "Dépense";

        type.className =
            transaction.type === "income"
                ? "income-text"
                : "expense-text";

        const amount = document.createElement("td");

        amount.textContent =
            (transaction.type === "income" ? "+ " : "− ") +
            formatMoney(transaction.amount);

        amount.className =
            transaction.type === "income"
                ? "income-text"
                : "expense-text";

        const actions = document.createElement("td");

        const actionContainer = document.createElement("div");
        actionContainer.className = "actions";

        const editButton = document.createElement("button");

        editButton.textContent = "✎";
        editButton.title = "Modifier";

        editButton.addEventListener("click", () => {
            editTransaction(transaction.id);
        });

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "⌫";
        deleteButton.title = "Supprimer";
        deleteButton.className = "delete";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        actionContainer.append(editButton, deleteButton);

        actions.appendChild(actionContainer);

        tr.append(
            description,
            category,
            date,
            type,
            amount,
            actions
        );

        tbody.appendChild(tr);

    });

}

// RECHERCHE
$("#search").addEventListener("input", renderTransactions);

// MODE SOMBRE
$("#themeBtn").addEventListener("click", () => {

    document.body.classList.toggle("dark");

    const dark = document.body.classList.contains("dark");

    $("#themeBtn").textContent = dark
        ? "☀️ Mode clair"
        : "🌙 Mode sombre";

    localStorage.setItem(
        "smartbudget_theme",
        dark ? "dark" : "light"
    );

});

// CHARGER LE THÈME
if (localStorage.getItem("smartbudget_theme") === "dark") {

    document.body.classList.add("dark");

    $("#themeBtn").textContent = "☀️ Mode clair";
}

// NAVIGATION ACTIVE
document.querySelectorAll(".sidebar nav a").forEach(link => {

    link.addEventListener("click", () => {

        document.querySelectorAll(".sidebar nav a").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");

    });

});

// ACTUALISATION GÉNÉRALE
function renderAll() {

    updateStatistics();

    updateChart();

    renderTransactions();

}

// INITIALISATION
$("#date").value = new Date().toISOString().slice(0, 10);

updateCategories();

renderAll();
