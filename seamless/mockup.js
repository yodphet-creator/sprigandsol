// Photo mockups. The photo is real; only the colour of the product's surface changes.
// All coordinates are pixels of the photo. Each photo sits in photo-<id>.js and is fetched when first needed;
// SMALL (photos-small.js) holds ready-cropped copies, 260 px wide, for the list. Remake one after changing its crop, heal or clone.
//   crop   part of the photo to show        tile   size of one pattern tile on the photo
//   parts  areas to print: poly = outline, uv = how the pattern lies on it
//   white  brightness of the bare surface   depth  how strongly folds and shadows show
//   heal   boxes to clean before use (logos, embossed text)
//   holes  shapes inside a part that stay unprinted (ribbon, sticker, camera)
//   chroma, dark  [from, to]: fade the print out on coloured / dark things lying on top
//   bg     how to recolour the backdrop: white = its brightness, keep = groups of outlines
//          to leave alone (even-odd, so a second outline cuts a hole), chroma = skip coloured things,
//          skip(r,g,b) = 1 for props that keep their own colour, area = only recolour inside these
//   tint   colour of the light in the photo, laid over the print
//   cords  [width, points]: strings and stems over the print, left unprinted
const arc = (cx, r, y, b, x0, x1, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
  const x = x0 + (x1 - x0) * i / n;
  return [x, y + b * Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2))];
});

const disc = (x, y, r) => Array.from({ length: 20 }, (_, i) => [x + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10)]);
const FERNS = [[[362, 1008], [392, 1015], [422, 1026], [459, 1039], [492, 1056], [557, 1100], [550, 1111], [520, 1104], [480, 1082], [446, 1070], [400, 1064], [378, 1050], [362, 1040]], [[362, 1102], [420, 1110], [537, 1118], [500, 1134], [420, 1146], [362, 1147]],
  [[836, 1429], [847, 1412], [874, 1394], [902, 1384], [938, 1382], [991, 1380], [1034, 1384], [1063, 1389], [1102, 1391], [1141, 1384], [1177, 1378], [1199, 1373], [1199, 1462], [1163, 1469], [1141, 1455], [1113, 1441], [1077, 1439], [1041, 1439], [1024, 1448], [995, 1462], [956, 1475], [927, 1484], [899, 1477], [872, 1466], [902, 1467], [945, 1471], [981, 1459], [999, 1434], [970, 1419], [941, 1416], [909, 1407], [870, 1409], [849, 1414]]];
const MUG = { cx: 1003, r: 356, top: 868, bt: 62, bot: 1640, bb: 84 };

