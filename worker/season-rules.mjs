export const seasonDuration = 14 * 86400000;
export const maximumSeasonReward = 2000000;

const medalTiers = [
  [1, 'Золото'], [2, 'Серебро'], [3, 'Бронза'],
  [10, 'Топ-10'], [20, 'Топ-20'], [50, 'Топ-50']
];

function rewards(amounts) {
  return medalTiers.map(([upper, medal], index) => [upper, medal, amounts[index]]);
}

export const rankingRules = {
  balance: {label: 'Баланс', rewards: rewards([1000000, 750000, 500000, 300000, 200000, 150000])},
  garage: {label: 'Стоимость гаража', rewards: rewards([650000, 500000, 350000, 200000, 140000, 100000])},
  season: {label: 'Сделки за сезон', rewards: rewards([350000, 250000, 150000, 100000, 70000, 50000])}
};
