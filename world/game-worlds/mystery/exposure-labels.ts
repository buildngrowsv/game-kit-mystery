import type { KitLocale } from "../../src/lib/game-studio/kits/contract";

type PrintLabels = [
  received: string, burn: string, repeat: string, empty: string, timeout: string,
  ready: string, back: string, shift: string, wait: string, glove: string,
];
const prints: Record<KitLocale, PrintLabels> = {
  en: ["Photo", "Burnt", "Double exposure", "No clue", "Too late", "Ready to shoot",
    "Step back to see the tall mirror.", "Follow the arrow to line up the mirror.", "Watch the silver. The trolley will return.", "Hold for the red glove."],
  de: ["Foto", "Verbrannt", "Doppelbelichtung", "Kein Hinweis", "Zu spät", "Aufnahmebereit",
    "Geh zurück, bis du den Standspiegel siehst.", "Folge dem Pfeil zum Spiegel.", "Behalte das Silber im Blick. Der Wagen kommt zurück.", "Warte auf den roten Handschuh."],
  es: ["Foto", "Velada", "Doble exposición", "Sin pistas", "Muy tarde", "Lista para disparar",
    "Retrocede para ver el espejo de pie.", "Sigue la flecha para encuadrar el espejo.", "Mira la plata. El carrito volverá.", "Espera a que aparezca el guante rojo."],
  fr: ["Photo", "Brûlée", "Double exposition", "Aucun indice", "Trop tard", "Prêt à photographier",
    "Reculez pour voir le grand miroir.", "Suivez la flèche pour cadrer le miroir.", "Regardez le plateau. Le chariot reviendra.", "Attendez de voir le gant rouge."],
  it: ["Foto", "Bruciata", "Doppia esposizione", "Nessun indizio", "Troppo tardi", "Pronto allo scatto",
    "Indietreggia per vedere lo specchio alto.", "Segui la freccia per inquadrare lo specchio.", "Guarda l’argento. Il carrello tornerà.", "Aspetta di vedere il guanto rosso."],
  "pt-BR": ["Foto", "Queimada", "Exposição dupla", "Sem pistas", "Tarde demais", "Pronto para fotografar",
    "Recue para ver o espelho alto.", "Siga a seta para enquadrar o espelho.", "Olhe a prata. O carrinho vai voltar.", "Espere a luva vermelha aparecer."],
  nl: ["Foto", "Verbrand", "Dubbel belicht", "Geen aanwijzing", "Te laat", "Klaar voor de foto",
    "Stap terug om de staande spiegel te zien.", "Volg de pijl om de spiegel in beeld te krijgen.", "Let op het zilver. De wagen komt terug.", "Wacht op de rode handschoen."],
  pl: ["Zdjęcie", "Spalone", "Podwójna ekspozycja", "Brak śladu", "Za późno", "Można zrobić zdjęcie",
    "Cofnij się, by zobaczyć wysokie lustro.", "Idź za strzałką, by uchwycić lustro.", "Patrz na srebro. Wózek wróci.", "Poczekaj na czerwoną rękawiczkę."],
  tr: ["Fotoğraf", "Yandı", "Çift pozlama", "İpucu yok", "Çok geç", "Çekime hazır",
    "Boy aynasını görmek için geri çekil.", "Aynayı kadraja almak için oku izle.", "Gümüşe bak. Araba geri dönecek.", "Kırmızı eldiveni bekle."],
  ar: ["صورة", "محترقة", "تعريض مزدوج", "لا دليل", "فات الوقت", "جاهز للتصوير",
    "تراجع لترى المرآة الطويلة.", "اتبع السهم لتضع المرآة في الإطار.", "راقب الفضة. ستعود العربة.", "انتظر ظهور القفاز الأحمر."],
  id: ["Foto", "Terbakar", "Eksposur ganda", "Tanpa petunjuk", "Terlambat", "Siap dipotret",
    "Mundur untuk melihat cermin tinggi.", "Ikuti panah agar cermin masuk bingkai.", "Perhatikan perak. Troli akan kembali.", "Tunggu sampai sarung tangan merah terlihat."],
  ja: ["写真", "感光", "二重露光", "手掛かりなし", "時間切れ", "撮影できます",
    "姿見が見えるまで下がろう。", "矢印に沿って鏡を画角に入れよう。", "銀の盆に注目。ワゴンが戻ってくる。", "赤い手袋が見えるまで待とう。"],
  ko: ["사진", "노출 과다", "이중 노출", "단서 없음", "시간 초과", "촬영 준비 완료",
    "전신 거울이 보이도록 뒤로 물러나세요.", "화살표를 따라 거울을 화면에 담으세요.", "은쟁반을 보세요. 카트가 돌아옵니다.", "빨간 장갑이 보일 때까지 기다리세요."],
  th: ["ภาพ", "ฟิล์มไหม้", "ถ่ายซ้อน", "ไม่พบเบาะแส", "หมดเวลา", "พร้อมถ่าย",
    "ถอยไปจนเห็นกระจกบานสูง", "ตามลูกศรเพื่อให้กระจกอยู่ในกรอบ", "มองถาดเงินไว้ รถเข็นจะกลับมา", "รอให้เห็นถุงมือสีแดง"],
  vi: ["Ảnh", "Cháy phim", "Chồng hình", "Không có dấu vết", "Quá muộn", "Sẵn sàng chụp",
    "Lùi lại để thấy gương đứng.", "Theo mũi tên để đưa gương vào khung.", "Nhìn khay bạc. Xe đẩy sẽ quay lại.", "Chờ đến khi thấy găng tay đỏ."],
  "zh-TW": ["照片", "底片燒毀", "重複曝光", "沒有線索", "逾時", "可以拍攝",
    "後退到能看見立鏡的位置。", "跟隨箭頭將鏡子納入取景框。", "留意銀盤，餐車會再回來。", "等紅手套出現。"],
};

export function exposureLabels(locale: KitLocale) {
  const [received, burn, repeat, empty, timeout, ready, back, shift, wait, glove] = prints[locale];
  return { received, burn, repeat, empty, timeout, ready, back, shift, wait, glove };
}
