const fs = require('node:fs');
const path = require('node:path');
const files = {
  "Tienda del campus": "src/app/tienda.spec.ts",
  "Contrato HTTP y estado de presentación": "src/app/core.spec.ts",
  "Sesión y seguridad": "src/app/sesion.spec.ts",
  "Acceso y perfil": "src/app/cuenta.spec.ts",
  "Listado y editor": "src/app/foro.spec.ts",
  "Conversaciones": "src/app/tema.spec.ts",
  "Administración": "src/app/admin.spec.ts",
  "Rutas y navegación": "src/app/rutas.spec.ts"
};
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'}[char]));
function SonarReporter(config) {
 let results = [];
 this.onRunStart = () => {results = [];};
 this.onSpecComplete = (_browser, result) => {results.push(result);};
 this.onRunComplete = () => {
  const grouped = new Map();
  for (const result of results) {
   const file = files[result.suite[0]];
   if (!file) throw new Error('Suite sin ruta para SonarQube: ' + result.suite[0]);
   if (!grouped.has(file)) grouped.set(file, []);
   grouped.get(file).push(result);
  }
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<testExecutions version="1">'];
  for (const [file, cases] of grouped) {
   xml.push('<file path="' + escape(file) + '">');
   for (const result of cases) {
    xml.push('<testCase name="' + escape(result.description) + '" duration="' + Math.max(0, Math.round(result.time || 0)) + '">');
    if (result.skipped) xml.push('<skipped message="Prueba omitida"/>');
    else if (!result.success) xml.push('<failure message="Prueba fallida">' + escape((result.log || []).join('\n')) + '</failure>');
    xml.push('</testCase>');
   }
   xml.push('</file>');
  }
  xml.push('</testExecutions>');
  const dir = path.resolve(__dirname, '../reports'); fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'sonar-test-execution.xml'), xml.join('\n'));
 };
}
SonarReporter.$inject = ['config'];
module.exports = {'reporter:sonar-tests': ['type', SonarReporter]};
