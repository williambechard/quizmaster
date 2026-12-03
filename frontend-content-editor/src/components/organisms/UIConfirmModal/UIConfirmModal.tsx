import { Modal } from "antd";

export interface UIConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A dialog that asks the editor to confirm a destructive action before it happens. */
export function UIConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: UIConfirmModalProps) {
  return (
    <Modal
      open={open}
      title={title}
      okText={confirmLabel}
      cancelText="Cancel"
      okButtonProps={{ danger: true }}
      onOk={onConfirm}
      onCancel={onCancel}
      destroyOnHidden
    >
      <p>{message}</p>
    </Modal>
  );
}
