const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    serviceName: { type: String, required: true, trim: true },
    cost: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      enum: ["OTT", "Cloud", "Music", "Utilities", "Other"],
      required: true,
    },
    billingCycle: {
      type: String,
      enum: ["Monthly", "Yearly"],
      default: "Monthly",
    },
    renewalDate: { type: Date, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Subscription", subscriptionSchema);
