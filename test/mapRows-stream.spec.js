'use strict';

const { Readable } = require('stream');
const { CsvToJson } = require('../src/csvToJson');
const StreamProcessor = require('../src/core/streamProcessor');

describe('mapRows() with streams', () => {
    const csv = 'name,age\nAlice,30\nBob,17\nCarol,25\n';

    it.each([[null], [undefined]])('should filter out the rows mapped to %s', async (dropped) => {
        const parser = new CsvToJson().mapRows(row => Number(row.age) >= 18 ? row : dropped);

        const result = await new StreamProcessor(parser.getParserConfig(), { isBrowser: false })
            .processStream(Readable.from([csv]));

        expect(result).toEqual([{ name: 'Alice', age: '30' }, { name: 'Carol', age: '25' }]);
        expect(result).toEqual(parser.csvStringToJson(csv));
    });

    it('should not count filtered rows as part of a chunk', async () => {
        const parser = new CsvToJson().mapRows(row => {
            if (row.name !== 'Alice') {
                return row;
            }
        });
        const onChunk = jest.fn();

        await new StreamProcessor(parser.getParserConfig(), { isBrowser: false, chunkSize: 2, onChunk })
            .processStreamWithCallbacks(Readable.from([csv]));

        expect(onChunk.mock.calls[0][0]).toEqual([{ name: 'Bob', age: '17' }, { name: 'Carol', age: '25' }]);
    });
});
