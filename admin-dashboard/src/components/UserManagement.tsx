import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';

interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  user_type: 'citizen' | 'admin';
  team_id?: string;
  created_at: string;
  updated_at: string;
}

interface EmergencyTeam {
  id: string;
  name: string;
  type: string;
}

interface UserManagementProps {
  currentUser: any; // AuthUser with profile
}

const UserManagement: React.FC<UserManagementProps> = ({ currentUser }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [teams, setTeams] = useState<EmergencyTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'citizen' | 'admin'>('all');

  useEffect(() => {
    loadUsers();
    loadTeams();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error loading users:', error);
      alert('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const loadTeams = async () => {
    try {
      const { data, error } = await supabase
        .from('emergency_teams')
        .select('id, name, type')
        .order('name');

      if (error) throw error;
      setTeams(data || []);
    } catch (error) {
      console.error('Error loading teams:', error);
    }
  };

  const createUser = async (userData: {
    email: string;
    password: string;
    fullName: string;
    userType: 'citizen' | 'admin';
    teamId?: string;
  }) => {
    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('User creation failed');

      // Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: authData.user.id,
          full_name: userData.fullName,
          email: userData.email,
          user_type: userData.userType,
          team_id: userData.teamId,
        });

      if (profileError) throw profileError;

      alert('User created successfully!');
      setShowCreateModal(false);
      loadUsers();
    } catch (error: any) {
      alert('Failed to create user: ' + error.message);
    }
  };

  const updateUser = async (userId: string, updates: Partial<UserProfile>) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (error) throw error;

      alert('User updated successfully!');
      setEditingUser(null);
      loadUsers();
    } catch (error: any) {
      alert('Failed to update user: ' + error.message);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    try {
      // Delete profile first (due to foreign key constraints)
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (profileError) throw profileError;

      // Note: In a production app, you might want to handle auth user deletion differently
      // or mark users as inactive rather than deleting them

      alert('User deleted successfully!');
      loadUsers();
    } catch (error: any) {
      alert('Failed to delete user: ' + error.message);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || user.user_type === filterType;
    return matchesSearch && matchesFilter;
  });

  const getTeamName = (teamId?: string) => {
    if (!teamId) return 'N/A';
    const team = teams.find(t => t.id === teamId);
    return team ? team.name : 'Unknown Team';
  };

  return (
    <div className="user-management">
      <div className="user-management-header">
        <h3>User Management</h3>
        <button
          className="create-user-btn"
          onClick={() => setShowCreateModal(true)}
        >
          ➕ Create User
        </button>
      </div>

      {/* Filters and Search */}
      <div className="user-filters">
        <div className="search-container">
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filter-container">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="filter-select"
          >
            <option value="all">All Users</option>
            <option value="admin">Admins Only</option>
            <option value="citizen">Citizens Only</option>
          </select>
        </div>
      </div>

      {/* User Statistics */}
      <div className="user-stats">
        <div className="stat-card">
          <h4>Total Users</h4>
          <div className="stat-number">{users.length}</div>
        </div>
        <div className="stat-card">
          <h4>Admins</h4>
          <div className="stat-number">{users.filter(u => u.user_type === 'admin').length}</div>
        </div>
        <div className="stat-card">
          <h4>Citizens</h4>
          <div className="stat-number">{users.filter(u => u.user_type === 'citizen').length}</div>
        </div>
        <div className="stat-card">
          <h4>Active This Month</h4>
          <div className="stat-number">
            {users.filter(u =>
              new Date(u.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            ).length}
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="users-table-container">
        {loading ? (
          <div className="loading">Loading users...</div>
        ) : (
          <table className="users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Team</th>
                <th>Joined</th>
                <th>Last Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td>{user.full_name}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`role-badge ${user.user_type}`}>
                      {user.user_type}
                    </span>
                  </td>
                  <td>{getTeamName(user.team_id)}</td>
                  <td>{new Date(user.created_at).toLocaleDateString()}</td>
                  <td>{new Date(user.updated_at).toLocaleDateString()}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="edit-btn"
                        onClick={() => setEditingUser(user)}
                        disabled={user.id === currentUser.id}
                      >
                        ✏️
                      </button>
                      <button
                        className="delete-btn"
                        onClick={() => deleteUser(user.id)}
                        disabled={user.id === currentUser.id}
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create User Modal */}
      {showCreateModal && (
        <CreateUserModal
          teams={teams}
          onCreate={createUser}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          teams={teams}
          onUpdate={(updates) => updateUser(editingUser.id, updates)}
          onClose={() => setEditingUser(null)}
        />
      )}
    </div>
  );
};

// Create User Modal Component
interface CreateUserModalProps {
  teams: EmergencyTeam[];
  onCreate: (userData: {
    email: string;
    password: string;
    fullName: string;
    userType: 'citizen' | 'admin';
    teamId?: string;
  }) => void;
  onClose: () => void;
}

const CreateUserModal: React.FC<CreateUserModalProps> = ({ teams, onCreate, onClose }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    userType: 'citizen' as 'citizen' | 'admin',
    teamId: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (!formData.email || !formData.password || !formData.fullName) {
      alert('Please fill in all required fields');
      return;
    }

    if (formData.userType === 'admin' && !formData.teamId) {
      alert('Please select a team for admin users');
      return;
    }

    onCreate({
      email: formData.email,
      password: formData.password,
      fullName: formData.fullName,
      userType: formData.userType,
      teamId: formData.teamId || undefined,
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3>Create New User</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Password *</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Confirm Password *</label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>User Type *</label>
            <select
              value={formData.userType}
              onChange={(e) => setFormData({ ...formData, userType: e.target.value as 'citizen' | 'admin' })}
            >
              <option value="citizen">Citizen</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {formData.userType === 'admin' && (
            <div className="form-group">
              <label>Emergency Team *</label>
              <select
                value={formData.teamId}
                onChange={(e) => setFormData({ ...formData, teamId: e.target.value })}
                required
              >
                <option value="">Select a team</option>
                {teams.map(team => (
                  <option key={team.id} value={team.id}>
                    {team.name} ({team.type})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" className="submit-btn">
              Create User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit User Modal Component
interface EditUserModalProps {
  user: UserProfile;
  teams: EmergencyTeam[];
  onUpdate: (updates: Partial<UserProfile>) => void;
  onClose: () => void;
}

const EditUserModal: React.FC<EditUserModalProps> = ({ user, teams, onUpdate, onClose }) => {
  const [formData, setFormData] = useState({
    full_name: user.full_name,
    user_type: user.user_type,
    team_id: user.team_id || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.user_type === 'admin' && !formData.team_id) {
      alert('Please select a team for admin users');
      return;
    }

    onUpdate({
      full_name: formData.full_name,
      user_type: formData.user_type,
      team_id: formData.team_id || undefined,
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3>Edit User</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>User Type *</label>
            <select
              value={formData.user_type}
              onChange={(e) => setFormData({ ...formData, user_type: e.target.value as 'citizen' | 'admin' })}
            >
              <option value="citizen">Citizen</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {formData.user_type === 'admin' && (
            <div className="form-group">
              <label>Emergency Team *</label>
              <select
                value={formData.team_id}
                onChange={(e) => setFormData({ ...formData, team_id: e.target.value })}
                required
              >
                <option value="">Select a team</option>
                {teams.map(team => (
                  <option key={team.id} value={team.id}>
                    {team.name} ({team.type})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" className="submit-btn">
              Update User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserManagement;
