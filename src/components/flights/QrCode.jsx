import { useEffect, useState } from "react";
import QRCode from "qrcode";

// QR code of the boarding pass (drawn locally — no request, works offline).
export default function QrCode({ text, size = 168 }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let active = true;
    QRCode.toString(text, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#16212b", light: "#ffffff" } }).then((result) => {
      if (active) setSvg(result);
    });
    return () => {
      active = false;
    };
  }, [text]);
  return <span className="qr" style={{ width: size, height: size }} role="img" aria-label="QR" dangerouslySetInnerHTML={{ __html: svg }} />;
}
