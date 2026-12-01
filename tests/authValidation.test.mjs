import test from 'node:test';
import assert from 'node:assert/strict';
import {validEmail,normalizeUsername,validateProfile,validateCredentials} from '../src/authValidation.mjs';
test('validates email and registration password',()=>{assert.ok(validEmail(' runner@example.com '));assert.ok(!validEmail('runner'));assert.equal(validateCredentials('runner@example.com','a-long-password',true,true),null);assert.ok(validateCredentials('runner@example.com','short',true,true));});
test('adult declaration is required for registration and profile, not login',()=>{assert.ok(validateCredentials('a@b.es','long-password',true,false));assert.equal(validateCredentials('a@b.es','long-password',false,false),null);assert.ok(validateProfile('Runner','runner_1',false));});
test('profile validation matches DB constraints and normalizes username',()=>{assert.equal(normalizeUsername(' Runner_1 '),'runner_1');assert.equal(validateProfile('Runner','Runner_1',true),null);assert.ok(validateProfile(' ','runner_1',true));assert.ok(validateProfile('Runner','ab',true));assert.ok(validateProfile('Runner','invalid name',true));});
