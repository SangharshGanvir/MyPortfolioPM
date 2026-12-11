// Redrawn, simplified illustrations for the ERP case studies. The real screens are under
// NDA, so these stand in for them and every page says so in its captions.
//
// They are drawn as light "screens" with fixed slate colours (not the theme classes),
// so they look the same, and keep their contrast, in both the dark and light themes.

const Bar = ({ w = 'w-full', h = 'h-2', tone = 'bg-slate-200', className = '' }) => (
  <div className={`${w} ${h} ${tone} rounded-full ${className}`} />
);

export const ScreenFrame = ({ children, className = '' }) => (
  <div className={`rounded-xl border border-slate-300 bg-white shadow-xl overflow-hidden ${className}`}>
    <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-3 py-2">
      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
    </div>
    {children}
  </div>
);

/* ------------------------------------------------------------------ */
/* Card covers: no text, just the shape of the work.                   */
/* ------------------------------------------------------------------ */

const CoverBackdrop = ({ children }) => (
  <div aria-hidden="true" className="h-full w-full bg-gradient-to-br from-[#135bec]/25 via-[#135bec]/10 to-transparent p-5 md:p-6 flex items-center justify-center">
    {children}
  </div>
);

export const ErpCover = () => (
  <CoverBackdrop>
    <div className="w-full max-w-md rounded-lg border border-slate-300 bg-white shadow-lg overflow-hidden flex h-full">
      <div className="w-1/5 bg-slate-800 p-2 space-y-2">
        <Bar tone="bg-[#135bec]" h="h-2" />
        {[0, 1, 2, 3, 4, 5].map((i) => <Bar key={i} tone="bg-slate-600" h="h-1.5" />)}
      </div>
      <div className="flex-1 p-3 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded border border-slate-200 p-2 space-y-1.5">
              <Bar w="w-1/2" h="h-1.5" />
              <Bar w="w-3/4" h="h-2.5" tone="bg-slate-400" />
            </div>
          ))}
        </div>
        <div className="rounded border border-slate-200">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-2 border-b border-slate-100 px-2 py-1.5 last:border-0">
              <Bar w="w-1/3" h="h-1.5" />
              <Bar w="w-1/4" h="h-1.5" />
              <span className={`ml-auto h-2.5 w-8 rounded-full ${['bg-emerald-200', 'bg-amber-200', 'bg-emerald-200', 'bg-red-200', 'bg-emerald-200'][i]}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  </CoverBackdrop>
);

export const DesignSystemCover = () => (
  <CoverBackdrop>
    <div className="grid w-full max-w-md grid-cols-3 gap-3 h-full">
      <div className="rounded-lg bg-white border border-slate-300 shadow p-3 flex flex-col justify-center gap-2">
        <div className="h-5 rounded bg-[#135bec]" />
        <div className="h-5 rounded border-2 border-[#135bec]" />
        <div className="h-5 rounded bg-slate-200" />
      </div>
      <div className="rounded-lg bg-white border border-slate-300 shadow p-3 flex flex-col justify-center gap-2">
        <Bar w="w-1/2" h="h-1.5" />
        <div className="h-5 rounded border border-slate-300" />
        <Bar w="w-1/2" h="h-1.5" />
        <div className="h-5 rounded border border-slate-300" />
      </div>
      <div className="rounded-lg bg-white border border-slate-300 shadow p-3 flex flex-col justify-center gap-2">
        <div className="flex gap-1.5">
          <span className="h-3 flex-1 rounded-full bg-emerald-200" />
          <span className="h-3 flex-1 rounded-full bg-amber-200" />
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-7 rounded-full bg-[#135bec] relative"><span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full bg-white" /></span>
          <Bar w="w-1/2" h="h-1.5" />
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded border-2 border-[#135bec] bg-[#135bec]" />
          <Bar w="w-2/3" h="h-1.5" />
        </div>
      </div>
      <div className="col-span-3 rounded-lg bg-white border border-slate-300 shadow p-3 flex items-center gap-2">
        {['bg-[#135bec]', 'bg-slate-800', 'bg-slate-400', 'bg-emerald-500', 'bg-amber-500', 'bg-red-500'].map((c) => (
          <span key={c} className={`h-6 flex-1 rounded ${c}`} />
        ))}
      </div>
    </div>
  </CoverBackdrop>
);

export const PetrolCover = () => (
  <CoverBackdrop>
    <div className="flex w-full items-end justify-center gap-3">
      <div className="w-3/5 aspect-[4/3] rounded-lg border border-slate-300 bg-white shadow-lg p-3 space-y-2">
        <Bar w="w-1/3" h="h-2" tone="bg-slate-400" />
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-8 rounded bg-slate-100 border border-slate-200" />)}
        </div>
        {[0, 1, 2, 3].map((i) => <Bar key={i} h="h-1.5" />)}
      </div>
      <div className="w-1/5 aspect-[9/16] rounded-xl border-2 border-slate-700 bg-white shadow-lg p-2 flex flex-col gap-1.5">
        <Bar w="w-1/2" h="h-1.5" tone="bg-slate-400" />
        {[0, 1, 2].map((i) => <div key={i} className="flex-1 rounded bg-[#135bec]/15 border border-[#135bec]/30" />)}
      </div>
    </div>
  </CoverBackdrop>
);

/* ------------------------------------------------------------------ */
/* In-page illustrations                                               */
/* ------------------------------------------------------------------ */

const MODULES = ['Academic', 'Examination', 'Finance', 'Hostel', 'Library', 'Reporting'];

export const ModuleMap = () => (
  <div className="rounded-xl border border-slate-300 bg-slate-50 p-6 md:p-8">
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
      {MODULES.map((m) => (
        <div key={m} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <p className="font-semibold text-slate-900">{m}</p>
          <div className="mt-3 space-y-1.5" aria-hidden="true">
            <Bar w="w-full" h="h-1.5" />
            <Bar w="w-2/3" h="h-1.5" />
          </div>
        </div>
      ))}
    </div>
    <div className="mt-4 rounded-lg bg-[#135bec] p-4 text-center">
      <p className="font-semibold text-[#ffffff]">One shared design system · web and mobile</p>
    </div>
  </div>
);

const STATUS = {
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Returned: 'bg-red-50 text-red-700 border-red-200',
};

export const ErpListScreen = () => (
  <ScreenFrame>
    <div className="flex text-left">
      <div className="hidden sm:block w-40 bg-slate-800 p-3 space-y-2.5" aria-hidden="true">
        <Bar tone="bg-[#135bec]" h="h-2.5" w="w-2/3" />
        {[0, 1, 2, 3, 4, 5].map((i) => <Bar key={i} tone="bg-slate-600" h="h-2" />)}
      </div>
      <div className="flex-1 p-4 md:p-5 min-w-0">
        <div className="flex items-center justify-between gap-3 mb-4">
          <p className="font-semibold text-slate-900">Requests</p>
          <span className="rounded-md bg-[#135bec] px-3 py-1.5 text-xs font-medium text-[#ffffff]">New request</span>
        </div>
        <div className="flex flex-wrap gap-2 mb-4">
          {['Status: All', 'Department', 'Date range'].map((f) => (
            <span key={f} className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-700">{f}</span>
          ))}
        </div>
        <div className="rounded-lg border border-slate-200 overflow-hidden">
          <div className="grid grid-cols-[1.5rem_1fr_1fr_5.5rem] gap-3 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
            <span />
            <span>Request</span>
            <span>Submitted by</span>
            <span>Status</span>
          </div>
          {['Approved', 'Pending', 'Pending', 'Returned', 'Approved'].map((s, i) => (
            <div key={i} className="grid grid-cols-[1.5rem_1fr_1fr_5.5rem] items-center gap-3 border-t border-slate-100 px-3 py-2.5">
              <span className="h-3.5 w-3.5 rounded border border-slate-300" aria-hidden="true" />
              <Bar w={['w-3/4', 'w-2/3', 'w-4/5', 'w-1/2', 'w-3/5'][i]} />
              <Bar w={['w-1/2', 'w-2/3', 'w-1/3', 'w-1/2', 'w-2/5'][i]} />
              <span className={`justify-self-start rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS[s]}`}>{s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </ScreenFrame>
);

const Swatch = ({ label, className }) => (
  <div>
    <div className={`h-12 rounded-md ${className}`} />
    <p className="mt-1.5 text-xs text-slate-600">{label}</p>
  </div>
);

const Panel = ({ title, children, className = '' }) => (
  <div className={`rounded-lg border border-slate-200 bg-white p-4 ${className}`}>
    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
    {children}
  </div>
);

export const ComponentShowcase = () => (
  <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 md:p-6 text-left">
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Panel title="Colour">
        <div className="grid grid-cols-3 gap-3">
          <Swatch label="Primary" className="bg-[#135bec]" />
          <Swatch label="Text" className="bg-slate-800" />
          <Swatch label="Border" className="bg-slate-300" />
          <Swatch label="Success" className="bg-emerald-600" />
          <Swatch label="Warning" className="bg-amber-500" />
          <Swatch label="Error" className="bg-red-600" />
        </div>
      </Panel>

      <Panel title="Buttons">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-md bg-[#135bec] px-3 py-2 text-sm font-medium text-[#ffffff]">Save</span>
          <span className="rounded-md border border-[#135bec] px-3 py-2 text-sm font-medium text-[#135bec]">Preview</span>
          <span className="rounded-md px-3 py-2 text-sm font-medium text-slate-700">Cancel</span>
          <span className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600">Disabled</span>
          <span className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-[#ffffff]">Delete</span>
        </div>
      </Panel>

      <Panel title="Form fields">
        <p className="mb-1 text-xs font-medium text-slate-700">Full name</p>
        <div className="mb-3 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-500">Enter full name</div>
        <p className="mb-1 text-xs font-medium text-slate-700">Department</p>
        <div className="flex items-center justify-between rounded-md border border-red-500 px-3 py-2 text-sm text-slate-500">
          Select <span aria-hidden="true">▾</span>
        </div>
        <p className="mt-1 text-xs text-red-700">Choose a department</p>
      </Panel>

      <Panel title="Status badges">
        <div className="flex flex-wrap gap-2">
          {Object.entries(STATUS).map(([s, c]) => (
            <span key={s} className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${c}`}>{s}</span>
          ))}
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">Draft</span>
        </div>
      </Panel>

      <Panel title="Selection">
        <div className="space-y-2.5 text-sm text-slate-700">
          <div className="flex items-center gap-2">
            <span className="flex h-4 w-4 items-center justify-center rounded bg-[#135bec] text-[0.625rem] text-[#ffffff]" aria-hidden="true">✓</span>
            Send email notification
          </div>
          <div className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-full border-[5px] border-[#135bec]" aria-hidden="true" />
            Semester 1
          </div>
          <div className="flex items-center gap-2">
            <span className="relative h-5 w-9 rounded-full bg-[#135bec]" aria-hidden="true">
              <span className="absolute right-0.5 top-0.5 h-4 w-4 rounded-full bg-white" />
            </span>
            Active
          </div>
        </div>
      </Panel>

      <Panel title="Feedback">
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 mb-2">Changes saved.</div>
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">3 records need review.</div>
      </Panel>

      <Panel title="Navigation" className="md:col-span-2 lg:col-span-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-5 border-b border-slate-200 text-sm">
            <span className="border-b-2 border-[#135bec] pb-2 font-medium text-[#135bec]">Details</span>
            <span className="pb-2 text-slate-600">Documents</span>
            <span className="pb-2 text-slate-600">History</span>
          </div>
          <div className="flex items-center gap-1 text-sm">
            <span className="rounded-md px-2.5 py-1 text-slate-600">‹</span>
            <span className="rounded-md bg-[#135bec] px-2.5 py-1 text-[#ffffff]">1</span>
            <span className="rounded-md px-2.5 py-1 text-slate-700">2</span>
            <span className="rounded-md px-2.5 py-1 text-slate-700">3</span>
            <span className="rounded-md px-2.5 py-1 text-slate-600">›</span>
          </div>
        </div>
      </Panel>
    </div>
  </div>
);

