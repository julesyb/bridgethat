/** Every French lesson and glossary sentence, keyed by the English. Loaded only when French is chosen. */
import u01a from './u01-take-your-seat.json';
import u01b from './u01-basics.json';
import u02 from './u02-evaluation.json';
import u03 from './u03-auction.json';
import u04 from './u04-openings.json';
import u05 from './u05-responding.json';
import u06 from './u06-rebids.json';
import u07 from './u07-competitive.json';
import u08 from './u08-slams.json';
import u09 from './u09-declarer.json';
import u10 from './u10-defense.json';
import u11 from './u11-scoring.json';
import u12 from './u12-laws.json';
import u13 from './u13-conventions.json';
import u14 from './u14-advanced-play.json';
import glossary from './glossary.json';

const fr: Record<string, string> = Object.assign({}, u01a, u01b, u02, u03, u04, u05, u06, u07, u08, u09, u10, u11, u12, u13, u14, glossary);
export default fr;
