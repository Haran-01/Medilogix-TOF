const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const renderer = fs.readFileSync(path.join(__dirname, '..', 'src', 'renderer.js'), 'utf8');
const helperStart = renderer.indexOf('function canonicalGender');
const helperEnd = renderer.indexOf('\nfunction updateRecordingSearchCounts', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'recording search helpers must exist');
const searchContext = {};
vm.runInNewContext(`${renderer.slice(helperStart, helperEnd)}\nthis.matchesPatientSearch = matchesPatientSearch;`, searchContext);
const mobile = fs.readFileSync(path.join(__dirname, '..', 'mobile-viewer', 'app.js'), 'utf8');
const mobileStart = mobile.indexOf('  function dateKey');
const mobileEnd = mobile.indexOf('\n  function folderMap', mobileStart);
assert.ok(mobileStart >= 0 && mobileEnd > mobileStart, 'mobile recording search helpers must exist');
const mobileContext = {};
vm.runInNewContext(`${mobile.slice(mobileStart, mobileEnd)}\nthis.matchesSearch = matchesSearch;`, mobileContext);

test('desktop recording search matches patient name, age, and hospital text', () => {
  const patient = { patientName: 'Jane Doe', patientAge: 45, patientGender: 'Female', hospitalName: 'North Clinic' };

  assert.equal(searchContext.matchesPatientSearch(patient, 'jane'), true);
  assert.equal(searchContext.matchesPatientSearch(patient, '45'), true);
  assert.equal(searchContext.matchesPatientSearch(patient, 'north'), true);
  assert.equal(searchContext.matchesPatientSearch(patient, 'clinic'), true);
  assert.equal(searchContext.matchesPatientSearch(patient, 'missing'), false);
});

test('gender searches match the selected gender without substring collisions', () => {
  const female = { patientName: 'F Patient', patientGender: 'Female', hospitalName: 'F Hospital' };
  const male = { patientName: 'M Patient', patientGender: 'Male', hospitalName: 'F Hospital' };

  assert.equal(searchContext.matchesPatientSearch(female, 'F'), true);
  assert.equal(searchContext.matchesPatientSearch(male, 'F'), false);
  assert.equal(searchContext.matchesPatientSearch(male, 'male'), true);
  assert.equal(searchContext.matchesPatientSearch(female, 'male'), false);
});

test('mobile recording search includes hospital and applies gender searches exactly', () => {
  const female = { recording_date: '2026-11-02', patient_name: 'F Patient', patient_age: 45, patient_gender: 'Female', hospital_name: 'North Clinic' };
  const male = { patient_name: 'M Patient', patient_age: 52, patient_gender: 'Male', hospital_name: 'F Hospital' };

  assert.equal(mobileContext.matchesSearch(female, '2026-11'), true);
  assert.equal(mobileContext.matchesSearch(female, 'patient'), true);
  assert.equal(mobileContext.matchesSearch(female, 'north'), true);
  assert.equal(mobileContext.matchesSearch(female, '45'), true);
  assert.equal(mobileContext.matchesSearch(male, 'f'), false);
  assert.equal(mobileContext.matchesSearch(male, 'female'), false);
  assert.equal(mobileContext.matchesSearch(female, 'f'), true);
});
