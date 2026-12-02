
const parkingLotList = document.getElementById("parkingLotList");
const slotList = document.getElementById("slotList");
const slotLotSelect = document.getElementById("slotLotId");

function filterRows(inputId, bodyId) {
    const query = document.getElementById(inputId).value.trim().toLowerCase();
    document.querySelectorAll(`#${bodyId} tr`).forEach(row => {
        row.hidden = !row.textContent.toLowerCase().includes(query);
    });
}

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
}


// LOAD ADMIN DASHBOARD

async function loadAdminDashboard() {

    const userResponse = await fetch("/api/auth/me");

    if (!userResponse.ok) {
        window.location.href = "login.html";
        return;
    }

    const userData = await userResponse.json();

    window.currentUserId = userData.user.user_id;

    if (userData.user.role !== "admin") {
        window.location.href = "dashboard.html";
        return;
    }

    await Promise.all([loadStats(), loadParkingLots(), loadUsers(), loadAdminBookings()]);
}



// LOAD STATISTICS
async function loadStats() {

    const response = await fetch("/api/admin/stats");

    if (!response.ok) {
        throw new Error("Unable to load statistics.");
    }

    const stats = await response.json();

    document.getElementById("totalUsers").textContent =
        stats.total_users;

    document.getElementById("totalLots").textContent =
        stats.total_lots;

    document.getElementById("totalSlots").textContent =
        stats.total_slots;

    document.getElementById("totalBookings").textContent =
        stats.total_bookings;
    const active = document.getElementById("activeBookings");
    const revenue = document.getElementById("grossRevenue");
    if (active) active.textContent = stats.active_bookings || 0;
    if (revenue) revenue.textContent = `₹${Number(stats.gross_revenue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
}


// LOAD PARKING LOTS
async function loadParkingLots() {

    const response = await fetch("/api/admin/parking-lots");

    if (!response.ok) {
        throw new Error("Unable to load parking lots.");
    }

    const lots = await response.json();

    parkingLotList.replaceChildren();

    const previousSelection = slotLotSelect.value;

    slotLotSelect.replaceChildren();

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a parking lot";

    slotLotSelect.appendChild(defaultOption);

    lots.forEach(lot => {

        // Parking lot table
        const row = document.createElement("tr");

        const values = [
            lot.lot_id,
            lot.name,
            lot.city,
            "₹" + Number(lot.hourly_rate).toFixed(2),
            lot.total_slots,
            lot.is_active ? "Active" : "Inactive"
        ];

        values.forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;

            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const action = document.createElement("button");
        action.className = Number(lot.is_active) === 1 ? "btn btn-sm btn-outline-danger" : "btn btn-sm btn-outline-success";
        action.textContent = Number(lot.is_active) === 1 ? "Deactivate" : "Activate";
        action.addEventListener("click", async () => {
            action.disabled = true;
            try {
                const response = await fetch(`/api/admin/parking-lots/${lot.lot_id}/status`, {
                    method: "PATCH", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ is_active: Number(lot.is_active) !== 1 })
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message);
                await loadStats();
                await loadParkingLots();
            } catch (error) {
                showSlotMessage(error.message, "danger");
                action.disabled = false;
            }
        });
        actionCell.appendChild(action);
        row.appendChild(actionCell);

        parkingLotList.appendChild(row);


        // Parking lot selection dropdown
        if (lot.is_active) {

            const option = document.createElement("option");

            option.value = lot.lot_id;
            option.textContent = lot.name;

            slotLotSelect.appendChild(option);
        }

    });

    if (lots.length === 0) {
        parkingLotList.textContent = "No parking lots found.";
    }

    const selectionExists = Array.from(slotLotSelect.options)
        .some(option => option.value === previousSelection);

    if (selectionExists) {
        slotLotSelect.value = previousSelection;
    } else {
        slotLotSelect.value = "";
    }

    await loadParkingSlots();
}


// LOAD PARKING SLOTS
async function loadParkingSlots() {

    const lotId = slotLotSelect.value;

    slotList.replaceChildren();

    if (!lotId) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "Select a parking lot to view its slots.";

        row.appendChild(cell);
        slotList.appendChild(row);

        return;
    }

    const response = await fetch(
        `/api/admin/parking-lots/${lotId}/slots`
    );

    if (!response.ok) {
        throw new Error("Unable to load parking slots.");
    }

    const slots = await response.json();

    if (slots.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "No slots available in this parking lot.";

        row.appendChild(cell);
        slotList.appendChild(row);

        return;
    }

    slots.forEach(slot => {

        const row = document.createElement("tr");

        // Slot ID
        const idCell = document.createElement("td");
        idCell.textContent = slot.slot_id;


        // Slot number input
        const numberCell = document.createElement("td");

        const numberInput = document.createElement("input");
        numberInput.className = "form-control form-control-sm";
        numberInput.value = slot.slot_number;
        numberInput.maxLength = 20;

        numberCell.appendChild(numberInput);


        // Slot type dropdown
        const typeCell = document.createElement("td");

        const typeSelect = document.createElement("select");
        typeSelect.className = "form-select form-select-sm";

        ["car", "bike", "ev"].forEach(type => {

            const option = document.createElement("option");

            option.value = type;
            option.textContent = type.toUpperCase();

            typeSelect.appendChild(option);
        });

        typeSelect.value = slot.slot_type;

        typeCell.appendChild(typeSelect);


        // Active status dropdown
        const statusCell = document.createElement("td");

        const statusSelect = document.createElement("select");
        statusSelect.className = "form-select form-select-sm";

        const activeOption = document.createElement("option");
        activeOption.value = "true";
        activeOption.textContent = "Active";

        const inactiveOption = document.createElement("option");
        inactiveOption.value = "false";
        inactiveOption.textContent = "Inactive";

        statusSelect.append(activeOption, inactiveOption);

        statusSelect.value = Number(slot.is_active) === 1
            ? "true"
            : "false";

        statusCell.appendChild(statusSelect);


        // Save button
        const actionCell = document.createElement("td");

        const saveButton = document.createElement("button");
        saveButton.className = "btn btn-primary btn-sm";
        saveButton.textContent = "Save Changes";

        saveButton.addEventListener("click", async () => {

            saveButton.disabled = true;

            try {

                const updateData = {
                    slot_number: numberInput.value,
                    slot_type: typeSelect.value,
                    is_active: statusSelect.value === "true"
                };

                const updateResponse = await fetch(
                    `/api/admin/slots/${slot.slot_id}`,
                    {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(updateData)
                    }
                );

                const result = await updateResponse.json();

                if (!updateResponse.ok) {
                    throw new Error(result.message);
                }

                showSlotMessage(result.message, "success");

                await loadStats();
                await loadParkingLots();

            } catch (error) {

                showSlotMessage(error.message, "danger");

            } finally {
                saveButton.disabled = false;
            }

        });

        actionCell.appendChild(saveButton);

        row.append(
            idCell,
            numberCell,
            typeCell,
            statusCell,
            actionCell
        );

        slotList.appendChild(row);

    });
}


// ADD PARKING LOT
document.getElementById("addLotForm").addEventListener(
    "submit",
    async (e) => {

        e.preventDefault();

        const button = e.submitter;
        button.disabled = true;

        const lotData = {
            name: document.getElementById("lotName").value,
            address: document.getElementById("lotAddress").value,
            city: document.getElementById("lotCity").value,
            description: document.getElementById("lotDescription").value,
            hourly_rate: document.getElementById("hourlyRate").value
        };

        const message = document.getElementById("lotMessage");

        try {

            const response = await fetch("/api/admin/parking-lots", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(lotData)
            });

            const data = await response.json();

            message.className = response.ok
                ? "alert alert-success"
                : "alert alert-danger";

            message.textContent = data.message;

            if (response.ok) {

                document.getElementById("addLotForm").reset();

                await loadStats();
                await loadParkingLots();
            }

        } catch (error) {

            message.className = "alert alert-danger";
            message.textContent = error.message;

        } finally {
            button.disabled = false;
        }
    }
);


// ADD PARKING SLOT
document.getElementById("addSlotForm").addEventListener(
    "submit",
    async (e) => {

        e.preventDefault();

        const lotId = slotLotSelect.value;

        const message = document.getElementById("slotMessage");

        const button = e.submitter;
        button.disabled = true;

        const slotData = {
            slot_number: document.getElementById("slotNumber").value,
            slot_type: document.getElementById("slotType").value
        };

        try {

            const response = await fetch(
                `/api/admin/parking-lots/${lotId}/slots`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(slotData)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }

            showSlotMessage(data.message, "success");

            document.getElementById("slotNumber").value = "";

            await loadStats();
            await loadParkingLots();

        

        } catch (error) {

            showSlotMessage(error.message, "danger");

        } finally {
            button.disabled = false;
        }
    }
);


// PARKING LOT SELECTION
slotLotSelect.addEventListener("change", loadParkingSlots);


// DISPLAY SLOT MESSAGES
function showSlotMessage(message, type) {

    const element = document.getElementById("slotMessage");

    element.className = `alert alert-${type} mt-2`;
    element.textContent = message;

}


// LOGOUT
document.getElementById("logoutBtn").addEventListener(
    "click",
    async () => {

        await fetch("/api/auth/logout", {
            method: "POST"
        });

        window.location.href = "login.html";

    }
);


// START DASHBOARD
loadAdminDashboard().catch(error => {
    console.error(error);
    parkingLotList.textContent = error.message;
});

// LOAD ALL USERS
async function loadUsers() {

    const response = await fetch("/api/admin/users");

    if (response.status === 401) {
        window.location.href = "login.html";
        return;
    }

    if (!response.ok) {
        throw new Error("Unable to load users.");
    }

    const users = await response.json();

    const userList = document.getElementById("userList");

    userList.replaceChildren();

    if (users.length === 0) {
        userList.textContent = "No registered users found.";
        return;
    }

    users.forEach(user => {

        const row = document.createElement("tr");

        const details = [
            user.user_id,
            user.full_name,
            user.email,
            user.role.toUpperCase(),
            Number(user.is_active) === 1 ? "Active" : "Inactive"
        ];

        details.forEach(value => {

            const cell = document.createElement("td");
            cell.textContent = value;

            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const button = document.createElement("button");

        const active = Number(user.is_active) === 1;

        button.className = active
            ? "btn btn-danger btn-sm"
            : "btn btn-success btn-sm";

        button.textContent = active ? "Deactivate" : "Activate";

        // Prevent changing the currently logged-in admin
        if (Number(user.user_id) === Number(window.currentUserId)) {
            button.disabled = true;
            button.title = "You cannot deactivate your own account.";
        }

        button.addEventListener("click", async () => {

            button.disabled = true;

            try {

                const updateResponse = await fetch(
                    `/api/admin/users/${user.user_id}/status`,
                    {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            is_active: !active
                        })
                    }
                );

                const data = await updateResponse.json();

                if (!updateResponse.ok) {
                    throw new Error(data.message);
                }

                const message = document.getElementById("userMessage");

                message.className = "alert alert-success mt-3";
                message.textContent = data.message;

                await loadUsers();
                await loadStats();
                
            } catch (error) {

                const message = document.getElementById("userMessage");

                message.className = "alert alert-danger mt-3";
                message.textContent = error.message;

                button.disabled = false;
            }

        });

        actionCell.appendChild(button);
        row.appendChild(actionCell);

        userList.appendChild(row);

    });
}

// LOAD ALL BOOKINGS FOR ADMIN
async function loadAdminBookings() {

    const response = await fetch("/api/admin/bookings");

    if (response.status === 401) {
        window.location.href = "login.html";
        return;
    }

    if (!response.ok) {
        throw new Error("Unable to load bookings.");
    }

    const bookings = await response.json();

    const bookingList =
        document.getElementById("adminBookingList");

    bookingList.replaceChildren();

    if (bookings.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 9;
        cell.textContent = "No bookings found.";

        row.appendChild(cell);
        bookingList.appendChild(row);
        return;
    }

    bookings.forEach(booking => {

        const row = document.createElement("tr");

        const values = [
            booking.booking_id,
            booking.driver_name,
            booking.vehicle_number,
            booking.parking_lot,
            booking.slot_number,
            booking.start_time,
            booking.end_time,
            "₹" + Number(booking.total_amount).toFixed(2)
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");

        const badge = document.createElement("span");

        badge.className = booking.status === "confirmed"
            ? "badge bg-success"
            : booking.status === "cancelled"
                ? "badge bg-danger"
                : "badge bg-secondary";

        badge.textContent = booking.status.toUpperCase();

        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        bookingList.appendChild(row);

    });
}

function connectTableSearch(inputId, bodyId) {
    const input = document.getElementById(inputId);
    const body = document.getElementById(bodyId);
    const applyFilter = () => {
        const query = input.value.trim().toLowerCase();
        body.querySelectorAll("tr").forEach(row => {
            row.hidden = query && !row.textContent.toLowerCase().includes(query);
        });
    };
    input.addEventListener("input", applyFilter);
    new MutationObserver(applyFilter).observe(body, { childList: true });
}

[
    ["lotTableSearch", "parkingLotList"],
    ["slotTableSearch", "slotList"],
    ["bookingTableSearch", "adminBookingList"],
    ["userTableSearch", "userList"]
].forEach(([inputId, bodyId]) => connectTableSearch(inputId, bodyId));

document.getElementById("refreshBtn").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = "Refreshing...";
    try {
        await Promise.all([loadStats(), loadParkingLots(), loadUsers(), loadAdminBookings()]);
        const notice = document.getElementById("dashboardNotice");
        notice.className = "alert alert-success";
        notice.textContent = "Everything is up to date.";
        window.setTimeout(() => notice.classList.add("d-none"), 2500);
    } catch (error) {
        const notice = document.getElementById("dashboardNotice");
        notice.className = "alert alert-danger";
        notice.textContent = error.message || "Refresh failed. Please try again.";
    } finally {
        button.disabled = false;
        button.textContent = "↻ Refresh";
    }
});

window.setInterval(() => loadStats().catch(error => console.warn("Stats refresh failed:", error)), 60000);
