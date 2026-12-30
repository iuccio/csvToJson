'use strict';

const { Readable } = require('stream');

describe('indexHeader(-1)', () => {
    let csvToJson;
    beforeEach(() => {
        jest.resetModules();
        csvToJson = require('../index');
    });

    it('keeps the first record and preserves original column indexes', async () => {
        const csv = '"A,B",skip,42\nC,skip,20,true';
        const parser = csvToJson.indexHeader(-1)
            .supportQuotedField(true)
            .ignoreColumnIndexes([1])
            .formatValueByType(true)
            .mapRows((row, index) => ({ ...row, index }));
        const expected = [
            { 0: 'A,B', 2: 42, index: 0 },
            { 0: 'C', 2: 20, 3: true, index: 1 }
        ];

        expect(parser.csvStringToJson(csv)).toEqual(expected);
        expect(await parser.csvStringToJsonAsync(csv)).toEqual(expected);
        expect(parser.browser.csvStringToJson(csv)).toEqual(expected);
    });

    it('skips blank records but counts filtered rows when indexing mapper calls', async () => {
        const csv = '\nAlice\n\nskip\nBob';
        const parser = csvToJson.indexHeader(-1)
            .mapRows((row, index) => row[0] === 'skip' ? null : { name: row[0], index });
        const expected = [{ name: 'Alice', index: 0 }, { name: 'Bob', index: 2 }];

        expect(await parser.getJsonFromStreamAsync(Readable.from([csv]))).toEqual(expected);
        expect(parser.csvStringToJson(csv)).toEqual(expected);
        expect(await parser.csvStringToJsonAsync(csv)).toEqual(expected);
        expect(parser.browser.csvStringToJson(csv)).toEqual(expected);
    });

    it('parses the first streamed record even when it spans chunks', async () => {
        const stream = Readable.from(['Ali', 'ce,30\nBob,25']);
        expect(await csvToJson.indexHeader(-1).getJsonFromStreamAsync(stream)).toEqual([
            { 0: 'Alice', 1: '30' },
            { 0: 'Bob', 1: '25' }
        ]);
    });

    it('supports empty input and switching back to named headers', () => {
        expect(csvToJson.indexHeader(-1).csvStringToJson('')).toEqual([]);
        expect(csvToJson.indexHeader(0).csvStringToJson('name\nAlice')).toEqual([{ name: 'Alice' }]);
    });
});