const MOCKUPS = [
  { id: 'warmpillow', warm: 1, th: 'หมอนบนผ้าน้ำตาล', by: 'UC2M_SdOUUA', crop: [170, 300, 1480, 1480], tile: 620, white: 226, depth: 1.5, push: 16,
    bg: { white: 178, max: 1.4, keep: [], skip: (r, g, b) => ramp(g - r, [-22, -8]) },
    parts: [{ rot: -.3, poly: [[238, 679], [296, 671], [360, 674], [427, 674], [519, 660], [663, 630], [838, 575], [998, 519], [1101, 484], [1189, 435], [1245, 400], [1301, 368], [1339, 352], [1349, 376], [1353, 440], [1369, 543], [1377, 639], [1405, 735], [1425, 815], [1456, 910], [1476, 990], [1508, 1086], [1540, 1166], [1575, 1245], [1612, 1264], [1644, 1296], [1685, 1338], [1676, 1349], [1604, 1379], [1556, 1386], [1500, 1394], [1397, 1414], [1301, 1429], [1173, 1466], [1109, 1489], [998, 1525], [902, 1572], [806, 1615], [742, 1620], [679, 1668], [599, 1711], [577, 1716], [570, 1700], [580, 1580], [564, 1509], [577, 1445], [554, 1373], [527, 1285], [503, 1197], [474, 1126], [439, 1046], [404, 966], [395, 918], [360, 870], [328, 815], [299, 767], [264, 719]] }] },
  { id: 'tissue', warm: 1, th: 'กล่องห่อกระดาษ', by: 'H3JKp4jm65A', crop: [63, 470, 1270, 1270], tile: 480, white: 226, depth: 1.25, push: 16,
    bg: { white: 92, max: 1.2, keep: [], area: [[[0, 1010], [150, 1050], [216, 1191], [680, 1922], [1333, 1632], [1333, 2000], [0, 2000]], [[1122, 440], [1160, 468], [1333, 668], [1333, 440]]], skip: (r, g, b) => 1 - ramp((r - g) / (r + 1), [.2, .32]) },
    parts: [
      { rot: -.5, poly: [[442, 708], [600, 655], [974, 524], [1029, 514], [1064, 528], [1112, 563], [1333, 812], [1333, 1438], [1223, 1475], [1167, 1510], [1078, 1510], [1029, 1503], [946, 1420], [863, 1309], [794, 1233], [649, 1026], [566, 880], [500, 770]], holes: [[[531, 1089], [762, 990], [903, 1178], [677, 1279]]] },
      { rot: -.44, dark: [70, 105], poly: [[442, 712], [500, 772], [566, 882], [649, 1028], [794, 1235], [863, 1311], [946, 1422], [1029, 1505], [1048, 1556], [960, 1590], [740, 1680], [718, 1672], [560, 1440], [408, 1212], [330, 1090], [365, 1060], [395, 1005], [392, 992], [340, 1012], [300, 1030], [272, 985], [300, 960], [335, 955], [300, 920], [325, 890], [360, 880], [385, 850], [394, 840], [385, 822], [365, 790], [385, 765], [420, 750]], holes: [[[531, 1089], [762, 990], [903, 1178], [677, 1279]]] }] },
  { id: 'twinebox', warm: 1, th: 'กล่องผูกเชือก', by: 'l6A1CggyaS4', crop: [40, 400, 1330, 1330], tile: 460, white: 172, depth: 1.1, push: 0,
    bg: { white: 118, max: 1.6, keep: [] },
    parts: [{ rot: -.18, poly: [[205, 565], [161, 597], [152, 663], [266, 1087], [412, 1642], [507, 1675], [361, 1142], [281, 838]], cords: [[18, [[259, 1130], [354, 1130], [383, 1125]]]] }, { quadPts: [[205, 565], [916, 434], [1183, 1422], [507, 1675]], quad: 1155, ratio: .64, poly: [[205, 565], [573, 488], [916, 434], [1055, 926], [1183, 1422], [880, 1539], [507, 1675], [361, 1142], [281, 838]],
      cords: [[16, [[507, 505], [580, 491], [631, 663], [701, 897], [722, 966]]], [16, [[259, 1130], [354, 1130], [558, 1079], [751, 1028], [894, 992], [1062, 952]]], [16, [[763, 1021], [777, 962], [814, 919], [850, 908], [877, 933], [858, 977], [792, 1013]]], [16, [[741, 1043], [675, 1072], [639, 1116], [631, 1160], [653, 1203], [682, 1214], [712, 1189], [733, 1130], [748, 1050]]], [18, [[719, 962], [748, 1028], [799, 1247], [877, 1547]]], [16, [[763, 1043], [785, 1130], [850, 1233], [909, 1291], [912, 1357]]], [16, [[777, 1035], [836, 1072], [887, 1145], [916, 1262], [931, 1364], [967, 1474]]]] }] },
  { id: 'runner', warm: 1, th: 'ผ้าพาดขอบโต๊ะ', by: 'c9OQKDDHLpQ', crop: [0, 980, 1420, 1420], tile: 470, white: 206, depth: .95, push: 12,
    bg: { white: 222, max: 1.12, keep: [[[[1140, 905], [1185, 905], [1190, 980], [1195, 1460], [1100, 1460], [1125, 1000]]]], area: [[[0, 700], [1600, 700], [1600, 1290], [1000, 1330], [900, 1290], [640, 1262], [560, 1272], [480, 1305], [410, 1310], [400, 1345], [270, 1370], [262, 1440], [0, 1440]], [[619, 2226], [1171, 2371], [1200, 2400], [590, 2400]]], skip: (r, g, b) => ramp(spread(r, g, b), [46, 66]) },
    parts: [{ fold: { at: [645, 2040], f: 5160, a: [-.761, -.075, .645], top: [.649, -.088, .756], hang: [-.15, .994, .115], flip: -1 },
      poly: [[0, 1447], [60, 1455], [150, 1440], [200, 1425], [255, 1440], [294, 1447], [294, 1545], [226, 1551], [177, 1563], [147, 1583], [150, 1604], [182, 1630], [236, 1652], [295, 1658], [344, 1671], [393, 1688], [442, 1703], [491, 1703], [530, 1695], [565, 1698], [597, 1712], [638, 1705], [688, 1695], [756, 1685], [815, 1679], [884, 1681], [982, 1693], [1021, 1703], [1064, 1717], [1143, 1771], [1200, 1800], [1243, 1831], [1266, 1846], [1200, 1879], [1114, 1903], [1000, 1936], [886, 1964], [771, 1997], [700, 2021], [660, 2040], [643, 2071], [633, 2143], [614, 2243], [588, 2410], [-9, 2410]],
      cords: [[13, [[-10, 1463], [60, 1468], [150, 1482], [230, 1500], [300, 1505]]]] }] },
  { id: 'peachcard', warm: 1, th: 'การ์ดกับซองพีช', by: '_j_wGc2iJB8', crop: [420, 20, 1313, 1313], tile: 470, white: 226, depth: 1.2, push: 0,
    bg: { white: 196, max: 1.3, keep: [[[[593, 331], [597, 282], [818, 48], [1630, 48], [1658, 113], [1686, 190], [1763, 893], [1307, 970], [998, 1237], [731, 1089], [647, 626]]]] },
    parts: [{ quad: 688, ratio: 1.43, poly: [[498, 766], [1232, 106], [1689, 622], [956, 1269]] }] },
  { id: 'ribbongift', warm: 1, th: 'ของขวัญผูกโบ', by: 'bz88YOWQepI', crop: [0, 760, 1540, 1540], tile: 560, white: 128, depth: .95, push: 0,
    parts: [{ rot: .49, dark: [66, 98], grow: 9, poly: [[0, 1228], [476, 806], [640, 740], [1150, 868], [1390, 962], [1600, 1036], [1600, 1290], [1196, 1956], [1213, 2240], [80, 1624], [0, 1453]],
      holes: [[[1132, 881], [1240, 910], [989, 1151], [899, 1111]],
        [[514, 1111], [620, 1034], [845, 1147], [805, 1004], [827, 966], [949, 993], [908, 1138], [953, 1149], [1000, 1190], [998, 1230], [971, 1248], [881, 1257], [836, 1237], [680, 1396], [512, 1399], [683, 1219], [791, 1192], [629, 1151]],
        [[606, 1399], [719, 1390], [745, 1370], [548, 1624], [541, 1714], [640, 1945], [541, 1894], [447, 1615], [458, 1561]]] }] },
  { id: 'leatherpillow', warm: 1, th: 'หมอนบนโซฟาหนัง', by: 'suiLIbcQiI8', crop: [560, 0, 899, 899], tile: 400, white: 190, depth: 1.1, push: 10,
    bg: { white: 88, max: 1.9, keep: [], skip: (r, g, b) => 1 - ramp(r - b, [30, 60]) },
    parts: [{ rot: .4, poly: [[756, -5], [737, 62], [707, 161], [683, 259], [661, 335], [634, 370], [625, 404], [596, 433], [576, 442], [567, 460], [596, 501], [754, 564], [799, 589], [884, 622], [973, 670], [1064, 723], [1125, 674], [1196, 623], [1241, 585], [1254, 500], [1286, 420], [1321, 326], [1348, 272], [1384, 237], [1397, 179], [1420, 152], [1433, 89], [1466, 40], [1467, 13], [1446, 12], [1357, 18], [1277, 8], [1179, -5]] }] },
  { id: 'forestpillow', warm: 1, th: 'หมอนคู่ริมป่า', by: 'SDtMuFYjM9A', crop: [20, 780, 1560, 1560], tile: 560, white: 160, depth: 1.2, push: 14, tint: [1, .95, .87],
    parts: [{ rot: -.2, poly: [[85, 1221], [108, 1209], [163, 1213], [218, 1227], [314, 1224], [396, 1211], [492, 1195], [601, 1180], [642, 1156], [676, 1139], [710, 1150], [727, 1183], [745, 1245], [765, 1299], [783, 1343], [758, 1364], [720, 1393], [697, 1397], [560, 1424], [492, 1435], [399, 1440], [357, 1451], [409, 1539], [478, 1642], [526, 1717], [581, 1792], [642, 1854], [680, 1878], [615, 1922], [519, 1963], [423, 2004], [389, 2015], [334, 2019], [330, 2011], [344, 1999], [334, 1936], [330, 1897], [303, 1840], [292, 1765], [275, 1744], [286, 1703], [238, 1648], [221, 1580], [211, 1512], [197, 1457], [193, 1423], [156, 1354], [122, 1286]] }, { rot: .75, poly: [[758, 1391], [720, 1393], [752, 1368], [806, 1331], [868, 1308], [888, 1286], [970, 1231], [1032, 1194], [1073, 1178], [1094, 1238], [1135, 1334], [1173, 1419], [1174, 1439], [1155, 1440], [1094, 1425], [998, 1402], [888, 1379]] }, { rot: .3, poly: [[357, 1451], [399, 1440], [492, 1435], [560, 1424], [697, 1397], [758, 1391], [888, 1379], [998, 1402], [1094, 1425], [1155, 1440], [1174, 1439], [1170, 1460], [1168, 1483], [1244, 1509], [1300, 1555], [1340, 1601], [1360, 1637], [1388, 1662], [1408, 1670], [1463, 1709], [1504, 1736], [1551, 1759], [1490, 1772], [1422, 1780], [1388, 1806], [1354, 1821], [1333, 1836], [1230, 1884], [1135, 1936], [1053, 1980], [984, 2018], [936, 2025], [895, 2038], [861, 2034], [827, 2018], [752, 1988], [731, 1963], [717, 1925], [683, 1881], [642, 1854], [581, 1792], [526, 1717], [478, 1642], [409, 1539]] }] },
  { id: 'rattanpillow', warm: 1, th: 'หมอนบนเก้าอี้หวาย', by: 'YckKVuyey-4', crop: [440, 90, 880, 880], tile: 330, white: 176, depth: .82, push: 8, tint: [1, .98, .94],
    parts: [{ rot: .03, poly: [[859, 289], [876, 287], [898, 301], [944, 317], [996, 327], [1048, 334], [1100, 336], [1146, 330], [1192, 321], [1231, 317], [1260, 316], [1259, 348], [1247, 380], [1246, 424], [1198, 450], [1159, 471], [1120, 494], [1065, 512], [1069, 552], [1009, 548], [957, 542], [905, 538], [866, 530], [822, 519], [825, 488], [830, 436], [833, 390], [843, 338], [850, 305]] }, { rot: .2, light: 1.12, poly: [[646, 434], [661, 437], [680, 450], [700, 469], [722, 485], [755, 499], [794, 511], [827, 519], [866, 530], [905, 538], [957, 542], [1009, 548], [1065, 552], [1067, 605], [1061, 644], [1059, 690], [1050, 725], [1045, 740], [1030, 775], [1026, 800], [1016, 845], [1016, 870], [1008, 898], [992, 912], [960, 897], [925, 885], [895, 866], [850, 850], [780, 825], [720, 803], [660, 785], [600, 766], [567, 745], [563, 712], [580, 683], [592, 631], [605, 585], [618, 533], [630, 494], [638, 455]] }] },
  { id: 'goldpillow', warm: 1, th: 'หมอนในแสงเย็น', by: '-6eyMELS8oE', crop: [533, 0, 1067, 1067], tile: 470, white: 208, depth: 1.05, push: 8, tint: [1, .87, .62],
    parts: [{ rot: -.12, poly: [[781, 157], [796, 142], [819, 129], [882, 131], [943, 127], [1034, 109], [1104, 101], [1130, 98], [1147, 106], [1155, 131], [1170, 150], [1187, 111], [1206, 86], [1241, 51], [1281, 15], [1299, -5], [1501, -5], [1499, 61], [1496, 111], [1489, 202], [1485, 303], [1481, 394], [1484, 455], [1482, 536], [1489, 576], [1487, 612], [1479, 637], [1428, 672], [1347, 713], [1266, 748], [1185, 794], [1104, 849], [1047, 883], [1024, 860], [993, 809], [953, 758], [907, 698], [860, 642], [859, 587], [852, 526], [831, 465], [826, 404], [806, 344], [796, 293], [789, 243], [778, 238], [783, 217], [793, 202]] }] },
  { id: 'candlepillow', warm: 1, th: 'หมอนกับเทียนหอม', by: 'WUAQL6301UE', crop: [120, 420, 1480, 1480], tile: 600, white: 226, depth: 1.25, push: 10,
    bg: { white: 215, max: 1.15, keep: [], area: [[[0, 0], [1600, 0], [1600, 765], [1510, 745], [1350, 728], [1100, 730], [900, 735], [650, 745], [590, 800], [400, 790], [190, 835], [230, 1000], [200, 1080], [0, 1090]]], skip: (r, g, b) => Math.max(ramp(g - b, [2, 12]), 1 - ramp(g, [95, 150])) },
    parts: [{ rot: .08, poly: [[196, 863], [206, 835], [251, 835], [320, 843], [374, 851], [382, 857], [405, 897], [425, 977], [437, 1056], [447, 1136], [459, 1216], [468, 1290], [459, 1364], [451, 1444], [443, 1513], [445, 1610], [388, 1614], [331, 1610], [299, 1587], [291, 1553], [314, 1524], [348, 1507], [325, 1456], [314, 1376], [314, 1319], [299, 1262], [285, 1193], [283, 1136], [268, 1068], [246, 999], [211, 925]] }, { rot: -.03, poly: [[373, 817], [382, 806], [417, 802], [462, 809], [525, 823], [616, 833], [707, 836], [799, 831], [890, 822], [981, 819], [1072, 817], [1152, 806], [1221, 789], [1283, 776], [1312, 776], [1317, 806], [1310, 863], [1300, 920], [1296, 1011], [1289, 1091], [1291, 1148], [1297, 1239], [1304, 1330], [1312, 1410], [1323, 1467], [1335, 1510], [1312, 1517], [1295, 1535], [1292, 1575], [1243, 1598], [1198, 1632], [1178, 1655], [1072, 1659], [958, 1661], [867, 1670], [776, 1676], [707, 1681], [616, 1697], [536, 1710], [468, 1716], [428, 1713], [405, 1701], [409, 1672], [425, 1644], [453, 1634], [445, 1581], [443, 1513], [451, 1444], [459, 1364], [468, 1290], [459, 1216], [447, 1136], [437, 1056], [425, 977], [405, 897], [382, 857]] }] },
  { id: 'coffeepillow', warm: 1, th: 'หมอนกับกาแฟ', by: 'rf3u4jac6go', crop: [0, 0, 1500, 1500], tile: 600, white: 240, depth: 2.1, push: 14,
    bg: { white: 222, max: 1.12, chroma: [14, 26], keep: [[[[0, 0], [350, 0], [560, 100], [270, 600], [0, 460]]], [disc(165, 825, 125)], [disc(290, 870, 45)]] },
    parts: [{ poly: [[323, 333], [350, 329], [403, 341], [455, 354], [514, 365], [607, 371], [701, 375], [759, 375], [809, 383], [888, 378], [1004, 370], [1086, 362], [1156, 344], [1215, 322], [1250, 320], [1267, 379], [1256, 414], [1219, 473], [1218, 525], [1211, 607], [1207, 701], [1207, 794], [1216, 864], [1224, 958], [1229, 1016], [1248, 1086], [1273, 1151], [1297, 1203], [1301, 1250], [1287, 1271], [1262, 1280], [1203, 1274], [1133, 1259], [1040, 1244], [958, 1230], [899, 1226], [794, 1231], [701, 1231], [666, 1225], [572, 1235], [502, 1242], [455, 1255], [397, 1273], [338, 1273], [313, 1252], [310, 1226], [327, 1191], [341, 1145], [362, 1110], [373, 1040], [379, 934], [382, 806], [378, 666], [373, 572], [356, 514], [348, 444], [338, 385]] }] },
  { id: 'leafpillow', warm: 1, th: 'หมอนกับใบยูคาลิปตัส', by: 'BlPj9WDIVlA', crop: [100, 200, 1400, 1400], tile: 620, white: 232, depth: 1.2, push: 14,
    bg: { white: 232, max: 1.08, keep: [], skip: (r, g, b) => Math.max(ramp(g - (r + b) / 2, [4, 8]), 1 - ramp(g, [60, 95])) },
    parts: [{ poly: [[287, 425], [337, 431], [394, 443], [450, 452], [506, 461], [607, 470], [719, 479], [832, 485], [944, 483], [1034, 475], [1146, 462], [1225, 458], [1287, 456], [1264, 524], [1250, 569], [1225, 670], [1208, 748], [1194, 821], [1198, 894], [1191, 939], [1180, 984], [1178, 1040], [1186, 1097], [1182, 1175], [1191, 1231], [1195, 1288], [1216, 1338], [1169, 1358], [1101, 1349], [1034, 1342], [955, 1327], [899, 1316], [809, 1308], [719, 1302], [663, 1298], [585, 1298], [517, 1303], [461, 1312], [394, 1335], [337, 1342], [283, 1347], [309, 1299], [326, 1231], [343, 1175], [360, 1119], [373, 1063], [377, 1012], [369, 939], [367, 827], [360, 726], [346, 625], [321, 535], [304, 479]] }] },
  { id: 'sofapillow', warm: 1, th: 'หมอนบนโซฟากับผ้าถัก', by: 'zTY9OwAfOrg', crop: [60, 80, 1380, 1380], tile: 560, white: 242, depth: 2.1, push: 16,
    bg: { white: 150, max: 1.55, keep: [] },
    parts: [{ poly: [[389, 364], [392, 348], [429, 352], [468, 363], [528, 381], [587, 392], [646, 403], [706, 401], [804, 396], [903, 389], [992, 386], [1022, 394], [1069, 407], [1101, 392], [1150, 371], [1177, 362], [1198, 411], [1185, 478], [1183, 547], [1165, 607], [1152, 656], [1156, 696], [1148, 745], [1144, 795], [1146, 864], [1152, 923], [1158, 982], [1153, 1017], [1175, 1057], [1193, 1096], [1215, 1116], [1221, 1146], [1205, 1175], [1180, 1183], [1131, 1178], [1081, 1172], [1022, 1160], [963, 1154], [903, 1156], [844, 1167], [785, 1163], [706, 1158], [656, 1149], [612, 1141], [557, 1149], [488, 1147], [439, 1139], [399, 1149], [354, 1149], [335, 1136], [335, 1116], [359, 1101], [354, 1081], [374, 1047], [394, 1002], [401, 943], [402, 874], [411, 795], [413, 716], [417, 666], [411, 617], [413, 538], [404, 468], [394, 414]] }] },
  { id: 'pinkpillow', warm: 1, th: 'หมอนกับหนังสือและดอกไม้', by: '3pvour1eAbU', crop: [100, 180, 1400, 1400], tile: 580, white: 234, depth: 1.4, push: 16,
    parts: [{ poly: [[382, 395], [396, 378], [416, 382], [492, 404], [562, 418], [643, 427], [744, 435], [785, 440], [846, 438], [947, 433], [1048, 426], [1109, 418], [1169, 400], [1220, 390], [1262, 380], [1268, 421], [1250, 471], [1240, 542], [1225, 603], [1210, 663], [1198, 734], [1200, 805], [1199, 866], [1207, 936], [1207, 1007], [1212, 1068], [1208, 1129], [1225, 1126], [1245, 1134], [1262, 1149], [1262, 1201], [1230, 1220], [1189, 1225], [1098, 1230], [1038, 1227], [947, 1220], [846, 1218], [744, 1225], [643, 1227], [552, 1232], [492, 1238], [456, 1237], [421, 1220], [370, 1199], [372, 1169], [403, 1164], [411, 1129], [426, 1103], [421, 1068], [434, 1038], [426, 987], [438, 926], [439, 866], [443, 805], [433, 744], [431, 673], [421, 603], [409, 532], [403, 471], [386, 431]] }] },
  { id: 'suncard', warm: 1, th: 'การ์ดกลางแสงแดด', by: '0d7CdFTRuoA', crop: [200, 480, 1240, 1240], tile: 440, white: 190, depth: 1.05, push: 0,
    bg: { white: 165, max: 1.5, keep: [[[[495, 679], [849, 611], [852, 665]]]], area: [[[0, 0], [1600, 0], [1600, 1264], [0, 1264]]] },
    parts: [{ quad: 925, ratio: .68, poly: [[495, 679], [1122, 652], [1109, 1533], [502, 1604]] }] },
  { id: 'pinecard', warm: 1, th: 'การ์ดกับลูกสน', by: 'EtwFRYPqbi4', crop: [150, 480, 1300, 1300], tile: 440, white: 194, depth: 1.05, push: 0,
    bg: { white: 165, max: 1.5, keep: [[[[493, 673], [822, 602], [825, 658]]]], area: [[[0, 0], [1600, 0], [1600, 1240], [0, 1240]]], skip: (r, g, b) => 1 - ramp(r * .3 + g * .59 + b * .11, [62, 100]) },
    parts: [{ quad: 925, ratio: .68, dark: [88, 128], chroma: [52, 84], poly: [[493, 673], [1116, 646], [1098, 1525], [497, 1600]] }] },
  { id: 'rustcard', warm: 1, th: 'การ์ดบนผ้าสีสนิม', by: 'fJni2-kpglE', crop: [60, 640, 1500, 1500], tile: 560, white: 172, depth: 1, push: 0,
    bg: { white: 72, max: 1.9, keep: [], skip: (r, g, b) => 1 - ramp(g - b, [6, 20]) * ramp(r - g, [14, 34]) },
    parts: [{ quad: 880, ratio: 1.3, dark: [62, 100], chroma: [46, 76], poly: [[204, 864], [1325, 890], [1346, 907], [1360, 1704], [823, 1759], [215, 1802]], quadPts: [[204, 864], [1346, 890], [1360, 1704], [215, 1802]],
      holes: [disc(1328, 1467, 37), disc(1178, 1514, 35), disc(1151, 1604, 43), disc(1319, 1621, 39), disc(1225, 1665, 34), disc(1185, 1692, 38)], cords: [[20, [[1328, 1500], [1326, 1570]]], [16, [[1200, 1540], [1222, 1580], [1215, 1640]]], [20, [[1215, 1640], [1240, 1590], [1290, 1572], [1360, 1590]]]] }] },
  { id: 'clayframe', warm: 1, th: 'กรอบรูปผนังดินเผา', by: 'Mthynno7LOA', crop: [320, 90, 860, 860], tile: 250, white: 214, depth: 1.1, push: 0,
    bg: { white: 160, max: 1.4, keep: [[[[469, 181], [994, 181], [988, 873], [469, 873]]]], area: [[[0, 0], [1600, 0], [1600, 852], [0, 852]]], skip: (r, g, b) => ramp(r - b, [105, 135]) },
    parts: [{ poly: [[521, 234], [943, 234], [936, 818], [521, 822]] }] },
  { id: 'craftframe', warm: 1, th: 'กรอบไม้กับงานคราฟต์', by: 'C_F0tFahN9Q', crop: [290, 0, 1067, 1067], tile: 300, white: 238, depth: 1.1, push: 0,
    bg: { white: 228, max: 1.12, chroma: [14, 34], keep: [[[[367, 340], [1100, 145], [1259, 693], [524, 902]]]], skip: (r, g, b) => 1 - ramp(r * .3 + g * .59 + b * .11, [110, 160]) },
    parts: [{ quad: 350, ratio: 1.5, poly: [[509, 424], [1019, 290], [1114, 617], [601, 763]] }] },
  { id: 'woodnotebook', warm: 1, th: 'สมุดห่วงบนไม้', by: '8KTTE5274EQ', crop: [90, 640, 1360, 1360], tile: 480, white: 202, depth: 1.05, push: 0,
    bg: { white: 105, max: 1.9, keep: [], skip: (r, g, b) => Math.max(ramp(g - r, [-14, -2]), 1 - ramp(spread(r, g, b), [14, 30])) },
    parts: [{ quad: 1060, ratio: .78, quadPts: [[401, 791], [1209, 883], [1107, 1901], [312, 1827]], poly: [[401, 791], [1209, 883], [1114, 1897], [1102, 1901], [312, 1827]],
      cords: Array.from({ length: 19 }, (_, i) => [21, [[372 - 4.9 * i, 843 + 51.6 * i], [400 - 4.9 * i, 842 + 51.6 * i], [430 - 4.75 * i, 845 + 51.6 * i]]]) }] },
  { id: 'chairtote', warm: 1, th: 'ถุงผ้าบนเก้าอี้ไม้', by: '6WZtlK0Ez6w', crop: [150, 1190, 1300, 1300], tile: 440, white: 152, depth: .9, push: 10,
    bg: { white: 232, max: 1.08, chroma: [22, 44], keep: [[[[679, 1410], [600, 1440], [560, 1500], [900, 1510], [1071, 1432], [1140, 1523], [1228, 1523], [1204, 2420], [360, 2260], [455, 2100], [460, 1690], [490, 1450], [560, 1460], [610, 1425]]]], skip: (r, g, b) => 1 - ramp(r * .3 + g * .59 + b * .11, [120, 165]) },
    parts: [{ rot: .09, poly: [[500, 1456], [578, 1466], [649, 1477], [753, 1498], [926, 1503], [1020, 1507], [1129, 1523], [1228, 1523], [1220, 1720], [1204, 1793], [1177, 1914], [1168, 2060], [1170, 2157], [1149, 2175], [1177, 2254], [1198, 2339], [1196, 2399], [1177, 2409], [1068, 2387], [983, 2365], [886, 2357], [704, 2314], [522, 2284], [401, 2274], [370, 2248], [395, 2205], [455, 2132], [492, 2096], [498, 2072], [467, 1987], [464, 1865], [467, 1683], [473, 1598]],
      holes: [[[679, 1419], [617, 1443], [578, 1486], [559, 1564], [541, 1747], [544, 1911], [559, 2056], [592, 2134], [636, 2177], [670, 2205], [742, 2213], [800, 2177], [839, 2124], [858, 2047], [873, 1950], [892, 1873], [935, 1766], [969, 1641], [1003, 1573], [1042, 1500], [1056, 1523], [1129, 1523], [1100, 1460], [1071, 1440], [960, 1491], [742, 1490]]] },
    { rot: .09, poly: [[646, 1481], [742, 1496], [926, 1503], [957, 1505], [931, 1554], [911, 1699], [877, 1815], [858, 1931], [810, 2018], [762, 2105], [718, 2174], [679, 2188], [636, 2167], [624, 2114], [638, 1863]] }] },
  { id: 'cameraenvelope', warm: 1, th: 'ซองกับกล้องและดอกไม้', by: 'ntGM_0dHu2c', crop: [140, 700, 1460, 1460], tile: 420, white: 188, depth: 1, push: 0,
    parts: [{ poly: [[781, 1196], [823, 1203], [1313, 1214], [1363, 1200], [1417, 1192], [1415, 2078], [781, 2078]] }] },
  { id: 'leafenvelope', warm: 1, th: 'ซองกับใบไม้ร่วง', by: 'MEa6NfzGgIQ', crop: [180, 510, 1240, 1240], tile: 430, white: 162, depth: 1.1, push: 0,
    bg: { white: 88, max: 1.6, keep: [[[[351, 1002], [765, 571], [821, 571], [1239, 983], [1249, 1066], [1249, 1680], [349, 1676]]]] },
    parts: [{ poly: [[351, 1069], [425, 1069], [641, 1313], [705, 1245], [755, 1197], [776, 1180], [790, 1177], [806, 1183], [860, 1230], [941, 1303], [1164, 1066], [1245, 1066], [1249, 1680], [349, 1676]] }] },
  { id: 'pompomposter', warm: 1, th: 'โปสเตอร์กับพู่ไหมพรม', by: 'lFe1giUJ6CQ', crop: [0, 270, 1600, 1600], tile: 620, white: 222, depth: 1.1, push: 0,
    bg: { white: 196, max: 1.25, chroma: [62, 95], keep: [] },
    parts: [{ quad: 1470, ratio: .71, poly: [[304, 373], [1340, 357], [1368, 1830], [331, 1858]] }] },
  { id: 'tagparcel', warm: 1, th: 'ป้ายแท็กบนพัสดุ', by: '4cDjb_aoh1g', crop: [240, 0, 1067, 1067], tile: 330, white: 231, depth: 1.1, push: 0,
    bg: { white: 158, max: 1.5, keep: [], skip: (r, g, b) => Math.max(ramp(r - g, [62, 90]), ramp(g - r, [-12, 0]) * ramp(spread(r, g, b), [14, 30])) },
    parts: [{ rot: .476, poly: [[451, 289], [603, 257], [1193, 561], [1029, 885], [407, 561], [363, 426]], holes: [disc(466, 387, 24)], cords: [[30, [[462, 385], [500, 325], [522, 240]]]] }] },
  { id: 'handframe', warm: 1, th: 'กรอบไม้ในมือ', by: 'pBYgLDVGmkM', crop: [80, 640, 1440, 1440], tile: 520, white: 216, depth: 1.1, push: 0,
    parts: [{ quad: 1180, ratio: .79, poly: [[374, 741], [1303, 739], [1303, 1916], [361, 1920]] }] },
  { id: 'darkcard', warm: 1, th: 'การ์ดบนผ้าดำกับดอกไม้แห้ง', by: 'Nj9JD8y5vPQ', crop: [180, 580, 1200, 1200], tile: 420, white: 184, depth: 1.05, push: 0,
    parts: [{ quad: 590, ratio: 1.41, dark: [60, 95], poly: [[363, 886], [1197, 878], [1197, 1477], [371, 1471]],
      holes: [...FERNS, [[435, 860], [445, 885], [484, 922], [484, 942], [489, 922], [493, 935], [492, 905], [497, 882], [521, 922], [545, 936], [578, 945], [607, 957], [560, 928], [521, 900], [500, 870]]] }] },
];

