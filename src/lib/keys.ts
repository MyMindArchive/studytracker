/** The modifier as this machine's keyboard prints it. The app itself takes either one. */
export const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
