/**
 * Patches react-native .d.ts files that import Flow EventEmitter.js (breaks tsc with allowJs).
 * Re-run after npm install if typecheck fails on EventEmitter.js.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'node_modules', 'react-native');

const replacements = [
  [
    path.join(root, 'types', 'index.d.ts'),
    "export {\n  EmitterSubscription,\n  EventSubscription,\n} from '../Libraries/vendor/emitter/EventEmitter';",
    "export type {\n  EventSubscription,\n  EventSubscription as EmitterSubscription,\n} from '../types_generated/Libraries/vendor/emitter/EventEmitter';",
  ],
  [
    path.join(root, 'Libraries', 'Components', 'TextInput', 'TextInput.d.ts'),
    "import EventEmitter from '../../vendor/emitter/EventEmitter';",
    "import EventEmitter from '../../../types_generated/Libraries/vendor/emitter/EventEmitter';",
  ],
  [
    path.join(root, 'Libraries', 'Linking', 'Linking.d.ts'),
    "import {EmitterSubscription} from '../vendor/emitter/EventEmitter';",
    "import type {EventSubscription as EmitterSubscription} from '../../types_generated/Libraries/vendor/emitter/EventEmitter';",
  ],
  [
    path.join(root, 'Libraries', 'Interaction', 'InteractionManager.d.ts'),
    "import {EmitterSubscription} from '../vendor/emitter/EventEmitter';",
    "import type {EventSubscription as EmitterSubscription} from '../../types_generated/Libraries/vendor/emitter/EventEmitter';",
  ],
  [
    path.join(
      root,
      'Libraries',
      'Components',
      'AccessibilityInfo',
      'AccessibilityInfo.d.ts'
    ),
    "import {EmitterSubscription} from '../../vendor/emitter/EventEmitter';",
    "import type {EventSubscription as EmitterSubscription} from '../../../types_generated/Libraries/vendor/emitter/EventEmitter';",
  ],
  [
    path.join(root, 'Libraries', 'Types', 'CodegenTypesNamespace.d.ts'),
    "import type {EventSubscription} from 'react-native/Libraries/vendor/emitter/EventEmitter';",
    "import type {EventSubscription} from 'react-native/types_generated/Libraries/vendor/emitter/EventEmitter';",
  ],
  [
    path.join(root, 'types', 'modules', 'Codegen.d.ts'),
    "import type {EventSubscription} from 'react-native/Libraries/vendor/emitter/EventEmitter';",
    "import type {EventSubscription} from 'react-native/types_generated/Libraries/vendor/emitter/EventEmitter';",
  ],
];

let patched = 0;
for (const [file, from, to] of replacements) {
  if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  if (src.includes(from)) {
    fs.writeFileSync(file, src.replace(from, to));
    patched += 1;
  }
}

if (patched > 0) {
  console.log(`patch-react-native-tsc: updated ${patched} file(s)`);
}
