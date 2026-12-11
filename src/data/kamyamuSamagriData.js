// Authentic Pooja Samagri checklists extracted from the official Telugu Pooja Samagri PDF
// Scoped specifically for Kamyamu Homams & Sevas on the Kamyamu page
import { getKamyamuSamagriFromCloud, saveKamyamuSamagriToCloud } from '../utils/adminDataService';

export const KAMYAMU_SAMAGRI_STORAGE_KEY = 'srivari_kamyamu_samagri';

const COMMON_HOME_ITEMS = [
  { nameTe: 'దీపపుకుందులు', nameEn: 'Deepam Stands', qty: '2' },
  { nameTe: 'గంట, హారతి పళ్ళెము', nameEn: 'Bell & Harathi Plate', qty: '1+1' },
  { nameTe: 'నీళ్ళ బిందెలు', nameEn: 'Water Pots (Bindelu)', qty: '1' },
  { nameTe: 'ట్రేలు, తాంబాళాలు', nameEn: 'Trays & Brass Plates', qty: '2+2' },
  { nameTe: 'గిన్నెలు, గరిటెలు', nameEn: 'Bowls & Spoons', qty: '2+2' },
  { nameTe: 'గ్లాసులు, చెంబులు', nameEn: 'Glasses & Kalasams', qty: '1+1' },
  { nameTe: 'పంచపాత్ర, ఉద్ధరిణి', nameEn: 'Panchapatra & Uddharini', qty: '1+1' },
  { nameTe: 'చాకు, కత్తెర', nameEn: 'Knife & Scissors', qty: '1+1' },
  { nameTe: 'పీటలు, చాపలు', nameEn: 'Wooden Peetalu & Mats', qty: '2+2' }
];

