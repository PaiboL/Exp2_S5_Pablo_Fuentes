const path = require('node:path');
module.exports = config => config.set({
 frameworks: ['jasmine'],
 plugins: [require('karma-jasmine'), require('karma-chrome-launcher'), require('karma-coverage'), require('./scripts/karma-sonar-reporter.cjs')],
 reporters: ['progress', 'coverage', 'sonar-tests'],
 browsers: ['ChromeHeadless'],
 customLaunchers: {ChromeHeadlessNoSandbox: {base: 'ChromeHeadless', flags: ['--no-sandbox','--disable-dev-shm-usage']}},
 client: {jasmine: {random: true, seed: process.env.JASMINE_SEED || '812'}},
 coverageReporter: {
  dir: path.join(__dirname, 'coverage/foro'), subdir: '.', includeAllSources: true,
  reporters: [{type: 'html'}, {type: 'lcovonly'}, {type: 'json-summary'}, {type: 'text-summary'}],
  check: {global: {statements: 80, branches: 80, functions: 80, lines: 80}}
 },
 singleRun: true
});
