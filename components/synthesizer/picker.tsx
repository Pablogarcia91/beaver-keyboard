import { ChevronIcon } from './icons';

interface PickerProps {
  label: string;
  /** Empty when what's there is none of the options. */
  value: string;
  placeholder: string;
  options: readonly { id: string; name: string }[];
  onChange: (id: string) => void;
}

/** A native select, so it keeps its keyboard and its menu, with our own arrow. */
export function Picker({ label, value, placeholder, options, onChange }: PickerProps) {
  return (
    <span className="picker">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled hidden>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      <ChevronIcon />
    </span>
  );
}
