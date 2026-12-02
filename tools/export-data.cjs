// Read the same data scripts, in the same order, as the site. JSON avoids
// regex-based extraction silently dropping double-quoted test expressions.
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const context = vm.createContext({});
for (const [, file] of fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/src="(js\/[^"?]+)/g)) {
  if (/\/(data-|course-|cheat-)/.test(file)) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
}
process.stdout.write(vm.runInContext('JSON.stringify({course:COURSE,topics:CHEATSHEET_ALL,exercises:EXERCISES,errors:ERRORS})', context));
