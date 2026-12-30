'use strict';

const { Readable } = require('stream');
const { CsvToJson } = require('../src/csvToJson');
const StreamProcessor = require('../src/core/streamProcessor');

function parseStream(parser, chunks) {
    return new StreamProcessor(parser.getParserConfig(), { isBrowser: false }).processStream(Readable.from(chunks));
}

describe('Header row in streams', () => {
    const expected = [{ name: 'Alice', age: '30' }];

    it.each([
        ['a blank line first', '\nname,age\nAlice,30\n', 0],
        ['several blank lines first', '\r\n\r\n\r\nname,age\r\nAlice,30\r\n', 0],
        ['a row without values first', ',\nname,age\nAlice,30\n', 0],
        ['a blank line at the header index', 'report\n\nname,age\nAlice,30\n', 1],
        ['no blank lines', 'report\nname,age\nAlice,30\n', 1]
    ])('should find it like the sync parser with %s', async (_, csv, headerIndex) => {
        const parser = new CsvToJson().indexHeader(headerIndex);

        expect(parser.csvStringToJson(csv)).toEqual(expected);
        expect(await parseStream(parser, [csv])).toEqual(expected);
        expect(await parseStream(parser, csv.split(''))).toEqual(expected);
    });
});
