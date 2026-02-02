import { Github, Info } from 'lucide-react';

interface FooterProps {
  onAboutClick: () => void;
}

export function Footer({ onAboutClick }: FooterProps) {
  return (
    <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 z-[1000] bg-white/90 backdrop-blur-sm rounded-full shadow-md px-4 py-1.5 flex items-center gap-4 text-sm">
      <button
        onClick={onAboutClick}
        className="flex items-center gap-1.5 text-gray-600 hover:text-[#E91E8C] transition-colors"
      >
        <Info className="w-4 h-4" />
        <span>Acerca de</span>
      </button>
      <span className="text-gray-300">|</span>
      <a
        href="https://github.com/kalinbas/mercomuna-map"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 text-gray-600 hover:text-[#E91E8C] transition-colors"
      >
        <Github className="w-4 h-4" />
        <span>GitHub</span>
      </a>
    </div>
  );
}
