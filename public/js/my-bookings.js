
const bookingList = document.getElementById("bookingList");

function formatDateTime(value) {
    return new Date(value.replace(" ", "T")).toLocaleString("en-IN");
}

async function loadBookings() {
    try {
        const response = await fetch("/api/bookings/my");

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const bookings = await response.json();

        if (!response.ok) {
            throw new Error(bookings.message);
        }

        bookingList.replaceChildren();

        if (bookings.length === 0) {
            bookingList.textContent = "You haven't made any bookings yet.";
            return;
        }

        bookings.forEach(booking => {
            const column = document.createElement("div");
            column.className = "col-md-6";

            const card = document.createElement("div");
            card.className = "card shadow-sm h-100";

            const body = document.createElement("div");
            body.className = "card-body";

            const title = document.createElement("h5");
            title.textContent = `Booking #${booking.booking_id}`;

            const details = [
                `Parking Lot: ${booking.parking_lot}`,
                `Slot: ${booking.slot_number}`,
                `Vehicle: ${booking.vehicle_number}`,
                `Start: ${formatDateTime(booking.start_time)}`,
                `End: ${formatDateTime(booking.end_time)}`,
                `Amount: ₹${Number(booking.total_amount).toFixed(2)}`
            ];

            body.appendChild(title);

            details.forEach(detail => {
                const paragraph = document.createElement("p");
                paragraph.className = "mb-2";
                paragraph.textContent = detail;
                body.appendChild(paragraph);
            });

            const status = document.createElement("span");
            status.className = booking.status === "confirmed"
                ? "badge bg-success"
                : "badge bg-secondary";

            status.textContent = booking.status.toUpperCase();
            body.appendChild(status);

            if (
                booking.status === "confirmed" &&
                new Date(booking.start_time.replace(" ", "T")) > new Date()
            ) {
                const cancelButton = document.createElement("button");

                cancelButton.className = "btn btn-danger btn-sm d-block mt-3";
                cancelButton.textContent = "Cancel Booking";

                cancelButton.addEventListener("click", () => {
                    cancelBooking(booking.booking_id, cancelButton);
                });

                body.appendChild(cancelButton);
            }

            card.appendChild(body);
            column.appendChild(card);
            bookingList.appendChild(column);
        });

    } catch (error) {
        bookingList.textContent = error.message;
    }
}


async function cancelBooking(bookingId, button) {
    if (!confirm("Are you sure you want to cancel this booking?")) {
        return;
    }

    button.disabled = true;

    try {
        const response = await fetch(
            `/api/bookings/${bookingId}/cancel`,
            { method: "PATCH" }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        alert(data.message);

        await loadBookings();

    } catch (error) {
        alert(error.message);
        button.disabled = false;
    }
}

loadBookings();
