import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Card, Typography } from "antd";
import copy from "@quiz/data/copy.config.json";
import "./UIRoomCodeCard.scss";

export interface UIRoomCodeCardProps {
  roomCode: string;
  joinUrl: string;
  /** "projector" draws a very large code and QR code side by side, with no card frame. */
  variant?: "default" | "projector";
  /** Projector only: the player app address, printed under the instructions. */
  playerAppUrl?: string;
  /** Projector only: how many players have joined the room. */
  playerCount?: number;
}

/** QR image width in pixels. The projector image is larger so it stays sharp at its display size. */
const QR_WIDTH = { default: 320, projector: 600 } as const;

/** Large room code and the QR code that opens the join screen with the code filled in. */
export function UIRoomCodeCard({
  roomCode,
  joinUrl,
  variant = "default",
  playerAppUrl,
  playerCount,
}: UIRoomCodeCardProps) {
  const [qrImage, setQrImage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(joinUrl, { margin: 1, width: QR_WIDTH[variant] }).then(
      (image: string) => {
        if (!cancelled) {
          setQrImage(image);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [joinUrl, variant]);

  if (variant === "projector") {
    return (
      <div className="ui-room-code-card ui-room-code-card--projector">
        <div className="ui-room-code-card__details">
          <Typography.Text
            className="ui-room-code-card__label"
            aria-label={copy.projector.lobbyTitle}
          >
            {copy.projector.lobbyTitle}
          </Typography.Text>
          <Typography.Title level={1} className="ui-room-code-card__code">
            {roomCode}
          </Typography.Title>
          <Typography.Paragraph className="ui-room-code-card__hint">
            {copy.host.scanHint}
          </Typography.Paragraph>
          {playerAppUrl ? (
            <Typography.Text className="ui-room-code-card__url">{playerAppUrl}</Typography.Text>
          ) : null}
          {playerCount !== undefined ? (
            <Typography.Paragraph className="ui-room-code-card__count">
              {`Number of players in Room: ${playerCount}`}
            </Typography.Paragraph>
          ) : null}
        </div>
        {qrImage ? (
          <img className="ui-room-code-card__qr" src={qrImage} alt="Join QR code" />
        ) : null}
      </div>
    );
  }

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
