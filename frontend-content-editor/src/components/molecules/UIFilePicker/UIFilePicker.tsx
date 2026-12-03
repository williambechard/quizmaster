import { Upload } from "antd";
import "./UIFilePicker.scss";

export interface UIFilePickerProps {
  accept: string;
  label: string;
  onFile: (file: File) => void;
}

/** Drop zone or click-to-choose for one file. The file is read by the caller, not uploaded. */
export function UIFilePicker({ accept, label, onFile }: UIFilePickerProps) {
  return (
    <Upload.Dragger
      accept={accept}
      multiple={false}
      showUploadList={false}
      aria-label={label}
      beforeUpload={(file) => {
        onFile(file);
        return false;
      }}
      className="ui-file-picker"
    >
      <p className="ui-file-picker__text">Drop a file here, or click to choose one</p>
    </Upload.Dragger>
  );
}
