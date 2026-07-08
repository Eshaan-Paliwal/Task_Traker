const express = require("express");
const { body, param, query } = require("express-validator");
const Task = require("../models/Task");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");

const router = express.Router();

// Protect all routes with authentication
router.use(auth);

// Reusable body validators
const taskBodyRules = [
  body("title")
    .trim()
    .notEmpty().withMessage("Title is required")
    .isLength({ min: 3 }).withMessage("Title must be at least 3 characters")
    .isLength({ max: 150 }).withMessage("Title must not exceed 150 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage("Description must not exceed 1000 characters"),
  body("priority")
    .optional()
    .isIn(["low", "medium", "high"]).withMessage("Priority must be low, medium, or high"),
  body("status")
    .optional()
    .isIn(["todo", "in-progress", "done"]).withMessage("Status must be todo, in-progress, or done"),
  body("dueDate")
    .notEmpty().withMessage("Due date is required")
    .isISO8601().withMessage("Due date must be a valid date (YYYY-MM-DD)"),
];

const idRule = param("id").isMongoId().withMessage("Invalid task ID");

// Helper: escape regex special characters so user search input can't be used
// to inject unintended regex patterns or trigger catastrophic backtracking (ReDoS)
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Helper: decode cursor (base64 encoded { sortFieldValue, _id })
function decodeCursor(cursorStr) {
  if (!cursorStr) return null;
  try {
    const decoded = JSON.parse(Buffer.from(cursorStr, "base64").toString());
    return decoded;
  } catch {
    return null;
  }
}

// Helper: encode cursor
function encodeCursor(sortFieldValue, taskId) {
  const cursor = JSON.stringify({ sortFieldValue, id: taskId });
  return Buffer.from(cursor).toString("base64");
}

// Helper: format a task document for JSON response
function formatTask(t) {
  return {
    id: t._id.toString(),
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    dueDate: t.dueDate.toISOString().split("T")[0],
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

// ─── GET /api/tasks ───────────────────────────────────────────────────────────
// Query params: status, priority, search, sortBy, sortDir, cursor, limit
router.get(
  "/",
  [
    query("status").optional().isIn(["todo", "in-progress", "done"]),
    query("priority").optional().isIn(["low", "medium", "high"]),
    query("sortBy").optional().isIn(["createdAt", "updatedAt", "dueDate", "priority", "title"]),
    query("sortDir").optional().isIn(["asc", "desc"]),
    query("cursor").optional().isString(),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  async (req, res) => {
    try {
      const {
        status,
        priority,
        search,
        sortBy = "createdAt",
        sortDir = "desc",
        cursor,
        limit = "20",
      } = req.query;

      const pageLimit = Math.min(parseInt(limit), 100);
      const decodedCursor = decodeCursor(cursor);

      // Build filter: always scoped to current user
      const filter = { user: req.user.id };
      if (status) filter.status = status;
      if (priority) filter.priority = priority;
      if (search) {
        const safeSearch = escapeRegex(search);
        filter.$or = [
          { title: { $regex: safeSearch, $options: "i" } },
          { description: { $regex: safeSearch, $options: "i" } },
        ];
      }

      // Keyset pagination for date-based sorts; in-memory for priority/title
      const isDateSort = sortBy === "createdAt" || sortBy === "updatedAt" || sortBy === "dueDate";

      let tasks;
      if (isDateSort && decodedCursor) {
        // Keyset pagination: filter on sort field + _id for tiebreaker
        const cursorVal = new Date(decodedCursor.sortFieldValue);
        const comparison = sortDir === "desc" ? "$lt" : "$gt";
        filter[sortBy] = { [comparison]: cursorVal };

        // If same timestamp, use _id tiebreaker
        filter.$or = [
          { [sortBy]: { [comparison]: cursorVal } },
          {
            [sortBy]: cursorVal,
            _id: { [comparison === "$lt" ? "$lt" : "$gt"]: decodedCursor.id },
          },
        ];
      }

      // Fetch one extra to determine hasMore
      const sortObj = { [sortBy]: sortDir === "desc" ? -1 : 1 };
      if (!isDateSort || !decodedCursor) {
        sortObj._id = sortDir === "desc" ? -1 : 1; // Tiebreaker
      }

      tasks = await Task.find(filter)
        .sort(sortObj)
        .limit(pageLimit + 1)
        .lean({ virtuals: true });

      // Format tasks
      tasks = tasks.map(formatTask);

      // Determine if there are more results
      const hasMore = tasks.length > pageLimit;
      if (hasMore) tasks.pop();

      // Calculate next cursor
      let nextCursor = null;
      if (hasMore && tasks.length > 0) {
        const lastTask = tasks[tasks.length - 1];
        nextCursor = encodeCursor(
          sortBy === "dueDate"
            ? lastTask.dueDate
            : sortBy === "createdAt"
            ? lastTask.createdAt
            : sortBy === "updatedAt"
            ? lastTask.updatedAt
            : lastTask[sortBy],
          lastTask.id
        );
      }

      res.json({
        success: true,
        data: tasks,
        nextCursor,
        hasMore,
        total: tasks.length,
      });
    } catch (err) {
      res.status(500).json({ success: false, message: "Server error", error: err.message });
    }
  }
);

// ─── GET /api/tasks/:id ───────────────────────────────────────────────────────
router.get("/:id", [idRule], validate, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.json({ success: true, data: task });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// ─── POST /api/tasks ──────────────────────────────────────────────────────────
router.post("/", taskBodyRules, validate, async (req, res) => {
  try {
    const { title, description, priority, status, dueDate } = req.body;
    const task = await Task.create({
      title,
      description,
      priority,
      status,
      dueDate,
      user: req.user.id,
    });
    res.status(201).json({ success: true, message: "Task created", data: task });
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
      return res.status(422).json({ success: false, message: "Validation failed", errors });
    }
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// ─── PUT /api/tasks/:id ───────────────────────────────────────────────────────
router.put("/:id", [idRule, ...taskBodyRules], validate, async (req, res) => {
  try {
    const { title, description, priority, status, dueDate } = req.body;
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { title, description, priority, status, dueDate },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.json({ success: true, message: "Task updated", data: task });
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
      return res.status(422).json({ success: false, message: "Validation failed", errors });
    }
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// ─── PATCH /api/tasks/:id/status ─────────────────────────────────────────────
router.patch(
  "/:id/status",
  [idRule, body("status").isIn(["todo", "in-progress", "done"]).withMessage("Invalid status")],
  validate,
  async (req, res) => {
    try {
      const task = await Task.findOneAndUpdate(
        { _id: req.params.id, user: req.user.id },
        { status: req.body.status },
        { new: true }
      );
      if (!task) return res.status(404).json({ success: false, message: "Task not found" });
      res.json({ success: true, message: "Status updated", data: task });
    } catch (err) {
      res.status(500).json({ success: false, message: "Server error", error: err.message });
    }
  }
);

// ─── DELETE /api/tasks/:id ────────────────────────────────────────────────────
router.delete("/:id", [idRule], validate, async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.json({ success: true, message: "Task deleted", data: { id: req.params.id } });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

module.exports = router;
