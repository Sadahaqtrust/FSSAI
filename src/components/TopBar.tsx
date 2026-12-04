interface TopBarProps {
  onOpenPublishModal: () => void;
}

export function TopBar({ onOpenPublishModal }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5DFD3] bg-[#FBF9F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-8 px-5 py-4 sm:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-serif text-lg font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D]"
        >
          foodsafety.sadahaq.org
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]"
        >
          <a
            href="#gazette"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1917] hover:underline underline-offset-4"
          >
            Gazette
          </a>
          <a
            href="#testing-labs"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1917] hover:underline underline-offset-4"
          >
            Testing Labs
          </a>
          <a
            href="#citizen-agent"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1917] hover:underline underline-offset-4"
          >
            Haryana AI
          </a>
          <a
            href="#labelling-ecommerce"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1917] hover:underline underline-offset-4"
          >
            Labelling &amp; Acts
          </a>
          <a
            href="#syndication"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1917] hover:underline underline-offset-4"
          >
            Syndication
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenPublishModal}
            className="cursor-pointer whitespace-nowrap shrink-0 bg-[#14532D] px-4 py-2 text-sm font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            Publish Notice
          </button>
        </div>
      </div>
    </header>
  );
}
