
const availabilityForm = document.getElementById("availabilityForm");
const bookingForm = document.getElementById("bookingForm");

const results = document.getElementById("slotResults");
const bookingPanel = document.getElementById("bookingPanel");

let selectedSlotId = null;
let selectedBooking = null;
let parkingLots = [];

function formatLocalDate(date) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

const dateInput = document.getElementById("bookingDate");

const now = new Date();
const startHour = now.getHours() + 1;
if (startHour >= 23) now.setDate(now.getDate() + 1);

const localDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
].join("-");

dateInput.min = formatLocalDate(new Date());
dateInput.value = localDate;
document.getElementById("startTime").value = `${String(Math.min(startHour, 22)).padStart(2, "0")}:00`;
document.getElementById("endTime").value = `${String(Math.min(startHour + 2, 23)).padStart(2, "0")}:00`;

async function loadLots() {
    const response = await fetch("/api/parking-lots");
    if (response.status === 401) return window.location.href = "login.html";
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to load parking lots.");
    parkingLots = data;
    const select = document.getElementById("lotId");
    select.replaceChildren(new Option("Choose a parking lot", ""));
    data.forEach(lot => select.add(new Option(`${lot.name} / ${lot.city} / ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(lot.hourly_rate))}/hr`, lot.lot_id)));
    const requestedLot = new URLSearchParams(location.search).get("lot");
    if (requestedLot && data.some(lot => String(lot.lot_id) === requestedLot)) select.value = requestedLot;
}


async function loadAvailability() {
    const lotId = document.getElementById("lotId").value;
    const date = dateInput.value;
    const start = document.getElementById("startTime").value;
    const end = document.getElementById("endTime").value;
    const slotType = document.getElementById("slotType").value;

    if (!lotId || !date || !start || !end || start >= end || new Date(`${date}T${start}`) <= new Date()) {
        renderAvailabilityMessage("Please choose a future date, start time, and end time.", "warning");
        return;
    }

    const params = new URLSearchParams({
        start: `${date}T${start}`,
        end: `${date}T${end}`
    });
    if (slotType) params.set("type", slotType);

    results.replaceChildren();
    const loading = document.createElement("div");
    loading.className = "availability-loading";
    loading.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span><span>Finding spaces for your visit...</span>';
    results.appendChild(loading);

    try {
        const response = await fetch(
            `/api/parking-lots/${lotId}/availability?${params}`
        );

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const slots = await response.json();

        if (!response.ok) {
            throw new Error(slots.message);
        }

        results.replaceChildren();
        const availableCount = slots.filter(slot => Number(slot.is_available) === 1).length;
        document.getElementById("availabilitySummary").textContent = `${availableCount} of ${slots.length} spaces available`;

        if (!slots.length) {
            renderAvailabilityMessage("No spaces match this vehicle type at this lot. Try another type or lot.", "empty");
            return;
        }

        slots.forEach(slot => {
            const column = document.createElement("div");
            column.className = "col-md-4";

            const card = document.createElement("div");
            card.className = `slot-card card shadow-sm p-3 ${Number(slot.is_available) === 1 ? "slot-open" : "slot-busy"}`;

            const title = document.createElement("h5");
            title.textContent = slot.slot_number;

            const type = document.createElement("p");
            type.textContent = "Type: " + slot.slot_type;

            const status = document.createElement("h6");

            if (Number(slot.is_available) === 1) {
                card.classList.add("border-success");
                status.className = "text-success";
                status.textContent = "Available";

                const button = document.createElement("button");
                button.type = "button";
                button.className = "btn btn-primary mt-2";
                button.textContent = "Book This Slot";

                button.addEventListener("click", () => {
                    selectedSlotId = slot.slot_id;
                    document.querySelectorAll(".booking-steps .step").forEach((step, index) => step.classList.toggle("active", index <= 1));
                    document.querySelectorAll(".slot-card").forEach(item => item.classList.remove("slot-selected"));
                    card.classList.add("slot-selected");
                    bookingForm.classList.remove("d-none");

                    selectedBooking = {
                        start_time: `${date}T${start}`,
                        end_time: `${date}T${end}`
                    };

                    const lot = parkingLots.find(item => String(item.lot_id) === String(lotId));
                    const duration = (new Date(`${date}T${end}`) - new Date(`${date}T${start}`)) / 3600000;
                    const hours = Math.ceil(duration);
                    const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value);
                    document.getElementById("priceEstimate").textContent = `Estimated total: ${money(hours * Number(lot.hourly_rate))} for ${hours} billable hour${hours === 1 ? "" : "s"} at ${money(Number(lot.hourly_rate))}/hour`;

                    document.getElementById("selectedSlotInfo").textContent =
                        `Selected: ${slot.slot_number} | ${date} | ${start} to ${end}`;

                    document.getElementById("bookingMessage").textContent = "";
                    document.getElementById("vehicleNumber").value = "";

                    bookingPanel.classList.remove("d-none");
                    bookingPanel.scrollIntoView({ behavior: "smooth" });
                });

                card.append(title, type, status, button);

            } else {
                card.classList.add("border-danger");
                status.className = "text-danger";
                status.textContent = "Booked";

                card.append(title, type, status);
            }

            column.appendChild(card);
            results.appendChild(column);
        });

    } catch (error) {
        renderAvailabilityMessage(error.message || "Could not load spaces. Please try again.", "warning");
    }
}

