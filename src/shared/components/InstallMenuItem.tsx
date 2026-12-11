import { useState } from "react";
import { FiDownload, FiPlusSquare } from "react-icons/fi";
import { IoShareOutline } from "react-icons/io5";
import { promptInstall, useInstallMode } from "@/shared/pwa/install";

/**
 * "Install app" entry for the signed-in sidebars. Shows only while the app can still be installed
 * (disappears once installed), so it never nags and never stays forever.
 */
export default function InstallMenuItem() {
  const mode = useInstallMode();
  const [showHelp, setShowHelp] = useState(false);

  if (mode === "none") return null;

  const onClick = () => {
    if (mode === "native") void promptInstall();
    else setShowHelp((v) => !v);
  };

  return (
    <div>
      <button
        onClick={onClick}
        className="w-full flex items-center px-3 py-2.5 rounded-lg font-poppins text-xs md:text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 transition-colors"
      >
        <FiDownload className="w-5 h-5 mr-3 shrink-0" />
        Install app
      </button>
      {mode === "ios" && showHelp && (
        <p className="mt-2 px-3 font-poppins text-xs text-neutral-600 leading-relaxed">
          Tap <IoShareOutline className="inline -mt-1 text-primary-600" aria-label="Share" /> in Safari, then{" "}
          <span className="font-medium text-neutral-900">
            Add to Home Screen <FiPlusSquare className="inline -mt-0.5" />
          </span>
          .
        </p>
      )}
    </div>
  );
}
