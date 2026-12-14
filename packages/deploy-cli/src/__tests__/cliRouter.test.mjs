import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createFailedResponse,
  createSuccessfulResponse,
  dispatchCliCommand,
  injectDependencies,
  parseCliFlags,
} from '../../dist/index.js';

test('parseCliFlags parses value flags and boolean switches cleanly', () => {
  const flags = parseCliFlags([
    '--mode',
    'preview',
    '--pr',
    '142',
    '--dry-run',
    '--bucket',
    'my-bucket',
  ]);
  assert.deepEqual(flags, {
    mode: 'preview',
    pr: '142',
    'dry-run': true,
    bucket: 'my-bucket',
  });
});

test('injectDependencies throws TypeError when dependency factory is missing', () => {
  assert.throws(
    () => injectDependencies(null),
    new TypeError('injectDependencies: getDependencies must be a function'),
  );
});

test('response envelope helpers return uniform RFC-001 structure', () => {
  const ok = createSuccessfulResponse('Done', { id: 1 }, 201);
  assert.equal(ok.statusCode, 201);
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.body, {
    code: 201,
    type: 'OK',
    message: 'Done',
    data: { id: 1 },
  });

  const fail = createFailedResponse('Invalid Request', 'Missing flag', 400);
  assert.equal(fail.statusCode, 400);
  assert.equal(fail.ok, false);
  assert.deepEqual(fail.body, {
    code: 400,
    type: 'Invalid Request',
    message: 'Missing flag',
  });
});

test('dispatchCliCommand routes plan via injected services and validates missing flags', async () => {
  const bad = await dispatchCliCommand(['plan', '--mode', 'preview']);
  assert.equal(bad.ok, false);
  assert.equal(bad.statusCode, 400);

  let calledWith = null;
  const sut = await dispatchCliCommand(
    [
      'plan',
      '--mode',
      'preview',
      '--dist',
      'dist',
      '--bucket',
      'unit-bucket',
      '--pr',
      '77',
    ],
    {
      serviceOverrides: {
        buildDeployPlan(opts) {
          calledWith = opts;
          return {
            mode: opts.mode,
            invalidationPaths: ['/previews/pr-77/index.html'],
            steps: [],
          };
        },
      },
    },
  );

  assert.equal(sut.ok, true);
  assert.equal(sut.statusCode, 200);
  assert.equal(calledWith.prNumber, 77);
  assert.equal(calledWith.bucketName, 'unit-bucket');
});

test('dispatchCliCommand returns 404 envelope for unknown commands', async () => {
  const res = await dispatchCliCommand(['nonexistent-cmd']);
  assert.equal(res.ok, false);
  assert.equal(res.statusCode, 404);
  assert.equal(res.body.type, 'Unknown Command');
});
