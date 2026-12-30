'use strict';

const index = require('../index');

describe('Errors of getJsonFromFileStreamingAsync()', () => {
    beforeEach(() => {
        index.fieldDelimiter(',').supportQuotedField(false);
    });

    it('should reject with the same error as getJsonFromCsvAsync when the file does not exist', async () => {
        const file = 'test/resource/does_not_exist.csv';
        const expected = await index.getJsonFromCsvAsync(file).catch(error => error);

        const error = await index.getJsonFromFileStreamingAsync(file).catch(err => err);

        expect(error.name).toEqual('FileOperationError');
        expect(error.code).toEqual('FILE_OPERATION_ERROR');
        expect(error.message).toEqual(expected.message);
    });

    it('should reject with a FileOperationError when the path is a directory', async () => {
        await expect(index.getJsonFromFileStreamingAsync('test/resource')).rejects.toMatchObject({ name: 'FileOperationError' });
    });

    it('should not change the errors of the parser', async () => {
        const error = new Error('mapper failed');
        const csvToJsonAsync = require('../src/csvToJsonAsync');
        csvToJsonAsync.mapRows(() => { throw error; });

        try {
            await expect(csvToJsonAsync.getJsonFromFileStreamingAsync('test/resource/input.csv')).rejects.toBe(error);
        } finally {
            csvToJsonAsync.mapRows(row => row);
        }
    });
});
