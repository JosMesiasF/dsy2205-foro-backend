
const path = require('node:path');

module.exports = function (config) {
    config.set({
        frameworks: ['jasmine'],

        plugins: [
            require('karma-jasmine'),
            require('karma-chrome-launcher'),
            require('karma-coverage')
        ],

        reporters: ['progress', 'coverage'],

        coverageReporter: {
            dir: path.join(__dirname, 'coverage', 'foro-frontend'),
            subdir: '.',
            reporters: [
                { type: 'html' },
                { type: 'lcovonly', file: 'lcov.info' },
                { type: 'text-summary' }
            ]
        },

        browsers: ['ChromeHeadless'],
        singleRun: true
    });
};
