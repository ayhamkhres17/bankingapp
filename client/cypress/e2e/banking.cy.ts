describe("Banking application", () => {
  it("redirects anonymous users to login", () => {
    cy.intercept("GET", "**/api/auth/session", { statusCode: 401, body: { code: "ACCESS_REQUIRED" } });
    cy.intercept("POST", "**/api/auth/refresh", { statusCode: 401 });
    cy.visit("/dashboard");
    cy.location("pathname").should("eq", "/login");
  });
  it("shows login errors", () => {
    cy.intercept("POST", "**/api/auth/login", { statusCode: 401, body: { message: "Invalid email or password" } });
    cy.visit("/login");
    cy.get('input[type=email]').type("alice@example.com");
    cy.get('input[type=password]').type("wrong-password");
    cy.get('button[type=submit]').click();
    cy.contains("Invalid email or password").should("be.visible");
  });
  it("loads account data and signs out", () => {
    cy.intercept("POST", "**/api/auth/login", { message: "Login successful" });
    cy.intercept("GET", "**/api/auth/session", { statusCode: 204 });
    cy.intercept("POST", "**/api/auth/logout", { statusCode: 204 }).as("logout");
    cy.intercept("GET", "**/api/users/me", { user: { email: "alice@example.com", balance: 100, isVerified: true } });
    cy.intercept("GET", "**/api/transactions", { transactions: [] });
    cy.visit("/login");
    cy.get('input[type=email]').type("alice@example.com");
    cy.get('input[type=password]').type("password123");
    cy.get('button[type=submit]').click();
    cy.contains("Available Balance").should("be.visible");
    cy.contains("Sign Out").click();
    cy.wait("@logout");
    cy.location("pathname").should("eq", "/login");
  });
});