// Projective map from a photo quad to the unit square.
function unproject([a, b, c, d]) {
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1];
  const dx1 = b[0] - c[0], dx2 = d[0] - c[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  const m = [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1], g, h, 1];
  const [A, B, C, D, E, F, G, H, I] = m;
  const inv = [E * I - F * H, C * H - B * I, B * F - C * E, F * G - D * I, A * I - C * G, C * D - A * F, D * H - E * G, B * G - A * H, A * E - B * D];
  return (x, y) => {
    const w = inv[6] * x + inv[7] * y + inv[8];
    return [(inv[0] * x + inv[1] * y + inv[2]) / w, (inv[3] * x + inv[4] * y + inv[5]) / w];
  };
}

function mapper(part) {
  if (part.quad) {
    const q = unproject(part.quadPts || part.poly), H = part.quad, W = H * (part.ratio || 637 / 854);
    return (x, y) => { const p = q(x, y); return [p[0] * W, p[1] * H]; };
  }
  if (part.fold) {
    // Cloth over a table edge: two planes that meet along the edge, seen by one camera, so the
    // print runs unbroken from the table top into the part that hangs.
    const { at, f, a, top, hang, flip = 1, rot = 0, shift = [0, 0] } = part.fold, X = 800, Y = 1200;
    const p = [at[0] - X, at[1] - Y, f], cross = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], dot = (m, n) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2];
    const plane = d => { const n = cross(a, d), q = dot(n, p), aa = dot(a, a), dd = dot(d, d), ad = dot(a, d), e = aa * dd - ad * ad;
      return (x, y) => { const r = [x - X, y - Y, f], m = q / dot(n, r), w = [r[0] * m - p[0], r[1] * m - p[1], r[2] * m - p[2]], s = dot(w, a), t = dot(w, d); return [(s * dd - t * ad) / e, (t * aa - s * ad) / e]; }; };
    const up = plane(top), down = plane(hang), c = Math.cos(rot), s = Math.sin(rot);
    const far = [p[0] + a[0] * 500, p[1] + a[1] * 500, p[2] + a[2] * 500], slope = (far[1] / far[2] * f + Y - at[1]) / (far[0] / far[2] * f + X - at[0]);
    return (x, y) => {
      const below = y > at[1] + (x - at[0]) * slope, q = below ? down(x, y) : up(x, y), u = q[0] * flip, v = below ? q[1] : -q[1];
      return [u * c + v * s + shift[0], -u * s + v * c + shift[1]];
    };
  }
  if (part.cyl) {
    const { cx, r0, r1, top, bot, b0, b1, h } = part.cyl;
    return (x, y) => {
      const r = r0 + (r1 - r0) * (y - top) / (bot - top), t = Math.max(-.999, Math.min(.999, (x - cx) / r)), k = Math.sqrt(1 - t * t), a = top + b0 * k;
      return [(r0 + r1) / 2 * Math.asin(t), (y - a) / (bot + b1 * k - a) * h];
    };
  }
  if (part.uv === 'mug') return (x, y) => {
    const t = Math.max(-.999, Math.min(.999, (x - MUG.cx) / MUG.r)), k = Math.sqrt(1 - t * t);
    const a = MUG.top + MUG.bt * k, b = MUG.bot + MUG.bb * k;
    return [MUG.r * Math.asin(t), (y - a) / (b - a) * 780];
  };
  if (part.uv === 'pillow') return (x, y) => {
    // A stuffed cushion: the print swells towards the viewer in the middle.
    const u = (x - 885) / 440, v = (y - 870) / 445, bend = .07;
    return [440 * u * (1 + bend * (u * u + .5 * v * v)), 445 * v * (1 + bend * (v * v + .5 * u * u))];
  };
  const c = Math.cos(part.rot || 0), s = Math.sin(part.rot || 0);
  return (x, y) => [x * c + y * s, -x * s + y * c];
}

