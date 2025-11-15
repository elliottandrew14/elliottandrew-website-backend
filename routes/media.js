const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

// Base path for media files
const MEDIA_BASE_PATH = process.env.MEDIA_BASE_PATH || '/Volumes/2025/SynologyDrive/Creations';

// @route   GET /api/media
// @desc    Serve media files (images and videos)
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    const { path: filePath } = req.query;

    if (!filePath) {
      return res.status(400).json({
        success: false,
        error: 'File path is required'
      });
    }

    // Security: Ensure the requested path is within allowed directories
    const resolvedPath = path.resolve(filePath);

    // Allow paths from either the configured base path or absolute NAS paths
    const isAllowedPath =
      resolvedPath.startsWith('/Volumes/2025/SynologyDrive/Creations') ||
      resolvedPath.startsWith('/Volumes/2025/Creations') ||
      (MEDIA_BASE_PATH && resolvedPath.startsWith(path.resolve(MEDIA_BASE_PATH)));

    if (!isAllowedPath) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Invalid file path'
      });
    }

    // Check if file exists
    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    // Check if it's a file (not a directory)
    const stats = fs.statSync(resolvedPath);
    if (!stats.isFile()) {
      return res.status(400).json({
        success: false,
        error: 'Path is not a file'
      });
    }

    // Get file extension to set proper content type
    const ext = path.extname(resolvedPath).toLowerCase();
    const contentTypeMap = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.mp4': 'video/mp4',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.webm': 'video/webm',
      '.mkv': 'video/x-matroska'
    };

    const contentType = contentTypeMap[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);

    // Enable caching for better performance
    res.setHeader('Cache-Control', 'public, max-age=31536000');

    // Stream the file
    const fileStream = fs.createReadStream(resolvedPath);
    fileStream.pipe(res);

    fileStream.on('error', (error) => {
      console.error('Error streaming file:', error);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          error: 'Error streaming file'
        });
      }
    });

  } catch (error) {
    console.error('Media serving error:', error);
    next(error);
  }
});

module.exports = router;
