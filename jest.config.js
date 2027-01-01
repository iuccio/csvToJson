/** @type {import('jest').Config} */
const config = {
    testEnvironment: 'node',
    transform: {
        '^.+\\.tsx?$': ['babel-jest', {
            presets: [
                ['@babel/preset-env', { targets: { node: 'current' } }],
                '@babel/preset-typescript'
            ]
        }]
    },
    testMatch: ['**/?(*.)+(spec|test).[tj]s?(x)'],
    coverageReporters: ['clover', 'html' ,'json', 'lcov', ['text', {skipFull: true}]],
    collectCoverage: true
};

module.exports = config;