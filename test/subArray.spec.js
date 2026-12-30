'use strict';

const { Readable } = require('stream');
const { CsvToJson } = require('../src/csvToJson');
const StreamProcessor = require('../src/core/streamProcessor');

describe('parseSubArray() with a value that is only the delimiter', () => {
    const csv = 'name,note,tags\nAlice,*,*a;b*\nBob,x,*c*\n';
    const expected = [
        { name: 'Alice', note: '*', tags: ['a', 'b'] },
        { name: 'Bob', note: 'x', tags: ['c'] }
    ];

    it('should keep it as a string', () => {
        expect(new CsvToJson().parseSubArray('*', ';').csvStringToJson(csv)).toEqual(expected);
    });

    it('should keep it as a string in streams', async () => {
        const config = new CsvToJson().parseSubArray('*', ';').getParserConfig();

        const result = await new StreamProcessor(config, { isBrowser: false }).processStream(Readable.from([csv]));

        expect(result).toEqual(expected);
    });
});
