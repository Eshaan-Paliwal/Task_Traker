const jwt = require("jsonwebtoken");

// Middleware: verify JWT Bearer token and attach req.user
function auth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No token provided" });
  }

  const token = authHeader.slice(7); // Remove "Bearer " prefix
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res
      .status(500)
      .json({ success: false, message: "Server authentication misconfigured" });
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = { id: decoded.sub }; // sub is the userId
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, message: "Token expired" });
    }
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
}

module.exports = auth;
