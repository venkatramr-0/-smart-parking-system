const bookingList = document.getElementById("bookingList");
let allBookings = [];

function localDateTime(value) {
    return new Date(value.replace(" ", "T")).toLocaleString("en-IN", {
        weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit"
    });
}

function showNotice(text, type = "success") {
    const notice = document.getElementById("bookingNotice");
    notice.className = `notice notice-${type}`;
    notice.textContent = text;
    window.setTimeout(() => notice.classList.add("d-none"), 4200);
}

function renderBookings() {
    const query = document.getElementById("bookingSearch").value.trim().toLowerCase();
    const status = document.getElementById("bookingStatusFilter").value;
    const filtered = allBookings.filter(booking => {
        const matchesStatus = status === "all" || booking.status === status || (status === "confirmed" && booking.status === "confirmed");
        const searchable = `${booking.booking_id} ${booking.parking_lot} ${booking.vehicle_number} ${booking.slot_number}`.toLowerCase();
        return matchesStatus && searchable.includes(query);
    });
    bookingList.replaceChildren();
    document.getElementById("bookingCount").textContent = `${filtered.length} ${filtered.length === 1 ? "booking" : "bookings"}`;

    if (!filtered.length) {
        const column = document.createElement("div");
        column.className = "col-12";
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = allBookings.length
            ? "No bookings match these filters. Try a different search or status."
            : "You haven't booked a space yet. Your next easy arrival is one tap away.";
        if (!allBookings.length) {
            const link = document.createElement("a");
            link.className = "btn btn-primary mt-3";
            link.href = "booking.html";
            link.textContent = "Find a parking space";
            empty.append(document.createElement("br"), link);
        }
        column.appendChild(empty);
        bookingList.appendChild(column);
        return;
    }

    filtered.forEach(booking => {
        const column = document.createElement("div");
        column.className = "col-md-6";
        const card = document.createElement("article");
        card.className = "booking-card card shadow-sm h-100";
        const body = document.createElement("div");
        body.className = "card-body d-flex flex-column";

        const top = document.createElement("div");
        top.className = "d-flex justify-content-between align-items-start gap-2 mb-3";
        const identity = document.createElement("div");
        const number = document.createElement("div");
        number.className = "booking-number";
        number.textContent = `BOOKING #${booking.booking_id}`;
        const lot = document.createElement("h5");
        lot.className = "mb-0 mt-1 fw-bold";
        lot.textContent = booking.parking_lot;
        identity.append(number, lot);
        const badge = document.createElement("span");
        badge.className = `booking-status badge ${booking.status === "confirmed" ? "text-bg-success" : booking.status === "cancelled" ? "text-bg-secondary" : "text-bg-light"}`;
        badge.textContent = booking.status.replace("_", " ").toUpperCase();
        top.append(identity, badge);

        const details = document.createElement("div");
        details.className = "booking-detail d-grid gap-2 mb-3";
        const lines = [
            ["Space", `${booking.slot_number} · ${booking.slot_type || "Parking"}`],
            ["Vehicle", booking.vehicle_number],
            ["Arrival", localDateTime(booking.start_time)],
            ["Departure", localDateTime(booking.end_time)]
        ];
        lines.forEach(([label, value]) => {
            const line = document.createElement("div");
            const strong = document.createElement("strong");
            strong.textContent = `${label}  `;
            line.append(strong, document.createTextNode(value));
            details.appendChild(line);
        });

        const footer = document.createElement("div");
        footer.className = "mt-auto pt-3 border-top d-flex justify-content-between align-items-center gap-2";
        const amount = document.createElement("strong");
        amount.className = "fs-5";
        amount.textContent = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(booking.total_amount));
        const amountCaption = document.createElement("span");
        amountCaption.className = "small text-muted d-block";
        amountCaption.textContent = "Booking total";
        const amountGroup = document.createElement("div");
        amountGroup.append(amountCaption, amount);
        footer.appendChild(amountGroup);

        const canCancel = booking.status === "confirmed" && new Date(booking.start_time.replace(" ", "T")) > new Date();
        if (canCancel) {
            const cancelButton = document.createElement("button");
            cancelButton.className = "btn btn-sm btn-outline-danger";
            cancelButton.textContent = "Cancel booking";
            cancelButton.addEventListener("click", () => confirmCancellation(booking.booking_id, footer));
            footer.appendChild(cancelButton);
        }

        body.append(top, details, footer);
        card.appendChild(body);
        column.appendChild(card);
        bookingList.appendChild(column);
    });
}

function confirmCancellation(bookingId, footer) {
    footer.replaceChildren();
    const prompt = document.createElement("span");
    prompt.className = "confirm-cancel small";
    prompt.textContent = "Cancel this reservation?";
    const keep = document.createElement("button");
    keep.className = "btn btn-sm btn-light";
    keep.textContent = "Keep it";
    keep.addEventListener("click", renderBookings);
    const confirm = document.createElement("button");
    confirm.className = "btn btn-sm btn-danger";
    confirm.textContent = "Yes, cancel";
    confirm.addEventListener("click", async () => {
        confirm.disabled = true;
        confirm.textContent = "Cancelling...";
        try {
            const response = await fetch(`/api/bookings/${bookingId}/cancel`, { method: "PATCH" });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message);
            showNotice(data.message);
            await loadBookings();
        } catch (error) {
            showNotice(error.message || "Could not cancel this booking.", "error");
            renderBookings();
        }
    });
    footer.append(prompt, keep, confirm);
}

async function loadBookings() {
    bookingList.innerHTML = '<div class="col-12"><div class="loading-state"><span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Refreshing your bookings...</div></div>';
    try {
        const response = await fetch("/api/bookings/my");
        if (response.status === 401) return window.location.href = "login.html";
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load bookings.");
        allBookings = data;
        renderBookings();
    } catch (error) {
        bookingList.replaceChildren();
        const state = document.createElement("div");
        state.className = "col-12 empty-state";
        state.textContent = error.message || "Unable to load bookings. Please refresh.";
        bookingList.appendChild(state);
    }
}

document.getElementById("bookingSearch").addEventListener("input", renderBookings);
document.getElementById("bookingStatusFilter").addEventListener("change", renderBookings);
document.getElementById("logoutBtn").addEventListener("click", async event => {
    event.currentTarget.disabled = true;
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "login.html";
});

loadBookings();