// A component with handoff notes: spacing, states and behaviour written down for developers.
export const HandoffSpec = () => (
  <div className="rounded-xl border border-slate-300 bg-slate-50 p-6 md:p-10 text-left">
    <div className="grid gap-8 md:grid-cols-[1fr_1fr] items-center">
      <div className="relative mx-auto w-full max-w-xs">
        <div className="relative rounded-lg border-2 border-dashed border-pink-500 bg-white p-4">
          <span className="absolute -top-6 left-0 text-xs font-medium text-pink-700">padding 16</span>
          <div className="rounded-md bg-white">
            <p className="text-sm font-semibold text-slate-900">Approve this request?</p>
            <div className="my-2 border-t-2 border-dashed border-pink-400" aria-hidden="true" />
            <p className="text-sm text-slate-600">It will move to the finance team for payment.</p>
            <div className="mt-4 flex justify-end gap-2">
              <span className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700">Cancel</span>
              <span className="rounded-md bg-[#135bec] px-3 py-1.5 text-sm font-medium text-[#ffffff]">Approve</span>
            </div>
          </div>
          <span className="absolute -bottom-6 right-0 text-xs font-medium text-pink-700">gap 8 between buttons</span>
        </div>
      </div>
      <ul className="space-y-3 text-sm text-slate-700">
        {[
          ['States', 'default, hover, focus, loading, disabled'],
          ['Keyboard', 'Esc cancels, Enter confirms, focus starts on Cancel'],
          ['Spacing', '16 inside, 8 between actions, 12 between text blocks'],
          ['Tokens', 'primary, text-strong, text-muted, radius-md'],
        ].map(([k, v]) => (
          <li key={k} className="rounded-md border border-slate-200 bg-white p-3">
            <span className="font-semibold text-slate-900">{k}: </span>{v}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

// Wireframe-style sketch of the three petrol pump workflows. Deliberately rough: it shows
// what the app covered, not how the original screens looked.
const WORKFLOWS = ['Fuel dispensing', 'Inventory', 'Shift reporting'];

export const PetrolSketch = () => (
  <div className="rounded-xl border border-slate-300 bg-slate-50 p-6 md:p-8">
    <div className="flex flex-col sm:flex-row items-center sm:items-end justify-center gap-6">
      <div className="w-full max-w-sm rounded-lg border-2 border-slate-400 bg-white p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Desktop / tablet</p>
        <div className="grid grid-cols-3 gap-2 mb-3">
          {WORKFLOWS.map((w) => (
            <div key={w} className="rounded border border-dashed border-slate-400 p-2 text-center text-xs text-slate-700">{w}</div>
          ))}
        </div>
        <div className="space-y-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-2">
              <Bar w="w-1/3" h="h-2" />
              <Bar w="w-1/4" h="h-2" />
              <Bar w="w-1/5" h="h-2" className="ml-auto" />
            </div>
          ))}
        </div>
      </div>
      <div className="w-40 rounded-2xl border-2 border-slate-500 bg-white p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Phone</p>
        <div className="space-y-2">
          {WORKFLOWS.map((w) => (
            <div key={w} className="rounded border border-dashed border-slate-400 px-2 py-3 text-center text-xs text-slate-700">{w}</div>
          ))}
        </div>
      </div>
    </div>
  </div>
);
