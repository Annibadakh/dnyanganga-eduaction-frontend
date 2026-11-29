// One look for page tabs in the dashboard (segmented, brand primary for the active tab).
//   <Tabs value={tab} onChange={setTab} items={[{ value: "a", label: "A", icon: <Icon size={16} /> }]} />
// Hidden items: pass `hidden: true`. Scrolls sideways on small phones instead of wrapping.
const Tabs = ({ items = [], value, onChange, className = "" }) => (
  <div className={`flex justify-center mb-6 ${className}`}>
    <div
      role="tablist"
      className="inline-flex max-w-full overflow-x-auto rounded-xl border border-gray-200 bg-white p-1 shadow-sm"
    >
      {items
        .filter((t) => !t.hidden)
        .map((t) => {
          const active = t.value === value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(t.value)}
              className={`flex items-center gap-2 whitespace-nowrap px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
                active ? "bg-primary text-white shadow-sm" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
    </div>
  </div>
);

export default Tabs;