function renderAvailabilityMessage(message, type = "empty") {
    results.replaceChildren();
    const state = document.createElement("div");
    state.className = `availability-state ${type}`;
    state.textContent = message;
    results.appendChild(state);
}

function clearStaleAvailability() {
    selectedSlotId = null;
    selectedBooking = null;
    bookingPanel.classList.add("d-none");
    document.getElementById("availabilitySummary").textContent = "";
    document.querySelectorAll(".booking-steps .step").forEach((step, index) => step.classList.toggle("active", index === 0));
    renderAvailabilityMessage("Update your visit details and check availability again.");
}


availabilityForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    selectedSlotId = null;
    selectedBooking = null;
    bookingPanel.classList.add("d-none");
    document.getElementById("availabilitySummary").textContent = "";

    const button = availabilityForm.querySelector("button[type=submit]");
    button.disabled = true;
    button.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Checking...';
    try { await loadAvailability(); }
    finally {
        button.disabled = false;
        button.textContent = "Check availability";
    }
});

availabilityForm.querySelectorAll("select,input").forEach(input => input.addEventListener("change", clearStaleAvailability));

loadLots().catch(error => { results.textContent = error.message; });

document.getElementById("logoutBtn").addEventListener("click", async event => {
    event.currentTarget.disabled = true;
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "login.html";
});


bookingForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!selectedSlotId || !selectedBooking) return;

    const vehicleNumber = document
        .getElementById("vehicleNumber").value.trim();

    const message = document.getElementById("bookingMessage");
    const button = bookingForm.querySelector("button");

    button.disabled = true;

    try {
        const response = await fetch("/api/bookings", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                slot_id: selectedSlotId,
                vehicle_number: vehicleNumber,
                ...selectedBooking
            })
        });

        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(data.message);
        }

        message.className = "alert alert-success mt-3";
        message.replaceChildren();
        const receipt = document.createElement("p");
        receipt.className = "mb-2 fw-semibold";
        receipt.textContent = `${data.message} Booking #${data.booking_id} · ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(data.total_amount))}`;
        const bookingsLink = document.createElement("a");
        bookingsLink.className = "btn btn-sm btn-success";
        bookingsLink.href = "my-bookings.html";
        bookingsLink.textContent = "View my bookings";
        message.append(receipt, bookingsLink);
        bookingForm.classList.add("d-none");
        document.querySelectorAll(".booking-steps .step").forEach(step => step.classList.add("active"));
        selectedSlotId = null;
        selectedBooking = null;

        await loadAvailability();

    } catch (error) {
        message.className = "alert alert-danger mt-3";
        message.textContent = error.message;

    } finally {
        button.disabled = false;
    }
});
