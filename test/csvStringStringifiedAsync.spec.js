'use strict';

const index = require('../index');

describe('csvStringToJsonStringifiedAsync()', () => {
    beforeEach(() => {
        index.fieldDelimiter(',').formatValueByType(false);
    });

    it('should resolve to the same string as the sync method', async () => {
        const csv = 'name,age\nAlice,30\nBob,25';

        const result = await index.csvStringToJsonStringifiedAsync(csv);

        expect(result).toEqual(index.csvStringToJsonStringified(csv));
        expect(JSON.parse(result)).toEqual([{ name: 'Alice', age: '30' }, { name: 'Bob', age: '25' }]);
    });

    it('should use the parser configuration', async () => {
        const result = await index.fieldDelimiter(';').formatValueByType().csvStringToJsonStringifiedAsync('name;age\nAlice;30');

        expect(JSON.parse(result)).toEqual([{ name: 'Alice', age: 30 }]);
    });

    it('should reject when the string is not provided', async () => {
        await expect(index.csvStringToJsonStringifiedAsync(null)).rejects.toMatchObject({ name: 'InputValidationError' });
    });
});
