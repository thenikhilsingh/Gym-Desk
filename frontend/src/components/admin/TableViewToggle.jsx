import { LayoutGrid, Table2 } from "lucide-react";

export default function TableViewToggle({ view, onChange }) {
  const options = [
    { value: "table", label: "Table", Icon: Table2 },
    { value: "cards", label: "Cards", Icon: LayoutGrid },
  ];

  return (
    <div
      role="group"
      aria-label="Choose list view"
      className="inline-flex w-full rounded-lg border border-gray-200 bg-white p-1 sm:w-auto"
    >
      {options.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={view === value}
          onClick={() => onChange(value)}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition sm:flex-none ${
            view === value
              ? "bg-gray-900 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          <Icon size={16} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
