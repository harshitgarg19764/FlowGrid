import { useState, useEffect, useCallback } from 'react';
import adminService from '../adminService';
import Loader from '../../../components/ui/Loader';
import EmptyState from '../../../components/ui/EmptyState';
import Icon from '../../../components/ui/Icon';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

/**
 * AdminOrganisationsPage
 * Platform admin view: list all organisations with search, inline status edit.
 */
const AdminOrganisationsPage = () => {
  const [organisations, setOrganisations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [editOrg, setEditOrg] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const fetchOrgs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.getAllOrganisations();
      setOrganisations(Array.isArray(data) ? data : data?.organisations || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load organisations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrgs();
  }, [fetchOrgs]);

  const handleEdit = (org) => {
    setEditOrg(org);
    setEditForm({ name: org.name || org.organisationName || '', status: org.status || 'ACTIVE' });
    setSaveError('');
  };

  const handleSave = async () => {
    if (!editOrg) return;
    setSaving(true);
    setSaveError('');
    try {
      await adminService.updateOrganisation(editOrg.id || editOrg.organisationId, editForm);
      setEditOrg(null);
      await fetchOrgs();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not update organisation.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = organisations.filter((org) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (org.name || org.organisationName || '').toLowerCase().includes(q) ||
      (org.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="page page--wide">
      <header className="page-head">
        <div>
          <h1>Organisations</h1>
          <p className="page-lede">
            All registered organisations on the platform. Edit details or change status below.
          </p>
        </div>

        <div className="page-head-aside">
          <span className="page-head-figure">{loading ? '—' : organisations.length}</span>
          <span className="page-head-caption">total</span>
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
          id="org-search"
          type="search"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Icon name="search" size={15} />}
        />
      </div>

      {loading ? (
        <div className="loading-block">
          <Loader size="large" text="Loading organisations" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="building"
          title={search ? 'No matching organisations' : 'No organisations yet'}
          description={search ? 'Try a different search term.' : 'Organisations will appear here once they register.'}
        />
      ) : (
        <div className="breakdown">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Name', 'Email', 'Status', 'Members', 'Created', 'Actions'].map((h) => (
                  <th key={h} className="meta-label" style={{ padding: 'var(--space-2) var(--space-3)', textAlign: 'left', borderBottom: '1px solid var(--color-border)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((org) => (
                <tr key={org.id || org.organisationId} style={{ borderBottom: '1px solid var(--color-border-subtle)' }}>
                  <td className="meta-value" style={{ padding: 'var(--space-3)' }}>
                    <strong>{org.name || org.organisationName || '—'}</strong>
                  </td>
                  <td className="meta-label" style={{ padding: 'var(--space-3)' }}>
                    {org.email || '—'}
                  </td>
                  <td style={{ padding: 'var(--space-3)' }}>
                    <span
                      className={`status-badge ${org.status === 'ACTIVE' ? 'badge--success' : 'badge--secondary'}`}
                      style={{ fontSize: 'var(--text-xs)' }}
                    >
                      {org.status || 'ACTIVE'}
                    </span>
                  </td>
                  <td className="meta-label" style={{ padding: 'var(--space-3)' }}>
                    {org.memberCount ?? '—'}
                  </td>
                  <td className="meta-label mono" style={{ padding: 'var(--space-3)', fontSize: 'var(--text-xs)' }}>
                    {org.createdAt ? new Date(org.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td style={{ padding: 'var(--space-3)' }}>
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(org)}>
                      <Icon name="settings" size={14} />
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={!!editOrg}
        onClose={() => setEditOrg(null)}
        title={`Edit — ${editOrg?.name || editOrg?.organisationName}`}
        size="small"
      >
        <div className="form-group">
          <label htmlFor="org-name" className="form-label">Organisation name</label>
          <Input
            id="org-name"
            value={editForm.name || ''}
            onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
          />
        </div>

        <div className="form-group">
          <label htmlFor="org-status" className="form-label">Status</label>
          <select
            id="org-status"
            className="form-input"
            value={editForm.status || 'ACTIVE'}
            onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
          >
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {saveError && (
          <div className="notice notice--danger" role="alert">
            <Icon name="alert" size={16} />
            <div>{saveError}</div>
          </div>
        )}

        <div className="modal-actions">
          <Button variant="outline" onClick={() => setEditOrg(null)} disabled={saving}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} loading={saving} disabled={saving}>Save changes</Button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminOrganisationsPage;
