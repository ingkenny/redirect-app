// Tracks whether the critical-alert modal is on screen, so a second alert does not stack another one.
let open = false;

export const isCriticalAlertOpen = () => open;
export const setCriticalAlertOpen = (value: boolean) => {
  open = value;
};
