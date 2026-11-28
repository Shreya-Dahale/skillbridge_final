import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  CheckCheck,
  ChevronDown,
  Compass,
  FileCheck2,
  FileText,
  Flame,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import type { Notification } from '../types';

export const Navbar: React.FC = () => {
  const { user, profile, role, switchRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  const activeRole = role || 'candidate';

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
      active
        ? 'bg-primary-50 text-primary-700'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
    }`;

  const mobileLinkClass = (active: boolean) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors duration-150 ${
      active
        ? 'bg-primary-50 text-primary-700'
        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
    }`;

  const handleRoleToggle = (targetRole: 'candidate' | 'employer') => {
    switchRole(targetRole);
    if (targetRole === 'employer') {
      navigate('/employer/dashboard');
    } else {
      navigate('/candidate/dashboard');
    }
  };

  const renderDesktopMiddleLinks = () => {
    if (activeRole === 'employer') {
      return (
        <>
          <Link
            to="/employer/dashboard"
            className={navLinkClass(location.pathname === '/employer/dashboard')}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <Link
            to="/employer/candidates/search"
            className={navLinkClass(location.pathname.startsWith('/employer/candidates'))}
          >
            <Users className="w-4 h-4" />
            Candidates
          </Link>
          <Link
            to="/employer/shortlist"
            className={navLinkClass(location.pathname === '/employer/shortlist')}
          >
            <Flame className="w-4 h-4 text-amber-500" />
            Shortlist
          </Link>
          <Link
            to="/employer/jobs/new"
            className={navLinkClass(location.pathname === '/employer/jobs/new')}
          >
            <PlusCircle className="w-4 h-4 text-primary-600" />
            Post Job
          </Link>
          <Link
            to="/employer/jobs"
            className={navLinkClass(location.pathname === '/employer/jobs')}
          >
            <Briefcase className="w-4 h-4" />
            My Jobs
          </Link>
          <Link
            to="/employer/projects"
            className={navLinkClass(location.pathname === '/employer/projects')}
          >
            <FileCheck2 className="w-4 h-4 text-teal-600" />
            Projects
          </Link>
          <Link
            to="/employer/programs"
            className={navLinkClass(location.pathname === '/employer/programs')}
          >
            <GraduationCap className="w-4 h-4 text-primary-600" />
            Fellowships
          </Link>
          <Link
            to="/employer/profile"
            className={navLinkClass(location.pathname === '/employer/profile')}
          >
            <Briefcase className="w-4 h-4" />
            Company &amp; Jobs
          </Link>
        </>
      );
    }

    return (
      <>
        <Link
          to="/candidate/dashboard"
          className={navLinkClass(location.pathname === '/candidate/dashboard')}
        >
          <LayoutDashboard className="w-4 h-4" />
          Dashboard
        </Link>
        <Link
          to="/candidate/programs"
          className={navLinkClass(location.pathname === '/candidate/programs')}
        >
          <GraduationCap className="w-4 h-4 text-primary-600" />
          Fellowships
        </Link>
        <Link
          to="/candidate/mentors"
          className={navLinkClass(location.pathname === '/candidate/mentors')}
        >
          <Users className="w-4 h-4 text-emerald-600" />
          Mentors
        </Link>
        <Link
          to="/candidate/skill-gap"
          className={navLinkClass(location.pathname === '/candidate/skill-gap')}
        >
          <Sparkles className="w-4 h-4 text-accent-600" />
          Skill Gap
        </Link>
        <Link
          to="/candidate/assessments"
          className={navLinkClass(location.pathname === '/candidate/assessments')}
        >
          <Award className="w-4 h-4 text-indigo-600" />
          Assessments
        </Link>
        <Link
          to="/candidate/evidence"
          className={navLinkClass(location.pathname === '/candidate/evidence')}
        >
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          Evidence
        </Link>
        <Link
          to="/candidate/gap-docs"
          className={navLinkClass(location.pathname === '/candidate/gap-docs')}
        >
          <FileText className="w-4 h-4 text-purple-600" />
          Gap Docs
        </Link>
        <Link
          to="/candidate/onboarding-planner"
          className={navLinkClass(location.pathname === '/candidate/onboarding-planner')}
        >
          <Compass className="w-4 h-4 text-amber-600" />
          Ramp-Up
        </Link>
        <Link
          to="/candidate/inbox"
          className={navLinkClass(location.pathname === '/candidate/inbox')}
        >
          <Bell className="w-4 h-4 text-rose-600" />
          Inbox
        </Link>
        <Link
          to="/candidate/projects"
          className={navLinkClass(location.pathname === '/candidate/projects')}
        >
          <FileCheck2 className="w-4 h-4 text-teal-600" />
          Projects
        </Link>
        <Link
          to="/candidate/profile"
          className={navLinkClass(location.pathname === '/candidate/profile')}
        >
          <UserIcon className="w-4 h-4" />
          Profile
        </Link>
      </>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link
            to={activeRole === 'employer' ? '/employer/dashboard' : '/candidate/dashboard'}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-9 h-9 rounded-lg bg-primary-600 text-white flex items-center justify-center shadow-sm group-hover:bg-primary-700 transition-colors">
              <Compass className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900">
              Skill<span className="text-primary-600">Bridge</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {renderDesktopMiddleLinks()}
          </nav>

          {/* Right Controls: Role Switcher & Profile View */}
          <div className="hidden md:flex items-center gap-3">
            {/* 1-Click Role Switcher Pill */}
            <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleRoleToggle('candidate')}
                className={`rounded-md px-3 py-1.5 transition-all ${
                  activeRole === 'candidate'
                    ? 'bg-white text-primary-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Candidate View
              </button>
              <button
                type="button"
                onClick={() => handleRoleToggle('employer')}
                className={`rounded-md px-3 py-1.5 transition-all ${
                  activeRole === 'employer'
                    ? 'bg-white text-primary-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Employer View
              </button>
            </div>

            {/* Quick Profile Link */}
            <Link
              to={activeRole === 'employer' ? '/employer/profile' : '/candidate/profile'}
              className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-medium text-gray-700"
            >
              <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 font-bold flex items-center justify-center text-[10px]">
                {activeRole === 'employer' ? 'E' : 'C'}
              </div>
              <span className="max-w-[120px] truncate">
                {activeRole === 'employer' ? 'Acme Corp' : 'Alex Morgan'}
              </span>
            </Link>
          </div>

          {/* Mobile menu trigger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-3">
          <div className="flex items-center gap-2 mb-2 p-1 bg-gray-100 rounded-lg text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleRoleToggle('candidate')}
              className={`flex-1 py-1.5 rounded-md ${
                activeRole === 'candidate' ? 'bg-white text-primary-700 shadow-xs' : 'text-gray-600'
              }`}
            >
              Candidate
            </button>
            <button
              type="button"
              onClick={() => handleRoleToggle('employer')}
              className={`flex-1 py-1.5 rounded-md ${
                activeRole === 'employer' ? 'bg-white text-primary-700 shadow-xs' : 'text-gray-600'
              }`}
            >
              Employer
            </button>
          </div>

          {activeRole === 'employer' ? (
            <>
              <Link to="/employer/dashboard" className={mobileLinkClass(location.pathname === '/employer/dashboard')}>
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              <Link to="/employer/profile" className={mobileLinkClass(location.pathname === '/employer/profile')}>
                <Briefcase className="w-4 h-4" />
                Company &amp; Jobs
              </Link>
            </>
          ) : (
            <>
              <Link to="/candidate/dashboard" className={mobileLinkClass(location.pathname === '/candidate/dashboard')}>
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              <Link to="/candidate/skill-gap" className={mobileLinkClass(location.pathname === '/candidate/skill-gap')}>
                <Sparkles className="w-4 h-4 text-accent-600" />
                Skill Gap
              </Link>
              <Link to="/candidate/assessments" className={mobileLinkClass(location.pathname === '/candidate/assessments')}>
                <Award className="w-4 h-4 text-primary-600" />
                Assessments
              </Link>
              <Link to="/candidate/evidence" className={mobileLinkClass(location.pathname === '/candidate/evidence')}>
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                Evidence &amp; Passport
              </Link>
              <Link to="/candidate/profile" className={mobileLinkClass(location.pathname === '/candidate/profile')}>
                <UserIcon className="w-4 h-4" />
                Profile
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
