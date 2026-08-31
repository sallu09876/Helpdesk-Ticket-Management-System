import { useState, useEffect, useContext, useMemo } from 'react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../utils/api';
import { LogOut, RefreshCw, Eye } from 'lucide-react';
import Skeleton from '../../components/Skeleton';
import Pagination from '../../components/Pagination';
import TicketDetailsModal from '../../components/TicketDetailsModal';

const EmployeeDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [sort, setSort] = useState('latest');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isTicketDetailsModalOpen, setIsTicketDetailsModalOpen] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/tickets/my?limit=10&page=${page}&search=${debouncedSearch}&sort=${sort}&status=${filterStatus}`);
      setTickets(res.data.tickets);
      setPages(res.data.pages);
    } catch (err) {
      setError('Failed to fetch your tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line
  }, [debouncedSearch, page, sort, filterStatus]);

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      await api.put(`/tickets/${id}/status`, { status: newStatus });
      fetchTickets();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating status');
    }
  };

  const getPriorityBadge = (priority) => {
    switch(priority) {
      case 'High': return <span className="badge badge-high">High</span>;
      case 'Medium': return <span className="badge badge-medium">Medium</span>;
      default: return <span className="badge badge-low">Low</span>;
    }
  };

  const counts = useMemo(() => {
    if (!Array.isArray(tickets)) return { open: 0, inProgress: 0, resolved: 0 };
    return tickets.reduce((acc, ticket) => {
      if (ticket.status === 'Open') acc.open++;
      else if (ticket.status === 'In Progress') acc.inProgress++;
      else if (ticket.status === 'Resolved') acc.resolved++;
      return acc;
    }, { open: 0, inProgress: 0, resolved: 0 });
  }, [tickets]);

  const openTicketDetails = (ticket) => {
    setSelectedTicket(ticket);
    setIsTicketDetailsModalOpen(true);
  };

  const handleTicketUpdate = (updatedTicket) => {
    setTickets(tickets.map(t => t._id === updatedTicket._id ? updatedTicket : t));
    setSelectedTicket(updatedTicket);
  };

  if (loading && tickets.length === 0) return <Skeleton />;

  return (
    <>
      <header className="header">
        <h1>Employee Dashboard</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span>Welcome, {user.name}</span>
          <button onClick={logout} className="btn btn-outline" style={{ padding: '0.5rem 1rem' }}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </header>

      <div className="container">
        {error && <div className="error-message">{error}</div>}

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <div className="card" style={{ flex: 1, textAlign: 'center', padding: '1rem' }}>
            <h3>Open</h3>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{counts.open}</p>
          </div>
          <div className="card" style={{ flex: 1, textAlign: 'center', padding: '1rem' }}>
            <h3>In Progress</h3>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{counts.inProgress}</p>
          </div>
          <div className="card" style={{ flex: 1, textAlign: 'center', padding: '1rem' }}>
            <h3>Resolved</h3>
            <p style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{counts.resolved}</p>
          </div>
        </div>
        
        <div className="dashboard-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <h2>My Assigned Tickets</h2>
          <div style={{ display: 'flex', gap: '1rem', flex: 1, maxWidth: '800px' }}>
            <input 
              type="text" 
              placeholder="Search by title..." 
              className="form-control"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ flex: 2 }}
            />
            <select 
              className="form-control" 
              value={filterStatus} 
              onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
              style={{ flex: 1 }}
            >
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
            <select 
              className="form-control" 
              value={sort} 
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
              style={{ flex: 1 }}
            >
              <option value="latest">Sort: Latest</option>
              <option value="oldest">Sort: Oldest</option>
            </select>
          </div>
          <button onClick={() => window.location.reload()} className="btn btn-outline" title="Refresh Page" style={{ padding: '0.5rem' }}>
            <RefreshCw size={18} />
          </button>
        </div>

        <div className="table-container" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 0.2s ease-in-out' }}>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(tickets) ? tickets.map(ticket => (
                <tr key={ticket._id}>
                  <td style={{ fontWeight: 500 }}>{ticket.title}</td>
                  <td>{getPriorityBadge(ticket.priority)}</td>
                  <td>
                    <select 
                      value={ticket.status}
                      onChange={(e) => handleStatusUpdate(ticket._id, e.target.value)}
                      className={`form-control ${
                        ticket.status === 'Resolved' ? 'badge-resolved' :
                        ticket.status === 'In Progress' ? 'badge-progress' :
                        'badge-open'
                      }`}
                      style={{ padding: '0.5rem', width: 'auto', fontWeight: 'bold' }}
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>
                  <td>{new Date(ticket.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button 
                      onClick={() => openTicketDetails(ticket)}
                      className="btn btn-outline"
                      style={{ padding: '0.5rem', borderRadius: '4px' }}
                      title="View Details"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'red' }}>
                    Error: Expected an array of tickets but received invalid data.
                  </td>
                </tr>
              )}
              {Array.isArray(tickets) && tickets.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}>You have no assigned tickets.</td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination page={page} pages={pages} setPage={setPage} />
        </div>
      </div>

      {isTicketDetailsModalOpen && (
        <TicketDetailsModal 
          ticket={selectedTicket} 
          onClose={() => setIsTicketDetailsModalOpen(false)} 
          onUpdate={handleTicketUpdate}
        />
      )}
    </>
  );
};

export default EmployeeDashboard;
