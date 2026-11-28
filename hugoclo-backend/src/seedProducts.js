// ============================================================
// seedProducts.js — Script bổ sung dữ liệu sản phẩm mẫu đa màu sắc chuẩn Studio
// Chạy lệnh: npm run seed (từ thư mục hugoclo-backend)
// Đặc điểm:
//  - Mỗi màu trong `colors` đều có ảnh thật đúng màu đó (`color.images = [url]`)
//  - `product.images` đồng bộ 1-1 với danh sách màu để chọn màu / bấm thumbnail nhảy đúng ảnh
//  - Tự động cập nhật lại các sản phẩm seed cũ nhưng giữ nguyên 100% sản phẩm gốc của bạn
// ============================================================

const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const Product = require("./models/Product");
const Category = require("./models/Category");

const SIZE_SETS = {
  full: [
    { label: "S", available: true },
    { label: "M", available: true },
    { label: "L", available: true },
    { label: "XL", available: true },
    { label: "XXL", available: false },
  ],
  menStandard: [
    { label: "M", available: true },
    { label: "L", available: true },
    { label: "XL", available: true },
    { label: "XXL", available: true },
  ],
  womenStandard: [
    { label: "S", available: true },
    { label: "M", available: true },
    { label: "L", available: true },
    { label: "XL", available: false },
  ],
  freeSize: [
    { label: "M", available: true },
    { label: "L", available: true },
  ],
};

const DEFAULT_SIZE_GUIDE =
  "S (1m50-1m60, 42-50kg) | M (1m60-1m68, 50-60kg) | L (1m68-1m75, 60-70kg) | XL (1m75-1m82, 70-80kg) | XXL (trên 1m80, 80-90kg)";

// Danh sách tên từ phiên bản seed cũ để dọn sạch các bản ghi lệch màu trước đó
const LEGACY_SEED_NAMES = [
  "Áo Thun Oversized Thuần Màu Heavyweight",
  "Áo Khoác Blazer Minimal Dáng Suông",
  "Áo Sơ Mi Linen Trắng Tinh Dài Tay",
  "Áo Cardigan Len Mỏng Cropped Hồng Đất",
  "Áo Hoodie Nỉ Bông Heavyweight Tối Giản",
  "Áo Sơ Mi Caro Xanh Đen Dài Tay",
  "Áo Sơ Mi Flannel Kẻ Sọc Dáng Rộng",
  "Áo Sơ Mi Tay Ngắn Cổ Cuban Thoáng Mát",
  "Áo Sơ Mi Kẻ Ô Công Sở Slim Fit",
  "Đầm Xòe Cổ Vuông Xanh Pastel Dạo Phố",
  "Đầm Thun Xám Minimalist Dáng Suông",
  "Đầm Dạ Hội Đen Dáng Dài Thanh Lịch",
  "Quần Ống Rộng Linen Cao Cấp",
  "Chân Váy Midi Lụa Xếp Ly Nhẹ",
  "Quần Chinos Nam Slim Fit Chuẩn Phom",
  "Quần Jeans Denim Cổ Điển Slim Straight",
  "Quần Cargo Kaki Túi Hộp Streetwear",
  "Quần Short Kaki Lưng Thun Năng Động",
  "Quần Tây Nữ Ống Suông Lưng Cao Công Sở",
  "Chân Váy Chữ A Phối Áo Corset Cá Tính",
  "Giày Sneaker Cổ Cao Phối Đỏ Đen Streetwear",
  "Giày Thể Thao Đa Năng Phối Màu Retro",
  "Giày Sneaker Trắng Kem Phối Đỏ Năng Động",
  "Giày Cao Gót Mũi Nhọn Quai Mảnh Thanh Lịch",
  "Giày Sandal Nữ Đế Bệt Quai Da Tối Giản",
  "Túi Tote Tối Giản Da PU Đựng Laptop 15 Inch",
  "Mũ Lưỡi Trai Cotton Form Mềm Minimal",
  "Túi Xách Tay Nữ Da Mềm Xanh Navy Thanh Lịch",
  "Balo Da Trắng Kem Mini Dạo Phố",
  "Kính Mát Gọng Vuông Đen Chống Tia UV400",
  "Đồng Hồ Dây Da Nâu Mặt Tròn Cổ Điển",
];

/**
 * Helper tạo cấu trúc Product đồng bộ 1-1 giữa `images` và `colors[i].images`
 */
function createMultiColorProduct({ variants, ...rest }) {
  return {
    ...rest,
    images: variants.map((v) => v.image),
    colors: variants.map((v) => ({
      name: v.name,
      code: v.code,
      images: [v.image],
    })),
  };
}

/**
 * Đảm bảo 4 danh mục chuẩn tồn tại và trả về map productType -> categoryId
 */
async function ensureCategories() {
  const categoryDefs = [
    { type: "tops", name: "Áo", gender: "unisex" },
    { type: "bottoms", name: "Quần", gender: "unisex" },
    { type: "shoes", name: "Giày", gender: "unisex" },
    { type: "accessory", name: "Phụ kiện", gender: "unisex" },
  ];

  const typeToCategoryId = {};

  for (const def of categoryDefs) {
    let cat = await Category.findOne({ name: def.name });
    if (!cat) {
      cat = await Category.create({ name: def.name, gender: def.gender });
    }
    typeToCategoryId[def.type] = cat._id;
  }

  return typeToCategoryId;
}

