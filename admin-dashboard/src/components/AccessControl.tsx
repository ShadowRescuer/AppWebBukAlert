import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';

interface Permission {
  id: string;
  name: string;
  description: string;
  category: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  created_at: string;
  updated_at: string;
}

interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  user_type: 'citizen' | 'admin';
  role_id?: string;
  permissions?: string[];
}

interface AccessControlProps {
  currentUser: any; // AuthUser with profile
}

const AccessControl: React.FC<AccessControlProps> = ({ currentUser }) => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Predefined permissions
  const defaultPermissions: Permission[] = [
    { id: 'view_users', name: 'View Users', description: 'Can view user list and profiles', category: 'User Management' },
    { id: 'create_users', name: 'Create Users', description: 'Can create new user accounts', category: 'User Management' },
    { id: 'edit_users', name: 'Edit Users', description: 'Can modify user information', category: 'User Management' },
    { id: 'delete_users', name: 'Delete Users', description: 'Can delete user accounts', category: 'User Management' },
    { id: 'view_call_logs', name: 'View Call Logs', description: 'Can access call history and logs', category: 'Call Management' },
    { id: 'manage_teams', name: 'Manage Teams', description: 'Can create and modify emergency teams', category: 'Team Management' },
    { id: 'view_reports', name: 'View Reports', description: 'Can access analytics and reports', category: 'Reports' },
    { id: 'export_data', name: 'Export Data', description: 'Can export system data', category: 'Data Management' },
    { id: 'manage_roles', name: 'Manage Roles', description: 'Can create and modify user roles', category: 'Access Control' },
    { id: 'system_settings', name: 'System Settings', description: 'Can modify system configuration', category: 'System' },
  ];

  useEffect(() => {
    loadAccessControlData();
  }, []);

  const loadAccessControlData = async () => {
    try {
      setLoading(true);

      // For this demo, we'll use local state for roles and permissions
      // In a real application, these would be stored in the database
      setPermissions(defaultPermissions);

      // Mock roles - in production, these would come from a roles table
      const mockRoles: Role[] = [
        {
          id: 'super_admin',
          name: 'Super Admin',
          description: 'Full system access',
          permissions: defaultPermissions.map(p => p.id),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          id: 'team_admin',
          name: 'Team Admin',
          description: 'Manage team operations and reports',
          permissions: ['view_users', 'view_call_logs', 'manage_teams', 'view_reports'],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          id: 'call_monitor',
          name: 'Call Monitor',
          description: 'Monitor call activity and basic reports',
          permissions: ['view_call_logs', 'view_reports'],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ];

      setRoles(mockRoles);

      // Load users with their roles
      const { data: usersData, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_type', 'admin')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Mock role assignments - in production, this would come from a user_roles table
      const usersWithRoles = (usersData || []).map(user => ({
        ...user,
        role_id: user.id === currentUser.id ? 'super_admin' : 'team_admin', // Mock assignment
        permissions: user.id === currentUser.id
          ? defaultPermissions.map(p => p.id)
          : ['view_users', 'view_call_logs', 'manage_teams', 'view_reports']
      }));

      setUsers(usersWithRoles);

      // Mock audit logs
      const mockAuditLogs = [
        {
          id: '1',
          user_id: currentUser.id,
          action: 'LOGIN',
          details: 'User logged into admin dashboard',
          timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          ip_address: '192.168.1.100'
        },
        {
          id: '2',
          user_id: currentUser.id,
          action: 'USER_CREATED',
          details: 'Created new admin user account',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
          ip_address: '192.168.1.100'
        },
        {
          id: '3',
          user_id: currentUser.id,
          action: 'REPORT_GENERATED',
          details: 'Generated monthly incident report',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
          ip_address: '192.168.1.100'
        }
      ];

      setAuditLogs(mockAuditLogs);

    } catch (error) {
      console.error('Error loading access control data:', error);
    } finally {
      setLoading(false);
    }
  };

  const createRole = async (roleData: { name: string; description: string; permissions: string[] }) => {
    try {
      const newRole: Role = {
        id: Date.now().toString(),
        name: roleData.name,
        description: roleData.description,
        permissions: roleData.permissions,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      setRoles([...roles, newRole]);
      alert('Role created successfully!');
      setShowCreateRole(false);
    } catch (error) {
      alert('Failed to create role');
    }
  };

  const updateRole = async (roleId: string, updates: Partial<Role>) => {
    try {
      setRoles(roles.map(role =>
        role.id === roleId ? { ...role, ...updates, updated_at: new Date().toISOString() } : role
      ));
      alert('Role updated successfully!');
      setSelectedRole(null);
    } catch (error) {
      alert('Failed to update role');
    }
  };

  const deleteRole = async (roleId: string) => {
    if (!window.confirm('Are you sure you want to delete this role?')) return;

    try {
      setRoles(roles.filter(role => role.id !== roleId));
      alert('Role deleted successfully!');
    } catch (error) {
      alert('Failed to delete role');
    }
  };

  const assignRoleToUser = async (userId: string, roleId: string) => {
    try {
      const role = roles.find(r => r.id === roleId);
      if (!role) return;

      setUsers(users.map(user =>
        user.id === userId
          ? { ...user, role_id: roleId, permissions: role.permissions }
          : user
      ));

      alert('Role assigned successfully!');
    } catch (error) {
      alert('Failed to assign role');
    }
  };

  const getPermissionCategories = () => {
    const categories = Array.from(new Set(permissions.map(p => p.category)));
    return categories;
  };

  const getPermissionsByCategory = (category: string) => {
    return permissions.filter(p => p.category === category);
  };

  const hasPermission = (user: UserProfile, permissionId: string): boolean => {
    return user.permissions?.includes(permissionId) || false;
  };

  if (loading) {
    return (
      <div className="access-control">
        <div className="loading">Loading access control settings...</div>
      </div>
    );
  }

  return (
    <div className="access-control">
      <div className="access-control-header">
        <h3>Access Control & Permissions</h3>
        <div className="header-actions">
          <button
            className="create-role-btn"
            onClick={() => setShowCreateRole(true)}
          >
            ➕ Create Role
          </button>
        </div>
      </div>

      {/* Overview Statistics */}
      <div className="access-stats">
        <div className="stat-card">
          <h4>Total Roles</h4>
          <div className="stat-number">{roles.length}</div>
        </div>
        <div className="stat-card">
          <h4>Active Admins</h4>
          <div className="stat-number">{users.length}</div>
        </div>
        <div className="stat-card">
          <h4>Permissions</h4>
          <div className="stat-number">{permissions.length}</div>
        </div>
        <div className="stat-card">
          <h4>Audit Entries</h4>
          <div className="stat-number">{auditLogs.length}</div>
        </div>
      </div>

      <div className="access-control-content">
        {/* Roles Management */}
        <div className="roles-section">
          <h4>User Roles</h4>
          <div className="roles-grid">
            {roles.map(role => (
              <div key={role.id} className="role-card">
                <div className="role-header">
                  <h5>{role.name}</h5>
                  <button
                    className="edit-role-btn"
                    onClick={() => setSelectedRole(role)}
                  >
                    ✏️
                  </button>
                </div>
                <p className="role-description">{role.description}</p>
                <div className="role-permissions">
                  <strong>Permissions ({role.permissions.length}):</strong>
                  <div className="permissions-list">
                    {role.permissions.map(permId => {
                      const permission = permissions.find(p => p.id === permId);
                      return (
                        <span key={permId} className="permission-tag">
                          {permission?.name || permId}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="role-users">
                  <strong>Assigned Users:</strong> {users.filter(u => u.role_id === role.id).length}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* User Permissions */}
        <div className="users-section">
          <h4>Admin Users & Permissions</h4>
          <div className="users-table-container">
            <table className="users-permissions-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  {getPermissionCategories().map(category => (
                    <th key={category}>{category}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.id}>
                    <td>
                      <div className="user-info">
                        <div className="user-name">{user.full_name}</div>
                        <div className="user-email">{user.email}</div>
                      </div>
                    </td>
                    <td>
                      <select
                        value={user.role_id || ''}
                        onChange={(e) => assignRoleToUser(user.id, e.target.value)}
                        className="role-select"
                        disabled={user.id === currentUser.id}
                      >
                        <option value="">No Role</option>
                        {roles.map(role => (
                          <option key={role.id} value={role.id}>{role.name}</option>
                        ))}
                      </select>
                    </td>
                    {getPermissionCategories().map(category => (
                      <td key={category}>
                        <div className="permission-indicators">
                          {getPermissionsByCategory(category).map(permission => (
                            <div
                              key={permission.id}
                              className={`permission-indicator ${
                                hasPermission(user, permission.id) ? 'granted' : 'denied'
                              }`}
                              title={permission.description}
                            >
                              {permission.name}
                            </div>
                          ))}
                        </div>
                      </td>
                    ))}
                    <td>
                      <button
                        className="view-details-btn"
                        onClick={() => alert(`View detailed permissions for ${user.full_name}`)}
                      >
                        👁️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Log */}
        <div className="audit-section">
          <h4>Recent Activity Log</h4>
          <div className="audit-entries">
            {auditLogs.map(entry => (
              <div key={entry.id} className="audit-entry">
                <div className="audit-timestamp">
                  {new Date(entry.timestamp).toLocaleString()}
                </div>
                <div className="audit-action">{entry.action}</div>
                <div className="audit-details">{entry.details}</div>
                <div className="audit-user">
                  User: {users.find(u => u.id === entry.user_id)?.full_name || 'Unknown'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create Role Modal */}
      {showCreateRole && (
        <CreateRoleModal
          permissions={permissions}
          onCreate={createRole}
          onClose={() => setShowCreateRole(false)}
        />
      )}

      {/* Edit Role Modal */}
      {selectedRole && (
        <EditRoleModal
          role={selectedRole}
          permissions={permissions}
          onUpdate={(updates) => updateRole(selectedRole.id, updates)}
          onDelete={() => deleteRole(selectedRole.id)}
          onClose={() => setSelectedRole(null)}
        />
      )}
    </div>
  );
};

// Create Role Modal
interface CreateRoleModalProps {
  permissions: Permission[];
  onCreate: (roleData: { name: string; description: string; permissions: string[] }) => void;
  onClose: () => void;
}

const CreateRoleModal: React.FC<CreateRoleModalProps> = ({ permissions, onCreate, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permissions: [] as string[]
  });

  const handlePermissionToggle = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(id => id !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Role name is required');
      return;
    }
    onCreate(formData);
  };

  const getPermissionCategories = () => {
    const categories = Array.from(new Set(permissions.map(p => p.category)));
    return categories;
  };

  const getPermissionsByCategory = (category: string) => {
    return permissions.filter(p => p.category === category);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content large-modal">
        <div className="modal-header">
          <h3>Create New Role</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Role Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter role name"
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter role description"
              rows={3}
            />
          </div>

          <div className="permissions-section">
            <h4>Permissions</h4>
            {getPermissionCategories().map(category => (
              <div key={category} className="permission-category">
                <h5>{category}</h5>
                <div className="permission-checkboxes">
                  {getPermissionsByCategory(category).map(permission => (
                    <label key={permission.id} className="permission-checkbox">
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(permission.id)}
                        onChange={() => handlePermissionToggle(permission.id)}
                      />
                      <span className="checkmark"></span>
                      <div className="permission-info">
                        <div className="permission-name">{permission.name}</div>
                        <div className="permission-description">{permission.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" className="submit-btn">
              Create Role
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Edit Role Modal
interface EditRoleModalProps {
  role: Role;
  permissions: Permission[];
  onUpdate: (updates: Partial<Role>) => void;
  onDelete: () => void;
  onClose: () => void;
}

const EditRoleModal: React.FC<EditRoleModalProps> = ({ role, permissions, onUpdate, onDelete, onClose }) => {
  const [formData, setFormData] = useState({
    name: role.name,
    description: role.description,
    permissions: [...role.permissions]
  });

  const handlePermissionToggle = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(id => id !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
  };

  const getPermissionCategories = () => {
    const categories = Array.from(new Set(permissions.map(p => p.category)));
    return categories;
  };

  const getPermissionsByCategory = (category: string) => {
    return permissions.filter(p => p.category === category);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content large-modal">
        <div className="modal-header">
          <h3>Edit Role: {role.name}</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Role Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="permissions-section">
            <h4>Permissions</h4>
            {getPermissionCategories().map(category => (
              <div key={category} className="permission-category">
                <h5>{category}</h5>
                <div className="permission-checkboxes">
                  {getPermissionsByCategory(category).map(permission => (
                    <label key={permission.id} className="permission-checkbox">
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(permission.id)}
                        onChange={() => handlePermissionToggle(permission.id)}
                      />
                      <span className="checkmark"></span>
                      <div className="permission-info">
                        <div className="permission-name">{permission.name}</div>
                        <div className="permission-description">{permission.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" className="submit-btn">
              Update Role
            </button>
            <button type="button" onClick={onDelete} className="delete-btn">
              Delete Role
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AccessControl;
