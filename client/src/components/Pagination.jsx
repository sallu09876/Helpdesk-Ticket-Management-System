import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page, pages, setPage }) => {
  if (pages <= 1) return null;

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '2rem', gap: '1rem' }}>
      <button 
        onClick={() => setPage(p => Math.max(1, p - 1))} 
        disabled={page === 1}
        className="btn btn-outline"
        style={{ padding: '0.5rem' }}
      >
        <ChevronLeft size={18} />
      </button>
      
      <span style={{ fontWeight: '500' }}>
        Page {page} of {pages}
      </span>
      
      <button 
        onClick={() => setPage(p => Math.min(pages, p + 1))} 
        disabled={page === pages}
        className="btn btn-outline"
        style={{ padding: '0.5rem' }}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
};

export default Pagination;
