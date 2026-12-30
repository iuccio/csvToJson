/// <reference path="../index.d.ts" />
import type { BrowserApi, ConvertCsvToJson } from 'convert-csv-to-json';

const csvToJson = require('../index');

// ts-jest checks the types of this file, so a wrong definition makes it fail
describe('TypeScript - type definitions', () => {
  const converter: ConvertCsvToJson = csvToJson;
  const browser: BrowserApi = csvToJson.browser;

  afterEach(() => {
    converter.formatValueByType(false).fieldDelimiter(';');
  });

  test('options with a default value can be called without arguments', () => {
    const res = converter
      .fieldDelimiter(';')
      .formatValueByType()
      .supportQuotedField()
      .trimHeaderFieldWhiteSpace()
      .parseSubArray()
      .csvStringToJson('name;tags\nJohn;*1,2*');

    expect(res).toEqual([{ name: 'John', tags: [1, 2] }]);
  });

  test('browser options with a default value can be called without arguments', () => {
    const res = browser
      .fieldDelimiter(';')
      .formatValueByType()
      .supportQuotedField()
      .trimHeaderFieldWhiteSpace()
      .parseSubArray()
      .csvStringToJson('name;age\nJohn;30');

    expect(res).toEqual([{ name: 'John', age: 30 }]);
  });

  test('getJsonFromFileStreamingAsyncWithCallback is defined', async () => {
    const file = new File(['name;age\nJohn;30\nJane;25'], 'people.csv');
    const names: string[] = [];

    await browser.fieldDelimiter(';').getJsonFromFileStreamingAsyncWithCallback(file, {
      chunkSize: 1,
      onChunk: (rows, processed, total) => {
        expect(processed).toBeGreaterThan(0);
        expect(total === null || total === 2).toBe(true);
        names.push(...rows.map(row => row.name));
      },
      onError: (error: Error) => { throw error; }
    });

    expect(names).toEqual(['John', 'Jane']);
  });
});
