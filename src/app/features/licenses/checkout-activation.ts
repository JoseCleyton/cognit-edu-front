export function saveCheckoutActivation(requestId: string, token: string): void {
  sessionStorage.setItem(`checkoutActivation:${requestId}`, token);
}

export function getCheckoutActivation(requestId: string): string | null {
  return sessionStorage.getItem(`checkoutActivation:${requestId}`);
}

export function clearCheckoutActivation(requestId: string): void {
  sessionStorage.removeItem(`checkoutActivation:${requestId}`);
}