// PDF Pages 15 & 16 — చండీ హోమము (Chandi Homam / Sata Chandi Homam)
const CHANDI_HOMAM_SAMAGRI = {
  titleTe: 'చండీ హోమము — పూజా సామగ్రి',
  titleEn: 'Chandi Homam — Pooja Samagri',
  sourcePage: 'PDF Pages 15–16',
  main: [
    { nameTe: 'పసుపు', nameEn: 'Turmeric (Pasupu)', qty: '1/4 కి' },
    { nameTe: 'కుంకుమ', nameEn: 'Kumkuma', qty: '1/4 కి' },
    { nameTe: 'అష్ట గంధం డబ్బా', nameEn: 'Ashta Gandham Box', qty: '1' },
    { nameTe: 'అగరు వత్తులు', nameEn: 'Agarbatti', qty: '2 ప్యా' },
    { nameTe: 'హారతి కర్పూరం', nameEn: 'Harathi Camphor', qty: '200 గ్రా' },
    { nameTe: 'ఖర్జూరాలు', nameEn: 'Dry Dates', qty: '1/4 కి' },
    { nameTe: 'బియ్యం', nameEn: 'Rice', qty: '11 కి' },
    { nameTe: 'తెల్ల వక్కలు', nameEn: 'White Betel Nuts', qty: '1/4 కి' },
    { nameTe: 'నల్ల వక్కలు', nameEn: 'Black Betel Nuts', qty: '1/4 కి' },
    { nameTe: 'వత్తులు', nameEn: 'Cotton Wicks', qty: '1 ప్యా' },
    { nameTe: 'నువ్వుల నూనె', nameEn: 'Sesame Oil', qty: '1 లీ' },
    { nameTe: 'ఎండు కుడుకలు', nameEn: 'Dry Coconut Halves', qty: '1 కి' },
    { nameTe: 'తేనె', nameEn: 'Honey', qty: '1/4 కి' },
    { nameTe: 'చక్కెర', nameEn: 'Sugar', qty: '1 కి' },
    { nameTe: 'దారపు బంతులు', nameEn: 'Sacred Thread Balls', qty: '2' },
    { nameTe: 'అగ్గి పెట్టెలు', nameEn: 'Matchboxes', qty: '2' },
    { nameTe: 'యవలు', nameEn: 'Barley (Yavalu)', qty: '1/4 కి' },
    { nameTe: 'తెల్ల నువ్వులు', nameEn: 'White Sesame Seeds', qty: '1/4 కి' },
    { nameTe: 'అత్తరు & పన్నీరు', nameEn: 'Attar & Rose Water', qty: '1 + 1' },
    { nameTe: 'గోధుమ పిండి', nameEn: 'Wheat Flour', qty: '1/2 కి' },
    { nameTe: 'సున్నం డబ్బా & సుగంధ తైలము', nameEn: 'Sunnam Box & Fragrant Oil', qty: '1 + 1' },
    { nameTe: 'ఖాజు & కిస్‌మిస్', nameEn: 'Cashews & Raisins', qty: '200 గ్రా + 100 గ్రా' },
    { nameTe: 'యాలకులు & లవంగాలు', nameEn: 'Cardamom & Cloves', qty: '50 గ్రా + 100 గ్రా' },
    { nameTe: 'పచ్చకర్పూరం', nameEn: 'Edible Camphor', qty: '50 గ్రా' },
    { nameTe: 'జాజికాయలు & జాపత్రి', nameEn: 'Nutmeg & Mace', qty: '10 + 20 గ్రా' },
    { nameTe: 'కుంకుమపువ్వు', nameEn: 'Saffron', qty: '1/2 గ్రా' },
    { nameTe: 'రక్త చందనము', nameEn: 'Red Sandalwood', qty: '200 గ్రా' },
    { nameTe: 'వట్టి వేళ్ళు & జాటామాంసి', nameEn: 'Vetiver Roots & Jatamansi', qty: '1/4 కి + 50 గ్రా' },
    { nameTe: 'సింధూరము & కస్తూరి', nameEn: 'Sindooram & Kasturi', qty: '100 గ్రా + 1 డబ్బా' },
    { nameTe: 'గుగ్గిలము & సాంబ్రాణి', nameEn: 'Guggilam & Sambrani', qty: '200 గ్రా + 200 గ్రా' },
    { nameTe: 'అద్దం, కాటుక, దువ్వెన, గాజులు', nameEn: 'Mirror, Kajal, Comb, Bangles', qty: '1 సెట్ + 1 డ' },
    { nameTe: 'చీరలు & తెల్ల లుంగీలు', nameEn: 'Sarees & White Lungis', qty: '2 + 2' },
    { nameTe: 'తెల్ల ఆవాలు & తెల్ల మిరియాలు', nameEn: 'White Mustard & White Pepper', qty: '100 గ్రా + 100 గ్రా' },
    { nameTe: 'గంధం చెక్క పొడి & ఇప్పపువ్వు', nameEn: 'Sandalwood Powder & Mahua Flowers', qty: '200 గ్రా + 200 గ్రా' },
    { nameTe: 'దీక్షా వస్త్రములు (9×5 సైజ్)', nameEn: 'Deeksha Vastrams (9×5)', qty: '6' },
    { nameTe: 'జాకెటు ముక్కలు & పట్టు బట్ట', nameEn: 'Blouse Pieces & Silk Cloth', qty: '21 + 1/2 మీ' },
    { nameTe: 'ఇత్తడి కలశం బిందె & రాగి చెంబులు', nameEn: 'Brass Kalasam & Copper Vessels', qty: '1 + 4' },
    { nameTe: 'రూపాయి బిళ్ళలు', nameEn: '1 Rupee Coins', qty: '101' },
    { nameTe: 'నవరత్నములు & పంచలోహాలు', nameEn: 'Navaratnas & Panchalohas', qty: '1 సెట్ + 1 సెట్' },
    { nameTe: 'బియ్యం పిండి & నవధాన్యాలు', nameEn: 'Rice Flour & Navadhanyalu', qty: '1/2 కి + 1 కి' },
    { nameTe: 'హవనం పొడి & పూర్ణాహుతి సామాగ్రి', nameEn: 'Havanam Powder & Purnahuti Set', qty: '1 కి + 1 సెట్' },
    { nameTe: 'సమిధలు & దర్భలు', nameEn: 'Samidhalu & Darbha Grass', qty: '2 బ్యాగులు + 1 కట్ట' },
    { nameTe: 'ఆవు నెయ్యి', nameEn: 'Pure Cow Ghee', qty: '3 కి' },
    { nameTe: 'పుట్ట మన్ను, ఇటుకలు, ఇసుక', nameEn: 'Anthill Soil, Bricks & Sand', qty: '2 కి + 100 + 2 గంప' },
    { nameTe: 'మట్టి కంచుళ్ళు & గురుగులు', nameEn: 'Clay Pots & Lamps', qty: '5 + 8' }
  ],
  fresh: [
    { nameTe: 'కొబ్బరి కాయలు', nameEn: 'Coconuts', qty: '25' },
    { nameTe: 'తమల పాకులు', nameEn: 'Betel Leaves', qty: '200' },
    { nameTe: 'అరటి పండ్లు', nameEn: 'Bananas', qty: '2 డ' },
    { nameTe: 'విడి పువ్వులు & పూలదండలు', nameEn: 'Loose Flowers & Garlands', qty: '3 కి + 5' },
    { nameTe: 'ఆవు పాలు & ఆవు పెరుగు', nameEn: 'Cow Milk & Curd', qty: '1 లీ + 1/2 లీ' },
    { nameTe: 'తులసి & మారేడు దళాలు', nameEn: 'Tulasi & Bilva Leaves', qty: 'కొన్ని' },
    { nameTe: 'గుమ్మడి పళ్ళు & బూడిద గుమ్మడికాయలు', nameEn: 'Pumpkins & Ash Gourd', qty: '2 + 1' },
    { nameTe: 'రకరకాల పండ్లు (జామ, దానిమ్మ, వెలగ, మారేడు, సంత్రా, ఆపిల్)', nameEn: 'Assorted Fruits (6 each)', qty: '3–6 రకాలు' },
    { nameTe: 'ద్రాక్ష & చెరుకు గడ ముక్కలు', nameEn: 'Grapes & Sugarcane Pieces', qty: '1/2 కి + 1 కి' },
    { nameTe: 'మామిడి, మేడి, మర్రి, రావి, జువ్వి ఆకులు', nameEn: 'Mango & Sacred Twig Leaves', qty: '5 కట్టలు + 4 కొమ్మలు' },
    { nameTe: 'కొబ్బరి బోండాలు & గరిక కట్టలు', nameEn: 'Tender Coconut & Durva Grass', qty: '1 + 5 కట్టలు' },
    { nameTe: 'ఆవు పంచకము, ఆవు పేడ, మేక ఎరువు', nameEn: 'Panchagavya & Goshala Items', qty: '1 గ్లాసు + కొద్దిగా' }
  ],
  home: COMMON_HOME_ITEMS
};

