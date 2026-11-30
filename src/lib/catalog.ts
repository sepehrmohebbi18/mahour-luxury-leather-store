export type BranchSeed = {
  name: string;
  city: string;
  address: string;
  phone: string;
  openingHours: string;
  isActive: boolean;
};

export type ProductColor = { name: string; hex: string };

export type SeedProduct = {
  slug: string;
  name: string;
  category: string;
  subcategory: string;
  material: string;
  description: string;
  price: number;
  images: string[];
  tags: string[];
  isNew: boolean;
  isFeatured: boolean;
  colors: ProductColor[];
  sizes: string[];
};

export type BranchAvailability = BranchSeed & { id: number; quantity: number };
export type StoreVariant = {
  id?: number;
  colorName: string;
  colorHex: string;
  size: string;
  stock: number;
  branches: BranchAvailability[];
};
export type StoreProduct = Omit<SeedProduct, "colors" | "sizes"> & {
  id: number;
  colors: ProductColor[];
  sizes: string[];
  variants: StoreVariant[];
};

export const BRANCH_SEEDS: BranchSeed[] = [
  {
    name: "شعبه محمودآباد",
    city: "محمودآباد",
    address: "خیابان ساحلی، مجتمع تجاری ماهور، طبقه همکف",
    phone: "۰۱۱-۴۴۵۵-۱۸۱۸",
    openingHours: "هر روز، ۱۰ تا ۲۲",
    isActive: true,
  },
  {
    name: "شعبه الهیه",
    city: "تهران",
    address: "الهیه، خیابان فرشته، پلاک ۸۲",
    phone: "۰۲۱-۲۲۰۳-۱۴۸۰",
    openingHours: "شنبه تا پنجشنبه، ۱۰ تا ۲۱",
    isActive: true,
  },
  {
    name: "شعبه چهارباغ",
    city: "اصفهان",
    address: "چهارباغ عباسی، مجتمع سیتی‌سنتر، طبقه اول",
    phone: "۰۳۱-۳۲۲۲-۷۵۵۰",
    openingHours: "هر روز، ۱۰ تا ۲۲",
    isActive: true,
  },
];

