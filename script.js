// ==========================================
// CLAIMPRO - CLAIM PROCESSING SYSTEM
// ==========================================

// STEP 1: LOAD SAVED DATA

let claims = [];
let documents = [];

try {
    const savedClaims = JSON.parse(localStorage.getItem("claims") || "[]");
    if (Array.isArray(savedClaims)) claims = savedClaims;
} catch (error) {
    console.error("Unable to load claims:", error);
}

try {
    const savedDocuments = JSON.parse(localStorage.getItem("documents") || "[]");
    if (Array.isArray(savedDocuments)) documents = savedDocuments;
} catch (error) {
    console.error("Unable to load documents:", error);
}

let statusChart = null;
let typeChart = null;


// STEP 2: HELPER FUNCTIONS

function createCell(value) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "";
    return cell;
}

function formatMoney(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function saveClaims() {
    try {
        localStorage.setItem("claims", JSON.stringify(claims));
    } catch (error) {
        alert("Unable to save claims. Browser storage may be full.");
        console.error(error);
    }
}

function saveDocuments() {
    try {
        localStorage.setItem("documents", JSON.stringify(documents));
    } catch (error) {
        alert("Unable to save document records.");
        console.error(error);
    }
}

function showEmptyMessage(tableBody, message, columns) {
    const row = document.createElement("tr");
    const cell = createCell(message);
    cell.colSpan = columns;
    row.appendChild(cell);
    tableBody.appendChild(row);
}


// STEP 3: DISPLAY CLAIMS

function displayClaims() {
    const table = document.getElementById("claimsTableBody");
    table.innerHTML = "";

    const searchText = document.getElementById("searchClaim").value
        .trim().toLowerCase();

    const selectedStatus = document.getElementById("filterStatus").value;

    const filteredClaims = claims.filter(claim => {
        const name = String(claim.claimantName || "").toLowerCase();
        const id = String(claim.id || "").toLowerCase();

        const matchesSearch =
            name.includes(searchText) || id.includes(searchText);

        const matchesStatus =
            selectedStatus === "All" || claim.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (filteredClaims.length === 0) {
        showEmptyMessage(table, "No claims found.", 6);
        return;
    }

    filteredClaims.forEach(claim => {
        const row = document.createElement("tr");

        row.appendChild(createCell(claim.id));
        row.appendChild(createCell(claim.claimantName));
        row.appendChild(createCell(claim.policyNumber));
        row.appendChild(createCell(claim.claimType));
        row.appendChild(createCell(formatMoney(claim.amount)));
        row.appendChild(createCell(claim.status));

        table.appendChild(row);
    });
}


// STEP 4: UPDATE DASHBOARD

function updateDashboard() {
    const total = claims.length;

    const pending = claims.filter(claim =>
        ["Filed", "Under Review", "Pending"].includes(claim.status)
    ).length;

    const approved = claims.filter(
        claim => claim.status === "Approved"
    ).length;

    const rejected = claims.filter(
        claim => claim.status === "Rejected"
    ).length;

    document.getElementById("totalClaims").textContent = total;
    document.getElementById("pendingClaims").textContent = pending;
    document.getElementById("approvedClaims").textContent = approved;
    document.getElementById("rejectedClaims").textContent = rejected;

    const recentTable = document.getElementById("recentClaimsBody");
    recentTable.innerHTML = "";

    const recentClaims = claims.slice(-5).reverse();

    if (recentClaims.length === 0) {
        showEmptyMessage(recentTable, "No recent claims.", 5);
        return;
    }

    recentClaims.forEach(claim => {
        const row = document.createElement("tr");

        row.appendChild(createCell(claim.id));
        row.appendChild(createCell(claim.claimantName));
        row.appendChild(createCell(claim.claimType));
        row.appendChild(createCell(formatMoney(claim.amount)));
        row.appendChild(createCell(claim.status));

        recentTable.appendChild(row);
    });
}


// STEP 5: FILE A NEW CLAIM

document.getElementById("claimForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const claimantName =
        document.getElementById("claimantName").value.trim();

    const policyNumber =
        document.getElementById("policyNumber").value.trim();

    const claimType =
        document.getElementById("claimType").value;

    const incidentDate =
        document.getElementById("incidentDate").value;

    const amount =
        Number(document.getElementById("claimAmount").value);

    const description =
        document.getElementById("description").value.trim();

    if (
        !claimantName ||
        !policyNumber ||
        !claimType ||
        !incidentDate ||
        !description ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        alert("Please enter all valid claim details.");
        return;
    }

    const highestId = claims.reduce((maximum, claim) => {
        const idNumber = Number(
            String(claim.id || "").replace("CLM-", "")
        );

        return Math.max(
            maximum,
            Number.isFinite(idNumber) ? idNumber : 0
        );
    }, 0);

    const newClaim = {
        id: "CLM-" + String(highestId + 1).padStart(3, "0"),
        claimantName: claimantName,
        policyNumber: policyNumber,
        claimType: claimType,
        incidentDate: incidentDate,
        amount: amount,
        description: description,
        status: "Filed",
        reviewNotes: "",
        filedDate: new Date().toISOString().split("T")[0],
        settlement: null
    };

    claims.push(newClaim);

    saveClaims();
    refreshAllModules();

    this.reset();

    alert("Claim submitted successfully! Your Claim ID is " + newClaim.id);
});


// STEP 6: SEARCH AND FILTER

document.getElementById("searchClaim")
    .addEventListener("input", displayClaims);

document.getElementById("filterStatus")
    .addEventListener("change", displayClaims);


// STEP 7: CLAIM REVIEW

function displayReviewClaims() {
    const table = document.getElementById("reviewTableBody");
    table.innerHTML = "";

    if (claims.length === 0) {
        showEmptyMessage(table, "No claims available for review.", 7);
        return;
    }

    const statuses = [
        "Filed",
        "Under Review",
        "Pending",
        "Approved",
        "Rejected",
        "Settled"
    ];

    claims.forEach(claim => {
        const row = document.createElement("tr");

        row.appendChild(createCell(claim.id));
        row.appendChild(createCell(claim.claimantName));
        row.appendChild(createCell(claim.claimType));
        row.appendChild(createCell(formatMoney(claim.amount)));

        const statusCell = document.createElement("td");
        const statusSelect = document.createElement("select");

        statuses.forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;

            if (claim.status === status) {
                option.selected = true;
            }

            statusSelect.appendChild(option);
        });

        statusCell.appendChild(statusSelect);
        row.appendChild(statusCell);

        const commentCell = document.createElement("td");
        const commentInput = document.createElement("input");

        commentInput.type = "text";
        commentInput.placeholder = "Enter comment";
        commentInput.value = claim.reviewNotes || "";

        commentCell.appendChild(commentInput);
        row.appendChild(commentCell);

        const actionCell = document.createElement("td");
        const saveButton = document.createElement("button");

        saveButton.type = "button";
        saveButton.textContent = "Save Review";

        saveButton.addEventListener("click", function() {
            claim.status = statusSelect.value;
            claim.reviewNotes = commentInput.value.trim();

            saveClaims();
            refreshAllModules();

            alert("Review saved successfully!");
        });

        actionCell.appendChild(saveButton);
        row.appendChild(actionCell);

        table.appendChild(row);
    });
}


