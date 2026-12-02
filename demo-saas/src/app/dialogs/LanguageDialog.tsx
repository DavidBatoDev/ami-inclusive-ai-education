import { updateSettings, useSettings } from "../../store/settings";
import { Icon, Modal, cx, toast } from "../../ui";
import type { DialogProps } from "./SignInDialog";

export interface LanguageOption {
  code: string;
  /** Name in the language itself. */
  native: string;
  /** English name. */
  english: string;
}

export const LANGUAGES: readonly LanguageOption[] = [
  { code: "en", native: "English", english: "English" },
  { code: "ar", native: "العربية", english: "Arabic" },
  { code: "cs", native: "Čeština", english: "Czech" },
  { code: "cy", native: "Cymraeg", english: "Welsh" },
  { code: "da", native: "Dansk", english: "Danish" },
  { code: "de", native: "Deutsch", english: "German" },
  { code: "el", native: "Ελληνικά", english: "Greek" },
  { code: "es-ES", native: "Español", english: "Spanish" },
  { code: "fi", native: "Suomi", english: "Finnish" },
  { code: "fr", native: "Français", english: "French" },
  { code: "ga", native: "Gaeilge", english: "Irish" },
  { code: "he", native: "עברית", english: "Hebrew" },
  { code: "hu", native: "Magyar", english: "Hungarian" },
  { code: "it", native: "Italiano", english: "Italian" },
  { code: "ja", native: "日本語", english: "Japanese" },
  { code: "ko", native: "한국어", english: "Korean" },
  { code: "nl", native: "Nederlands", english: "Dutch" },
  { code: "no", native: "Norsk", english: "Norwegian" },
  { code: "pl", native: "Polski", english: "Polish" },
  { code: "pt-BR", native: "Português (Brasil)", english: "Portuguese (Brazil)" },
  { code: "pt-PT", native: "Português (Portugal)", english: "Portuguese (Portugal)" },
  { code: "ro", native: "Română", english: "Romanian" },
  { code: "ru", native: "Русский", english: "Russian" },
  { code: "sv-SE", native: "Svenska", english: "Swedish" },
  { code: "tr", native: "Türkçe", english: "Turkish" },
  { code: "uk", native: "Українська", english: "Ukrainian" },
  { code: "zh-CN", native: "简体中文", english: "Chinese (Simplified)" },
  { code: "zh-TW", native: "繁體中文", english: "Chinese (Traditional)" },
];

/** Language picker (Settings > Language, home page footer). The interface itself stays in English. */
export function LanguageDialog({ open, onClose }: DialogProps) {
  const { language } = useSettings();

  const choose = (option: LanguageOption) => {
    updateSettings({ language: option.code });
    onClose();
    if (option.code !== "en") toast(`Translations for ${option.english} will apply after reload`);
  };

  return (
    <Modal open={open} onClose={onClose} title="Select Language" size="large" className="mc-language-dialog">
      <div className="mc-language-grid">
        {LANGUAGES.map((option) => {
          const selected = option.code === language;
          return (
            <button
              key={option.code}
              type="button"
              className={cx("mc-language-card", selected && "mc-language-card--selected")}
              aria-pressed={selected}
              onClick={() => choose(option)}
            >
              <span className="mc-language-card__native" lang={option.code}>
                {option.native}
              </span>
              <span className="mc-language-card__english">{option.english}</span>
              {selected && (
                <span className="mc-language-card__check" aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
