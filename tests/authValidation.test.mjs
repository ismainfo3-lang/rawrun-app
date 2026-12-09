import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from '../src/qaCases/authValidation.mjs';
register(test,assert);
