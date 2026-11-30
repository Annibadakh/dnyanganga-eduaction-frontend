import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeOff, X } from "lucide-react";
import api from "../../Api";
import { useToast } from "../../useToast";
import Button from "../Generic/Button";
import { FormField, fieldCls } from "../Generic/FormControls";

const EMPTY = { currentPassword: "", newPassword: "", confirmPassword: "" };

// Same rules as the server (Backend/utils/userRules.js → validatePasswordChange)
const validate = ({ currentPassword, newPassword, confirmPassword }) => {
  const errors = {};
  if (!currentPassword) errors.currentPassword = "Enter your current password";

  if (!newPassword.trim()) errors.newPassword = "Enter a new password";
  else if (newPassword.length < 6) errors.newPassword = "Password must be at least 6 characters long";
  else if (new TextEncoder().encode(newPassword).length > 72) errors.newPassword = "Password is too long";
  else if (newPassword === currentPassword)
    errors.newPassword = "New password must be different from the current password";

  if (!confirmPassword) errors.confirmPassword = "Re-enter the new password";
  else if (confirmPassword !== newPassword) errors.confirmPassword = "Passwords do not match";
  return errors;
};

const PasswordField = ({ label, name, value, onChange, error, hint, disabled, autoComplete, autoFocus }) => {
  const [show, setShow] = useState(false);
  return (
    <FormField label={label} htmlFor={name} required error={error} hint={hint}>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          disabled={disabled}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          aria-required="true"
          aria-invalid={!!error}
          className={fieldCls(error, "pr-10")}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
          aria-label={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </FormField>
  );
};

// Admin profile: change own password. The server changes it only if the current password is right.
const ChangePasswordModal = ({ onClose }) => {
  const { successToast, errorToast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Esc closes (not while saving)
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  const handleChange = ({ target: { name, value } }) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const res = await api.put("/auth/change-password", {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      successToast(res.data.message);
      onClose();
    } catch (err) {
      const { field, message } = err.response?.data || {};
      if (field) setErrors({ [field]: message });
      else errorToast(message || "Couldn't change the password");
      setSaving(false);
    }
  };

  const fieldProps = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: handleChange,
    disabled: saving,
  });

  // No close on backdrop click: a stray tap would lose what was typed
  return createPortal(
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-title"
        className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] flex flex-col"
      >
        <div className="bg-primary text-white py-3 px-4 rounded-t-lg flex items-center justify-between">
          <h2 id="change-password-title" className="text-lg font-bold">
            Change Password
          </h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close" className="disabled:opacity-50">
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-4 overflow-y-auto space-y-4">
          <PasswordField
            label="Current Password"
            autoComplete="current-password"
            autoFocus
            {...fieldProps("currentPassword")}
          />
          <PasswordField
            label="New Password"
            autoComplete="new-password"
            hint="At least 6 characters"
            {...fieldProps("newPassword")}
          />
          <PasswordField
            label="Re-enter New Password"
            autoComplete="new-password"
            {...fieldProps("confirmPassword")}
          />

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Change Password
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};

export default ChangePasswordModal;
