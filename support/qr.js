/* Draw a text as a QR code, in this browser and without any service: the
   donation page and the account page. Needs vendor/qrcodegen.js. */
window.drawQr = (text) => {
  const qr = window.qrcodegen.QrCode.encodeText(text, window.qrcodegen.QrCode.Ecc.MEDIUM);
  const border = 4;
  const scale = 4;
  const canvas = document.createElement("canvas");
  canvas.width = (qr.size + border * 2) * scale;
  canvas.height = canvas.width;
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) {
        context.fillRect((x + border) * scale, (y + border) * scale, scale, scale);
      }
    }
  }
  return canvas;
};
