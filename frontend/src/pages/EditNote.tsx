import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';

export default function EditNote() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;

  useEffect(() => {
    if (isEditMode) {
      const fetchNote = async () => {
        const token = localStorage.getItem('token');
        try {
          // We fetch all notes and find the one we need since there's no GET /notes/{id} endpoint specified
          const response = await fetch('http://localhost:8000/notes', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (!response.ok) throw new Error('Failed to fetch note');

          const notes = await response.json();
          const note = notes.find((n: any) => n.id === parseInt(id));
          
          if (note) {
            setTitle(note.title);
            setContent(note.content);
          } else {
            setError('Note not found');
          }
        } catch (err: any) {
          setError(err.message);
        }
      };
      
      fetchNote();
    }
  }, [id, isEditMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const token = localStorage.getItem('token');
    
    try {
      const url = isEditMode ? `http://localhost:8000/notes/${id}` : 'http://localhost:8000/notes';
      const method = isEditMode ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title, content }),
      });

      if (!response.ok) throw new Error(`Failed to ${isEditMode ? 'update' : 'create'} note`);
      
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="container">
        <div className="card">
          <h2>{isEditMode ? 'Edit Note' : 'Add New Note'}</h2>
          {error && <div className="error-message">{error}</div>}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Title</label>
              <input 
                type="text" 
                className="form-control" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label>Content</label>
              <textarea 
                className="form-control" 
                rows={6}
                value={content} 
                onChange={(e) => setContent(e.target.value)} 
                required 
              />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn">
                {isEditMode ? 'Update Note' : 'Save Note'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