const leatherColors: ProductColor[] = [
  { name: "مشکی", hex: "#242321" },
  { name: "عسلی", hex: "#A96E45" },
  { name: "کرم", hex: "#D7CBB7" },
];
const shoeColors: ProductColor[] = [
  { name: "مشکی", hex: "#252321" },
  { name: "قهوه‌ای", hex: "#76523A" },
  { name: "شیری", hex: "#E8DCC8" },
];

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    slug: "avin-leather-tote",
    name: "کیف دستی آوین",
    category: "کیف",
    subcategory: "کیف دستی",
    material: "چرم طبیعی گاوی",
    description: "فرمی ماندگار، ساخته‌شده از چرم طبیعی با بافتی لطیف و آستر پنبه‌ای. فضای داخلی جادار، جیب زیپ‌دار و بند قابل تنظیم؛ همراهی روزمره برای سال‌های پیش رو.",
    price: 12900000,
    images: [
      "https://images.pexels.com/photos/26316185/pexels-photo-26316185.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
      "https://images.pexels.com/photos/29359844/pexels-photo-29359844.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
    ],
    tags: ["چرم طبیعی", "پرفروش"], isNew: true, isFeatured: true, colors: leatherColors, sizes: ["تک‌سایز"],
  },
  {
    slug: "hana-leather-heels",
    name: "کفش پاشنه‌دار هانا",
    category: "کفش",
    subcategory: "کفش پاشنه‌دار",
    material: "چرم طبیعی گوسفندی",
    description: "کفشی با خطی ظریف و پاشنه‌ای متعادل که از صبح تا شب همراه شماست. کفی طبی نرم و رویه‌ی چرم دست‌پرداخت‌شده، راحتی را با ظرافت پیوند می‌دهد.",
    price: 10800000,
    images: [
      "https://images.pexels.com/photos/35654976/pexels-photo-35654976.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
      "https://images.pexels.com/photos/8411014/pexels-photo-8411014.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
    ],
    tags: ["جدید", "چرم طبیعی"], isNew: true, isFeatured: true, colors: shoeColors, sizes: ["۳۶", "۳۷", "۳۸", "۳۹", "۴۰"],
  },
  {
    slug: "nova-crossbody",
    name: "کیف دوشی نوا",
    category: "کیف",
    subcategory: "کیف دوشی",
    material: "چرم طبیعی گاوی",
    description: "کیف دوشی سبک با بندی قابل تنظیم و جزئیات مینیمال. ساختار داخلی کاربردی و چرم طبیعی نرم، زیبایی را در ساده‌ترین شکل تعریف می‌کند.",
    price: 8900000,
    images: [
      "https://images.pexels.com/photos/21897127/pexels-photo-21897127.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
      "https://images.pexels.com/photos/7953286/pexels-photo-7953286.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
    ],
    tags: ["انحصاری آنلاین"], isNew: false, isFeatured: true, colors: leatherColors, sizes: ["تک‌سایز"],
  },
  {
    slug: "mira-leather-loafer",
    name: "لوفر چرمی میرا",
    category: "کفش",
    subcategory: "کفش تخت",
    material: "چرم طبیعی گوسفندی",
    description: "لوفری خوش‌فرم برای استایل‌های بی‌تکلف. رویه‌ی تمام چرم، آستر تنفس‌پذیر و زیره‌ی سبک با دوختی که با دقت به دست استادکاران سپرده شده است.",
    price: 9700000,
    images: [
      "https://images.pexels.com/photos/6959829/pexels-photo-6959829.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
      "https://images.pexels.com/photos/15166907/pexels-photo-15166907.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
    ],
    tags: ["چرم طبیعی"], isNew: false, isFeatured: true, colors: shoeColors, sizes: ["۳۶", "۳۷", "۳۸", "۳۹", "۴۰"],
  },
  {
    slug: "ava-leather-boots",
    name: "بوت چرمی آوا",
    category: "کفش",
    subcategory: "بوت و نیم‌بوت",
    material: "چرم طبیعی گاوی",
    description: "بوتی با تناسبی بی‌زمان و چرم مقاوم برای روزهای سرد. زیپ کناری، آستر نرم و زیره‌ی ضدلغزش، انتخابی دلنشین از روزهای پاییز تا پایان زمستان.",
    price: 15900000,
    images: [
      "https://images.pexels.com/photos/30433486/pexels-photo-30433486.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
      "https://images.pexels.com/photos/35654976/pexels-photo-35654976.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
    ],
    tags: ["جدید", "چرم طبیعی"], isNew: true, isFeatured: true, colors: shoeColors, sizes: ["۳۶", "۳۷", "۳۸", "۳۹", "۴۰"],
  },
  {
    slug: "rasta-card-holder",
    name: "جاکارتی چرمی رستا",
    category: "اکسسوری چرم",
    subcategory: "کیف پول",
    material: "چرم طبیعی بزی",
    description: "جاکارتی ظریف با چرم بزی نرم و مقاوم. طراحی کم‌حجم، دوخت دست‌دوز و جایگاه‌های دقیق برای کارت‌های روزمره.",
    price: 4200000,
    images: [
      "https://images.pexels.com/photos/5706269/pexels-photo-5706269.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
      "https://images.pexels.com/photos/9595079/pexels-photo-9595079.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
    ],
    tags: ["هدیه‌ی ماندگار"], isNew: false, isFeatured: false, colors: leatherColors, sizes: ["تک‌سایز"],
  },
  {
    slug: "yara-leather-sandals",
    name: "صندل چرمی یارا",
    category: "کفش",
    subcategory: "صندل",
    material: "چرم طبیعی گوسفندی",
    description: "صندلی سبک برای روزهای روشن؛ بندهای نرم چرمی، کفی راحت و فرم ساده‌ای که با هر قدم طبیعی‌تر می‌شود.",
    price: 7600000,
    images: [
      "https://images.pexels.com/photos/8411014/pexels-photo-8411014.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
      "https://images.pexels.com/photos/6959829/pexels-photo-6959829.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
    ],
    tags: ["چرم طبیعی"], isNew: false, isFeatured: false, colors: shoeColors, sizes: ["۳۶", "۳۷", "۳۸", "۳۹", "۴۰"],
  },
  {
    slug: "nika-shoulder-bag",
    name: "کیف شانه‌ای نیکا",
    category: "کیف",
    subcategory: "کیف شانه‌ای",
    material: "چرم طبیعی گاوی",
    description: "کیفی جمع‌وجور با خطوطی نرم و بند کوتاه شانه‌ای. چرم دانه‌دار طبیعی، قفل فلزی مات و آستر لطیف، جزئیاتی ساده و ماندگار.",
    price: 13500000,
    images: [
      "https://images.pexels.com/photos/21897141/pexels-photo-21897141.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
      "https://images.pexels.com/photos/20086673/pexels-photo-20086673.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1200&w=800",
    ],
    tags: ["انحصاری آنلاین", "چرم طبیعی"], isNew: true, isFeatured: false, colors: leatherColors, sizes: ["تک‌سایز"],
  },
];

function buildFallbackProducts(): StoreProduct[] {
  return SEED_PRODUCTS.map((product, productIndex) => {
    const variants: StoreVariant[] = [];
    product.colors.forEach((color, colorIndex) => {
      product.sizes.forEach((size, sizeIndex) => {
        const branches = BRANCH_SEEDS.map((branch, branchIndex) => {
          let quantity = branchIndex === 0 ? 2 + ((productIndex + colorIndex + sizeIndex) % 3) :
            branchIndex === 1 ? ((productIndex + colorIndex + sizeIndex) % 3 === 0 ? 0 : 1) :
              ((productIndex + colorIndex) % 3 === 1 ? 0 : 1);
          if (productIndex === 0 && colorIndex === 0 && sizeIndex === 0 && branchIndex === 0) quantity = 3;
          return { ...branch, id: branchIndex + 1, quantity };
        });
        variants.push({ colorName: color.name, colorHex: color.hex, size, stock: branches.reduce((sum, branch) => sum + branch.quantity, 0), branches });
      });
    });
    return { ...product, id: productIndex + 1, variants };
  });
}

export const FALLBACK_PRODUCTS = buildFallbackProducts();
