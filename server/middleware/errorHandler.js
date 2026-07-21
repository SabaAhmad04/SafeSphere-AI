export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ error: 'Validation Error', details: messages });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format' });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ error: `Duplicate value for ${field}` });
  }
  res.status(err.statusCode || 500).json({ error: err.message || 'Internal Server Error' });
};

export const notFound = (req, res, next) => {
  if (req.url && req.url.startsWith('/socket.io')) {
    return next();
  }
  res.status(404).json({ error: 'Endpoint not found' });
};

export const validateRequest = (schema) => {
  return (req, res, next) => {
    const errors = [];
    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`);
      }
      if (value !== undefined && rules.type === 'email' && !/\S+@\S+\.\S+/.test(value)) {
        errors.push(`${field} must be a valid email`);
      }
    }
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    next();
  };
};
