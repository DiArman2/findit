import { comprimirImagen, escalar } from './imagen';

describe('imagen', () => {
  it('reduce al lado máximo sin deformar ni agrandar', () => {
    expect(escalar(4000, 3000)).toEqual({ ancho: 800, alto: 600 });
    expect(escalar(600, 2400)).toEqual({ ancho: 200, alto: 800 });
    expect(escalar(300, 200)).toEqual({ ancho: 300, alto: 200 });
  });

  it('rechaza archivos que no son imagen', async () => {
    await expect(comprimirImagen(new File(['x'], 'a.pdf', { type: 'application/pdf' }))).rejects.toThrow();
  });
});
