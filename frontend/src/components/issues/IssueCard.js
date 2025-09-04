import React from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

const IssueCard = ({ issue, isAdmin, isStaff }) => {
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

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {issue.images && issue.images.length > 0 && (
        <div className="w-full h-48 overflow-hidden">
          <img 
            src={issue.images[0]} 
            alt={issue.title} 
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-5">
        <div className="flex justify-between items-start">
          <h3 className="text-xl font-semibold text-gray-900 mb-1 hover:text-primary-600">
            <Link to={`/issues/${issue._id}`}>{issue.title}</Link>
          </h3>
          <div className="flex space-x-2">
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[issue.status] || 'bg-gray-100'}`}>
              {issue.status.charAt(0).toUpperCase() + issue.status.slice(1)}
            </span>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${priorityColors[issue.priority] || 'bg-gray-100'}`}>
              {issue.priority.charAt(0).toUpperCase() + issue.priority.slice(1)}
            </span>
          </div>
        </div>

        <div className="mt-2">
          <p className="text-gray-600 line-clamp-2">{issue.description}</p>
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
            <span>{format(new Date(issue.createdAt), 'MMM d, yyyy')}</span>
          </div>
          
          <span className="mx-2">•</span>
          
          <div className="flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
            </svg>
            <span>{issue.comments?.length || 0}</span>
          </div>
          
          <span className="mx-2">•</span>
          
          <div className="flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
            </svg>
            <span>{issue.upvotes}</span>
          </div>
        </div>

        <div className="mt-4 flex justify-between items-center">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              {issue.assignedTo ? (
                <img 
                  className="h-8 w-8 rounded-full" 
                  src={issue.assignedTo.avatar || 'https://via.placeholder.com/40'} 
                  alt={issue.assignedTo.name} 
                />
              ) : (
                <span className="inline-block h-8 w-8 rounded-full overflow-hidden bg-gray-100">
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
                {issue.assignedTo ? issue.assignedTo.department : 'Needs assignment'}
              </p>
            </div>
          </div>

          <div className="flex space-x-2">
            {(isAdmin || isStaff) && (
              <Link 
                to={`/issues/${issue._id}/edit`} 
                className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-primary-700 bg-primary-100 hover:bg-primary-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                Edit
              </Link>
            )}
            <Link 
              to={`/issues/${issue._id}`} 
              className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IssueCard;