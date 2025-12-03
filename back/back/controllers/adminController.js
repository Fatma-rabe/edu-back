const User = require('../models/User');
const { getPaginationParams, formatPaginatedResponse } = require('../utils/pagination');

// GET /api/admin/users - Get all users (admin only)
exports.getAllUsers = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);

    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isInstructorApproved !== undefined) {
      filter.isInstructorApproved = req.query.isInstructorApproved === 'true';
    }

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(filter);

    const pagination = {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    };

    res.status(200).json(formatPaginatedResponse(users, pagination));
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// GET /api/admin/users/:id - Get single user details (admin only)
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// PUT /api/admin/users/:id - Update user (admin only)
exports.updateUser = async (req, res) => {
  try {
    const { name, email, role, bio, specialization, isInstructorApproved } = req.body;
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields
    if (name) user.name = name;
    if (email) user.email = email;
    if (role) user.role = role;
    if (bio !== undefined) user.bio = bio;
    if (specialization !== undefined) user.specialization = specialization;
    if (isInstructorApproved !== undefined) user.isInstructorApproved = isInstructorApproved;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        specialization: user.specialization,
        isInstructorApproved: user.isInstructorApproved,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// DELETE /api/admin/users/:id - Delete user (admin only)
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    await User.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// GET /api/admin/stats - Get dashboard statistics (admin only)
exports.getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalInstructors = await User.countDocuments({ role: 'instructor' });
    const pendingInstructors = await User.countDocuments({ 
      role: 'instructor', 
      isInstructorApproved: false 
    });
    const approvedInstructors = await User.countDocuments({ 
      role: 'instructor', 
      isInstructorApproved: true 
    });

    const recentUsers = await User.find()
      .select('name email role createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalStudents,
        totalInstructors,
        pendingInstructors,
        approvedInstructors
      },
      recentUsers
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// GET /api/admin/instructors/pending - Get pending instructor applications
exports.getPendingInstructors = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);

    const instructors = await User.find({ 
      role: 'instructor', 
      isInstructorApproved: false 
    })
    .select('-password')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

    const total = await User.countDocuments({ 
      role: 'instructor', 
      isInstructorApproved: false 
    });

    const pagination = {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    };

    res.status(200).json(formatPaginatedResponse(instructors, pagination));
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// PUT /api/admin/instructors/:id/approve - Approve instructor application
exports.approveInstructor = async (req, res) => {
  try {
    const { id } = req.params;
    const { approved } = req.body; // true to approve, false to reject

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role !== 'instructor') {
      return res.status(400).json({ message: 'User is not an instructor' });
    }

    user.isInstructorApproved = approved;
    await user.save();

    const action = approved ? 'approved' : 'rejected';
    
    res.status(200).json({
      success: true,
      message: `Instructor application ${action} successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isInstructorApproved: user.isInstructorApproved
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
