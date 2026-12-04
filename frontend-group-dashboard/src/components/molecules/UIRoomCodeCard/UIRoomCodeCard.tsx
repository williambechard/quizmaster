import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Card, Typography } from "antd";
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
    <Card className="ui-room-code-card">
      <Typography.Text className="ui-room-code-card__label" aria-label={copy.projector.lobbyTitle}>
        {copy.projector.lobbyTitle}
      </Typography.Text>
      <Typography.Title level={1} className="ui-room-code-card__code">
        {roomCode}
      </Typography.Title>
      {qrImage ? <img className="ui-room-code-card__qr" src={qrImage} alt="Join QR code" /> : null}
      <Typography.Paragraph type="secondary" className="ui-room-code-card__hint">
        {copy.host.scanHint}
      </Typography.Paragraph>
    </Card>
  );
}
