import { Link } from 'react-router-dom';
import { Check, Sparkles, Zap, Crown } from 'lucide-react';

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    icon: Sparkles,
    features: [
      'AI Course Finder wizard',
      'Browse all courses and careers',
      'View job and internship listings',
      'Save up to 10 courses',
      'Track 1 career roadmap',
      'Basic recommendations',
    ],
    cta: 'Get Started',
    highlighted: false,
  },
  {
    name: 'Pro',
    price: '$9',
    period: 'per month',
    icon: Zap,
    features: [
      'Everything in Free',
      'Unlimited saved courses',
      'Track unlimited roadmaps',
      'AI-powered recommendations',
      'Skill gap analysis',
      'Priority support',
    ],
    cta: 'Upgrade to Pro',
    highlighted: true,
  },
  {
    name: 'Team',
    price: '$29',
    period: 'per month',
    icon: Crown,
    features: [
      'Everything in Pro',
      'Up to 10 team members',
      'Shared learning paths',
      'Team progress dashboard',
      'Custom career roadmaps',
      'Dedicated account manager',
    ],
    cta: 'Contact Us',
    highlighted: false,
  },
];

export default function Pricing() {
  return (
    <div className="container-max px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Simple, Transparent Pricing</h1>
        <p className="mt-3 text-slate-500 max-w-2xl mx-auto">
          Start free and upgrade when you're ready. No hidden fees, cancel anytime.
        </p>
        <span className="mt-3 inline-block badge bg-amber-100 text-amber-700">
          Free tier is fully functional — no payment required to use Course Compass
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {plans.map(plan => {
          const Icon = plan.icon;
          return (
            <div
              key={plan.name}
              className={`card p-6 sm:p-8 relative ${plan.highlighted ? 'border-violet-500 shadow-xl shadow-violet-500/10' : ''}`}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-1 text-xs font-semibold text-white shadow-lg">
                  Most Popular
                </span>
              )}
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${plan.highlighted ? 'bg-gradient-to-br from-violet-500 to-purple-600' : 'bg-slate-100'}`}>
                <Icon className={`h-6 w-6 ${plan.highlighted ? 'text-white' : 'text-slate-600'}`} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-slate-900">{plan.price}</span>
                <span className="text-sm text-slate-500">/{plan.period}</span>
              </div>
              <ul className="mt-6 space-y-3">
                {plan.features.map(feature => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-slate-600">
                    <Check className="h-4 w-4 text-violet-600 mt-0.5 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                to="/signup"
                className={`mt-6 w-full ${plan.highlighted ? 'btn-primary' : 'btn-secondary'}`}
              >
                {plan.cta}
              </Link>
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-2xl bg-slate-50 p-6 text-center">
        <p className="text-sm text-slate-500">
          All plans include access to our course catalog, career roadmaps, and community features.
          Pro and Team plans are not yet available for purchase — the Free tier provides full access to all current features.
        </p>
      </div>
    </div>
  );
}
