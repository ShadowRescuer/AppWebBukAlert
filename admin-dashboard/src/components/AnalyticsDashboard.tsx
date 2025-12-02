import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';

interface AnalyticsData {
  totalUsers: number;
  totalCalls: number;
  totalCompleted: number;
  totalMissed: number;
  avgResponseRate: number;
  callsByHour: { hour: number; calls: number }[];
  callsByDay: { date: string; calls: number }[];
  teamPerformance: { teamName: string; totalCalls: number; successRate: number }[];
  userActivity: { date: string; newUsers: number; activeUsers: number }[];
}

const AnalyticsDashboard: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');

  useEffect(() => {
    loadAnalyticsData();
  }, [timeRange]);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      const endDate = new Date();
      const startDate = new Date();

      // Calculate start date based on time range
      switch (timeRange) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
      }

      // Load basic metrics
      const [usersResult, callsResult, teamStats] = await Promise.all([
        // Total users
        supabase.from('profiles').select('id', { count: 'exact', head: true }),

        // Call statistics
        supabase
          .from('call_logs')
          .select('status, start_time, team_id')
          .gte('start_time', startDate.toISOString())
          .lte('start_time', endDate.toISOString()),

        // Team performance
        supabase
          .from('call_logs')
          .select(`
            team_id,
            status,
            emergency_teams(name)
          `)
          .gte('start_time', startDate.toISOString())
          .lte('start_time', endDate.toISOString())
      ]);

      const totalUsers = usersResult.count || 0;
      const calls = callsResult.data || [];
      const totalCalls = calls.length;
      const totalCompleted = calls.filter(call => call.status === 'completed').length;
      const totalMissed = calls.filter(call => call.status === 'missed').length;
      const avgResponseRate = totalCalls > 0 ? ((totalCompleted / totalCalls) * 100) : 0;

      // Calls by hour
      const callsByHour = Array.from({ length: 24 }, (_, hour) => ({
        hour,
        calls: calls.filter(call => new Date(call.start_time).getHours() === hour).length
      }));

      // Calls by day
      const callsByDayMap = new Map<string, number>();
      calls.forEach(call => {
        const date = new Date(call.start_time).toISOString().split('T')[0];
        callsByDayMap.set(date, (callsByDayMap.get(date) || 0) + 1);
      });
      const callsByDay = Array.from(callsByDayMap.entries()).map(([date, calls]) => ({
        date,
        calls
      })).sort((a, b) => a.date.localeCompare(b.date));

      // Team performance
      const teamStatsMap = new Map<string, { name: string; total: number; completed: number }>();
      teamStats.data?.forEach((call: any) => {
        const teamId = call.team_id;
        const teamName = call.emergency_teams?.name || 'Unknown';
        const existing = teamStatsMap.get(teamId) || { name: teamName, total: 0, completed: 0 };

        existing.total++;
        if (call.status === 'completed') {
          existing.completed++;
        }

        teamStatsMap.set(teamId, existing);
      });

      const teamPerformance = Array.from(teamStatsMap.values()).map(team => ({
        teamName: team.name,
        totalCalls: team.total,
        successRate: team.total > 0 ? (team.completed / team.total) * 100 : 0
      }));

      // User activity (simplified - showing user registrations over time)
      const userActivityMap = new Map<string, number>();
      const userRegistrations = await supabase
        .from('profiles')
        .select('created_at')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      userRegistrations.data?.forEach(user => {
        const date = new Date(user.created_at).toISOString().split('T')[0];
        userActivityMap.set(date, (userActivityMap.get(date) || 0) + 1);
      });

      const userActivity = Array.from(userActivityMap.entries()).map(([date, newUsers]) => ({
        date,
        newUsers,
        activeUsers: Math.floor(Math.random() * 50) + 10 // Placeholder for active users
      })).sort((a, b) => a.date.localeCompare(b.date));

      setAnalyticsData({
        totalUsers,
        totalCalls,
        totalCompleted,
        totalMissed,
        avgResponseRate,
        callsByHour,
        callsByDay,
        teamPerformance,
        userActivity
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const renderMetricCard = (title: string, value: string | number, subtitle?: string, color?: string) => (
    <div className="metric-card" style={{ borderLeftColor: color || '#3498db' }}>
      <div className="metric-value">{typeof value === 'number' ? formatNumber(value) : value}</div>
      <div className="metric-title">{title}</div>
      {subtitle && <div className="metric-subtitle">{subtitle}</div>}
    </div>
  );

  const renderSimpleBarChart = (data: { label: string; value: number }[], title: string) => (
    <div className="chart-container">
      <h4>{title}</h4>
      <div className="bar-chart">
        {data.map((item, index) => {
          const maxValue = Math.max(...data.map(d => d.value));
          const percentage = maxValue > 0 ? (item.value / maxValue) * 100 : 0;

          return (
            <div key={index} className="bar-item">
              <div className="bar-label">{item.label}</div>
              <div className="bar-container">
                <div
                  className="bar-fill"
                  style={{ width: `${percentage}%` }}
                ></div>
              </div>
              <div className="bar-value">{item.value}</div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="analytics-dashboard">
        <div className="loading">Loading analytics...</div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="analytics-dashboard">
        <div className="error">Failed to load analytics data</div>
      </div>
    );
  }

  const { totalUsers, totalCalls, totalCompleted, totalMissed, avgResponseRate, callsByHour, callsByDay, teamPerformance, userActivity } = analyticsData;

  return (
    <div className="analytics-dashboard">
      <div className="analytics-header">
        <h3>Analytics Dashboard</h3>
        <div className="time-range-selector">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as '7d' | '30d' | '90d')}
            className="time-select"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="metrics-grid">
        {renderMetricCard('Total Users', totalUsers, 'Registered users', '#3498db')}
        {renderMetricCard('Emergency Calls', totalCalls, 'Total incidents', '#e74c3c')}
        {renderMetricCard('Resolved Calls', totalCompleted, 'Successfully handled', '#27ae60')}
        {renderMetricCard('Response Rate', `${avgResponseRate.toFixed(1)}%`, 'Success rate', avgResponseRate >= 80 ? '#27ae60' : avgResponseRate >= 60 ? '#f39c12' : '#e74c3c')}
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        {/* Calls by Hour */}
        {renderSimpleBarChart(
          callsByHour.map(item => ({
            label: `${item.hour}:00`,
            value: item.calls
          })),
          'Calls by Hour of Day'
        )}

        {/* Team Performance */}
        {renderSimpleBarChart(
          teamPerformance.map(team => ({
            label: team.teamName,
            value: team.totalCalls
          })),
          'Calls by Emergency Team'
        )}
      </div>

      {/* Detailed Tables */}
      <div className="analytics-tables">
        {/* Team Performance Table */}
        <div className="analytics-table-container">
          <h4>Team Performance Details</h4>
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Total Calls</th>
                <th>Success Rate</th>
                <th>Performance</th>
              </tr>
            </thead>
            <tbody>
              {teamPerformance.map((team, index) => (
                <tr key={index}>
                  <td>{team.teamName}</td>
                  <td>{team.totalCalls}</td>
                  <td>{team.successRate.toFixed(1)}%</td>
                  <td>
                    <span className={`performance-badge ${
                      team.successRate >= 80 ? 'excellent' :
                      team.successRate >= 60 ? 'good' :
                      team.successRate >= 40 ? 'fair' : 'poor'
                    }`}>
                      {team.successRate >= 80 ? 'Excellent' :
                       team.successRate >= 60 ? 'Good' :
                       team.successRate >= 40 ? 'Fair' : 'Needs Improvement'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Recent Activity Summary */}
        <div className="analytics-table-container">
          <h4>Activity Summary</h4>
          <div className="activity-summary">
            <div className="activity-item">
              <span className="activity-label">Peak Hour:</span>
              <span className="activity-value">
                {callsByHour.reduce((max, hour) =>
                  hour.calls > max.calls ? hour : max, callsByHour[0]
                )?.hour}:00 ({callsByHour.reduce((max, hour) =>
                  hour.calls > max.calls ? hour : max, callsByHour[0]
                )?.calls} calls)
              </span>
            </div>
            <div className="activity-item">
              <span className="activity-label">Busiest Day:</span>
              <span className="activity-value">
                {callsByDay.length > 0 ? new Date(callsByDay.reduce((max, day) =>
                  day.calls > max.calls ? day : max, callsByDay[0]
                )?.date).toLocaleDateString() : 'N/A'}
                ({callsByDay.reduce((max, day) =>
                  day.calls > max.calls ? day : max, { calls: 0 }
                )?.calls} calls)
              </span>
            </div>
            <div className="activity-item">
              <span className="activity-label">Average Calls/Day:</span>
              <span className="activity-value">
                {callsByDay.length > 0 ? (totalCalls / callsByDay.length).toFixed(1) : '0'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