// PDF Page 28 — సుదర్శన హోమము (Sudarshana Homam / Sudarshana Narasimha Homam)
const SUDARSHANA_HOMAM_SAMAGRI = {
  titleTe: 'సుదర్శన హోమము — పూజా సామగ్రి',
  titleEn: 'Sudarshana Homam — Pooja Samagri',
  sourcePage: 'PDF Page 28',
  main: [
    { nameTe: 'పసుపు & కుంకుమ', nameEn: 'Turmeric & Kumkuma', qty: '200 గ్రా + 200 గ్రా' },
    { nameTe: 'గంధం & అగరువత్తులు', nameEn: 'Sandalwood Paste & Agarbatti', qty: '1 డబ్బా + 1 ప్యా' },
    { nameTe: 'కర్పూరం', nameEn: 'Camphor', qty: '200 గ్రా' },
    { nameTe: 'చీర & తెల్ల శెల్లాలు', nameEn: 'Saree & White Shawls', qty: '1 + 6' },
    { nameTe: 'జాకెట్ ముక్కలు', nameEn: 'Blouse Pieces', qty: '25' },
    { nameTe: 'ధోవతి, ఉత్తరీయం (9×5)', nameEn: 'Dhoti & Uttariyam (9×5)', qty: '6' },
    { nameTe: 'వక్కలు, పసుపుకొమ్ములు, ఖర్జూరాలు', nameEn: 'Betel Nuts, Turmeric Roots, Dates', qty: '250 గ్రా each' },
    { nameTe: 'ఇత్తడి కలశము (5 లీ) & రాగి చెంబులు (1 లీ)', nameEn: 'Brass Kalasam (5L) & Copper Pots (1L)', qty: '2 + 8' },
    { nameTe: 'తెల్ల నువ్వులు, మినపగొండు, గోధుమలు', nameEn: 'White Sesame, Black Gram, Wheat', qty: '2 కి each' },
    { nameTe: 'బెల్లం & పంచదార', nameEn: 'Jaggery & Sugar', qty: '2 కి + 1½ కి' },
    { nameTe: 'తేనె & మంచి నెయ్యి', nameEn: 'Honey & Pure Ghee', qty: '200 గ్రా + 1 కి' },
    { nameTe: 'ఆవు నెయ్యి', nameEn: 'Cow Ghee', qty: '3 కి' },
    { nameTe: 'కాజు, కిస్‌మిస్, బాదం', nameEn: 'Cashews, Raisins, Almonds', qty: '1/2 కి each' },
    { nameTe: 'రూపాయి కాయిన్స్', nameEn: '1 Rupee Coins', qty: '108' },
    { nameTe: 'వరిపిండి & బియ్యం', nameEn: 'Rice Flour & Rice', qty: '1 కి + 25 కి' },
    { nameTe: 'దారం బంతులు', nameEn: 'Thread Balls', qty: '3' },
    { nameTe: 'అటుకులు & వరిపేలాలు', nameEn: 'Flattened Rice & Puffed Paddy', qty: '1 కి + 100 గ్రా' },
    { nameTe: 'తెల్ల ఆవాలు & లవంగాలు', nameEn: 'White Mustard & Cloves', qty: '250 గ్రా + 250 గ్రా' },
    { nameTe: 'పచ్చ కర్పూరం, జాజికాయలు, జాపత్రి', nameEn: 'Edible Camphor, Nutmeg, Mace', qty: '50 గ్రా + 5 + 25 గ్రా' },
    { nameTe: 'పూర్ణాహుతి సెట్ & సమిధలు', nameEn: 'Purnahuti Set & Samidhalu', qty: '1 + 2 బ్యాగులు' },
    { nameTe: 'ఉత్తరేణి పుల్లలు & తామర గింజలు', nameEn: 'Uttareni Twigs & Lotus Seeds', qty: 'కొన్ని + 1/4 కి' },
    { nameTe: 'వత్తుల కట్ట, నువ్వుల నూనె, అగ్గిపెట్టె', nameEn: 'Wicks, Sesame Oil, Matchboxes', qty: '1 + 1/2 లీ + 2' },
    { nameTe: 'ఇత్తడి గిన్నెలు (1 కి, 1/2 కి)', nameEn: 'Brass Bowls (1kg & 500g)', qty: '1 + 3' },
    { nameTe: 'మట్టి గురుగులు & కంచుళ్ళు', nameEn: 'Clay Pots & Bowls', qty: '5 + 100' },
    { nameTe: 'గోధుమ పిండి, ఇటుకలు, ఇసుక', nameEn: 'Wheat Flour, Bricks & Sand', qty: '1/2 కి + 100 + 1/2 బ్యాగ్' }
  ],
  fresh: [
    { nameTe: 'కొబ్బరి కాయలు & కొబ్బరి బోండాలు', nameEn: 'Coconuts & Tender Coconuts', qty: '12 + 3' },
    { nameTe: 'ఆవుపాలు & పెరుగు', nameEn: 'Cow Milk & Curd', qty: '1/2 లీ + 1/4 కి' },
    { nameTe: 'పూల మాలలు & విడిపూలు', nameEn: 'Flower Garlands & Loose Flowers', qty: '5 మూ + 1/2 కి' },
    { nameTe: 'తమల పాకులు & అరటి పండ్లు', nameEn: 'Betel Leaves & Bananas', qty: '100 + 2 డ' },
    { nameTe: 'తామర పూలు', nameEn: 'Lotus Flowers', qty: '30' },
    { nameTe: 'బత్తాయి, సపోట, సేపు, సంత్రా పండ్లు', nameEn: 'Sweet Lime, Sapota, Apple, Orange', qty: '12 + 12 + 6 + 12' },
    { nameTe: 'పచ్చి ఖర్జూర & చెరుకు గడ ముక్కలు', nameEn: 'Fresh Dates & Sugarcane Pieces', qty: '1/4 కి + 1/4 కి' },
    { nameTe: 'గరిక కట్టలు, మామిడి కొమ్మలు, పంచ పల్లవములు', nameEn: 'Durva, Mango & Pancha Pallavalu', qty: '5 + 5 + 1 కట్ట' },
    { nameTe: 'మంచి వెన్న', nameEn: 'Fresh Butter', qty: '1 కి' }
  ],
  home: COMMON_HOME_ITEMS
};

