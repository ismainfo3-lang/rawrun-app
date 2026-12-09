import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from '../src/qaCases/rawStudio.mjs';
register(test,assert);
