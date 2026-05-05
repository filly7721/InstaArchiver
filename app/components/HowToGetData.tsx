"use client";

// Hover/focus-reveal panel with steps for exporting Instagram message data.
// CSS-only show/hide via group-hover and focus-within keeps it simple and
// keyboard-accessible.
export function HowToGetData() {
  return (
    <div className="group relative inline-flex">
      <button
        type="button"
        aria-label="How to get your Instagram data"
        className="w-5 h-5 rounded-full border border-(--color-border) text-(--color-text-dim) text-[11px] leading-none flex items-center justify-center hover:text-(--color-text) hover:border-(--color-accent) focus:outline-none focus:border-(--color-accent)"
      >
        i
      </button>
      <div
        role="tooltip"
        className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-opacity absolute left-0 top-full mt-2 z-20 w-80 bg-(--color-bg-elev) border border-(--color-border) rounded-md shadow-xl p-3 text-[12px] leading-relaxed text-(--color-text)"
      >
        <div className="font-medium mb-2">Get your Instagram messages</div>
        <ol className="list-decimal pl-4 space-y-1 text-(--color-text-dim)">
          <li>
            In the Instagram app or at <span className="text-(--color-text)">accountscenter.instagram.com</span>,
            open <span className="text-(--color-text)">Accounts Center → Your information and permissions → Download your information</span>.
          </li>
          <li>
            Choose <span className="text-(--color-text)">Download or transfer information</span>, pick your account,
            then <span className="text-(--color-text)">Some of your information</span>.
          </li>
          <li>
            Under <span className="text-(--color-text)">Your Instagram activity</span>, select{" "}
            <span className="text-(--color-text)">Messages</span> only.
          </li>
          <li>
            Choose <span className="text-(--color-text)">Download to device</span>, set the date range, then for format
            select <span className="text-(--color-text)">JSON</span> (HTML won&apos;t work).
          </li>
          <li>
            Submit the request. Instagram emails a download link, usually within minutes to a few hours.
          </li>
          <li>
            Unzip the file. Click <span className="text-(--color-text)">Import folder</span> and pick the{" "}
            <code>messages</code> folder, the <code>inbox</code> folder, or a single conversation folder.
          </li>
        </ol>
      </div>
    </div>
  );
}
