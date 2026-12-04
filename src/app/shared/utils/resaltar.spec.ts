import { fragmentar, palabrasComunes } from './resaltar';

describe('resaltar', () => {
  it('marca las palabras comunes ignorando tildes y mayúsculas, y conserva el texto', () => {
    const comunes = palabrasComunes('Calculadora científica gris', 'CIENTIFICA, color gris');
    const fr = fragmentar('Calculadora científica, gris.', comunes);
    expect(fr.filter((f) => f.comun).map((f) => f.texto)).toEqual(['científica', 'gris']);
    expect(fr.map((f) => f.texto).join('')).toBe('Calculadora científica, gris.');
  });
});
