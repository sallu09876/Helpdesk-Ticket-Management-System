import { useState, useEffect, useContext, useMemo } from 'react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../utils/api';
import { LogOut, Plus, Trash2, UserPlus, RefreshCw, Eye } from 'lucide-react';
import Skeleton from '../../components/Skeleton';
import Pagination from '../../components/Pagination';
import TicketDetailsModal from '../../components/TicketDetailsModal';

const AdminDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [tickets, setTickets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [sort, setSort] = useState('latest');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals state
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isTicketDetailsModalOpen, setIsTicketDetailsModalOpen] = useState(false);

  // New Ticket Form
  const [ticketForm, setTicketForm] = useState({
    title: '',
    description: '',
    priority: 'Low',
    assignedTo: ''
  });

  // New Employee Form
  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    email: '',
    password: '',
    department: ''
  });

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ticketsRes, employeesRes] = await Promise.all([
        api.get(`/tickets?limit=10&page=${page}&search=${debouncedSearch}&sort=${sort}&status=${filterStatus}`),
        api.get('/employees')
      ]);
      setTickets(ticketsRes.data.tickets);
      setPages(ticketsRes.data.pages);
      setEmployees(employeesRes.data);
      if (employeesRes.data.length > 0 && !ticketForm.assignedTo) {
        setTicketForm(prev => ({ ...prev, assignedTo: employeesRes.data[0]._id }));
      }
    } catch (err) {
      setError('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1); // Reset to page 1 on search
  }, [debouncedSearch]);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line
  }, [debouncedSearch, page, sort, filterStatus]);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tickets', ticketForm);
      setIsTicketModalOpen(false);
      setTicketForm({ title: '', description: '', priority: 'Low', assignedTo: employees[0]?._id || '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating ticket');
    }
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    try {
      await api.post('/employees', employeeForm);
      setIsEmployeeModalOpen(false);
      setEmployeeForm({ name: '', email: '', password: '', department: '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating employee');
    }
  };

  const handleDeleteTicket = async (id) => {
    if (window.confirm('Are you sure you want to delete this ticket?')) {
      try {
        await api.delete(`/tickets/${id}`);
        fetchData();
      } catch (err) {
        alert('Error deleting ticket');
      }
    }
  };

  const handleAssignTicket = async (id, newAssigneeId) => {
    try {
      await api.put(`/tickets/${id}/assign`, { assignedTo: newAssigneeId });
      fetchData();
    } catch (err) {
      alert('Error assigning ticket');
    }
  };

  const openTicketDetails = (ticket) => {
    setSelectedTicket(ticket);
    setIsTicketDetailsModalOpen(true);
  };

  const handleTicketUpdate = (updatedTicket) => {
    setTickets(tickets.map(t => t._id === updatedTicket._id ? updatedTicket : t));
    setSelectedTicket(updatedTicket);
  };

  const getPriorityBadge = (priority) => {
    switch(priority) {
      case 'High': return <span className="badge badge-high">High</span>;
      case 'Medium': return <span className="badge badge-medium">Medium</span>;
      default: return <span className="badge badge-low">Low</span>;
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'Resolved': return <span className="badge badge-resolved">Resolved</span>;
      case 'In Progress': return <span className="badge badge-progress">In Progress</span>;
      default: return <span className="badge badge-open">Open</span>;
    }
  };

  const counts = useMemo(() => {
    return tickets.reduce((acc, ticket) => {
      if (ticket.status === 'Open') acc.open++;
      else if (ticket.status === 'In Progress') acc.inProgress++;
      else if (ticket.status === 'Resolved') acc.resolved++;
      return acc;
    }, { open: 0, inProgress: 0, resolved: 0 });
  }, [tickets]);

  if (loading && tickets.length === 0) return <Skeleton />;

  return (
    <>
      <header className="header">
        <h1>Admin Dashboard</h1>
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
          <h2>All Tickets</h2>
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
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button onClick={() => window.location.reload()} className="btn btn-outline" title="Refresh Page" style={{ padding: '0.5rem' }}>
              <RefreshCw size={18} />
            </button>
            <button onClick={() => setIsEmployeeModalOpen(true)} className="btn btn-outline">
              <UserPlus size={18} /> New Employee
            </button>
            <button onClick={() => setIsTicketModalOpen(true)} className="btn btn-primary">
              <Plus size={18} /> New Ticket
            </button>
          </div>
        </div>

        <div className="table-container" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 0.2s ease-in-out' }}>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assigned To</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map(ticket => (
                <tr key={ticket._id}>
                  <td style={{ fontWeight: 500 }}>{ticket.title}</td>
                  <td>{getPriorityBadge(ticket.priority)}</td>
                  <td>{getStatusBadge(ticket.status)}</td>
                  <td>
                    <select 
                      value={ticket.assignedTo?._id || ''}
                      onChange={(e) => handleAssignTicket(ticket._id, e.target.value)}
                      className="form-control"
                      style={{ padding: '0.25rem', width: 'auto' }}
                    >
                      {employees.map(emp => (
                        <option key={emp._id} value={emp._id}>{emp.name}</option>
                      ))}
                    </select>
                  </td>
                  <td>{new Date(ticket.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        onClick={() => openTicketDetails(ticket)}
                        className="btn btn-outline"
                        style={{ padding: '0.5rem', borderRadius: '4px' }}
                        title="View Details"
                      >
                        <Eye size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteTicket(ticket._id)}
                        className="btn btn-danger"
                        style={{ padding: '0.5rem', borderRadius: '4px' }}
                        title="Delete Ticket"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {tickets.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>No tickets found.</td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination page={page} pages={pages} setPage={setPage} />
        </div>
      </div>

      {/* Create Ticket Modal */}
      {isTicketModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create New Ticket</h3>
              <button onClick={() => setIsTicketModalOpen(false)} className="close-btn">&times;</button>
            </div>
            <form onSubmit={handleCreateTicket}>
              <div className="form-group">
                <label>Title</label>
                <input type="text" className="form-control" required 
                  value={ticketForm.title} onChange={e => setTicketForm({...ticketForm, title: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-control" rows="3" required
                  value={ticketForm.description} onChange={e => setTicketForm({...ticketForm, description: e.target.value})}></textarea>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select className="form-control" value={ticketForm.priority} onChange={e => setTicketForm({...ticketForm, priority: e.target.value})}>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
              <div className="form-group">
                <label>Assign To</label>
                <select className="form-control" value={ticketForm.assignedTo} onChange={e => setTicketForm({...ticketForm, assignedTo: e.target.value})} required>
                  {employees.map(emp => (
                    <option key={emp._id} value={emp._id}>{emp.name} - {emp.department}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setIsTicketModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Employee Modal */}
      {isEmployeeModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create New Employee</h3>
              <button onClick={() => setIsEmployeeModalOpen(false)} className="close-btn">&times;</button>
            </div>
            <form onSubmit={handleCreateEmployee}>
              <div className="form-group">
                <label>Name</label>
                <input type="text" className="form-control" required 
                  value={employeeForm.name} onChange={e => setEmployeeForm({...employeeForm, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" className="form-control" required 
                  value={employeeForm.email} onChange={e => setEmployeeForm({...employeeForm, email: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input type="password" className="form-control" required minLength="6"
                  value={employeeForm.password} onChange={e => setEmployeeForm({...employeeForm, password: e.target.value})} />
              </div>
              <div className="form-group">
                <label>Department</label>
                <input type="text" className="form-control" required 
                  value={employeeForm.department} onChange={e => setEmployeeForm({...employeeForm, department: e.target.value})} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setIsEmployeeModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Employee</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ticket Details Modal */}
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

export default AdminDashboard;