const PHOTOS = {}, SMALL = {}, fetched = {};
const fetchFile = name => fetched[name] ||= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = name; s.onload = ok; s.onerror = () => { delete fetched[name]; s.remove(); no(new Error(name)); }; document.head.append(s);
});
const photoCache = {};
async function loadPhoto(mk) {
  if (photoCache[mk.id]) return photoCache[mk.id];
  await fetchFile(`photo-${mk.id}.js`);
  const img = new Image();
  img.src = PHOTOS[mk.id];
  await img.decode();
  const c = newCanvas(img.naturalWidth, img.naturalHeight), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  for (const [x0, y0, x1, y1, dx, dy] of mk.clone || []) {
    // Cover a detail with clean cloth from the same photo: soft border, brightness matched per side.
    const w = x1 - x0, h = y1 - y0, d = x.getImageData(x0, y0, w, h), s = x.getImageData(x0 + dx, y0 + dy, w, h), F = 28;
    const side = (o, i0) => { const m = [0, 0, 0]; let n = 0; for (let j = 0; j < h; j++) for (let i = i0; i < i0 + F; i++, n++) for (let c = 0; c < 3; c++) m[c] += o.data[(j * w + i) * 4 + c]; return m.map(v => v / n); };
    const L = side(d, 0).map((v, c) => v / side(s, 0)[c]), R = side(d, w - F).map((v, c) => v / side(s, w - F)[c]);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const e = Math.min(1, i / F, (w - 1 - i) / F, j / F, (h - 1 - j) / F), t = i / w, q = (j * w + i) * 4;
      for (let c = 0; c < 3; c++) d.data[q + c] = d.data[q + c] * (1 - e) + s.data[q + c] * (L[c] * (1 - t) + R[c] * t) * e;
    }
    x.putImageData(d, x0, y0);
  }
  for (const [x0, y0, x1, y1] of mk.heal || []) {
    // Rebuild the box from the clean surface on its left and right, with matching grain.
    const w = x1 - x0, h = y1 - y0, d = x.getImageData(x0 - 8, y0 - 6, w + 16, h + 12), W = w + 16, rng = makeRng(5);
    const mean = (cx, y, ch) => { let s = 0; for (let j = -5; j <= 5; j++) for (let i = 0; i < 8; i++) s += d.data[((y + j + 6) * W + cx + i) * 4 + ch]; return s / 88; };
    const L = [], R = [];
    for (let y = 0; y < h; y++) { L.push([0, 1, 2].map(ch => mean(0, y, ch))); R.push([0, 1, 2].map(ch => mean(w + 8, y, ch))); }
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
      const t = i / w, g = (rng() - .5) * 5, p = ((y + 6) * W + i + 8) * 4, e = Math.min(1, y / 10, (h - y) / 10);
      for (let ch = 0; ch < 3; ch++) d.data[p + ch] = d.data[p + ch] * (1 - e) + (L[y][ch] * (1 - t) + R[y][ch] * t + g) * e;
    }
    x.putImageData(d, x0 - 8, y0 - 6);
  }
  // Phones have little canvas memory: keep only the last three photos open.
  const open = Object.keys(photoCache);
  if (open.length > 2) { photoCache[open[0]].width = 1; delete photoCache[open[0]]; }
  return photoCache[mk.id] = c;
}

