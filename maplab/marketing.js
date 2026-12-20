const goals = {
  all: ['Market overview', () => true, 'Compare the leading categories before selecting a campaign.'],
  web: ['Website research', r => !r.site, 'Check each business profile for a website before pitching web services.'],
  reputation: ['Reputation support', r => r.rating !== null && r.rating < 4 && r.reviews >= 10, 'Read recent reviews for recurring complaints before proposing support.'],
  visibility: ['Local visibility', r => r.reviews !== null && r.reviews < 20, 'Check listing completeness and recent activity. Few reviews alone do not imply low sales.'],
  partner: ['Partnerships', r => r.rating >= 4.5 && r.reviews >= 50, 'Review audience fit and recent activity before suggesting a partnership.']
};

function segment(rows, goal, category, contact) {
  return rows.filter(r => (!category || r.category === category) &&
    (!contact || r.phone || r.site) && goals[goal][1](r))
    .sort((a,b) => (b.reviews ?? -1) - (a.reviews ?? -1));
}
