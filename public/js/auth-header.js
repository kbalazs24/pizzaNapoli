async function loadCurrentUser() {
  try {
    const response = await fetch("/api/auth/me");
    if (!response.ok) return null;
    const data = await response.json();
    return data.user;
  } catch (error) {
    return null;
  }
}

async function logout() {
  try {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) throw new Error("Logout failed");
    window.location.href = "index.html";
  } catch (error) {
    alert("Could not log out. Please try again.");
  }
}

function renderAuthHeader(user) {
  const loginLink = document.querySelector('.site-header a[href="login.html"]');
  const registerLink = document.querySelector('.site-header a[href="register.html"]');
  if (!user || !loginLink || !registerLink) return;
  const accountLink = document.createElement("a");
  accountLink.href = "account.html";
  accountLink.textContent = user.name;
  const logoutLink = document.createElement("a");
  logoutLink.href = "index.html";
  logoutLink.textContent = "Log out";
  logoutLink.dataset.logout = "";
  loginLink.replaceWith(accountLink);
  registerLink.replaceWith(logoutLink);
  if (user.role === "admin") {
    const adminLink = document.createElement("a");
    adminLink.href = "admin-orders.html";
    adminLink.textContent = "Admin";
    accountLink.after(adminLink);
  }
}

document.addEventListener("click", event => {
  const element = event.target.closest("[data-logout]");
  if (!element) return;
  event.preventDefault();
  logout();
});

const currentUserPromise = loadCurrentUser();
currentUserPromise.then(renderAuthHeader);
