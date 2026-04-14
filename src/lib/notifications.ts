export const BEST_RESULT_TOAST_EVENT = 'bestResultToast';

export function notifyBestResult(message: string): void {

  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(BEST_RESULT_TOAST_EVENT, {
      detail: { message },
    }),
  );
}
