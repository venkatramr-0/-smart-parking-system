let dashboardLots = [];
let currentUser = null;

function renderLots(search = "") {
    const container = document.getElementById("parkingLots");
    const query = search.trim().toLowerCase();
    const lots = dashboardLots.filter(lot =>
        `${lot.name} ${lot.city} ${lot.address}`.toLowerCase().includes(query)
    );
    container.replaceChildren();

    if (!lots.length) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = dashboardLots.length
            ? "No lots match that search. Try another name or city."
            : "No parking lots are available yet.";
        container.appendChild(empty);
        return;
    }

    lots.forEach(lot => {
        const column = document.createElement("div");
        column.className = "col-sm-6 col-lg-4";
        const card = document.createElement("article");
        card.className = "card shadow-sm h-100";
        const body = document.createElement("div");
        body.className = "card-body d-flex flex-column";
        const icon = document.createElement("div");
        icon.className = "lot-icon mb-3";
        icon.textContent = "P";
        const name = document.createElement("h5");
        name.textContent = lot.name;
        const location = document.createElement("p");
        location.className = "location-line mb-2";
        location.textContent = `⌖ ${lot.address}, ${lot.city}`;
        const description = document.createElement("p");
        description.className = "lot-description mb-3";
        description.textContent = lot.description || "An easy place to park and get on with your day.";
        const price = document.createElement("p");
        price.className = "price-tag mb-2";
        const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(lot.hourly_rate));
        price.textContent = money;
        const unit = document.createElement("small");
        unit.textContent = " / hour";
        price.appendChild(unit);
        const slots = document.createElement("span");
        slots.className = "small text-muted mb-3";
        slots.textContent = `${lot.total_slots} active ${Number(lot.total_slots) === 1 ? "space" : "spaces"}`;
        const action = document.createElement("a");
        action.className = "btn btn-primary mt-auto";
        if (currentUser.role === "driver") {
            action.href = `booking.html?lot=${encodeURIComponent(lot.lot_id)}`;
            action.textContent = "See availability  →";
        } else {
            action.href = "#";
            action.textContent = "Driver booking only";
            action.classList.add("disabled");
            action.setAttribute("aria-disabled", "true");
        }
        body.append(icon, name, location, description, price, slots, action);
        card.appendChild(body);
        column.appendChild(card);
        container.appendChild(column);
    });
}

async function loadDashboard() {
    const userResponse = await fetch("/api/auth/me");
    if (!userResponse.ok) {
        window.location.href = "login.html";
        return;
    }
    const userData = await userResponse.json();
    currentUser = userData.user;
    document.getElementById("userName").textContent = `Welcome, ${currentUser.full_name}`;
    if (currentUser.role === "admin") {
        window.location.href = "admin-dashboard.html";
        return;
    }
    const response = await fetch("/api/parking-lots");
    if (!response.ok) throw new Error("Unable to load parking lots.");
    dashboardLots = await response.json();
    renderLots(document.getElementById("lotSearch").value);
}

document.getElementById("lotSearch").addEventListener("input", event => renderLots(event.target.value));

document.getElementById("logoutBtn").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = "Signing out...";
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "login.html";
});

loadDashboard().catch(error => {
    console.error(error);
    const list = document.getElementById("parkingLots");
    list.replaceChildren();
    const state = document.createElement("div");
    state.className = "empty-state";
    state.textContent = "We couldn't load parking lots. Check your connection and refresh the page.";
    list.appendChild(state);
});
