import { Pipe, PipeTransform } from '@angular/core';
import { marked } from 'marked';

/**
 * Markdown → HTML. Le résultat passe par `[innerHTML]`, donc par l'assainisseur d'Angular
 * (scripts, gestionnaires d'évènements et URL dangereuses sont retirés).
 */
@Pipe({ name: 'markdown' })
export class MarkdownPipe implements PipeTransform {
  transform(texte: string | null | undefined): string {
    return marked.parse(texte ?? '', { async: false, gfm: true, breaks: true }) as string;
  }
}
