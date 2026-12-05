"use strict";

/**
 * Sanitizes a text string against XSS by trimming and escaping HTML special characters.
 * @param {string} value - Raw user input.
 * @returns {string} Sanitized string safe for storage and display.
 */
function sanitizeInput(value) {
  if (typeof value !== "string") {
    return "";
  }
  const trimmed = value.trim();
  const escapeMap = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  };
  return trimmed.replace(/[&<>"']/g, function (char) {
    return escapeMap[char];
  });
}

/**
 * Logs simulated analytics events to the console.
 * @param {string} action - Description of the completed user action.
 */
function logAnalytics(action) {
  console.log("[Analytics] User interacted with Handcrafted Furniture Workshop Gallery - " + action);
}
