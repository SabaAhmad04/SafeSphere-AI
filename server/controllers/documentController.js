import { SafetyDocument } from '../models/index.js';

export const uploadDocument = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const content = req.file.buffer.toString('utf-8');
    const doc = await SafetyDocument.create({
      title: req.body.title || req.file.originalname,
      filename: req.file.originalname,
      type: req.body.type || 'other',
      content,
      uploadedBy: req.user?._id,
      tags: req.body.tags ? req.body.tags.split(',') : [],
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
    });
    res.status(201).json(doc);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getDocuments = async (req, res) => {
  try {
    const docs = await SafetyDocument.find({ isActive: true }).sort({ createdAt: -1 });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteDocument = async (req, res) => {
  try {
    await SafetyDocument.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Document removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