// Thumbnails work from a small kept copy, so the big photos are not decoded again on every change.
const smallCache = {};
async function basePicture(mk, W, H) {
  const [cx, cy, cw, ch] = mk.crop;
  if (W <= 260 && smallCache[mk.id]) return smallCache[mk.id];
  const c = newCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  if (W === 260) {
    await fetchFile('photos-small.js');
    if (SMALL[mk.id]) { const img = new Image(); img.src = SMALL[mk.id]; await img.decode(); x.drawImage(img, 0, 0, W, H); return smallCache[mk.id] = c; }
  }
  x.drawImage(await loadPhoto(mk), cx, cy, cw, ch, 0, 0, W, H);
  if (W <= 260) smallCache[mk.id] = c;
  return c;
}
// Smooth closed curve through the outline points; sharp corners stay sharp.
const rounded = p => p.flatMap((b, i) => {
  const n = p.length, a = p[(i + n - 1) % n], c = p[(i + 1) % n], d = p[(i + 2) % n], out = [];
  const sharp = (q, r, s) => { const x1 = r[0] - q[0], y1 = r[1] - q[1], x2 = s[0] - r[0], y2 = s[1] - r[1]; return (x1 * x2 + y1 * y2) < .72 * Math.hypot(x1, y1) * Math.hypot(x2, y2); };
  const len = Math.hypot(c[0] - b[0], c[1] - b[1]), dir = (q, r, s) => { if (sharp(q, r, s)) return [0, 0]; const x = s[0] - q[0], y = s[1] - q[1], l = Math.hypot(x, y) || 1; return [x / l * len, y / l * len]; };
  const m = dir(a, b, c), k = dir(b, c, d);
  if (!m[0] && !m[1] && !k[0] && !k[1]) return [b];
  for (let j = 0; j < 8; j++) { const t = j / 8, u = t * t, v = u * t; out.push([0, 1].map(e => (2 * v - 3 * u + 1) * b[e] + (v - 2 * u + t) * m[e] + (3 * u - 2 * v) * c[e] + (v - u) * k[e])); }
  return out;
});
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const ramp = (v, [a, b]) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const spread = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);

