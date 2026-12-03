import { Modal } from "antd";
import { UINewSetForm } from "../UINewSetForm/UINewSetForm";

export interface UINewSetModalProps {
  open: boolean;
  onClose: () => void;
  /** Resolves to an error message, or null when the set was created. */
  onCreate: (slug: string, title: string) => Promise<string | null>;
}

/** The new-set form in a dialog, opened from the sets page header. */
export function UINewSetModal({ open, onClose, onCreate }: UINewSetModalProps) {
  return (
    <Modal title="New question set" open={open} onCancel={onClose} footer={null} destroyOnHidden>
      <UINewSetForm onCreate={onCreate} />
    </Modal>
  );
}
