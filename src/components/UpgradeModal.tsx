import { X, Check } from 'lucide-react';
import { CrownIcon } from './BrandAssets.tsx';

export function UpgradeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  const plans = [
    {
      name: 'Personal',
      subtitle: 'For everyday media checks',
      price: '$0',
      period: 'forever',
      features: [
        'Direct media streaming downloads',
        'Public oEmbed metadata lookup',
        'Download history & search',
        'Light & dark appearance',
      ],
      current: true,
    },
    {
      name: 'Pro Workspace',
      subtitle: 'For creators & media teams',
      price: '$9',
      period: '/ month',
      features: [
        'Multiple authorized provider endpoints',
        'Extended 2 GB streaming file limit',
        'Priority AI metadata assistant',
        'Multi-device cloud sync ready',
      ],
      current: false,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18213D]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#191F36] border border-[#E5E3F2] dark:border-[#2C3454] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFEFF8] dark:border-[#28304F]">
          <div className="flex items-center gap-2.5">
            <CrownIcon className="w-8 h-7" />
            <div>
              <h3 className="text-base font-bold text-[#18213D] dark:text-white">
                Khan Downloaders Plans
              </h3>
              <p className="text-xs text-[#777B91] dark:text-slate-400">
                Billing is preview-only in this environment.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl text-[#777B91] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-5 border flex flex-col ${
                !plan.current
                  ? 'border-[#7047E8] bg-gradient-to-b from-[#F8F5FF] to-white dark:from-[#26204A] dark:to-[#191F36]'
                  : 'border-[#E5E3F2] dark:border-[#2C3454] bg-white dark:bg-[#14192C]'
              }`}
            >
              <h4 className="text-base font-bold text-[#18213D] dark:text-white">{plan.name}</h4>
              <p className="text-xs text-[#777B91] dark:text-slate-400 mt-0.5">{plan.subtitle}</p>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-[#18213D] dark:text-white tabular-nums">
                  {plan.price}
                </span>
                <span className="text-xs text-[#777B91] dark:text-slate-400">{plan.period}</span>
              </div>
              <ul className="mt-4 space-y-2.5 flex-1">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-xs text-[#3C425E] dark:text-slate-200">
                    <span className="w-4 h-4 rounded-full bg-[#16A34A]/15 text-[#16A34A] dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onClose}
                className={`mt-5 w-full py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer ${
                  !plan.current
                    ? 'khan-gradient-btn text-white'
                    : 'bg-[#F3F2FA] dark:bg-white/10 text-[#18213D] dark:text-white'
                }`}
              >
                {plan.current ? 'Current Plan' : 'Got It'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
