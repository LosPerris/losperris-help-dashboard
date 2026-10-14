import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseQuoteBlocks } from './discordMarkdown';

describe('parseQuoteBlocks', () => {
  it('cita de una línea con "> "', () => {
    assert.deepEqual(parseQuoteBlocks('hola\n> citado\nfuera'), [
      { quote: false, lines: ['hola'] },
      { quote: true, lines: ['citado'] },
      { quote: false, lines: ['fuera'] },
    ]);
  });
  it('agrupa líneas "> " seguidas', () => {
    assert.deepEqual(parseQuoteBlocks('> a\n> b'), [{ quote: true, lines: ['a', 'b'] }]);
  });
  it('">>> " cita todo hasta el final', () => {
    assert.deepEqual(parseQuoteBlocks('x\n>>> a\nb\nc'), [
      { quote: false, lines: ['x'] },
      { quote: true, lines: ['a', 'b', 'c'] },
    ]);
  });
  it('">" sin espacio no es cita', () => {
    assert.deepEqual(parseQuoteBlocks('>no'), [{ quote: false, lines: ['>no'] }]);
  });
});
