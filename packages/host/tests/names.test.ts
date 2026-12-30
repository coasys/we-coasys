/**
 * The names a view can call. Views lie in spaces, and a program that opens one has to answer every name it was written
 * with: so this list may grow, and nothing leaves it. A new function of WE fails this test once, to be added here.
 */
import { describe, expect, it } from 'vitest';

import { catalogFunctions } from '../src/functions.js';

const NAMES = [
  ...['arrangedBoard', 'calendarBoundaries', 'calendarExamples', 'calendarFile', 'calendarGloss', 'calendarLabel'],
  ...['calendarMonth', 'calendarMonths', 'calendarPlace', 'calendarProblems', 'calendarSpan', 'calendarWeek', 'can'],
  ...['canAt', 'dayOf', 'entryFor', 'inArea', 'involvement', 'involvementMenu', 'monthLabel', 'placeEntry'],
  ...['placedValues', 'reactors', 'recordForm', 'recordFormArgs', 'recordFormChanged', 'requirementLabel'],
  ...['signalTally', 'signalTypesByUse', 't', 'today', 'why', 'workflowDefinition', 'workflowDraftApply'],
  ...['workflowDraftOpen', 'workflowDraftView', 'workflowLanes', 'yearLabel'],
];

describe('the functions a view can call', () => {
  it('are all there', () => {
    expect(Object.keys(catalogFunctions).sort()).toEqual(NAMES);
    for (const name of NAMES) expect(typeof catalogFunctions[name], name).toBe('function');
  });
});
