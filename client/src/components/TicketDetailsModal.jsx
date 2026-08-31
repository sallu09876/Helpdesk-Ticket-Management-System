import React, { useState } from 'react';
import { X, Send, Clock, User, Activity } from 'lucide-react';
import api from '../utils/api';

const TicketDetailsModal = ({ ticket, onClose, onUpdate }) => {
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!ticket) return null;

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      const res = await api.post(`/tickets/${ticket._id}/comments`, { text: commentText });
      onUpdate(res.data); // Update the parent component's ticket state
      setCommentText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add comment');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (p) => {
    switch (p) {
      case 'High': return 'var(--danger)';
      case 'Medium': return 'var(--warning)';
      default: return 'var(--success)';
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content" style={{ maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
          <div>
            <h2 style={{ marginBottom: '0.5rem' }}>{ticket.title}</h2>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              <span><span style={{ color: getPriorityColor(ticket.priority), fontWeight: 'bold' }}>{ticket.priority}</span> Priority</span>
              <span>•</span>
              <span>Status: <strong>{ticket.status}</strong></span>
              <span>•</span>
              <span>Created: {new Date(ticket.createdAt).toLocaleString()}</span>
            </div>
          </div>
          <button onClick={onClose} className="btn btn-outline" style={{ border: 'none' }}>
            <X size={24} />
          </button>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Description</h3>
          <p style={{ backgroundColor: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px', whiteSpace: 'pre-wrap' }}>
            {ticket.description}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={18} /> Reporter & Assignee
            </h3>
            <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px' }}>
              <p><strong>Reported by:</strong> {ticket.createdBy?.name || 'Unknown'}</p>
              <p style={{ marginTop: '0.5rem' }}><strong>Assigned to:</strong> {ticket.assignedTo?.name || 'Unassigned'}</p>
            </div>
          </div>

          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={18} /> Activity Log
            </h3>
            <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px', maxHeight: '150px', overflowY: 'auto' }}>
              {ticket.activityLog && ticket.activityLog.length > 0 ? (
                ticket.activityLog.slice().reverse().map((log, index) => (
                  <div key={index} style={{ marginBottom: '0.75rem', fontSize: '0.875rem' }}>
                    <div style={{ fontWeight: '500' }}>{log.action}</div>
                    {log.details && <div style={{ color: 'var(--text-secondary)' }}>{log.details}</div>}
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                      By {log.performedBy?.name || 'Unknown'} on {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>No activity recorded yet.</p>
              )}
            </div>
          </div>
        </div>

        <div>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Comments</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            {ticket.comments && ticket.comments.length > 0 ? (
              ticket.comments.map((comment, index) => (
                <div key={index} style={{ backgroundColor: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    <strong>{comment.user?.name || 'Unknown User'}</strong>
                    <span>{new Date(comment.createdAt).toLocaleString()}</span>
                  </div>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{comment.text}</p>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-secondary)' }}>No comments yet.</p>
            )}
          </div>

          <form onSubmit={handleAddComment}>
            {error && <div className="error-message" style={{ marginBottom: '1rem' }}>{error}</div>}
            <div className="form-group" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <textarea
                className="form-control"
                placeholder="Add a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                style={{ flex: 1, minHeight: '80px', resize: 'vertical' }}
                required
              />
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={loading || !commentText.trim()}
                style={{ height: 'fit-content', padding: '0.75rem 1.5rem' }}
              >
                {loading ? '...' : <><Send size={18} /> Post</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TicketDetailsModal;