// STEP 8: SETTLEMENT PROCESSING

function displaySettlementClaims() {
    const table = document.getElementById("settlementTableBody");
    table.innerHTML = "";

    const approvedClaims = claims.filter(
        claim => claim.status === "Approved"
    );

    if (approvedClaims.length === 0) {
        showEmptyMessage(
            table,
            "No approved claims available for settlement.",
            7
        );
        return;
    }

    approvedClaims.forEach(claim => {
        const row = document.createElement("tr");

        row.appendChild(createCell(claim.id));
        row.appendChild(createCell(claim.claimantName));
        row.appendChild(createCell(formatMoney(claim.amount)));

        const amountCell = document.createElement("td");
        const amountInput = document.createElement("input");

        amountInput.type = "number";
        amountInput.min = "0.01";
        amountInput.step = "0.01";
        amountInput.max = claim.amount;
        amountInput.placeholder = "Enter amount";

        amountCell.appendChild(amountInput);
        row.appendChild(amountCell);

        const methodCell = document.createElement("td");
        const methodSelect = document.createElement("select");

        ["Bank Transfer", "UPI", "Cheque"].forEach(method => {
            const option = document.createElement("option");
            option.value = method;
            option.textContent = method;
            methodSelect.appendChild(option);
        });

        methodCell.appendChild(methodSelect);
        row.appendChild(methodCell);

        const transactionCell = document.createElement("td");
        const transactionInput = document.createElement("input");

        transactionInput.type = "text";
        transactionInput.placeholder = "Transaction ID";

        transactionCell.appendChild(transactionInput);
        row.appendChild(transactionCell);

        const actionCell = document.createElement("td");
        const settleButton = document.createElement("button");

        settleButton.type = "button";
        settleButton.textContent = "Settle Claim";

        settleButton.addEventListener("click", function() {
            const settlementAmount = Number(amountInput.value);
            const transactionId = transactionInput.value.trim();

            if (
                !Number.isFinite(settlementAmount) ||
                settlementAmount <= 0 ||
                settlementAmount > Number(claim.amount)
            ) {
                alert("Enter a valid settlement amount not exceeding the claim amount.");
                return;
            }

            if (!transactionId) {
                alert("Please enter the transaction ID.");
                return;
            }

            claim.settlement = {
                amount: settlementAmount,
                paymentMethod: methodSelect.value,
                transactionId: transactionId,
                settlementDate: new Date().toISOString().split("T")[0]
            };

            claim.status = "Settled";

            saveClaims();
            refreshAllModules();

            alert("Settlement completed successfully!");
        });

        actionCell.appendChild(settleButton);
        row.appendChild(actionCell);

        table.appendChild(row);
    });
}


