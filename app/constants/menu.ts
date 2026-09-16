// constants/menu.ts

export type BaseMenuItem = {
  description?: string;
  image?: string;
  imageUrl?: string;
};

export type PricedItem = BaseMenuItem & {
  name: string;
  price: number;
};

export type WeightPricedItem = BaseMenuItem & {
  name: string;
  priceKg: number;
  priceHalfKg: number;
};

export type MenuItem = PricedItem | WeightPricedItem;

export function isWeightPriced(item: MenuItem): item is WeightPricedItem {
  return 'priceKg' in item && 'priceHalfKg' in item;
}

export type MenuCategory =
  | 'Tandoor'
  | 'Beverages'
  | 'Sides'
  | 'Extras'
  | 'Burgers'
  | 'Fries'
  | 'BarBQ'
  | 'SpecialItems'
  | 'Shawarma'
  | 'BBQShawarma';

export function formatCategoryName(category: string): string {
  switch (category) {
    case 'BBQShawarma':
      return 'BBQ Shawarma';
    case 'BarBQ':
      return 'Bar-B-Q';
    case 'SpecialItems':
      return 'Special Items';
    default:
      return category;
  }
}

// Category fallback food images
export const CATEGORY_IMAGES: Record<MenuCategory, string> = {
  Shawarma: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=80',
  BBQShawarma: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
  BarBQ: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=80',
  Burgers: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
  Fries: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
  SpecialItems: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
  Beverages: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
  Tandoor: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80',
  Sides: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
  Extras: 'https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=500&auto=format&fit=crop&q=80',
};

export function getItemImage(item: MenuItem | any, category?: string): string {
  // Prefer imageUrl (from Firestore) over image (from static data)
  if (item.imageUrl) return item.imageUrl;
  if (item.image) return item.image;
  if (category && category in CATEGORY_IMAGES) {
    return CATEGORY_IMAGES[category as MenuCategory];
  }
  return CATEGORY_IMAGES.Shawarma;
}

