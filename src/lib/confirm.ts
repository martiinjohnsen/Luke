/** Bekreftelser i appens egen dialogstil (ikke nettleserens «På … står det»-boks). Verten monteres i skallet. */
export type ConfirmOptions = { title: string; message: string; confirm?: string; cancel?: string; danger?: boolean };
let handler: ((options: ConfirmOptions) => Promise<boolean>) | null = null;
export function setConfirmHandler(next: typeof handler) { handler = next; }
export async function askConfirm(options: ConfirmOptions): Promise<boolean> {
  if (handler) return handler(options);
  return typeof window !== "undefined" && window.confirm(`${options.title}\n\n${options.message}`);
}
