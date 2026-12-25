/*
 * QRの飛び先の表（ここ1か所を直せば、そのQRの行き先が変わる）
 * - 名前は英小文字・数字・ハイフンだけ、30字まで
 * - 一度QRを印刷した名前は、消さない・つづりを変えない（行き先だけ直す）
 * - 行を足したら、/q/<名前>/index.html も作る
 */
window.QR_LINKS = {
  'kabu0117': 'https://www.pentech.info/school/mukonoso/event/270117.html?from=kabu0117'
};
