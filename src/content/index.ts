import type { Unit } from './types';
import { takeYourSeat } from './units/u01-take-your-seat';
import { unit as u01_basics } from './units/u01-basics';
import { unit as u02_evaluation } from './units/u02-evaluation';
import { unit as u03_auction } from './units/u03-auction';
import { unit as u04_openings } from './units/u04-openings';
import { unit as u05_responding } from './units/u05-responding';
import { unit as u06_rebids } from './units/u06-rebids';
import { unit as u07_competitive } from './units/u07-competitive';
import { unit as u08_slams } from './units/u08-slams';
import { unit as u09_declarer } from './units/u09-declarer';
import { unit as u10_defense } from './units/u10-defense';
import { unit as u11_scoring } from './units/u11-scoring';
import { unit as u12_laws } from './units/u12-laws';
import { unit as u13_conventions } from './units/u13-conventions';
import { unit as u14_advanced_play } from './units/u14-advanced-play';

export const units: Unit[] = [
  { ...u01_basics, lessons: [takeYourSeat, ...u01_basics.lessons] },
  u02_evaluation,
  u03_auction,
  u04_openings,
  u05_responding,
  u06_rebids,
  u07_competitive,
  u08_slams,
  u09_declarer,
  u10_defense,
  u11_scoring,
  u12_laws,
  u13_conventions,
  u14_advanced_play,
].sort((a, b) => a.number - b.number);
