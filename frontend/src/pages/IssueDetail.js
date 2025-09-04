import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { format } from 'date-fns';
import { AuthContext } from '../context/AuthContext';
import Spinner from '../components/layout/Spinner';

const IssueDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [comment, setComment] = useState('');
  const [staffUsers, setStaffUsers] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchIssue = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`/api/issues/${id}`);
        setIssue(res.data);
        setError(null);
      } catch (err) {
        setError('Failed to fetch issue details. Please try again later.');
        console.error('Error fetching issue:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchIssue();
  }, [id]);

  useEffect(() => {
    // Only fetch staff users if user is admin or staff
    if (user?.role === 'admin' || user?.role === 'staff') {
      const fetchStaffUsers = async () => {
        try {
          const res = await axios.get('/api/users/staff');
          setStaffUsers(res.data);
        } catch (err) {
          console.error('Error fetching staff users:', err);
        }
      };

      fetchStaffUsers();
    }
  }, [user]);

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;

    try {
      setSubmitting(true);
      await axios.post(`/api/issues/${id}/comments`, { text: comment });
      
      // Refresh issue data to show new comment
      const res = await axios.get(`/api/issues/${id}`);
      setIssue(res.data);
      setComment('');
    } catch (err) {
      console.error('Error adding comment:', err);
      alert('Failed to add comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedStaff) return;

    try {
      setSubmitting(true);
      await axios.put(`/api/issues/${id}/assign`, { userId: selectedStaff });
      
      // Refresh issue data
      const res = await axios.get(`/api/issues/${id}`);
      setIssue(res.data);
      setSelectedStaff('');
    } catch (err) {
      console.error('Error assigning issue:', err);
      alert('Failed to assign issue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      setSubmitting(true);
      await axios.put(`/api/issues/${id}`, { status: newStatus });
      
      // Refresh issue data
      const res = await axios.get(`/api/issues/${id}`);
      setIssue(res.data);
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Failed to update status. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async () => {
    try {
      await axios.put(`/api/issues/${id}/upvote`);
      
      // Refresh issue data
      const res = await axios.get(`/api/issues/${id}`);
      setIssue(res.data);
    } catch (err) {
      console.error('Error upvoting issue:', err);
      alert('Failed to upvote. Please try again.');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this issue? This action cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(`/api/issues/${id}`);
      navigate('/dashboard');
    } catch (err) {
      console.error('Error deleting issue:', err);
      alert('Failed to delete issue. Please try again.');
    }
  };

  if (loading) return <Spinner />;

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6" role="alert">
          <p>{error}</p>
        </div>
        <Link to="/dashboard" className="text-primary-600 hover:text-primary-800">
          &larr; Back to Dashboard
        </Link>
      </div>
    );
  }

  if (!issue) return null;

  // Status badge color mapping
  const statusColors = {
    'open': 'bg-blue-100 text-blue-800',
    'in-progress': 'bg-yellow-100 text-yellow-800',
    'resolved': 'bg-green-100 text-green-800',
    'closed': 'bg-gray-100 text-gray-800'
  };

  // Priority badge color mapping
  const priorityColors = {
    'low': 'bg-gray-100 text-gray-800',
    'medium': 'bg-yellow-100 text-yellow-800',
    'high': 'bg-red-100 text-red-800',
    'critical': 'bg-red-600 text-white'
  };

  const isAdminOrStaff = user?.role === 'admin' || user?.role === 'staff';

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link to="/dashboard" className="text-primary-600 hover:text-primary-800">
          &larr; Back to Dashboard
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {/* Issue Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-start">
            <h1 className="text-2xl font-bold text-gray-900">{issue.title}</h1>
            <div className="flex space-x-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[issue.status] || 'bg-gray-100'}`}>
                {issue.status.charAt(0).toUpperCase() + issue.status.slice(1)}
              </span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${priorityColors[issue.priority] || 'bg-gray-100'}`}>
                {issue.priority.charAt(0).toUpperCase() + issue.priority.slice(1)}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                {issue.category}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center text-sm text-gray-500">
            <div className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>{issue.location}</span>
            </div>
            
            <span className="mx-2">•</span>
            
            <div className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Reported on {format(new Date(issue.createdAt), 'MMM d, yyyy')}</span>
            </div>
            
            <span className="mx-2">•</span>
            
            <div className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Reported by {issue.reportedBy?.name || 'Anonymous'}</span>
            </div>
          </div>
        </div>

        {/* Issue Body */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Description</h2>
          <p className="text-gray-700 whitespace-pre-line">{issue.description}</p>
          
          {issue.images && issue.images.length > 0 && (
            <div className="mt-6">
              <h3 className="text-md font-semibold text-gray-900 mb-3">Images</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {issue.images.map((image, index) => (
                  <a 
                    key={index} 
                    href={image} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="block overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300"
                  >
                    <img src={image} alt={`Issue ${index + 1}`} className="w-full h-48 object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Assignment Section */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Assignment</h2>
            {isAdminOrStaff && (
              <div className="flex items-center space-x-2">
                <select
                  value={selectedStaff}
                  onChange={(e) => setSelectedStaff(e.target.value)}
                  className="px-3 py-1 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  disabled={submitting}
                >
                  <option value="">Select staff member</option>
                  {staffUsers.map(staff => (
                    <option key={staff._id} value={staff._id}>{staff.name} ({staff.department})</option>
                  ))}
                </select>
                <button
                  onClick={handleAssign}
                  disabled={!selectedStaff || submitting}
                  className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Assign
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center">
            <div className="flex-shrink-0">
              {issue.assignedTo ? (
                <img 
                  className="h-10 w-10 rounded-full" 
                  src={issue.assignedTo.avatar || 'https://via.placeholder.com/40'} 
                  alt={issue.assignedTo.name} 
                />
              ) : (
                <span className="inline-block h-10 w-10 rounded-full overflow-hidden bg-gray-100">
                  <svg className="h-full w-full text-gray-300" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </span>
              )}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">
                {issue.assignedTo ? issue.assignedTo.name : 'Unassigned'}
              </p>
              <p className="text-xs text-gray-500">
                {issue.assignedTo ? issue.assignedTo.department : 'This issue has not been assigned to any staff member yet.'}
              </p>
            </div>
          </div>
        </div>

        {/* Status and Actions */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex flex-wrap justify-between items-center">
            <div className="mb-4 md:mb-0">
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Status</h2>
              <div className="flex flex-wrap gap-2">
                {isAdminOrStaff && (
                  <>
                    <button 
                      onClick={() => handleStatusChange('open')} 
                      disabled={issue.status === 'open' || submitting}
                      className={`px-3 py-1 rounded-md text-sm font-medium ${issue.status === 'open' ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-800 hover:bg-blue-200'} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      Open
                    </button>
                    <button 
                      onClick={() => handleStatusChange('in-progress')} 
                      disabled={issue.status === 'in-progress' || submitting}
                      className={`px-3 py-1 rounded-md text-sm font-medium ${issue.status === 'in-progress' ? 'bg-yellow-600 text-white' : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      In Progress
                    </button>
                    <button 
                      onClick={() => handleStatusChange('resolved')} 
                      disabled={issue.status === 'resolved' || submitting}
                      className={`px-3 py-1 rounded-md text-sm font-medium ${issue.status === 'resolved' ? 'bg-green-600 text-white' : 'bg-green-100 text-green-800 hover:bg-green-200'} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      Resolved
                    </button>
                    <button 
                      onClick={() => handleStatusChange('closed')} 
                      disabled={issue.status === 'closed' || submitting}
                      className={`px-3 py-1 rounded-md text-sm font-medium ${issue.status === 'closed' ? 'bg-gray-600 text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      Closed
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button 
                onClick={handleUpvote} 
                className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-primary-700 bg-primary-100 hover:bg-primary-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                </svg>
                Upvote ({issue.upvotes})
              </button>
              
              {(user?.role === 'admin' || (user?.role === 'staff' && issue.assignedTo?._id === user?._id)) && (
                <>
                  <Link 
                    to={`/issues/${issue._id}/edit`} 
                    className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-yellow-700 bg-yellow-100 hover:bg-yellow-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Edit
                  </Link>
                  
                  <button 
                    onClick={handleDelete} 
                    className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Comments ({issue.comments?.length || 0})</h2>
          
          {user ? (
            <form onSubmit={handleCommentSubmit} className="mb-6">
              <div className="mb-4">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a comment..."
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  required
                  disabled={submitting}
                ></textarea>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting...' : 'Add Comment'}
              </button>
            </form>
          ) : (
            <div className="mb-6 p-4 bg-gray-50 rounded-md">
              <p className="text-gray-700">
                Please <Link to="/login" className="text-primary-600 hover:text-primary-800">log in</Link> to add a comment.
              </p>
            </div>
          )}

          {issue.comments && issue.comments.length > 0 ? (
            <div className="space-y-6">
              {issue.comments.map((comment, index) => (
                <div key={index} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-start">
                    <div className="flex-shrink-0">
                      <img 
                        className="h-10 w-10 rounded-full" 
                        src={comment.user?.avatar || 'https://via.placeholder.com/40'} 
                        alt={comment.user?.name || 'User'} 
                      />
                    </div>
                    <div className="ml-3 flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-gray-900">{comment.user?.name || 'Anonymous'}</h3>
                        <p className="text-xs text-gray-500">{format(new Date(comment.date), 'MMM d, yyyy h:mm a')}</p>
                      </div>
                      <div className="mt-1 text-sm text-gray-700 whitespace-pre-line">
                        {comment.text}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-gray-500">No comments yet. Be the first to comment!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IssueDetail;