import { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { buildVietQrPayload } from '../shared/payment-qr.mjs';

// Match the approved --red and --cream palette in styles.css. Keep the
// background and four-module quiet zone solid in both display and PNG export.
const QR_PALETTES = Object.freeze({
  brand: Object.freeze({ background: '#C23B27', modules: '#DED2C1' }),
  light: Object.freeze({ background: '#DED2C1', modules: '#C23B27' }),
});

export default function PaymentQr({ amount, transferContent }) {
  const [downloadError, setDownloadError] = useState(false);
  const [lightBackground, setLightBackground] = useState(false);
  const colors = lightBackground ? QR_PALETTES.light : QR_PALETTES.brand;
  const code = useMemo(() => {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(buildVietQrPayload({ amount, transferContent }), 'Byte');
      qr.make();
      const svg = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true })
        .replace('fill="white"', `fill="${colors.background}"`)
        .replace('fill="black"', `fill="${colors.modules}"`);
      return { qr, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` };
    } catch {
      return null;
    }
  }, [amount, transferContent, colors]);

  function downloadPng() {
    try {
      const size = code.qr.getModuleCount();
      const cell = 10;
      const margin = 4;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = (size + margin * 2) * cell;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = colors.background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = colors.modules;
      for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
        if (code.qr.isDark(row, col)) ctx.fillRect((col + margin) * cell, (row + margin) * cell, cell, cell);
      }
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'be-brand-talkshow-qr.png';
      link.click();
      setDownloadError(false);
    } catch {
      setDownloadError(true);
    }
  }

  if (!code) return <p className="bb-reg-help">Chưa thể hiển thị mã QR. Bạn có thể dùng số tài khoản và nội dung chuyển khoản bên dưới.</p>;
  return <>
    <img src={code.src} width="232" height="232" alt={`Mã QR chuyển khoản ACB ${amount.toLocaleString('vi-VN')} VNĐ với nội dung ${transferContent}`} style={{ display: 'block', width: 'min(100%, 232px)', height: 'auto', margin: '0 auto', background: colors.background }} />
    <button type="button" onClick={downloadPng} className="bb-reg-download-qr">Tải mã QR</button>
    <button type="button" onClick={() => { setLightBackground(value => !value); setDownloadError(false); }} className="bb-reg-download-qr bb-reg-qr-toggle">
      {lightBackground ? 'Dùng QR nền đỏ' : 'Dùng QR nền sáng'}
    </button>
    {downloadError && <p className="bb-reg-help" role="status">Chưa tải được ảnh. Bạn có thể chụp màn hình mã QR hoặc sao chép thông tin chuyển khoản bên dưới.</p>}
  </>;
}
