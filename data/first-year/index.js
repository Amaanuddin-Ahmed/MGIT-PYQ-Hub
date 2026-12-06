'use strict';

/**
 * Source-of-truth transcription for the six first-year theory subjects.
 *
 * Each paper keeps the printed paper metadata in one place. Questions use a
 * compact, auditable pipe format:
 *
 *   qno|part|marks|chapter|page|question|orGroup|orRole|figure|figureNote
 *
 * Only the first six fields are required. orGroup/orRole preserve the printed
 * OR alternatives (orRole is A for the first pair, B for the alternative pair).
 * figure/figureNote carry a printed-figure dependency that must stay visible.
 *
 * Every question below was transcribed from the linked Drive source page. Do
 * not add a question, mark, unit or paper that is not visible in that source.
 */

module.exports = {
  subjects: {
    PPS: require('./pps.source.js'),
    EC: require('./ec.source.js'),
    EDC: require('./edc.source.js'),
    ENG: require('./eng.source.js'),
    EGCAD: require('./egcad.source.js')
  }
};
