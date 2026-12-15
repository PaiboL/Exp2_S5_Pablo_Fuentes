const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
process.chdir(root);
const token = process.env.SONAR_TOKEN;
const host = (process.env.SONAR_HOST_URL || 'http://localhost:9000').replace(/\/$/, '');
if (!token) {console.error('Define SONAR_TOKEN con un token de tu SonarQube local. No lo guardes en Git.'); process.exit(1);}
function run(args) {
 const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {stdio: 'inherit', shell: process.platform === 'win32'});
 if (result.error) throw result.error;
 if (result.status !== 0) throw new Error('Falló npm ' + args.join(' '));
}
async function api(route) {
 const response = await fetch(host + route, {headers: {Authorization: 'Bearer ' + token}, signal: AbortSignal.timeout(15000)});
 if (!response.ok) throw new Error('SonarQube respondió HTTP ' + response.status + ' en ' + route.split('?')[0]);
 return response.json();
}
(async () => {
 run(['run', 'test:coverage']);
 fs.rmSync('.scannerwork/report-task.txt', {force:true});
 run(['run', 'sonar', '--', ...process.argv.slice(2)]);
 const taskFile = fs.readFileSync('.scannerwork/report-task.txt', 'utf8');
 const taskId = /^ceTaskId=(.+)$/m.exec(taskFile)?.[1];
 if (!taskId) throw new Error('No se encontró ceTaskId del análisis recién enviado.');
 let task;
 for (let attempt = 0; attempt < 120; attempt++) {
  task = (await api('/api/ce/task?id=' + encodeURIComponent(taskId.trim()))).task;
  if (task.status === 'SUCCESS') break;
  if (['FAILED', 'CANCELED'].includes(task.status)) throw new Error('SonarQube no completó el análisis: ' + task.status);
  await new Promise(resolve => setTimeout(resolve, 2000));
 }
 if (task.status !== 'SUCCESS') throw new Error('El análisis no terminó dentro de 240 segundos.');
 const project = 'foro-nexo-pablo-fuentes-eft-s9';
 const keys = 'coverage,line_coverage,branch_coverage,lines_to_cover,uncovered_lines,conditions_to_cover,uncovered_conditions,tests,test_failures,test_errors,skipped_tests';
 const metrics = await api('/api/measures/component?component=' + project + '&metricKeys=' + keys);
 const gate = await api('/api/qualitygates/project_status?analysisId=' + task.analysisId);
 const values = Object.fromEntries(metrics.component.measures.map(m => [m.metric, Number(m.value)]));
 const xml = fs.readFileSync('reports/sonar-test-execution.xml','utf8');
 const count = (xml.match(/<testCase /g) || []).length;
 const passed = values.coverage >= 80 && values.tests === count && count > 0 && values.skipped_tests === 0 && values.test_failures === 0 && values.test_errors === 0;
 const report = {fecha: new Date().toISOString(), proyecto: project, taskId: task.id, analysisId: task.analysisId,
  servidor: host, coberturaMinima: 80, cumpleCoberturaYPruebas: passed, metrics, qualityGate: gate};
 const dir = path.resolve(root, '../evidencias/sonarqube'); fs.mkdirSync(dir, {recursive: true});
 fs.writeFileSync(path.join(dir, 'resultado.json'), JSON.stringify(report, null, 2));
 console.log('Cobertura global SonarQube: ' + values.coverage + ' %. Pruebas importadas: ' + values.tests);
 console.log('Quality Gate: ' + gate.projectStatus.status + ' (se conserva el resultado íntegro).');
 if (!passed) throw new Error('No se alcanzó 80 % o hay errores en las pruebas importadas.');
})().catch(error => {console.error(error.message); process.exitCode = 1;});
