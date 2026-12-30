'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const index = require('../index');

describe('Encoding testing with file streaming', () => {
    let directory;

    beforeAll(() => {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'csv-to-json-'));
    });

    afterAll(() => {
        fs.rmSync(directory, { recursive: true });
        index.utf8Encoding();
    });

    beforeEach(() => {
        index.fieldDelimiter(',').formatValueByType(false);
    });

    it.each([
        ['base64', 'test/resource/input_base64_encode.csv'],
        ['hex', 'test/resource/input_hex_encode.csv']
    ])('should return the same rows as getJsonFromCsv for a %s file', async (encoding, file) => {
        index.customEncoding(encoding).fieldDelimiter(';');

        const result = await index.getJsonFromFileStreamingAsync(file);

        expect(result.length).toBeGreaterThan(0);
        expect(result).toEqual(index.getJsonFromCsv(file));
    });

    it.each([['base64'], ['hex']])('should decode a %s file read in several chunks', async (encoding) => {
        const rows = Array.from({ length: 20000 }, (_, i) => ({ id: String(i), city: 'M\u00e1laga \u6771\u4eac' }));
        const csv = ['id,city', ...rows.map(row => `${row.id},${row.city}`)].join('\n');
        const file = path.join(directory, encoding);
        // Lines of 76 characters, like the base64 of an email
        fs.writeFileSync(file, Buffer.from(csv).toString(encoding).replace(/.{76}/g, '$&\r\n'));

        const result = await index.customEncoding(encoding).getJsonFromFileStreamingAsync(file);

        expect(result).toEqual(rows);
    });
});
