const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [150, "Title must not exceed 150 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description must not exceed 1000 characters"],
      default: "",
    },
    priority: {
      type: String,
      enum: { values: ["low", "medium", "high"], message: "Priority must be low, medium, or high" },
      default: "medium",
    },
    status: {
      type: String,
      enum: { values: ["todo", "in-progress", "done"], message: "Status must be todo, in-progress, or done" },
      default: "todo",
    },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        // Format dueDate as YYYY-MM-DD string for the frontend
        if (ret.dueDate) {
          ret.dueDate = ret.dueDate.toISOString().split("T")[0];
        }
        return ret;
      },
    },
  }
);

// Index for common query patterns
taskSchema.index({ user: 1, status: 1, priority: 1 });
taskSchema.index({ user: 1, dueDate: 1 });
taskSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Task", taskSchema);
