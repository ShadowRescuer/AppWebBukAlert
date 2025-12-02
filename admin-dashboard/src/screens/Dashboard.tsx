import React, { useState, useEffect } from 'react';
import { AuthUser } from '../auth';
import { logoutUser } from '../auth';
import { supabase, CallLog, EmergencyTeam, UserProfile } from '../supabase';
import VideoCallComponent from '../components/VideoCallComponent';
import UserManagement from '../components/UserManagement';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import AccessControl from '../components/AccessControl';
import { SignalingService, createSignalingService } from '../signaling';
import { SignalingMessage } from '../../../shared/webrtc';

interface DashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

interface CallWithDetails extends CallLog {
  citizen?: UserProfile;
  team?: EmergencyTeam;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'calls' | 'teams' | 'users' | 'reports' | 'analytics' | 'access'>('overview');
  const [callLogs, setCallLogs] = useState<CallWithDetails[]>([]);
  const [teams, setTeams] = useState<EmergencyTeam[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [incomingCall, setIncomingCall] = useState<{
    callId: string;
    callerId: string;
    callerInfo: any;
  } | null>(null);
  const [activeCall, setActiveCall] = useState<{
    callId: string;
    callerId: string;
    callerInfo: any;
  } | null>(null);
  const [callLogsSearch, setCallLogsSearch] = useState('');
  const [callLogsFilter, setCallLogsFilter] = useState<'all' | 'completed' | 'missed' | 'ongoing'>('all');
  const [callLogsPage, setCallLogsPage] = useState(1);
  const [totalCallLogs, setTotalCallLogs] = useState(0);
  const CALLS_PER_PAGE = 20;
  const [reports, setReports] = useState<any[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [loadingReports, setLoadingReports] = useState(false);

  useEffect(() => {
    loadDashboardData();
    initializeSignaling();
  }, []);

  const initializeSignaling = () => {
    // Initialize signaling service for receiving calls
    const signalingService = createSignalingService(
      supabase,
      user.id,
      handleIncomingSignalingMessage
    );

    // Store reference for cleanup
    (window as any).signalingService = signalingService;
  };

  const handleIncomingSignalingMessage = (message: SignalingMessage) => {
    switch (message.type) {
      case 'call-request':
        if (!activeCall && !incomingCall) {
          setIncomingCall({
            callId: message.callId!,
            callerId: message.from,
            callerInfo: message.data
          });
        }
        break;
      case 'call-ended':
        if (activeCall?.callId === message.callId) {
          setActiveCall(null);
        }
        break;
    }
  };

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Load teams first
      const { data: teamsData } = await supabase
        .from('emergency_teams')
        .select('*')
        .order('name');

      // Load users
      const { data: usersData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      setTeams(teamsData || []);
      setUsers(usersData || []);

      // Load call logs with pagination
      await loadCallLogs(1);

      // Load reports for current month
      await loadReports();
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCallLogs = async (page: number = 1, search: string = '', status: string = 'all') => {
    try {
      let query = supabase
        .from('call_logs')
        .select('*', { count: 'exact' })
        .order('start_time', { ascending: false });

      // Apply status filter
      if (status !== 'all') {
        query = query.eq('status', status);
      }

      // Apply search filter (search by call ID or team name)
      if (search) {
        // This is a simplified search - in production, you might want more complex search
        // For now, we'll filter on the client side after fetching
      }

      // Apply pagination
      const from = (page - 1) * CALLS_PER_PAGE;
      const to = from + CALLS_PER_PAGE - 1;
      query = query.range(from, to);

      const { data: calls, count, error } = await query;

      if (error) throw error;

      // Enrich call logs with citizen and team information
      const enrichedCalls: CallWithDetails[] = (calls || []).map(call => ({
        ...call,
        citizen: users.find(u => u.id === call.citizen_id),
        team: teams.find(t => t.id === call.team_id)
      }));

      // Apply client-side search filter if needed
      let filteredCalls = enrichedCalls;
      if (search) {
        filteredCalls = enrichedCalls.filter(call =>
          call.id.toLowerCase().includes(search.toLowerCase()) ||
          call.team?.name.toLowerCase().includes(search.toLowerCase()) ||
          call.citizen?.full_name.toLowerCase().includes(search.toLowerCase())
        );
      }

      setCallLogs(filteredCalls);
      setTotalCallLogs(count || 0);
      setCallLogsPage(page);
    } catch (error) {
      console.error('Error loading call logs:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      onLogout();
    } catch (error: any) {
      alert('Error logging out: ' + error.message);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusClasses = {
      ongoing: 'status-ongoing',
      completed: 'status-completed',
      missed: 'status-missed',
    };
    return statusClasses[status as keyof typeof statusClasses] || 'status-unknown';
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const renderOverview = () => {
    const totalCalls = callLogs.length;
    const completedCalls = callLogs.filter(call => call.status === 'completed').length;
    const ongoingCalls = callLogs.filter(call => call.status === 'ongoing').length;
    const missedCalls = callLogs.filter(call => call.status === 'missed').length;

    return (
      <div className="overview">
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Calls</h3>
            <div className="stat-number">{totalCalls}</div>
          </div>
          <div className="stat-card">
            <h3>Completed Calls</h3>
            <div className="stat-number completed">{completedCalls}</div>
          </div>
          <div className="stat-card">
            <h3>Ongoing Calls</h3>
            <div className="stat-number ongoing">{ongoingCalls}</div>
          </div>
          <div className="stat-card">
            <h3>Missed Calls</h3>
            <div className="stat-number missed">{missedCalls}</div>
          </div>
        </div>

        <div className="recent-calls">
          <h3>Recent Call Logs</h3>
          <div className="recent-calls-list">
            {callLogs.slice(0, 5).map((call) => (
              <div key={call.id} className="recent-call-item">
                <div className="recent-call-header">
                  <div className="recent-call-team">
                    <strong>{call.team?.name || 'Unknown Team'}</strong>
                    <span className="recent-call-type">{call.team?.type || ''}</span>
                  </div>
                  <span className={`status-badge small ${getStatusBadge(call.status)}`}>
                    {call.status}
                  </span>
                </div>
                <div className="recent-call-details">
                  <span className="recent-call-citizen">
                    {call.citizen?.full_name || 'Unknown Citizen'}
                  </span>
                  <span className="recent-call-time">
                    {formatDate(call.start_time)} at {formatTime(call.start_time)}
                  </span>
                  <span className="recent-call-duration">
                    Duration: {formatDuration(call.duration)}
                  </span>
                </div>
              </div>
            ))}
            {callLogs.length === 0 && (
              <div className="no-recent-calls">
                No recent calls to display
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderCalls = () => {
    const totalPages = Math.ceil(totalCallLogs / CALLS_PER_PAGE);

    return (
      <div className="calls-section">
        <div className="calls-header">
          <h3>Call Logs</h3>
          <div className="calls-stats">
            <span>Total: {totalCallLogs} calls</span>
            <span>Completed: {callLogs.filter(c => c.status === 'completed').length}</span>
            <span>Missed: {callLogs.filter(c => c.status === 'missed').length}</span>
            <span>Ongoing: {callLogs.filter(c => c.status === 'ongoing').length}</span>
          </div>
        </div>

        {/* Search and Filter Controls */}
        <div className="calls-controls">
          <div className="search-container">
            <input
              type="text"
              placeholder="Search by Call ID, Team, or Citizen..."
              value={callLogsSearch}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-container">
            <select
              value={callLogsFilter}
              onChange={(e) => handleFilterChange(e.target.value as any)}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="missed">Missed</option>
              <option value="ongoing">Ongoing</option>
            </select>
          </div>
        </div>

        {/* Call Logs Table */}
        <div className="calls-table-container">
          <table className="calls-table">
            <thead>
              <tr>
                <th>Call ID</th>
                <th>Citizen</th>
                <th>Team</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Duration</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {callLogs.map((call) => (
                <tr key={call.id}>
                  <td className="call-id-cell">
                    <span className="call-id">{call.id.slice(-8)}</span>
                  </td>
                  <td>
                    <div className="citizen-info">
                      <div className="citizen-name">{call.citizen?.full_name || 'Unknown'}</div>
                      <div className="citizen-email">{call.citizen?.email || ''}</div>
                    </div>
                  </td>
                  <td>
                    <div className="team-info">
                      <div className="team-name">{call.team?.name || 'Unknown Team'}</div>
                      <div className="team-type">{call.team?.type || ''}</div>
                    </div>
                  </td>
                  <td>
                    <div className="timestamp">
                      <div className="date">{formatDate(call.start_time)}</div>
                      <div className="time">{formatTime(call.start_time)}</div>
                    </div>
                  </td>
                  <td>
                    {call.end_time ? (
                      <div className="timestamp">
                        <div className="date">{formatDate(call.end_time)}</div>
                        <div className="time">{formatTime(call.end_time)}</div>
                      </div>
                    ) : (
                      <span className="no-end-time">-</span>
                    )}
                  </td>
                  <td className="duration-cell">
                    <span className={`duration ${call.duration ? 'completed' : 'pending'}`}>
                      {formatDuration(call.duration)}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${getStatusBadge(call.status)}`}>
                      {call.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pagination">
            <button
              onClick={() => handlePageChange(callLogsPage - 1)}
              disabled={callLogsPage <= 1}
              className="pagination-btn"
            >
              ← Previous
            </button>

            <span className="pagination-info">
              Page {callLogsPage} of {totalPages}
            </span>

            <button
              onClick={() => handlePageChange(callLogsPage + 1)}
              disabled={callLogsPage >= totalPages}
              className="pagination-btn"
            >
              Next →
            </button>
          </div>
        )}

        {/* Empty State */}
        {callLogs.length === 0 && !loading && (
          <div className="empty-state">
            <div className="empty-icon">📞</div>
            <h4>No Call Logs Found</h4>
            <p>
              {callLogsSearch || callLogsFilter !== 'all'
                ? 'Try adjusting your search or filter criteria.'
                : 'Emergency calls will appear here when citizens make calls.'}
            </p>
          </div>
        )}
      </div>
    );
  };

  const renderTeams = () => (
    <div className="teams-section">
      <h3>Emergency Teams</h3>
      <div className="teams-grid">
        {teams.map((team) => (
          <div key={team.id} className="team-card">
            <h4>{team.name}</h4>
            <p><strong>Type:</strong> {team.type}</p>
            <p><strong>Hotline:</strong> {team.hotline}</p>
            <p><strong>Location:</strong> {team.address}</p>
            <p><strong>Coordinates:</strong> {team.latitude}, {team.longitude}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className="users-section">
      <h3>User Management</h3>
      <div className="users-table">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>User Type</th>
              <th>Team</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.full_name}</td>
                <td>{user.email}</td>
                <td>{user.user_type}</td>
                <td>{teams.find(t => t.id === user.team_id)?.name || 'N/A'}</td>
                <td>{new Date(user.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const handleCallAccepted = (callData: { callId: string; callerId: string; callerInfo: any }) => {
    setIncomingCall(null);
    setActiveCall(callData);
  };

  const handleCallEnded = () => {
    setActiveCall(null);
  };

  const handleCallRejected = () => {
    setIncomingCall(null);
  };

  const handleSearchChange = (search: string) => {
    setCallLogsSearch(search);
    loadCallLogs(1, search, callLogsFilter);
  };

  const handleFilterChange = (filter: 'all' | 'completed' | 'missed' | 'ongoing') => {
    setCallLogsFilter(filter);
    loadCallLogs(1, callLogsSearch, filter);
  };

  const handlePageChange = (page: number) => {
    loadCallLogs(page, callLogsSearch, callLogsFilter);
  };

  const loadReports = async (monthYear: string = selectedMonth) => {
    setLoadingReports(true);
    try {
      const [year, month] = monthYear.split('-');

      // Try to get existing reports first
      const { data: existingReports, error: fetchError } = await supabase
        .from('reports')
        .select(`
          *,
          team:emergency_teams(name, type)
        `)
        .eq('year', parseInt(year))
        .eq('month', month)
        .order('team_id');

      if (fetchError) throw fetchError;

      if (existingReports && existingReports.length > 0) {
        setReports(existingReports);
      } else {
        // Generate reports if they don't exist
        await generateMonthlyReports(parseInt(year), parseInt(month));
      }
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoadingReports(false);
    }
  };

  const generateMonthlyReports = async (year: number, month: number) => {
    try {
      // Get all emergency teams
      const { data: teams, error: teamsError } = await supabase
        .from('emergency_teams')
        .select('*')
        .order('name');

      if (teamsError) throw teamsError;

      const reportsData = [];

      for (const team of teams || []) {
        // Get call statistics for this team and month
        const startOfMonth = new Date(year, month - 1, 1);
        const endOfMonth = new Date(year, month, 1);

        const { data: calls, error: callsError } = await supabase
          .from('call_logs')
          .select('status, duration')
          .eq('team_id', team.id)
          .gte('start_time', startOfMonth.toISOString())
          .lt('start_time', endOfMonth.toISOString());

        if (callsError) throw callsError;

        const totalCalls = calls?.length || 0;
        const completedCalls = calls?.filter(call => call.status === 'completed').length || 0;
        const missedCalls = calls?.filter(call => call.status === 'missed').length || 0;
        const ongoingCalls = calls?.filter(call => call.status === 'ongoing').length || 0;

        // Calculate average duration for completed calls
        const completedCallDurations = calls?.filter(call => call.status === 'completed' && call.duration)
          .map(call => call.duration) || [];

        const averageDuration = completedCallDurations.length > 0
          ? completedCallDurations.reduce((sum, duration) => sum + duration, 0) / completedCallDurations.length
          : 0;

        // Insert or update report
        const { data: report, error: reportError } = await supabase
          .from('reports')
          .upsert({
            team_id: team.id,
            month: `${year}-${String(month).padStart(2, '0')}`,
            year,
            total_calls: totalCalls,
            completed_calls: completedCalls,
            missed_calls: missedCalls,
            average_duration: Math.round(averageDuration * 100) / 100
          }, {
            onConflict: 'team_id,month,year'
          })
          .select(`
            *,
            team:emergency_teams(name, type)
          `)
          .single();

        if (reportError) throw reportError;

        reportsData.push(report);
      }

      setReports(reportsData);
    } catch (error) {
      console.error('Error generating reports:', error);
      alert('Failed to generate monthly reports');
    }
  };

  const handleMonthChange = (monthYear: string) => {
    setSelectedMonth(monthYear);
    loadReports(monthYear);
  };

  const exportReports = () => {
    const csvContent = [
      ['Team', 'Type', 'Total Calls', 'Completed', 'Missed', 'Avg Duration (sec)'],
      ...reports.map(report => [
        report.team?.name || 'Unknown',
        report.team?.type || 'Unknown',
        report.total_calls,
        report.completed_calls,
        report.missed_calls,
        report.average_duration
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bukalert-reports-${selectedMonth}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const renderReports = () => {
    const totalCalls = reports.reduce((sum, report) => sum + report.total_calls, 0);
    const totalCompleted = reports.reduce((sum, report) => sum + report.completed_calls, 0);
    const totalMissed = reports.reduce((sum, report) => sum + report.missed_calls, 0);
    const avgResponseRate = totalCalls > 0 ? ((totalCompleted / totalCalls) * 100).toFixed(1) : '0.0';

    const getMonthOptions = () => {
      const options = [];
      const now = new Date();
      for (let i = 0; i < 12; i++) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const label = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
        options.push({ value, label });
      }
      return options;
    };

    return (
      <div className="reports-section">
        <div className="reports-header">
          <h3>Monthly Incident Reports</h3>
          <div className="reports-controls">
            <select
              value={selectedMonth}
              onChange={(e) => handleMonthChange(e.target.value)}
              className="month-select"
            >
              {getMonthOptions().map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => loadReports(selectedMonth)}
              className="refresh-btn"
              disabled={loadingReports}
            >
              {loadingReports ? 'Loading...' : '🔄 Refresh'}
            </button>
            <button
              onClick={exportReports}
              className="export-btn"
              disabled={reports.length === 0}
            >
              📊 Export CSV
            </button>
          </div>
        </div>

        {/* Summary Statistics */}
        <div className="reports-summary">
          <div className="summary-card">
            <h4>Total Incidents</h4>
            <div className="summary-value">{totalCalls}</div>
          </div>
          <div className="summary-card">
            <h4>Resolved</h4>
            <div className="summary-value success">{totalCompleted}</div>
          </div>
          <div className="summary-card">
            <h4>Unresolved</h4>
            <div className="summary-value warning">{totalMissed}</div>
          </div>
          <div className="summary-card">
            <h4>Response Rate</h4>
            <div className="summary-value info">{avgResponseRate}%</div>
          </div>
        </div>

        {/* Reports Table */}
        <div className="reports-table-container">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Emergency Team</th>
                <th>Type</th>
                <th>Total Calls</th>
                <th>Completed</th>
                <th>Missed</th>
                <th>Success Rate</th>
                <th>Avg Duration</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => {
                const successRate = report.total_calls > 0
                  ? ((report.completed_calls / report.total_calls) * 100).toFixed(1)
                  : '0.0';

                return (
                  <tr key={report.id}>
                    <td className="team-name-cell">
                      <div className="team-name">{report.team?.name || 'Unknown Team'}</div>
                    </td>
                    <td>
                      <span className={`team-type-badge ${report.team?.type || 'unknown'}`}>
                        {report.team?.type || 'Unknown'}
                      </span>
                    </td>
                    <td className="calls-cell">{report.total_calls}</td>
                    <td className="completed-cell">{report.completed_calls}</td>
                    <td className="missed-cell">{report.missed_calls}</td>
                    <td className="rate-cell">
                      <span className={`rate-badge ${parseFloat(successRate) >= 80 ? 'good' : parseFloat(successRate) >= 60 ? 'fair' : 'poor'}`}>
                        {successRate}%
                      </span>
                    </td>
                    <td className="duration-cell">
                      {report.average_duration > 0
                        ? `${Math.floor(report.average_duration / 60)}:${String(Math.round(report.average_duration % 60)).padStart(2, '0')}`
                        : 'N/A'
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Empty State */}
        {reports.length === 0 && !loadingReports && (
          <div className="reports-empty">
            <div className="empty-icon">📊</div>
            <h4>No Reports Available</h4>
            <p>
              {selectedMonth === new Date().toISOString().slice(0, 7)
                ? 'Reports will be generated when emergency calls are made this month.'
                : 'No emergency calls were recorded for the selected month.'}
            </p>
            <button
              onClick={() => generateMonthlyReports(
                parseInt(selectedMonth.split('-')[0]),
                parseInt(selectedMonth.split('-')[1])
              )}
              className="generate-btn"
            >
              Generate Report
            </button>
          </div>
        )}

        {/* Performance Insights */}
        {reports.length > 0 && (
          <div className="reports-insights">
            <h4>Performance Insights</h4>
            <div className="insights-grid">
              <div className="insight-card">
                <h5>Most Active Team</h5>
                <p>{reports.reduce((max, report) =>
                  report.total_calls > max.total_calls ? report : max,
                  reports[0]
                )?.team?.name || 'N/A'}</p>
              </div>
              <div className="insight-card">
                <h5>Highest Success Rate</h5>
                <p>{reports.reduce((max, report) => {
                  const rate = report.total_calls > 0 ? (report.completed_calls / report.total_calls) : 0;
                  const maxRate = max.total_calls > 0 ? (max.completed_calls / max.total_calls) : 0;
                  return rate > maxRate ? report : max;
                }, reports[0])?.team?.name || 'N/A'}</p>
              </div>
              <div className="insight-card">
                <h5>Fastest Response</h5>
                <p>{reports
                  .filter(r => r.average_duration > 0)
                  .reduce((min, report) =>
                    report.average_duration < min.average_duration ? report : min,
                    reports.find(r => r.average_duration > 0) || reports[0]
                  )?.team?.name || 'N/A'}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>BukAlert Admin Dashboard</h1>
        <div className="user-info">
          <span>Welcome, {user.profile?.full_name}</span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </header>

      {/* Incoming Call Notification */}
      {incomingCall && (
        <div className="incoming-call-notification">
          <div className="incoming-call-content">
            <h3>🚨 Incoming Emergency Call</h3>
            <p>From: {incomingCall.callerInfo?.teamName || 'Citizen'}</p>
            <p>Type: {incomingCall.callerInfo?.emergencyType || 'Emergency'}</p>
            <div className="incoming-call-actions">
              <button
                className="accept-call-btn"
                onClick={() => handleCallAccepted(incomingCall)}
              >
                📞 Accept Call
              </button>
              <button
                className="reject-call-btn"
                onClick={handleCallRejected}
              >
                ❌ Reject Call
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Call */}
      {activeCall && (
        <div className="active-call-overlay">
          <VideoCallComponent
            callId={activeCall.callId}
            callerId={activeCall.callerId}
            callerInfo={activeCall.callerInfo}
            onCallEnded={handleCallEnded}
          />
        </div>
      )}

      <nav className="dashboard-nav">
        <button
          className={activeTab === 'overview' ? 'active' : ''}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview
        </button>
        <button
          className={activeTab === 'calls' ? 'active' : ''}
          onClick={() => setActiveTab('calls')}
        >
          📞 Call Logs
        </button>
        <button
          className={activeTab === 'teams' ? 'active' : ''}
          onClick={() => setActiveTab('teams')}
        >
          🚒 Teams
        </button>
        <button
          className={activeTab === 'users' ? 'active' : ''}
          onClick={() => setActiveTab('users')}
        >
          👥 User Mgmt
        </button>
        <button
          className={activeTab === 'reports' ? 'active' : ''}
          onClick={() => setActiveTab('reports')}
        >
          📈 Reports
        </button>
        <button
          className={activeTab === 'analytics' ? 'active' : ''}
          onClick={() => setActiveTab('analytics')}
        >
          📊 Analytics
        </button>
        <button
          className={activeTab === 'access' ? 'active' : ''}
          onClick={() => setActiveTab('access')}
        >
          🔐 Access Ctrl
        </button>
      </nav>

      <main className="dashboard-content">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'calls' && renderCalls()}
            {activeTab === 'teams' && renderTeams()}
            {activeTab === 'users' && <UserManagement currentUser={user} />}
            {activeTab === 'reports' && renderReports()}
            {activeTab === 'analytics' && <AnalyticsDashboard />}
            {activeTab === 'access' && <AccessControl currentUser={user} />}
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
