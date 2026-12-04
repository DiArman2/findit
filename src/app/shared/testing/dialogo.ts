/** jsdom no implementa showModal/close de <dialog>: imitación mínima para las pruebas. */
export function simularDialogo(): void {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}