// Photo tone. The print itself gets only a third of it, so its colours stay close to the file.
const TONES = {
  warm: { mul: [1.05, .985, .86], add: [6, 2, -2], sat: 1.06, edge: .22 },
  autumn: { mul: [1.02, .92, .76], add: [8, 2, -4], sat: 1.12, edge: .36 },
  film: { mul: [.96, .95, .9], add: [16, 13, 14], sat: .82, edge: .14 },
};
function grade(px, W, H, tone, ink) {
  const { mul, add, sat, edge } = TONES[tone];
  for (let y = 0, i = 0, n = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4, n++) {
    const dx = x / W - .5, dy = y / H - .5, d = 1 - edge * Math.max(0, (dx * dx + dy * dy) * 2 - .12), f = 1 - ink[n] / 255 * .67;
    const l = px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11;
    for (let c = 0; c < 3; c++) { const q = ((l + (px[i + c] - l) * sat) * mul[c] + add[c]) * d; px[i + c] += (q - px[i + c]) * f; }
  }
}

// makeTile(size) must return a canvas holding one pattern tile, size x size.
async function renderMockup(mk, outW, makeTile, zoom = 1, backdrop = null, tone = 'none') {
  const [cx, cy, cw, ch] = mk.crop, k = outW / cw, W = Math.round(cw * k), H = Math.round(ch * k);
  const out = newCanvas(W, H), o = out.getContext('2d', { willReadFrequently: true });
  const base = await basePicture(mk, W, H);
  o.drawImage(base, 0, 0);
  const img = o.getImageData(0, 0, W, H), px = img.data;

  // Soft brightness map: its slope tells which way a fold leans, which nudges the print.
  const sw = 60, sh = Math.round(60 * ch / cw), soft = newCanvas(sw, sh), sc = soft.getContext('2d', { willReadFrequently: true });
  let push = null;
  if (mk.push) {
    const half = newCanvas(sw * 5, sh * 5);
    half.getContext('2d').drawImage(base, 0, 0, sw * 5, sh * 5);
    sc.imageSmoothingQuality = 'high';
    sc.drawImage(half, 0, 0, sw, sh);
    const s = sc.getImageData(0, 0, sw, sh).data, l = new Float32Array(sw * sh);
    for (let i = 0; i < l.length; i++) l[i] = s[i * 4 + 1] / 255;
    push = (x, y) => {
      const fx = Math.max(1, Math.min(sw - 3, x / W * sw - .5)), fy = Math.max(1, Math.min(sh - 3, y / H * sh - .5));
      const ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, at = (a, b) => {
        const i = b * sw + a;
        return (l[i] * (1 - tx) + l[i + 1] * tx) * (1 - ty) + (l[i + sw] * (1 - tx) + l[i + sw + 1] * tx) * ty;
      };
      const cl = v => Math.max(-.06, Math.min(.06, v));
      return [cl(at(ix + 1, iy) - at(ix - 1, iy)) * mk.push * 3, cl(at(ix, iy + 1) - at(ix, iy - 1)) * mk.push * 3];
    };
  }

  const tilePhoto = mk.tile * zoom, T = Math.max(64, Math.min(2400, Math.round(tilePhoto * k)));
  const tile = makeTile(T), tp = tile.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, T, T).data, toTile = T / tilePhoto;
  const mask = newCanvas(W, H), mc = mask.getContext('2d', { willReadFrequently: true });

  const trace = (...polys) => {
    mc.beginPath();
    for (const poly of polys) { poly.forEach((p, i) => i ? mc.lineTo(p[0], p[1]) : mc.moveTo(p[0], p[1])); mc.closePath(); }
  };
  if (backdrop && mk.bg) {
    mc.setTransform(k, 0, 0, k, -cx * k, -cy * k);
    for (const g of mk.bg.keep) { trace(...(mk.bg.round ? g.map(rounded) : g)); mc.fill('evenodd'); }
    for (const part of mk.parts) { trace(part.poly); mc.fill(); }
    if (mk.bg.area) { mc.globalCompositeOperation = 'source-out'; const m2 = newCanvas(W, H), x2 = m2.getContext('2d'); x2.setTransform(k, 0, 0, k, -cx * k, -cy * k); for (const a of mk.bg.area) { x2.beginPath(); a.forEach(p => x2.lineTo(p[0], p[1])); x2.fill(); }
      const free = newCanvas(W, H), fx = free.getContext('2d'); fx.fillRect(0, 0, W, H); fx.globalCompositeOperation = 'destination-out'; fx.drawImage(m2, 0, 0);
      mc.globalCompositeOperation = 'source-over'; mc.setTransform(1, 0, 0, 1, 0, 0); mc.drawImage(free, 0, 0); }
    const ma = mc.getImageData(0, 0, W, H).data, col = rgb(backdrop);
    for (let i = 0; i < px.length; i += 4) {
      let a = 1 - ma[i + 3] / 255;
      if (a && mk.bg.chroma) a *= 1 - ramp(spread(px[i], px[i + 1], px[i + 2]), mk.bg.chroma);
      if (a && mk.bg.skip) a *= 1 - mk.bg.skip(px[i], px[i + 1], px[i + 2]);
      if (!a) continue;
      const light = Math.max(mk.bg.min || 0, Math.min(mk.bg.max || 1.18, (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) / mk.bg.white));
      for (let c = 0; c < 3; c++) px[i + c] = px[i + c] * (1 - a) + Math.min(255, col[c] * light) * a;
    }
  }

  const ink = tone === 'none' ? null : new Uint8Array(W * H);
  for (const part of mk.parts) {
    mc.setTransform(1, 0, 0, 1, 0, 0);
    mc.clearRect(0, 0, W, H);
    mc.setTransform(k, 0, 0, k, -cx * k, -cy * k);
    trace(part.poly);
    mc.fill();
    if (part.holes) { mc.globalCompositeOperation = 'destination-out'; for (const h of part.holes) { trace(part.round ? rounded(h) : h); mc.fill(); if (part.grow) { mc.lineWidth = part.grow; mc.stroke(); } } mc.globalCompositeOperation = 'source-over'; }
    if (part.cords) {
      mc.globalCompositeOperation = 'destination-out'; mc.lineCap = mc.lineJoin = 'round';
      for (const [w, pts] of part.cords) {
        mc.lineWidth = w; mc.beginPath(); mc.moveTo(...pts[0]);
        for (let i = 1; i < pts.length - 1; i++) mc.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
        mc.lineTo(...pts[pts.length - 1]); mc.stroke();
      }
      mc.globalCompositeOperation = 'source-over';
    }
    const xs = part.poly.map(p => p[0]), ys = part.poly.map(p => p[1]);
    const x0 = Math.max(0, Math.floor((Math.min(...xs) - cx) * k) - 1), x1 = Math.min(W, Math.ceil((Math.max(...xs) - cx) * k) + 1);
    const y0 = Math.max(0, Math.floor((Math.min(...ys) - cy) * k) - 1), y1 = Math.min(H, Math.ceil((Math.max(...ys) - cy) * k) + 1);
    const mw = x1 - x0, ma = mc.getImageData(x0, y0, mw, y1 - y0).data, uv = mapper(part);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      let a = ma[((y - y0) * mw + x - x0) * 4 + 3] / 255;
      if (!a) continue;
      const i = (y * W + x) * 4, lum = px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11;
      if (part.chroma) a *= 1 - ramp(spread(px[i], px[i + 1], px[i + 2]), part.chroma);
      if (part.dark) a *= ramp(lum, part.dark);
      if (part.skip) a *= 1 - part.skip(px[i], px[i + 1], px[i + 2]);
      if (!a) continue;
      let [u, v] = uv(x / k + cx, y / k + cy);
      if (push) { const d = push(x, y); u += d[0]; v += d[1]; }
      let fu = (u * toTile) % T, fv = (v * toTile) % T;
      if (fu < 0) fu += T;
      if (fv < 0) fv += T;
      const iu = Math.min(T - 1, fu | 0), iv = Math.min(T - 1, fv | 0), tu = fu - iu, tv = fv - iv, ju = (iu + 1) % T, jv = (iv + 1) % T;
      const p00 = (iv * T + iu) * 4, p10 = (iv * T + ju) * 4, p01 = (jv * T + iu) * 4, p11 = (jv * T + ju) * 4;
      const light = Math.min(1.06, Math.pow(lum / mk.white * (part.light || 1), mk.depth)), shine = mk.gloss ? Math.max(0, lum - mk.white) / (255 - mk.white) * mk.gloss : 0;
      const pa = (tp[p00 + 3] * (1 - tu) + tp[p10 + 3] * tu) * (1 - tv) + (tp[p01 + 3] * (1 - tu) + tp[p11 + 3] * tu) * tv;
      const cover = a * pa / 255;
      if (ink) ink[y * W + x] = cover * 255;
      for (let c = 0; c < 3; c++) {
        let q = (tp[p00 + c] * (1 - tu) + tp[p10 + c] * tu) * (1 - tv) + (tp[p01 + c] * (1 - tu) + tp[p11 + c] * tu) * tv;
        q = Math.min(255, q * light * (mk.tint ? mk.tint[c] : 1));
        q += (255 - q) * shine;
        px[i + c] = px[i + c] * (1 - cover) + q * cover;
      }
    }
  }
  if (ink) grade(px, W, H, tone, ink);
  o.putImageData(img, 0, 0);
  return out;
}