// PDF Page 14 — సమగ్ర నవగ్రహ పూజ (హోమము) (Navagraha Shanti Homam)
const NAVAGRAHA_HOMAM_SAMAGRI = {
  titleTe: 'సమగ్ర నవగ్రహ పూజ (హోమము) — పూజా సామగ్రి',
  titleEn: 'Navagraha Shanti Homam — Pooja Samagri',
  sourcePage: 'PDF Page 14',
  main: [
    { nameTe: 'పసుపు & కుంకుమ', nameEn: 'Turmeric & Kumkuma', qty: '100 గ్రా + 100 గ్రా' },
    { nameTe: 'అష్ట గంధం & అగరు వత్తులు', nameEn: 'Ashta Gandham & Agarbatti', qty: '1 డ + 1 ప్యా' },
    { nameTe: 'హారతి కర్పూరం', nameEn: 'Harathi Camphor', qty: '100 గ్రా' },
    { nameTe: 'వక్కలు & ఖర్జూరాలు', nameEn: 'Betel Nuts & Dry Dates', qty: '200 గ్రా + 200 గ్రా' },
    { nameTe: 'బియ్యం', nameEn: 'Rice', qty: '11 కి' },
    { nameTe: 'హవనం పొడి', nameEn: 'Havanam Powder', qty: '1/2 కి' },
    { nameTe: 'వత్తులు & నువ్వుల నూనె', nameEn: 'Wicks & Sesame Oil', qty: '1 ప్యా + 1/2 కి' },
    { nameTe: 'ఆవు నెయ్యి', nameEn: 'Cow Ghee', qty: '1½ కి' },
    { nameTe: 'తేనె & చక్కెర', nameEn: 'Honey & Sugar', qty: '50 గ్రా + 1/4 కి' },
    { nameTe: 'దారపు బంతి, మార్వాడి దారం, అగ్గిపెట్టె', nameEn: 'Thread Ball, Marwadi Thread, Matchbox', qty: '1 each' },
    { nameTe: 'బియ్యం పిండి & వరిపేలాలు', nameEn: 'Rice Flour & Puffed Paddy', qty: '250 గ్రా + 100 గ్రా' },
    { nameTe: 'రూపాయి బిళ్ళలు', nameEn: '1 Rupee Coins', qty: '51' },
    { nameTe: 'రాగి చెంబులు & ఇత్తడి కలశం చెంబు', nameEn: 'Copper Vessels & Brass Kalasam', qty: '9 + 1' },
    { nameTe: 'పూర్ణాహుతి ద్రవ్యాలు', nameEn: 'Purnahuti Set', qty: '1 సెట్' },
    { nameTe: 'మట్టి గురుగులు & కంచుళ్ళు', nameEn: 'Clay Pots & Bowls', qty: '11 + 11' },
    { nameTe: 'నవగ్రహ సమిధలు & దర్భలు', nameEn: '9-Planet Samidhalu & Darbha', qty: '3 బంచులు + 1 కట్ట' },
    { nameTe: 'నవగ్రహ ధాన్యాలు (గోధుమలు, వడ్లు, కందులు, పెసలు, శనగలు, బొబ్బర్లు, నువ్వులు, మినుములు, ఉలవలు)', nameEn: '9 Navagraha Grains (separate)', qty: '1¼ కి each' },
    { nameTe: 'నవగ్రహ జాకెట్ ముక్కలు (ఎరుపు 3, తెలుపు 2, కాషాయం 1, ఆకుపచ్చ 1, పసుపుపచ్చ 2, నీలం 1, బూడిద 1, చీటి 1)', nameEn: '9-Color Navagraha Blouse Pieces', qty: '12 total' },
    { nameTe: 'నవధాన్యాలు (అన్ని కలిపి)', nameEn: 'Navadhanyalu (Mixed)', qty: '1/2 కి' },
    { nameTe: 'ధోతులు (9×5), తెల్ల లుంగీ, దొప్పలు, విస్తరాకులు', nameEn: 'Dhoti, Lungi, Leaf Cups & Plates', qty: '1 each' },
    { nameTe: 'ఇత్తడి గిన్నెలు (1/4 కి × 3, 1/2 కి × 1), ఇటుకలు, ఇసుక', nameEn: 'Brass Bowls, Bricks & Sand', qty: '4 + 40 + 1 గంప' }
  ],
  fresh: [
    { nameTe: 'కొబ్బరి కాయలు & కొబ్బరి బోండ', nameEn: 'Coconuts & Tender Coconut', qty: '15 + 1' },
    { nameTe: 'తమల పాకులు & అరటి పండ్లు', nameEn: 'Betel Leaves & Bananas', qty: '200 + 2 డ' },
    { nameTe: '5 రకాల పువ్వులు & పూలమాల', nameEn: '5 Varieties Flowers & Garland', qty: '1 కి + 5 మీ' },
    { nameTe: 'ఐదు రకాల పండ్లు', nameEn: '5 Varieties of Fruits', qty: 'ఈచ్ 5' },
    { nameTe: 'ఆవు పాలు & పెరుగు', nameEn: 'Cow Milk & Curd', qty: '1/2 లీ + 1/4 లీ' },
    { nameTe: 'గరిక కట్టలు & గుమ్మడికాయలు (బూడిద + పండు)', nameEn: 'Durva Grass & Pumpkins', qty: '4 కట్టలు + 2' },
    { nameTe: 'మామిడి, మర్రి, మేడి, రావి, జువ్వి కొమ్మలు', nameEn: 'Mango, Banyan, Fig, Peepal, Juvvi Twigs', qty: '5 + 2 + 2 + 2 + 2' }
  ],
  home: COMMON_HOME_ITEMS
};

