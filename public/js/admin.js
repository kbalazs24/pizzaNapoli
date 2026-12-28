const panel = document.getElementById("admin-panel");
const content = document.getElementById("admin-content");
const message = document.getElementById("admin-message");

async function request(path, options) {
  const response = await fetch("/api/admin/" + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function field(form, name, value, type = "text") {
  const label = element("label", name);
  const input = document.createElement("input");
  input.className = "form-control mb-2";
  input.type = type;
  input.value = value;
  input.required = true;
  if (type === "number") input.min = 0;
  label.append(input);
  label.className = "d-block";
  form.append(label);
  return input;
}

function button(text, type = "button") {
  const node = element("button", text);
  node.type = type;
  node.className = "btn btn-outline-dark me-2";
  return node;
}

async function update(path, data, section) {
  try {
    const result = await request(path, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    await load(section);
    message.textContent = result.message;
  } catch (error) {
    message.textContent = error.message;
  }
}

async function userDetails(id) {
  content.replaceChildren();
  message.textContent = "";
  const back = button("Back to users");
  back.addEventListener("click", () => load("users"));
  try {
    const row = await request("users/" + id);
    const card = document.createElement("article");
    card.className = "border p-3 mb-3";
    card.append(element("h2", "User details"),
      element("p", "Name: " + row.name),
      element("p", "Email: " + row.email),
      element("p", "Phone: " + (row.phone || "Not provided")),
      element("p", "Postal code: " + (row.delivery_postal_code || "Not provided")),
      element("p", "City: " + (row.delivery_city || "Not provided")),
      element("p", "Street address: " + (row.delivery_street_address || "Not provided")),
      element("p", "Role: " + row.role),
      element("p", "Registered at: " + new Date(row.created_at).toLocaleString("en-GB")));
    const orders = button("View orders");
    orders.addEventListener("click", () => load("orders", row.id));
    card.append(orders);
    if (row.role === "customer") {
      const remove = button("Delete user");
      remove.addEventListener("click", async () => {
        if (!confirm("Delete this user?")) return;
        try {
          const result = await request("users/" + row.id, { method: "DELETE" });
          await load("users");
          message.textContent = result.message;
        } catch (error) {
          message.textContent = error.message;
        }
      });
      card.append(remove);
    }
    card.append(back);
    content.append(card);
  } catch (error) {
    message.textContent = error.message;
    content.append(back);
  }
}

async function load(section, userId = null) {
  content.replaceChildren();
  message.textContent = "";
  try {
    const rows = await request(userId === null ? section : section + "?userId=" + userId);
    console.log(rows);
    if (section === "orders" && userId !== null) {
      const back = button("Back to user details");
      back.addEventListener("click", () => userDetails(userId));
      content.append(back);
    }
    if (!rows.length) content.append(element("p", "No records found."));
    for (const row of rows) {
      const card = document.createElement("article");
      card.className = "border p-3 mb-3";
      if (section === "orders") {
        card.append(element("h2", "Order #" + row.id),
          element("p", new Date(row.created_at).toLocaleString("en-GB")),
          element("p", row.customer_name + " | " + row.customer_email + " | " + row.customer_phone),
          element("p", row.delivery_postal_code + " " + row.delivery_city + ", " + row.delivery_street_address),
          element("p", "Note: " + (row.order_note || "None")));
        for (const item of row.items) card.append(element("p", item.pizza_name + " × " + item.quantity + " – " + item.unit_price + " Ft each"));
        card.append(element("p", "Delivery fee: " + row.delivery_fee + " Ft"), element("p", "Total: " + row.total_price + " Ft"), element("p", "Payment: " + ({cash: "Cash on delivery", card_on_delivery: "Card on delivery", legacy_online: "Former online payment (DEMO)"}[row.paymentMethod] || "Not recorded")));
      } else if (section === "users") {
        card.append(element("p", row.name + " | " + row.email + " | " + row.role));
        const details = button("View details");
        details.addEventListener("click", () => userDetails(row.id));
        card.append(details);
      } else {
        const form = document.createElement("form");
        if (section === "pizzas") {
          const name = field(form, "Name", row.name);
          const description = field(form, "Description", row.description);
          const ingredients = field(form, "Ingredients", row.ingredients);
          const price = field(form, "Price (Ft)", row.price, "number");
          
          form.addEventListener("submit", event => {
            event.preventDefault();
            update("pizzas/" + row.id, { name: name.value, description: description.value, ingredients: ingredients.value, price: Number(price.value)}, section);
          });
          const remove = button("Delete");
          remove.addEventListener("click", async () => {
            if (!confirm("Delete this pizza?")) return;
            try {
              await request("pizzas/" + row.id, { method: "DELETE" });
              await load(section);
            } catch (error) {
              message.textContent = error.message;
            }
          });
          form.append(button("Save", "submit"), remove);
        } else {
          card.append(element("h2", row.city));
          const fee = field(form, "Delivery fee (Ft)", row.delivery_fee, "number");
          form.addEventListener("submit", event => {
            event.preventDefault();
            update("delivery-areas/" + row.id, { delivery_fee: Number(fee.value) }, section);
          });
          form.append(button("Save", "submit"));
        }
        card.append(form);
      }
      content.append(card);
    }
  } catch (error) {
    message.textContent = error.message;
  }
}

panel.querySelectorAll("[data-section]").forEach(node => {
  node.addEventListener("click", () => load(node.dataset.section));
});

currentUserPromise.then(user => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  if (user.role !== "admin") {
    message.textContent = "Admin access required.";
    return;
  }
  panel.hidden = false;
  load("orders");
});
