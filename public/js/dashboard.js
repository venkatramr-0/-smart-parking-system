
async function loadDashboard() {
    const userResponse = await fetch("/api/auth/me");

    if (!userResponse.ok) {
        window.location.href = "login.html";
        return;
    }

    const userData = await userResponse.json();

    document.getElementById("userName").textContent =
        "Welcome, " + userData.user.full_name;

    const response = await fetch("/api/parking-lots");

    if (!response.ok) {
        throw new Error("Unable to load parking lots");
    }

    const lots = await response.json();
    const container = document.getElementById("parkingLots");

    container.innerHTML = "";

    if (lots.length === 0) {
        container.textContent = "No parking lots available.";
        return;
    }

    lots.forEach(lot => {
        const column = document.createElement("div");
        column.className = "col-md-6 col-lg-4";

        const card = document.createElement("div");
        card.className = "card shadow-sm h-100";

        const body = document.createElement("div");
        body.className = "card-body";

        const name = document.createElement("h5");
        name.textContent = lot.name;

        const location = document.createElement("p");
        location.textContent = lot.address + ", " + lot.city;

        const description = document.createElement("p");
        description.textContent = lot.description || "";

        const price = document.createElement("h5");
        price.className = "text-primary";
        price.textContent =
            "₹" + Number(lot.hourly_rate).toFixed(2) + " / hour";

        const slots = document.createElement("p");
        slots.textContent = "Total Slots: " + lot.total_slots;

        body.append(name, location, description, price, slots);
        card.appendChild(body);
        column.appendChild(card);
        container.appendChild(column);
    });
}

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "login.html";
});

loadDashboard().catch(error => {
    console.error(error);
    document.getElementById("parkingLots").textContent =
        "Unable to load parking lots. Please refresh.";
});