// PDF Page 32 — రుద్రహవనము (Sri Rudra Homam)
const RUDRA_HOMAM_SAMAGRI = {
  titleTe: 'రుద్రహవనము — పూజా సామగ్రి',
  titleEn: 'Sri Rudra Homam — Pooja Samagri',
  sourcePage: 'PDF Page 32',
  main: [
    { nameTe: 'పసుపు & కుంకుమ', nameEn: 'Turmeric & Kumkuma', qty: '100 గ్రా + 100 గ్రా' },
    { nameTe: 'గంధము డబ్బా & విభూతి', nameEn: 'Sandalwood Box & Vibhuti', qty: '1 + 100 గ్రా' },
    { nameTe: 'వత్తులు, అగరువత్తులు, అగ్గిపెట్టె', nameEn: 'Wicks, Agarbatti, Matchbox', qty: '1 కట్ట + 1 ప్యా + 1' },
    { nameTe: 'నువ్వుల నూనె & ఆవు నెయ్యి', nameEn: 'Sesame Oil & Cow Ghee', qty: '1/2 లీ + 1 కి' },
    { nameTe: 'బియ్యం & వక్కలు', nameEn: 'Rice & Betel Nuts', qty: '3 కి + 100 గ్రా' },
    { nameTe: 'కర్పూరం & పచ్చ కర్పూరం', nameEn: 'Camphor & Edible Camphor', qty: '100 గ్రా + 20 గ్రా' },
    { nameTe: 'చక్కెర & తేనె', nameEn: 'Sugar & Honey', qty: '1 కి + 100 గ్రా' },
    { nameTe: 'మినపపప్పు, శనగపప్పు, తెల్ల నువ్వులు, గోధుమలు', nameEn: 'Black Gram, Bengal Gram, Sesame, Wheat', qty: '50 గ్రా each' },
    { nameTe: 'అత్తరు, పన్నీరు, గంగా జలము', nameEn: 'Attar, Rose Water, Ganga Jal', qty: '1 + 1 + 1' },
    { nameTe: 'రూపాయి బిళ్ళలు', nameEn: '1 Rupee Coins', qty: '21' },
    { nameTe: 'లవంగాలు, ఇలాచి, జాపత్రి, జాజికాయలు', nameEn: 'Cloves, Cardamom, Mace, Nutmeg', qty: '20 గ్రా each + 5' },
    { nameTe: 'కుంకుమపువ్వు', nameEn: 'Saffron', qty: '1 డ' },
    { nameTe: 'దర్భ కట్ట, దూది వస్త్రము, యజ్ఞోపవీతము', nameEn: 'Darbha, Cotton Cloth, Sacred Thread', qty: '1 each' },
    { nameTe: 'గోధుమరంగు లుంగీ & జాకెట్టు ముక్కలు', nameEn: 'Brown Lungi & Blouse Pieces', qty: '1 + 2' },
    { nameTe: 'సమిధలు, హవనం పొడి, పూర్ణాహుతి సెట్టు', nameEn: 'Samidhalu, Havanam Powder, Purnahuti Set', qty: '1 బ్యాగ్ + 1/4 కి + 1' },
    { nameTe: 'బియ్యం పిండి & నవధాన్యాలు', nameEn: 'Rice Flour & Navadhanyalu', qty: '1/4 కి + 1/2 కి' },
    { nameTe: 'ఇత్తడి గిన్నెలు (1/2 కి, 1/4 కి), ఇటుకలు, ఇసుక', nameEn: 'Brass Bowls, Bricks & Sand', qty: '1 + 3 + 40 + 1 గంప' }
  ],
  fresh: [
    { nameTe: 'కొబ్బరి కాయలు & కొబ్బరి బోండాలు', nameEn: 'Coconuts & Tender Coconut', qty: '15 + 1' },
    { nameTe: 'ఆవు పాలు & పెరుగు', nameEn: 'Cow Milk & Curd', qty: '1 లీ + 1/2 లీ' },
    { nameTe: 'పువ్వులు (5 రకాలు) & పూల దండలు', nameEn: '5 Varieties Flowers & Garlands', qty: '1/2 కి + 3' },
    { nameTe: 'తమల పాకులు & అరటి పండ్లు', nameEn: 'Betel Leaves & Bananas', qty: '100 + 2 డ' },
    { nameTe: '5 రకాల పండ్లు', nameEn: '5 Varieties of Fruits', qty: 'ఈచ్ 5' },
    { nameTe: 'మారేడుదళాలు & గరిక', nameEn: 'Bilva Leaves & Durva Grass', qty: '1/2 కి + 4 కట్టలు' },
    { nameTe: 'గోమూత్రం & గోమయం', nameEn: 'Gomutram & Gomayam', qty: '1 గ్లాసు + కొద్దిగా' },
    { nameTe: 'మామిడి, మర్రి, మేడి, రావి, జువ్వి కొమ్మలు', nameEn: 'Sacred 5-Tree Twigs', qty: '5 + 2 + 2 + 2 + 2' }
  ],
  home: COMMON_HOME_ITEMS
};

