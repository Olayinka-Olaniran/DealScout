// Add real Jiji + Slot listings (harvested 2026-12-15 via WebFetch) so the
// Jumia-only categories carry a genuine multi-store mix. Jiji/Slot product
// pages are server-rendered enough for the live extractor and, more
// importantly here, for curated catalogue offers with live store URLs.
//
// Idempotent: existing product ids / offer URLs are skipped, in both
// lib/seed-data.json and data/db.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATE = '2026-12-15T00:00:00+01:00';

const IMAGE_BY_CATEGORY = {
  'TV & Audio': 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop',
  'Home & Kitchen': 'https://images.unsplash.com/photo-1584278858536-52532397b8b1?w=400&h=400&fit=crop',
  'Electronics': 'https://images.unsplash.com/photo-1579586337278-3f436f090d78?w=400&h=400&fit=crop',
  'Computing': 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=400&fit=crop',
  'Fashion': 'https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=400&h=400&fit=crop',
  'Beauty & Personal Care': 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop',
  'Health & Wellness': 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=400&fit=crop',
};

function slugify(t) {
  return t.toLowerCase().replace(/[()\[\],.'"]/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/(^-+|-+$)/g, '').slice(0, 60);
}
function reviewQuality(ratingCount) {
  if (ratingCount == null) return 'unknown';
  if (ratingCount >= 500) return 'high';
  if (ratingCount >= 50) return 'medium';
  return 'low';
}
function brandFrom(title) {
  const w = title.split(/\s+/)[0].replace(/[^A-Za-z0-9&+-]/g, '');
  return w || 'Generic';
}

// Each entry: [category, title, price, url, platformId, platformName, condition]
const LISTINGS = [
  // ---- Jiji · Beauty & Personal Care (from jiji.ng/health-and-beauty + tools-accessories) ----
  ['Beauty & Personal Care', '50ml Designers and Niche Undiluted Perfume Oils 72hrs+ Oud Maracuja', 17000, 'https://jiji.ng/kosofe/fragrance/50ml-designers-and-niche-undiluted-perfume-oils-72hrs-oud-maracuja-hyrdTCa2A7Rcb3R2x1MgJpbA.html?indexPosition=0', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Skull Cap Wig Human Hair', 20000, 'https://jiji.ng/lagos-abule-egba/hair-beauty/skull-cap-wig-human-hair-wKRCxibvfyteOmQgLfhQRaLn.html?indexPosition=3', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Electric Hair Steamer Cap', 8000, 'https://jiji.ng/dei-dei/tools-accessories/electric-hair-steamer-cap-aWTIlG1ZdhYrerXB6mcGQv3t.html?indexPosition=6', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Hair Dryer', 7500, 'https://jiji.ng/dei-dei/tools-accessories/hair-dryer-k3t9dnox7edTOqhhI81CA4Vg.html?indexPosition=12', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', '3-in-1 One-Step Hair Dryer, Volumizer, and Hot Air Brush', 16000, 'https://jiji.ng/dei-dei/tools-accessories/3-in-1-one-step-hair-dryer-volumizer-and-hot-air-brush-upyKANm0cruQ5qCSSfQJZg93.html?indexPosition=15', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', '5 in 1 Facial Brush', 5500, 'https://jiji.ng/ilorin-south/tools-accessories/5-in-1-facial-brush-isiWVdlWn6ufmIoNQZlYWubE.html?indexPosition=18', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Natural Deodorant', 3000, 'https://jiji.ng/kosofe/bath-body/natural-deodorant-AQP0ooyWy4t7nwRKLOoH2LOD.html?indexPosition=1', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Omotola Bounce Human Hair High Blend', 25000, 'https://jiji.ng/lagos-abule-egba/hair-beauty/omotola-bounce-human-hair-high-blend-uIwJ7XljtiBj28OtKhxc1b1X.html?indexPosition=4', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Body Treat Maxitoner Clarifying Skin Beautifying Milk 500ml', 12000, 'https://jiji.ng/ikeja/bath-body/body-treat-maxitoner-clarifying-skin-beautifying-milk-500ml-a61EOXWqFEU7GJPKHU4nts9b.html?indexPosition=16', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', '2 in 1 Nova Hair Straightner and Curler', 5500, 'https://jiji.ng/ilorin-south/tools-accessories/2-in-1-nova-hair-straightner-and-curler-1lyirPB39vgtynITgxpTOZTO.html?indexPosition=19', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Frenchcurlsbraided Wig 6by6 8 Inches', 80000, 'https://jiji.ng/lagos-abule-egba/hair-beauty/frenchcurlsbraided-wig-6by6-8-inches-48Gg8eK6UYiKOxhNyg9lR6CS.html?indexPosition=2', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Micro Twist Wig', 35000, 'https://jiji.ng/lagos-abule-egba/hair-beauty/micro-twist-wig-f7790tTE06k50iVBQ71plDgE.html?indexPosition=5', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Lattafa Asad Perfume for Men 100 Ml', 28000, 'https://jiji.ng/dei-dei/fragrance/lattafa-asad-perfume-for-men-100-ml-pOEMc3hEKw2bIJZ2mVqNqv2l.html?indexPosition=8', 'jiji', 'Jiji', 'used'],
  ['Beauty & Personal Care', 'Original Axe Africa Deodorant Bodyspray', 25000, 'https://jiji.ng/lekki/bath-body/original-axe-africa-deodorant-bodyspray-nOt0QEfBsuzdg8k0HXDBbLJ7.html?indexPosition=17', 'jiji', 'Jiji', 'used'],

  // ---- Jiji · TV & Audio / Electronics / Computing (from jiji.ng/electronics) ----
  ['TV & Audio', 'Lg Sounds Boom', 350000, 'https://jiji.ng/port-harcourt/audio-and-music-equipment/lg-sounds-boom-B4POewkwHSZmnY9t3chBqIIa.html?indexPosition=0', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Hisense Sound Bar 540watts', 280000, 'https://jiji.ng/port-harcourt/audio-and-music-equipment/hisense-sound-bar-540watts-waHXRFzaxjI7lomqtfgUmw96.html?indexPosition=3', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Alipu Portable Battery Speaker', 249000, 'https://jiji.ng/port-harcourt/audio-and-music-equipment/alipu-portable-battery-speaker-la22zbRnHmqmY2IiXODlA0WC.html?indexPosition=6', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Hisense 85 Qled Tv Smart', 1800000, 'https://jiji.ng/port-harcourt/tv-dvd-equipment/hisense-85-qled-tv-smart-sbhXXVEqWe0U6uIlBkFU3xQC.html?indexPosition=12', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'TCL 65 Inches Qled Tv High Pictures Resolution', 795000, 'https://jiji.ng/port-harcourt/tv-dvd-equipment/tcl-65-inches-qled-tv-high-pictures-resolution-hjf2karTqiLQZvPoL5ahZeti.html?indexPosition=15', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Hisense 50inch Smart Ai Tv', 485000, 'https://jiji.ng/port-harcourt/tv-dvd-equipment/hisense-50inch-smart-ai-tv-11QMEI4G6BsRhJvDFFGEsWlj.html?indexPosition=1', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Lg Sound Bar 1600watts', 280000, 'https://jiji.ng/port-harcourt/audio-and-music-equipment/lg-sound-bar-1600watts-sbwonBsDtIc7Xyz6oE0865rq.html?indexPosition=4', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Hisense 100 Inch Qled Tv', 2650000, 'https://jiji.ng/port-harcourt/tv-dvd-equipment/hisense-100-inch-qled-tv-n3BZzijQ86Ifru7IVfnUhlsb.html?indexPosition=7', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Original Tv 65 Inch', 780000, 'https://jiji.ng/port-harcourt/tv-dvd-equipment/original-tv-65-inch-uuEyEIxCiFaBLHEIeerlSHOg.html?indexPosition=10', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Lg 32 Smart Ai Tv', 145000, 'https://jiji.ng/port-harcourt/tv-dvd-equipment/lg-32-smart-ai-tv-kFRoi93mBAe6wYKETEgqB86M.html?indexPosition=13', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Hisense Sound Bar', 250000, 'https://jiji.ng/port-harcourt/audio-and-music-equipment/hisense-sound-bar-BFZmFRO0SCi0cL1sOrFrPSMw.html?indexPosition=2', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Samsung TV', 80000, 'https://jiji.ng/ajah/tv-dvd-equipment/samsung-tv-spKo413snWkGEIHZ0QBGw5vN.html?indexPosition=8', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Lg Tv Smart 45inches', 235500, 'https://jiji.ng/port-harcourt/tv-dvd-equipment/lg-tv-smart-45inches-fQSEeIDwrx9V2k4p7KyFEurX.html?indexPosition=11', 'jiji', 'Jiji', 'used'],
  ['TV & Audio', 'Ailipu Public Address System Rechargeable', 215000, 'https://jiji.ng/port-harcourt/audio-and-music-equipment/ailipu-public-address-system-rechargeable-6BFB80dzoVXp6HIEVYPvrubx.html?indexPosition=17', 'jiji', 'Jiji', 'used'],
  ['Computing', 'Desktop Computer Dell 32GB Intel Core i7 SSD 512GB', 850000, 'https://jiji.ng/ikeja/computers-and-laptops/desktop-computer-dell-32gb-intel-core-i7-ssd-512gb-cS8fwFogc9oOqu0SyeuWQoAB.html?indexPosition=9', 'jiji', 'Jiji', 'used'],
  ['Computing', 'Desktop Computer Dell 8GB Intel Core i5 SSD 256GB', 270000, 'https://jiji.ng/ikeja/computers-and-laptops/desktop-computer-dell-8gb-intel-core-i5-ssd-256gb-x6D0QIs1etExZ7YX37X0mRhI.html?indexPosition=18', 'jiji', 'Jiji', 'used'],
  ['Computing', 'Laptop Dell Latitude 5490 8GB Intel Core i5 SSD 256GB', 350000, 'https://jiji.ng/ojo/computers-and-laptops/laptop-dell-latitude-5490-8gb-intel-core-i5-ssd-256gb-p0hiIOh7gvUm0CuZ246wSKw4.html?indexPosition=16', 'jiji', 'Jiji', 'used'],
  ['Computing', 'Laptop Zinox 4GB Intel Celeron SSD 60GB', 150000, 'https://jiji.ng/ajah/computers-and-laptops/laptop-zinox-4gb-intel-celeron-ssd-60gb-x9KYCOS6QgNVbF2wNtBDh2qr.html?indexPosition=19', 'jiji', 'Jiji', 'used'],
  ['Electronics', 'Canon C300 MK 1 Cinema Camera', 1888888, 'https://jiji.ng/ibadan/cameras-video-cameras-and-accessories/canon-c300-mk-1-cinema-camera-rapGxaELWh2yKAbMJu0B8efS.html?indexPosition=14', 'jiji', 'Jiji', 'used'],
  ['Electronics', 'PS 3 Super Slim With 2 Pads and 5 Games', 125000, 'https://jiji.ng/ikorodu/video-games-and-consoles/ps-3-super-slim-with-2-pads-and-5-games-4X0bhF8aQ7n3KPt9HO22Efp0.html?indexPosition=5', 'jiji', 'Jiji', 'used'],

  // ---- Jiji · Fashion (from jiji.ng/fashion-and-beauty) ----
  ['Fashion', 'Quality Big Chain Hand Bag', 22000, 'https://jiji.ng/ogba/bags/quality-big-chain-hand-bag-sm1k7mXQN1Khg23rTcetDK5a.html?indexPosition=0', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Beauty at It\'s Peak (Jewellery Set)', 27000, 'https://jiji.ng/asaba/jewellery-and-watches/beauty-at-its-peak-pMSK7w1V0dqYAY20ieOQI9e8.html?indexPosition=3', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Galaxy Watch 5 44mm', 130000, 'https://jiji.ng/ikorodu/watches/galaxy-watch-5-44mm-mJqODsDWBnBLBDi4v9kJ2qLH.html?indexPosition=6', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Casual Sneakers', 15000, 'https://jiji.ng/amuwo-odofin/shoes/casual-sneakers-hKCcdziNG0p0E8bCZD1GEo1w.html?indexPosition=9', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Thrift Top for Sale', 6000, 'https://jiji.ng/apapa/clothing/thrift-top-for-sale-1aNILrr1GiAFGVNh4dNKeBuP.html?indexPosition=12', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Short Sleeve Shirts', 18000, 'https://jiji.ng/ibadan/clothing/short-sleeve-shirts-uV0SV8dk68n98z02fDZXgGbx.html?indexPosition=15', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Waistbeads', 3500, 'https://jiji.ng/ikeja/jewellery-and-watches/waistbeads-k2rkBGhb27FhI9Z3cJOmuoKN.html?indexPosition=18', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Unisex 2Pieces Nightwear', 8000, 'https://jiji.ng/ibadan/clothing/unisex-2pieces-nightwear-fLcFvxd7KfKFYCJDMKPiw3FG.html?indexPosition=1', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Casio G-Shock Dw-5900td-9 Time Distortion Limited Edition', 150000, 'https://jiji.ng/lekki/watches/casio-g-shock-dw-5900td-9-time-distortion-limited-edition-wZNpzFL5mfx9qqq4sOyGDgHx.html?indexPosition=4', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Knitted Sneakers', 25000, 'https://jiji.ng/amuwo-odofin/shoes/knitted-sneakers-zZYeCxuqMnHK5OVkw5R77K6N.html?indexPosition=10', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Versace Shoe', 70000, 'https://jiji.ng/ibadan/shoes/versace-shoe-BTSh8KdAj5APUuIb1Trbf8tJ.html?indexPosition=13', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Classy Handbags', 35000, 'https://jiji.ng/obio-akpor/bags/classy-handbags-fLQc67FHFl0qlT2s7IZRlId6.html?indexPosition=19', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Spiral Turban Gele', 10000, 'https://jiji.ng/ajah/accessories/spiral-turban-gele-i7MmezbPXW3jGxzJyGjsb5Vg.html?indexPosition=2', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Mango Quilted Sandals', 18000, 'https://jiji.ng/amuwo-odofin/shoes/mango-quilted-sandals-7xS6KGm01TbQMsz21wuaRbI1.html?indexPosition=8', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Latest Design High Quality Female Puma Sneakers', 40000, 'https://jiji.ng/ojo/shoes/latest-design-high-quality-female-puma-sneakers-oVRk7o7rkQuWGQKfm7JSsoVX.html?indexPosition=11', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'Calvin Klein Shoe', 50000, 'https://jiji.ng/ibadan/shoes/calvin-klein-shoe-jNBQzdBs4KAMy33O5mQEKeGo.html?indexPosition=14', 'jiji', 'Jiji', 'used'],
  ['Fashion', 'For Male Palms', 25000, 'https://jiji.ng/agege/shoes/for-male-palms-5OaE1JxkETaoJYft864rW3li.html?indexPosition=17', 'jiji', 'Jiji', 'used'],

  // ---- Jiji · Home & Kitchen (from jiji.ng/home-garden) ----
  ['Home & Kitchen', 'Sitting Room Rug', 40000, 'https://jiji.ng/ajah/decor-accessories/sitting-room-rug-mMztDwa9Vgkx1AlqA4u2AYPO.html?indexPosition=0', 'jiji', 'Jiji', 'used'],
  ['Home & Kitchen', 'Silver Crest Air Fryer Available', 60000, 'https://jiji.ng/agege/kitchen-appliances/silver-crest-air-fryer-available-2v6IGzIJrXo4RzHv5EDVlrlX.html?indexPosition=6', 'jiji', 'Jiji', 'used'],
  ['Home & Kitchen', 'Industrial Fan', 60000, 'https://jiji.ng/galadimawa/home-appliances/industrial-fan-BnZK0aoVIKsnr8nktx3qtiEV.html?indexPosition=4', 'jiji', 'Jiji', 'used'],
  ['Home & Kitchen', 'Labor Original Air Fryer', 120000, 'https://jiji.ng/agege/kitchen-appliances/labor-original-air-fryer-3QOVClLS2GVUNHKXiRRpP9WL.html?indexPosition=5', 'jiji', 'Jiji', 'used'],
  ['Home & Kitchen', '4 Seater Sofa for Homes and Hotels', 85000, 'https://jiji.ng/agege/furniture/4-seater-sofa-for-homes-and-hotels-dlew611TV3JxKX021EXbPkXs.html?indexPosition=8', 'jiji', 'Jiji', 'used'],
  ['Home & Kitchen', 'Double Seater Bucket Sofa', 55000, 'https://jiji.ng/lekki/furniture/double-seater-bucket-sofa-iOUmUZXgzU4ZDISrX2WNxJg4.html?indexPosition=13', 'jiji', 'Jiji', 'used'],

  // ---- Jiji · Health & Wellness (from tools-accessories; skip adult) ----
  ['Health & Wellness', 'Hearing Aid', 350000, 'https://jiji.ng/lekki/tools-accessories/hearing-aid-tYkB7IoPfoCVa6HVQvjHc6x4.html?indexPosition=0', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'Miracle Socks Anti Fatigue Compression Socks', 3500, 'https://jiji.ng/dei-dei/tools-accessories/miracle-socks-anti-fatigue-compression-socks-aw5PnMvEAJgaejvHGtpFAvoB.html?indexPosition=12', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'Dermasunction Black Head and Pimples Remover', 10500, 'https://jiji.ng/dei-dei/tools-accessories/dermasunction-black-head-and-pimples-remover-pGIszWjaV40CcyfGENlTqNZb.html?indexPosition=15', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'Vibro Shape Vibrating Slimming Belt', 30000, 'https://jiji.ng/dei-dei/tools-accessories/vibro-shape-vibrating-slimming-belt-phDOkpGOCyVNishw3Pa0JpMY.html?indexPosition=18', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'Goodbye to Motion Sickness', 8000, 'https://jiji.ng/ajah/tools-accessories/goodbye-to-motion-sickness-mmNpBBAQyLn4B2mTGyS7hiDT.html?indexPosition=9', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'Be Active Knee Cap', 3500, 'https://jiji.ng/dei-dei/tools-accessories/be-active-knee-cap-ht5roBcyy3q1BbJfnuDzfw19.html?indexPosition=10', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'Back Support Posture Corrector', 10000, 'https://jiji.ng/dei-dei/tools-accessories/back-support-posture-corrector-dsprLId0Ps6d1GgnyPnrLalO.html?indexPosition=16', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'First Aid Box', 15500, 'https://jiji.ng/dei-dei/tools-accessories/first-aid-box-q3zkfT5c8bePYyJ1XqAOtWCD.html?indexPosition=2', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'Rechargeable Callus Remover Pedicure Tools', 9500, 'https://jiji.ng/dei-dei/tools-accessories/rechargeable-callus-remover-pedicure-tools-3YpCyQvnJg3pkxOTaa961Niz.html?indexPosition=13', 'jiji', 'Jiji', 'used'],
  ['Health & Wellness', 'Kiki Professional Rechargeable Clipper With Display Screen', 19500, 'https://jiji.ng/lagos-island-west/tools-accessories/kiki-professional-rechargeable-clipper-with-display-screen-pFbo9rHfZhR5J61lo5i8UuR.html?indexPosition=11', 'jiji', 'Jiji', 'used'],

  // ---- Slot · Electronics / Home (from slot.ng homepage catalogue) ----
  ['Electronics', 'ECOFLOW DELTA PRO EB', 1882000, 'https://www.slot.ng/products/ecoflow-delta-pro-eb', 'slot', 'Slot', 'new'],
  ['Electronics', 'ECOFLOW DELTA 2 MAX EB', 1019000, 'https://www.slot.ng/products/ecoflow-delta-2-max-eb', 'slot', 'Slot', 'new'],
  ['Electronics', 'ECOFLOW RIVER 3 PLUS', 384000, 'https://www.slot.ng/products/ecoflow-river-3-plus', 'slot', 'Slot', 'new'],
  ['Electronics', 'ECOFLOW RIVER 3 MAX', 494000, 'https://www.slot.ng/products/ecoflow-river-3-max', 'slot', 'Slot', 'new'],
  ['TV & Audio', 'LG AUD 687LHD HOME THEATER', 317730, 'https://www.slot.ng/products/lg-aud-687lhd-home-theater', 'slot', 'Slot', 'new'],
  ['TV & Audio', 'Slot Mini Bluetooth Speaker BTS12', 15000, 'https://www.slot.ng/products/slot-mini-bluetooth-speaker-bts12', 'slot', 'Slot', 'new'],
  ['TV & Audio', 'LG AUD 7S-XL Xboom, 250W, Dynamic pixel lighting & Multi color Ring lighting, 18h of battery life', 532800, 'https://www.slot.ng/products/lg-aud-7s-xl-xboom-250w-dynamic-pixel-lighting-multi-color-ring-lighting-18h-of-battery-life', 'slot', 'Slot', 'new'],
  ['TV & Audio', 'LG PORTABLE 5W BLUETOOTH SPEAKER – AUD 2TBK', 56100, 'https://www.slot.ng/products/lg-portable-5w-bluetooth-speaker-aud-2tbk', 'slot', 'Slot', 'new'],
  ['TV & Audio', 'HISENSE LED TV 43A5200', 278200, 'https://www.slot.ng/products/hisense-led-tv-43a5200', 'slot', 'Slot', 'new'],
  ['TV & Audio', 'HISENSE TV 32A4S SMART TV FHD', 266500, 'https://www.slot.ng/products/hisense-tv-32a4s-smart-tv-fhd', 'slot', 'Slot', 'new'],
  ['TV & Audio', 'HISENSE 55 UHD 4K SMART TV 55A6Q', 572500, 'https://www.slot.ng/products/hisense-55-uhd-4k-smart-tv-55a6q', 'slot', 'Slot', 'new'],
  ['Electronics', 'ITEL SMART WATCH ISW-011', 15400, 'https://www.slot.ng/products/itel-smart-watch-isw-011', 'slot', 'Slot', 'new'],
  ['Electronics', 'SAMSUNG WATCH ULTRA', 623500, 'https://www.slot.ng/products/samsung-watch-ultra', 'slot', 'Slot', 'new'],
  ['Electronics', 'A50 Ubox Dual Lens Solar 4G PTZ Camera', 153725, 'https://www.slot.ng/products/a50-ubox-dual-lens-solar-4g-ptz-camera', 'slot', 'Slot', 'new'],
  ['Home & Kitchen', 'SCANFROST SFL100 ECO CHEST FREEZER', 321300, 'https://www.slot.ng/products/scanfrost-sfl100-eco-chest-freezer', 'slot', 'Slot', 'new'],
  ['Home & Kitchen', 'HISENSE WASHING MACHINE TOP LOADER 5KG SEMI AUTO WM-WSPA503', 155200, 'https://www.slot.ng/products/hisense-washing-machine-top-loader-5kg-semi-auto-wm-wspa503', 'slot', 'Slot', 'new'],
  ['Home & Kitchen', 'LONTOR RECHARGEABLE TABLE FAN CTL-CF087-4', 12700, 'https://www.slot.ng/products/lontor-rechargeable-table-fan-ctl-cf087-4', 'slot', 'Slot', 'new'],
  ['Home & Kitchen', 'HISENSE FREEZER 142L SILVER 180SH', 271800, 'https://www.slot.ng/products/hisense-freezer-142l-silver-180sh', 'slot', 'Slot', 'new'],
  ['Home & Kitchen', 'MAXI TABLE FAN 16" 40-17NB', 38400, 'https://www.slot.ng/products/maxi-table-fan-16-40-17nb', 'slot', 'Slot', 'new'],
  ['Computing', 'ROG XBOX ALLY RC73YA-NH004W (AMD RYZEN Z2 A PROCESSOR/ 16GB LPDDR5X/512GB/7\'\' FHD/ AMD RADEON GRAPHICS / WIN11H)', 753300, 'https://www.slot.ng/products/rog-xbox-ally-rc73ya-nh004w-amd-ryzen-z2-a-processor-16gb-lpddr5x512gb7-fhd-amd-radi-on-graphics-win11h', 'slot', 'Slot', 'new'],
];

function buildProducts() {
  const products = [];
  const seen = new Map();
  for (const [category, title, price, url, platformId, platformName, condition] of LISTINGS) {
    const baseId = `${platformId}-2026-12-15-${slugify(title)}`;
    const n = (seen.get(baseId) || 0) + 1;
    seen.set(baseId, n);
    const id = n > 1 ? `${baseId}-${n}` : baseId;
    const brand = brandFrom(title);
    const isJiji = platformId === 'jiji';
    const offer = {
      platformId,
      platformName,
      currentPrice: price,
      originalPrice: null,
      discountPercentage: null,
      currency: 'NGN',
      productUrl: url,
      affiliateUrl: url,
      lastUpdated: DATE,
      inStock: true,
      condition,
      conditionNote: isJiji
        ? 'P2P listing on Jiji — inspect the item and seller before payment'
        : 'New retail listing — harvested from Slot 2026-12-15; confirm price & stock on the store page',
      rating: null,
      ratingCount: null,
      sellerNote: isJiji ? 'P2P seller; check seller ratings on the product page' : 'Official Slot listing',
      reviewQuality: 'unknown',
      sourceUrl: url,
    };
    products.push({
      id,
      name: title,
      description: `Live ${platformName} listing in ${category}, harvested 2026-12-15 — price as shown on the search page. Confirm final price, stock and delivery terms on the store's own product page before paying.`,
      category,
      brand,
      images: [IMAGE_BY_CATEGORY[category] || IMAGE_BY_CATEGORY['Electronics']],
      tags: [category, brand, platformName].filter(Boolean),
      specifications: { Source: `${platformName} (harvested 2026-12-15)`, Condition: condition === 'used' ? 'Used (P2P)' : 'New' },
      prices: [offer],
      bestPrice: offer,
      averagePrice: price,
    });
  }
  return products;
}

function mergeInto(products) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const urls = new Set(products.flatMap((p) => p.prices.map((o) => o.productUrl)));
  let added = 0;
  for (const np of buildProducts()) {
    if (byId.has(np.id)) continue;
    const url = np.prices[0].productUrl;
    if (urls.has(url)) continue;
    products.push(np);
    byId.set(np.id, np);
    urls.add(url);
    added += 1;
  }
  return added;
}

const seedPath = path.join(ROOT, 'lib', 'seed-data.json');
const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
const seedAdded = mergeInto(seed);
fs.writeFileSync(seedPath, JSON.stringify(seed, null, 2) + '\n', 'utf8');
console.log(`seed-data.json: +${seedAdded} products -> ${seed.length} total`);

const dbPath = path.join(ROOT, 'data', 'db.json');
if (fs.existsSync(dbPath)) {
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  db.products = db.products || [];
  const dbAdded = mergeInto(db.products);
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  console.log(`db.json: +${dbAdded} products -> ${db.products.length} total`);
}
