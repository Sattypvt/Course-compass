import { Link } from 'react-router-dom';
import { Compass, Mail, Github, Twitter, Linkedin } from 'lucide-react';

const footerLinks = {
  Platform: [
    { label: 'Courses', path: '/courses' },
    { label: 'Careers', path: '/careers' },
    { label: 'Jobs', path: '/jobs' },
    { label: 'Internships', path: '/internships' },
  ],
  Resources: [
    { label: 'Mentors', path: '/mentors' },
    { label: 'Pricing', path: '/pricing' },
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Source Code', path: '/source-code' },
  ],
  Company: [
    { label: 'Privacy Policy', path: '/privacy' },
    { label: 'Terms of Service', path: '/terms' },
  ],
};

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="container-max px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-600">
                <Compass className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-slate-900">Course Compass</span>
            </Link>
            <p className="text-sm text-slate-500 max-w-xs">
              AI-powered course and career guidance platform helping students navigate their future.
            </p>
            <div className="flex gap-3">
              <a href="#" className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-violet-100 hover:text-violet-700" aria-label="Twitter">
                <Twitter className="h-4 w-4" />
              </a>
              <a href="#" className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-violet-100 hover:text-violet-700" aria-label="LinkedIn">
                <Linkedin className="h-4 w-4" />
              </a>
              <a href="#" className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-violet-100 hover:text-violet-700" aria-label="GitHub">
                <Github className="h-4 w-4" />
              </a>
              <a href="#" className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-violet-100 hover:text-violet-700" aria-label="Email">
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          {Object.entries(footerLinks).map(([section, links]) => (
            <div key={section}>
              <h3 className="text-sm font-semibold text-slate-900 mb-4">{section}</h3>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.path}
                      className="text-sm text-slate-500 hover:text-violet-700 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} Course Compass. All rights reserved.
          </p>
          <p className="text-xs text-slate-400">
            Courses link to real providers (Coursera, edX, Udemy, freeCodeCamp, etc.). Jobs and internships reference real companies with genuine career page links. Mentor profiles are representative samples.
          </p>
        </div>
      </div>
    </footer>
  );
}