// PDF Page 31 — రుద్రాభిషేకము (Sri Rudra Abhishekam)
const RUDRA_ABHISHEKAM_SAMAGRI = {
  titleTe: 'రుద్రాభిషేకము — పూజా సామగ్రి',
  titleEn: 'Sri Rudra Abhishekam — Pooja Samagri',
  sourcePage: 'PDF Page 31',
  main: [
    { nameTe: 'పసుపు & కుంకుమ', nameEn: 'Turmeric & Kumkuma', qty: '50 గ్రా + 50 గ్రా' },
    { nameTe: 'గంధము డబ్బా & విభూతి', nameEn: 'Sandalwood Box & Vibhuti', qty: '1 + 50 గ్రా' },
    { nameTe: 'వత్తులు, అగరువత్తులు, అగ్గిపెట్టె', nameEn: 'Wicks, Agarbatti, Matchbox', qty: '1 కట్ట + 1 ప్యా + 1' },
    { nameTe: 'నువ్వుల నూనె', nameEn: 'Sesame Oil', qty: '1/4 లీ' },
    { nameTe: 'బియ్యము & వక్కలు', nameEn: 'Rice & Betel Nuts', qty: '3 కి + 100 గ్రా' },
    { nameTe: 'కర్పూరము', nameEn: 'Camphor', qty: '50 గ్రా' },
    { nameTe: 'ఆవు నెయ్యి, చక్కెర, తేనె', nameEn: 'Cow Ghee, Sugar, Honey', qty: '100 గ్రా + 1/4 కి + 100 గ్రా' },
    { nameTe: 'మినపపప్పు, శనగపప్పు, తెల్ల నువ్వులు, గోధుమలు', nameEn: 'Black Gram, Bengal Gram, Sesame, Wheat', qty: '25 గ్రా each' },
    { nameTe: 'అత్తరు & పన్నీరు', nameEn: 'Attar & Rose Water', qty: '1 + 1' },
    { nameTe: 'రూపాయి బిళ్ళలు & దొప్పలు', nameEn: '1 Rupee Coins & Leaf Cups', qty: '16 + 10' }
  ],
  fresh: [
    { nameTe: 'కొబ్బరి కాయలు', nameEn: 'Coconuts', qty: '5' },
    { nameTe: 'ఆవు పాలు & పెరుగు', nameEn: 'Cow Milk & Curd', qty: '1/2 లీ + 1/4 లీ' },
    { nameTe: 'విడి పువ్వులు & పూల దండలు', nameEn: 'Loose Flowers & Garlands', qty: '1/4 కి + 2 మీ' },
    { nameTe: 'తమల పాకులు & అరటి పండ్లు', nameEn: 'Betel Leaves & Bananas', qty: '50 + 1 డ' },
    { nameTe: '5 రకాల పండ్లు', nameEn: '5 Varieties of Fruits', qty: 'ఈచ్ 2' },
    { nameTe: 'మారేడుదళాలు & గరిక కట్టలు', nameEn: 'Bilva Leaves & Durva Grass', qty: '1/4 కి + 4 కట్టలు' },
    { nameTe: 'వట్టి వేళ్ళు & నైవేద్యము', nameEn: 'Vetiver Roots & Naivedyam', qty: '20 గ్రా + సిద్ధం' }
  ],
  home: COMMON_HOME_ITEMS
};

// PDF Page 9 — గణపతి హోమము (Lakshmi Ganapathi Homam)
const GANAPATHI_HOMAM_SAMAGRI = {
  titleTe: 'గణపతి హోమము — పూజా సామగ్రి',
  titleEn: 'Lakshmi Ganapathi Homam — Pooja Samagri',
  sourcePage: 'PDF Page 9',
  main: [
    { nameTe: 'పసుపు & కుంకుమ', nameEn: 'Turmeric & Kumkuma', qty: '100 గ్రా + 100 గ్రా' },
    { nameTe: 'అష్ట గంధం & అగరు వత్తులు', nameEn: 'Ashta Gandham & Agarbatti', qty: '1 డ + 1 ప్యా' },
    { nameTe: 'హారతి కర్పూరం', nameEn: 'Harathi Camphor', qty: '100 గ్రా' },
    { nameTe: 'వత్తులు, నువ్వుల నూనె, అగ్గిపెట్టెలు', nameEn: 'Wicks, Sesame Oil, Matchbox', qty: '1 కట్ట + 1/4 లీ + 1' },
    { nameTe: 'ఖర్జూరాలు, వక్కలు, బెల్లం', nameEn: 'Dates, Betel Nuts, Jaggery', qty: '100 గ్రా + 100 గ్రా + 1/4 కి' },
    { nameTe: 'ఆవు నెయ్యి, తేనె, చక్కెర', nameEn: 'Cow Ghee, Honey, Sugar', qty: '1 కి + 100 గ్రా + 1/2 కి' },
    { nameTe: 'బియ్యము & రూపాయి బిళ్ళలు', nameEn: 'Rice & 1 Rupee Coins', qty: '3 కి + 21' },
    { nameTe: 'తెల్ల లుంగీ, తెల్ల శెల్లా, జాకెటు ముక్కలు', nameEn: 'White Lungi, Shawl, Blouse Pieces', qty: '1 + 1 + 2' },
    { nameTe: 'హవనం పొడి, బియ్యం పిండి, పూర్ణాహుతి సెట్', nameEn: 'Havanam Powder, Rice Flour, Purnahuti Set', qty: '1/4 కి + 1/4 కి + 1' },
    { nameTe: 'దర్భలు, నవధాన్యాలు, సమిధలు', nameEn: 'Darbha, Navadhanyalu, Samidhalu', qty: '1 కట్ట + 1/4 కి + 3 బంచ్' },
    { nameTe: 'వరిపేలాలు, అటుకులు, తెల్ల నువ్వులు', nameEn: 'Puffed Paddy, Flattened Rice, White Sesame', qty: '100 గ్రా + 1/4 కి + 1/4 కి' },
    { nameTe: 'ఖాజు, కిస్‌మిస్, బాదామ్, కట్ మిశ్రి', nameEn: 'Cashews, Raisins, Almonds, Mishri', qty: '100 గ్రా / 50 గ్రా' },
    { nameTe: 'ఇత్తడి గిన్నెలు, గోధుమ పిండి, దొప్పలు', nameEn: 'Brass Bowls, Wheat Flour, Leaf Cups', qty: '3 + 1/4 కి + 1 ప్యా' },
    { nameTe: 'ఇటుకలు & ఇసుక', nameEn: 'Bricks & Sand', qty: '35 + 2 గంపలు' }
  ],
  fresh: [
    { nameTe: 'కొబ్బరి కాయలు & మామిడి కొమ్మలు', nameEn: 'Coconuts & Mango Leaves', qty: '5 + 1 కట్ట' },
    { nameTe: 'తమల పాకులు & నిమ్మ కాయలు', nameEn: 'Betel Leaves & Lemons', qty: '100 + 12' },
    { nameTe: 'ఆవు పాలు & పెరుగు', nameEn: 'Cow Milk & Curd', qty: '1/4 లీ + 1/4 లీ' },
    { nameTe: 'ఎర్రపుష్పాలు, విడి పువ్వులు, పూలమాల', nameEn: 'Red Flowers, Loose Flowers, Garland', qty: 'కొన్ని + 1/4 కి + 4 మూ' },
    { nameTe: 'వెలగపండ్లు, అరటి పండ్లు, పచ్చి ఖర్జూర', nameEn: 'Wood Apples, Bananas, Fresh Dates', qty: '2 + 1 డ + 100 గ్రా' },
    { nameTe: 'చెరుకు గడ ముక్కలు & గరిక కట్టలు', nameEn: 'Sugarcane Pieces & Durva Grass', qty: '1/4 కి + 4' }
  ],
  home: COMMON_HOME_ITEMS
};

