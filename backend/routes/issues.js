const express = require('express');
const router = express.Router();
const Issue = require('../models/Issue');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const path = require('path');

// @route   GET api/issues
// @desc    Get all issues with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { status, priority, category, assignedTo, reportedBy, search } = req.query;
    
    // Build filter object
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (reportedBy) filter.reportedBy = reportedBy;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }
    
    const issues = await Issue.find(filter)
      .populate('assignedTo', 'name email')
      .populate('reportedBy', 'name email')
      .sort({ createdAt: -1 });
      
    res.json(issues);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/issues/:id
// @desc    Get issue by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('reportedBy', 'name email')
      .populate('comments.user', 'name email');
      
    if (!issue) {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    
    res.json(issue);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   POST api/issues
// @desc    Create a new issue
// @access  Private
router.post('/', auth, upload.array('images', 5), async (req, res) => {
  try {
    const { title, description, location, category, priority } = req.body;
    
    // Process uploaded files
    const imageUrls = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        // Create URL for each uploaded image
        imageUrls.push(`/uploads/${path.basename(file.path)}`);
      });
    }
    
    const newIssue = new Issue({
      title,
      description,
      location,
      category,
      priority: priority || 'medium',
      reportedBy: req.user.id,
      images: imageUrls
    });
    
    const issue = await newIssue.save();
    res.json(issue);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/issues/:id
// @desc    Update an issue
// @access  Private
router.put('/:id', auth, upload.array('images', 5), async (req, res) => {
  try {
    let issue = await Issue.findById(req.params.id);
    
    if (!issue) {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    
    // Check if user is authorized to update (admin, staff, or the reporter)
    if (req.user.role !== 'admin' && req.user.role !== 'staff' && 
        issue.reportedBy.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized to update this issue' });
    }
    
    const { title, description, location, status, priority, category, assignedTo } = req.body;
    
    // Process uploaded files
    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        // Create URL for each uploaded image
        imageUrls.push(`/uploads/${path.basename(file.path)}`);
      });
    }
    
    // Build update object
    const updateFields = {};
    if (title) updateFields.title = title;
    if (description) updateFields.description = description;
    if (location) updateFields.location = location;
    if (status) updateFields.status = status;
    if (priority) updateFields.priority = priority;
    if (category) updateFields.category = category;
    if (assignedTo) updateFields.assignedTo = assignedTo;
    
    // If new images were uploaded, add them to the existing images
    if (imageUrls.length > 0) {
      // Get current images
      const currentIssue = await Issue.findById(req.params.id);
      if (currentIssue.images && currentIssue.images.length > 0) {
        imageUrls = [...currentIssue.images, ...imageUrls];
      }
      updateFields.images = imageUrls;
    }
    
    updateFields.updatedAt = Date.now();
    
    issue = await Issue.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    ).populate('assignedTo', 'name email')
      .populate('reportedBy', 'name email');
      
    res.json(issue);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/issues/:id
// @desc    Delete an issue
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    
    if (!issue) {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    
    // Check if user is authorized to delete (admin or the reporter)
    if (req.user.role !== 'admin' && issue.reportedBy.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized to delete this issue' });
    }
    
    await issue.remove();
    res.json({ msg: 'Issue removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   POST api/issues/:id/comment
// @desc    Add a comment to an issue
// @access  Private
router.post('/:id/comment', auth, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    
    if (!issue) {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    
    const newComment = {
      text: req.body.text,
      user: req.user.id
    };
    
    issue.comments.unshift(newComment);
    issue.updatedAt = Date.now();
    
    await issue.save();
    
    const updatedIssue = await Issue.findById(req.params.id)
      .populate('comments.user', 'name email');
      
    res.json(updatedIssue.comments);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/issues/:id/assign
// @desc    Assign an issue to a user
// @access  Private (Admin and Staff only)
router.put('/:id/assign', auth, async (req, res) => {
  try {
    // Check if user is admin or staff
    if (req.user.role !== 'admin' && req.user.role !== 'staff') {
      return res.status(401).json({ msg: 'Not authorized to assign issues' });
    }
    
    const issue = await Issue.findById(req.params.id);
    
    if (!issue) {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    
    issue.assignedTo = req.body.userId;
    issue.updatedAt = Date.now();
    
    await issue.save();
    
    const updatedIssue = await Issue.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('reportedBy', 'name email');
      
    res.json(updatedIssue);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/issues/:id/upvote
// @desc    Upvote an issue
// @access  Private
router.put('/:id/upvote', auth, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    
    if (!issue) {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    
    issue.upvotes = issue.upvotes + 1;
    issue.updatedAt = Date.now();
    
    await issue.save();
    
    res.json({ upvotes: issue.upvotes });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/issues/:id/images
// @desc    Delete images from an issue
// @access  Private
router.delete('/:id/images', auth, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    
    if (!issue) {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    
    // Check if user is authorized to delete images
    if (issue.reportedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ msg: 'Not authorized to delete images from this issue' });
    }
    
    const { imageUrls } = req.body;
    
    if (!imageUrls || !Array.isArray(imageUrls) || imageUrls.length === 0) {
      return res.status(400).json({ msg: 'Please provide image URLs to delete' });
    }
    
    // Filter out the images to be deleted
    issue.images = issue.images.filter(img => !imageUrls.includes(img));
    
    await issue.save();
    
    res.json(issue);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Issue not found' });
    }
    res.status(500).send('Server Error');
  }
});

module.exports = router;