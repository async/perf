export default {
  name: "dashboard-hot-path",
  description: "Open dashboard, select first project, and switch detail tabs.",
  warmup: 1,
  repeat: 3,
  tags: ["dashboard", "runtime", "interaction"],
  steps: [
    { type: "goto", path: "/", label: "goto-root" },
    { type: "click", selector: "[data-testid='nav-dashboard']", label: "click-dashboard-nav" },
    { type: "click", selector: "[data-testid='project-row']:first-of-type", label: "click-first-project" },
    { type: "click", selector: "[data-testid='details-tab-activity']", label: "click-activity-tab" },
    { type: "click", selector: "[data-testid='details-tab-settings']", label: "click-settings-tab" }
  ]
};
