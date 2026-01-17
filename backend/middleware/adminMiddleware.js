// backend/middleware/adminMiddleware.js

module.exports = (req, res, next) => {
  const adminKey = req.query.key;

  if (!adminKey || adminKey !== process.env.ADMIN_SECRET) {
    return res.status(403).json({ message: "Admin access denied" });
  }

  next();
};
