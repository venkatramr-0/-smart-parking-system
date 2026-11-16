
const availabilityForm = document.getElementById("availabilityForm");
const bookingForm = document.getElementById("bookingForm");

const results = document.getElementById("slotResults");
const bookingPanel = document.getElementById("bookingPanel");

let selectedSlotId = null;
let selectedBooking = null;

const dateInput = document.getElementById("bookingDate");

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);

const localDate = [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, "0"),
    String(tomorrow.getDate()).padStart(2, "0")
].join("-");

dateInput.min = localDate;
dateInput.value = localDate;


async function loadAvailability() {
    const lotId = document.getElementById("lotId").value;
    const date = dateInput.value;
    const start = document.getElementById("startTime").value;
    const end = document.getElementById("endTime").value;

    if (!date || !start || !end || start >= end) {
        results.textContent = "Please select a valid date and time.";
        return;
    }

    const params = new URLSearchParams({
        start: `${date}T${start}`,
        end: `${date}T${end}`
    });

    results.textContent = "Checking availability...";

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

        slots.forEach(slot => {
            const column = document.createElement("div");
            column.className = "col-md-4";

            const card = document.createElement("div");
            card.className = "card shadow-sm p-3";

            const title = document.createElement("h5");
            title.textContent = slot.slot_number;

            const type = document.createElement("p");
            type.textContent = "Type: " + slot.slot_type;

            const status = document.createElement("h6");

            if (slot.is_available) {
                card.classList.add("border-success");
                status.className = "text-success";
                status.textContent = "Available";

                const button = document.createElement("button");
                button.type = "button";
                button.className = "btn btn-primary mt-2";
                button.textContent = "Book This Slot";

                button.addEventListener("click", () => {
                    selectedSlotId = slot.slot_id;

                    selectedBooking = {
                        start_time: `${date}T${start}`,
                        end_time: `${date}T${end}`
                    };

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

        if (slots.length === 0) {
            results.textContent = "No parking slots available.";
        }

    } catch (error) {
        results.textContent = error.message;
    }
}


availabilityForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    selectedSlotId = null;
    selectedBooking = null;
    bookingPanel.classList.add("d-none");

    await loadAvailability();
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
        message.textContent =
            `${data.message} Booking ID: ${data.booking_id}. Total: ₹${data.total_amount}`;

        await loadAvailability();

    } catch (error) {
        message.className = "alert alert-danger mt-3";
        message.textContent = error.message;

    } finally {
        button.disabled = false;
    }
});
