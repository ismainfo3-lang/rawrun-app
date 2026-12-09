import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from '../src/qaCases/devSimulation.mjs';
register(test,assert);
