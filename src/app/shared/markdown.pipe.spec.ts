import { MarkdownPipe } from './markdown.pipe';

describe('MarkdownPipe — photos', () => {
  const pipe = new MarkdownPipe();

  it('règle taille et position depuis la fin de l\'adresse', () => {
    const html = pipe.transform('![vue](/api/uploads/a.jpg#petite-gauche)');
    expect(html).toContain('src="/api/uploads/a.jpg"');
    expect(html).toContain('img-petite');
    expect(html).toContain('img-gauche');
  });

  it('prend pleine largeur et centré par défaut', () => {
    const html = pipe.transform('![vue](/api/uploads/a.jpg)');
    expect(html).toContain('img-pleine');
    expect(html).toContain('img-centre');
  });
});