// STEP 9: SETTLEMENT HISTORY

function displaySettlementHistory() {
    const table = document.getElementById("settlementHistoryBody");
    table.innerHTML = "";

    const settledClaims = claims.filter(
        claim => claim.status === "Settled" && claim.settlement
    );

    if (settledClaims.length === 0) {
        showEmptyMessage(table, "No settlement records available.", 6);
        return;
    }

    settledClaims.forEach(claim => {
        const row = document.createElement("tr");

        row.appendChild(createCell(claim.id));
        row.appendChild(createCell(claim.claimantName));
        row.appendChild(createCell(formatMoney(claim.settlement.amount)));
        row.appendChild(createCell(claim.settlement.paymentMethod));
        row.appendChild(createCell(claim.settlement.transactionId));
        row.appendChild(createCell(claim.settlement.settlementDate));

        table.appendChild(row);
    });
}


// STEP 10: DOCUMENT MANAGEMENT

function displayDocumentClaims() {
    const select = document.getElementById("documentClaim");

    if (!select) return;

    const previousValue = select.value;

    select.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select Claim ID";
    select.appendChild(defaultOption);

    claims.forEach(claim => {
        const option = document.createElement("option");

        option.value = claim.id;
        option.textContent =
            `${claim.id} - ${claim.claimantName || "Unknown Claimant"}`;

        select.appendChild(option);
    });

    if (claims.some(claim => claim.id === previousValue)) {
        select.value = previousValue;
    }
}

function displayDocuments() {
    const table = document.getElementById("documentsTableBody");
    table.innerHTML = "";

    if (documents.length === 0) {
        showEmptyMessage(table, "No documents uploaded yet.", 5);
        return;
    }

    documents.forEach(doc => {
        const row = document.createElement("tr");

        row.appendChild(createCell(doc.claimId));
        row.appendChild(createCell(doc.documentName));
        row.appendChild(createCell(doc.fileName));
        row.appendChild(createCell(doc.uploadDate));

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function() {
            deleteDocument(doc.id);
        });

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        table.appendChild(row);
    });
}

document.getElementById("documentForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        const claimId =
            document.getElementById("documentClaim").value;

        const documentName =
            document.getElementById("documentName").value.trim();

        const fileInput =
            document.getElementById("documentFile");

        const file = fileInput.files[0];

        if (!claimId || !documentName || !file) {
            alert("Please fill in all fields.");
            return;
        }

        const allowedExtensions = /\.(pdf|jpe?g|png|docx?)$/i;

        if (!allowedExtensions.test(file.name)) {
            alert("Please select a PDF, JPG, PNG, DOC or DOCX file.");
            return;
        }

        const newDocument = {
            id: Date.now(),
            claimId: claimId,
            documentName: documentName,
            fileName: file.name,
            uploadDate: new Date().toLocaleDateString()
        };

        documents.push(newDocument);

        saveDocuments();
        displayDocuments();

        this.reset();

        alert("Document record saved successfully!");
    });

function deleteDocument(id) {
    if (!confirm("Are you sure you want to delete this document record?")) {
        return;
    }

    documents = documents.filter(doc => doc.id !== id);

    saveDocuments();
    displayDocuments();
}


// STEP 11: REPORTS AND ANALYTICS

