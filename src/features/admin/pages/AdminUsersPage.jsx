import { useState, useEffect, useCallback } from 'react';
import adminService from '../adminService';
import Loader from '../../../components/ui/Loader';
import EmptyState from '../../../components/ui/EmptyState';
import Icon from '../../../components/ui/Icon';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

/**
 * AdminUsersPage
 * Platform admin: list all users, search, and inline role/status updates.
 */
const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.getAllUsers();
      setUsers(Array.isArray(data) ? data : data?.users || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleEdit = (user) => {
    setEditUser(user);
    setEditForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      role: user.role || 'CUSTOMER',
      status: user.status || 'ACTIVE',
    });
    setSaveError('');
  };

  const handleSave = async () => {
    if (!editUser) return;
    setSaving(true);
    setSaveError('');
    try {
      await adminService.updateUser(editUser.id || editUser._id, editForm);
      setEditUser(null);
      await fetchUsers();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not update user.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const name = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
    return name.includes(q) || (u.email || '').toLowerCase().includes(q);
  });

  return (
    <div className="page page--wide">
      <header className="page-head">
        <div>
          <h1>Users</h1>
          <p className="page-lede">
            All platform accounts. Search by name or email, then edit roles or status as needed.
          </p>
        </div>

        <div className="page-head-aside">
          <span className="page-head-figure">{loading ? '—' : users.length}</span>
          <span className="page-head-caption">accounts</span>
        </div>
      </header>

      {error && (
        <div className="notice notice--danger" role="alert">
          <Icon name="alert" size={18} />
          <div>
            <strong className="notice-title">Error</strong>
            {error}
          </div>
        </div>
      )}

      <div style={{ marginBottom: 'var(--space-5)' }}>
        <Input
          id="user-search"
          type="search"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Icon name="search" size={15} />}
        />
      </div>

      {loading ? (
        <div className="loading-block">
          <Loader size="large" text="Loading users" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="users"
          title={search ? 'No matching users' : 'No users yet'}
          description={search ? 'Try a different search term.' : 'User accounts will appear here once they register.'}
        />
      ) : (
        <div className="breakdown">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Name', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map((h) => (
                  <th key={h} className="meta-label" style={{ padding: 'var(--space-2) var(--space-3)', textAlign: 'left', borderBottom: '1px solid var(--color-border)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => {
                const id = user.id || user._id;
                const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || '—';
                return (
                  <tr key={id} style={{ borderBottom: '1px solid var(--color-border-subtle)' }}>
                    <td className="meta-value" style={{ padding: 'var(--space-3)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <span
                          className="customer-avatar"
                          style={{ width: 28, height: 28, fontSize: 'var(--text-xs)', flexShrink: 0 }}
                          aria-hidden="true"
                        >
                          {(user.firstName || user.email || 'U').charAt(0).toUpperCase()}
                        </span>
                        {displayName}
                      </div>
                    </td>
                    <td className="meta-label" style={{ padding: 'var(--space-3)' }}>
                      {user.email || '—'}
                    </td>
                    <td className="meta-label mono" style={{ padding: 'var(--space-3)', fontSize: 'var(--text-xs)' }}>
                      {user.role || 'CUSTOMER'}
                    </td>
                    <td style={{ padding: 'var(--space-3)' }}>
                      <span
                        className={`status-badge ${user.status === 'ACTIVE' || !user.status ? 'badge--success' : 'badge--secondary'}`}
                        style={{ fontSize: 'var(--text-xs)' }}
                      >
                        {user.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td className="meta-label mono" style={{ padding: 'var(--space-3)', fontSize: 'var(--text-xs)' }}>
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td style={{ padding: 'var(--space-3)' }}>
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(user)}>
                        <Icon name="settings" size={14} />
                        Edit
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={!!editUser}
        onClose={() => setEditUser(null)}
        title={`Edit — ${editUser?.email || 'user'}`}
        size="small"
      >
        <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
          <div className="form-group">
            <label htmlFor="edit-fname" className="form-label">First name</label>
            <Input id="edit-fname" value={editForm.firstName || ''} onChange={(e) => setEditForm((f) => ({ ...f, firstName: e.target.value }))} />
          </div>
          <div className="form-group">
            <label htmlFor="edit-lname" className="form-label">Last name</label>
            <Input id="edit-lname" value={editForm.lastName || ''} onChange={(e) => setEditForm((f) => ({ ...f, lastName: e.target.value }))} />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="edit-role" className="form-label">Platform role</label>
          <select
            id="edit-role"
            className="form-input"
            value={editForm.role || 'CUSTOMER'}
            onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
          >
            <option value="CUSTOMER">Customer</option>
            <option value="PLATFORM_ADMIN">Platform Admin</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="edit-status" className="form-label">Status</label>
          <select
            id="edit-status"
            className="form-input"
            value={editForm.status || 'ACTIVE'}
            onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
          </select>
        </div>

        {saveError && (
          <div className="notice notice--danger" role="alert">
            <Icon name="alert" size={16} />
            <div>{saveError}</div>
          </div>
        )}

        <div className="modal-actions">
          <Button variant="outline" onClick={() => setEditUser(null)} disabled={saving}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} loading={saving} disabled={saving}>Save changes</Button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminUsersPage;
