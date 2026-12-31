import { Router } from 'express';
import { buildAnalytics } from '../analytics';
import { buildCycleSummary, cyclePrompt } from '../cycle';
import type { DB } from '../db/index';
import { getSettings } from '../settings';
import { addDaysStr, isDayStr, todayStr } from '../util';
import { daySummary } from './foodLog';

// One call that powers the Home dashboard (avoids a fan-out of requests on launch).
// The client sends its local calendar date — the phone's day wins over the server's.
export function dashboardRouter(db: DB): Router {
  const r = Router();
  r.get('/', (req, res) => {
    const s = getSettings(db);
    const today = isDayStr(req.query.date) ? req.query.date : todayStr();
    const tomorrow = addDaysStr(today, 1);
    const a = buildAnalytics(db, s, today);
    const workout = db
      .prepare('SELECT * FROM workouts WHERE scheduled_date IN (?, ?) AND completed_at IS NULL ORDER BY scheduled_date ASC LIMIT 1')
      .get(today, tomorrow);
    const milestone = db.prepare('SELECT * FROM milestones WHERE acknowledged = 0 ORDER BY threshold_lb DESC LIMIT 1').get();
    const cs = s.cycle_tracking ? buildCycleSummary(db, today) : null;
    res.json({
      settings: s,
      today: daySummary(db, today),
      weight: { current_trend: a.weight.current_trend, lbs_per_week: a.weight.lbs_per_week, label: a.weight.label, goal: { ...a.goal, current_trend: a.weight.current_trend } },
      workout: workout ?? null,
      milestone: milestone ?? null,
      cycle: cs
        ? {
            prompt: cyclePrompt(cs, today),
            predicted_start: cs.predicted_start,
            concern_date: cs.concern_date,
            is_late: cs.is_late,
            open_entry: cs.open_entry,
            avg_duration_days: cs.avg_duration_days,
          }
        : null,
    });
  });
  return r;
}
