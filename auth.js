const { verifyToken } = require("../utils/jwt");

/**
 * Verifies the JWT on the Authorization header and attaches the decoded
 * payload to req.user. Corresponds to SRS FR-14.1 (RBAC enforced at the
 * API layer on every endpoint) and the AUTH_INVALID_TOKEN error code in
 * the API documentation.
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: { code: "AUTH_INVALID_TOKEN", message: "Missing bearer token" } });
  }
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ error: { code: "AUTH_INVALID_TOKEN", message: "Invalid or expired token" } });
  }
}

/**
 * Restricts a route to a set of roles. Usage: authorize("SUPER_ADMIN", "DISTRICT_COORDINATOR")
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: { code: "FORBIDDEN_ROLE", message: "Your role cannot access this resource" } });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
