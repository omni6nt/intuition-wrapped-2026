// Provisional absolute thresholds, versioned independently from production data.
export const version = '2026-pilot-1';

const metric = (group, key, minimum) => inputs => {
  const input = inputs[group];
  const value = input?.metrics?.[key];
  if (typeof value !== 'number') return null;
  return value >= minimum ? true : input.coverage === 'complete' ? false : null;
};
const language = (key, minimum) => inputs => metric('social', key, minimum)({
  social: { ...inputs.social, metrics: inputs.social?.metrics?.language },
});
function all(inputs, ...rules) {
  const results = rules.map(rule => rule(inputs));
  return results.includes(false) ? false : results.includes(null) ? null : true;
}

const archetypes = {
  Architect: metric('graph', 'triples', 3),
  Signal: metric('social', 'tags', 5),
  Oracle: metric('graph', 'claims', 5),
  Believer: metric('bond', 'participationDays', 30),
  Connector: metric('social', 'connections', 5),
  Sentinel: metric('social', 'streak', 7),
  Catalyst: metric('graph', 'supportedCreations', 3),
  Explorer: metric('graph', 'entities', 10),
  Pioneer: metric('graph', 'firstQuarterActiveDays', 1),
  Chronicler: metric('social', 'activeMonths', 6),
};

const achievements = {
  'Certified gTRUST Merchant': language('gtrust', 10),
  'Third Eye Activated': language('eye', 10),
  '3,3 Enjoyer': language('threeThree', 5),
  'Never Missed a Beat': metric('social', 'streak', 7),
  'Knowledge Farmer': metric('graph', 'entities', 10),
  'Triple Threat': metric('graph', 'triples', 3),
  'Diamond Conviction': metric('bond', 'participationDays', 90),
  'Silent Believer': inputs => {
    const social = inputs.social;
    const zero = social?.metrics?.posts > 0 ? false : social?.coverage === 'complete' && social.metrics?.posts === 0 ? true : null;
    return all(inputs, () => zero, metric('bond', 'participationDays', 30));
  },
  'The Loudspeaker': metric('social', 'tags', 10),
  Multidimensional: inputs => all(inputs, metric('social', 'posts', 3), metric('graph', 'entities', 3), metric('bond', 'participationDays', 1)),
};

export function identities(inputs, primaryPreference) {
  const evaluate = rules => Object.fromEntries(Object.entries(rules).map(([name, rule]) => {
    const result = rule(inputs);
    return [name, result === true ? 'unlocked' : result === false ? 'locked' : 'unknown'];
  }));
  const states = evaluate(archetypes);
  const unlocked = Object.keys(states).filter(name => states[name] === 'unlocked');
  return { version, states, unlocked, primary: unlocked.includes(primaryPreference) ? primaryPreference : null, achievements: evaluate(achievements) };
}
