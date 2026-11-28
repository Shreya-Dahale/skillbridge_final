import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Github, Globe, Linkedin, Mail, Twitter } from 'lucide-react';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-300 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Company Info */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-primary-600 text-white flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">SkillBridge</span>
            </Link>
            <p className="text-sm text-gray-400 leading-relaxed">
              Bridging career breaks and skill verification through AI-powered portfolio evidence,
              assessments, and returnship-friendly hiring.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="SkillBridge on LinkedIn"
                className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="SkillBridge on GitHub"
                className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                aria-label="SkillBridge on Twitter"
                className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href="mailto:hello@skillbridge.app"
                aria-label="Email SkillBridge"
                className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* For Candidates */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              For Candidates
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/candidate/dashboard" className="text-gray-400 hover:text-white transition-colors">
                  Candidate Dashboard
                </Link>
              </li>
              <li>
                <Link
                  to="/candidate/dashboard?tab=assessments"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Skill Assessments
                </Link>
              </li>
              <li>
                <Link to="/candidate/profile" className="text-gray-400 hover:text-white transition-colors">
                  Career Break Storytelling
                </Link>
              </li>
              <li>
                <Link
                  to="/candidate/dashboard?tab=jobs"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Returnship Opportunities
                </Link>
              </li>
            </ul>
          </div>

          {/* For Employers */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              For Employers
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/employer/dashboard" className="text-gray-400 hover:text-white transition-colors">
                  Employer Dashboard
                </Link>
              </li>
              <li>
                <Link
                  to="/employer/dashboard?tab=candidates"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Verified Talent Search
                </Link>
              </li>
              <li>
                <Link
                  to="/employer/dashboard?tab=post-job"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Post a Role
                </Link>
              </li>
              <li>
                <Link to="/employer/profile" className="text-gray-400 hover:text-white transition-colors">
                  Company Profile
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Resources
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/#about" className="text-gray-400 hover:text-white transition-colors">
                  How SkillBridge Works
                </a>
              </li>
              <li>
                <Link to="/register" className="text-gray-400 hover:text-white transition-colors">
                  Get Started
                </Link>
              </li>
              <li>
                <a href="/#features" className="text-gray-400 hover:text-white transition-colors">
                  AI Skill Verification
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@skillbridge.app"
                  className="inline-flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Help &amp; Support
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>&copy; {currentYear} SkillBridge. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="/#privacy" className="hover:text-gray-300 transition-colors">
              Privacy Policy
            </a>
            <a href="/#terms" className="hover:text-gray-300 transition-colors">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
