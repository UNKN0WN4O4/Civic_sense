import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import Spinner from '../components/layout/Spinner';
import { XCircleIcon } from '@heroicons/react/24/solid';

const EditIssue = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    category: '',
    priority: '',
    status: ''
  });
  
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const categories = [
    'Infrastructure', 'Public Safety', 'Sanitation', 
    'Environment', 'Transportation', 'Utilities', 'Other'
  ];

  useEffect(() => {
    // Check if user is authorized to edit issues
    if (!user || (user.role !== 'admin' && user.role !== 'staff')) {
      navigate('/dashboard');
      return;
    }

    const fetchIssue = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`/api/issues/${id}`);
        
        // Check if staff is assigned to this issue
        if (user.role === 'staff' && res.data.assignedTo?._id !== user._id) {
          navigate('/dashboard');
          return;
        }

        // Set form data from fetched issue
        setFormData({
          title: res.data.title,
          description: res.data.description,
          location: res.data.location,
          category: res.data.category,
          priority: res.data.priority,
          status: res.data.status
        });
        
        // Set existing images
        if (res.data.images && res.data.images.length > 0) {
          setExistingImages(res.data.images);
        }
        
        setError(null);
      } catch (err) {
        console.error('Error fetching issue:', err);
        setError('Failed to fetch issue details. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchIssue();
  }, [id, user, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    
    // Limit to 5 images total (existing + new)
    if (files.length + existingImages.length + images.length > 5) {
      alert('You can only have up to 5 images total');
      return;
    }

    // Create preview URLs
    const newPreviewUrls = files.map(file => URL.createObjectURL(file));
    setImagePreviewUrls(prev => [...prev, ...newPreviewUrls]);

    // Add to images array
    setImages(prev => [...prev, ...files]);
  };

  const removeNewImage = (index) => {
    // Remove from preview
    setImagePreviewUrls(prev => prev.filter((_, i) => i !== index));
    
    // Remove from images array
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const removeExistingImage = async (imageUrl) => {
    try {
      await axios.delete(`/api/issues/${id}/images`, {
        data: { imageUrls: [imageUrl] }
      });
      
      // Remove from existing images
      setExistingImages(prev => prev.filter(img => img !== imageUrl));
    } catch (err) {
      console.error('Error removing image:', err);
      setError('Failed to remove image. Please try again.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      // Create form data for file upload
      const issueFormData = new FormData();
      issueFormData.append('title', formData.title);
      issueFormData.append('description', formData.description);
      issueFormData.append('location', formData.location);
      issueFormData.append('category', formData.category);
      issueFormData.append('priority', formData.priority);
      issueFormData.append('status', formData.status);
      
      // Append each new image
      images.forEach(image => {
        issueFormData.append('images', image);
      });

      await axios.put(`/api/issues/${id}`, issueFormData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      navigate(`/issues/${id}`);
    } catch (err) {
      console.error('Error updating issue:', err);
      setError(err.response?.data?.msg || 'Failed to update issue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Edit Issue</h1>

        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6" role="alert">
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md overflow-hidden p-6" encType="multipart/form-data">
          <div className="mb-4">
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="5"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              required
            ></textarea>
          </div>

          <div className="mb-4">
            <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                required
              >
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-1">Priority *</label>
              <select
                id="priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                required
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                required
              >
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Images
            </label>
            
            {/* Existing Images */}
            {existingImages.length > 0 && (
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">Current Images:</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {existingImages.map((img, index) => (
                    <div key={index} className="relative">
                      <img 
                        src={img} 
                        alt={`Issue ${index}`} 
                        className="h-32 w-full object-cover rounded"
                      />
                      <button
                        type="button"
                        onClick={() => removeExistingImage(img)}
                        className="absolute top-1 right-1 text-red-600 hover:text-red-800"
                      >
                        <XCircleIcon className="h-6 w-6" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* New Images */}
            {imagePreviewUrls.length > 0 && (
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">New Images:</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {imagePreviewUrls.map((url, index) => (
                    <div key={index} className="relative">
                      <img 
                        src={url} 
                        alt={`New ${index}`} 
                        className="h-32 w-full object-cover rounded"
                      />
                      <button
                        type="button"
                        onClick={() => removeNewImage(index)}
                        className="absolute top-1 right-1 text-red-600 hover:text-red-800"
                      >
                        <XCircleIcon className="h-6 w-6" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Upload new images */}
            <div className="mt-2">
              <label className="block text-sm font-medium text-gray-700">
                Add Images (Max 5 total)
              </label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageChange}
                className="mt-1 block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100"
                disabled={existingImages.length + images.length >= 5}
              />
              <p className="mt-1 text-xs text-gray-500">
                {5 - existingImages.length - images.length} image slots remaining
              </p>
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <button
              type="button"
              onClick={() => navigate(`/issues/${id}`)}
              className="mr-4 inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditIssue;