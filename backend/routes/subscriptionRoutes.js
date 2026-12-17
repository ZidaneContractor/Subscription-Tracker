const express = require("express");
const { body, validationResult } = require("express-validator");
const authMiddleware = require("../middleware/authMiddleware");
const Subscription = require("../models/Subscription");

const router = express.Router();
const categories = ["OTT", "Cloud", "Music", "Utilities", "Other"];
const billingCycles = ["Monthly", "Yearly"];

function validateSubscription(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  return next();
}

function subscriptionValidators() {
  return [
    body("serviceName").trim().notEmpty().withMessage("Service name is required"),
    body("cost")
      .isFloat({ min: 0 })
      .withMessage("Cost must be a number greater than or equal to 0")
      .toFloat(),
    body("category")
      .isIn(categories)
      .withMessage("Choose a valid category"),
    body("billingCycle")
      .optional()
      .isIn(billingCycles)
      .withMessage("Choose Monthly or Yearly billing"),
    body("renewalDate")
      .isISO8601()
      .withMessage("Enter a valid renewal date")
      .toDate(),
  ];
}

router.use(authMiddleware);

router.post("/", subscriptionValidators(), validateSubscription, async (req, res) => {
  try {
    const subscription = await Subscription.create({
      ...req.body,
      user: req.userId,
    });
    return res.status(201).json(subscription);
  } catch (error) {
    console.error("Creating subscription failed:", error.message);
    return res.status(500).json({ message: "Could not create subscription" });
  }
});

router.get("/", async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ user: req.userId }).sort({
      renewalDate: 1,
    });
    return res.status(200).json(subscriptions);
  } catch (error) {
    console.error("Fetching subscriptions failed:", error.message);
    return res.status(500).json({ message: "Could not fetch subscriptions" });
  }
});

router.put("/:id", subscriptionValidators(), validateSubscription, async (req, res) => {
  try {
    const { serviceName, cost, category, billingCycle, renewalDate } = req.body;
    const subscription = await Subscription.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { serviceName, cost, category, billingCycle, renewalDate },
      { new: true, runValidators: true }
    );
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }
    return res.status(200).json(subscription);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Subscription not found" });
    }
    console.error("Updating subscription failed:", error.message);
    return res.status(500).json({ message: "Could not update subscription" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const subscription = await Subscription.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });
    if (!subscription) {
      return res.status(404).json({ message: "Subscription not found" });
    }
    return res.status(200).json({ message: "Subscription deleted successfully" });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Subscription not found" });
    }
    console.error("Deleting subscription failed:", error.message);
    return res.status(500).json({ message: "Could not delete subscription" });
  }
});

module.exports = router;