// ---- cover pictures: no photo, just the pattern ----
const fillTile = (x, tile, X, Y, W, H, size) => {
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
  for (let j = 0; j * size < H; j++) for (let i = 0; i * size < W; i++) x.drawImage(tile, X + i * size, Y + j * size, size + .5, size + .5);
  x.restore();
};
const COVERS = [
  { id: 'c-full', th: 'ลายเต็มภาพ', draw(x, W, tile, zoom) { const s = W * .75 * zoom; fillTile(x, tile(s), 0, 0, W, W, s); } },
  { id: 'c-close', th: 'ซูมลายเส้น', draw(x, W, tile, zoom) { const s = W * 1.7 * zoom; x.translate(-W * .3, -W * .3); fillTile(x, tile(s), 0, 0, W * 1.3, W * 1.3, s); } },
  { id: 'c-scale', th: 'สามขนาด', draw(x, W, tile, zoom) {
    const g = W * .035, w = (W - g * 4) / 3;
    [.62, .34, .18].forEach((f, i) => { const s = W * f * zoom; fillTile(x, tile(s), g + i * (w + g), g, w, W - g * 2, s); });
  } },
  { id: 'c-repeat', th: '1 ผืนกับลายต่อ', draw(x, W, tile, zoom) {
    const s = W * .36 * zoom, a = W * .46, p = W * .06;
    fillTile(x, tile(s), 0, 0, W, W, s);
    x.shadowColor = '#0006'; x.shadowBlur = W * .03; x.shadowOffsetY = W * .008; x.fillStyle = '#fff';
    x.fillRect(W - a - p - W * .014, p, a + W * .028, a + W * .028); x.shadowColor = 'transparent';
    x.drawImage(tile(a), W - a - p, p + W * .014, a, a);
  } },
  { id: 'c-motifs', th: 'รวม motifs', draw(x, W, tile, zoom, motifs) {
    const list = motifs.slice(0, 36), n = Math.max(1, Math.ceil(Math.sqrt(list.length))), rows = Math.ceil(list.length / n) || 1, m = W * .05, c = (W - m * 2) / n, top = (W - rows * c) / 2;
    list.forEach((q, i) => {
      const row = i / n | 0, inRow = row === rows - 1 ? list.length - row * n : n, k = c * .82 / Math.max(q.w, q.h);
      x.drawImage(q.img, m + (n - inRow) * c / 2 + (i % n + .5) * c - q.w * k / 2, top + (row + .5) * c - q.h * k / 2, q.w * k, q.h * k);
    });
  } },
];

