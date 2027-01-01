'use strict';

const assert = require('assert');
const csvToJsonAsync = require('../src/csvToJsonAsync');
const fileUtils = require('../src/util/fileUtils');
const index = require('../index');

describe('Async API testing', () => {
    describe('getJsonFromCsvAsync() with files', () => {
        it('should read and parse CSV file asynchronously', () => {
            return csvToJsonAsync.fieldDelimiter(';')
                .getJsonFromCsvAsync('test/resource/input_example.csv')
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.ok(result.length > 0);
                    // First row should have expected fields 
                    assert.ok(result[0].hasOwnProperty('firstName'));
                    assert.ok(result[0].hasOwnProperty('lastName'));
                    assert.strictEqual(result[0].firstName, 'Constantin');
                });
        });

        it('should handle field delimiter in async mode', () => {
            return csvToJsonAsync.fieldDelimiter('~')
                .getJsonFromCsvAsync('test/resource/input_tilde_delimiter.csv')
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.ok(result.length > 0);
                    // Verify fields are parsed correctly with custom delimiter
                    assert.strictEqual(result[0].firstName, 'Constantin');
                    assert.strictEqual(result[0].lastName, 'Langsdon');
                });
        });

        it('should preserve parser configuration for concurrent async file parses', () => {
            const originalReadFileAsync = fileUtils.readFileAsync;
            fileUtils.readFileAsync = (filePath, encoding = 'utf8') => new Promise((resolve, reject) => {
                setTimeout(() => {
                    originalReadFileAsync.call(fileUtils, filePath, encoding).then(resolve, reject);
                }, 10);
            });

            const firstParse = csvToJsonAsync.fieldDelimiter(';').getJsonFromCsvAsync('test/resource/input_example.csv');
            const secondParse = csvToJsonAsync.fieldDelimiter('~').getJsonFromCsvAsync('test/resource/input_tilde_delimiter.csv');

            return Promise.all([firstParse, secondParse]).then(([result1, result2]) => {
                assert.ok(Array.isArray(result1));
                assert.ok(Array.isArray(result2));
                assert.strictEqual(result1[0].firstName, 'Constantin');
                assert.strictEqual(result2[0].firstName, 'Constantin');
            }).finally(() => {
                fileUtils.readFileAsync = originalReadFileAsync;
            });
        });

        it('should reject on missing file', () => {
            return csvToJsonAsync.getJsonFromCsvAsync('nonexistent.csv')
                .then(() => {
                    throw new Error('Should have rejected');
                })
                .catch(err => {
                    // fs.promises.readFile errors are objects with code
                    // fallback fs.readFile errors are Error instances
                    assert.ok(err && (err.code === 'ENOENT' || err.message.includes('ENOENT')));
                });
        });
    });

    describe('getJsonFromCsvAsync() with raw CSV strings', () => {
        beforeEach(() => {
            // Reset to default delimiter for raw string tests
            index.fieldDelimiter(';');
        });

        it('should parse raw CSV string when options.raw=true', () => {
            const csvString = 'name;age;city\nAlice;30;New York\nBob;25;Boston';
            return csvToJsonAsync.getJsonFromCsvAsync(csvString, { raw: true })
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.strictEqual(result.length, 2);
                    assert.deepStrictEqual(result[0], {
                        name: 'Alice',
                        age: '30',
                        city: 'New York'
                    });
                    assert.deepStrictEqual(result[1], {
                        name: 'Bob',
                        age: '25',
                        city: 'Boston'
                    });
                });
        });

        it('should format values by type in raw mode', () => {
            const csvString = 'name;age;active\nAlice;30;true\nBob;25;false';
            return index.formatValueByType(true)
                .getJsonFromCsvAsync(csvString, { raw: true })
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.strictEqual(result.length, 2);
                    // Age should be number, active should be boolean
                    assert.strictEqual(typeof result[0].age, 'number');
                    assert.strictEqual(typeof result[0].active, 'boolean');
                    assert.strictEqual(result[0].age, 30);
                    assert.strictEqual(result[0].active, true);
                });
        });

        it('should handle empty input with raw=true', () => {
            return csvToJsonAsync.getJsonFromCsvAsync('', { raw: true })
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.strictEqual(result.length, 0);
                });
        });

        it('should reject when input is null/undefined', () => {
            return Promise.all([
                index.getJsonFromCsvAsync(null, { raw: true })
                    .then(() => { throw new Error('Should reject null'); })
                    .catch(err => assert.ok(err instanceof Error)),
                index.getJsonFromCsvAsync(undefined, { raw: true })
                    .then(() => { throw new Error('Should reject undefined'); })
                    .catch(err => assert.ok(err instanceof Error))
            ]);
        });
    });

    describe('getJsonFromStreamAsync()', () => {
        const fs = require('fs');
        const { Readable } = require('stream');

        beforeEach(() => {
            // Reset configurations for stream tests
            csvToJsonAsync.fieldDelimiter(',');
            csvToJsonAsync.supportQuotedField(false);
            csvToJsonAsync.formatValueByType(true);
            csvToJsonAsync.trimHeaderFieldWhiteSpace(false);
            csvToJsonAsync.indexHeader(0);
        });

        it('should parse CSV from a readable stream', () => {
            const stream = fs.createReadStream('test/resource/input_example.csv');
            return csvToJsonAsync.fieldDelimiter(';')
                .getJsonFromStreamAsync(stream)
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.ok(result.length > 0);
                    assert.ok(result[0].hasOwnProperty('firstName'));
                    assert.ok(result[0].hasOwnProperty('lastName'));
                    assert.strictEqual(result[0].firstName, 'Constantin');
                });
        });

        it('should handle quoted fields in streams', () => {
            const csvData = 'name,description\n"John","A person with a ""quote"" in description"\n"Jane","Simple description"';
            const stream = new Readable();
            stream.push(csvData);
            stream.push(null); // End the stream

            return csvToJsonAsync.supportQuotedField(true)
                .getJsonFromStreamAsync(stream)
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.strictEqual(result.length, 2);
                    assert.strictEqual(result[0].name, 'John');
                    assert.strictEqual(result[0].description, 'A person with a "quote" in description');
                    assert.strictEqual(result[1].name, 'Jane');
                    assert.strictEqual(result[1].description, 'Simple description');
                });
        });

        it('should split quoted streams on a delimiter longer than one character', async () => {
            const stream = Readable.from(['id||name||note\n1||"Doe || John"||"a|b"\n2||""||last\n']);
            csvToJsonAsync.supportQuotedField(true).fieldDelimiter('||');

            try {
                const result = await csvToJsonAsync.getJsonFromStreamAsync(stream);
                assert.deepStrictEqual(result, [
                    { id: 1, name: 'Doe || John', note: 'a|b' },
                    { id: 2, name: '', note: 'last' }
                ]);
            } finally {
                csvToJsonAsync.fieldDelimiter(',');
            }
        });

        it('should reject a quoted-stream delimiter containing the quote character', async () => {
            const stream = Readable.from(['id|"name\n1|"Alice\n']);
            csvToJsonAsync.supportQuotedField(true).fieldDelimiter('|"');

            await assert.rejects(
                () => csvToJsonAsync.getJsonFromStreamAsync(stream),
                /Configuration conflict.*fieldDelimiter.*\|"/
            );
        });

        it('should return the same rows wherever a chunk ends', async () => {
            const csvData = 'id,"full name",note\r\n1,"Doe, John","said ""hi""\r\nand left"\r\n2,,"""quoted"""\r\n3,"","last, one"\r\n';
            const expected = [
                { id: 1, 'full name': 'Doe, John', note: 'said "hi"\r\nand left' },
                { id: 2, 'full name': '', note: '"quoted"' },
                { id: 3, 'full name': '', note: 'last, one' }
            ];
            csvToJsonAsync.supportQuotedField(true);

            for (let i = 1; i < csvData.length; i++) {
                const stream = Readable.from([csvData.slice(0, i), csvData.slice(i)]);
                const result = await csvToJsonAsync.getJsonFromStreamAsync(stream);
                assert.deepStrictEqual(result, expected, `chunk ends at ${i}`);
            }

            const result = await csvToJsonAsync.getJsonFromStreamAsync(Readable.from(csvData.split('')));
            assert.deepStrictEqual(result, expected, 'one character per chunk');
        });

        it('should keep characters that are split between two chunks', async () => {
            const csvData = Buffer.from('name,city\nJosé,Zürich\nИван,София\n李雷,北京 😀\n');
            const expected = [
                { name: 'José', city: 'Zürich' },
                { name: 'Иван', city: 'София' },
                { name: '李雷', city: '北京 😀' }
            ];

            for (let i = 1; i < csvData.length; i++) {
                const stream = Readable.from([csvData.subarray(0, i), csvData.subarray(i)]);
                const result = await csvToJsonAsync.getJsonFromStreamAsync(stream);
                assert.deepStrictEqual(result, expected, `chunk ends at byte ${i}`);
            }
        });

        it('should keep an incomplete character in its row when a string chunk follows', async () => {
            const stream = Readable.from([Buffer.from('name\nJos'), Buffer.from([0xC3]), '', '\nAna\n']);
            const result = await csvToJsonAsync.getJsonFromStreamAsync(stream);
            assert.deepStrictEqual(result, [{ name: 'Jos\uFFFD' }, { name: 'Ana' }]);
        });

        it('should reject an undefined chunk', async () => {
            const stream = Readable.from([Buffer.from('name\nAlice\n'), undefined]);
            await assert.rejects(csvToJsonAsync.getJsonFromStreamAsync(stream), TypeError);
        });

        it('should reject with a CsvFormatError when a quote is not closed', () => {
            const stream = Readable.from(['id,name\n1,"John', '\n2,Jane\n']);

            return assert.rejects(
                csvToJsonAsync.supportQuotedField(true).getJsonFromStreamAsync(stream),
                { name: 'CsvFormatError' }
            );
        });

        it('should find the header row wherever a chunk ends', async () => {
            const expected = [{ id: 1, name: 'John' }, { id: 2, name: 'Jane' }];
            csvToJsonAsync.fieldDelimiter(',').indexHeader(1);

            try {
                for (const lineEnding of ['\r\n', '\n', '\r']) {
                    const csvData = ['report', 'id,name', '1,John', '2,Jane', ''].join(lineEnding);
                    for (let i = 1; i < csvData.length; i++) {
                        const stream = Readable.from([csvData.slice(0, i), csvData.slice(i)]);
                        const result = await csvToJsonAsync.getJsonFromStreamAsync(stream);
                        assert.deepStrictEqual(result, expected, `${JSON.stringify(lineEnding)}, chunk ends at ${i}`);
                    }
                }
            } finally {
                csvToJsonAsync.indexHeader(0);
            }
        });

        it('should reject when stream is not provided', () => {
            return csvToJsonAsync.getJsonFromStreamAsync(null)
                .then(() => { throw new Error('Should reject'); })
                .catch(err => assert.ok(err instanceof Error));
        });

        it('should handle empty stream', () => {
            const stream = new Readable();
            stream.push('');
            stream.push(null);

            return csvToJsonAsync.getJsonFromStreamAsync(stream)
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.strictEqual(result.length, 0);
                });
        });

        it('should parse CSV from a file path using streaming', () => {
            return csvToJsonAsync.fieldDelimiter(';')
                .getJsonFromFileStreamingAsync('test/resource/input_example.csv')
                .then(result => {
                    assert.ok(Array.isArray(result));
                    assert.ok(result.length > 0);
                    assert.ok(result[0].hasOwnProperty('firstName'));
                    assert.ok(result[0].hasOwnProperty('lastName'));
                    assert.strictEqual(result[0].firstName, 'Constantin');
                });
        });

        it('should reject when file path is invalid', () => {
            return csvToJsonAsync.getJsonFromFileStreamingAsync(null)
                .then(() => { throw new Error('Should reject'); })
                .catch(err => assert.ok(err instanceof Error));
        });
    });
});