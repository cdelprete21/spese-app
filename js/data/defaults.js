// Categorie create al primo avvio. Gli importi sono sempre in centesimi.
export const newCategory = (order, name, color, icon, kind = 'expense') => ({
  name,
  kind,
  color,
  icon,
  note: '',
  limit: null,
  fixed: { enabled: false, amount: 0, day: 1 },
  order,
  archived: false,
});

export const DEFAULT_CATEGORIES = [
  newCategory(1, 'Mutuo', '#5856d6', 'home'),
  newCategory(2, 'Cibo', '#ff9500', 'tools-kitchen-2'),
  newCategory(3, 'Noleggio', '#00a3a3', 'car'),
  newCategory(4, 'Wi-Fi', '#007aff', 'wifi'),
  newCategory(5, 'Ricarica telefonica', '#34c759', 'device-mobile'),
  newCategory(6, 'Extra', '#ff2d55', 'sparkles'),
  newCategory(7, 'Extra+', '#af52de', 'star'),
  newCategory(8, 'Entrate', '#248a3d', 'cash', 'income'),
];
