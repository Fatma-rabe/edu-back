const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getDashboardStats,
  getPendingInstructors,
  approveInstructor
} = require('../controllers/adminController');
const protect = require('../middleware/auth');
const { authorize } = require('../middleware/roleAuth');
const { cacheMiddleware, invalidateAdminCache, invalidateInstructorCache } = require('../middleware/cache');

// All admin routes require authentication and admin role
router.use(protect);
router.use(authorize('admin'));

// User management
router.get('/users', cacheMiddleware('admin:users', 300), getAllUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id', invalidateAdminCache, updateUser);
router.delete('/users/:id', invalidateAdminCache, deleteUser);

// Instructor management
router.get('/instructors/pending', cacheMiddleware('admin:instructors:pending', 300), getPendingInstructors);
router.put('/instructors/:id/approve', invalidateInstructorCache, invalidateAdminCache, approveInstructor);

// Dashboard
router.get('/stats', cacheMiddleware('admin:stats', 600), getDashboardStats);

module.exports = router;