function displayReports() {
    const totalClaims = claims.length;

    const claimedAmount = claims.reduce(
        (total, claim) => total + Number(claim.amount || 0),
        0
    );

    const settledAmount = claims.reduce(
        (total, claim) =>
            total + Number(claim.settlement?.amount || 0),
        0
    );

    document.getElementById("reportTotalClaims").textContent =
        totalClaims;

    document.getElementById("reportClaimedAmount").textContent =
        formatMoney(claimedAmount);

    document.getElementById("reportSettledAmount").textContent =
        formatMoney(settledAmount);

    // Claims by status
    const statuses = [
        "Filed",
        "Under Review",
        "Pending",
        "Approved",
        "Rejected",
        "Settled"
    ];

    const statusCounts = statuses.map(status =>
        claims.filter(claim => claim.status === status).length
    );

    // Claims by type
    const types = [...new Set(
        claims.map(claim => claim.claimType).filter(Boolean)
    )];

    const typeCounts = types.map(type =>
        claims.filter(claim => claim.claimType === type).length
    );

    // Check whether Chart.js is available
    if (typeof Chart === "undefined") {
        console.error("Chart.js could not be loaded. Check your internet connection.");
        return;
    }

    const statusCanvas = document.getElementById("statusChart");
    const typeCanvas = document.getElementById("typeChart");

    // Remove old charts before creating updated charts
    if (statusChart) {
        statusChart.destroy();
        statusChart = null;
    }

    if (typeChart) {
        typeChart.destroy();
        typeChart = null;
    }

    // Claims by Status chart
    statusChart = new Chart(statusCanvas, {
        type: "doughnut",
        data: {
            labels: statuses,
            datasets: [{
                label: "Number of Claims",
                data: statusCounts,
                backgroundColor: [
                    "#7C3AED",
                    "#A78BFA",
                    "#FBBF24",
                    "#22C55E",
                    "#EF4444",
                    "#38BDF8"
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });

    // Claims by Type chart
    typeChart = new Chart(typeCanvas, {
        type: "bar",
        data: {
            labels: types.length ? types : ["No Data"],
            datasets: [{
                label: "Number of Claims",
                data: types.length ? typeCounts : [0],
                backgroundColor: "#7C3AED"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            }
        }
    });
}


// STEP 12: CSV EXPORT

function exportReportCSV() {
    const headers = [
        "Claim ID",
        "Claimant",
        "Policy Number",
        "Claim Type",
        "Claim Amount",
        "Status",
        "Settled Amount"
    ];

    const rows = claims.map(claim => [
        claim.id,
        claim.claimantName,
        claim.policyNumber,
        claim.claimType,
        claim.amount,
        claim.status,
        claim.settlement?.amount || 0
    ]);

    const csvContent = [headers, ...rows]
        .map(row =>
            row.map(value =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(",")
        )
        .join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "ClaimPro_Report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}

document.getElementById("exportReportBtn")
    .addEventListener("click", exportReportCSV);


// STEP 13: REFRESH ALL MODULES

function refreshAllModules() {
    displayClaims();
    updateDashboard();
    displayReviewClaims();
    displaySettlementClaims();
    displaySettlementHistory();
    displayDocumentClaims();

    // Update report figures whenever claim data changes
    document.getElementById("reportTotalClaims").textContent = claims.length;

    const claimedAmount = claims.reduce(
        (total, claim) => total + Number(claim.amount || 0), 0
    );

    const settledAmount = claims.reduce(
        (total, claim) =>
            total + Number(claim.settlement?.amount || 0), 0
    );

    document.getElementById("reportClaimedAmount").textContent =
        formatMoney(claimedAmount);

    document.getElementById("reportSettledAmount").textContent =
        formatMoney(settledAmount);

    // Redraw charts only if Reports is currently open
    if (window.location.hash === "#reports") {
        displayReports();
    }
}


// STEP 14: NAVIGATION

function updateActiveNavigation(sectionId) {
    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === "#" + sectionId
        );
    });
}

function navigateToSection(sectionId) {
    const selectedSection = document.getElementById(sectionId);

    if (!selectedSection ||
        !selectedSection.classList.contains("page-section")) {
        return;
    }

    // Hide all sections
    document.querySelectorAll(".page-section").forEach(section => {
        section.style.display = "none";
    });

    // Show only selected section
    selectedSection.style.display = "block";

    updateActiveNavigation(sectionId);

    if (sectionId === "documents") {
        displayDocumentClaims();
        displayDocuments();
    }

    if (sectionId === "reports") {
        displayReports();
    }

    if (window.location.hash !== "#" + sectionId) {
        window.location.hash = sectionId;
    }
}

// Sidebar navigation
document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();

        const sectionId = link.getAttribute("href").substring(1);
        navigateToSection(sectionId);
    });
});

// Dashboard quick actions
document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", function() {
        navigateToSection(button.dataset.go);
    });
});

// Handle direct links and browser back/forward
function showCurrentSection() {
    const sectionId = window.location.hash.substring(1);
    const selectedSection = document.getElementById(sectionId);

    if (selectedSection &&
        selectedSection.classList.contains("page-section")) {
        navigateToSection(sectionId);
    } else {
        navigateToSection("dashboard");
    }
}

window.addEventListener("hashchange", showCurrentSection);


// STEP 15: INITIALIZE APPLICATION

refreshAllModules();
displayDocuments();
showCurrentSection();