const FONTS = { classic: 'Georgia, "Times New Roman", Mali, serif', clean: 'Anuphan, sans-serif', hand: 'Mali, Anuphan, sans-serif' };

// ---- text label, drawn on any picture ----
function drawLabel(c, L) {
  if (L.shape === 'none') return;
  const x = c.getContext('2d'), W = c.width, H = c.height, u = Math.min(W, H) / 1000;
  const title = L.title.trim(), lines = L.lines.split('\n').map(s => s.trim()).filter(Boolean);
  if (!title && !lines.length) return;
  const [r, g, b] = rgb(L.color), ink = r * .3 + g * .59 + b * .11 > 150 ? '#1f241d' : '#ffffff';
  const F = (w, s) => `${w} ${s * u}px ${FONTS[L.font] || FONTS.classic}`;
  let ts = 54, ls = 27;
  const measure = () => { let w = 0; x.font = F(700, ts); if (title) w = x.measureText(title).width; x.font = F(600, ls); for (const l of lines) w = Math.max(w, x.measureText(l).width); return w / u; };
  const max = L.shape === 'band' ? 900 : L.shape === 'circle' ? 300 : 560, wide = measure();
  if (wide > max) { ts *= max / wide; ls = Math.max(ls * max / wide, 18); }
  const tw = Math.min(measure(), max * 1.05), gap = title && lines.length ? 14 : 0, th = (title ? ts * 1.25 : 0) + gap + lines.length * ls * 1.5;
  let w, h;
  if (L.shape === 'circle') w = h = Math.max(250, Math.hypot(tw, th) + 44);
  else if (L.shape === 'band') { w = W / u; h = th + 40; } else { w = tw + 96; h = th + 64; }
  const m = 46, [py, px] = L.pos.split('-');
  const X = L.shape === 'band' ? 0 : px === 'l' ? m : px === 'r' ? W / u - m - w : (W / u - w) / 2, Y = L.shape === 'band' ? (py === 't' ? 0 : py === 'c' ? (H / u - h) / 2 : H / u - h) : py === 't' ? m : py === 'b' ? H / u - m - h : (H / u - h) / 2;
  x.save(); x.fillStyle = L.color; x.shadowColor = '#0004'; x.shadowBlur = 18 * u; x.shadowOffsetY = 5 * u; x.beginPath();
  if (L.shape === 'circle') x.arc((X + w / 2) * u, (Y + h / 2) * u, w / 2 * u, 0, 7); else if (L.shape === 'band') x.rect(X * u, Y * u, w * u, h * u); else x.roundRect(X * u, Y * u, w * u, h * u, 16 * u);
  x.fill(); x.shadowColor = 'transparent'; x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  let y = Y + (h - th) / 2;
  if (title) { x.font = F(700, ts); x.fillText(title, (X + w / 2) * u, (y + ts * .62) * u); y += ts * 1.25 + gap; }
  x.font = F(600, ls);
  for (const l of lines) { x.fillText(l, (X + w / 2) * u, (y + ls * .75) * u); y += ls * 1.5; }
  x.restore();
}

// Any picture in the list, finished. o: { zoom, backdrop, label, motifs, paper }
async function renderPicture(mk, outW, makeTile, o) {
  let c;
  if (mk.draw) {
    c = newCanvas(outW, outW);
    const x = c.getContext('2d'), size = s => makeTile(Math.max(64, Math.min(2400, Math.round(s))));
    x.imageSmoothingQuality = 'high';
    x.fillStyle = o.backdrop || o.paper || '#ffffff'; x.fillRect(0, 0, outW, outW);
    x.save(); mk.draw(x, outW, size, o.zoom, o.motifs.map(m => plain(o.tint) ? m : { ...m, img: dyedCopy(m, outW > 1300 ? 900 : 500, o.tint) })); x.restore();
  } else c = await renderMockup(mk, outW, makeTile, o.zoom, o.backdrop, o.tone);
  if (o.label) drawLabel(c, o.label);
  return c;
}