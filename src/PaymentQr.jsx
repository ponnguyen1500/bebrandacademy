import { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { buildVietQrPayload } from '../shared/payment-qr.mjs';

export default function PaymentQr({ amount, transferContent }) {
  const [downloadError, setDownloadError] = useState(false);
  const code = useMemo(() => {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(buildVietQrPayload({ amount, transferContent }), 'Byte');
      qr.make();
      return { qr, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true }))}` };
    } catch {
      return null;
    }
  }, [amount, transferContent]);

  function downloadPng() {
    try {
      const size = code.qr.getModuleCount();
      const cell = 10;
      const margin = 4;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = (size + margin * 2) * cell;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#000000';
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
    <img src={code.src} width="232" height="232" alt={`Mã QR chuyển khoản ACB ${amount.toLocaleString('vi-VN')} VNĐ với nội dung ${transferContent}`} style={{ display: 'block', width: 'min(100%, 232px)', height: 'auto', margin: '0 auto', background: '#fff' }} />
    <button type="button" onClick={downloadPng} className="bb-reg-download-qr">Tải mã QR</button>
    {downloadError && <p className="bb-reg-help" role="status">Chưa tải được ảnh. Bạn có thể chụp màn hình mã QR hoặc sao chép thông tin chuyển khoản bên dưới.</p>}
  </>;
}