// PDF Page 33 — పూజ, అభిషేకము, హోమము (General Kamyamu Homams & Abhishekam)
const GENERAL_HOMAM_SAMAGRI = {
  titleTe: 'పూజ, అభిషేకము, హోమము — పూజా సామగ్రి',
  titleEn: 'Sacred Homam & Pooja — Pooja Samagri',
  sourcePage: 'PDF Page 33',
  main: [
    { nameTe: 'పసుపు & కుంకుమ', nameEn: 'Turmeric & Kumkuma', qty: '150 గ్రా + 150 గ్రా' },
    { nameTe: 'అష్ట గంధం & అగరు వత్తులు', nameEn: 'Ashta Gandham & Agarbatti', qty: '1 డ + 1 ప్యా' },
    { nameTe: 'హారతి కర్పూరం', nameEn: 'Harathi Camphor', qty: '50 గ్రా' },
    { nameTe: 'వక్కలు, ఖర్జూరాలు, పసుపు కొమ్ములు', nameEn: 'Betel Nuts, Dates, Turmeric Roots', qty: '100 గ్రా each' },
    { nameTe: 'కొబ్బరి కుడుకలు', nameEn: 'Dry Coconut Halves', qty: '1/2 కి' },
    { nameTe: 'వత్తులు, నువ్వుల నూనె, ఆవు నెయ్యి', nameEn: 'Wicks, Sesame Oil, Cow Ghee', qty: '1 ప్యా + 1/2 లీ + 1/2 లీ' },
    { nameTe: 'తేనె & చక్కెర', nameEn: 'Honey & Sugar', qty: '50 గ్రా + 1½ కి' },
    { nameTe: 'దారపు బంతి, అగ్గిపెట్టె, బియ్యము', nameEn: 'Thread Ball, Matchbox, Rice', qty: '1 + 1 + 5 కి' },
    { nameTe: 'రూపాయి బిళ్ళలు', nameEn: '1 Rupee Coins', qty: '16' },
    { nameTe: 'తెల్ల లుంగీ, శెల్లాలు, జాకెట్ ముక్కలు', nameEn: 'White Lungi, Shawls, Blouse Pieces', qty: '1 + 2 + 5' },
    { nameTe: 'రాగి చెంబు (1 లీ), ఇత్తడి గ్లాసులు, గిన్నెలు', nameEn: 'Copper Pot, Brass Glasses & Bowls', qty: '1 + 3 + 4' },
    { nameTe: 'నవధాన్యాలు (అన్ని కలిపి)', nameEn: 'Navadhanyalu (Mixed)', qty: '1/2 కి' },
    { nameTe: 'గోధుమ రవ్వ, బెల్లం ముక్క, వరిపేలాలు', nameEn: 'Wheat Rava, Jaggery, Puffed Paddy', qty: '1¼ కి + 1 + 50 గ్రా' },
    { nameTe: 'ఖాజు, కిస్‌మిస్, సార పలుకులు', nameEn: 'Cashews, Raisins, Chironji', qty: '50 గ్రా each' },
    { nameTe: 'హవనం పొడి, పూర్ణాహుతి సెట్, సమిధలు, దర్భకట్టలు', nameEn: 'Havanam Powder, Purnahuti Set, Samidhalu, Darbha', qty: '1/4 కి + 1 + 3 బంచులు + 1' },
    { nameTe: 'బియ్యంపిండి, గోధుమపిండి, ఇటుకలు, ఇసుక', nameEn: 'Rice Flour, Wheat Flour, Bricks, Sand', qty: '200 గ్రా + 1/4 కి + 35 + 1 గంప' }
  ],
  fresh: [
    { nameTe: 'కొబ్బరి కాయలు & కొబ్బరి బోండాలు', nameEn: 'Coconuts & Tender Coconut', qty: '15 + 1' },
    { nameTe: 'పండ్ల రసాలు (5 రకాలు) & చెరుకు రసము', nameEn: '5 Fruit Juices & Sugarcane Juice', qty: 'ఈచ్ 1 గ్లాస్' },
    { nameTe: 'మామిడి కొమ్మలు & నిమ్మ కాయలు', nameEn: 'Mango Leaves & Lemons', qty: 'కొన్ని + 24' },
    { nameTe: 'తమల పాకులు, ఆవు పాలు, పెరుగు', nameEn: 'Betel Leaves, Cow Milk, Curd', qty: '100 + 1½ లీ + 1/2 లీ' },
    { nameTe: 'పువ్వులు & పూలమాల', nameEn: 'Flowers & Garlands', qty: '1/2 కి + 4 మూ' },
    { nameTe: 'అరటి పండ్లు & ఐదు రకాల పండ్లు', nameEn: 'Bananas & 5 Varieties Fruits', qty: '2 డ + ఈచ్ 5' },
    { nameTe: 'అరటి మొక్కలు, గరిక కట్టలు, గోమూత్రం, గోమయం', nameEn: 'Banana Plants, Durva, Gomutram, Gomayam', qty: '4 + 4 + 1 గ్లాసు + కొద్దిగా' }
  ],
  home: COMMON_HOME_ITEMS
};

