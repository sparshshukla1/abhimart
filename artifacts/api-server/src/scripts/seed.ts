import { connectMongoDB, mongoose } from "../lib/mongodb";
import { Category } from "../models/Category";
import { Product } from "../models/Product";
import { User } from "../models/User";
import { Coupon } from "../models/Coupon";
import { logger } from "../lib/logger";

type CategorySeed = {
  name: string;
  slug: string;
  image: string;
  description: string;
  items: string[];
  brands: string[];
};

const image = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=85`;

const categoriesSeed: CategorySeed[] = [
  { name: "Fruits", slug: "fruits", image: image("photo-1619566636858-adf3ef46400b"), description: "Fresh seasonal fruits", items: ["Royal Gala Apples", "Robusta Bananas", "Alphonso Mangoes", "Kashmiri Pomegranate", "Nagpur Oranges", "Green Kiwi", "Premium Papaya", "Sweet Watermelon", "Fresh Pineapple", "Red Grapes", "Coconut", "Dragon Fruit", "Chikoo", "Fresh Guava", "Strawberries"], brands: ["FarmFresh", "Nature's Basket", "Fresho"] },
  { name: "Vegetables", slug: "vegetables", image: image("photo-1540420773420-3366772f4999"), description: "Farm-fresh vegetables", items: ["Hybrid Tomatoes", "Potato", "Onion", "Green Capsicum", "Carrots", "Cauliflower", "Fresh Spinach", "Green Peas", "French Beans", "Cucumber", "Lady Finger", "Bottle Gourd", "Coriander", "Ginger", "Garlic"], brands: ["FarmFresh", "Daily Harvest", "Fresho"] },
  { name: "Dairy", slug: "dairy", image: image("photo-1628088062854-d1870b4553da"), description: "Milk, cheese, and dairy essentials", items: ["Full Cream Milk", "Toned Milk", "Fresh Curd", "Paneer", "Salted Butter", "Cheddar Cheese", "Fresh Cream", "Greek Yogurt", "Buttermilk", "Mozzarella Cheese", "Coconut Yogurt", "Lassi", "Flavoured Milk", "Milkshake", "Fresh Chaas"], brands: ["Amul", "Mother Dairy", "Milky Mist"] },
  { name: "Milk", slug: "milk", image: image("photo-1550583724-b2692b85b150"), description: "Fresh milk delivered daily", items: ["Full Cream Milk", "Toned Milk", "Double Toned Milk", "A2 Cow Milk", "Organic Cow Milk", "Buffalo Milk", "Almond Milk", "Soy Milk", "Oat Milk", "Lactose Free Milk", "Chocolate Milk", "Strawberry Milk", "Milk Pouch", "Milk Bottle", "Kids Nutrition Milk"], brands: ["Amul", "Mother Dairy", "Nandini"] },
  { name: "Bread", slug: "bread", image: image("photo-1509440159596-0249088772ff"), description: "Freshly baked bread and loaves", items: ["Whole Wheat Bread", "Brown Bread", "Multigrain Bread", "Milk Bread", "White Sandwich Bread", "Garlic Bread", "Fruit Bread", "Rye Bread", "Sourdough Bread", "Burger Buns", "Hot Dog Rolls", "Pav Bread", "Baguette", "Focaccia", "Kulcha"], brands: ["Britannia", "Modern", "Harvest Gold"] },
  { name: "Bakery", slug: "bakery", image: image("photo-1555507036-ab1f4038808a"), description: "Cakes, pastries, and bakery treats", items: ["Chocolate Truffle Cake", "Black Forest Cake", "Red Velvet Pastry", "Butter Croissant", "Blueberry Muffin", "Chocolate Brownie", "Pineapple Cake", "Almond Biscotti", "Cream Roll", "Cinnamon Roll", "Choco Chip Cookies", "Fruit Tart", "Vanilla Cupcake", "Veg Puff", "Paneer Puff"], brands: ["Monginis", "Theobroma", "Bake House"] },
  { name: "Snacks", slug: "snacks", image: image("photo-1621939514649-280e2ee25f60"), description: "Chips, biscuits, and munchies", items: ["Classic Salted Chips", "Masala Potato Chips", "Cheese Nachos", "Salted Peanuts", "Bhujia Sev", "Masala Peanuts", "Cream Biscuits", "Glucose Biscuits", "Chocolate Cookies", "Salted Crackers", "Roasted Makhana", "Aloo Bhujia", "Popcorn", "Trail Mix", "Corn Puffs"], brands: ["Lay's", "Haldiram's", "Parle", "Too Yumm"] },
  { name: "Cold Drinks", slug: "cold-drinks", image: image("photo-1544145945-f90425340c7e"), description: "Refreshing chilled beverages", items: ["Cola Soft Drink", "Lemon Lime Soda", "Orange Drink", "Mango Drink", "Ginger Ale", "Tonic Water", "Club Soda", "Iced Tea", "Energy Drink", "Cold Coffee", "Sparkling Water", "Coconut Water", "Apple Juice", "Orange Juice", "Mixed Fruit Juice"], brands: ["Coca-Cola", "Pepsi", "Paper Boat", "Real"] },
  { name: "Tea & Coffee", slug: "tea-coffee", image: image("photo-1495474472287-4d71bcdd2085"), description: "Tea, coffee, and breakfast beverages", items: ["Premium Assam Tea", "Masala Tea", "Green Tea", "Earl Grey Tea", "Darjeeling Tea", "Instant Coffee", "South Indian Filter Coffee", "Cold Brew Coffee", "Espresso Coffee", "Hazelnut Coffee", "Ginger Tea", "Lemon Tea", "Chamomile Tea", "Cappuccino Premix", "Hot Chocolate"], brands: ["Tata Tea", "Red Label", "Nescafe", "Bru"] },
  { name: "Instant Food", slug: "instant-food", image: image("photo-1612929633738-8fe44f7ec841"), description: "Quick meals for busy days", items: ["Masala Instant Noodles", "Vegetable Oats", "Pasta Masala", "Macaroni", "Ready Poha", "Ready Upma", "Instant Idli Mix", "Dosa Batter", "Tomato Soup", "Sweet Corn Soup", "Ready Dal Tadka", "Frozen Paratha", "Cup Noodles", "Pasta Sauce", "Vermicelli"], brands: ["Maggi", "Wai Wai", "MTR", "Knorr"] },
  { name: "Rice", slug: "rice", image: image("photo-1586201375761-83865001e31c"), description: "Everyday and premium rice", items: ["Sona Masoori Rice", "Basmati Rice", "Brown Rice", "Kolam Rice", "Idli Rice", "Ponni Rice", "Jeera Rice", "Hand-Pounded Rice", "Gobindobhog Rice", "Himalayan Red Rice", "Parboiled Rice", "Daily Steamed Rice", "Organic Basmati", "Mini Mogra Rice", "Black Rice"], brands: ["India Gate", "Daawat", "Fortune", "Natureland"] },
  { name: "Atta", slug: "atta", image: image("photo-1509440159596-0249088772ff"), description: "Flours and baking essentials", items: ["Whole Wheat Atta", "Multigrain Atta", "Sharbati Atta", "Bajra Flour", "Jowar Flour", "Ragi Flour", "Besan", "Maida", "Rice Flour", "Corn Flour", "Sattu", "Rajgira Flour", "Oats Flour", "Thalipeeth Bhajani", "Organic Chakki Atta"], brands: ["Aashirvaad", "Fortune", "Pillsbury", "24 Mantra"] },
  { name: "Oil", slug: "oil", image: image("photo-1474979266404-7eaacbcd87c5"), description: "Cooking oils and ghee", items: ["Sunflower Oil", "Mustard Oil", "Groundnut Oil", "Rice Bran Oil", "Olive Oil", "Coconut Oil", "Sesame Oil", "Wood Pressed Oil", "Canola Oil", "Safflower Oil", "Pure Cow Ghee", "Buffalo Ghee", "Cooking Spray", "Avocado Oil", "Flaxseed Oil"], brands: ["Fortune", "Saffola", "Dhara", "Figaro"] },
  { name: "Masala", slug: "masala", image: image("photo-1596040033229-a9821ebd058d"), description: "Spices and cooking masalas", items: ["Turmeric Powder", "Red Chilli Powder", "Coriander Powder", "Garam Masala", "Chaat Masala", "Kitchen King Masala", "Cumin Seeds", "Black Pepper", "Cinnamon Sticks", "Cardamom", "Cloves", "Mustard Seeds", "Biryani Masala", "Pav Bhaji Masala", "Sambar Masala"], brands: ["MDH", "Everest", "Catch", "Tata Sampann"] },
  { name: "Dry Fruits", slug: "dry-fruits", image: image("photo-1608797178974-15b35a64ede9"), description: "Premium nuts and dried fruits", items: ["California Almonds", "Kashmiri Walnuts", "Afghan Raisins", "Premium Cashews", "Pistachios", "Dried Figs", "Dried Cranberries", "Apricots", "Dates", "Prunes", "Pumpkin Seeds", "Sunflower Seeds", "Chia Seeds", "Flax Seeds", "Mixed Nuts"], brands: ["Farmley", "Happilo", "Nutraj", "Vedaka"] },
  { name: "Personal Care", slug: "personal-care", image: image("photo-1556228578-8c89e6adf883"), description: "Everyday personal care products", items: ["Moisturizing Body Lotion", "Herbal Shampoo", "Anti-Dandruff Shampoo", "Face Wash", "Bath Soap", "Hand Wash", "Toothpaste", "Toothbrush", "Deodorant", "Hair Oil", "Sunscreen Lotion", "Face Cream", "Lip Balm", "Shaving Foam", "Hand Sanitizer"], brands: ["Dove", "Himalaya", "Nivea", "Colgate"] },
  { name: "Baby Care", slug: "baby-care", image: image("photo-1604917019110-56a55b38c3f5"), description: "Gentle care for little ones", items: ["Baby Diapers", "Newborn Diapers", "Baby Wipes", "Baby Shampoo", "Baby Lotion", "Baby Soap", "Baby Powder", "Diaper Rash Cream", "Baby Oil", "Cerelac Wheat", "Baby Cereal", "Training Pants", "Cotton Buds", "Feeding Bottle", "Baby Laundry Wash"], brands: ["Pampers", "Huggies", "Johnson's", "Nestle"] },
  { name: "Cleaning", slug: "cleaning", image: image("photo-1563453392212-326f5e854473"), description: "Home cleaning and laundry", items: ["Liquid Laundry Detergent", "Detergent Powder", "Dishwash Liquid", "Floor Cleaner", "Toilet Cleaner", "Glass Cleaner", "Disinfectant Spray", "Fabric Conditioner", "Kitchen Cleaner", "Bathroom Cleaner", "Toilet Freshener", "Scrub Sponge", "Microfiber Cloth", "Garbage Bags", "Washing Bar"], brands: ["Surf Excel", "Vim", "Harpic", "Lizol"] },
  { name: "Pet Care", slug: "pet-care", image: image("photo-1587300003388-59208cc962cb"), description: "Food and care for pets", items: ["Adult Dog Food", "Puppy Food", "Adult Cat Food", "Kitten Food", "Chicken Dog Treats", "Dental Dog Chews", "Cat Treats", "Clumping Cat Litter", "Pet Shampoo", "Tick and Flea Spray", "Pet Grooming Brush", "Bird Seed Mix", "Fish Food", "Pet Training Pads", "Puppy Milk"], brands: ["Pedigree", "Whiskas", "Drools", "Royal Canin"] },
  { name: "Frozen Food", slug: "frozen-food", image: image("photo-1601050690597-df0568f70950"), description: "Convenient frozen favourites", items: ["Frozen Green Peas", "Frozen Sweet Corn", "French Fries", "Veggie Nuggets", "Chicken Nuggets", "Frozen Samosa", "Frozen Spring Rolls", "Aloo Tikki", "Mixed Vegetables", "Frozen Paratha", "Frozen Momos", "Ice Cream Tub", "Kulfi", "Frozen Berries", "Garlic Bread"], brands: ["McCain", "Safal", "ITC Master Chef", "Amul"] },
];

const sizes = [
  { weight: 250, unit: "g" },
  { weight: 500, unit: "g" },
  { weight: 1, unit: "kg" },
  { weight: 1, unit: "L" },
  { weight: 2, unit: "L" },
];

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

async function ensureAdminAndCoupons(): Promise<void> {
  const adminExists = await User.exists({ email: "admin@abhimart.com" });
  if (!adminExists) {
    await User.create({
      name: "AbhiMart Admin",
      email: "admin@abhimart.com",
      password: "admin123",
      role: "admin",
      isActive: true,
    });
    logger.info("Admin user created: admin@abhimart.com / admin123");
  }

  if (await Coupon.countDocuments() === 0) {
    await Coupon.create([
      { code: "WELCOME10", discountType: "percentage", discountValue: 10, minOrderAmount: 199, maxDiscount: 50, usageLimit: 100, isActive: true },
      { code: "FLAT50", discountType: "fixed", discountValue: 50, minOrderAmount: 499, isActive: true },
      { code: "SAVE20", discountType: "percentage", discountValue: 20, minOrderAmount: 299, maxDiscount: 100, usageLimit: 50, isActive: true },
    ]);
    logger.info("Seeded starter coupons");
  }
}

export async function seedDatabaseIfEmpty(): Promise<boolean> {
  const productCount = await Product.countDocuments();
  await ensureAdminAndCoupons();

  if (productCount > 0) {
    logger.info({ productCount }, "Catalog already populated; skipping automatic seed");
    return false;
  }

  const categoryIds = new Map<string, mongoose.Types.ObjectId>();
  for (const categorySeed of categoriesSeed) {
    const category = await Category.findOneAndUpdate(
      { slug: categorySeed.slug },
      {
        $set: {
          name: categorySeed.name,
          description: categorySeed.description,
          image: categorySeed.image,
          isActive: true,
        },
        $setOnInsert: { slug: categorySeed.slug },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    categoryIds.set(categorySeed.slug, category._id);
  }

  const products = categoriesSeed.flatMap((categorySeed, categoryIndex) =>
    categorySeed.items.map((itemName, itemIndex) => {
      const globalIndex = categoryIndex * 15 + itemIndex;
      const size = sizes[globalIndex % sizes.length];
      const price = 35 + ((globalIndex * 37) % 465);
      const hasDiscount = globalIndex % 3 !== 1;
      const productImage = categorySeed.image;
      return {
        name: `${itemName} ${size.weight}${size.unit}`,
        slug: slugify(`${itemName}-${size.weight}-${size.unit}-${globalIndex}`),
        description: `${itemName} selected for freshness and quality. Packed carefully for fast everyday grocery delivery.`,
        category: categorySeed.name,
        categoryId: categoryIds.get(categorySeed.slug),
        brand: categorySeed.brands[globalIndex % categorySeed.brands.length],
        price,
        discountPrice: hasDiscount ? Math.max(20, Math.round(price * 0.88)) : undefined,
        stock: 80 + ((globalIndex * 29) % 420),
        weight: size.weight,
        unit: size.unit,
        images: [productImage],
        image: productImage,
        galleryImages: [productImage],
        rating: Number((4 + ((globalIndex * 7) % 10) / 10).toFixed(1)),
        reviewCount: 18 + ((globalIndex * 31) % 480),
        deliveryTime: globalIndex % 4 === 0 ? "5-10 min" : globalIndex % 3 === 0 ? "10-15 min" : "15-20 min",
        isFeatured: globalIndex < 20,
        isBestSeller: globalIndex < 30,
        isNewArrival: globalIndex < 25,
        isFlashSale: globalIndex < 15,
        isActive: true,
        soldCount: globalIndex < 30 ? 900 - globalIndex * 17 : 30 + ((globalIndex * 13) % 350),
      };
    }),
  );

  await Product.insertMany(products, { ordered: true });
  logger.info({
    categories: categoriesSeed.length,
    products: products.length,
    featured: products.filter((product) => product.isFeatured).length,
    bestSellers: products.filter((product) => product.isBestSeller).length,
    newArrivals: products.filter((product) => product.isNewArrival).length,
    flashSale: products.filter((product) => product.isFlashSale).length,
  }, "Automatic catalog seed complete");
  return true;
}

async function runSeed(): Promise<void> {
  await connectMongoDB();
  await seedDatabaseIfEmpty();
  await mongoose.disconnect();
}

if (process.argv[1]?.endsWith("seed.ts") || process.argv[1]?.endsWith("seed.mjs")) {
  runSeed().catch((err) => {
    logger.error({ err }, "Seed failed");
    process.exitCode = 1;
  });
}