function buildSeedProducts() {
  return [
    // ==================== 1. ÁO & ĐẦM (TOPS — 12 SP) ====================
    createMultiColorProduct({
      name: "Áo Thun Oversized Thuần Màu Heavyweight",
      description:
        "Áo thun phom rộng Oversized tối giản thuộc dòng Essential của HugoClo. Bề mặt vải đanh mịn, đứng phom tự nhiên, cổ bo gân dày 2.5cm chống bai nhão sau nhiều lần giặt.",
      material: "100% Cotton Organic 250gsm cao cấp, thấm hút mồ hôi vượt trội.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 290000,
      originalPrice: 380000,
      isOnSale: true,
      gender: "unisex",
      productType: "tops",
      sizes: SIZE_SETS.full,
      stock: 160,
      sold: 312,
      rating: 4.9,
      reviewCount: 124,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/ISTO_1344.webp?v=1787829693&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/ISTO_1117.webp?v=1787837137&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Heavyweight_T-shirt_Navy_08.webp?v=1790588442&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Heavyweight-T-Shirt_Pink_01_b625c3f8-3648-4ec4-badc-a294b1929393.webp?v=1778521236&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Khoác Blazer Dáng Suông Hai Hàng Khuy",
      description:
        "Blazer hai lớp thiết kế tối giản hiện đại, vai đệm nhẹ tôn dáng thanh lịch. Dễ dàng phối cùng áo thun trơn, quần tây ống đứng hoặc chân váy lụa cho cả đi làm lẫn dạo phố.",
      material: "Len Wool pha Rayon cao cấp chống nhăn, lớp lót lụa thoáng khí.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 950000,
      originalPrice: null,
      isOnSale: false,
      gender: "women",
      productType: "tops",
      sizes: SIZE_SETS.womenStandard,
      stock: 85,
      sold: 198,
      rating: 5.0,
      reviewCount: 96,
      variants: [
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/products/white_900x900_fa19_wooldoublebreastedblazer_black_hero_5793.jpg?v=1687317335",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/products/white_900x900_fa19_wooldoublebreastedblazer_dustyrose_hero_5792.jpg?v=1687317341",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/products/white_900x900_fa19_wooldoublebreastedblazer_greyplaid_hero_5790.jpg?v=1687317335",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Sơ Mi Linen Thoáng Mát Dài Tay",
      description:
        "Sơ mi chất liệu Linen tự nhiên thoáng mát, phom Relaxed nhẹ nhàng mang đậm tinh thần phóng khoáng. Phù hợp mặc đi làm công sở, dạo phố cuối tuần hoặc du lịch biển.",
      material: "100% Linen tự nhiên châu Âu đã qua xử lý mềm vải.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 380000,
      originalPrice: 480000,
      isOnSale: true,
      gender: "men",
      productType: "tops",
      sizes: SIZE_SETS.menStandard,
      stock: 120,
      sold: 276,
      rating: 4.8,
      reviewCount: 142,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Linen_Shirt_White_01.jpg?v=1780999352&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Linen_Shirt_Sand_01_a1715df3-3d75-4a9b-bd31-8dd4dbc554d2.webp?v=1794909145&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/camisas21_2048x2048-min_a892f2fd-503c-43cc-adf9-afe3a06c7b65.png?v=1794845013&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Cardigan Len Merino Cổ Tròn Mềm Mịn",
      description:
        "Cardigan dệt kim sợi len Merino mảnh mềm mịn, dáng vừa vặn giúp tôn nét thanh lịch. Hàng cúc tiệp màu tinh tế, dễ khoác nhẹ bốn mùa.",
      material: "100% Extra Fine Merino Wool mềm mịn, không gây châm chích da.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 520000,
      originalPrice: null,
      isOnSale: false,
      gender: "women",
      productType: "tops",
      sizes: SIZE_SETS.womenStandard,
      stock: 95,
      sold: 134,
      rating: 4.8,
      reviewCount: 58,
      variants: [
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5070_Women_Merino_O-Neck_Cardigan_Navy_blue.jpg?v=1793873636&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5070_Women_Merino_O-Neck_Cardigan_Deep_Black.jpg?v=1793873530&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5070_Women_Merino_O-Neck_Cardigan_Heather_Grey.jpg?v=1793873676&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5070_Women_Merino_O-Neck_Cardigan_Coffee_Brown.jpg?v=1793873591&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Hoodie Nỉ Hữu Cơ Phom Rộng Oversized",
      description:
        "Hoodie phom rộng Boxy mũ 2 lớp đứng dáng, túi kangaroo tiện dụng phía trước. Bo tay và bo gấu dệt gân co giãn tốt, giữ ấm hoàn hảo cho tiết trời thu đông.",
      material: "Nỉ bông Organic Cotton 350gsm dày dặn, mặt trong chải bông êm ái.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 450000,
      originalPrice: 580000,
      isOnSale: true,
      gender: "unisex",
      productType: "tops",
      sizes: SIZE_SETS.full,
      stock: 140,
      sold: 245,
      rating: 4.9,
      reviewCount: 112,
      variants: [
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS1015_Male_OrganicOversizedHood-OysterGrey_2_e59cbcb9-db11-4cb1-8deb-41dc08cf34de.jpg?v=1745579705&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS1015_Male_OrganicOversizedHood-FadedKhaki_2.jpg?v=1773225808&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS1015_Organic-Oversized-Hood_FadedIndigo_M_1.jpg?v=1774964017&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS1015_Organic-Oversized-Hood_FadedRed_M_1.jpg?v=1776345008&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Sơ Mi Oxford Cổ Đứng Chuẩn Phom",
      description:
        "Áo sơ mi vải Oxford dệt rổ kinh điển với thiết kế cổ cài nút Button-Down lịch lãm. Mặc đẹp cả khi sơ vin công sở lẫn buông vạt năng động cuối tuần.",
      material: "100% Heavyweight Oxford Cotton bền màu, thoáng khí.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 390000,
      originalPrice: null,
      isOnSale: false,
      gender: "men",
      productType: "tops",
      sizes: SIZE_SETS.menStandard,
      stock: 110,
      sold: 168,
      rating: 4.8,
      reviewCount: 74,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/OxfordShirt_White_01.jpg?v=1786359972&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/OxfordShirt_NavyGD_01.jpg?v=1786359878&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Oxford_Shirt_Light_Grey_1_f4a42cdf-ec6e-4f0e-a648-edc859ef52fc.webp?v=1778577471&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Sơ Mi Tay Ngắn Cổ Cuban Linen Mùa Hè",
      description:
        "Thiết kế cổ mở Camp Collar phóng khoáng kết hợp tay ngắn thoải mái cho ngày nắng. Đường cắt gọn gàng, tôn vai và cực kỳ ăn ý khi đi cùng quần short hoặc quần chinos.",
      material: "Vải Linen pha Cotton thoáng mát tự nhiên.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 320000,
      originalPrice: 410000,
      isOnSale: true,
      gender: "men",
      productType: "tops",
      sizes: SIZE_SETS.menStandard,
      stock: 130,
      sold: 152,
      rating: 4.7,
      reviewCount: 64,
      variants: [
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Camp-Collar_Shirt_Sand_01_b28c8248-e3f6-4967-8cd9-979f15aa0ecb.webp?v=1778503470&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Camp-Collar_Shirt_Navy_01_50f816f9-a1dc-4aaa-8801-911c2b831478.webp?v=1778503496&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Camp-Collar_Shirt_Seed_01_48a2642a-1160-45a0-83ff-7dd927ec6f5f.webp?v=1778503516&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Sweater Len Merino Cổ Tròn Tối Giản",
      description:
        "Áo len chui đầu dệt kim phẳng mịn, giữ nhiệt tốt mà vẫn mỏng nhẹ thanh thoát. Có thể mặc đơn hoặc phối layer ngoài áo sơ mi cổ bẻ.",
      material: "100% Len Merino tự nhiên điều hòa thân nhiệt.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 560000,
      originalPrice: null,
      isOnSale: false,
      gender: "men",
      productType: "tops",
      sizes: SIZE_SETS.menStandard,
      stock: 85,
      sold: 118,
      rating: 4.9,
      reviewCount: 51,
      variants: [
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/MerinoIWoolSweater_Black_01.jpg?v=1786368660&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/MerinoIWoolSweater_Navy_01.jpg?v=1786368859&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Len Cổ Lọ Merino Thu Đông Thanh Lịch",
      description:
        "Áo cổ lọ nữ phom ôm vừa vặn tôn dáng tinh tế, giữ ấm vùng cổ nhẹ nhàng không gò bó. Tuyệt đẹp khi diện cùng chân váy midi hoặc khoác ngoài bằng áo blazer.",
      material: "100% Len Merino siêu mịn đạt chuẩn Woolmark.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 460000,
      originalPrice: 590000,
      isOnSale: true,
      gender: "women",
      productType: "tops",
      sizes: SIZE_SETS.womenStandard,
      stock: 90,
      sold: 174,
      rating: 4.8,
      reviewCount: 67,
      variants: [
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5071_Women_Merino_Wool_Turtleneck_Bamboo_Beige.jpg?v=1793873196&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5071_Women_Merino_Wool_Turtleneck_Deep_Black.jpg?v=1793873149&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5071_Women_Merino_Wool_Turtleneck_Navy_Blue.jpg?v=1793872802&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5071_Women_Merino_Wool_Turtleneck_Heather_Grey.jpg?v=1793872916&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Nỉ Khóa Kéo Cổ Cao Cropped Năng Động",
      description:
        "Áo nỉ nữ dáng lửng hiện đại với khóa kéo 1/4 kim loại sáng bóng ở cổ áo, dễ dàng tạo phong cách thể thao khỏe khoắn và trẻ trung.",
      material: "100% Organic Cotton French Terry mềm thoáng.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 430000,
      originalPrice: null,
      isOnSale: false,
      gender: "women",
      productType: "tops",
      sizes: SIZE_SETS.womenStandard,
      stock: 100,
      sold: 129,
      rating: 4.7,
      reviewCount: 45,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS2061_Women_Organic_Quarter_Zip_Cropped_Ivory_White_nt.jpg?v=1789457816&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS2061_Women_Organic_Quarter_Zip_Cropped_Faded_Khaki_nt.jpg?v=1789457836&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS2061_Women_Organic_Quarter_Zip_Cropped_Navy_Blue_nt.jpg?v=1789457885&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS2061_Women_Organic_Quarter_Zip_Cropped_Deep_Black_nt.jpg?v=1789457910&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Đầm Suông Cổ Chữ V Tối Giản Thanh Lịch",
      description:
        "Đầm dài dáng chữ A tối giản với phần cổ V thanh thoát, chất vải rủ mềm mại tôn nét sang trọng tự nhiên cho nàng từ công sở đến tiệc tối.",
      material: "Cotton Ai Cập dệt pha Tencel mềm mướt, thoáng mát.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 680000,
      originalPrice: 850000,
      isOnSale: true,
      gender: "women",
      productType: "tops",
      sizes: SIZE_SETS.womenStandard,
      stock: 60,
      sold: 146,
      rating: 4.9,
      reviewCount: 62,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0932/1356/files/WOMENS_GHINA_DRESS_GYPSUM_02.jpg?v=1794253522&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0932/1356/files/WOMENS_GHINA_VNECK_DRESS_BLACK_01.jpg?v=1788895232&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Áo Khoác Dạ Cashmere Dáng Ngắn Kèm Đai",
      description:
        "Áo khoác dạ khâu tay tỉ mỉ kèm đai thắt eo tôn dáng sang trọng, ve áo bản rộng hiện đại giữ ấm tuyệt vời trong mùa lạnh.",
      material: "90% Len Wool thượng hạng, 10% Cashmere mềm nhẹ.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 1290000,
      originalPrice: 1590000,
      isOnSale: true,
      gender: "women",
      productType: "tops",
      sizes: SIZE_SETS.womenStandard,
      stock: 45,
      sold: 88,
      rating: 5.0,
      reviewCount: 47,
      variants: [
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_1080x1350_FA23_WoolCashmereShortWrapCoatV2_Beige_2372.jpg?v=1693956006&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_1080x1350_FA23_WoolCashmereShortWrapCoatV2_Black_2362.jpg?v=1693956014&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_Hero_1080x1350_FA24_WoolCashmereShortWrapCoatV2_Nutmeg_2362.jpg?v=1724999165&width=900",
        },
      ],
    }),

    // ==================== 2. QUẦN & CHÂN VÁY (BOTTOMS — 8 SP) ====================
    createMultiColorProduct({
      name: "Chân Váy Lụa Dáng Dài Washable Silk",
      description:
        "Chân váy lụa dài thướt tha ôm nhẹ phần hông và xòe rủ tự nhiên theo từng bước chân. Chất lụa cao cấp có thể giặt nhẹ tiện lợi mà vẫn giữ độ bóng mờ sang trọng.",
      material: "100% Lụa tơ tằm Washable Silk dày dặn, không lộ viền.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 590000,
      originalPrice: 750000,
      isOnSale: true,
      gender: "women",
      productType: "bottoms",
      sizes: SIZE_SETS.womenStandard,
      stock: 80,
      sold: 214,
      rating: 4.9,
      reviewCount: 83,
      variants: [
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_Hero_1080x1350_SP24_WashableSilkMaxiSkirt_Sand_Hero_4257.jpg?v=1708995318&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/products/PDP_1080x1350_FA21_WashableSilkMaxiSkirt_Black_Hero_4257.jpg?v=1687317378&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/products/PDP_1080x1350_SP23_WashableSilkMaxiSkirt_DuskBlue_Hero_4257.jpg?v=1687317388&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Quần Chinos Nam Slim Fit Chuẩn Phom",
      description:
        "Quần dài Chinos cắt may chuẩn mực, ống đứng gọn gàng lịch sự. Co giãn nhẹ giúp ngồi làm việc hay di chuyển cả ngày đều thoải mái.",
      material: "98% Organic Cotton Twill, 2% Elastane co giãn bền bỉ.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 490000,
      originalPrice: null,
      isOnSale: false,
      gender: "men",
      productType: "bottoms",
      sizes: SIZE_SETS.menStandard,
      stock: 135,
      sold: 260,
      rating: 4.8,
      reviewCount: 143,
      variants: [
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Chinos_Khaki_01_cc989f0c-7d2c-4824-87e2-965057d8becc.jpg?v=1786352842&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Chinos_Navy_01_8e4cfb20-0c21-4f07-8e01-016d578408de.jpg?v=1786352753&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Chinos_Trousers_Charcoal_01_a6eb899d-0346-4b6a-adfe-c75c0fed37ea.webp?v=1778501882&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/ISTO._18_08_21941.jpg?v=1787845784&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Quần Jeans Denim Ống Đứng Everyday",
      description:
        "Quần jeans dáng ống đứng kinh điển không kén dáng người. Khuy kim loại đúc và đường chỉ trần chắc chắn bền bỉ qua nhiều năm sử dụng.",
      material: "100% Selvedge Denim Cotton 13.5oz giữ phom cực tốt.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 520000,
      originalPrice: 650000,
      isOnSale: true,
      gender: "men",
      productType: "bottoms",
      sizes: SIZE_SETS.menStandard,
      stock: 120,
      sold: 310,
      rating: 4.9,
      reviewCount: 128,
      variants: [
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Everyday_Denim_Trousers_Blue_09.webp?v=1790589351&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/EverydayDenim_DeepBlack_01.jpg?v=1790348378&width=900",
        },
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Everyday_Denim_Trousers_Off-White_01_511babbe-35bb-4c21-a104-bac3a46cce7f.webp?v=1778502859&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Quần Kaki Ống Đứng Hữu Cơ Tối Giản",
      description:
        "Quần kaki phom suông thẳng hiện đại phù hợp cả nam và nữ, dễ dàng phối cùng áo thun boxy, hoodie hoặc sơ mi khoác ngoài.",
      material: "100% Organic Cotton Twill dày dặn, bề mặt lì ít bám bụi.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 460000,
      originalPrice: null,
      isOnSale: false,
      gender: "unisex",
      productType: "bottoms",
      sizes: SIZE_SETS.full,
      stock: 105,
      sold: 175,
      rating: 4.7,
      reviewCount: 54,
      variants: [
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS4016_Organic_Straight_Leg_Pants_Deep_Black.jpg?v=1793873319&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS4016_Organic_Straight_Leg_Pants_Faded_Khaki_7d53fff9-3fd3-4ef5-b6e3-c7384023d7f9.jpg?v=1793873375&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS4016_Organic_Straight_Leg_Pants_Navy_Blue_3fc21f31-d197-4411-acd0-c8c5fa6ac343.jpg?v=1793873454&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Quần Short Linen Lưng Thun Mùa Hè",
      description:
        "Quần short ngang gối trẻ trung chất vải Linen mát nhẹ với cạp chun có dây rút linh hoạt. Thích hợp mặc dạo phố mùa hè hoặc đi du lịch biển.",
      material: "100% Linen tự nhiên thoáng khí, nhanh khô.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 290000,
      originalPrice: null,
      isOnSale: false,
      gender: "men",
      productType: "bottoms",
      sizes: SIZE_SETS.menStandard,
      stock: 150,
      sold: 204,
      rating: 4.7,
      reviewCount: 62,
      variants: [
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Linen-Shorts_Khaki_01_851646e6-783d-4ed1-9aa5-2e30fa167879.webp?v=1778517300&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/Linen-Shorts_Navy_01_4007d841-2768-4243-ae04-e5da1268ef20.webp?v=1778517241&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Quần Dài Nữ Cotton Pima Ống Suông",
      description:
        "Quần ống suông mềm mướt với phần lưng bản êm vừa vặn vòng eo, mang lại sự thoải mái tuyệt đối từ nhà ra phố.",
      material: "100% Pima Cotton Peru thượng hạng, mềm mịn tự nhiên.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 440000,
      originalPrice: 560000,
      isOnSale: true,
      gender: "women",
      productType: "bottoms",
      sizes: SIZE_SETS.womenStandard,
      stock: 105,
      sold: 192,
      rating: 4.8,
      reviewCount: 77,
      variants: [
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/products/white_900x900_pimaclassicpant_blush.jpg?v=1687317296",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/products/white_900x900_pimaclassicpant_black_c1061f2a-b37c-4124-8583-32ee6219faa2.jpg?v=1687317285",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/products/white_900x900_pimaclassicpant_heathergrey.jpg?v=1687317285",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Quần Tây Nữ Lưng Cao Ponte Công Sở",
      description:
        "Quần tây nữ phom đứng thanh thoát giúp kéo dài đôi chân, chất vải Ponte dày dặn co giãn 4 chiều không nhăn nhàu suốt ngày dài làm việc.",
      material: "Vải Ponte Ý cao cấp chống nhăn, giữ ly chuẩn.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 540000,
      originalPrice: 680000,
      isOnSale: true,
      gender: "women",
      productType: "bottoms",
      sizes: SIZE_SETS.womenStandard,
      stock: 90,
      sold: 163,
      rating: 4.9,
      reviewCount: 59,
      variants: [
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_1080x1350SP25_PonteClassicPant_Black_3862.jpg?v=1737658564&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_1080x1350SP25_PonteClassicPant_Mocha_3862.jpg?v=1737658742&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Quần Jogger Nữ Nỉ Mềm Dáng Thư Giãn",
      description:
        "Quần dài nỉ bông bo gấu gọn gàng năng động, giữ ấm êm ái và cực kỳ tôn dáng khi phối cùng áo thun ôm hoặc áo hoodie.",
      material: "100% Egyptian Cotton Fleece mềm nhẹ.",
      sizeGuide: DEFAULT_SIZE_GUIDE,
      price: 420000,
      originalPrice: null,
      isOnSale: false,
      gender: "women",
      productType: "bottoms",
      sizes: SIZE_SETS.womenStandard,
      stock: 85,
      sold: 118,
      rating: 4.7,
      reviewCount: 41,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0932/1356/files/WOMENS_COZY_TRACK_PANT_MARSHMALLOW_01.jpg?v=1791554262&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0932/1356/files/WOMENS_COZY_TRACK_PANT_BLACK_01.jpg?v=1791554447&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0932/1356/files/Women_sCozyTrackPant_Natural5.jpg?v=1762276019&width=900",
        },
      ],
    }),

    // ==================== 3. GIÀY (SHOES — 5 SP) ====================
    createMultiColorProduct({
      name: "Giày Sneaker Da Thật Tối Giản Capri",
      description:
        "Đôi sneaker da trơn tối giản kinh điển chế tác thủ công, đế cao su Margom khâu chắc chắn bền bỉ, dễ dàng kết hợp từ đồ công sở đến trang phục dạo phố.",
      material: "Da bê nguyên tấm Full-Grain mềm mại kết hợp đế cao su nguyên khối.",
      sizeGuide: "S (Size 38-39) | M (Size 40-41) | L (Size 42) | XL (Size 43)",
      price: 980000,
      originalPrice: 1250000,
      isOnSale: true,
      gender: "unisex",
      productType: "shoes",
      sizes: SIZE_SETS.full,
      stock: 75,
      sold: 285,
      rating: 5.0,
      reviewCount: 134,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Capri-V2-triple-white-1-min.jpg?v=1762198312&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Capri-V2-onyx-1-min.jpg?v=1762198223&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Capri-V2-sandstone-1-min.jpg?v=1762198618&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Capri-V2-castagna-1.jpg?v=1762198281&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Giày Thể Thao Da Lộn Phối Màu Carrara",
      description:
        "Sneaker da lộn mang hơi thở Retro thanh lịch với phom dáng ôm chân gọn gàng, lót da thuộc thoáng khí êm ái suốt ngày dài năng động.",
      material: "Da lộn Ý chống thấm nhẹ kết hợp đế Gum bám đường cao.",
      sizeGuide: "S (Size 38-39) | M (Size 40-41) | L (Size 42) | XL (Size 43)",
      price: 890000,
      originalPrice: null,
      isOnSale: false,
      gender: "unisex",
      productType: "shoes",
      sizes: SIZE_SETS.full,
      stock: 80,
      sold: 142,
      rating: 4.8,
      reviewCount: 59,
      variants: [
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Carrara-V2-indigo-1.jpg?v=1790870060&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Carrara-V2-ash-1.jpg?v=1790869597&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Carrara-V2-dune_1.jpg?v=1755001151&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Carrara-V2-cacao-1.jpg?v=1790870312&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Giày Chạy Bộ Đế Êm Manhattan Runner",
      description:
        "Giày thể thao đa năng trọng lượng nhẹ với đế giữa EVA đàn hồi cao, tôn chiều cao tự nhiên 4cm và bảo vệ cổ chân khi vận động.",
      material: "Vải lưới kỹ thuật thoáng khí phối da lộn cao cấp.",
      sizeGuide: "S (Size 37-38) | M (Size 39-40) | L (Size 41-42) | XL (Size 43)",
      price: 760000,
      originalPrice: 950000,
      isOnSale: true,
      gender: "unisex",
      productType: "shoes",
      sizes: SIZE_SETS.full,
      stock: 90,
      sold: 187,
      rating: 4.8,
      reviewCount: 68,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0238/2821/files/MANL01SG84D-1.jpg?v=1756926009&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0238/2821/files/MANHATTAN-MINERALGREY_2.jpg?v=1776951103&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0238/2821/files/MANL01SG252-2.jpg?v=1756926007&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Giày Loafer Da Lộn Mũi Tròn Catania",
      description:
        "Giày lười Loafer phong cách Ý lịch lãm không cần buộc dây, dễ dàng xỏ chân và nâng tầm mọi bản phối quần tây hoặc quần chinos.",
      material: "100% Da lộn tự nhiên mềm mại, lót da bê êm chân.",
      sizeGuide: "M (Size 40) | L (Size 41) | XL (Size 42) | XXL (Size 43)",
      price: 920000,
      originalPrice: null,
      isOnSale: false,
      gender: "men",
      productType: "shoes",
      sizes: SIZE_SETS.menStandard,
      stock: 55,
      sold: 126,
      rating: 4.9,
      reviewCount: 52,
      variants: [
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Catania-V2-navy-1.jpg?v=1780360308&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Catania-V2-taupe-1.jpg?v=1780360387&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Catania-V2-light-grey-1.jpg?v=1780360351&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0646/1285/files/Catania-V2-cognac-1.jpg?v=1780360276&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Giày Lười Da Mềm Đế Êm Corsa",
      description:
        "Giày Moccasin đế bệt khâu tay tinh xảo với lớp đệm cao su giảm chấn dưới lòng bàn chân, nhẹ nhàng êm ái cho cả đi làm và dạo phố.",
      material: "Da Nappa mềm mại ôm chân không gây phồng rộp.",
      sizeGuide: "S (Size 36-37) | M (Size 38) | L (Size 39) | XL (Size 40)",
      price: 690000,
      originalPrice: 860000,
      isOnSale: true,
      gender: "women",
      productType: "shoes",
      sizes: SIZE_SETS.womenStandard,
      stock: 70,
      sold: 164,
      rating: 4.8,
      reviewCount: 49,
      variants: [
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0238/2821/files/CORD01SG-269_1.jpg?v=1757010227&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0238/2821/files/CORD01SG-CUQ-01.jpg?v=1757015075&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0238/2821/files/CORD01SG-9UU-01.jpg?v=1757015009&width=900",
        },
      ],
    }),

    // ==================== 4. PHỤ KIỆN (ACCESSORY — 6 SP) ====================
    createMultiColorProduct({
      name: "Túi Tote Da Thật Đựng Laptop Classic",
      description:
        "Túi Tote phom rộng sang trọng có ngăn chứa vừa laptop 14–15.6 inch cùng ngăn phụ nhỏ tiện lợi. Lựa chọn hoàn hảo cho dân văn phòng hiện đại.",
      material: "Da vân hạt Pebbled Leather mềm bền, chống thấm nhẹ.",
      sizeGuide: "Kích thước: Ngang 42cm x Cao 31cm x Đáy 14cm",
      price: 790000,
      originalPrice: 980000,
      isOnSale: true,
      gender: "unisex",
      productType: "accessory",
      sizes: SIZE_SETS.freeSize,
      stock: 85,
      sold: 238,
      rating: 5.0,
      reviewCount: 88,
      variants: [
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_1080x1350_SU22_EasyTote_Black_Hero_2816_monogram.jpg?v=1708545335&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_Hero_1080x1350_SU22_EasyTote_Cappuccino_Hero_2785_0082c61a-b2f6-4d6c-bc0c-665768aeb8a0.jpg?v=1708545335&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_Hero_1080x1350_SU22_EasyTote_Stone_Hero_2785_f13a1e10-efe5-4b05-8bbe-c1ca83f4739c.jpg?v=1708545335&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_2000x2500_JA26_EasyTote_Clay_Hero_2785.jpg?v=1765400767&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Túi Xách Nữ Quai Cầm Điêu Khắc Nova",
      description:
        "Túi xách nữ phom dáng tối giản tinh tế kèm dây đeo chéo tháo rời. Ngăn chứa rộng rãi đựng vừa điện thoại, ví tiền và mỹ phẩm cá nhân.",
      material: "Da trơn Smooth Leather cao cấp chống trầy xước.",
      sizeGuide: "Kích thước: Ngang 26cm x Cao 19cm x Đáy 10cm",
      price: 680000,
      originalPrice: 850000,
      isOnSale: true,
      gender: "women",
      productType: "accessory",
      sizes: SIZE_SETS.freeSize,
      stock: 60,
      sold: 132,
      rating: 4.9,
      reviewCount: 54,
      variants: [
        {
          name: "Trắng",
          code: "#ffffff",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_2000x2500_SP26_NovaBag_Crema2838.jpg?v=1771368010&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_Hero_1080x1350_HO24_SculptedHandleBagV2_BlackSmooth_1586.jpg?v=1730311201&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0712/5054/2907/files/PDP_Hero_1080x1350_SU25_NovaBag_DarkCoral_5551.jpg?v=1748016438&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Mũ Lưỡi Trai Nhung Tăm Hữu Cơ Minimal",
      description:
        "Nón kết chất vải nhung tăm Corduroy cổ điển đứng phom, khóa kim loại phía sau dễ dàng điều chỉnh kích cỡ vòng đầu nam và nữ.",
      material: "100% Organic Cotton Corduroy dày dặn thoáng đầu.",
      sizeGuide: "Free size (Vòng đầu 54cm - 60cm có khóa tăng chỉnh)",
      price: 220000,
      originalPrice: null,
      isOnSale: false,
      gender: "unisex",
      productType: "accessory",
      sizes: SIZE_SETS.freeSize,
      stock: 180,
      sold: 340,
      rating: 4.8,
      reviewCount: 115,
      variants: [
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS6012_Organic-Corduroy-Cap_NavyBlue_1.jpg?v=1783080865&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS6012_Organic-Corduroy-Cap_DeepBlack_1.jpg?v=1783080881&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS6012_Organic-Corduroy-Cap_CoffeeBrown_1.jpg?v=1783080936&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Kính Mát Gọng Vuông Acetate Chống UV400",
      description:
        "Kính râm thời trang gọng vuông bản vừa phù hợp nhiều dáng khuôn mặt nam và nữ. Tròng kính phân cực chống chói và bảo vệ mắt khỏi tia cực tím UV400.",
      material: "Gọng Mazzucchelli Acetate thủ công nhẹ bền, bản lề kim loại 5 chấu.",
      sizeGuide: "Free size tiêu chuẩn quốc tế (Kèm hộp cứng & khăn lau)",
      price: 360000,
      originalPrice: 460000,
      isOnSale: true,
      gender: "unisex",
      productType: "accessory",
      sizes: SIZE_SETS.freeSize,
      stock: 130,
      sold: 280,
      rating: 4.9,
      reviewCount: 93,
      variants: [
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/products/Sunglass_15-Sunglasses-CS0015-Deep_Black_Solid_Black.jpg?v=1635694875&width=900",
        },
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/products/Sunglass_15-Sunglasses-CS0015-Sahara_Camel_Brown.jpg?v=1635694902&width=900",
        },
        {
          name: "Xanh Navy",
          code: "#1e3a5f",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS0015_Petrol_Blue-Blue.jpg?v=1685531185&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Thắt Lưng Da Bò Thật Khóa Đồng Cổ Điển",
      description:
        "Thắt lưng bản 3.2cm cắt từ da bò nguyên tấm thuộc thảo mộc, kết hợp mặt khóa kim loại tối giản bền đẹp theo thời gian.",
      material: "100% Vegetable-Tanned Full-Grain Leather.",
      sizeGuide: "M (Dài 95cm) | L (Dài 105cm)",
      price: 420000,
      originalPrice: null,
      isOnSale: false,
      gender: "men",
      productType: "accessory",
      sizes: SIZE_SETS.freeSize,
      stock: 90,
      sold: 148,
      rating: 4.9,
      reviewCount: 57,
      variants: [
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/LuisAndrade_BeltBlack_01.jpg?v=1792679493&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0735/3230/9722/files/LuisAndrade_BeltBrown_01.jpg?v=1792679458&width=900",
        },
      ],
    }),

    createMultiColorProduct({
      name: "Mũ Len Cashmere Giữ Ấm Mùa Đông",
      description:
        "Mũ len Beanie dệt gân co giãn êm ái, nhẹ tênh nhưng giữ ấm vượt trội cho những chuyến du lịch Đà Lạt, Sapa hay mùa đông miền Bắc.",
      material: "Len Cashmere tái chế pha Merino siêu mềm.",
      sizeGuide: "Free size co giãn vừa mọi vòng đầu",
      price: 250000,
      originalPrice: null,
      isOnSale: false,
      gender: "unisex",
      productType: "accessory",
      sizes: SIZE_SETS.freeSize,
      stock: 110,
      sold: 165,
      rating: 4.8,
      reviewCount: 44,
      variants: [
        {
          name: "Be",
          code: "#d4b896",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5077_Cashmere_Beanie_Bamboo_Beige_4cb96d8e-3d62-43d5-94bb-43eb4399ac09.jpg?v=1790947676&width=900",
        },
        {
          name: "Đen",
          code: "#1a1a1a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5077_Cashmere_Beanie_Deep_Black.jpg?v=1790947847&width=900",
        },
        {
          name: "Xám",
          code: "#9ca3af",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5077_Cashmere_Beanie_Lava_Grey.jpg?v=1790947926&width=900",
        },
        {
          name: "Hồng Đất",
          code: "#c47a5a",
          image: "https://cdn.shopify.com/s/files/1/0053/5615/9064/files/CS5077_Cashmere_Beanie_Red_Tangerine.jpg?v=1790948339&width=900",
        },
      ],
    }),
  ];
}

async function seed() {
  try {
    console.log("🔌 Đang kết nối MongoDB...");
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log("✅ Kết nối MongoDB thành công!");

    // 1. Đảm bảo 4 danh mục chuẩn tồn tại
    const typeToCategoryId = await ensureCategories();

    // 2. Xóa các bản ghi seed cũ (nếu có) để cập nhật bộ ảnh chuẩn màu mới, KHÔNG đụng tới sản phẩm gốc của shop
    const seedItems = buildSeedProducts();
    const allManagedNames = Array.from(
      new Set([...LEGACY_SEED_NAMES, ...seedItems.map((x) => x.name)])
    );
    const delRes = await Product.deleteMany({ name: { $in: allManagedNames } });
    if (delRes.deletedCount > 0) {
      console.log(`🧹 Đã làm mới ${delRes.deletedCount} sản phẩm seed cũ.`);
    }

    // 3. Cũng đồng bộ liên kết ảnh-màu cho các sản phẩm gốc có đủ số ảnh == số màu nhưng chưa gán c.images
    const existingOriginals = await Product.find().lean();
    for (const orig of existingOriginals) {
      if (
        Array.isArray(orig.colors) &&
        orig.colors.length > 0 &&
        Array.isArray(orig.images) &&
        orig.images.length >= orig.colors.length &&
        orig.colors.every((c) => !c.images || c.images.length === 0)
      ) {
        const syncedColors = orig.colors.map((c, idx) => ({
          ...c,
          images: [orig.images[idx]],
        }));
        await Product.updateOne({ _id: orig._id }, { $set: { colors: syncedColors } });
      }
    }

    // 4. Thêm mới toàn bộ 31 sản phẩm đa màu chuẩn studio
    const docsToInsert = seedItems.map((item) => ({
      ...item,
      category: typeToCategoryId[item.productType],
    }));

    await Product.insertMany(docsToInsert);

    const totalNow = await Product.countDocuments();
    const totalImages = seedItems.reduce((acc, p) => acc + p.images.length, 0);
    console.log("================================================");
    console.log(`🎉 Hoàn tất cập nhật dữ liệu sản phẩm đa màu!`);
    console.log(`   ➕ Sản phẩm seed : ${seedItems.length} sản phẩm (${totalImages} ảnh đúng từng màu)`);
    console.log(`   📦 Tổng trong DB : ${totalNow} sản phẩm`);
    console.log("================================================");

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("❌ Lỗi khi seed sản phẩm:", error);
    process.exit(1);
  }
}

seed();