export function getDefaultKamyamuSamagri(serviceName = '') {
  const s = String(serviceName || '').toLowerCase();

  if (s.includes('chandi') || s.includes('చండీ')) {
    return CHANDI_HOMAM_SAMAGRI;
  }
  if (s.includes('sudarshana') || s.includes('సుదర్శన')) {
    return SUDARSHANA_HOMAM_SAMAGRI;
  }
  if (s.includes('navagraha') || s.includes('నవగ్రహ')) {
    return NAVAGRAHA_HOMAM_SAMAGRI;
  }
  if (s.includes('abhishekam') || s.includes('రుద్రాభిషేకం')) {
    if (s.includes('pasupatha') || s.includes('పాశుపత')) {
      return GENERAL_HOMAM_SAMAGRI;
    }
    return RUDRA_ABHISHEKAM_SAMAGRI;
  }
  if (s.includes('rudra') || s.includes('రుద్ర')) {
    return RUDRA_HOMAM_SAMAGRI;
  }
  if (s.includes('ganapathi') || s.includes('గణపతి')) {
    return GANAPATHI_HOMAM_SAMAGRI;
  }

  return GENERAL_HOMAM_SAMAGRI;
}

export function getStoredKamyamuSamagriMap() {
  try {
    const raw = localStorage.getItem(KAMYAMU_SAMAGRI_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getKamyamuSamagriForAdmin(homam) {
  const map = getStoredKamyamuSamagriMap();
  const idKey = homam?.id;
  if (idKey && map[idKey]) {
    return map[idKey];
  }
  return getDefaultKamyamuSamagri(homam?.name || homam?.teluguName || '');
}

export async function saveKamyamuSamagriForHomam(homam, samagriData) {
  if (!homam?.id) return null;
  const map = getStoredKamyamuSamagriMap();
  const entry = {
    ...samagriData,
    homamName: homam.name || '',
    homamNameTe: homam.teluguName || '',
    main: Array.isArray(samagriData.main) ? samagriData.main : [],
    fresh: Array.isArray(samagriData.fresh) ? samagriData.fresh : [],
    home: Array.isArray(samagriData.home) ? samagriData.home : []
  };
  map[homam.id] = entry;
  localStorage.setItem(KAMYAMU_SAMAGRI_STORAGE_KEY, JSON.stringify(map));
  window.dispatchEvent(new Event('srivari-samagri-updated'));
  try {
    await saveKamyamuSamagriToCloud(map);
  } catch {
    // Saved locally even if Firebase is not configured
  }
  return entry;
}

export async function resetKamyamuSamagriForHomam(homam) {
  if (!homam?.id) return null;
  const map = getStoredKamyamuSamagriMap();
  delete map[homam.id];
  localStorage.setItem(KAMYAMU_SAMAGRI_STORAGE_KEY, JSON.stringify(map));
  window.dispatchEvent(new Event('srivari-samagri-updated'));
  try {
    await saveKamyamuSamagriToCloud(map);
  } catch {
    // Ignore cloud error
  }
  return getDefaultKamyamuSamagri(homam?.name || homam?.teluguName || '');
}

export async function syncKamyamuSamagriFromCloud() {
  try {
    const cloud = await getKamyamuSamagriFromCloud();
    if (cloud && typeof cloud === 'object') {
      const merged = { ...getStoredKamyamuSamagriMap(), ...cloud };
      localStorage.setItem(KAMYAMU_SAMAGRI_STORAGE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new Event('srivari-samagri-updated'));
      return merged;
    }
  } catch {
    // Ignore cloud error
  }
  return getStoredKamyamuSamagriMap();
}

export function getKamyamuSamagri(serviceName = '') {
  const s = String(serviceName || '').toLowerCase();
  const map = getStoredKamyamuSamagriMap();

  for (const [idKey, val] of Object.entries(map)) {
    if (!val) continue;
    const idNorm = idKey.toLowerCase().replace(/-/g, ' ');
    const enNorm = String(val.homamName || '').replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
    const teNorm = String(val.homamNameTe || '').trim().toLowerCase();
    if (
      (idNorm && s.includes(idNorm)) ||
      (enNorm && s.includes(enNorm)) ||
      (teNorm && s.includes(teNorm))
    ) {
      return val;
    }
  }

  return getDefaultKamyamuSamagri(serviceName);
}