export const MENU: Record<MenuCategory, MenuItem[]> = {
  Tandoor: [
    {
      name: 'Tandoori Roti',
      price: 20,
      description: 'Whole wheat flatbread baked fresh in a traditional clay tandoor.',
      image: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Naan',
      price: 30,
      description: 'Soft and fluffy leavened white flour bread cooked over open flames.',
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Butter Naan',
      price: 50,
      description: 'Fresh tandoori naan brushed generously with warm melted butter.',
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Garlic Naan',
      price: 60,
      description: 'Aromatic naan infused with minced garlic and butter herbs.',
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Roghni Naan',
      price: 40,
      description: 'Traditional Pakistani flatbread topped with toasted sesame seeds.',
      image: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Sheermal',
      price: 60,
      description: 'Slightly sweet saffron-flavoured traditional royal flatbread.',
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80',
    },
  ],
  Beverages: [
    {
      name: 'Pepsi (330ml)',
      price: 100,
      description: 'Chilled 330ml Pepsi can served ice cold.',
      image: 'https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Pepsi (1.5L)',
      price: 200,
      description: 'Family size 1.5 litre Pepsi bottle.',
      image: 'https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Water Bottle (500ml)',
      price: 60,
      description: 'Pure mineral water 500ml bottle.',
      image: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Fresh Lemonade',
      price: 150,
      description: 'Freshly squeezed lemon juice with crushed ice and sugar syrup.',
      image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Mint Margarita',
      price: 180,
      description: 'Chilled blended crushed ice with fresh mint leaves and black salt.',
      image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Mango Shake',
      price: 220,
      description: 'Creamy thick milkshake made from real sweet mangoes.',
      image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Strawberry Shake',
      price: 220,
      description: 'Delightful pink strawberry shake topped with whipped cream.',
      image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Banana Shake',
      price: 200,
      description: 'Wholesome fresh banana milk shake loaded with energy.',
      image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Lassi (Sweet)',
      price: 160,
      description: 'Traditional thick churned yogurt drink sweetened with sugar.',
      image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Lassi (Salted)',
      price: 140,
      description: 'Savory yogurt lassi blended with roasted cumin and salt.',
      image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&auto=format&fit=crop&q=80',
    },
  ],
  Sides: [
    {
      name: 'Raita',
      price: 80,
      description: 'Chilled whipped yogurt with roasted cumin and fresh mint.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Garlic Sauce',
      price: 60,
      description: 'Signature Lebanese toum garlic cream sauce.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Chutney (Green)',
      price: 50,
      description: 'Spicy mint coriander and green chili sauce.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Coleslaw',
      price: 80,
      description: 'Crisp shredded cabbage and carrots in creamy mayonnaise.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Pickled Salad',
      price: 70,
      description: 'Tangy pickled turnips, cucumber slices, and beets.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Hummus',
      price: 120,
      description: 'Smooth blended chickpea dip with tahini and olive oil.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Tabouli Salad',
      price: 150,
      description: 'Finely chopped fresh parsley, tomatoes, bulgur, and lemon olive oil.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
  ],
  Extras: [
    {
      name: 'Extra Paratha',
      price: 40,
      description: 'Layered flaky paratha flatbread.',
      image: 'https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Extra Naan',
      price: 30,
      description: 'Additional fresh warm tandoori naan.',
      image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Extra Raita (50g)',
      price: 40,
      description: 'Extra cup of mint yogurt dip.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Extra Sauce (30ml)',
      price: 30,
      description: 'Extra serving of signature toum sauce.',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Extra Cheese Slice',
      price: 50,
      description: 'Melted cheddar cheese slice.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Extra Patty',
      price: 120,
      description: 'Juicy beef or crispy chicken patty add-on.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
    },
  ],
  Burgers: [
    {
      name: 'Classic Beef Burger',
      price: 450,
      description: 'Grilled beef patty, cheddar cheese, lettuce, pickles, and house sauce.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Crispy Chicken Burger',
      price: 380,
      description: 'Golden fried chicken breast fillet with mayo and iceberg lettuce.',
      image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Zinger Burger',
      price: 420,
      description: 'Spicy crunchy fried chicken fillet with chili garlic mayo.',
      image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Double Smash Burger',
      price: 650,
      description: 'Two smashed beef patties with double cheddar, caramelized onions.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'BBQ Bacon Burger',
      price: 580,
      description: 'Smoky beef patty, crisp turkey bacon, onion rings & BBQ sauce.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Spicy Jalapeño Burger',
      price: 480,
      description: 'Fiery grilled patty topped with pickled jalapenos & chipotle mayo.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Mushroom Swiss Burger',
      price: 520,
      description: 'Sautéed mushrooms, melted Swiss cheese and garlic aioli.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
    },
  ],
  Fries: [
    {
      name: 'Classic Fries (Regular)',
      price: 180,
      description: 'Crispy salted potato skin-on fries.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Classic Fries (Large)',
      price: 250,
      description: 'Generous portion of golden crispy fries.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Masala Fries (Regular)',
      price: 200,
      description: 'Fries tossed in spicy Pakistani chat masala spice blend.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Masala Fries (Large)',
      price: 280,
      description: 'Large spicy masala fries served hot.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Cheese Fries (Regular)',
      price: 280,
      description: 'Fries smothered in warm melted cheddar cheese sauce.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Cheese Fries (Large)',
      price: 350,
      description: 'Large cheese fries with extra melted cheese dip.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Loaded Fries',
      price: 420,
      description: 'Fries topped with minced beef, cheese sauce, jalapenos & BBQ glaze.',
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
    },
  ],
  BarBQ: [
    {
      name: 'Seekh Kabab',
      priceKg: 1400,
      priceHalfKg: 720,
      description: 'Minced beef skewered & grilled over red-hot coals with herbs.',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Chicken Tikka',
      priceKg: 1600,
      priceHalfKg: 820,
      description: 'Succulent chicken leg/breast marinated in spicy yogurt & grilled.',
      image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Beef Boti',
      priceKg: 1800,
      priceHalfKg: 920,
      description: 'Tender beef cubes marinated in spices and charred to perfection.',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Mutton Chops',
      priceKg: 2200,
      priceHalfKg: 1120,
      description: 'Juicy mutton chops grilled over charcoal with garlic ginger rub.',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Reshmi Kabab',
      priceKg: 1500,
      priceHalfKg: 760,
      description: 'Silky smooth chicken minced kababs with cream and mild spices.',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Gola Kabab',
      priceKg: 1400,
      priceHalfKg: 720,
      description: 'Melt-in-mouth spicy rounded minced beef kababs.',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Malai Boti',
      priceKg: 1700,
      priceHalfKg: 870,
      description: 'Creamy marinated chicken boneless cubes grilled softly.',
      image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Chicken Wings',
      priceKg: 1400,
      priceHalfKg: 720,
      description: 'Charcoal grilled spicy chicken wings served with mint dip.',
      image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=500&auto=format&fit=crop&q=80',
    },
  ],
  SpecialItems: [
    {
      name: 'ShawarBQ Platter (2 pax)',
      price: 1800,
      description: '2 Shawarma rolls, seekh kababs, fries, garlic toum, and 2 soft drinks.',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'BBQ Feast (4 pax)',
      price: 3500,
      description: 'Full BBQ platter: tikka, seekh kababs, malai boti, 4 naans & drinks.',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Mix Grill Platter',
      price: 2200,
      description: 'Grand mix of seekh kabab, tikka, beef boti & chicken wings with naan.',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Shawarma Tower (3 pcs)',
      price: 950,
      description: '3 Signature chicken shawarma rolls stacked with extra garlic sauce.',
      image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Family Deal (4 Shawarmas + 2 Sides)',
      price: 1600,
      description: '4 Shawarma rolls of choice, large fries, raita, and 1.5L Pepsi.',
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Midnight Crunch Box',
      price: 1100,
      description: '2 Zinger burgers, loaded fries, garlic sauce, and 2 Pepsi cans.',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=80',
    },
  ],
  Shawarma: [
    {
      name: 'Chicken Shawarma (Roll)',
      price: 280,
      description: 'Classic grilled chicken, garlic toum sauce, pickles in pita bread.',
      image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Beef Shawarma (Roll)',
      price: 320,
      description: 'Spiced shredded beef shawarma with tahini and sumac onions.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Mix Shawarma (Roll)',
      price: 350,
      description: 'Combination of spiced chicken & juicy beef with garlic sauce.',
      image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Chicken Shawarma (Plate)',
      price: 380,
      description: 'Deconstructed chicken shawarma served with warm pita, fries & toum.',
      image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Beef Shawarma (Plate)',
      price: 420,
      description: 'Beef shawarma plate served with pita, hummus, tabouli & tahini.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Veggie Shawarma (Roll)',
      price: 220,
      description: 'Grilled vegetables, falafel, hummus, and tahini sauce in pita.',
      image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Spicy Chicken Shawarma',
      price: 300,
      description: 'Chicken shawarma with extra red chili sauce and jalapeños.',
      image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Garlic Chicken Shawarma',
      price: 300,
      description: 'Loaded with double portion of extra rich garlic toum sauce.',
      image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=500&auto=format&fit=crop&q=80',
    },
  ],
  BBQShawarma: [
    {
      name: 'Tikka Shawarma (Roll)',
      price: 380,
      description: 'Charcoal grilled chicken tikka wrapped with special BBQ sauce.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Seekh Shawarma (Roll)',
      price: 360,
      description: 'Smoky beef seekh kabab wrapped in warm pita with green chutney.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Boti Shawarma (Roll)',
      price: 400,
      description: 'Tender beef boti pieces wrapped with onions and BBQ toum.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Malai Boti Shawarma (Roll)',
      price: 420,
      description: 'Creamy chicken malai boti wrapped in soft paratha with mayo.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'BBQ Mix Shawarma (Roll)',
      price: 440,
      description: 'Combination of tikka & seekh kabab wrapped with spicy BBQ sauce.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Gola Shawarma (Roll)',
      price: 380,
      description: 'Soft gola kabab stuffed in pita bread with garlic raita.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
    {
      name: 'Tikka Shawarma (Plate)',
      price: 480,
      description: 'Deconstructed BBQ tikka shawarma served with pita and sauces.',
      image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&auto=format&fit=crop&q=80',
    },
  ],
};

export const CATEGORIES: MenuCategory[] = [
  'Tandoor',
  'Beverages',
  'Sides',
  'Extras',
  'Burgers',
  'Fries',
  'BarBQ',
  'SpecialItems',
  'Shawarma',
  'BBQShawarma',
];
