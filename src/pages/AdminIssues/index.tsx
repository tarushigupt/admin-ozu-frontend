import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShipmentIssue } from '@/types/issue';
import { IssuesAPI } from '@/lib/api';
import IssueCard from './IssueCard';
import { Home, Map, Bike, RotateCcw, AlertCircle, RefreshCw, ClipboardList } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import './AdminIssues.css';

export default function AdminIssues() {
  const navigate = useNavigate();
  const [issues, setIssues] = useState<ShipmentIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] =
    useState<'all' | 'reported' | 'admin_responded' | 'resolved'>('all');
  const [respondingIssueIds, setRespondingIssueIds] = useState<Set<number>>(new Set());
  const isMountedRef = useRef(true);

  const fetchIssues = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const data = await IssuesAPI.getAll();
      if (isMountedRef.current) {
        setIssues(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch issues:', err);
      if (isMountedRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load issues. Please try again.');
      }
    } finally {
      if (isMountedRef.current && !silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    fetchIssues();
    
    // Use silent fetching for background updates to prevent disrupting user input
    const interval = setInterval(() => {
      // Only fetch in background if no issues are being responded to
      if (respondingIssueIds.size === 0) {
        fetchIssues(true);
      }
    }, 10000);
    
    return () => {
      isMountedRef.current = false;
      clearInterval(interval);
    };
  }, [respondingIssueIds.size]);

  const handleRespondStart = (issueId: number) => {
    setRespondingIssueIds(prev => new Set(prev).add(issueId));
  };

  const handleRespondEnd = (issueId: number) => {
    setRespondingIssueIds(prev => {
      const newSet = new Set(prev);
      newSet.delete(issueId);
      return newSet;
    });
    // Fetch fresh data after response is sent
    fetchIssues(true);
  };

  const filteredIssues = issues.filter(i =>
    filter === 'all' ? true : i.status === filter
  );

  const count = (s: ShipmentIssue['status']) =>
    issues.filter(i => i.status === s).length;

  return (
    <div className="ai-root">

      {/* ================= TOP BAR ================= */}
      <header className="px-4 pt-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* OZU LOGO */}
          <div className="w-[109px] h-[46px] flex items-center cursor-pointer" onClick={() => navigate('/shipment')}>
            <img
              src="/ozu-logo.png"
              alt="OZU"
              className="h-[32px] w-auto object-contain"
            />
          </div>
        </div>

        {/* PROFILE AVATAR */}
        <button
          onClick={() => navigate('/profile')}
          className="w-10 h-10 rounded-full overflow-hidden"
          aria-label="Profile"
        >
          <img
            src="/ava2.png"
            alt="Profile"
            className="w-full h-full object-cover"
          />
        </button>
      </header>

      <div className="ai-title-row">
        <div className="ai-title-block">
          <h2 className="ai-title">Delivery Issues</h2>

          <p className="ai-subtitle">
            Manage and respond to delivery issues
          </p>
        </div>

        <button
          onClick={() => fetchIssues()}
          className="ai-refresh-button"
          disabled={loading}
        >
          <RotateCcw className={`ai-refresh-icon ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* ================= FILTER CARDS ================= */}
      <div className="ai-filters-container">
        <div className="ai-filters-grid">
          <FilterBox
            label="All Issues"
            value={issues.length}
            active={filter === 'all'}
            onClick={() => setFilter('all')}
          />
          <FilterBox
            label="Need Response"
            value={count('reported')}
            color="red"
            active={filter === 'reported'}
            onClick={() => setFilter('reported')}
          />
          <FilterBox
            label="Waiting for Rider"
            value={count('admin_responded')}
            color="green"
            active={filter === 'admin_responded'}
            onClick={() => setFilter('admin_responded')}
          />
          <FilterBox
            label="Resolved"
            value={count('resolved')}
            color="blue"
            active={filter === 'resolved'}
            onClick={() => setFilter('resolved')}
          />
        </div>
      </div>

      {/* ================= ISSUE LIST ================= */}
      <div className="ai-issues-list">
        {error ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 min-h-[400px]">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <AlertCircle size={32} className="text-red-600" />
            </div>

            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Something went wrong
            </h3>

            <p className="text-gray-600 text-center mb-6 max-w-md text-sm">
              {error}
            </p>

            <Button onClick={() => fetchIssues()} variant="outline">
              <RefreshCw size={16} className="mr-2" />
              Try Again
            </Button>
          </div>
        ) : loading ? (
          <>
            {[1, 2, 3].map((i) => (
              <Card key={i} className="rounded-[20px] border border-[#E6E6E6] bg-white mb-3">
                <CardContent className="p-4 space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Skeleton className="w-3 h-3 rounded-full" />
                        <Skeleton className="h-5 w-40" />
                      </div>
                      <Skeleton className="h-4 w-32 mt-2" />
                    </div>
                    <Skeleton className="h-4 w-24" />
                  </div>
                  
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full rounded-lg" />
                    <Skeleton className="h-12 w-full rounded-lg" />
                    <Skeleton className="h-12 w-full rounded-lg" />
                  </div>
                  
                  <div className="bg-[#FFF3E0] rounded-lg p-3">
                    <Skeleton className="h-4 w-20 mb-2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4 mt-1" />
                  </div>
                  
                  <Skeleton className="h-10 w-full rounded-lg" />
                </CardContent>
              </Card>
            ))}
          </>
        ) : filteredIssues.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 min-h-[400px]">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <AlertCircle size={48} className="text-green-500" />
            </div>

            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {filter === 'all' ? 'No issues reported' : `No ${filter.replace('_', ' ')} issues`}
            </h3>

            <p className="text-gray-600 text-center mb-6 max-w-md text-sm">
              {filter === 'all' 
                ? "Great! All your deliveries are running smoothly without any reported issues."
                : `You don't have any ${filter.replace('_', ' ')} issues at the moment.`
              }
            </p>

            {filter !== 'all' && (
              <button
                onClick={() => setFilter('all')}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                View all issues
              </button>
            )}
          </div>
        ) : (
          filteredIssues.map(issue => (
            <IssueCard
              key={issue.id}
              issue={issue}
              onUpdate={() => handleRespondEnd(issue.id)}
              onRespondStart={() => handleRespondStart(issue.id)}
              onRespondCancel={() => handleRespondEnd(issue.id)}
            />
          ))
        )}
      </div>

        {/* ===== BOTTOM NAV (FIGMA EXACT) ===== */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 h-[76px] bg-white rounded-t-2xl shadow-[0_-1px_12px_rgba(0,0,0,0.11)]">
        <div className="max-w-[439px] mx-auto h-full flex justify-around items-center">
          {/* HOME */}
          <button
            onClick={() => navigate("/shipment")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <Home size={22} strokeWidth={1.8} />
            <span className="mt-1">HOME</span>
          </button>

          {/* ISSUES */}
          <button
            onClick={() => navigate("/issues")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <ClipboardList size={22} strokeWidth={1.8} />
            <span className="mt-1">ISSUES</span>
          </button>

          {/* MAP */}
          <button
            onClick={() => navigate("/map")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <Map size={22} strokeWidth={1.8} />
            <span className="mt-1">MAP</span>
          </button>

          {/* RIDERS */}
          <button
            onClick={() => navigate("/riders")}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-[#2B2B2B]"
          >
            <Bike size={22} strokeWidth={1.8} />
            <span className="mt-1">RIDERS</span>
          </button>
        </div>
      </nav>

    </div>
  );
}

/* ================= FILTER CARD ================= */

function FilterBox({
  label,
  value,
  active,
  onClick,
  color = 'gray',
}: any) {
  const colors: any = {
    gray: 'ai-filter-gray',
    red: 'ai-filter-red',
    green: 'ai-filter-green',
    blue: 'ai-filter-blue',
  };

  const activeClass = active ? 'ai-filter-active' : '';

  return (
    <button
      onClick={onClick}
      className={`ai-filter-box ${colors[color]} ${activeClass}`}
    >
      <div className="ai-filter-value">{value}</div>
      <div className="ai-filter-label">{label}</div>
    </button>
  );
}