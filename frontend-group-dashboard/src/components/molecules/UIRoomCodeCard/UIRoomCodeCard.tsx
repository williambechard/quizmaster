import { useEffect, useState } from "react";
import QRCode from "qrcode";
import copy from "@quiz/data/copy.config.json";
import "./UIRoomCodeCard.scss";

export interface UIRoomCodeCardProps {
  roomCode: string;
  joinUrl: string;
}

/** Large room code and the QR code that opens the join screen with the code filled in. */
export function UIRoomCodeCard({ roomCode, joinUrl }: UIRoomCodeCardProps) {
  const [qrImage, setQrImage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(joinUrl, { margin: 1, width: 320 }).then((image: string) => {
      if (!cancelled) {
        setQrImage(image);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [joinUrl]);

  return (
    <section className="ui-room-code-card">
      <p className="ui-room-code-card__code" aria-label={copy.projector.lobbyTitle}>
        {roomCode}
      </p>
      {qrImage ? <img className="ui-room-code-card__qr" src={qrImage} alt="Join QR code" /> : null}
      <p className="ui-room-code-card__hint">{copy.host.scanHint}</p>
    </section>
  );
}
